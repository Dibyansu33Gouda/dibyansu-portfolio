import type { ProjectItem, ViewId } from '@/types/portfolio';

export type ArchitectureLayerId = 'client' | 'api' | 'inference' | 'data';

export interface ArchitectureLayerSpec {
  id: ArchitectureLayerId;
  layerNumber: '01' | '02' | '03' | '04';
  role: string;
  shortLabel: string;
  slabLabel: string;
  techStack: string;
  stackTags: string[];
  engineeringDetail: string;
  telemetryBadge: string;
}

export interface ArchitectureSystemSpec {
  id: string;
  indexLabel: string;
  name: string;
  shortName: string;
  status: string;
  tagline: string;
  summary: string;
  caseStudyTarget: {
    view: ViewId;
    slug?: string;
    label: string;
  };
  demoUrl?: string | null;
  sourceUrl?: string | null;
  layers: [
    ArchitectureLayerSpec,
    ArchitectureLayerSpec,
    ArchitectureLayerSpec,
    ArchitectureLayerSpec,
  ];
}

const PORTFOLIO_RAG_SYSTEM: Omit<ArchitectureSystemSpec, 'indexLabel'> = {
  id: 'portfolio-rag-copilot',
  name: 'Portfolio RAG Copilot',
  shortName: 'Portfolio RAG',
  status: 'Live · Hybrid RAG',
  tagline: 'Next.js 16 + FastAPI + Groq/Gemini + Neon pgvector',
  summary:
    'Dual-signal Reciprocal Rank Fusion AI assistant connecting Cmd+K Spotlight UI to Neon pgvector HNSW, GIN full-text search, and multi-provider failover.',
  caseStudyTarget: {
    view: 'skills',
    slug: 'ai-rag',
    label: 'Inspect Case Study',
  },
  sourceUrl: 'https://github.com/Dibyansu33Gouda',
  demoUrl: null,
  layers: [
    {
      id: 'client',
      layerNumber: '01',
      role: 'Client / Interface Layer',
      shortLabel: 'Client UI',
      slabLabel: 'CLIENT UI',
      techStack: 'Next.js 16 · Cmd+K Spotlight Copilot',
      stackTags: ['Next.js 16', 'Spotlight UI', 'BotID'],
      engineeringDetail:
        'Cmd+K AI Copilot drawer dispatches grounded queries to /api/chat with BotID verification and clickable citation pills.',
      telemetryBadge: 'Edge /api/chat',
    },
    {
      id: 'api',
      layerNumber: '02',
      role: 'API & Validation Layer',
      shortLabel: 'API & Auth',
      slabLabel: 'API & AUTH',
      techStack: 'Vercel BFF + FastAPI · Pydantic V2',
      stackTags: ['HMAC-SHA256', 'Zod', 'FastAPI'],
      engineeringDetail:
        'Signs Vercel-to-Render payloads with timestamped HMAC-SHA256 headers, strict Zod checks, and Pydantic V2 response contracts.',
      telemetryBadge: 'HMAC + Zod guarded',
    },
    {
      id: 'inference',
      layerNumber: '03',
      role: 'AI Inference / Model Layer',
      shortLabel: 'RAG + LLM',
      slabLabel: 'LLM ENGINE',
      techStack: 'Groq Primary + Gemini 1536d Failover',
      stackTags: ['Groq LLM', 'Gemini Failover', '1536d Vectors'],
      engineeringDetail:
        'Embeds queries via gemini-embedding-001 and routes completions through Groq with automatic Gemini and edge lexical failover.',
      telemetryBadge: '3-tier failover',
    },
    {
      id: 'data',
      layerNumber: '04',
      role: 'Data & Persistence Layer',
      shortLabel: 'Vector + Redis',
      slabLabel: 'PGVECTOR + REDIS',
      techStack: 'Neon Postgres · pgvector HNSW · Upstash Redis',
      stackTags: ['Neon Postgres', 'pgvector HNSW', 'Upstash Redis'],
      engineeringDetail:
        'Fuses HNSW cosine similarity and GIN tsvector FTS over 33+ chunks through read-only portfolio_rag_ro + Redis rate limits.',
      telemetryBadge: '91.2% cache hit',
    },
  ],
};

function buildCareerCompassSystem(project?: ProjectItem): Omit<ArchitectureSystemSpec, 'indexLabel'> {
  return {
    id: project?.slug ?? 'career-compass-ai',
    name: project?.name ?? 'CareerCompass AI',
    shortName: project?.name ?? 'CareerCompass AI',
    status: project?.status ?? 'Live · Flagship',
    tagline: project?.tag ?? 'Next.js 15 + FastAPI + Groq Llama 3.3',
    summary:
      project?.summary ??
      'Resume-to-roadmap generator built for the Google Vibe Coding Hackathon with strict Pydantic V2 schemas and 380ms P95 inference.',
    caseStudyTarget: {
      view: 'projects',
      slug: project?.slug ?? 'career-compass-ai',
      label: 'Inspect Case Study',
    },
    sourceUrl: project?.sourceUrl ?? 'https://github.com/Dibyansu33Gouda/career-compass-ai',
    demoUrl:
      project?.demoUrl ??
      'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
    layers: [
      {
        id: 'client',
        layerNumber: '01',
        role: 'Client / Interface Layer',
        shortLabel: 'Client UI',
        slabLabel: 'CLIENT UI',
        techStack: 'Next.js 15 App Router · Streaming UI',
        stackTags: ['Next.js 15', 'App Router', 'React SSR'],
        engineeringDetail:
          'Streams resume inputs and renders deterministic multi-week skill roadmaps with optimistic role presets in 42ms SSR.',
        telemetryBadge: '42ms SSR stream',
      },
      {
        id: 'api',
        layerNumber: '02',
        role: 'API & Validation Layer',
        shortLabel: 'API & Schema',
        slabLabel: 'FASTAPI + V2',
        techStack: 'FastAPI · Pydantic V2 · CORS Allowlist',
        stackTags: ['FastAPI', 'Pydantic V2', 'Render API'],
        engineeringDetail:
          'Enforces strict extra=forbid Pydantic V2 schema validation and explicit Vercel-to-Render CORS preflight allowlists in 11ms.',
        telemetryBadge: '11ms schema check',
      },
      {
        id: 'inference',
        layerNumber: '03',
        role: 'AI Inference / Model Layer',
        shortLabel: 'LLM Engine',
        slabLabel: 'GROQ LLAMA 3.3',
        techStack: 'Groq Llama 3.3 70B Versatile',
        stackTags: ['Groq Cloud', 'Llama 3.3 70B', 'JSON Mode'],
        engineeringDetail:
          'Executes llama-3.3-70b-versatile with strict response_format JSON outputs, delivering structured roadmaps at 380ms P95.',
        telemetryBadge: '380ms P95 latency',
      },
      {
        id: 'data',
        layerNumber: '04',
        role: 'Data & Persistence Layer',
        shortLabel: 'State & Cache',
        slabLabel: 'VERCEL + REDIS',
        techStack: 'Vercel + Render · Role Baselines & Redis',
        stackTags: ['Role Baselines', 'Stateless JSON', 'Redis Cache'],
        engineeringDetail:
          'Pairs deterministic skill-gap baselines with validated roadmap contracts and Upstash Redis telemetry caching.',
        telemetryBadge: 'Zero parse drift',
      },
    ],
  };
}

function buildGenericAiSystem(project: ProjectItem): Omit<ArchitectureSystemSpec, 'indexLabel'> {
  return {
    id: project.slug,
    name: project.name,
    shortName: project.name,
    status: project.status,
    tagline: project.tag,
    summary: project.summary,
    caseStudyTarget: {
      view: 'projects',
      slug: project.slug,
      label: 'Inspect Case Study',
    },
    sourceUrl: project.sourceUrl,
    demoUrl: project.demoUrl,
    layers: [
      {
        id: 'client',
        layerNumber: '01',
        role: 'Client / Interface Layer',
        shortLabel: 'Client UI',
        slabLabel: 'CLIENT UI',
        techStack: project.stack[0] ?? 'Next.js App Router',
        stackTags: project.stack.slice(0, 2),
        engineeringDetail: project.summary,
        telemetryBadge: project.status,
      },
      {
        id: 'api',
        layerNumber: '02',
        role: 'API & Validation Layer',
        shortLabel: 'API & Schema',
        slabLabel: 'API GATEWAY',
        techStack: project.stack[1] ?? 'FastAPI + Pydantic V2',
        stackTags: project.stack.slice(1, 3),
        engineeringDetail: project.logs[1] ?? 'Strict boundary schema validation & CORS controls.',
        telemetryBadge: 'Validated contract',
      },
      {
        id: 'inference',
        layerNumber: '03',
        role: 'AI Inference / Model Layer',
        shortLabel: 'LLM Engine',
        slabLabel: 'AI ENGINE',
        techStack: project.stack[2] ?? 'LLM Inference Engine',
        stackTags: project.stack.slice(2, 4),
        engineeringDetail: project.logs[0] ?? 'Low-latency structured AI inference pipeline.',
        telemetryBadge: 'Structured JSON',
      },
      {
        id: 'data',
        layerNumber: '04',
        role: 'Data & Persistence Layer',
        shortLabel: 'Data & Store',
        slabLabel: 'DATA LAYER',
        techStack: project.stack[3] ?? 'Postgres + Redis',
        stackTags: project.stack.slice(-2),
        engineeringDetail:
          project.logs[2] ?? 'Persistent telemetry and deterministic runtime configuration.',
        telemetryBadge: 'Verified store',
      },
    ],
  };
}

/**
 * Builds the ordered list of inspectable 4-layer AI systems from canonical project records.
 * Loads CareerCompass AI as System 01, Portfolio RAG Copilot as System 02, and automatically
 * appends any additional `cat === 'ai'` projects added to the portfolio dataset.
 */
export function buildArchitectureSystems(projects: ProjectItem[]): ArchitectureSystemSpec[] {
  const careerCompass = projects.find((p) => p.slug === 'career-compass-ai');
  const extraAiProjects = projects.filter(
    (p) => p.cat === 'ai' && p.slug !== 'career-compass-ai',
  );

  const rawSystems: Array<Omit<ArchitectureSystemSpec, 'indexLabel'>> = [
    buildCareerCompassSystem(careerCompass),
    ...extraAiProjects.map(buildGenericAiSystem),
    PORTFOLIO_RAG_SYSTEM,
  ];

  return rawSystems.map((sys, idx) => ({
    ...sys,
    indexLabel: String(idx + 1).padStart(2, '0'),
  }));
}
