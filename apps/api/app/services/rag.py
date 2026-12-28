from __future__ import annotations

import math
from typing import Any

from app.core.config import Settings
from app.db.repository import PortfolioRepository


def _l2_normalize(values: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in values)) or 1.0
    return [v / norm for v in values]


def embed_query_gemini(query: str, settings: Settings) -> list[float] | None:
    """Computes a 1536-dim L2-normalized RETRIEVAL_QUERY embedding using google-genai."""
    key = settings.gemini_api_key.strip()
    if not key or key.startswith("AIza_your"):
        return None
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=key)
        response = client.models.embed_content(
            model="gemini-embedding-001",
            contents=query,
            config=types.EmbedContentConfig(
                task_type="RETRIEVAL_QUERY",
                output_dimensionality=1536,
            ),
        )
        if not response.embeddings:
            return None
        values = list(response.embeddings[0].values or [])
        return _l2_normalize(values) if values else None
    except Exception:
        return None


def retrieve_portfolio_context(
    query: str,
    repo: PortfolioRepository,
    settings: Settings,
    limit: int = 5,
) -> tuple[list[dict[str, Any]], str]:
    """Retrieves top grounded portfolio chunks along with the active retrieval mode."""
    vec = embed_query_gemini(query, settings) if settings.database_rag_ro_url else None
    return repo.search_chunks_hybrid(query, query_embedding=vec, limit=limit)


def format_retrieved_context(chunks: list[dict[str, Any]]) -> str:
    """Formats retrieved chunks safely inside explicit XML boundary tags."""
    blocks = []
    for i, c in enumerate(chunks, start=1):
        blocks.append(
            f"[{i}] ({c['source_type']}:{c['source_slug']}) {c['title']}\n{c['content']}"
        )
    joined = "\n\n".join(blocks)
    return f"<retrieved_context>\n{joined}\n</retrieved_context>"
