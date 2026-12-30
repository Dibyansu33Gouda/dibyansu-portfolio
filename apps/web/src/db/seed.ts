import { sql } from 'drizzle-orm';
import { invalidateCacheKeys } from '../lib/ratelimit';
import { getDb } from './index';
import {
  certifications,
  dsaCommits,
  dsaSnapshots,
  fieldNotes,
  milestones,
  portfolioChunks,
  portfolioMeta,
  projects,
  skills,
} from './schema';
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
} from './seed-data';

async function generateGeminiEmbedding(text: string): Promise<number[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey.startsWith('AIza_your')) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'models/gemini-embedding-001',
      content: { parts: [{ text }] },
      taskType: 'RETRIEVAL_DOCUMENT',
      outputDimensionality: 1536,
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini embedding request failed (${res.status})`);
  }
  const data = (await res.json()) as { embedding?: { values?: number[] } };
  const raw = data.embedding?.values;
  if (!raw || raw.length === 0) return null;

  const norm = Math.sqrt(raw.reduce((acc, v) => acc + v * v, 0)) || 1;
  return raw.map((v) => v / norm);
}

export async function runSeed(): Promise<{
  projects: number;
  certifications: number;
  skills: number;
  notes: number;
  dsaCommits: number;
  chunks: number;
  embeddedChunks: number;
}> {
  const db = getDb();

  for (const project of SEED_PROJECTS) {
    await db
      .insert(projects)
      .values(project)
      .onConflictDoUpdate({
        target: projects.slug,
        set: {
          name: project.name,
          cat: project.cat,
          status: project.status,
          tag: project.tag,
          summary: project.summary,
          stack: project.stack,
          logs: project.logs,
          sourceUrl: project.sourceUrl,
          demoUrl: project.demoUrl,
          featuredOrder: project.featuredOrder,
          updatedAt: new Date(),
        },
      });
  }

  for (const cert of SEED_CERTIFICATIONS) {
    await db
      .insert(certifications)
      .values(cert)
      .onConflictDoUpdate({
        target: certifications.slug,
        set: {
          name: cert.name,
          cat: cert.cat,
          issuer: cert.issuer,
          description: cert.description,
          thumbPath: cert.thumbPath,
          assetPath: cert.assetPath,
          sortOrder: cert.sortOrder,
        },
      });
  }

  for (const skill of SEED_SKILLS) {
    await db
      .insert(skills)
      .values(skill)
      .onConflictDoUpdate({
        target: skills.slug,
        set: {
          name: skill.name,
          category: skill.category,
          groupLabel: skill.groupLabel,
          levelPct: skill.levelPct,
          cadenceTag: skill.cadenceTag,
          description: skill.description,
          sortOrder: skill.sortOrder,
        },
      });
  }

  for (const note of SEED_FIELD_NOTES) {
    await db
      .insert(fieldNotes)
      .values(note)
      .onConflictDoUpdate({
        target: fieldNotes.slug,
        set: {
          tag: note.tag,
          readTime: note.readTime,
          title: note.title,
          teaser: note.teaser,
          body: note.body,
          code: note.code,
          codeLang: note.codeLang,
          sortOrder: note.sortOrder,
          updatedAt: new Date(),
        },
      });
  }

  await db
    .insert(dsaSnapshots)
    .values(SEED_DSA_SNAPSHOT)
    .onConflictDoUpdate({
      target: dsaSnapshots.sourceRepo,
      set: {
        roadmap: SEED_DSA_SNAPSHOT.roadmap,
        solved: SEED_DSA_SNAPSHOT.solved,
        currentStreak: SEED_DSA_SNAPSHOT.currentStreak,
        longestStreak: SEED_DSA_SNAPSHOT.longestStreak,
        totalCommits: SEED_DSA_SNAPSHOT.totalCommits,
        profiles: SEED_DSA_SNAPSHOT.profiles,
        topics: SEED_DSA_SNAPSHOT.topics,
        updatedAt: new Date(),
      },
    });

  for (const commit of SEED_DSA_COMMITS) {
    await db
      .insert(dsaCommits)
      .values(commit)
      .onConflictDoUpdate({
        target: dsaCommits.sha,
        set: {
          commitDate: commit.commitDate,
          name: commit.name,
          topic: commit.topic,
          complexity: commit.complexity,
          url: commit.url,
        },
      });
  }

  for (const milestone of SEED_MILESTONES) {
    await db
      .insert(milestones)
      .values(milestone)
      .onConflictDoUpdate({
        target: milestones.slug,
        set: {
          tag: milestone.tag,
          title: milestone.title,
          description: milestone.description,
          footerLabel: milestone.footerLabel,
          tone: milestone.tone,
          sortOrder: milestone.sortOrder,
        },
      });
  }

  for (const [key, payload] of Object.entries(SEED_META)) {
    await db
      .insert(portfolioMeta)
      .values({ key, payload })
      .onConflictDoUpdate({
        target: portfolioMeta.key,
        set: { payload, updatedAt: sql`now()` },
      });
  }

  const chunks = buildPortfolioChunks();
  let embeddedChunks = 0;

  for (const chunk of chunks) {
    let embedding: number[] | null = null;
    try {
      embedding = await generateGeminiEmbedding(`${chunk.title}\n${chunk.content}`);
      if (embedding) embeddedChunks += 1;
    } catch {
      embedding = null;
    }

    await db
      .insert(portfolioChunks)
      .values({
        ...chunk,
        embedding,
      })
      .onConflictDoUpdate({
        target: portfolioChunks.chunkKey,
        set: {
          sourceType: chunk.sourceType,
          sourceSlug: chunk.sourceSlug,
          title: chunk.title,
          content: chunk.content,
          metadata: chunk.metadata,
          ...(embedding ? { embedding } : {}),
          updatedAt: new Date(),
        },
      });
  }

  await invalidateCacheKeys([
    'portfolio:bundle:all',
    'portfolio:projects:all',
    'portfolio:projects:ai',
    'portfolio:projects:data',
    'portfolio:projects:cli',
    'portfolio:skills:all',
    'portfolio:skills:ai',
    'portfolio:skills:data',
    'portfolio:skills:frontend',
    'portfolio:certs:all',
    'portfolio:notes:all',
    'portfolio:dsa:dashboard',
  ]);

  return {
    projects: SEED_PROJECTS.length,
    certifications: SEED_CERTIFICATIONS.length,
    skills: SEED_SKILLS.length,
    notes: SEED_FIELD_NOTES.length,
    dsaCommits: SEED_DSA_COMMITS.length,
    chunks: chunks.length,
    embeddedChunks,
  };
}
