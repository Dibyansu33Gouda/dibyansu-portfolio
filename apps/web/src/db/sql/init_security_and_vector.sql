-- Neon Postgres initialization: pgvector HNSW, FTS tsvector, and least-privilege RAG role.
-- Run as Neon DB owner AFTER `npx drizzle-kit push`.

CREATE EXTENSION IF NOT EXISTS vector;

-- Generated full-text search column for Hybrid RRF retrieval
ALTER TABLE portfolio_chunks
  ADD COLUMN IF NOT EXISTS search_tsv tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_portfolio_chunks_embedding_hnsw
  ON portfolio_chunks
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_portfolio_chunks_tsv
  ON portfolio_chunks
  USING gin (search_tsv);

-- Create or update least-privilege read-only role for AI RAG tool calls.
-- Replace CHANGE_ME_STRONG_RO_PASSWORD before running in production.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'portfolio_rag_ro') THEN
    CREATE ROLE portfolio_rag_ro LOGIN PASSWORD 'CHANGE_ME_STRONG_RO_PASSWORD';
  END IF;
END
$$;

REVOKE ALL ON SCHEMA public FROM portfolio_rag_ro;
GRANT USAGE ON SCHEMA public TO portfolio_rag_ro;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM portfolio_rag_ro;
GRANT SELECT ON
  projects,
  certifications,
  skills,
  field_notes,
  dsa_snapshots,
  dsa_commits,
  milestones,
  portfolio_meta,
  portfolio_chunks
TO portfolio_rag_ro;

-- Explicitly revoke access to private/PII and telemetry tables (defense-in-depth)
REVOKE ALL ON contact_inquiries, chat_telemetry FROM portfolio_rag_ro;
