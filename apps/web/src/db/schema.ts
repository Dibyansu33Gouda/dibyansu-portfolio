import {
  boolean,
  customType,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

/**
 * Custom pgvector column type stored as vector(1536) for gemini-embedding-001.
 * Serializes JS number[] to pgvector bracket literal and parses string output back.
 */
export const vector1536 = customType<{
  data: number[];
  driverData: string;
}>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value: number[]): string {
    return `[${value.map((n) => (Number.isFinite(n) ? n : 0)).join(',')}]`;
  },
  fromDriver(value: string): number[] {
    if (!value) return [];
    const trimmed = value.trim().replace(/^\[|\]$/g, '');
    if (!trimmed) return [];
    return trimmed.split(',').map((part) => Number.parseFloat(part));
  },
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  cat: text('cat').notNull(),
  status: text('status').notNull(),
  tag: text('tag').notNull(),
  summary: text('summary').notNull(),
  stack: jsonb('stack').$type<string[]>().notNull(),
  logs: jsonb('logs').$type<string[]>().notNull(),
  sourceUrl: text('source_url'),
  demoUrl: text('demo_url'),
  views: integer('views').notNull().default(0),
  featuredOrder: integer('featured_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const certifications = pgTable('certifications', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  cat: text('cat').notNull(),
  issuer: text('issuer').notNull(),
  description: text('description').notNull(),
  thumbPath: text('thumb_path').notNull(),
  assetPath: text('asset_path').notNull(),
  blobUrl: text('blob_url'),
  verified: boolean('verified').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const skills = pgTable('skills', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(), // all | ai | data | frontend
  groupLabel: text('group_label').notNull(), // Languages | Frameworks & Infra | Data & AI Pipelines
  levelPct: integer('level_pct').notNull(),
  cadenceTag: text('cadence_tag'),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const fieldNotes = pgTable('field_notes', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  tag: text('tag').notNull(),
  readTime: text('read_time').notNull(),
  title: text('title').notNull(),
  teaser: text('teaser').notNull(),
  body: text('body').notNull(),
  code: text('code').notNull(),
  codeLang: text('code_lang').notNull().default('python'),
  published: boolean('published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const dsaSnapshots = pgTable('dsa_snapshots', {
  id: serial('id').primaryKey(),
  sourceRepo: text('source_repo').notNull().unique(),
  roadmap: text('roadmap').notNull(),
  solved: integer('solved').notNull().default(0),
  currentStreak: integer('current_streak').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  totalCommits: integer('total_commits').notNull().default(0),
  profiles: jsonb('profiles').$type<Record<string, string>>().notNull(),
  topics: jsonb('topics').$type<string[]>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const dsaCommits = pgTable('dsa_commits', {
  id: serial('id').primaryKey(),
  sha: text('sha').notNull().unique(),
  commitDate: text('commit_date').notNull(),
  name: text('name').notNull(),
  topic: text('topic').notNull(),
  complexity: text('complexity').notNull().default('O(n)'),
  url: text('url').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const milestones = pgTable('milestones', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  tag: text('tag').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  footerLabel: text('footer_label').notNull(),
  tone: text('tone').notNull().default('muted'),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const portfolioMeta = pgTable('portfolio_meta', {
  key: text('key').primaryKey(),
  payload: jsonb('payload').$type<unknown>().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const portfolioChunks = pgTable('portfolio_chunks', {
  id: serial('id').primaryKey(),
  chunkKey: text('chunk_key').notNull().unique(),
  sourceType: text('source_type').notNull(),
  sourceSlug: text('source_slug').notNull(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull(),
  embedding: vector1536('embedding'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Restricted tables: NEVER granted SELECT to portfolio_rag_ro
export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  inquiryType: text('inquiry_type').notNull().default('general'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('queued'),
  resendId: text('resend_id'),
  ipHash: text('ip_hash').notNull(),
  userAgentHash: text('user_agent_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const chatTelemetry = pgTable('chat_telemetry', {
  id: serial('id').primaryKey(),
  sessionHash: text('session_hash').notNull(),
  ipHash: text('ip_hash').notNull(),
  provider: text('provider').notNull(),
  model: text('model').notNull(),
  redirectTarget: text('redirect_target'),
  citationCount: integer('citation_count').notNull().default(0),
  latencyMs: integer('latency_ms').notNull().default(0),
  status: text('status').notNull().default('ok'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export type ProjectRow = typeof projects.$inferSelect;
export type CertificationRow = typeof certifications.$inferSelect;
export type SkillRow = typeof skills.$inferSelect;
export type FieldNoteRow = typeof fieldNotes.$inferSelect;
export type DsaSnapshotRow = typeof dsaSnapshots.$inferSelect;
export type DsaCommitRow = typeof dsaCommits.$inferSelect;
export type MilestoneRow = typeof milestones.$inferSelect;
