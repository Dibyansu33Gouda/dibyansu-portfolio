import fs from 'node:fs';
import path from 'node:path';
import {
  buildPortfolioChunks,
  SEED_CERTIFICATIONS,
  SEED_DSA_COMMITS,
  SEED_DSA_SNAPSHOT,
  SEED_FIELD_NOTES,
  SEED_META,
  SEED_MILESTONES,
  SEED_PROJECTS,
  SEED_SKILLS,
} from '../seed-data';

const sqlStr = (val: string | null | undefined): string => {
  if (val === null || val === undefined) return 'NULL';
  return `'${val.replaceAll("'", "''")}'`;
};

const sqlJson = (val: unknown): string => `${sqlStr(JSON.stringify(val))}::jsonb`;

const ddl = `-- Complete Neon Postgres Schema, pgvector HNSW, portfolio_rag_ro Role, and Full Seed Data
-- Run directly in Neon SQL Editor OR via \`npm run db:bootstrap\` in apps/web.

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS projects (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  cat text NOT NULL,
  status text NOT NULL,
  tag text NOT NULL,
  summary text NOT NULL,
  stack jsonb NOT NULL,
  logs jsonb NOT NULL,
  source_url text,
  demo_url text,
  views integer NOT NULL DEFAULT 0,
  featured_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS certifications (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  cat text NOT NULL,
  issuer text NOT NULL,
  description text NOT NULL,
  thumb_path text NOT NULL,
  asset_path text NOT NULL,
  blob_url text,
  verified boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS skills (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  category text NOT NULL,
  group_label text NOT NULL,
  level_pct integer NOT NULL,
  cadence_tag text,
  description text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS field_notes (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  tag text NOT NULL,
  read_time text NOT NULL,
  title text NOT NULL,
  teaser text NOT NULL,
  body text NOT NULL,
  code text NOT NULL,
  code_lang text NOT NULL DEFAULT 'python',
  published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dsa_snapshots (
  id serial PRIMARY KEY,
  source_repo text NOT NULL UNIQUE,
  roadmap text NOT NULL,
  solved integer NOT NULL DEFAULT 0,
  current_streak integer NOT NULL DEFAULT 0,
  longest_streak integer NOT NULL DEFAULT 0,
  total_commits integer NOT NULL DEFAULT 0,
  profiles jsonb NOT NULL,
  topics jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dsa_commits (
  id serial PRIMARY KEY,
  sha text NOT NULL UNIQUE,
  commit_date text NOT NULL,
  name text NOT NULL,
  topic text NOT NULL,
  complexity text NOT NULL DEFAULT 'O(n)',
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS milestones (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  tag text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  footer_label text NOT NULL,
  tone text NOT NULL DEFAULT 'muted',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS portfolio_meta (
  key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS portfolio_chunks (
  id serial PRIMARY KEY,
  chunk_key text NOT NULL UNIQUE,
  source_type text NOT NULL,
  source_slug text NOT NULL,
  title text NOT NULL,
  content text NOT NULL,
  metadata jsonb NOT NULL,
  embedding vector(1536),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id serial PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  inquiry_type text NOT NULL DEFAULT 'general',
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'queued',
  resend_id text,
  ip_hash text NOT NULL,
  user_agent_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_telemetry (
  id serial PRIMARY KEY,
  session_hash text NOT NULL,
  ip_hash text NOT NULL,
  provider text NOT NULL,
  model text NOT NULL,
  redirect_target text,
  citation_count integer NOT NULL DEFAULT 0,
  latency_ms integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'ok',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE portfolio_chunks
  ADD COLUMN IF NOT EXISTS search_tsv tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_portfolio_chunks_embedding_hnsw
  ON portfolio_chunks USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS idx_portfolio_chunks_tsv
  ON portfolio_chunks USING gin (search_tsv);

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
  projects, certifications, skills, field_notes, dsa_snapshots, dsa_commits, milestones, portfolio_meta, portfolio_chunks
TO portfolio_rag_ro;
REVOKE ALL ON contact_inquiries, chat_telemetry FROM portfolio_rag_ro;
`;

const inserts: string[] = [];

for (const p of SEED_PROJECTS) {
  inserts.push(
    `INSERT INTO projects (slug, name, cat, status, tag, summary, stack, logs, source_url, demo_url, views, featured_order) VALUES (${sqlStr(p.slug)}, ${sqlStr(p.name)}, ${sqlStr(p.cat)}, ${sqlStr(p.status)}, ${sqlStr(p.tag)}, ${sqlStr(p.summary)}, ${sqlJson(p.stack)}, ${sqlJson(p.logs)}, ${sqlStr(p.sourceUrl)}, ${sqlStr(p.demoUrl)}, ${p.views}, ${p.featuredOrder}) ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, cat=EXCLUDED.cat, status=EXCLUDED.status, tag=EXCLUDED.tag, summary=EXCLUDED.summary, stack=EXCLUDED.stack, logs=EXCLUDED.logs, source_url=EXCLUDED.source_url, demo_url=EXCLUDED.demo_url, featured_order=EXCLUDED.featured_order, updated_at=now();`,
  );
}

for (const c of SEED_CERTIFICATIONS) {
  inserts.push(
    `INSERT INTO certifications (slug, name, cat, issuer, description, thumb_path, asset_path, sort_order) VALUES (${sqlStr(c.slug)}, ${sqlStr(c.name)}, ${sqlStr(c.cat)}, ${sqlStr(c.issuer)}, ${sqlStr(c.description)}, ${sqlStr(c.thumbPath)}, ${sqlStr(c.assetPath)}, ${c.sortOrder}) ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, cat=EXCLUDED.cat, issuer=EXCLUDED.issuer, description=EXCLUDED.description, thumb_path=EXCLUDED.thumb_path, asset_path=EXCLUDED.asset_path, sort_order=EXCLUDED.sort_order;`,
  );
}

for (const s of SEED_SKILLS) {
  inserts.push(
    `INSERT INTO skills (slug, name, category, group_label, level_pct, cadence_tag, description, sort_order) VALUES (${sqlStr(s.slug)}, ${sqlStr(s.name)}, ${sqlStr(s.category)}, ${sqlStr(s.groupLabel)}, ${s.levelPct}, ${sqlStr(s.cadenceTag)}, ${sqlStr(s.description)}, ${s.sortOrder}) ON CONFLICT (slug) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category, group_label=EXCLUDED.group_label, level_pct=EXCLUDED.level_pct, cadence_tag=EXCLUDED.cadence_tag, description=EXCLUDED.description, sort_order=EXCLUDED.sort_order;`,
  );
}

for (const n of SEED_FIELD_NOTES) {
  inserts.push(
    `INSERT INTO field_notes (slug, tag, read_time, title, teaser, body, code, code_lang, sort_order) VALUES (${sqlStr(n.slug)}, ${sqlStr(n.tag)}, ${sqlStr(n.readTime)}, ${sqlStr(n.title)}, ${sqlStr(n.teaser)}, ${sqlStr(n.body)}, ${sqlStr(n.code)}, ${sqlStr(n.codeLang)}, ${n.sortOrder}) ON CONFLICT (slug) DO UPDATE SET tag=EXCLUDED.tag, read_time=EXCLUDED.read_time, title=EXCLUDED.title, teaser=EXCLUDED.teaser, body=EXCLUDED.body, code=EXCLUDED.code, code_lang=EXCLUDED.code_lang, sort_order=EXCLUDED.sort_order, updated_at=now();`,
  );
}

inserts.push(
  `INSERT INTO dsa_snapshots (source_repo, roadmap, solved, current_streak, longest_streak, total_commits, profiles, topics) VALUES (${sqlStr(SEED_DSA_SNAPSHOT.sourceRepo)}, ${sqlStr(SEED_DSA_SNAPSHOT.roadmap)}, ${SEED_DSA_SNAPSHOT.solved}, ${SEED_DSA_SNAPSHOT.currentStreak}, ${SEED_DSA_SNAPSHOT.longestStreak}, ${SEED_DSA_SNAPSHOT.totalCommits}, ${sqlJson(SEED_DSA_SNAPSHOT.profiles)}, ${sqlJson(SEED_DSA_SNAPSHOT.topics)}) ON CONFLICT (source_repo) DO UPDATE SET roadmap=EXCLUDED.roadmap, solved=EXCLUDED.solved, current_streak=EXCLUDED.current_streak, longest_streak=EXCLUDED.longest_streak, total_commits=EXCLUDED.total_commits, profiles=EXCLUDED.profiles, topics=EXCLUDED.topics, updated_at=now();`,
);

for (const d of SEED_DSA_COMMITS) {
  inserts.push(
    `INSERT INTO dsa_commits (sha, commit_date, name, topic, complexity, url) VALUES (${sqlStr(d.sha)}, ${sqlStr(d.commitDate)}, ${sqlStr(d.name)}, ${sqlStr(d.topic)}, ${sqlStr(d.complexity)}, ${sqlStr(d.url)}) ON CONFLICT (sha) DO UPDATE SET commit_date=EXCLUDED.commit_date, name=EXCLUDED.name, topic=EXCLUDED.topic, complexity=EXCLUDED.complexity, url=EXCLUDED.url;`,
  );
}

for (const m of SEED_MILESTONES) {
  inserts.push(
    `INSERT INTO milestones (slug, tag, title, description, footer_label, tone, sort_order) VALUES (${sqlStr(m.slug)}, ${sqlStr(m.tag)}, ${sqlStr(m.title)}, ${sqlStr(m.description)}, ${sqlStr(m.footerLabel)}, ${sqlStr(m.tone)}, ${m.sortOrder}) ON CONFLICT (slug) DO UPDATE SET tag=EXCLUDED.tag, title=EXCLUDED.title, description=EXCLUDED.description, footer_label=EXCLUDED.footer_label, tone=EXCLUDED.tone, sort_order=EXCLUDED.sort_order;`,
  );
}

for (const [k, payload] of Object.entries(SEED_META)) {
  inserts.push(
    `INSERT INTO portfolio_meta (key, payload) VALUES (${sqlStr(k)}, ${sqlJson(payload)}) ON CONFLICT (key) DO UPDATE SET payload=EXCLUDED.payload, updated_at=now();`,
  );
}

for (const c of buildPortfolioChunks()) {
  inserts.push(
    `INSERT INTO portfolio_chunks (chunk_key, source_type, source_slug, title, content, metadata) VALUES (${sqlStr(c.chunkKey)}, ${sqlStr(c.sourceType)}, ${sqlStr(c.sourceSlug)}, ${sqlStr(c.title)}, ${sqlStr(c.content)}, ${sqlJson(c.metadata)}) ON CONFLICT (chunk_key) DO UPDATE SET source_type=EXCLUDED.source_type, source_slug=EXCLUDED.source_slug, title=EXCLUDED.title, content=EXCLUDED.content, metadata=EXCLUDED.metadata, updated_at=now();`,
  );
}

const outPath = path.resolve(import.meta.dirname, './full_schema_and_seed.sql');
fs.writeFileSync(outPath, `${ddl}\n${inserts.join('\n')}\n`, 'utf8');
console.log(`Generated ${outPath} with ${inserts.length} seed statements.`);
