/**
 * Canonical portfolio seed dataset extracted verbatim from Dibyansu's portfolio v7 & DSA tracker.
 * Used by Postgres seed scripts, Next.js read-through BFF fallback, and RAG chunk generation.
 */

export interface SeedProject {
  slug: string;
  name: string;
  cat: 'ai' | 'data' | 'cli';
  status: string;
  tag: string;
  summary: string;
  stack: string[];
  logs: string[];
  sourceUrl: string | null;
  demoUrl: string | null;
  views: number;
  featuredOrder: number;
}

export interface SeedCertification {
  slug: string;
  name: string;
  cat: 'python' | 'ai' | 'hackathon' | 'js';
  issuer: string;
  description: string;
  thumbPath: string;
  assetPath: string;
  sortOrder: number;
}

export interface SeedSkill {
  slug: string;
  name: string;
  category: 'ai' | 'data' | 'frontend';
  groupLabel: 'Languages' | 'Frameworks & Infra' | 'Data & AI Pipelines';
  levelPct: number;
  cadenceTag: string | null;
  description: string;
  sortOrder: number;
}

export interface SeedFieldNote {
  slug: string;
  tag: string;
  readTime: string;
  title: string;
  teaser: string;
  body: string;
  code: string;
  codeLang: string;
  sortOrder: number;
}

export interface SeedDsaCommit {
  sha: string;
  commitDate: string;
  name: string;
  topic: string;
  complexity: string;
  url: string;
}

export interface SeedMilestone {
  slug: string;
  tag: string;
  title: string;
  description: string;
  footerLabel: string;
  tone: 'muted' | 'green' | 'accent';
  sortOrder: number;
}

export interface PortfolioChunkSeed {
  chunkKey: string;
  sourceType: 'profile' | 'project' | 'certification' | 'skill' | 'note' | 'dsa' | 'milestone';
  sourceSlug: string;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
}

export const OWNER_PROFILE = {
  name: 'Dibyansu Gouda',
  role: 'B.Tech CSE · Sem 3 · NIST University · Applied AI & Full-Stack Engineer',
  location: 'Berhampur, Odisha, India',
  email: 'babugoudaa44@gmail.com',
  github: 'https://github.com/Dibyansu33Gouda',
  leetcode: 'https://leetcode.com/u/dibyansu_44/',
  takeUForward: 'https://takeuforward.org/profile/dibyansu_44',
  dsaRepo: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib',
  availability: 'Open to Applied AI, Backend Python/FastAPI, or Full-Stack Next.js & JavaScript internships — remote or India on-site.',
} as const;

export const SEED_PROJECTS: SeedProject[] = [
  {
    slug: 'career-compass-ai',
    name: 'CareerCompass AI',
    cat: 'ai',
    status: 'Live · Flagship',
    tag: 'Next.js 15 + FastAPI + Groq Llama 3.3',
    summary:
      'Resume-to-roadmap generator built for the Google Vibe Coding Hackathon with strict Pydantic V2 schemas and 380ms P95 inference.',
    stack: ['Next.js', 'FastAPI', 'Llama 3.3', 'Vercel + Render'],
    logs: [
      '+ Switched inference to Groq Llama 3.3 70B',
      '+ Strict Pydantic V2 schema validation',
      '- Fixed CORS preflight & Unicode deploy bugs',
    ],
    sourceUrl: 'https://github.com/Dibyansu33Gouda/career-compass-ai',
    demoUrl: 'https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/',
    views: 142,
    featuredOrder: 1,
  },
  {
    slug: 'authentix',
    name: 'Authentix',
    cat: 'ai',
    status: 'Android APK · Ready',
    tag: 'Flutter + FastAPI + Groq + Indian IT Rules 2026',
    summary:
      'Cross-platform AI deepfake awareness, multimodal screening (Image/Audio/Video + ML Kit OCR), 1930 panic mode, and Section 63 BSA evidence hashing.',
    stack: ['Flutter', 'FastAPI', 'Groq AI', 'ML Kit OCR'],
    logs: [
      '+ Multimodal FastAPI detector (Groq Qwen/Whisper/Llama) with offline heuristic fallback',
      '+ On-device Google ML Kit OCR, SHA-256 Section 63 BSA certificates & PDF FIR export',
      '+ 1930 Panic-Mode dialer, persistent 2h/3h IT Rules 2026 takedown timer & EN/HI UI',
    ],
    sourceUrl: null,
    demoUrl: null,
    views: 118,
    featuredOrder: 2,
  },
  {
    slug: 'gate-pass',
    name: 'GatePass',
    cat: 'data',
    status: 'Live · DBMS Project',
    tag: 'FastAPI + MySQL 8.0 + Jinja2',
    summary:
      'Role-based residential gate & delivery portal featuring a 7-table 3NF MySQL 8.0 schema, ACID transactions, SQL views, and Argon2 RBAC.',
    stack: ['Python', 'FastAPI', 'MySQL 8.0', 'Jinja2'],
    logs: [
      '+ 7-table 3NF MySQL 8.0 schema with CHECK time bounds, UNIQUE keys & 4 B-Tree indexes',
      '+ ACID visitor registration transactions, v_visit_history View, JOINs & HAVING subqueries',
      '+ 100% parameterized %s queries, Argon2 RBAC & atomic GP-YYYYMMDD-XXXX gate passes',
    ],
    sourceUrl: 'https://github.com/Dibyansu33Gouda/Gate_Pass',
    demoUrl: 'https://gate-pass-1-gp8o.onrender.com/',
    views: 96,
    featuredOrder: 3,
  },
  {
    slug: 'fifa-2026-player-analysis',
    name: 'FIFA 2026 Player EDA',
    cat: 'data',
    status: 'Complete',
    tag: 'Pandas + NumPy Per-90 Pipeline',
    summary:
      'Cleaned and analysed FIFA World Cup 2026 player performance data with groupby aggregation and warning-free per-90 normalization.',
    stack: ['Python', 'Pandas', 'NumPy', 'EDA'],
    logs: [
      '+ Vectorized per-90 normalization metric chains',
      '- Eliminated SettingWithCopyWarning via .copy().assign()',
    ],
    sourceUrl: 'https://github.com/Dibyansu33Gouda/kaggle_practice_dataset',
    demoUrl: null,
    views: 89,
    featuredOrder: 4,
  },
  {
    slug: 'python-todo-cli',
    name: 'Python Todo CLI',
    cat: 'cli',
    status: 'Complete',
    tag: 'JSON Persistent CLI',
    summary:
      'Command-line task manager in Python supporting ID-based add, search, delete, and atomic JSON persistence with priority sorting.',
    stack: ['Python', 'JSON', 'CLI'],
    logs: ['+ Persistent JSON store with priority & deadline sorting'],
    sourceUrl: 'https://github.com/Dibyansu33Gouda/python-todo-cli2',
    demoUrl: null,
    views: 64,
    featuredOrder: 5,
  },
  {
    slug: 'snake-game',
    name: 'Python Snake Game',
    cat: 'cli',
    status: 'Archive',
    tag: 'Tkinter Event Loop',
    summary:
      'Grid-based arcade Snake in Python & Tkinter with collision detection, food spawning, and live score tracking.',
    stack: ['Python', 'Tkinter'],
    logs: ['+ Frame-locked canvas loop & collision boundary validation'],
    sourceUrl: null,
    demoUrl: null,
    views: 41,
    featuredOrder: 6,
  },
  {
    slug: 'calculator',
    name: 'Desktop Calculator',
    cat: 'cli',
    status: 'Archive',
    tag: 'Tkinter Arithmetic Grid',
    summary:
      'Responsive desktop calculator with keyboard bindings, expression parser, and zero-division safety guards.',
    stack: ['Python', 'Tkinter'],
    logs: ['+ Clean button grid & zero-division safety guards'],
    sourceUrl: null,
    demoUrl: null,
    views: 33,
    featuredOrder: 7,
  },
];

export const SEED_CERTIFICATIONS: SeedCertification[] = [
  {
    slug: 'cisco-python-essentials-1',
    name: 'Cisco Python Essentials 1',
    cat: 'python',
    issuer: 'Cisco',
    description: 'Syntax, control flow, functions & data structures.',
    thumbPath: 'assets/certs/thumbs/cisco-python-essentials-1.png',
    assetPath: 'assets/certs/cisco-python-essentials-1.pdf',
    sortOrder: 1,
  },
  {
    slug: 'cisco-python-essentials-2',
    name: 'Cisco Python Essentials 2',
    cat: 'python',
    issuer: 'Cisco',
    description: 'File handling, OOP, modules & exceptions in Python.',
    thumbPath: 'assets/certs/thumbs/cisco-python-essentials-2.png',
    assetPath: 'assets/certs/cisco-python-essentials-2.pdf',
    sortOrder: 2,
  },
  {
    slug: 'microsoft-genai-and-agents',
    name: 'Microsoft GenAI & Agents',
    cat: 'ai',
    issuer: 'Microsoft',
    description: 'Generative AI foundations and agentic architectures.',
    thumbPath: 'assets/certs/thumbs/microsoft-genai-and-agents.png',
    assetPath: 'assets/certs/microsoft-genai-and-agents.pdf',
    sortOrder: 3,
  },
  {
    slug: 'ibm-ai-fundamentals',
    name: 'IBM AI Fundamentals',
    cat: 'ai',
    issuer: 'IBM',
    description: 'Language, vision & responsible AI principles.',
    thumbPath: 'assets/certs/thumbs/ibm-ai-fundamentals.png',
    assetPath: 'assets/certs/ibm-ai-fundamentals.pdf',
    sortOrder: 4,
  },
  {
    slug: 'kaggle-pandas',
    name: 'Kaggle Pandas',
    cat: 'python',
    issuer: 'Kaggle',
    description: 'Indexing, grouping & dataset cleaning workflows.',
    thumbPath: 'assets/certs/thumbs/kaggle-pandas.png',
    assetPath: 'assets/certs/kaggle-pandas.png',
    sortOrder: 5,
  },
  {
    slug: 'hp-life-ai-for-beginners',
    name: 'HP LIFE AI for Beginners',
    cat: 'ai',
    issuer: 'HP LIFE',
    description: 'Core AI concepts and applied use cases.',
    thumbPath: 'assets/certs/thumbs/hp-life-ai-for-beginners.png',
    assetPath: 'assets/certs/hp-life-ai-for-beginners.pdf',
    sortOrder: 6,
  },
  {
    slug: 'vibe2ship-hackathon',
    name: 'VIBE2SHIP Hackathon',
    cat: 'hackathon',
    issuer: 'Google × CN',
    description: 'Google × Coding Ninjas hackathon.',
    thumbPath: 'assets/certs/thumbs/vibe2ship-hackathon.png',
    assetPath: 'assets/certs/vibe2ship-hackathon.pdf',
    sortOrder: 7,
  },
  {
    slug: 'javascript-basic',
    name: 'JavaScript (Basic)',
    cat: 'js',
    issuer: 'HackerRank',
    description: 'HackerRank certification test covering JavaScript fundamentals & problem solving.',
    thumbPath: 'assets/certs/thumbs/javascript-basic.png',
    assetPath: 'assets/certs/javascript-basic.pdf',
    sortOrder: 8,
  },
];

export const SEED_SKILLS: SeedSkill[] = [
  {
    slug: 'python-3-12',
    name: 'Python 3.12',
    category: 'ai',
    groupLabel: 'Languages',
    levelPct: 94,
    cadenceTag: 'Daily',
    description: 'Async backends, Pydantic V2 schemas, data normalization & CLI systems.',
    sortOrder: 1,
  },
  {
    slug: 'javascript-es6',
    name: 'JavaScript (ES6+)',
    category: 'frontend',
    groupLabel: 'Languages',
    levelPct: 88,
    cadenceTag: 'Certified',
    description: 'Async App Router UI, Canvas 3D engines, REST integration & HackerRank certified.',
    sortOrder: 2,
  },
  {
    slug: 'sql-postgres',
    name: 'SQL (MySQL 8.0 & Postgres)',
    category: 'data',
    groupLabel: 'Languages',
    levelPct: 86,
    cadenceTag: 'DBMS',
    description:
      '3NF relational schema design, ACID transactions, SQL views, correlated subqueries, B-Tree/HNSW/GIN indexing & pgvector retrieval.',
    sortOrder: 3,
  },
  {
    slug: 'c-core-systems',
    name: 'C (Core Systems)',
    category: 'data',
    groupLabel: 'Languages',
    levelPct: 80,
    cadenceTag: null,
    description: 'Memory layout, pointers, algorithmic fundamentals & university coursework.',
    sortOrder: 4,
  },
  {
    slug: 'fastapi-pydantic',
    name: 'FastAPI / Pydantic',
    category: 'ai',
    groupLabel: 'Frameworks & Infra',
    levelPct: 92,
    cadenceTag: null,
    description: 'Sub-400ms REST APIs, strict V2 contract parsing & Render cloud deployments.',
    sortOrder: 5,
  },
  {
    slug: 'nextjs-react',
    name: 'Next.js 15 / React',
    category: 'frontend',
    groupLabel: 'Frameworks & Infra',
    levelPct: 90,
    cadenceTag: null,
    description: 'Server Components, Edge BFF APIs, streaming UI & Vercel deployments.',
    sortOrder: 6,
  },
  {
    slug: 'redis-neon-pg',
    name: 'Redis + Neon PG',
    category: 'data',
    groupLabel: 'Frameworks & Infra',
    levelPct: 86,
    cadenceTag: 'Live',
    description: 'Sliding-window rate limiting, read-through caching & serverless Postgres.',
    sortOrder: 7,
  },
  {
    slug: 'canvas-3d-webgl',
    name: 'Canvas 3D / WebGL',
    category: 'frontend',
    groupLabel: 'Frameworks & Infra',
    levelPct: 82,
    cadenceTag: null,
    description: 'Interactive dotted globes, multi-mode 3D geometry & high-FPS animations.',
    sortOrder: 8,
  },
  {
    slug: 'groq-llama-rag',
    name: 'Groq Llama 3.3 RAG',
    category: 'ai',
    groupLabel: 'Data & AI Pipelines',
    levelPct: 91,
    cadenceTag: null,
    description: 'Hybrid pgvector + FTS grounding, failover routing & structured JSON outputs.',
    sortOrder: 9,
  },
  {
    slug: 'pandas-numpy',
    name: 'Pandas & NumPy',
    category: 'data',
    groupLabel: 'Data & AI Pipelines',
    levelPct: 89,
    cadenceTag: 'Daily',
    description: 'Vectorized analytics, warning-free groupby chains & reproducible EDA.',
    sortOrder: 10,
  },
  {
    slug: 'schema-validation',
    name: 'Schema Validation',
    category: 'ai',
    groupLabel: 'Data & AI Pipelines',
    levelPct: 90,
    cadenceTag: null,
    description: 'Pydantic V2 extra=forbid & Zod API boundary sanitization.',
    sortOrder: 11,
  },
  {
    slug: 'per-90-eda-chains',
    name: 'Per-90 EDA Chains',
    category: 'data',
    groupLabel: 'Data & AI Pipelines',
    levelPct: 87,
    cadenceTag: null,
    description: 'Sports player telemetry normalization pipelines tested on FIFA 2026 datasets.',
    sortOrder: 12,
  },
];

export const SEED_FIELD_NOTES: SeedFieldNote[] = [
  {
    slug: 'careercompass-groq-llama-3-3',
    tag: 'AI Inference · Post-Mortem',
    readTime: '4 min read',
    title: 'Switching CareerCompass AI to Groq Llama 3.3',
    teaser: 'Cutting roadmap latency with strict Pydantic V2 structured JSON outputs.',
    body: 'During the Google Vibe Coding Hackathon, initial roadmap generation experienced cold latency spikes too slow for an interactive Next.js frontend. Moving the FastAPI inference route to Groq Llama 3.3 70B with strict Pydantic V2 validation stabilized structured JSON parsing reliably.',
    code: 'roadmap = RoadmapSchema.model_validate_json(\n  groq_client.chat.completions.create(\n    model="llama-3.3-70b-versatile",\n    response_format={"type": "json_object"}\n  ).choices[0].message.content\n)',
    codeLang: 'python',
    sortOrder: 1,
  },
  {
    slug: 'fastapi-cors-pydantic-v2-render',
    tag: 'Backend · Deployment',
    readTime: '3 min read',
    title: 'Fixing FastAPI CORS & Pydantic V2 Pins on Render',
    teaser: 'Resolving Vercel-to-Render preflight mismatches and encoding errors.',
    body: 'Deploying Next.js on Vercel and FastAPI on Render surfaced CORS preflight rejections when wildcards clashed with credential headers, alongside Windows-vs-Linux encoding hiccups. Explicit origin allowlists and model_dump() cleared the deploy errors.',
    code: 'app.add_middleware(\n  CORSMiddleware,\n  allow_origins=["https://career-compass-ai.vercel.app"],\n  allow_credentials=True,\n  allow_methods=["GET", "POST"],\n)',
    codeLang: 'python',
    sortOrder: 2,
  },
  {
    slug: 'pandas-per-90-chained-assignment',
    tag: 'Data Pipeline · Pandas',
    readTime: '5 min read',
    title: 'Pandas Per-90 Chained-Assignment Refactor',
    teaser: 'Eliminating SettingWithCopyWarning in FIFA 2026 player normalization.',
    body: 'Filtering by minutes played before dividing player output metrics raised SettingWithCopyWarning. Refactoring the workflow into explicit .copy() + .assign() chains made normalization reproducible and warning-free.',
    code: 'df_clean = (\n  df.loc[df["minutes_played"] >= 450]\n    .copy()\n    .assign(goals_per_90=lambda d: (d["goals"] / d["minutes_played"]) * 90)\n)',
    codeLang: 'python',
    sortOrder: 3,
  },
];

export const SEED_DSA_SNAPSHOT = {
  sourceRepo: 'Dibyansu33Gouda/DSA_practice_Dib',
  roadmap: "Striver's A2Z DSA Sheet",
  solved: 27,
  currentStreak: 2,
  longestStreak: 2,
  totalCommits: 25,
  profiles: {
    leetcode: 'https://leetcode.com/u/dibyansu_44/',
    takeUForward: 'https://takeuforward.org/profile/dibyansu_44',
    solutions: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib',
  },
  topics: ['Arrays', 'Binary Search', 'Linked List', 'Recursion', 'Heaps', 'Strings', 'DP & Greedy'],
};

export const SEED_DSA_COMMITS: SeedDsaCommit[] = [
  {
    sha: 'bac92f869886ca18fff118f7a8fe0d6c9491e07f',
    commitDate: '2026-11-30',
    name: 'Knapsack (fractional & 0/1), heapsort & Prims algorithms',
    topic: 'DP & Greedy',
    complexity: 'O(n W + E log V)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/bac92f869886ca18fff118f7a8fe0d6c9491e07f',
  },
  {
    sha: 'd838bf6ca4d75b89c3fe5089a188df443165d4f0',
    commitDate: '2026-11-29',
    name: 'Quick sort algorithm practice',
    topic: 'Arrays',
    complexity: 'O(n log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/d838bf6ca4d75b89c3fe5089a188df443165d4f0',
  },
  {
    sha: 'e22df132589195df11ed5c3c921a6737afddada4',
    commitDate: '2026-11-29',
    name: 'Merge sort alternative implementation',
    topic: 'Arrays',
    complexity: 'O(n log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/e22df132589195df11ed5c3c921a6737afddada4',
  },
  {
    sha: 'df94814db42591623a91d6859f168712efbf4592',
    commitDate: '2026-11-29',
    name: 'Matrix chain multiplication (MCM) DP',
    topic: 'DP & Greedy',
    complexity: 'O(n^3)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/df94814db42591623a91d6859f168712efbf4592',
  },
  {
    sha: 'd231d543c48e426fb1ce6315011e87550d49445e',
    commitDate: '2026-11-29',
    name: 'LCS with backtracking reconstruction',
    topic: 'DP & Greedy',
    complexity: 'O(m * n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/d231d543c48e426fb1ce6315011e87550d49445e',
  },
  {
    sha: '98774d926f2fb8d02dc7671feaaca8a5266155de',
    commitDate: '2026-11-29',
    name: 'Longest common subsequence (LCS) in C',
    topic: 'DP & Greedy',
    complexity: 'O(m * n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/98774d926f2fb8d02dc7671feaaca8a5266155de',
  },
  {
    sha: '38e4087972b23262db0a32491da8429696ccbf92',
    commitDate: '2026-11-29',
    name: 'Kruskals minimum spanning tree algorithm',
    topic: 'DP & Greedy',
    complexity: 'O(E log E)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/38e4087972b23262db0a32491da8429696ccbf92',
  },
  {
    sha: '7992fae3400170a343a3bf00b637ccca2c2acbe8',
    commitDate: '2026-11-22',
    name: 'Rabin-Karp string matching algorithm',
    topic: 'Strings',
    complexity: 'O(n + m)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/7992fae3400170a343a3bf00b637ccca2c2acbe8',
  },
  {
    sha: 'e1cb053730c5685b7f3fce3b6f2914c8d2225dfa',
    commitDate: '2026-11-22',
    name: 'KMP pattern matching algorithm',
    topic: 'Strings',
    complexity: 'O(n + m)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/e1cb053730c5685b7f3fce3b6f2914c8d2225dfa',
  },
  {
    sha: 'f1cc0b51165ac2c21ce06694796f30f4feddb74d',
    commitDate: '2026-10-24',
    name: 'Huffman coding greedy tree construction',
    topic: 'DP & Greedy',
    complexity: 'O(n log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/f1cc0b51165ac2c21ce06694796f30f4feddb74d',
  },
  {
    sha: 'f37a52db2dc6bbe4f7b2300a9d49c68013d6fd95',
    commitDate: '2026-10-23',
    name: 'Add JavaScript practice module',
    topic: 'Arrays',
    complexity: 'O(1)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/f37a52db2dc6bbe4f7b2300a9d49c68013d6fd95',
  },
  {
    sha: '18baebcbf686b74831645178a8785c200f479841',
    commitDate: '2026-10-18',
    name: 'Next greater element using monotonic stack',
    topic: 'Arrays',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/18baebcbf686b74831645178a8785c200f479841',
  },
  {
    sha: '51dce6596b33572575eacc12cb12d6367b2d4b0c',
    commitDate: '2026-10-14',
    name: 'Two Sum optimal hash map solution',
    topic: 'Arrays',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/51dce6596b33572575eacc12cb12d6367b2d4b0c',
  },
  {
    sha: 'e292c9f31ea3bce416dce30481a4a41e61ebd8f9',
    commitDate: '2026-10-14',
    name: 'Dynamic sliding window longest substring',
    topic: 'Strings',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/e292c9f31ea3bce416dce30481a4a41e61ebd8f9',
  },
  {
    sha: '6ab520c66815e6c19c88e69030c7a4ff4bc59a17',
    commitDate: '2026-10-11',
    name: 'Fixed sliding window subarray problems',
    topic: 'Arrays',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/6ab520c66815e6c19c88e69030c7a4ff4bc59a17',
  },
  {
    sha: '64720148f13db9c1ce841384fe4dcaafc7e554fe',
    commitDate: '2026-08-17',
    name: 'Quicksort implementation in quicksort.py',
    topic: 'Arrays',
    complexity: 'O(n log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/64720148f13db9c1ce841384fe4dcaafc7e554fe',
  },
  {
    sha: 'c8ec92b8134f5f72eaccede1cea507af7896ff1d',
    commitDate: '2026-08-14',
    name: 'Implement next greater element function',
    topic: 'Arrays',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/c8ec92b8134f5f72eaccede1cea507af7896ff1d',
  },
  {
    sha: '0ead86699b68f0d01de1e8219ed38098b9e89faf',
    commitDate: '2026-08-14',
    name: 'Implement binary search algorithm',
    topic: 'Binary Search',
    complexity: 'O(log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/0ead86699b68f0d01de1e8219ed38098b9e89faf',
  },
  {
    sha: 'b9dbbff522cc3a5496d3ad6dbdf2a5f647d2a4da',
    commitDate: '2026-08-04',
    name: 'Counting sort algorithm using python',
    topic: 'Arrays',
    complexity: 'O(n + k)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/b9dbbff522cc3a5496d3ad6dbdf2a5f647d2a4da',
  },
  {
    sha: 'b6674f75822c8048fe5cae6be03635ef63125a84',
    commitDate: '2026-08-03',
    name: 'Heapify up implementation',
    topic: 'Heaps',
    complexity: 'O(log n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/b6674f75822c8048fe5cae6be03635ef63125a84',
  },
  {
    sha: '3c792157bee09d4381ecc80643258172900b755e',
    commitDate: '2026-07-28',
    name: 'Add two numbers represented by linked lists',
    topic: 'Linked List',
    complexity: 'O(max(m, n))',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/3c792157bee09d4381ecc80643258172900b755e',
  },
  {
    sha: 'c64d1e0923410655c4d15ee797e89829473ed172',
    commitDate: '2026-07-28',
    name: 'Recursive implementation of atoi function',
    topic: 'Recursion',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/c64d1e0923410655c4d15ee797e89829473ed172',
  },
  {
    sha: '106c1590502ba6b40dc3d7527f63d2f2063735b0',
    commitDate: '2026-07-15',
    name: 'Delete all occurrences of key in DLL',
    topic: 'Linked List',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/106c1590502ba6b40dc3d7527f63d2f2063735b0',
  },
  {
    sha: '6cae1631ba3ed6d544c9236ef7a0f8bcb293646f',
    commitDate: '2026-07-15',
    name: 'Doubly linked list deletion helper',
    topic: 'Linked List',
    complexity: 'O(n)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/6cae1631ba3ed6d544c9236ef7a0f8bcb293646f',
  },
  {
    sha: '5863fc85b868cd475c8fee32b157efaf9944e799',
    commitDate: '2026-07-13',
    name: 'Initial DSA repository setup',
    topic: 'Arrays',
    complexity: 'O(1)',
    url: 'https://github.com/Dibyansu33Gouda/DSA_practice_Dib/commit/5863fc85b868cd475c8fee32b157efaf9944e799',
  },
];

export const SEED_MILESTONES: SeedMilestone[] = [
  {
    slug: 'btech-cse-nist',
    tag: '2025 – 2029 · Education',
    title: 'B.Tech CSE · NIST University',
    description:
      'Berhampur, Odisha · 3rd Semester · Building core CS foundations in Python data pipelines, database schemas, and applied AI engineering.',
    footerLabel: 'Coursework: DSA, OOP, DBMS & Linear Algebra',
    tone: 'muted',
    sortOrder: 1,
  },
  {
    slug: 'vibe2ship-hackathon',
    tag: '2026 · Hackathon Ship',
    title: 'Google × Coding Ninjas VIBE2SHIP',
    description:
      'Architected and deployed CareerCompass AI end-to-end with Next.js 15, FastAPI Pydantic V2 contracts, and Groq Llama 3.3.',
    footerLabel: 'Shipped Live on Vercel + Render',
    tone: 'green',
    sortOrder: 2,
  },
  {
    slug: 'striver-a2z-pandas',
    tag: '2026 · Open Source & DSA',
    title: 'Striver A2Z & Pandas Pipelines',
    description:
      'Logging daily Python DSA implementations (Binary Search, Linked Lists, Heaps) alongside reproducible FIFA 2026 Per-90 EDA notebooks.',
    footerLabel: 'Synced directly from GitHub',
    tone: 'accent',
    sortOrder: 3,
  },
];

export const SEED_META = {
  beam_stages: [
    ['Next.js 15 App Router UI', '42ms SSR stream', 'var(--accent)'],
    ['FastAPI + Pydantic V2', '11ms schema check', 'var(--fg)'],
    ['Groq Llama 3.3 70B Inference', '380ms P95', 'var(--green)'],
    ['Neon Postgres + Redis Cache', '91.2% hit ratio', 'var(--green)'],
  ],
  const_info: [
    ['Next.js 15 App Router — Streaming SSR + optimistic UI · CareerCompass AI & Portfolio', 'Frontend Tier'],
    ['FastAPI — Async REST routes, CORS & sub-400ms orchestration · CareerCompass AI', 'API Gateway'],
    ['Pydantic V2 — Strict JSON schema contracts eliminating LLM parse drift', 'Schema Layer'],
    ['Groq Llama 3.3 70B — High-speed structured inference at 380ms P95', 'LLM Engine'],
    ['Pandas + Redis — Per-90 vectorized EDA pipelines & cached GitHub telemetry', 'Data & Cache'],
  ],
  bigo_details: [
    ['Binary Search: Halves search window per step with integer midpoint', 'O(log n) time', 'curveOLogN'],
    ['Monotonic Stack: Amortized single-pass next-greater element resolution', 'O(n) time', 'curveON'],
    ['Min-Heap (heapq): Logarithmic push/pop priority queue operations', 'O(log k) / O(n log n)', 'curveONLogN'],
    ['Direct Hash Lookup: Constant-time index mapping via Python dict/set', 'O(1) lookup', 'curveO1'],
  ],
  mail_presets: {
    intern: [
      'Applied AI / SWE Internship Inquiry',
      'Hi Dibyansu — we reviewed CareerCompass AI and your GitHub streak and would love to discuss an engineering internship opportunity.',
    ],
    collab: [
      'Applied AI / Open Source Collaboration',
      'Hi Dibyansu — reaching out to collaborate on FastAPI + LLM agent pipelines and benchmark tooling.',
    ],
    project: [
      'Question on CareerCompass AI Architecture',
      "Hi Dibyansu — I'd love to learn more about your Groq Llama 3.3 + Pydantic V2 schema workflow.",
    ],
  },
  faqs: [
    {
      q: 'What engineering internships fit best?',
      a: 'Applied AI, Backend Python/FastAPI, or Full-Stack Next.js & JavaScript internships — remote or India on-site.',
    },
    {
      q: 'How quickly can I verify live shipped builds?',
      a: 'CareerCompass AI (Vercel + Render) and GatePass DBMS (MySQL 8.0 + FastAPI on Render) are both live, with GitHub repos and VIBE2SHIP & Cisco certs linked in Projects & Certs.',
    },
  ],
} as const;

export function buildPortfolioChunks(): PortfolioChunkSeed[] {
  const chunks: PortfolioChunkSeed[] = [
    {
      chunkKey: 'profile:dibyansu-gouda',
      sourceType: 'profile',
      sourceSlug: 'owner',
      title: `${OWNER_PROFILE.name} — Profile & Availability`,
      content: `${OWNER_PROFILE.name} (${OWNER_PROFILE.role}) in ${OWNER_PROFILE.location}. ${OWNER_PROFILE.availability} Contact: ${OWNER_PROFILE.email}. GitHub: ${OWNER_PROFILE.github}.`,
      metadata: { route: 'home', email: OWNER_PROFILE.email },
    },
    ...SEED_PROJECTS.map((p) => {
      const extraDetails =
        p.slug === 'authentix'
          ? ' Private repository with Android APK download available via Google Drive; bilingual English/Hindi, StopNCII.org guidance, 1930 helpline, IT Rules Amendment 2026 (2h/3h takedowns), and zero media disk storage.'
          : p.slug === 'gate-pass'
            ? ' Academic DBMS project live on Render (https://gate-pass-1-gp8o.onrender.com/) and open-source on GitHub (https://github.com/Dibyansu33Gouda/Gate_Pass). Demonstrates 1NF/2NF/3NF normalization across 7 MySQL 8.0 tables (visitors, residents, security_staff, delivery_agents, visits, deliveries), foreign keys, CHECK time constraints (chk_times), UNIQUE phone and gate_pass_no keys, 4 B-Tree indexes, ACID visitor registration transactions, v_visit_history SQL View, 3/4-table INNER JOIN, LEFT OUTER JOIN, GROUP BY aggregates, correlated HAVING subqueries, parameterized %s queries, and Argon2 RBAC. Demo logins: admin/admin123 (Admin), guard_ramesh/guard123 (Security Guard), resident_aarav/resident123 (Resident Flat A-101).'
            : '';
      return {
        chunkKey: `project:${p.slug}`,
        sourceType: 'project' as const,
        sourceSlug: p.slug,
        title: `Project: ${p.name} (${p.status})`,
        content: `${p.name} — ${p.tag}. ${p.summary}${extraDetails} Tech stack: ${p.stack.join(', ')}. Changelog: ${p.logs.join(' | ')}.`,
        metadata: { route: 'projects', slug: p.slug, sourceUrl: p.sourceUrl, demoUrl: p.demoUrl },
      };
    }),
    ...SEED_CERTIFICATIONS.map((c) => ({
      chunkKey: `cert:${c.slug}`,
      sourceType: 'certification' as const,
      sourceSlug: c.slug,
      title: `Certification: ${c.name} (${c.issuer})`,
      content: `${c.name} issued by ${c.issuer} (${c.cat}). ${c.description}`,
      metadata: { route: 'certifications', slug: c.slug, assetPath: c.assetPath },
    })),
    ...SEED_SKILLS.map((s) => ({
      chunkKey: `skill:${s.slug}`,
      sourceType: 'skill' as const,
      sourceSlug: s.slug,
      title: `Skill: ${s.name} (${s.groupLabel})`,
      content: `${s.name} (${s.groupLabel})${s.cadenceTag ? ` — ${s.cadenceTag}` : ''}. ${s.description}`,
      metadata: { route: 'skills', category: s.category, cadenceTag: s.cadenceTag },
    })),
    ...SEED_FIELD_NOTES.map((n) => ({
      chunkKey: `note:${n.slug}`,
      sourceType: 'note' as const,
      sourceSlug: n.slug,
      title: `Field Note: ${n.title}`,
      content: `${n.tag} (${n.readTime}): ${n.teaser} ${n.body}`,
      metadata: { route: 'notes', slug: n.slug },
    })),
    {
      chunkKey: 'dsa:summary',
      sourceType: 'dsa',
      sourceSlug: 'dsa-tracker',
      title: `DSA Progress — ${SEED_DSA_SNAPSHOT.roadmap}`,
      content: `Solved ${SEED_DSA_SNAPSHOT.solved} core problems across ${SEED_DSA_SNAPSHOT.topics.join(', ')} with ${SEED_DSA_SNAPSHOT.totalCommits} verified GitHub commits, current streak ${SEED_DSA_SNAPSHOT.currentStreak}d, longest streak ${SEED_DSA_SNAPSHOT.longestStreak}d. Recent commits: ${SEED_DSA_COMMITS.map((c) => `${c.name} (${c.topic}, ${c.complexity})`).join('; ')}.`,
      metadata: { route: 'dsa', repo: SEED_DSA_SNAPSHOT.sourceRepo },
    },
    ...SEED_MILESTONES.map((m) => ({
      chunkKey: `milestone:${m.slug}`,
      sourceType: 'milestone' as const,
      sourceSlug: m.slug,
      title: `Milestone: ${m.title}`,
      content: `${m.tag} — ${m.title}: ${m.description} (${m.footerLabel})`,
      metadata: { route: 'home', slug: m.slug },
    })),
  ];

  return chunks;
}
