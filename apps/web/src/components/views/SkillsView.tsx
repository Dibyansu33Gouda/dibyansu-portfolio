'use client';

import { useEffect, useState } from 'react';
import type { DsaSnapshotDto, SkillItem, ViewId } from '@/types/portfolio';

interface SkillsViewProps {
  skills: SkillItem[];
  dsaSnapshot: DsaSnapshotDto;
  constInfo: readonly (readonly [string, string])[];
  onNavigate: (view: ViewId) => void;
  onTick: (freq?: number) => void;
}

interface SkillBranchNode {
  id: string;
  name: string;
  badge: string;
  tone: 'accent' | 'green' | 'neutral';
  role: string;
  evidenceTitle: string;
  evidenceDetail: string;
  artifacts: Array<{ label: string; view: ViewId }>;
}

interface SkillTreePillar {
  id: string;
  name: string;
  domain: 'ai' | 'data' | 'frontend';
  cadence: string;
  tone: 'accent' | 'green';
  tagline: string;
  branches: SkillBranchNode[];
}

const SKILL_TREE_PILLARS: SkillTreePillar[] = [
  {
    id: 'python',
    name: 'Python 3.12',
    domain: 'ai',
    cadence: 'Daily Driver',
    tone: 'green',
    tagline: 'Backend APIs, Pandas pipelines & Striver DSA',
    branches: [
      {
        id: 'pandas',
        name: 'Pandas',
        badge: 'Daily · Certified',
        tone: 'green',
        role: 'Groupby & Per-90 EDA',
        evidenceTitle: 'FIFA 2026 Player EDA + Kaggle Pandas Certificate',
        evidenceDetail:
          'Refactored minutes-played filtering and per-90 normalization into explicit .copy().assign() chains with zero SettingWithCopyWarning.',
        artifacts: [
          { label: 'Inspect FIFA EDA Project', view: 'projects' },
          { label: 'View Kaggle Cert', view: 'certifications' },
          { label: 'Read Pandas Note', view: 'notes' },
        ],
      },
      {
        id: 'numpy',
        name: 'NumPy',
        badge: 'Daily Data',
        tone: 'green',
        role: 'Vectorized Array Math',
        evidenceTitle: 'FIFA 2026 Numeric Telemetry Normalization',
        evidenceDetail:
          'Vectorized array aggregations, boolean masking, and zero-division guards replacing pure-Python loops for scouting metrics.',
        artifacts: [
          { label: 'Inspect Data Projects', view: 'projects' },
          { label: 'Read Field Notes', view: 'notes' },
        ],
      },
      {
        id: 'fastapi',
        name: 'FastAPI',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Async REST & CORS APIs',
        evidenceTitle: 'CareerCompass AI & Portfolio RAG Backend (Render)',
        evidenceDetail:
          'Non-blocking async endpoints, strict CORS allowlists, lifespan DB pooling, and HMAC-signed BFF boundaries under sub-400ms P95.',
        artifacts: [
          { label: 'Inspect CareerCompass AI', view: 'projects' },
          { label: 'Read Render Post-Mortem', view: 'notes' },
        ],
      },
      {
        id: 'pydantic',
        name: 'Pydantic V2',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Strict Schema Contracts',
        evidenceTitle: 'CareerCompass AI Structured JSON Validation',
        evidenceDetail:
          'Enforces extra="forbid" model validation on LLM responses and API inputs so parse drift never reaches Postgres or the UI.',
        artifacts: [
          { label: 'Inspect CareerCompass AI', view: 'projects' },
          { label: 'Read Llama 3.3 Note', view: 'notes' },
        ],
      },
      {
        id: 'pytest-cli',
        name: 'Pytest & CLI',
        badge: 'Shipped',
        tone: 'neutral',
        role: 'CI Suites & JSON Stores',
        evidenceTitle: 'Python Todo CLI + FastAPI Verification Suite',
        evidenceDetail:
          'Deterministic ID-based JSON task manager paired with isolated pytest checks covering failover routing and HMAC verification.',
        artifacts: [{ label: 'View Todo CLI Project', view: 'projects' }],
      },
      {
        id: 'python-dsa',
        name: 'DSA & Tkinter',
        badge: '25+ Commits',
        tone: 'green',
        role: 'Algorithms & Event Loops',
        evidenceTitle: 'DSA_practice_Dib Tracker + Python Snake & Calculator',
        evidenceDetail:
          'Consistent GitHub commits across Binary Search, Heaps (heapq), Monotonic Stacks, DP, and frame-locked desktop GUIs.',
        artifacts: [
          { label: 'Open DSA Tracker', view: 'dsa' },
          { label: 'View Archive Projects', view: 'projects' },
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
    tagline: 'Groq / Gemini routing & hybrid vector search',
    branches: [
      {
        id: 'groq-llm',
        name: 'Groq Inference',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'Fast Structured LLMs',
        evidenceTitle: 'CareerCompass AI + Portfolio Assistant Primary Router',
        evidenceDetail:
          'Runs low-latency structured completions (gpt-oss-120b / Llama 3.3) with automatic cloud provider failover.',
        artifacts: [
          { label: 'Inspect CareerCompass AI', view: 'projects' },
          { label: 'Read AI Post-Mortem', view: 'notes' },
        ],
      },
      {
        id: 'gemini-ai',
        name: 'Gemini + Vectors',
        badge: 'Live in Prod',
        tone: 'accent',
        role: '1536d Embeddings & Fallback',
        evidenceTitle: 'gemini-embedding-001 + Resilient Gemini Failover',
        evidenceDetail:
          'Embeds portfolio chunks into 1536-dimensional vectors stored in Neon pgvector and backs up Groq during rate limits.',
        artifacts: [{ label: 'Explore Live Hero', view: 'home' }],
      },
      {
        id: 'pgvector-rrf',
        name: 'Hybrid RRF RAG',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Vector + Postgres FTS',
        evidenceTitle: 'Dual-Signal Reciprocal Rank Fusion over Portfolio Chunks',
        evidenceDetail:
          'Merges HNSW cosine similarity with Postgres GIN full-text ranking through an isolated read-only DB role.',
        artifacts: [{ label: 'View Architecture', view: 'home' }],
      },
      {
        id: 'ai-guardrails',
        name: 'Security Guardrails',
        badge: 'Hardened',
        tone: 'accent',
        role: 'HMAC, Zod & BotGuard',
        evidenceTitle: 'Signed Vercel BFF to Render API Boundary',
        evidenceDetail:
          'Enforces timestamped HMAC-SHA256 signatures, sliding-window rate limits, input sanitization, and prompt-extraction filters.',
        artifacts: [{ label: 'Test Skill Sandbox', view: 'projects' }],
      },
    ],
  },
  {
    id: 'data-cloud',
    name: 'SQL, Neon & C',
    domain: 'data',
    cadence: 'Live Infra',
    tone: 'green',
    tagline: 'Serverless Postgres, S3 storage & C systems',
    branches: [
      {
        id: 'neon-pg',
        name: 'Neon Postgres 18',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Drizzle ORM & Branching',
        evidenceTitle: 'Primary Serverless Portfolio DB + portfolio_rag_ro Role',
        evidenceDetail:
          'Powers projects, certs, field notes, DSA commits, and Neon Functions with parameterized queries and read-role isolation.',
        artifacts: [{ label: 'Open System Overview', view: 'home' }],
      },
      {
        id: 'neon-storage',
        name: 'Neon S3 Storage',
        badge: 'Live in Prod',
        tone: 'green',
        role: 'Credential Asset Buckets',
        evidenceTitle: '8 Verified Certification PDFs & Thumbnails in S3',
        evidenceDetail:
          'Stores high-resolution Cisco, Microsoft, IBM, Kaggle, HP LIFE, Google, and HackerRank credential files on Neon branch storage.',
        artifacts: [{ label: 'Inspect All 8 Certs', view: 'certifications' }],
      },
      {
        id: 'sql-indexing',
        name: 'SQL & Indexing',
        badge: 'Daily Data',
        tone: 'accent',
        role: 'HNSW, GIN & Schemas',
        evidenceTitle: 'Indexed Portfolio Schema & Analytical Queries',
        evidenceDetail:
          'Combines pgvector HNSW vector indexes with GIN tsvector indexes and clean relational constraints.',
        artifacts: [{ label: 'Read Engineering Notes', view: 'notes' }],
      },
      {
        id: 'c-systems',
        name: 'C (Core Systems)',
        badge: 'Foundations',
        tone: 'neutral',
        role: 'Memory, Pointers & DP',
        evidenceTitle: 'University Systems Coursework & LCS in C',
        evidenceDetail:
          'Grounds algorithm design in manual memory layout, pointer bounds, recursion stacks, and dynamic programming.',
        artifacts: [{ label: 'Open DSA Tracker', view: 'dsa' }],
      },
    ],
  },
  {
    id: 'js-web',
    name: 'JavaScript & Web UI',
    domain: 'frontend',
    cadence: 'JS Certified',
    tone: 'accent',
    tagline: 'Next.js 16 App Router, Canvas 3D & Glass UI',
    branches: [
      {
        id: 'js-es6',
        name: 'JavaScript (ES6+)',
        badge: 'Certified',
        tone: 'green',
        role: 'Async Fetch & DOM State',
        evidenceTitle: 'HackerRank JavaScript (Basic) Certified',
        evidenceDetail:
          'Drives interactive client state, Web Audio tactile ticks, live GitHub REST sync, and Spotlight command navigation.',
        artifacts: [{ label: 'View HackerRank Cert', view: 'certifications' }],
      },
      {
        id: 'nextjs-react',
        name: 'Next.js 16 + React',
        badge: 'Live in Prod',
        tone: 'accent',
        role: 'SSR, BFF & Vercel Deploy',
        evidenceTitle: 'Portfolio v2 + CareerCompass AI Frontend',
        evidenceDetail:
          'Server-rendered initial Postgres data with automatic seed fallback and clean client-side view switching.',
        artifacts: [{ label: 'Inspect Projects', view: 'projects' }],
      },
      {
        id: 'canvas-3d',
        name: 'Canvas 3D / WebGL',
        badge: 'Interactive',
        tone: 'accent',
        role: '360° Globe & 3D Core',
        evidenceTitle: 'Interactive Dotted Globe & 5-Mode Procedural Core',
        evidenceDetail:
          'Pointer-reactive Fibonacci globe rotation and multi-mode geometric wireframes synced cleanly to light/dark themes.',
        artifacts: [{ label: 'Open 3D Home Stage', view: 'home' }],
      },
      {
        id: 'liquid-glass',
        name: 'Spatial CSS & Motion',
        badge: 'Design System',
        tone: 'neutral',
        role: 'Dark/Light Optics & SVG',
        evidenceTitle: 'Apple-Inspired Spatial Interface & SVG Line Craft',
        evidenceDetail:
          'Dual-theme token palette, glass control surfaces, responsive zero-overflow grids, and accessible typography.',
        artifacts: [{ label: 'Explore Home Showcase', view: 'home' }],
      },
    ],
  },
];

interface WorkloadTrace {
  id: string;
  label: string;
  treePillarId: string;
  treeBranchId: string;
  activeNodes: number[];
  flowSummary: string;
  latencyNote: string;
}

const WORKLOAD_TRACES: WorkloadTrace[] = [
  {
    id: 'ai-roadmap',
    label: 'AI Roadmap Request',
    treePillarId: 'python',
    treeBranchId: 'fastapi',
    activeNodes: [0, 1, 2, 3],
    flowSummary: 'Next.js BFF -> Signed FastAPI -> Pydantic V2 -> Groq LLM',
    latencyNote: 'Sub-400ms P95 · Schema Guarded',
  },
  {
    id: 'rag-search',
    label: 'Hybrid RAG Query',
    treePillarId: 'ai-rag',
    treeBranchId: 'pgvector-rrf',
    activeNodes: [0, 1, 3, 4],
    flowSummary: 'Query -> Gemini 1536d Embed -> pgvector HNSW + GIN FTS',
    latencyNote: 'Grounded Citations Only',
  },
  {
    id: 'fifa-eda',
    label: 'FIFA Per-90 Pipeline',
    treePillarId: 'python',
    treeBranchId: 'pandas',
    activeNodes: [4],
    flowSummary: 'Python 3.12 -> Pandas .copy().assign() -> NumPy Masking',
    latencyNote: 'Zero SettingWithCopyWarning',
  },
  {
    id: 'cert-neon',
    label: 'Verified Asset Load',
    treePillarId: 'data-cloud',
    treeBranchId: 'neon-storage',
    activeNodes: [0, 4],
    flowSummary: 'Vercel SSR -> Neon Postgres 18 -> Neon S3 Cert Bucket',
    latencyNote: 'Read-Role Isolated',
  },
];

const WEEK_DAYS = [
  { l: 'Mon', hit: true },
  { l: 'Tue', hit: false },
  { l: 'Wed', hit: true },
  { l: 'Thu', hit: false },
  { l: 'Fri', hit: false },
  { l: 'Sat', hit: true },
  { l: 'Sun', hit: false },
];

export function SkillsView({
  skills,
  dsaSnapshot,
  constInfo,
  onNavigate,
  onTick,
}: SkillsViewProps) {
  const [range, setRange] = useState<'6m' | '1y'>('6m');
  const [domain, setDomain] = useState<'all' | 'ai' | 'data' | 'frontend'>('all');
  const [openPillarId, setOpenPillarId] = useState<string | null>('python');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('pandas');
  const [constIdx, setConstIdx] = useState<number | null>(1);
  const [activeTraceId, setActiveTraceId] = useState<string>('ai-roadmap');
  const [chartTip, setChartTip] = useState('Hover nodes to inspect weekly activity.');
  const [weekHits, setWeekHits] = useState(WEEK_DAYS);
  const [streakStats, setStreakStats] = useState({
    curr: dsaSnapshot.currentStreak,
    long: dsaSnapshot.longestStreak,
    tot: dsaSnapshot.totalCommits,
    source: 'Neon Baseline',
  });

  useEffect(() => {
    let active = true;
    async function syncPublicGitHub() {
      try {
        const [eR, dR] = await Promise.all([
          fetch('https://api.github.com/users/Dibyansu33Gouda/events/public?per_page=100'),
          fetch('https://api.github.com/repos/Dibyansu33Gouda/DSA_practice_Dib/commits?per_page=100'),
        ]);
        if (!eR.ok && !dR.ok) return;
        const dates = new Set<string>();
        let total = dsaSnapshot.totalCommits;
        if (eR.ok) {
          const evs = (await eR.json()) as Array<{
            type?: string;
            created_at?: string;
            payload?: { commits?: unknown[] };
          }>;
          evs.forEach((ev) => {
            if (ev.type === 'PushEvent' || ev.type === 'CreateEvent') {
              if (ev.created_at) dates.add(ev.created_at.slice(0, 10));
              total += ev.payload?.commits?.length ?? 1;
            }
          });
        }
        if (dR.ok) {
          const commits = (await dR.json()) as Array<{ commit?: { author?: { date?: string } } }>;
          total = Math.max(total, commits.length);
          commits.forEach((c) => {
            const d = c.commit?.author?.date?.slice(0, 10);
            if (d) dates.add(d);
          });
        }
        if (!active) return;
        const sorted = [...dates].sort();
        let long = 0;
        let run = 0;
        let prev: Date | null = null;
        sorted.forEach((ds) => {
          const cur = new Date(`${ds}T00:00:00Z`);
          run = prev && (cur.getTime() - prev.getTime()) / 86400000 === 1 ? run + 1 : 1;
          long = Math.max(long, run);
          prev = cur;
        });
        const lbl = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const wk = [];
        for (let i = 6; i >= 0; i -= 1) {
          const dt = new Date(Date.now() - i * 86400000);
          wk.push({ l: lbl[dt.getUTCDay()], hit: dates.has(dt.toISOString().slice(0, 10)) });
        }
        setWeekHits(wk);
        setStreakStats({
          curr: Math.max(1, dsaSnapshot.currentStreak),
          long: Math.max(long, dsaSnapshot.longestStreak),
          tot: Math.max(total, dsaSnapshot.totalCommits),
          source: 'Live GitHub API',
        });
      } catch {
        // Offline/sandbox keeps verified DB baseline cleanly
      }
    }
    void syncPublicGitHub();
    return () => {
      active = false;
    };
  }, [dsaSnapshot]);

  const pts =
    range === '6m'
      ? [
          { w: 'May', c: 6, r: 2 },
          { w: 'Jun', c: 11, r: 4 },
          { w: 'Jul', c: 18, r: 6 },
          { w: 'Aug', c: 25, r: 8 },
          { w: 'Sep', c: 21, r: 7 },
          { w: 'Oct', c: 29, r: 9 },
        ]
      : [
          { w: 'Jan', c: 3, r: 1 },
          { w: 'Mar', c: 8, r: 3 },
          { w: 'May', c: 14, r: 5 },
          { w: 'Jul', c: 18, r: 6 },
          { w: 'Aug', c: 25, r: 8 },
          { w: 'Oct', c: 29, r: 9 },
          { w: 'Dec', c: 24, r: 8 },
        ];

  const W = 800;
  const H = 152;
  const pad = 18;
  const xy = pts.map((d, i) => ({
    ...d,
    x: pad + (i / (pts.length - 1)) * (W - pad * 2),
    yc: H - pad - (d.c / 32) * (H - pad * 2),
    yr: H - pad - (d.r / 12) * (H - pad * 2),
  }));
  const dCommits = xy.map((d, i) => `${i ? 'L' : 'M'}${d.x},${d.yc}`).join(' ');
  const dRepos = xy.map((d, i) => `${i ? 'L' : 'M'}${d.x},${d.yr}`).join(' ');

  const activePillar =
    SKILL_TREE_PILLARS.find((pillar) => pillar.id === openPillarId) ?? null;
  const activeBranch =
    activePillar?.branches.find((b) => b.id === selectedBranchId) ??
    activePillar?.branches[0] ??
    null;

  const activeTrace =
    WORKLOAD_TRACES.find((trace) => trace.id === activeTraceId) ?? WORKLOAD_TRACES[0];
  const visibleSkills = skills.filter(
    (s) => s.slug !== 'typescript-js' && !s.name.toLowerCase().includes('typescript'),
  );
  const activeConst = constIdx !== null ? constInfo[constIdx] : null;

  const selectPillarAndBranch = (pillarId: string, branchId?: string) => {
    const targetPillar = SKILL_TREE_PILLARS.find((p) => p.id === pillarId);
    if (!targetPillar) return;
    onTick(600);
    setOpenPillarId(pillarId);
    setSelectedBranchId(branchId ?? targetPillar.branches[0]?.id ?? '');
  };

  const renderPillarIcon = (pillarId: string) => {
    if (pillarId === 'python') {
      return (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    }
    if (pillarId === 'ai-rag') {
      return (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path d="M12 3v4M12 17v4M4.9 6.5l3.5 2M15.6 15.5l3.5 2M4.9 17.5l3.5-2M15.6 8.5l3.5-2" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    }
    if (pillarId === 'data-cloud') {
      return (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" />
          <path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" />
        </svg>
      );
    }
    return (
      <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <rect x="3" y="4" width="18" height="14" rx="2" />
        <path d="M8 21h8M12 18v3" />
      </svg>
    );
  };

  return (
    <section className="view-panel" id="view-skills">
      <div className="section first">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Capabilities &amp; Live Sync</div>
            <h2 className="sec-title">GitHub Contribution Streak &amp; Stack</h2>
          </div>
          <span className="meta-pill" style={{ color: 'var(--green)', background: 'var(--green-soft)' }}>
            {streakStats.source}
          </span>
        </div>

        <div className="bento-2" style={{ marginBottom: 18 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>Live Contribution Streak</strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--muted)' }}>
                {streakStats.source}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 14, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: 26, color: 'var(--green)' }}>{streakStats.curr}d</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Current</div>
              </div>
              <div style={{ padding: 12, borderRadius: 14, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: 26, color: 'var(--accent)' }}>{streakStats.long}d</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Longest</div>
              </div>
              <div style={{ padding: 12, borderRadius: 14, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: 26 }}>{streakStats.tot}+</strong>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>Commits</div>
              </div>
            </div>
            <div className="week-dots">
              {weekHits.map((w) => (
                <div key={w.l} className={`day-pill${w.hit ? ' hit' : ''}`}>
                  <span>{w.l}</span>
                  <span className="day-dot" />
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong style={{ fontSize: 16 }}>Commit &amp; Repo Velocity</strong>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['6m', '1y'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`chip-pill${range === r ? ' active' : ''}`}
                    onClick={() => {
                      onTick(560);
                      setRange(r);
                    }}
                  >
                    {r.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <svg viewBox="0 0 800 165" style={{ width: '100%', height: 165 }}>
              <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="var(--border)" />
              <path
                d={`${dCommits} L${xy[xy.length - 1].x},${H - pad} L${xy[0].x},${H - pad} Z`}
                fill="var(--accent)"
                fillOpacity="0.14"
              />
              <path
                className="svg-draw-line"
                d={dCommits}
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d={dRepos}
                fill="none"
                stroke="var(--green)"
                strokeWidth="2"
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
              {xy.map((d) => (
                <circle
                  key={d.w}
                  cx={d.x}
                  cy={d.yc}
                  r="5"
                  fill="var(--accent)"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() =>
                    setChartTip(`${d.w}: ${d.c} commits · ${d.r} active repos`)
                  }
                />
              ))}
            </svg>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{chartTip}</div>
          </div>
        </div>

        <div id="capability-tree-section" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <div>
            <strong style={{ fontSize: 17, letterSpacing: '-0.015em', display: 'block' }}>
              Interactive Capability Tree
            </strong>
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
              Click any core pillar (e.g. Python 3.12) to branch out its frameworks, then click any node for proof of work.
            </span>
          </div>
          <div className="chip-scroller" style={{ margin: 0, padding: 0 }}>
            {(
              [
                ['all', 'All Pillars'],
                ['ai', 'AI & Backend'],
                ['data', 'Data & Systems'],
                ['frontend', 'Web & 3D'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`chip-pill${domain === k ? ' active' : ''}`}
                onClick={() => {
                  onTick(560);
                  setDomain(k);
                  if (k !== 'all') {
                    const firstMatch = SKILL_TREE_PILLARS.find((p) => p.domain === k);
                    if (firstMatch && activePillar?.domain !== k) {
                      setOpenPillarId(firstMatch.id);
                      setSelectedBranchId(firstMatch.branches[0]?.id ?? '');
                    }
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="skill-pillars-grid">
          {SKILL_TREE_PILLARS.map((pillar) => {
            const isOpen = openPillarId === pillar.id;
            const dimmed = domain !== 'all' && pillar.domain !== domain;
            return (
              <button
                key={pillar.id}
                type="button"
                aria-expanded={isOpen}
                className={`skill-pillar-card${isOpen ? ' active' : ''}`}
                style={{ opacity: dimmed ? 0.42 : 1 }}
                onClick={() => {
                  onTick(620);
                  if (isOpen) {
                    setOpenPillarId(null);
                  } else {
                    setOpenPillarId(pillar.id);
                    setSelectedBranchId(pillar.branches[0]?.id ?? '');
                  }
                }}
              >
                <div className="skill-pillar-top">
                  <div className="icon-chip">{renderPillarIcon(pillar.id)}</div>
                  <span
                    className={`tree-cadence-pill${pillar.tone === 'green' ? ' green' : ' accent'}`}
                  >
                    {pillar.cadence}
                  </span>
                </div>
                <div className="skill-pillar-body">
                  <strong>{pillar.name}</strong>
                  <span>{pillar.tagline}</span>
                </div>
                <div className="skill-pillar-foot">
                  <span>{pillar.branches.length} branches</span>
                  <span className={`tree-chevron${isOpen ? ' open' : ''}`} aria-hidden="true">
                    {isOpen ? 'Collapse −' : 'Open Tree +'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {activePillar ? (
          <div className="card skill-tree-stage" style={{ marginBottom: 18 }}>
            <div className="skill-tree-trunk-row">
              <div className="tree-trunk-pill">
                <span className="tree-trunk-dot" />
                <strong>{activePillar.name} Ecosystem</strong>
                <span className="tree-trunk-sub">
                  Select any child node below to verify shipped proof
                </span>
              </div>
              <button
                type="button"
                className="chip-pill"
                onClick={() => {
                  onTick(520);
                  setOpenPillarId(null);
                }}
              >
                Collapse Tree
              </button>
            </div>

            <svg
              className="tree-branch-svg"
              viewBox="0 0 1000 56"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <circle cx="500" cy="4" r="4" fill="var(--accent)" />
              {activePillar.branches.map((branch, idx) => {
                const count = activePillar.branches.length;
                const tx = ((idx + 0.5) / count) * 1000;
                const isSelected = activeBranch?.id === branch.id;
                const d = `M 500 4 C 500 30, ${tx} 24, ${tx} 54`;
                return (
                  <g key={branch.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isSelected ? 'var(--accent)' : 'var(--border-strong)'}
                      strokeWidth={isSelected ? '2.5' : '1.4'}
                      strokeOpacity={isSelected ? '0.95' : '0.7'}
                    />
                    <circle
                      cx={tx}
                      cy="53"
                      r={isSelected ? '4' : '2.8'}
                      fill={
                        isSelected
                          ? branch.tone === 'green'
                            ? 'var(--green)'
                            : 'var(--accent)'
                          : 'var(--border-strong)'
                      }
                    />
                  </g>
                );
              })}
            </svg>

            <div
              className="tree-branches-grid"
              style={
                {
                  '--branch-cols': activePillar.branches.length,
                } as React.CSSProperties
              }
            >
              {activePillar.branches.map((branch) => {
                const isSelected = activeBranch?.id === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    className={`tree-node-card${isSelected ? ' active' : ''}`}
                    onClick={() => {
                      onTick(580);
                      setSelectedBranchId(branch.id);
                    }}
                  >
                    <div className="tree-node-top">
                      <strong>{branch.name}</strong>
                      <span className={`tree-cadence-pill ${branch.tone}`}>
                        {branch.badge}
                      </span>
                    </div>
                    <span className="tree-node-role">{branch.role}</span>
                  </button>
                );
              })}
            </div>

            {activeBranch && (
              <div className="tree-inspector">
                <div className="tree-inspector-head">
                  <div>
                    <span className="tree-inspector-kicker">
                      {activePillar.name} → {activeBranch.name} · Proof of Work
                    </span>
                    <strong className="tree-inspector-title">
                      {activeBranch.evidenceTitle}
                    </strong>
                  </div>
                  <span className={`tree-cadence-pill ${activeBranch.tone}`}>
                    {activeBranch.badge}
                  </span>
                </div>
                <p className="tree-inspector-desc">{activeBranch.evidenceDetail}</p>
                <div className="tree-inspector-actions">
                  {activeBranch.artifacts.map((art) => (
                    <button
                      key={`${activeBranch.id}-${art.label}`}
                      type="button"
                      className="chip-pill active"
                      onClick={() => {
                        onTick(620);
                        onNavigate(art.view);
                      }}
                    >
                      {art.label} →
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="card skill-tree-collapsed" style={{ marginBottom: 18 }}>
            <span>Tree collapsed — tap any pillar card above (like Python 3.12) to inspect its framework branches.</span>
            <button
              type="button"
              className="chip-pill active"
              onClick={() => selectPillarAndBranch('python', 'pandas')}
            >
              Open Python Tree
            </button>
          </div>
        )}

        <div className="bento-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <strong style={{ fontSize: 16, display: 'block' }}>Workload → Active Stack Trace</strong>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Trace a live request or pipeline through the constellation
                </span>
              </div>
              <span className="meta-pill">System Constellation</span>
            </div>

            <div className="trace-selector">
              {WORKLOAD_TRACES.map((trace) => (
                <button
                  key={trace.id}
                  type="button"
                  className={`chip-pill${activeTraceId === trace.id ? ' active' : ''}`}
                  onClick={() => {
                    onTick(580);
                    setActiveTraceId(trace.id);
                    setConstIdx(null);
                  }}
                >
                  {trace.label}
                </button>
              ))}
            </div>

            <div className="const-stage">
              <svg width="100%" height="44" viewBox="0 0 500 44" fill="none" aria-hidden="true">
                <path className="beam-track" d="M 32 22 C 95 6, 130 38, 195 22 C 255 6, 290 38, 355 22 C 405 10, 435 30, 470 22" />
                <path className="beam-packet" d="M 32 22 C 95 6, 130 38, 195 22 C 255 6, 290 38, 355 22 C 405 10, 435 30, 470 22" />
                {[32, 145, 255, 365, 470].map((cx, idx) => {
                  const lit =
                    constIdx !== null ? constIdx === idx : activeTrace.activeNodes.includes(idx);
                  return (
                    <circle
                      key={cx}
                      cx={cx}
                      cy={idx === 2 ? 20 : idx === 3 ? 21 : idx === 1 ? 23 : 22}
                      r={lit ? '5.2' : '3.6'}
                      fill={lit ? 'var(--accent)' : 'var(--border-strong)'}
                    />
                  );
                })}
              </svg>
              <div className="const-nodes">
                {['Next.js 16', 'FastAPI', 'Pydantic V2', 'Groq + Gemini', 'Pandas + Neon PG'].map(
                  (lbl, idx) => {
                    const isLit =
                      constIdx !== null
                        ? constIdx === idx
                        : activeTrace.activeNodes.includes(idx);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        className={`const-btn${isLit ? ' active' : ''}`}
                        onClick={() => {
                          onTick(600);
                          setConstIdx(idx);
                        }}
                      >
                        {lbl}
                      </button>
                    );
                  },
                )}
              </div>
              <div className="beam-readout">
                <span>
                  {activeConst ? activeConst[0] : activeTrace.flowSummary}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--accent)' }}>
                    {activeConst ? activeConst[1] : activeTrace.latencyNote}
                  </span>
                  <button
                    type="button"
                    className="trace-jump-btn"
                    onClick={() =>
                      selectPillarAndBranch(activeTrace.treePillarId, activeTrace.treeBranchId)
                    }
                  >
                    Highlight in Tree ↑
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <strong style={{ fontSize: 16, display: 'block' }}>Verified Evidence &amp; Stack Cadence</strong>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Backed by public repos, live deploys &amp; verified certificates
                </span>
              </div>
              <span className="meta-pill">5 Repos · 8 Certs</span>
            </div>

            <div className="evidence-map">
              <div className="evidence-row">
                <div>
                  <strong>Python &amp; Data Core</strong>
                  <span>CareerCompass AI · FIFA 2026 EDA · Todo CLI</span>
                </div>
                <button
                  type="button"
                  className="chip-pill"
                  onClick={() => {
                    onTick(560);
                    onNavigate('certifications');
                  }}
                >
                  Cisco 1&amp;2 + Kaggle
                </button>
              </div>
              <div className="evidence-row">
                <div>
                  <strong>AI, RAG &amp; FastAPI</strong>
                  <span>Groq / Gemini Failover · Pydantic V2 · pgvector RRF</span>
                </div>
                <button
                  type="button"
                  className="chip-pill"
                  onClick={() => {
                    onTick(560);
                    onNavigate('projects');
                  }}
                >
                  Live Ship
                </button>
              </div>
              <div className="evidence-row">
                <div>
                  <strong>JavaScript, Neon &amp; C</strong>
                  <span>Next.js 16 · Neon PG 18 + S3 · 25+ Striver Commits</span>
                </div>
                <button
                  type="button"
                  className="chip-pill"
                  onClick={() => {
                    onTick(560);
                    onNavigate('dsa');
                  }}
                >
                  JS Cert + DSA
                </button>
              </div>
            </div>

            <div className="cadence-cloud" aria-label="Synced database capabilities">
              {visibleSkills.map((item) => {
                const cadence = item.cadenceTag ?? 'Verified';
                const isGreen = Boolean(item.cadenceTag);
                return (
                  <button
                    key={item.slug}
                    type="button"
                    className={`cadence-pill-btn${isGreen ? ' hi' : ''}`}
                    onClick={() => {
                      if (item.slug.includes('pandas') || item.slug.includes('eda')) {
                        selectPillarAndBranch('python', 'pandas');
                      } else if (item.slug.includes('fastapi') || item.slug.includes('schema')) {
                        selectPillarAndBranch('python', 'fastapi');
                      } else if (item.slug.includes('python')) {
                        selectPillarAndBranch('python', 'numpy');
                      } else if (item.slug.includes('groq')) {
                        selectPillarAndBranch('ai-rag', 'groq-llm');
                      } else if (item.slug.includes('neon') || item.slug.includes('sql')) {
                        selectPillarAndBranch('data-cloud', 'neon-pg');
                      } else if (item.slug.includes('c-core')) {
                        selectPillarAndBranch('data-cloud', 'c-systems');
                      } else {
                        selectPillarAndBranch('js-web', 'js-es6');
                      }
                    }}
                  >
                    <span>{item.name}</span>
                    <em>{cadence}</em>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'grid', gap: 8 }}>
              <div className="workflow-row">
                <span>Pydantic V2 Strict Schemas</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                  Zero Parse Drift
                </span>
              </div>
              <div className="workflow-row">
                <span>Pytest + Vitest Verification CI</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                  Automated Checks
                </span>
              </div>
              <div className="workflow-row">
                <span>Vercel Edge + Neon PG + S3 Storage</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--green)', fontWeight: 600 }}>
                  Production Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
