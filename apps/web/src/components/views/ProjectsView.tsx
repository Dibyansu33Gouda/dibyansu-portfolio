'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getProjectArtifact } from '@/data/project-artifacts';
import type { ProjectItem, QuickLookTarget } from '@/types/portfolio';

const SANDBOX_PRESETS = [
  {
    key: 'ai',
    label: 'Applied AI',
    target_role: 'Applied AI Engineer',
    current_skills: ['Python', 'FastAPI', 'Pydantic'],
    weekly_hours: 16,
  },
  {
    key: 'data',
    label: 'Data / ML',
    target_role: 'Data / ML Pipeline Intern',
    current_skills: ['Python', 'Pandas', 'SQL'],
    weekly_hours: 14,
  },
  {
    key: 'swe',
    label: 'Full-Stack',
    target_role: 'Full-Stack Next.js Engineer',
    current_skills: ['JavaScript', 'Next.js', 'Postgres'],
    weekly_hours: 15,
  },
] as const;

interface SandboxApiPayload {
  target_role: string;
  provider: string;
  readiness_score: number;
  matched_skills: string[];
  skill_gaps: string[];
  roadmap: Array<{
    phase: string;
    focus: string;
    deliverable: string;
    estimated_weeks: number;
  }>;
}

interface ProjectsViewProps {
  projects: ProjectItem[];
  beamStages: readonly (readonly [string, string, string])[];
  activeCaseSlug: string | null;
  onOpenCase: (slug: string | null) => void;
  onViewIncremented: (slug: string, views: number) => void;
  onQuickLook?: (target: QuickLookTarget) => void;
  onOpenAi: (preset?: string) => void;
  onTick: (freq?: number) => void;
}

export function ProjectsView({
  projects,
  beamStages,
  activeCaseSlug,
  onOpenCase,
  onViewIncremented,
  onQuickLook,
  onOpenAi,
  onTick,
}: ProjectsViewProps) {
  const [catFilter, setCatFilter] = useState<'all' | 'ai' | 'data' | 'cli'>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [flippedSlugs, setFlippedSlugs] = useState<Record<string, boolean>>({});
  const [openKebab, setOpenKebab] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [beamIdx, setBeamIdx] = useState(0);

  const [sandboxKey, setSandboxKey] = useState<string>('ai');
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxData, setSandboxData] = useState<SandboxApiPayload>({
    target_role: 'Applied AI Engineer',
    provider: 'deterministic_pydantic_v2',
    readiness_score: 68,
    matched_skills: ['Python', 'FastAPI', 'Pydantic'],
    skill_gaps: ['RAG', 'LLM Eval', 'Next.js'],
    roadmap: [
      {
        phase: 'Phase 1 · Schema & Core Foundations',
        focus: 'Close gaps in RAG, LLM Eval',
        deliverable: 'Validated Pydantic V2 contract & benchmarked Python module',
        estimated_weeks: 1,
      },
      {
        phase: 'Phase 2 · Grounded API Pipeline',
        focus: 'Build async integration for Applied AI Engineer',
        deliverable: 'FastAPI + Neon Postgres service with pytest coverage',
        estimated_weeks: 2,
      },
      {
        phase: 'Phase 3 · Deployment & Latency Proof',
        focus: 'Edge rate limiting, caching, and P95 telemetry',
        deliverable: 'Live Vercel + Render proof deployment',
        estimated_weeks: 1,
      },
    ],
  });

  const tabsRef = useRef<HTMLDivElement | null>(null);
  const [swipeStyle, setSwipeStyle] = useState({ left: 0, width: 0 });

  const measureSwipe = () => {
    const box = tabsRef.current;
    if (!box) return;
    const act = box.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (act) setSwipeStyle({ left: act.offsetLeft, width: act.offsetWidth });
  };

  useLayoutEffect(() => {
    measureSwipe();
  }, [catFilter, activeCaseSlug]);

  useEffect(() => {
    window.addEventListener('resize', measureSwipe);
    return () => window.removeEventListener('resize', measureSwipe);
  }, []);

  useEffect(() => {
    if (!openKebab) return;
    const close = () => setOpenKebab(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [openKebab]);

  const handleOpenCase = async (slug: string) => {
    onTick(620);
    onOpenCase(slug);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}/view`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = (await res.json()) as { slug: string; views: number };
        if (typeof json.views === 'number') {
          onViewIncremented(slug, json.views);
        }
      }
    } catch {
      // ignore offline telemetry increment failure
    }
  };

  const runSandboxRole = async (presetKey: string) => {
    onTick(560);
    setSandboxKey(presetKey);
    const preset = SANDBOX_PRESETS.find((x) => x.key === presetKey) ?? SANDBOX_PRESETS[0];
    setSandboxLoading(true);
    try {
      const res = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_role: preset.target_role,
          current_skills: [...preset.current_skills],
          experience_level: 'student',
          weekly_hours: preset.weekly_hours,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as SandboxApiPayload;
        setSandboxData(data);
      }
    } catch {
      // Retain last verified state if network unavailable
    } finally {
      setSandboxLoading(false);
    }
  };

  const filtered = projects.filter(
    (p) =>
      (catFilter === 'all' || p.cat === catFilter) &&
      (tagFilter === 'all' || p.stack.some((s) => s.includes(tagFilter))),
  );
  const showFlagship = catFilter === 'all' && tagFilter === 'all';
  const gridItems = showFlagship ? filtered.slice(1) : filtered;
  const activeCase = projects.find((p) => p.slug === activeCaseSlug) ?? projects[0];
  const currentBeam = beamStages[beamIdx] ?? beamStages[0];

  return (
    <section className="view-panel" id="view-projects">
      <div className="section first">
        {!activeCaseSlug ? (
          <div>
            <div className="sec-head">
              <div>
                <div className="eyebrow">Selected Engineering Work</div>
                <h2 className="sec-title">Projects &amp; Interactive Sandboxes</h2>
                <p className="sec-sub">
                  Flagship architecture spotlight, live `/api/sandbox` proof-of-work generator, and 3D spec flip cards.
                </p>
              </div>
              <div ref={tabsRef} className="swipe-tabs" id="projTabs">
                <div
                  className="swipe-line"
                  style={{ left: `${swipeStyle.left}px`, width: `${swipeStyle.width}px` }}
                />
                {(
                  [
                    ['all', `All (${projects.length})`],
                    ['ai', 'AI Systems'],
                    ['data', 'Data & DBMS'],
                    ['cli', 'Python Tools'],
                  ] as const
                ).map(([cat, label]) => (
                  <button
                    key={cat}
                    type="button"
                    className="swipe-tab"
                    aria-selected={catFilter === cat}
                    onClick={() => {
                      onTick(560);
                      setCatFilter(cat);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="chip-scroller">
              {[
                ['all', 'All Stacks'],
                ['Next.js', 'Next.js 16'],
                ['Flutter', 'Flutter'],
                ['FastAPI', 'FastAPI'],
                ['MySQL 8.0', 'MySQL 8.0'],
                ['Llama 3.3', 'Groq Llama 3.3'],
                ['Pandas', 'Pandas'],
                ['NumPy', 'NumPy'],
                ['Python', 'Python'],
                ['Tkinter', 'Tkinter'],
              ].map(([tag, label]) => (
                <button
                  key={tag}
                  type="button"
                  className={`chip-pill${tagFilter === tag ? ' active' : ''}`}
                  onClick={() => {
                    onTick(560);
                    setTagFilter(tag);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {showFlagship && (
              <div className="card flagship-split flagship-beam" style={{ marginBottom: 18 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                    <span
                      className="meta-pill"
                      style={{
                        color: 'var(--green)',
                        background: 'var(--green-soft)',
                        borderColor: 'transparent',
                      }}
                    >
                      <span className="dot-live" />
                      Live &middot; Flagship
                    </span>
                    <span className="meta-pill">Google Vibe Coding Hackathon</span>
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, letterSpacing: '-0.03em' }}>
                    CareerCompass AI
                  </h3>
                  <p style={{ fontSize: 14.5, color: 'var(--fg-2)', marginTop: 6 }}>
                    Paste a resume, choose a target engineering role, and generate a deterministic multi-week roadmap with FastAPI + Pydantic V2 + Groq Llama 3.3.
                  </p>
                  <div className="mini-ui-stage beam-circuit-wrap">
                    <div className="beam-nodes">
                      {['Next.js 16', 'FastAPI', 'Groq Llama 3.3', 'Neon + Redis'].map((lbl, idx) => (
                        <button
                          key={lbl}
                          type="button"
                          className={`beam-node-btn${beamIdx === idx ? ' active' : ''}`}
                          onClick={() => {
                            onTick(620);
                            setBeamIdx(idx);
                          }}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <svg className="beam-svg" viewBox="0 0 480 24" fill="none" aria-hidden="true">
                      <path className="beam-track" d="M 30 12 C 110 2, 160 22, 240 12 C 320 2, 370 22, 450 12" />
                      <path className="beam-packet" d="M 30 12 C 110 2, 160 22, 240 12 C 320 2, 370 22, 450 12" />
                      <circle cx="30" cy="12" r="3" fill="var(--fg)" />
                      <circle cx="170" cy="13" r="3" fill="var(--fg)" />
                      <circle cx="310" cy="11" r="3.5" fill="var(--accent)" />
                      <circle cx="450" cy="12" r="3" fill="var(--green)" />
                    </svg>
                    <div className="beam-readout">
                      <span>Stage: {currentBeam?.[0]}</span>
                      <span style={{ color: currentBeam?.[2] }}>{currentBeam?.[1]}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ height: 36, fontSize: 13, padding: '0 16px' }}
                        onClick={() => void handleOpenCase('career-compass-ai')}
                      >
                        Open Case Study &rarr;
                      </button>
                      <a
                        href="https://career-compass-ai-belv-56zacrjzk-dibyansu-coding.vercel.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary"
                        style={{ height: 36, fontSize: 13, padding: '0 14px' }}
                      >
                        Live Demo &#8599;
                      </a>
                    </div>
                  </div>
                </div>

                {/* Real API-Powered CareerCompass Sandbox */}
                <div
                  className="mini-ui-stage"
                  style={{ margin: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--muted)' }}>
                    <span>Interactive Proof Sandbox</span>
                    <span style={{ color: 'var(--accent)' }}>
                      {sandboxLoading ? 'Running API...' : `${sandboxData.readiness_score}% Ready · /api/sandbox`}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {SANDBOX_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        className={`chip-pill${sandboxKey === preset.key ? ' active' : ''}`}
                        onClick={() => void runSandboxRole(preset.key)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    {sandboxData.roadmap.map((step, i) => (
                      <div key={step.phase} className="sandbox-row">
                        <strong style={{ fontSize: 12 }}>
                          {step.phase}: {step.focus}
                        </strong>
                        <span
                          style={{
                            color: i === 0 ? 'var(--green)' : i === 1 ? 'var(--accent)' : 'var(--muted)',
                            fontWeight: 600,
                            fontSize: 11.5,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {step.estimated_weeks}w
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="bento-2">
              {gridItems.map((p) => {
                const flipped = Boolean(flippedSlugs[p.slug]);
                const kebabOpen = openKebab === p.slug;
                const artifact = getProjectArtifact(p.slug);
                return (
                  <div
                    key={p.slug}
                    className={`flip-scene${flipped ? ' flipped' : ''}`}
                    data-ctx="project"
                    data-slug={p.slug}
                    data-name={p.name}
                  >
                    <div className="flip-inner">
                      <div className="flip-face">
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                              <span className="icon-chip" style={{ width: 32, height: 32 }}>
                                <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                                  <polyline points="4 17 10 11 4 5" />
                                  <line x1="12" y1="19" x2="20" y2="19" />
                                </svg>
                              </span>
                              <div>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase' }}>
                                  {p.status}
                                  {artifact?.isPrivateRepo ? ' · Private Repo' : ''}
                                </div>
                                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.tag}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button
                                type="button"
                                className="pill-btn"
                                style={{ height: 28, fontSize: 11.5, padding: '0 10px' }}
                                onClick={() => {
                                  onTick(420);
                                  setFlippedSlugs((prev) => ({ ...prev, [p.slug]: !prev[p.slug] }));
                                }}
                              >
                                Specs &#8635;
                              </button>
                              <div className="kebab-wrap">
                                <button
                                  type="button"
                                  className="kebab-btn"
                                  aria-label="More actions"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onTick(600);
                                    setOpenKebab((prev) => (prev === p.slug ? null : p.slug));
                                  }}
                                >
                                  &#8942;
                                </button>
                                <div className={`kebab-pop${kebabOpen ? ' open' : ''}`}>
                                  <button type="button" onClick={() => void handleOpenCase(p.slug)}>
                                    Open Case Study
                                  </button>
                                  {artifact?.thumbnailPath && onQuickLook && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onQuickLook({
                                          title: artifact.apkUrl ? `${p.name} — Laptop Preview` : `${p.name} — UI Preview`,
                                          desc: artifact.deploymentNote ?? p.tag,
                                          thumb: artifact.thumbnailPath!,
                                          href: p.demoUrl ?? artifact.apkUrl ?? artifact.thumbnailPath!,
                                        })
                                      }
                                    >
                                      Preview Screen
                                    </button>
                                  )}
                                  {p.demoUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        window.open(p.demoUrl!, '_blank', 'noopener,noreferrer')
                                      }
                                    >
                                      Live Demo &#8599;
                                    </button>
                                  )}
                                  {artifact?.apkUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        window.open(artifact.apkUrl!, '_blank', 'noopener,noreferrer')
                                      }
                                    >
                                      {artifact.apkLabel ?? 'Download APK'} &#8599;
                                    </button>
                                  )}
                                  {p.sourceUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        window.open(p.sourceUrl!, '_blank', 'noopener,noreferrer')
                                      }
                                    >
                                      GitHub Repo &#8599;
                                    </button>
                                  )}
                                  <button type="button" onClick={() => onOpenAi(`Tell me about ${p.name}`)}>
                                    Ask AI Copilot
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                          {artifact?.thumbnailPath && (
                            <button
                              type="button"
                              className="proj-thumb"
                              aria-label={`Preview ${p.name} screen`}
                              onClick={() => {
                                onTick(580);
                                onQuickLook?.({
                                  title: artifact.apkUrl ? `${p.name} — Laptop Preview` : `${p.name} — UI Preview`,
                                  desc: artifact.deploymentNote ?? p.tag,
                                  thumb: artifact.thumbnailPath!,
                                  href: p.demoUrl ?? artifact.apkUrl ?? artifact.thumbnailPath!,
                                });
                              }}
                            >
                              <img
                                src={artifact.thumbnailPath}
                                alt={artifact.thumbnailAlt ?? `${p.name} preview`}
                                loading="lazy"
                                style={artifact.thumbnailPath.includes('gatepass') ? { objectPosition: 'center top' } : undefined}
                              />
                              <span className="proj-thumb-badge">
                                {artifact.apkUrl ? 'Laptop Preview · QuickLook' : 'UI Preview · QuickLook'}
                              </span>
                            </button>
                          )}
                          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 700 }}>
                            {p.name}
                          </h3>
                          <p style={{ fontSize: 13.5, color: 'var(--fg-2)', marginTop: 5 }}>{p.summary}</p>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, gap: 8, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            {p.stack.slice(0, 3).map((s) => (
                              <span key={s} className="chip-pill" style={{ height: 24, fontSize: 11 }}>
                                {s}
                              </span>
                            ))}
                          </div>
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            {p.demoUrl && (
                              <a
                                href={p.demoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pill-btn"
                                style={{ height: 29 }}
                              >
                                Live &#8599;
                              </a>
                            )}
                            {artifact?.apkUrl && (
                              <a
                                href={artifact.apkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="pill-btn"
                                style={{ height: 29 }}
                              >
                                APK &#8599;
                              </a>
                            )}
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ height: 29 }}
                              onClick={() => void handleOpenCase(p.slug)}
                            >
                              Case Study &rarr;
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flip-face flip-back">
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <strong>Architecture &amp; Fixes</strong>
                            <button
                              type="button"
                              className="pill-btn"
                              style={{ height: 28, fontSize: 11.5 }}
                              onClick={() => {
                                onTick(420);
                                setFlippedSlugs((prev) => ({ ...prev, [p.slug]: false }));
                              }}
                            >
                              &#8617; Front
                            </button>
                          </div>
                          <div className="code-box" style={{ margin: 0 }}>
                            {p.logs.join('\n')}
                          </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)', gap: 8, flexWrap: 'wrap' }}>
                          <span>{p.views} tracked views</span>
                          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                            {p.demoUrl && (
                              <a href={p.demoUrl} target="_blank" rel="noopener noreferrer">
                                Live Demo &#8599;
                              </a>
                            )}
                            {artifact?.apkUrl && (
                              <a href={artifact.apkUrl} target="_blank" rel="noopener noreferrer">
                                {artifact.apkLabel ?? 'Download APK'} &#8599;
                              </a>
                            )}
                            {p.sourceUrl ? (
                              <a href={p.sourceUrl} target="_blank" rel="noopener noreferrer">
                                GitHub Repo &#8599;
                              </a>
                            ) : (
                              <span>{artifact?.isPrivateRepo ? 'Private Repo' : 'Coursework Build'}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <div className="breadcrumb-bar">
              <button
                type="button"
                className="bc-btn"
                onClick={() => {
                  onOpenCase(null);
                }}
              >
                Projects
              </button>
              <span>/</span>
              <span className="bc-btn cur">{activeCase?.name}</span>
            </div>

            <div className={`case-grid${sidebarCollapsed ? ' collapsed' : ''}`}>
              <aside className="case-sidebar">
                <button
                  type="button"
                  className="sb-item"
                  onClick={() => setSidebarCollapsed((v) => !v)}
                  style={{ justifyContent: 'space-between', fontWeight: 600, color: 'var(--fg)', marginBottom: 6 }}
                >
                  <span className="sb-lbl">Case Studies</span>
                  <span>&#9776;</span>
                </button>
                {projects.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    className={`sb-item${activeCase?.slug === item.slug ? ' active' : ''}`}
                    onClick={() => void handleOpenCase(item.slug)}
                  >
                    <span>{activeCase?.slug === item.slug ? '●' : '○'}</span>
                    <span className="sb-lbl">{item.name}</span>
                  </button>
                ))}
              </aside>

              {activeCase && (() => {
                const activeArtifact = getProjectArtifact(activeCase.slug);
                return (
                  <article className="card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div className="eyebrow" style={{ margin: 0 }}>
                        Case Study &middot; {activeCase.status}
                        {activeArtifact?.isPrivateRepo ? ' · Private Repo' : ''}
                      </div>
                      <span className="meta-pill">{activeCase.views} tracked views</span>
                    </div>
                    <h2 className="sec-title" style={{ marginTop: 8 }}>
                      {activeCase.name}
                    </h2>
                    <p style={{ color: 'var(--fg-2)', marginTop: 8 }}>{activeCase.summary}</p>
                    {activeArtifact?.thumbnailPath && (
                      <>
                        <button
                          type="button"
                          className="proj-case-preview"
                          onClick={() => {
                            onTick(580);
                            onQuickLook?.({
                              title: activeArtifact.apkUrl
                                ? `${activeCase.name} — Laptop Preview`
                                : `${activeCase.name} — UI Preview`,
                              desc: activeArtifact.deploymentNote ?? activeCase.tag,
                              thumb: activeArtifact.thumbnailPath!,
                              href: activeCase.demoUrl ?? activeArtifact.apkUrl ?? activeArtifact.thumbnailPath!,
                            });
                          }}
                        >
                          <img
                            src={activeArtifact.thumbnailPath}
                            alt={activeArtifact.thumbnailAlt ?? `${activeCase.name} preview`}
                            style={
                              activeArtifact.thumbnailPath.includes('gatepass')
                                ? { objectPosition: 'center top' }
                                : undefined
                            }
                          />
                          <span className="proj-thumb-badge">Click to enlarge preview</span>
                        </button>
                        {activeArtifact.deploymentNote && (
                          <div
                            style={{
                              marginTop: 10,
                              padding: '8px 12px',
                              borderRadius: 10,
                              background: 'var(--surface-2)',
                              border: '1px solid var(--border)',
                              fontSize: 12,
                              fontFamily: 'var(--font-mono)',
                              color: 'var(--fg-2)',
                            }}
                          >
                            {activeArtifact.deploymentNote}
                          </div>
                        )}
                      </>
                    )}
                    <div className="pipe-row" style={{ margin: '18px 0' }}>
                      {activeCase.stack.map((s, idx) => (
                        <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span className="pipe-node">{s}</span>
                          {idx < activeCase.stack.length - 1 && <span>&rarr;</span>}
                        </span>
                      ))}
                    </div>
                    <strong style={{ fontSize: 14 }}>Engineering Log</strong>
                    <div className="code-box">{activeCase.logs.join('\n')}</div>
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                      <button type="button" className="pill-btn" onClick={() => onOpenCase(null)}>
                        &larr; All Projects
                      </button>
                      {activeArtifact?.apkUrl && (
                        <a
                          className="btn-primary"
                          style={{ height: 34, fontSize: 12.5, padding: '0 14px' }}
                          href={activeArtifact.apkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {activeArtifact.apkLabel ?? 'Download Android APK'} &#8599;
                        </a>
                      )}
                      {activeCase.sourceUrl ? (
                        <a
                          className="pill-btn"
                          href={activeCase.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          GitHub Repo &#8599;
                        </a>
                      ) : activeArtifact?.isPrivateRepo ? (
                        <span className="pill-btn" style={{ cursor: 'default', opacity: 0.85 }}>
                          Private Repository
                        </span>
                      ) : null}
                      {activeCase.demoUrl && (
                        <a
                          className="btn-primary"
                          style={{ height: 34, fontSize: 12.5, padding: '0 14px' }}
                          href={activeCase.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Live Demo &#8599;
                        </a>
                      )}
                    </div>
                  </article>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
