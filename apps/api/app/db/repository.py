from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

from app.core.config import Settings

SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / "data" / "portfolio_snapshot.json"
_WORD_RE = re.compile(r"[a-z0-9_+#.-]+", re.IGNORECASE)


def load_snapshot() -> dict[str, Any]:
    """Loads bundled portfolio JSON snapshot generated from the canonical Drizzle seed."""
    with SNAPSHOT_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _tokenize(text: str) -> list[str]:
    return [tok.lower() for tok in _WORD_RE.findall(text) if len(tok) >= 2]


def lexical_rank_chunks(query: str, chunks: list[dict[str, Any]], limit: int = 5) -> list[dict[str, Any]]:
    """Deterministic lexical scorer used when running offline or fused with vector results."""
    q_tokens = _tokenize(query)
    if not q_tokens:
        return []

    q_lower = query.lower().strip()
    scored: list[tuple[float, dict[str, Any]]] = []
    for chunk in chunks:
        title = str(chunk.get("title", ""))
        content = str(chunk.get("content", ""))
        hay_title = _tokenize(title)
        hay_body = _tokenize(content)
        title_set = set(hay_title)
        body_set = set(hay_body)

        score = 0.0
        for tok in q_tokens:
            if tok in title_set:
                score += 2.2
            elif tok in body_set:
                score += 1.0
        if len(q_lower) >= 4 and (q_lower in title.lower() or q_lower in content.lower()):
            score += 2.5

        if score > 0:
            normalized = round(min(0.99, score / max(3.0, len(q_tokens) * 1.8)), 4)
            scored.append((normalized, {**chunk, "score": normalized}))

    scored.sort(key=lambda item: item[0], reverse=True)
    if not scored:
        # Always provide top core portfolio identity + flagship project for broad greetings
        fallback = [
            {**chunk, "score": 0.25}
            for chunk in chunks
            if chunk.get("chunkKey") in {"profile:dibyansu-gouda", "project:career-compass-ai"}
        ]
        return fallback[:limit]
    return [item[1] for item in scored[:limit]]


def reciprocal_rank_fusion(
    vector_rows: list[dict[str, Any]],
    fts_rows: list[dict[str, Any]],
    k: int = 60,
    limit: int = 5,
) -> list[dict[str, Any]]:
    """Fuses pgvector cosine similarity rows and FTS rows using Reciprocal Rank Fusion."""
    scores: dict[str, float] = {}
    records: dict[str, dict[str, Any]] = {}

    for rank, row in enumerate(vector_rows, start=1):
        key = str(row["chunk_key"])
        scores[key] = scores.get(key, 0.0) + 1.0 / (k + rank)
        records[key] = row

    for rank, row in enumerate(fts_rows, start=1):
        key = str(row["chunk_key"])
        scores[key] = scores.get(key, 0.0) + 1.0 / (k + rank)
        records.setdefault(key, row)

    ordered = sorted(scores.items(), key=lambda pair: pair[1], reverse=True)[:limit]
    max_score = 2.0 / (k + 1)
    result: list[dict[str, Any]] = []
    for key, rrf_score in ordered:
        rec = dict(records[key])
        rec["score"] = round(min(0.99, rrf_score / max_score), 4)
        result.append(rec)
    return result


class PortfolioRepository:
    """Data access layer isolating least-privilege `portfolio_rag_ro` reads from write operations."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.snapshot = load_snapshot()

    def search_chunks_hybrid(
        self,
        query: str,
        query_embedding: list[float] | None = None,
        limit: int = 5,
    ) -> tuple[list[dict[str, Any]], str]:
        """Executes Hybrid RRF search via `DATABASE_RAG_RO_URL` when available, else snapshot fallback."""
        ro_url = self.settings.database_rag_ro_url.strip()
        if ro_url.startswith("postgres"):
            try:
                rows = self._query_rag_ro_postgres(ro_url, query, query_embedding, limit)
                if rows:
                    return rows, "pgvector_hybrid_rrf" if query_embedding else "postgres_fts"
            except Exception:
                # Graceful degradation only on DB/network unavailability during early setup
                pass

        ranked = lexical_rank_chunks(query, self.snapshot.get("chunks", []), limit=limit)
        normalized_rows = [
            {
                "chunk_key": row.get("chunkKey", row.get("chunk_key", "")),
                "source_type": row.get("sourceType", row.get("source_type", "unknown")),
                "source_slug": row.get("sourceSlug", row.get("source_slug", "")),
                "title": row.get("title", ""),
                "content": row.get("content", ""),
                "metadata": row.get("metadata", {}),
                "score": float(row.get("score", 0.5)),
            }
            for row in ranked
        ]
        return normalized_rows, "snapshot_lexical"

    def _query_rag_ro_postgres(
        self,
        ro_url: str,
        query: str,
        query_embedding: list[float] | None,
        limit: int,
    ) -> list[dict[str, Any]]:
        import psycopg

        vector_rows: list[dict[str, Any]] = []
        fts_rows: list[dict[str, Any]] = []

        with psycopg.connect(ro_url, connect_timeout=4) as conn:
            with conn.cursor() as cur:
                if query_embedding:
                    vec_literal = "[" + ",".join(
                        f"{0.0 if not math.isfinite(x) else x:.7f}" for x in query_embedding
                    ) + "]"
                    cur.execute(
                        """
                        SELECT chunk_key, source_type, source_slug, title, content, metadata
                        FROM portfolio_chunks
                        WHERE embedding IS NOT NULL
                        ORDER BY embedding <=> %s::vector
                        LIMIT %s
                        """,
                        (vec_literal, limit * 2),
                    )
                    vector_rows = [
                        {
                            "chunk_key": r[0],
                            "source_type": r[1],
                            "source_slug": r[2],
                            "title": r[3],
                            "content": r[4],
                            "metadata": r[5] or {},
                        }
                        for r in cur.fetchall()
                    ]

                cur.execute(
                    """
                    SELECT chunk_key, source_type, source_slug, title, content, metadata
                    FROM portfolio_chunks
                    WHERE search_tsv @@ websearch_to_tsquery('english', %s)
                    ORDER BY ts_rank_cd(search_tsv, websearch_to_tsquery('english', %s)) DESC
                    LIMIT %s
                    """,
                    (query, query, limit * 2),
                )
                fts_rows = [
                    {
                        "chunk_key": r[0],
                        "source_type": r[1],
                        "source_slug": r[2],
                        "title": r[3],
                        "content": r[4],
                        "metadata": r[5] or {},
                    }
                    for r in cur.fetchall()
                ]

        if not vector_rows and not fts_rows:
            return []
        return reciprocal_rank_fusion(vector_rows, fts_rows, limit=limit)

    def persist_dsa_commits(self, records: list[dict[str, Any]]) -> bool:
        """Upserts newly analyzed DSA commits using privileged owner `DATABASE_URL` only."""
        rw_url = self.settings.database_url.strip()
        if not rw_url.startswith("postgres") or not records:
            return False
        import psycopg

        with psycopg.connect(rw_url, connect_timeout=5) as conn:
            with conn.cursor() as cur:
                for rec in records:
                    cur.execute(
                        """
                        INSERT INTO dsa_commits (sha, commit_date, name, topic, complexity, url)
                        VALUES (%s, %s, %s, %s, %s, %s)
                        ON CONFLICT (sha) DO UPDATE SET
                          commit_date = EXCLUDED.commit_date,
                          name = EXCLUDED.name,
                          topic = EXCLUDED.topic,
                          complexity = EXCLUDED.complexity,
                          url = EXCLUDED.url
                        """,
                        (
                            rec["sha"],
                            rec["date"],
                            rec["name"],
                            rec["topic"],
                            rec["complexity"],
                            rec["url"],
                        ),
                    )
            conn.commit()
        return True
