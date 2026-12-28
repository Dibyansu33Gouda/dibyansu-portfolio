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
  const [constIdx, setConstIdx] = useState(0);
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

  const groups: Array<{
    title: string;
    domains: string[];
    icon: React.ReactNode;
    items: SkillItem[];
  }> = [
    {
      title: 'Languages',
      domains: ['all', 'data', 'ai', 'frontend'],
      icon: (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      ),
      items: skills.filter((s) => s.groupLabel === 'Languages'),
    },
    {
      title: 'Frameworks & Infra',
      domains: ['all', 'ai', 'frontend', 'data'],
      icon: (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <path d="M8 21h8M12 18v3" />
        </svg>
      ),
      items: skills.filter((s) => s.groupLabel === 'Frameworks & Infra'),
    },
    {
      title: 'Data & AI Pipelines',
      domains: ['all', 'ai', 'data'],
      icon: (
        <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5" />
          <path d="M3 12c0 1.7 4 3 9 3s9-1.3 9-3" />
        </svg>
      ),
      items: skills.filter((s) => s.groupLabel === 'Data & AI Pipelines'),
    },
  ];

  const activeConst = constInfo[constIdx] ?? constInfo[0];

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

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <strong style={{ fontSize: 17, letterSpacing: '-0.015em' }}>Vector Capabilities Matrix</strong>
          <div className="chip-scroller" style={{ margin: 0, padding: 0 }}>
            {(
              [
                ['all', 'All Systems'],
                ['ai', 'AI & Backend'],
                ['data', 'Data & EDA'],
                ['frontend', 'Frontend & 3D'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`chip-pill${domain === k ? ' active' : ''}`}
                onClick={() => {
                  onTick(560);
                  setDomain(k);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="bento-3" style={{ marginBottom: 18 }}>
          {groups.map((group) => (
            <div key={group.title} className="card">
              <div className="icon-chip" style={{ marginBottom: 8 }}>
                {group.icon}
              </div>
              <strong style={{ fontSize: 16 }}>{group.title}</strong>
              <div className="prof-list">
                {group.items.map((item) => {
                  const dimmed = domain !== 'all' && item.category !== domain;
                  const isGreen = Boolean(item.cadenceTag);
                  return (
                    <div
                      key={item.slug}
                      className={`prof-row${isGreen ? ' hi' : ''}`}
                      style={{ opacity: dimmed ? 0.35 : 1 }}
                      onClick={() => {
                        if (item.slug.includes('c-core')) onNavigate('dsa');
                        else if (item.slug.includes('canvas')) onNavigate('home');
                        else if (item.slug.includes('fastapi') || item.slug.includes('python')) {
                          onTick(600);
                          setConstIdx(1);
                        } else if (item.slug.includes('groq')) {
                          onTick(600);
                          setConstIdx(3);
                        } else if (item.slug.includes('schema')) {
                          onTick(600);
                          setConstIdx(2);
                        } else {
                          onTick(600);
                          setConstIdx(4);
                        }
                      }}
                    >
                      <div className="prof-row-top">
                        <span>{item.name}</span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 12,
                            color: isGreen ? 'var(--green)' : 'var(--accent)',
                            fontWeight: isGreen ? 700 : 600,
                          }}
                        >
                          {item.levelPct}%{item.cadenceTag ? ` · ${item.cadenceTag}` : ''}
                        </span>
                      </div>
                      <div className="prof-track">
                        <div
                          className={`prof-fill${isGreen ? ' grn' : ''}`}
                          style={{ width: `${item.levelPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="bento-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>System Stack Constellation</strong>
              <span className="meta-pill">Tap node to inspect</span>
            </div>
            <div className="const-stage">
              <svg width="100%" height="44" viewBox="0 0 500 44" fill="none" aria-hidden="true">
                <path className="beam-track" d="M 32 22 C 95 6, 130 38, 195 22 C 255 6, 290 38, 355 22 C 405 10, 435 30, 470 22" />
                <path className="beam-packet" d="M 32 22 C 95 6, 130 38, 195 22 C 255 6, 290 38, 355 22 C 405 10, 435 30, 470 22" />
                <circle cx="32" cy="22" r="4" fill="var(--fg)" />
                <circle cx="145" cy="23" r="4" fill="var(--fg)" />
                <circle cx="255" cy="20" r="4" fill="var(--accent)" />
                <circle cx="365" cy="21" r="4" fill="var(--accent)" />
                <circle cx="470" cy="22" r="4" fill="var(--green)" />
              </svg>
              <div className="const-nodes">
                {['Next.js 16', 'FastAPI', 'Pydantic V2', 'Groq Llama 3.3', 'Pandas + Redis'].map(
                  (lbl, idx) => (
                    <button
                      key={lbl}
                      type="button"
                      className={`const-btn${constIdx === idx ? ' active' : ''}`}
                      onClick={() => {
                        onTick(600);
                        setConstIdx(idx);
                      }}
                    >
                      {lbl}
                    </button>
                  ),
                )}
              </div>
              <div className="beam-readout">
                <span>{activeConst?.[0]}</span>
                <span style={{ color: 'var(--accent)' }}>{activeConst?.[1]}</span>
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>GitHub Code Footprint &amp; Tooling</strong>
              <span className="meta-pill">5 Public Repos</span>
            </div>
            <div className="lang-seg-bar" aria-label="Language breakdown bar">
              <div style={{ width: '64%', background: 'var(--accent)', borderRadius: 4 }} />
              <div style={{ width: '24%', background: 'var(--fg)', borderRadius: 4 }} />
              <div style={{ width: '12%', background: 'var(--green)', borderRadius: 4 }} />
            </div>
            <div className="lang-legend">
              <span>
                <i className="lang-dot" style={{ background: 'var(--accent)' }} />
                <strong>Python</strong> 64%
              </span>
              <span>
                <i className="lang-dot" style={{ background: 'var(--fg)' }} />
                <strong>TypeScript</strong> 24%
              </span>
              <span>
                <i className="lang-dot" style={{ background: 'var(--green)' }} />
                <strong>SQL &amp; CSS</strong> 12%
              </span>
            </div>
            <div style={{ display: 'grid', gap: 8 }}>
              <div className="workflow-row">
                <span>Pydantic V2 Strict Schemas</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)', fontWeight: 600 }}>
                  Zero Parse Drift
                </span>
              </div>
              <div className="workflow-row">
                <span>GitHub Actions + Pytest / Vitest CI</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--muted)' }}>
                  Automated CI
                </span>
              </div>
              <div className="workflow-row">
                <span>Vercel Edge + Neon Postgres + Redis</span>
                <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--green)', fontWeight: 600 }}>
                  Sub-400ms P95
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
