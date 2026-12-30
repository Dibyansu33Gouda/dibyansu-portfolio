import type { ProjectItem, ViewId } from '@/types/portfolio';

export type WalkthroughStepId = 'client' | 'api' | 'inference' | 'data';

export interface WalkthroughBrandIcon {
  name: string;
  src: string;
  lightSurface?: boolean;
}

export interface WalkthroughStepSpec {
  id: WalkthroughStepId;
  stepNumber: '01' | '02' | '03' | '04';
  title: string;
  subtitle: string;
  latency: string;
  brandColor: string;
  endpoint: string;
  detail: string;
  icons: [WalkthroughBrandIcon, WalkthroughBrandIcon];
}

export interface WalkthroughSystemSpec {
  id: string;
  indexLabel: string;
  name: string;
  shortName: string;
  status: string;
  urlDisplay: string;
  liveUrl: string | null;
  previewImage: string;
  previewAlt: string;
  placeholderPath: string;
  caseStudyTarget: {
    view: ViewId;
    slug?: string;
    label: string;
  };
  steps: [
    WalkthroughStepSpec,
    WalkthroughStepSpec,
    WalkthroughStepSpec,
    WalkthroughStepSpec,
  ];
}

const OFFICIAL_ICONS = {
  nextjs: {
    name: 'Next.js',
    src: 'https://cdn.simpleicons.org/nextdotjs/FFFFFF',
  },
  vercel: {
    name: 'Vercel',
    src: 'https://cdn.simpleicons.org/vercel/FFFFFF',
  },
  fastapi: {
    name: 'FastAPI',
    src: 'https://cdn.simpleicons.org/fastapi/009688',
  },
  pydantic: {
    name: 'Pydantic',
    src: 'https://cdn.simpleicons.org/pydantic/E92063',
  },
  groq: {
    name: 'Groq',
    src: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/groq.svg',
    lightSurface: true,
  },
  metaLlama: {
    name: 'Meta Llama',
    src: 'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/meta-color.svg',
  },
  postgresql: {
    name: 'PostgreSQL',
    src: 'https://cdn.simpleicons.org/postgresql/4169E1',
  },
  redis: {
    name: 'Redis',
    src: 'https://cdn.simpleicons.org/redis/FF4438',
  },
  flutter: {
    name: 'Flutter',
    src: 'https://cdn.simpleicons.org/flutter/02569B',
  },
  google: {
    name: 'Google ML Kit',
    src: 'https://cdn.simpleicons.org/google/4285F4',
  },
} as const satisfies Record<string, WalkthroughBrandIcon>;

function buildCareerCompassSystem(
  project?: ProjectItem,
): Omit<WalkthroughSystemSpec, 'indexLabel'> {
  return {
    id: project?.slug ?? 'career-compass-ai',
    name: project?.name ?? 'CareerCompass AI',
    shortName: project?.name ?? 'CareerCompass AI',
    status: project?.status ?? 'Live · Flagship',
    urlDisplay: 'careercompass.vercel.app',
    liveUrl:
      project?.demoUrl ??
      'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
    previewImage: '/images/projects/careercompass-preview.png',
    previewAlt: 'CareerCompass AI live web application preview',
    placeholderPath: 'public/images/projects/careercompass-preview.png',
    caseStudyTarget: {
      view: 'projects',
      slug: project?.slug ?? 'career-compass-ai',
      label: 'Inspect Case Study',
    },
    steps: [
      {
        id: 'client',
        stepNumber: '01',
        title: 'Client UI',
        subtitle: 'Next.js 15 + Vercel',
        latency: '42ms',
        brandColor: '#e2e8f0',
        endpoint: 'app/page.tsx · Streaming SSR',
        detail:
          'Captures resume context, target engineering role, and 30/60/90-day horizon in Next.js App Router, streaming optimistic roadmap phases from Vercel Edge.',
        icons: [OFFICIAL_ICONS.nextjs, OFFICIAL_ICONS.vercel],
      },
      {
        id: 'api',
        stepNumber: '02',
        title: 'API & Validation',
        subtitle: 'FastAPI + Pydantic V2',
        latency: '18ms',
        brandColor: '#009688',
        endpoint: 'POST /api/roadmap · extra="forbid"',
        detail:
          'FastAPI async gateway on Render enforces strict Pydantic V2 schema contracts and explicit Vercel-to-Render CORS origin allowlists before inference.',
        icons: [OFFICIAL_ICONS.fastapi, OFFICIAL_ICONS.pydantic],
      },
      {
        id: 'inference',
        stepNumber: '03',
        title: 'AI Inference',
        subtitle: 'Groq · Llama 3.3 70B',
        latency: '380ms',
        brandColor: '#F55036',
        endpoint: 'llama-3.3-70b-versatile · json_object',
        detail:
          'Groq LPU runs Llama 3.3 70B with strict JSON object output mode, generating ranked skill gaps and weekly deliverables at 380ms P95.',
        icons: [OFFICIAL_ICONS.groq, OFFICIAL_ICONS.metaLlama],
      },
      {
        id: 'data',
        stepNumber: '04',
        title: 'Database & Cache',
        subtitle: 'PostgreSQL + Redis',
        latency: '12ms',
        brandColor: '#4169E1',
        endpoint: 'Postgres Telemetry + Redis Cache',
        detail:
          'Persists project telemetry in Neon Postgres while Upstash Redis serves cached baseline role roadmaps and sliding-window rate limits.',
        icons: [OFFICIAL_ICONS.postgresql, OFFICIAL_ICONS.redis],
      },
    ],
  };
}

const PORTFOLIO_RAG_SYSTEM: Omit<WalkthroughSystemSpec, 'indexLabel'> = {
  id: 'portfolio-rag-copilot',
  name: 'Portfolio RAG',
  shortName: 'Portfolio RAG',
  status: 'Live · Hybrid RAG',
  urlDisplay: 'dibyansu.dev/copilot',
  liveUrl: null,
  previewImage: '/images/projects/portfolio-rag-preview.png',
  previewAlt: 'Portfolio Hybrid RAG Copilot live interface preview',
  placeholderPath: 'public/images/projects/portfolio-rag-preview.png',
  caseStudyTarget: {
    view: 'skills',
    slug: 'ai-rag',
    label: 'Inspect Case Study',
  },
  steps: [
    {
      id: 'client',
      stepNumber: '01',
      title: 'Client UI',
      subtitle: 'Next.js 16 + Vercel',
      latency: '38ms',
      brandColor: '#e2e8f0',
      endpoint: 'SpotlightModal.tsx · /api/chat',
      detail:
        'Cmd+K Spotlight Copilot dispatches grounded natural-language questions through the Vercel BFF with BotID verification and clickable source citations.',
      icons: [OFFICIAL_ICONS.nextjs, OFFICIAL_ICONS.vercel],
    },
    {
      id: 'api',
      stepNumber: '02',
      title: 'API & Validation',
      subtitle: 'FastAPI + Pydantic V2',
      latency: '22ms',
      brandColor: '#009688',
      endpoint: 'POST /api/v1/chat · HMAC-SHA256 + Zod',
      detail:
        'Vercel BFF signs requests with timestamped HMAC-SHA256 headers and Zod sanitization while FastAPI enforces strict Pydantic V2 response schemas.',
      icons: [OFFICIAL_ICONS.fastapi, OFFICIAL_ICONS.pydantic],
    },
    {
      id: 'inference',
      stepNumber: '03',
      title: 'AI Inference',
      subtitle: 'Groq + Llama / Gemini',
      latency: '340ms',
      brandColor: '#F55036',
      endpoint: 'Groq Primary · Gemini 1536d Failover',
      detail:
        'Generates 1536-dim query embeddings and routes completions through Groq LPU with automatic Gemini failover and deterministic edge lexical fallback.',
      icons: [OFFICIAL_ICONS.groq, OFFICIAL_ICONS.metaLlama],
    },
    {
      id: 'data',
      stepNumber: '04',
      title: 'Database & Cache',
      subtitle: 'PostgreSQL + Redis',
      latency: '14ms',
      brandColor: '#4169E1',
      endpoint: 'pgvector HNSW + GIN FTS · Redis',
      detail:
        'Runs Reciprocal Rank Fusion across pgvector HNSW cosine distance and Postgres GIN tsvector over 33+ portfolio chunks via read-only portfolio_rag_ro.',
      icons: [OFFICIAL_ICONS.postgresql, OFFICIAL_ICONS.redis],
    },
  ],
};

function buildAuthentixSystem(
  project: ProjectItem,
): Omit<WalkthroughSystemSpec, 'indexLabel'> {
  return {
    id: project.slug,
    name: project.name,
    shortName: project.name,
    status: project.status,
    urlDisplay: 'authentix.app · Private Repo',
    liveUrl:
      'https://drive.google.com/file/d/1GTryft20-NTWC5BgoIFjWUBrkogp7QRK/view?usp=drive_link',
    previewImage: '/images/projects/authentix-preview.png',
    previewAlt:
      'Authentix desktop view displaying the 1930 Cyber Helpline alert, bilingual EN/HI switch, and AI deepfake screening controls',
    placeholderPath: 'public/images/projects/authentix-preview.png',
    caseStudyTarget: {
      view: 'projects',
      slug: project.slug,
      label: 'Inspect Case Study',
    },
    steps: [
      {
        id: 'client',
        stepNumber: '01',
        title: 'Client UI',
        subtitle: 'Flutter + ML Kit OCR',
        latency: '36ms',
        brandColor: '#02569B',
        endpoint: 'Flutter App · EN/HI + 1930 Dialer',
        detail:
          'Cross-platform Flutter client runs on-device Google ML Kit OCR, 1930 Panic-Mode dialer, and persistent 2h/3h IT Rules 2026 takedown countdown.',
        icons: [OFFICIAL_ICONS.flutter, OFFICIAL_ICONS.google],
      },
      {
        id: 'api',
        stepNumber: '02',
        title: 'API & Validation',
        subtitle: 'FastAPI + Pydantic V2',
        latency: '19ms',
        brandColor: '#009688',
        endpoint: 'POST /api/screen · Multimodal Upload',
        detail:
          'FastAPI endpoint validates image, audio, and video evidence payloads with strict Pydantic contracts and offline heuristic failover.',
        icons: [OFFICIAL_ICONS.fastapi, OFFICIAL_ICONS.pydantic],
      },
      {
        id: 'inference',
        stepNumber: '03',
        title: 'AI Inference',
        subtitle: 'Groq Qwen / Whisper / Llama',
        latency: '395ms',
        brandColor: '#F55036',
        endpoint: 'Groq Multimodal · Deepfake Screening',
        detail:
          'Runs Groq Qwen, Whisper, and Llama screening pipelines to score manipulation signals across visual frames, speech, and OCR text.',
        icons: [OFFICIAL_ICONS.groq, OFFICIAL_ICONS.metaLlama],
      },
      {
        id: 'data',
        stepNumber: '04',
        title: 'Database & Cache',
        subtitle: 'BSA Section 63 + Cache',
        latency: '15ms',
        brandColor: '#4169E1',
        endpoint: 'SHA-256 Hash · PDF FIR Export',
        detail:
          'Computes deterministic SHA-256 forensic hashes for Section 63 BSA evidence certificates and exports ready-to-file cybercrime PDF reports.',
        icons: [OFFICIAL_ICONS.postgresql, OFFICIAL_ICONS.redis],
      },
    ],
  };
}

function buildGenericAiSystem(
  project: ProjectItem,
): Omit<WalkthroughSystemSpec, 'indexLabel'> {
  return {
    id: project.slug,
    name: project.name,
    shortName: project.name,
    status: project.status,
    urlDisplay: `${project.slug}.vercel.app`,
    liveUrl: project.demoUrl,
    previewImage: `/images/projects/${project.slug}-preview.png`,
    previewAlt: `${project.name} live application preview`,
    placeholderPath: `public/images/projects/${project.slug}-preview.png`,
    caseStudyTarget: {
      view: 'projects',
      slug: project.slug,
      label: 'Inspect Case Study',
    },
    steps: [
      {
        id: 'client',
        stepNumber: '01',
        title: 'Client UI',
        subtitle: project.stack[0] ?? 'Next.js + Vercel',
        latency: '42ms',
        brandColor: '#e2e8f0',
        endpoint: 'App Router Edge SSR',
        detail: project.summary,
        icons: [OFFICIAL_ICONS.nextjs, OFFICIAL_ICONS.vercel],
      },
      {
        id: 'api',
        stepNumber: '02',
        title: 'API & Validation',
        subtitle: project.stack[1] ?? 'FastAPI + Pydantic V2',
        latency: '18ms',
        brandColor: '#009688',
        endpoint: 'Validated REST Boundary',
        detail: project.logs[1] ?? 'Strict boundary schema validation and CORS protection.',
        icons: [OFFICIAL_ICONS.fastapi, OFFICIAL_ICONS.pydantic],
      },
      {
        id: 'inference',
        stepNumber: '03',
        title: 'AI Inference',
        subtitle: project.stack[2] ?? 'Groq · Llama 3.3',
        latency: '380ms',
        brandColor: '#F55036',
        endpoint: 'Structured LLM Pipeline',
        detail: project.logs[0] ?? 'Low-latency structured AI completion pipeline.',
        icons: [OFFICIAL_ICONS.groq, OFFICIAL_ICONS.metaLlama],
      },
      {
        id: 'data',
        stepNumber: '04',
        title: 'Database & Cache',
        subtitle: project.stack[3] ?? 'PostgreSQL + Redis',
        latency: '12ms',
        brandColor: '#4169E1',
        endpoint: 'Postgres + Redis Store',
        detail: project.logs[2] ?? 'Persistent telemetry and low-latency cache layer.',
        icons: [OFFICIAL_ICONS.postgresql, OFFICIAL_ICONS.redis],
      },
    ],
  };
}

/**
 * Builds the ordered list of inspectable AI systems for the Live System Walkthrough.
 * Loads CareerCompass AI as System 01, Portfolio RAG as System 02, and automatically
 * appends any additional `cat === 'ai'` entries added to the canonical projects dataset.
 */
export function buildWalkthroughSystems(
  projects: ProjectItem[],
): WalkthroughSystemSpec[] {
  const careerCompass = projects.find((p) => p.slug === 'career-compass-ai');
  const authentix = projects.find((p) => p.slug === 'authentix');
  const extraAiProjects = projects.filter(
    (p) =>
      p.cat === 'ai' &&
      p.slug !== 'career-compass-ai' &&
      p.slug !== 'authentix',
  );

  const rawSystems: Array<Omit<WalkthroughSystemSpec, 'indexLabel'>> = [
    buildCareerCompassSystem(careerCompass),
    ...(authentix ? [buildAuthentixSystem(authentix)] : []),
    ...extraAiProjects.map(buildGenericAiSystem),
    PORTFOLIO_RAG_SYSTEM,
  ];

  return rawSystems.map((sys, idx) => ({
    ...sys,
    indexLabel: String(idx + 1).padStart(2, '0'),
  }));
}
