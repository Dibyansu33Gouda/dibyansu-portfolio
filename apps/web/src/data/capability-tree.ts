import type { ViewId } from '@/types/portfolio';

export type TreeActionLink =
  | { label: string; kind: 'project'; projectSlug: string; view: 'projects' }
  | { label: string; kind: 'cert'; certSlug: string; view: 'certifications' }
  | { label: string; kind: 'note'; noteSlug: string; view: 'notes' }
  | { label: string; kind: 'view'; view: ViewId }
  | { label: string; kind: 'external'; url: string };

export interface TreeProjectBuilt {
  name: string;
  description: string;
  projectSlug?: string;
  repoUrl?: string;
  demoUrl?: string;
}

export interface SkillBranchNode {
  id: string;
  name: string;
  badge: string;
  tone: 'accent' | 'green' | 'neutral';
  role: string;
  position: [number, number, number];
  curveLift: [number, number, number];
  evidenceTitle: string;
  evidenceDetail: string;
  projectsBuilt: TreeProjectBuilt[];
  achievements?: string[];
  actions: TreeActionLink[];
}

export interface SkillTreePillar {
  id: string;
  name: string;
  domain: 'ai' | 'data' | 'frontend';
  cadence: string;
  tone: 'accent' | 'green';
  accentHex: string;
  lightAccentHex: string;
  secondaryHex: string;
  tagline: string;
  trunkBasePosition: [number, number, number];
  rootPosition: [number, number, number];
  rootSummary: string;
  rootAchievements: string[];
  branches: SkillBranchNode[];
}

export const SKILL_TREE_PILLARS: SkillTreePillar[] = [
  {
    id: 'python',
    name: 'Python 3.12',
    domain: 'ai',
    cadence: 'Daily Driver',
    tone: 'green',
    accentHex: '#30d158',
    lightAccentHex: '#16803c',
    secondaryHex: '#38bdf8',
    tagline: 'Backend APIs, Pandas pipelines & Striver DSA',
    trunkBasePosition: [0, -2.02, 0],
    rootPosition: [0, -0.52, 0],
    rootSummary:
      'Daily primary runtime powering CareerCompass AI, FIFA 2026 Per-90 EDA, CLI tooling, and Striver A2Z algorithmic practice.',
    rootAchievements: [
      'Cisco Python Essentials 1 & 2',
      'Kaggle Pandas Certified',
      '25+ Striver Commits',
    ],
    branches: [
      {
        id: 'pandas',
        name: 'Pandas',
        badge: 'Daily · Certified',
        tone: 'green',
        role: 'Groupby & Per-90 EDA',
        position: [-2.95, 0.55, 0.45],
        curveLift: [-1.15, 0.1, 0.25],
        evidenceTitle: 'FIFA 2026 Player EDA + Kaggle Pandas Certificate',
        evidenceDetail:
          'Refactored minutes-played filtering and per-90 normalization into explicit .copy().assign() chains with zero SettingWithCopyWarning.',
        projectsBuilt: [
          {
            name: 'FIFA 2026 Player EDA',
            description:
              'Cleaned player scouting telemetry and built warning-free groupby and per-90 normalization chains in Pandas.',
            projectSlug: 'fifa-2026-player-analysis',
            repoUrl: 'https://github.com/Dibyansu33Gouda/kaggle_practice_dataset',
          },
        ],
        achievements: ['Kaggle Pandas Certificate'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'fifa-2026-player-analysis', view: 'projects' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'kaggle-pandas', view: 'certifications' },
          { label: 'Read Note', kind: 'note', noteSlug: 'pandas-per-90-chained-assignment', view: 'notes' },
          { label: 'GitHub Repo', kind: 'external', url: 'https://github.com/Dibyansu33Gouda/kaggle_practice_dataset' },
        ],
      },
      {
        id: 'numpy',
        name: 'NumPy',
        badge: 'Daily Data',
        tone: 'green',
        role: 'Vectorized Array Math',
        position: [-1.85, 1.48, 0.85],
        curveLift: [-0.95, 0.28, 0.42],
        evidenceTitle: 'FIFA 2026 Numeric Telemetry Normalization',
        evidenceDetail:
          'Vectorized array aggregations, boolean masking, and zero-division guards replacing pure-Python loops for scouting metrics.',
        projectsBuilt: [
          {
            name: 'FIFA 2026 Player Telemetry',
            description:
              'Vectorized array operations and zero-division masks across multi-thousand-row match performance datasets.',
            projectSlug: 'fifa-2026-player-analysis',
            repoUrl: 'https://github.com/Dibyansu33Gouda/kaggle_practice_dataset',
          },
        ],
        achievements: ['Kaggle Data Pipeline Practice'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'fifa-2026-player-analysis', view: 'projects' },
          { label: 'Read Note', kind: 'note', noteSlug: 'pandas-per-90-chained-assignment', view: 'notes' },
          { label: 'GitHub Repo', kind: 'external', url: 'https://github.com/Dibyansu33Gouda/kaggle_practice_dataset' },
        ],
      },
      {
        id: 'fastapi',
        name: 'FastAPI',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Async REST & CORS APIs',
        position: [-0.68, 1.72, -0.35],
        curveLift: [-0.32, 0.42, -0.18],
        evidenceTitle: 'CareerCompass AI & Portfolio RAG Backend (Render)',
        evidenceDetail:
          'Non-blocking async endpoints, strict CORS allowlists, lifespan DB pooling, and HMAC-signed BFF boundaries under sub-400ms P95.',
        projectsBuilt: [
          {
            name: 'CareerCompass AI Backend',
            description:
              'Async FastAPI inference service deployed on Render with CORS allowlists, lifespan pooling, and sub-400ms P95 responses.',
            projectSlug: 'career-compass-ai',
            repoUrl: 'https://github.com/Dibyansu33Gouda/career-compass-ai',
            demoUrl: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
          },
        ],
        achievements: ['Google × CN VIBE2SHIP Hackathon', 'Live Render Production API'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'career-compass-ai', view: 'projects' },
          { label: 'Live Demo', kind: 'external', url: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/' },
          { label: 'Read Note', kind: 'note', noteSlug: 'fastapi-cors-pydantic-v2-render', view: 'notes' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'vibe2ship-hackathon', view: 'certifications' },
        ],
      },
      {
        id: 'pydantic',
        name: 'Pydantic V2',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Strict Schema Contracts',
        position: [0.76, 1.68, 0.62],
        curveLift: [0.38, 0.42, 0.32],
        evidenceTitle: 'CareerCompass AI Structured JSON Validation',
        evidenceDetail:
          'Enforces extra="forbid" model validation on LLM responses and API inputs so parse drift never reaches Postgres or the UI.',
        projectsBuilt: [
          {
            name: 'CareerCompass AI Schema Contracts',
            description:
              'Validates Groq Llama 3.3 structured JSON roadmaps and strict extra="forbid" API boundaries with zero parse drift.',
            projectSlug: 'career-compass-ai',
            repoUrl: 'https://github.com/Dibyansu33Gouda/career-compass-ai',
          },
        ],
        achievements: ['Zero Parse Drift in Prod'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'career-compass-ai', view: 'projects' },
          { label: 'Read Note', kind: 'note', noteSlug: 'careercompass-groq-llama-3-3', view: 'notes' },
          { label: 'GitHub Repo', kind: 'external', url: 'https://github.com/Dibyansu33Gouda/career-compass-ai' },
        ],
      },
      {
        id: 'pytest-cli',
        name: 'Pytest & CLI',
        badge: 'Shipped',
        tone: 'neutral',
        role: 'CI Suites & JSON Stores',
        position: [1.92, 1.38, -0.32],
        curveLift: [0.98, 0.28, -0.18],
        evidenceTitle: 'Python Todo CLI + FastAPI Verification Suite',
        evidenceDetail:
          'Deterministic ID-based JSON task manager paired with isolated pytest checks covering failover routing and HMAC verification.',
        projectsBuilt: [
          {
            name: 'Python Todo CLI',
            description:
              'Deterministic ID-based CLI task manager with atomic JSON persistence, priority sorting, and deadline filtering.',
            projectSlug: 'python-todo-cli',
            repoUrl: 'https://github.com/Dibyansu33Gouda/python-todo-cli2',
          },
        ],
        achievements: ['Cisco Python Essentials 2 (OOP & Modules)'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'python-todo-cli', view: 'projects' },
          { label: 'GitHub Repo', kind: 'external', url: 'https://github.com/Dibyansu33Gouda/python-todo-cli2' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'cisco-python-essentials-2', view: 'certifications' },
        ],
      },
      {
        id: 'python-dsa',
        name: 'DSA & Tkinter',
        badge: '25+ Commits',
        tone: 'green',
        role: 'Algorithms & Event Loops',
        position: [2.98, 0.52, 0.48],
        curveLift: [1.2, 0.08, 0.24],
        evidenceTitle: 'DSA_practice_Dib Tracker + Python Snake & Calculator',
        evidenceDetail:
          'Consistent GitHub commits across Binary Search, Heaps (heapq), Monotonic Stacks, DP, and frame-locked desktop GUIs.',
        projectsBuilt: [
          {
            name: 'Striver A2Z DSA & Desktop Tkinter Suite',
            description:
              '27 solved problems in Binary Search, Heaps, Stacks & DP alongside frame-locked Snake and Calculator desktop GUIs.',
            projectSlug: 'snake-game',
            repoUrl: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib',
          },
        ],
        achievements: ['25+ Striver Commits', 'Cisco Python Essentials 1'],
        actions: [
          { label: 'Open DSA Tracker', kind: 'view', view: 'dsa' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'cisco-python-essentials-1', view: 'certifications' },
          { label: 'DSA Repo', kind: 'external', url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib' },
          { label: 'Inspect Archive', kind: 'project', projectSlug: 'snake-game', view: 'projects' },
        ],
      },
    ],
  },
  {
    id: 'ai-rag',
    name: 'AI, RAG & Inference',
    domain: 'ai',
    cadence: 'Live in Prod',
    tone: 'accent',
    accentHex: '#2997ff',
    lightAccentHex: '#0071e3',
    secondaryHex: '#818cf8',
    tagline: 'Groq / Gemini routing & hybrid vector search',
    trunkBasePosition: [0, -2.02, 0],
    rootPosition: [0, -0.52, 0],
    rootSummary:
      'Production LLM routing across Groq & Gemini, 1536d Neon pgvector + FTS fusion, and cryptographic BFF guardrails.',
    rootAchievements: [
      'Microsoft GenAI & Agents',
      'IBM AI Fundamentals',
      'HP LIFE AI',
      'Google × CN VIBE2SHIP',
    ],
    branches: [
      {
        id: 'groq-llm',
        name: 'Groq Inference',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Fast Structured LLMs',
        position: [-2.65, 0.52, 0.5],
        curveLift: [-1.1, 0.08, 0.25],
        evidenceTitle: 'CareerCompass AI + Portfolio Assistant Primary Router',
        evidenceDetail:
          'Runs low-latency structured completions (gpt-oss-120b / Llama 3.3) with automatic cloud provider failover.',
        projectsBuilt: [
          {
            name: 'CareerCompass AI',
            description:
              'Powers sub-400ms P95 resume-to-roadmap generation via Groq Llama 3.3 70B with automatic provider failover.',
            projectSlug: 'career-compass-ai',
            repoUrl: 'https://github.com/Dibyansu33Gouda/career-compass-ai',
            demoUrl: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
          },
        ],
        achievements: ['Google × CN VIBE2SHIP Hackathon', 'Microsoft GenAI & Agents'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'career-compass-ai', view: 'projects' },
          { label: 'Live Demo', kind: 'external', url: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'microsoft-genai-and-agents', view: 'certifications' },
          { label: 'Read Note', kind: 'note', noteSlug: 'careercompass-groq-llama-3-3', view: 'notes' },
        ],
      },
      {
        id: 'gemini-ai',
        name: 'Gemini + Vectors',
        badge: 'Live in Prod',
        tone: 'accent',
        role: '1536d Embeddings & Fallback',
        position: [-1.08, 1.56, -0.28],
        curveLift: [-0.62, 0.32, -0.15],
        evidenceTitle: 'gemini-embedding-001 + Resilient Gemini Failover',
        evidenceDetail:
          'Embeds portfolio chunks into 1536-dimensional vectors stored in Neon pgvector and backs up Groq during rate limits.',
        projectsBuilt: [
          {
            name: 'Portfolio Hybrid RAG Copilot',
            description:
              'Generates 1536-dimensional gemini-embedding-001 vectors for 33+ knowledge chunks and serves live failover completions.',
            repoUrl: 'https://github.com/Dibyansu33Gouda',
          },
        ],
        achievements: ['IBM AI Fundamentals', 'HP LIFE AI for Beginners'],
        actions: [
          { label: 'View IBM Cert', kind: 'cert', certSlug: 'ibm-ai-fundamentals', view: 'certifications' },
          { label: 'View HP Cert', kind: 'cert', certSlug: 'hp-life-ai-for-beginners', view: 'certifications' },
          { label: 'Explore Live Hero', kind: 'view', view: 'home' },
          { label: 'Read Note', kind: 'note', noteSlug: 'careercompass-groq-llama-3-3', view: 'notes' },
        ],
      },
      {
        id: 'pgvector-rrf',
        name: 'Hybrid RRF RAG',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Vector + Postgres FTS',
        position: [1.12, 1.6, 0.58],
        curveLift: [0.62, 0.32, 0.28],
        evidenceTitle: 'Dual-Signal Reciprocal Rank Fusion over Portfolio Chunks',
        evidenceDetail:
          'Merges HNSW cosine similarity with Postgres GIN full-text ranking through an isolated read-only DB role.',
        projectsBuilt: [
          {
            name: 'Dual-Signal RRF Retrieval Engine',
            description:
              'Combines Neon pgvector HNSW cosine distance with Postgres GIN tsvector ranking for grounded portfolio citations.',
          },
        ],
        achievements: ['Grounded Citations Only', 'Read-Role DB Isolation'],
        actions: [
          { label: 'View Architecture', kind: 'view', view: 'home' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'vibe2ship-hackathon', view: 'certifications' },
        ],
      },
      {
        id: 'ai-guardrails',
        name: 'Security Guardrails',
        badge: 'Hardened',
        tone: 'accent',
        role: 'HMAC, Zod & BotGuard',
        position: [2.68, 0.48, -0.25],
        curveLift: [1.12, 0.08, -0.12],
        evidenceTitle: 'Signed Vercel BFF to Render API Boundary',
        evidenceDetail:
          'Enforces timestamped HMAC-SHA256 signatures, sliding-window rate limits, input sanitization, and prompt-extraction filters.',
        projectsBuilt: [
          {
            name: 'Hardened BFF & Skill Sandbox API',
            description:
              'Secures AI endpoints with HMAC-SHA256 signatures, Upstash Redis sliding-window rate limits, BotID, and strict Zod checks.',
            projectSlug: 'career-compass-ai',
          },
        ],
        achievements: ['11/11 BFF Security Vitest Suite', 'Zero Raw PII Exposure'],
        actions: [
          { label: 'Test Skill Sandbox', kind: 'view', view: 'projects' },
          { label: 'Read Note', kind: 'note', noteSlug: 'fastapi-cors-pydantic-v2-render', view: 'notes' },
        ],
      },
    ],
  },
  {
    id: 'data-cloud',
    name: 'SQL, Neon & C',
    domain: 'data',
    cadence: 'Live Infra',
    tone: 'green',
    accentHex: '#14b8a6',
    lightAccentHex: '#0d9488',
    secondaryHex: '#30d158',
    tagline: 'Serverless Postgres, S3 storage & C systems',
    trunkBasePosition: [0, -2.02, 0],
    rootPosition: [0, -0.52, 0],
    rootSummary:
      'Serverless Neon Postgres 18 with Drizzle ORM, S3 credential buckets, HNSW/GIN indexing, and foundational C systems.',
    rootAchievements: [
      '8 Certs on Neon S3 Storage',
      'portfolio_rag_ro Least Privilege',
      'LCS & Kruskals in C',
    ],
    branches: [
      {
        id: 'neon-pg',
        name: 'Neon Postgres 18',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Drizzle ORM & Branching',
        position: [-2.65, 0.5, 0.45],
        curveLift: [-1.1, 0.08, 0.22],
        evidenceTitle: 'Primary Serverless Portfolio DB + portfolio_rag_ro Role',
        evidenceDetail:
          'Powers projects, certs, field notes, DSA commits, and Neon Functions with parameterized queries and read-role isolation.',
        projectsBuilt: [
          {
            name: 'Portfolio v2 Serverless Data Layer',
            description:
              'Persists projects, certifications, notes, and live DSA snapshots in Neon Postgres 18 via Drizzle ORM with seed fallback.',
          },
        ],
        achievements: ['Read-Only RAG Role Isolation', 'Read-Through Caching'],
        actions: [
          { label: 'Open System Overview', kind: 'view', view: 'home' },
          { label: 'Inspect Projects', kind: 'view', view: 'projects' },
        ],
      },
      {
        id: 'neon-storage',
        name: 'Neon S3 Storage',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Credential Asset Buckets',
        position: [-1.05, 1.54, -0.25],
        curveLift: [-0.6, 0.3, -0.14],
        evidenceTitle: '8 Verified Certification PDFs & Thumbnails in S3',
        evidenceDetail:
          'Stores high-resolution Cisco, Microsoft, IBM, Kaggle, HP LIFE, Google, and HackerRank credential files on Neon branch storage.',
        projectsBuilt: [
          {
            name: 'Verified Credential S3 Pipeline',
            description:
              'Syncs and serves all 8 certification PDFs and PNG previews via Neon Storage with automatic local static asset fallback.',
          },
        ],
        achievements: ['8 Verified Credentials Stored'],
        actions: [
          { label: 'Inspect All 8 Certs', kind: 'view', view: 'certifications' },
          { label: 'Preview Kaggle Cert', kind: 'cert', certSlug: 'kaggle-pandas', view: 'certifications' },
        ],
      },
      {
        id: 'sql-indexing',
        name: 'SQL & Indexing',
        badge: 'Daily Data',
        tone: 'accent',
        role: 'HNSW, GIN & Schemas',
        position: [1.1, 1.58, 0.56],
        curveLift: [0.62, 0.32, 0.28],
        evidenceTitle: 'Indexed Portfolio Schema & Analytical Queries',
        evidenceDetail:
          'Combines pgvector HNSW vector indexes with GIN tsvector indexes and clean relational constraints.',
        projectsBuilt: [
          {
            name: 'Hybrid Vector & Relational SQL Schema',
            description:
              'Indexes 1536d embeddings with HNSW vector_cosine_ops alongside GIN full-text search and strict relational constraints.',
          },
        ],
        achievements: ['Dual-Index Hybrid Retrieval'],
        actions: [
          { label: 'Read Engineering Notes', kind: 'view', view: 'notes' },
          { label: 'Inspect Projects', kind: 'view', view: 'projects' },
        ],
      },
      {
        id: 'c-systems',
        name: 'C (Core Systems)',
        badge: 'Foundations',
        tone: 'neutral',
        role: 'Memory, Pointers & DP',
        position: [2.66, 0.48, -0.24],
        curveLift: [1.12, 0.08, -0.12],
        evidenceTitle: 'University Systems Coursework & LCS in C',
        evidenceDetail:
          'Grounds algorithm design in manual memory layout, pointer bounds, recursion stacks, and dynamic programming.',
        projectsBuilt: [
          {
            name: 'LCS & Core Algorithms in C',
            description:
              'Implemented Longest Common Subsequence DP tables, pointer arithmetic, and low-level memory bounds in C.',
            repoUrl:
              'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/98774d926f2fb8d02dc7671feaaca8a5266155de',
          },
        ],
        achievements: ['B.Tech CSE Systems Coursework', 'Committed LCS in C'],
        actions: [
          { label: 'Open DSA Tracker', kind: 'view', view: 'dsa' },
          {
            label: 'View C Commit',
            kind: 'external',
            url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/98774d926f2fb8d02dc7671feaaca8a5266155de',
          },
        ],
      },
    ],
  },
  {
    id: 'js-web',
    name: 'JavaScript & Web UI',
    domain: 'frontend',
    cadence: 'JS Certified',
    tone: 'accent',
    accentHex: '#6e6bf5',
    lightAccentHex: '#4f46e5',
    secondaryHex: '#2997ff',
    tagline: 'Next.js 16 App Router, Canvas 3D & Glass UI',
    trunkBasePosition: [0, -2.02, 0],
    rootPosition: [0, -0.52, 0],
    rootSummary:
      'Next.js 16 App Router, React 19 spatial interfaces, WebGL / Three.js 3D experiences, and HackerRank certified JavaScript.',
    rootAchievements: [
      'HackerRank JavaScript (Basic)',
      'Next.js 16 + R3F Spatial UI',
      'Vercel Production Live',
    ],
    branches: [
      {
        id: 'js-es6',
        name: 'JavaScript (ES6+)',
        badge: 'Certified',
        tone: 'green',
        role: 'Async Fetch & DOM State',
        position: [-2.68, 0.52, 0.48],
        curveLift: [-1.12, 0.08, 0.24],
        evidenceTitle: 'HackerRank JavaScript (Basic) Certified',
        evidenceDetail:
          'Drives interactive client state, Web Audio tactile ticks, live GitHub REST sync, and Spotlight command navigation.',
        projectsBuilt: [
          {
            name: 'Live GitHub Sync & Spotlight Engine',
            description:
              'Coordinates async GitHub REST commits, Web Audio API tactile ticks, and Command+K search without external bloat.',
            repoUrl:
              'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/f37a52db2dc6bbe4f7b2300a9d49c68013d6fd95',
          },
        ],
        achievements: ['HackerRank JavaScript (Basic) Certificate'],
        actions: [
          { label: 'View Certificate', kind: 'cert', certSlug: 'javascript-basic', view: 'certifications' },
          {
            label: 'JS DSA Commit',
            kind: 'external',
            url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/f37a52db2dc6bbe4f7b2300a9d49c68013d6fd95',
          },
        ],
      },
      {
        id: 'nextjs-react',
        name: 'Next.js 16 + React',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'SSR, BFF & Vercel Deploy',
        position: [-1.1, 1.56, -0.26],
        curveLift: [-0.62, 0.32, -0.14],
        evidenceTitle: 'Portfolio v2 + CareerCompass AI Frontend',
        evidenceDetail:
          'Server-rendered initial Postgres data with automatic seed fallback and clean client-side view switching.',
        projectsBuilt: [
          {
            name: 'Portfolio v2 & CareerCompass AI UI',
            description:
              'Combines Next.js SSR hydration with resilient BFF routes, strict CSP security headers, and instant view transitions.',
            projectSlug: 'career-compass-ai',
            repoUrl: 'https://github.com/Dibyansu33Gouda/career-compass-ai',
            demoUrl: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
          },
        ],
        achievements: ['Vercel Production Deploy', 'Google × CN VIBE2SHIP'],
        actions: [
          { label: 'Inspect Project', kind: 'project', projectSlug: 'career-compass-ai', view: 'projects' },
          { label: 'Live Demo', kind: 'external', url: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/' },
          { label: 'View Certificate', kind: 'cert', certSlug: 'vibe2ship-hackathon', view: 'certifications' },
        ],
      },
      {
        id: 'canvas-3d',
        name: 'Canvas 3D / WebGL',
        badge: 'Interactive',
        tone: 'accent',
        role: '360° Globe & R3F Tree',
        position: [1.14, 1.58, 0.56],
        curveLift: [0.64, 0.32, 0.28],
        evidenceTitle: 'Interactive Dotted Globe, 3D Core & Spatial R3F Tree',
        evidenceDetail:
          'Pointer-reactive Fibonacci globe rotation, 5-mode procedural wireframes, and this React Three Fiber spatial capability tree.',
        projectsBuilt: [
          {
            name: '3D Spatial Engine & R3F Tree Stage',
            description:
              'Combines a 380-point Fibonacci 3D globe, 5-mode morph core, and animated Three.js spline tree running at 60fps.',
          },
        ],
        achievements: ['Zero-CDN CSP-Safe WebGL Pipeline'],
        actions: [
          { label: 'Open 3D Home Stage', kind: 'view', view: 'home' },
          { label: 'Inspect Projects', kind: 'view', view: 'projects' },
        ],
      },
      {
        id: 'liquid-glass',
        name: 'Spatial CSS & Motion',
        badge: 'Design System',
        tone: 'neutral',
        role: 'Dark/Light Optics & Motion',
        position: [2.66, 0.48, -0.24],
        curveLift: [1.12, 0.08, -0.12],
        evidenceTitle: 'Apple-Inspired Spatial Interface & Motion Craft',
        evidenceDetail:
          'Dual-theme token palette, frosted pearl & obsidian glass surfaces, spring physics, and reduced-motion accessibility.',
        projectsBuilt: [
          {
            name: 'Liquid Glass Spatial Design System',
            description:
              'Crafted specular glass surfaces, dual-theme CSS variables, Framer Motion transitions, and responsive zero-overflow grids.',
          },
        ],
        achievements: ['Reduced-Motion Accessible'],
        actions: [
          { label: 'Explore Home Showcase', kind: 'view', view: 'home' },
          { label: 'View Certifications', kind: 'view', view: 'certifications' },
        ],
      },
    ],
  },
];