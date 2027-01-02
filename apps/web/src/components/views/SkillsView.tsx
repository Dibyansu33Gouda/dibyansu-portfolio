'use client';

import dynamic from 'next/dynamic';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  SKILL_TREE_PILLARS,
  type SkillTreePillar,
  type TreeActionLink,
} from '@/data/capability-tree';
import { SEED_CERTIFICATIONS } from '@/db/seed-data';
import { normalizeAssetUrl } from '@/lib/ui-helpers';
import type {
  CertificationItem,
  DsaSnapshotDto,
  QuickLookTarget,
  SkillItem,
  ViewId,
} from '@/types/portfolio';

const CapabilityTree3D = dynamic(
  () => import('@/components/canvas/CapabilityTree3D').then((m) => m.CapabilityTree3D),
  {
    ssr: false,
    loading: () => (
      <div className="tree-obsidian-loading" role="status" aria-live="polite">
        <span className="tree-hud-pulse-dot" />
        <span>Initializing 3D Spatial Capability Stage...</span>
      </div>
    ),
  },
);

interface SkillsViewProps {
  skills: SkillItem[];
  certifications?: CertificationItem[];
  dsaSnapshot: DsaSnapshotDto;
  constInfo: readonly (readonly [string, string])[];
  initialPillarId?: string | null;
  companionsEnabled?: boolean;
  onStageOpenChange?: (open: boolean) => void;
  onNavigate: (view: ViewId, itemSlug?: string) => void;
  onQuickLook?: (target: QuickLookTarget) => void;
  onTick: (freq?: number) => void;
}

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

function renderPillarIcon(pillarId: string) {
  if (pillarId === 'python') {
    return (
      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <polyline points="16 18 22 12 16 6" />
        <polyline points="8 6 2 12 8 18" />
      </svg>
    );
  }
  if (pillarId === 'ai-rag') {
    return (
      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <path d="M12 3v4M12 17v4M4.9 6.5l3.5 2M15.6 15.5l3.5 2M4.9 17.5l3.5-2M15.6 8.5l3.5-2" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (pillarId === 'data-cloud') {
    return (
      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
        <ellipse cx="12" cy="5" rx="9" ry="3" />
        <path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" />
        <path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M8 21h8M12 18v3" />
    </svg>
  );
}

interface DarkGlassPillarCardProps {
  pillar: SkillTreePillar;
  isOpen: boolean;
  dimmed: boolean;
  onToggle: () => void;
}

function DarkGlassPillarCard({
  pillar,
  isOpen,
  dimmed,
  onToggle,
}: DarkGlassPillarCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [5.5, -5.5]), {
    stiffness: 260,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-6.5, 6.5]), {
    stiffness: 260,
    damping: 22,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px - 0.5);
    my.set(py - 0.5);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.button
      ref={cardRef}
      type="button"
      aria-expanded={isOpen}
      className={`skill-pillar-luxury${isOpen ? ' active' : ''}`}
      style={
        {
          '--pillar-accent': pillar.accentHex,
          '--pillar-light-accent': pillar.lightAccentHex,
          '--pillar-secondary': pillar.secondaryHex,
          opacity: dimmed ? 0.45 : 1,
          rotateX,
          rotateY,
          transformPerspective: 900,
        } as React.CSSProperties
      }
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={{ type: 'spring', stiffness: 340, damping: 24 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onToggle}
    >
      <span className="pillar-luxury-specular" aria-hidden="true" />
      <span className="pillar-luxury-glow" aria-hidden="true" />

      <div className="pillar-luxury-top">
        <div className="pillar-luxury-icon">{renderPillarIcon(pillar.id)}</div>
        <span className={`tree-cadence-pill ${pillar.tone}`}>{pillar.cadence}</span>
      </div>

      <div className="pillar-luxury-body">
        <strong>{pillar.name}</strong>
        <span>{pillar.tagline}</span>
      </div>

      <div className="pillar-luxury-foot">
        <span>{pillar.branches.length} 3D nodes</span>
        <span className={`pillar-luxury-cta${isOpen ? ' open' : ''}`} aria-hidden="true">
          {isOpen ? 'Collapse −' : 'Launch 3D +'}
        </span>
      </div>
    </motion.button>
  );
}
export function SkillsView({
  skills,
  certifications,
  dsaSnapshot,
  constInfo,
  initialPillarId,
  companionsEnabled = true,
  onStageOpenChange,
  onNavigate,
  onQuickLook,
  onTick,
}: SkillsViewProps) {
  const [range, setRange] = useState<'6m' | '1y'>('6m');
  const [domain, setDomain] = useState<'all' | 'ai' | 'data' | 'frontend'>('all');
  const [openPillarId, setOpenPillarId] = useState<string | null>(initialPillarId ?? null);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [closingPillarId, setClosingPillarId] = useState<string | null>(null);
  const [pendingOpen, setPendingOpen] = useState<{
    pillarId: string;
    branchId: string | null;
  } | null>(null);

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

  const activeTrace =
    WORKLOAD_TRACES.find((trace) => trace.id === activeTraceId) ?? WORKLOAD_TRACES[0];
  const visibleSkills = skills.filter(
    (s) => s.slug !== 'typescript-js' && !s.name.toLowerCase().includes('typescript'),
  );
  const activeConst = constIdx !== null ? constInfo[constIdx] : null;

  const scrollToTree = () => {
    const el = document.getElementById('capability-tree-section');
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const stageOpen = openPillarId !== null;
  useEffect(() => {
    onStageOpenChange?.(stageOpen);
    return () => onStageOpenChange?.(false);
  }, [stageOpen, onStageOpenChange]);

  const openOrSwitchPillar = useCallback(
    (pillarId: string, branchId: string | null = null, shouldScroll = false) => {
      const targetPillar = SKILL_TREE_PILLARS.find((p) => p.id === pillarId);
      if (!targetPillar) return;
      onTick(620);

      if (shouldScroll) scrollToTree();

      if (openPillarId === null) {
        setPendingOpen(null);
        setClosingPillarId(null);
        setOpenPillarId(pillarId);
        setSelectedBranchId(branchId);
        return;
      }

      if (openPillarId === pillarId && !closingPillarId) {
        if (branchId !== null) {
          setSelectedBranchId(branchId);
        } else {
          setPendingOpen(null);
          setClosingPillarId(pillarId);
        }
        return;
      }

      setPendingOpen({ pillarId, branchId });
      setClosingPillarId(openPillarId);
    },
    [closingPillarId, onTick, openPillarId],
  );

  const handleCollapse = useCallback(() => {
    if (!openPillarId) return;
    onTick(500);
    setPendingOpen(null);
    setClosingPillarId(openPillarId);
  }, [onTick, openPillarId]);

  const handleRetractComplete = useCallback(() => {
    if (pendingOpen) {
      setOpenPillarId(pendingOpen.pillarId);
      setSelectedBranchId(pendingOpen.branchId);
      setPendingOpen(null);
      setClosingPillarId(null);
    } else {
      setOpenPillarId(null);
      setSelectedBranchId(null);
      setClosingPillarId(null);
    }
  }, [pendingOpen]);

  const handleTriggerAction = useCallback(
    (action: TreeActionLink) => {
      onTick(620);
      if (action.kind === 'external') {
        window.open(action.url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (action.kind === 'project') {
        onNavigate('projects', action.projectSlug);
        return;
      }
      if (action.kind === 'note') {
        onNavigate('notes', action.noteSlug);
        return;
      }
      if (action.kind === 'cert') {
        const pool = certifications && certifications.length > 0 ? certifications : SEED_CERTIFICATIONS;
        const cert = pool.find((c) => c.slug === action.certSlug);
        if (cert && onQuickLook) {
          const certHref = 'blobUrl' in cert && cert.blobUrl ? cert.blobUrl : cert.assetPath;
          onQuickLook({
            title: cert.name,
            desc: `${cert.issuer} · ${cert.description}`,
            thumb: normalizeAssetUrl(cert.thumbPath),
            href: normalizeAssetUrl(certHref),
          });
          return;
        }
        onNavigate('certifications');
        return;
      }
      onNavigate(action.view);
    },
    [certifications, onNavigate, onQuickLook, onTick],
  );

  return (
    <MotionConfig reducedMotion="user">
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

          <div
            id="capability-tree-section"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 14,
              scrollMarginTop: 84,
            }}
          >
            <div>
              <strong style={{ fontSize: 17, letterSpacing: '-0.015em', display: 'block' }}>
                Interactive 3D Capability Tree
              </strong>
              <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                Select any core pillar below to grow its 3D spatial capability tree and inspect shipped proof of work.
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
                    if (k !== 'all' && openPillarId !== null) {
                      const firstMatch = SKILL_TREE_PILLARS.find((p) => p.domain === k);
                      if (firstMatch && activePillar?.domain !== k) {
                        openOrSwitchPillar(firstMatch.id, null, false);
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
              const isOpen = openPillarId === pillar.id && closingPillarId !== pillar.id;
              const dimmed = domain !== 'all' && pillar.domain !== domain;
              return (
                <DarkGlassPillarCard
                  key={pillar.id}
                  pillar={pillar}
                  isOpen={isOpen}
                  dimmed={dimmed}
                  onToggle={() => openOrSwitchPillar(pillar.id, null, false)}
                />
              );
            })}
          </div>

          <AnimatePresence>
            {activePillar && (
              <motion.div
                key="capability-3d-stage-shell"
                initial={{ opacity: 0, height: 0, y: 10 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                style={{ overflow: 'hidden', marginBottom: 18 }}
              >
                <CapabilityTree3D
                  pillar={activePillar}
                  selectedBranchId={selectedBranchId}
                  isClosing={closingPillarId === activePillar.id}
                  companionsEnabled={companionsEnabled}
                  onSelectBranch={setSelectedBranchId}
                  onCollapse={handleCollapse}
                  onRetractComplete={handleRetractComplete}
                  onTriggerAction={handleTriggerAction}
                  onTick={onTick}
                />
              </motion.div>
            )}
          </AnimatePresence>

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
                        openOrSwitchPillar(activeTrace.treePillarId, activeTrace.treeBranchId, true)
                      }
                    >
                      Highlight in 3D Tree ↑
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
                <span className="meta-pill">6 Repos · 8 Certs</span>
              </div>

              <div className="evidence-map">
                <div className="evidence-row">
                  <div>
                    <strong>Python, DBMS &amp; Data Core</strong>
                    <span>CareerCompass AI · GatePass DBMS · FIFA 2026 EDA</span>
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
                          openOrSwitchPillar('python', 'pandas', true);
                        } else if (item.slug.includes('fastapi') || item.slug.includes('schema')) {
                          openOrSwitchPillar('python', 'fastapi', true);
                        } else if (item.slug.includes('python')) {
                          openOrSwitchPillar('python', 'numpy', true);
                        } else if (item.slug.includes('groq')) {
                          openOrSwitchPillar('ai-rag', 'groq-llm', true);
                        } else if (item.slug.includes('neon') || item.slug.includes('sql')) {
                          openOrSwitchPillar('data-cloud', 'neon-pg', true);
                        } else if (item.slug.includes('c-core')) {
                          openOrSwitchPillar('data-cloud', 'c-systems', true);
                        } else {
                          openOrSwitchPillar('js-web', 'js-es6', true);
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
    </MotionConfig>
  );
}