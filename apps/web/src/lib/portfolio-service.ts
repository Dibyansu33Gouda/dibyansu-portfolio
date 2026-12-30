import { asc, desc, eq, sql } from 'drizzle-orm';
import { getDb, hasDatabaseUrl } from '@/db';
import { runSeed } from '@/db/seed';
import {
  certifications,
  dsaCommits,
  dsaSnapshots,
  fieldNotes,
  milestones,
  portfolioMeta,
  projects,
  skills,
} from '@/db/schema';
import {
  OWNER_PROFILE,
  SEED_CERTIFICATIONS,
  SEED_DSA_COMMITS,
  SEED_DSA_SNAPSHOT,
  SEED_FIELD_NOTES,
  SEED_META,
  SEED_MILESTONES,
  SEED_PROJECTS,
  SEED_SKILLS,
} from '@/db/seed-data';
import { getCachedOrFetch, invalidateCacheKeys } from './ratelimit';

export type DataSourceKind = 'database' | 'seed';

export interface PortfolioResult<T> {
  data: T;
  source: DataSourceKind;
  cacheHit: boolean;
}

async function queryOrSeed<T>(
  cacheKey: string,
  ttlSeconds: number,
  dbFetcher: () => Promise<T>,
  seedFallback: () => T,
): Promise<PortfolioResult<T>> {
  let resolvedSource: DataSourceKind = 'seed';
  const { data, cacheHit } = await getCachedOrFetch(cacheKey, ttlSeconds, async () => {
    if (!hasDatabaseUrl()) {
      resolvedSource = 'seed';
      return seedFallback();
    }
    try {
      const rows = await dbFetcher();
      resolvedSource = 'database';
      return rows;
    } catch (err) {
      console.error(`Neon query fallback for ${cacheKey}:`, err);
      resolvedSource = 'seed';
      return seedFallback();
    }
  });

  return { data, source: cacheHit ? (hasDatabaseUrl() ? 'database' : 'seed') : resolvedSource, cacheHit };
}

export async function getProjects(category?: string) {
  const normalized = category && category !== 'all' ? category.trim().toLowerCase() : 'all';
  return queryOrSeed(
    `portfolio:projects:${normalized}`,
    300,
    async () => {
      const db = getDb();
      let rows =
        normalized === 'all'
          ? await db.select().from(projects).orderBy(asc(projects.featuredOrder))
          : await db
              .select()
              .from(projects)
              .where(eq(projects.cat, normalized))
              .orderBy(asc(projects.featuredOrder));
      if (normalized === 'all' && SEED_PROJECTS.some((sp) => !rows.some((r) => r.slug === sp.slug))) {
        await ensureSeededIfEmpty();
        rows = await db.select().from(projects).orderBy(asc(projects.featuredOrder));
      } else if (rows.length === 0 && normalized === 'all') {
        return SEED_PROJECTS;
      }
      return rows;
    },
    () =>
      normalized === 'all'
        ? SEED_PROJECTS
        : SEED_PROJECTS.filter((p) => p.cat === normalized),
  );
}

export async function incrementProjectView(slug: string): Promise<{ slug: string; views: number; source: DataSourceKind }> {
  const targetSeed = SEED_PROJECTS.find((p) => p.slug === slug);
  if (!hasDatabaseUrl()) {
    return { slug, views: (targetSeed?.views ?? 1) + 1, source: 'seed' };
  }
  try {
    const db = getDb();
    const updated = await db
      .update(projects)
      .set({ views: sql`${projects.views} + 1`, updatedAt: new Date() })
      .where(eq(projects.slug, slug))
      .returning({ slug: projects.slug, views: projects.views });

    await invalidateCacheKeys(['portfolio:projects:all', 'portfolio:bundle:all']);
    if (updated[0]) {
      return { slug: updated[0].slug, views: updated[0].views, source: 'database' };
    }
  } catch (err) {
    console.error('Failed to increment project views in Neon:', err);
  }
  return { slug, views: targetSeed?.views ?? 1, source: 'seed' };
}

export async function getCertifications(category?: string) {
  const normalized = category && category !== 'all' ? category.trim().toLowerCase() : 'all';
  return queryOrSeed(
    `portfolio:certs:${normalized}`,
    600,
    async () => {
      const db = getDb();
      const rows =
        normalized === 'all'
          ? await db.select().from(certifications).orderBy(asc(certifications.sortOrder))
          : await db
              .select()
              .from(certifications)
              .where(eq(certifications.cat, normalized))
              .orderBy(asc(certifications.sortOrder));
      if (rows.length === 0 && normalized === 'all') return SEED_CERTIFICATIONS;
      return rows;
    },
    () =>
      normalized === 'all'
        ? SEED_CERTIFICATIONS
        : SEED_CERTIFICATIONS.filter((c) => c.cat === normalized),
  );
}

export async function getSkills(category?: string) {
  const normalized = category && category !== 'all' ? category.trim().toLowerCase() : 'all';
  return queryOrSeed(
    `portfolio:skills:${normalized}`,
    600,
    async () => {
      const db = getDb();
      const rows =
        normalized === 'all'
          ? await db.select().from(skills).orderBy(asc(skills.sortOrder))
          : await db
              .select()
              .from(skills)
              .where(eq(skills.category, normalized))
              .orderBy(asc(skills.sortOrder));
      if (rows.length === 0 && normalized === 'all') return SEED_SKILLS;
      return rows;
    },
    () =>
      normalized === 'all'
        ? SEED_SKILLS
        : SEED_SKILLS.filter((s) => s.category === normalized),
  );
}

export async function getFieldNotes() {
  return queryOrSeed(
    'portfolio:notes:all',
    600,
    async () => {
      const db = getDb();
      const rows = await db
        .select()
        .from(fieldNotes)
        .where(eq(fieldNotes.published, true))
        .orderBy(asc(fieldNotes.sortOrder));
      return rows.length > 0 ? rows : SEED_FIELD_NOTES;
    },
    () => SEED_FIELD_NOTES,
  );
}

function toDsaSnapshotDto(snap: {
  sourceRepo: string;
  roadmap: string;
  solved: number;
  currentStreak: number;
  longestStreak: number;
  totalCommits: number;
  profiles: Record<string, string>;
  topics: string[];
}) {
  return {
    sourceRepo: snap.sourceRepo,
    roadmap: snap.roadmap,
    solved: snap.solved,
    currentStreak: snap.currentStreak,
    longestStreak: snap.longestStreak,
    totalCommits: snap.totalCommits,
    profiles: snap.profiles,
    topics: snap.topics,
  };
}

export async function getDsaDashboard() {
  return queryOrSeed(
    'portfolio:dsa:dashboard',
    180,
    async () => {
      const db = getDb();
      const [snap] = await db.select().from(dsaSnapshots).limit(1);
      const commits = await db
        .select()
        .from(dsaCommits)
        .orderBy(desc(dsaCommits.commitDate))
        .limit(30);
      if (!snap) {
        return { snapshot: SEED_DSA_SNAPSHOT, commits: SEED_DSA_COMMITS };
      }
      return {
        snapshot: toDsaSnapshotDto(snap),
        commits: commits.length > 0 ? commits : SEED_DSA_COMMITS,
      };
    },
    () => ({ snapshot: SEED_DSA_SNAPSHOT, commits: SEED_DSA_COMMITS }),
  );
}

let _seedPromise: Promise<void> | null = null;

/**
 * Automatically populates an empty Postgres schema on first live request once tables exist,
 * so the user never has to enter portfolio rows manually after connecting DATABASE_URL.
 */
async function ensureSeededIfEmpty(): Promise<void> {
  if (!_seedPromise) {
    _seedPromise = runSeed()
      .then(() => undefined)
      .catch((err) => {
        _seedPromise = null;
        throw err;
      });
  }
  await _seedPromise;
}

export async function getPortfolioOverview() {
  return queryOrSeed(
    'portfolio:bundle:all',
    300,
    async () => {
      const db = getDb();
      let projRows = await db.select().from(projects).orderBy(asc(projects.featuredOrder));
      const needsSync =
        projRows.length === 0 ||
        SEED_PROJECTS.some((sp) => !projRows.some((r) => r.slug === sp.slug));
      if (needsSync) {
        await ensureSeededIfEmpty();
        projRows = await db.select().from(projects).orderBy(asc(projects.featuredOrder));
      }
      const [certRows, skillRows, noteRows, milestoneRows, metaRows, snapRows, commitRows] =
        await Promise.all([
          db.select().from(certifications).orderBy(asc(certifications.sortOrder)),
          db.select().from(skills).orderBy(asc(skills.sortOrder)),
          db.select().from(fieldNotes).orderBy(asc(fieldNotes.sortOrder)),
          db.select().from(milestones).orderBy(asc(milestones.sortOrder)),
          db.select().from(portfolioMeta),
          db.select().from(dsaSnapshots).limit(1),
          db.select().from(dsaCommits).orderBy(desc(dsaCommits.commitDate)).limit(20),
        ]);

      const metaMap = Object.fromEntries(metaRows.map((m) => [m.key, m.payload]));
      const snapshot = snapRows[0] ? toDsaSnapshotDto(snapRows[0]) : SEED_DSA_SNAPSHOT;

      return {
        profile: OWNER_PROFILE,
        projects: projRows.length ? projRows : SEED_PROJECTS,
        certifications: certRows.length ? certRows : SEED_CERTIFICATIONS,
        skills: skillRows.length ? skillRows : SEED_SKILLS,
        notes: noteRows.length ? noteRows : SEED_FIELD_NOTES,
        milestones: milestoneRows.length ? milestoneRows : SEED_MILESTONES,
        dsa: {
          snapshot,
          commits: commitRows.length ? commitRows : SEED_DSA_COMMITS,
        },
        meta: { ...SEED_META, ...metaMap },
      };
    },
    () => ({
      profile: OWNER_PROFILE,
      projects: SEED_PROJECTS,
      certifications: SEED_CERTIFICATIONS,
      skills: SEED_SKILLS,
      notes: SEED_FIELD_NOTES,
      milestones: SEED_MILESTONES,
      dsa: { snapshot: SEED_DSA_SNAPSHOT, commits: SEED_DSA_COMMITS },
      meta: SEED_META,
    }),
  );
}
