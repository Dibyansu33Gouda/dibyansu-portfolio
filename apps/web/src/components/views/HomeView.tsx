'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { MyDeskSection } from '@/components/views/MyDeskSection';
import { MorphCore3D } from '@/components/canvas/MorphCore3D';
import { LiveSystemWalkthroughSection } from '@/components/views/LiveSystemWalkthroughSection';
import { HomeClosingFooter } from '@/components/views/HomeClosingFooter';
import { getProjectArtifact } from '@/data/project-artifacts';
import { PALETTES } from '@/lib/ui-helpers';
import type {
  AccentPaletteId,
  MilestoneItem,
  ProjectItem,
  QuickLookTarget,
  ThemeMode,
  ViewId,
} from '@/types/portfolio';

const KINETIC_LINES = [
  [{ t: 'Building' }, { t: 'applied AI', accent: true }, { t: 'systems.' }],
  [{ t: 'Shipping' }, { t: 'FastAPI', accent: true }, { t: 'pipelines.' }],
  [{ t: 'Crafting' }, { t: 'spatial 3D', accent: true }, { t: 'interfaces.' }],
  [{ t: 'Turning' }, { t: 'raw data', accent: true }, { t: 'into insight.' }],
] as const;

const MORPH_PHRASES = [
  'applied AI copilots',
  'FastAPI + Llama 3.3 APIs',
  'Pandas data pipelines',
  'spatial 3D web craft',
] as const;

const MARQUEE_ITEMS = [
  'Python 3.12',
  'FastAPI',
  'Next.js 16',
  'React 19',
  'Groq Llama 3.3',
  'Pandas',
  'NumPy',
  'PostgreSQL',
  'MySQL 8.0',
  'pgvector',
  'Redis',
  'Three.js',
  'Tailwind CSS',
];

const MANIFESTO_WORDS =
  'No decorative bloat. Just fast AI inference, reproducible Pandas pipelines, and spatial craft that feels physical.'.split(
    ' ',
  );
const MANIFESTO_HI = new Set([
  'fast',
  'AI',
  'inference,',
  'reproducible',
  'Pandas',
  'spatial',
  'physical.',
]);

interface HomeViewProps {
  theme: ThemeMode;
  palette: AccentPaletteId;
  accentColors: [[number, number, number], [number, number, number]];
  projects: ProjectItem[];
  certsCount: number;
  dsaSolvedCount: number;
  dsaStreak: number;
  milestones: MilestoneItem[];
  beamStages: readonly (readonly [string, string, string])[];
  email: string;
  githubUrl: string;
  onSelectPalette: (pal: AccentPaletteId) => void;
  onNavigate: (view: ViewId, caseSlug?: string) => void;
  onOpenAi: (preset?: string) => void;
  onCopy: (text: string, msg: string) => void;
  onQuickLook: (target: QuickLookTarget) => void;
  onTick: (freq?: number) => void;
}

export function HomeView({
  theme,
  palette,
  accentColors,
  projects,
  certsCount,
  dsaSolvedCount,
  dsaStreak,
  milestones,
  beamStages,
  email,
  githubUrl,
  onSelectPalette,
  onNavigate,
  onOpenAi,
  onCopy,
  onQuickLook,
  onTick,
}: HomeViewProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const [linePhase, setLinePhase] = useState<'idle' | 'leaving'>('idle');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [phrasePhase, setPhrasePhase] = useState<'idle' | 'out'>('idle');
  const [istClock, setIstClock] = useState('IST --:-- · Berhampur');
  const [litWords, setLitWords] = useState(6);

  const [coreMode, setCoreMode] = useState(0);
  const [featuredSlide, setFeaturedSlide] = useState(0);
  const [autoFeatured, setAutoFeatured] = useState(true);
  const [beamIdx, setBeamIdx] = useState(2);
  const [tickerVals, setTickerVals] = useState([0, 0, 0, 0]);

  const manifestoRef = useRef<HTMLParagraphElement | null>(null);
  const homeSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function syncIst() {
      try {
        const str = new Date().toLocaleTimeString('en-GB', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
        });
        setIstClock(`IST ${str} · Berhampur`);
      } catch {
        // ignore locale edge errors
      }
    }
    syncIst();
    const id = window.setInterval(syncIst, 20000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lineTimer = window.setInterval(() => {
      setLinePhase('leaving');
      window.setTimeout(() => {
        setLineIdx((i) => (i + 1) % KINETIC_LINES.length);
        setLinePhase('idle');
      }, 480);
    }, 3300);
    const phraseTimer = window.setInterval(() => {
      setPhrasePhase('out');
      window.setTimeout(() => {
        setPhraseIdx((i) => (i + 1) % MORPH_PHRASES.length);
        setPhrasePhase('idle');
      }, 340);
    }, 2800);
    return () => {
      window.clearInterval(lineTimer);
      window.clearInterval(phraseTimer);
    };
  }, []);

  useEffect(() => {
    function onScrollLit() {
      const el = manifestoRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const prog = Math.max(
        0.15,
        Math.min(1, (window.innerHeight * 0.85 - r.top) / (r.height + window.innerHeight * 0.35)),
      );
      setLitWords(Math.ceil(prog * MANIFESTO_WORDS.length));
    }
    window.addEventListener('scroll', onScrollLit, { passive: true });
    onScrollLit();
    return () => window.removeEventListener('scroll', onScrollLit);
  }, []);

  useEffect(() => {
    const targets = [projects.length, certsCount, dsaSolvedCount, 380];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTickerVals(targets);
      return;
    }
    const start = performance.now();
    const dur = 760;
    let raf = 0;
    function step(now: number) {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      setTickerVals(targets.map((t) => Math.round(t * ease)));
      if (p < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [projects.length, certsCount, dsaSolvedCount]);

  useEffect(() => {
    if (!autoFeatured || projects.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const featuredCount = Math.min(3, projects.length);
    const id = window.setInterval(() => {
      setFeaturedSlide((idx) => (idx + 1) % featuredCount);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoFeatured, projects.length]);

  useEffect(() => {
    const root = homeSectionRef.current;
    if (!root) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>('.reveal-section'));
    if (targets.length === 0) return;

    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -24px 0px' },
    );

    for (const el of targets) {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.96) {
        el.classList.add('is-visible');
      } else {
        io.observe(el);
      }
    }
    return () => io.disconnect();
  }, []);

  const featuredProject = projects[featuredSlide] ?? projects[0];
  const featuredArtifact = featuredProject ? getProjectArtifact(featuredProject.slug) : undefined;
  const currentBeamStage = beamStages[beamIdx] ?? beamStages[0];

  return (
    <section ref={homeSectionRef} className="view-panel" id="view-home">
      <div className="section first" id="heroSec">
        <div className="hero-grid">
          <div>
            <div className="hero-meta-row hero-load">
              <span className="meta-pill">{istClock}</span>
              <span
                className="meta-pill"
                style={{
                  color: 'var(--green)',
                  background: 'var(--green-soft)',
                  borderColor: 'color-mix(in srgb,var(--green) 26%,transparent)',
                }}
              >
                <span className="dot-live" />
                3rd Sem CSE · NIST
              </span>
            </div>

            <h1 className="hero-title hero-load">
              <span className="hero-static">
                <span className="blur-word" style={{ transitionDelay: '40ms' }}>
                  Dibyansu
                </span>{' '}
                <span className="blur-word" style={{ transitionDelay: '110ms' }}>
                  Gouda.
                </span>
              </span>
              <div
                className="kinetic-line-stage"
                onClick={() => {
                  onTick(600);
                  setLineIdx((i) => (i + 1) % KINETIC_LINES.length);
                }}
              >
                <div className="kinetic-line">
                  {KINETIC_LINES[lineIdx].map((w, idx) => (
                    <span
                      key={`${lineIdx}-${w.t}`}
                      style={{ transitionDelay: `${idx * 65}ms` }}
                      className={`k-word${'accent' in w && w.accent ? ' accent-word' : ''}${
                        linePhase === 'leaving' ? ' leaving' : ''
                      }`}
                    >
                      {w.t}
                    </span>
                  ))}
                </div>
              </div>
            </h1>

            <p className="kinetic-subline hero-load">
              I engineer{' '}
              <span className="morph-phrase-wrap">
                <span className={`morph-phrase${phrasePhase === 'out' ? ' out' : ''}`}>
                  {MORPH_PHRASES[phraseIdx]}
                </span>
              </span>{' '}
              powered by Python, FastAPI, Next.js 16, and Pandas — pairing Neon Postgres &amp;
              pgvector pipelines with tactile 3D interfaces.
            </p>

            <div className="cta-row hero-load">
              <button type="button" className="btn-primary" onClick={() => onNavigate('projects')}>
                Explore Projects &rarr;
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onOpenAi('Walk me through CareerCompass AI')}
              >
                <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                  <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                </svg>
                Ask AI Copilot
              </button>
            </div>

            <div className="palette-row hero-load" aria-label="Single-accent palette">
              <span>Accent</span>
              {(Object.keys(PALETTES) as AccentPaletteId[]).map((palId) => (
                <button
                  key={palId}
                  type="button"
                  className={`swatch-btn${palette === palId ? ' on' : ''}`}
                  style={{ background: PALETTES[palId].swatch }}
                  aria-label={PALETTES[palId].label}
                  onClick={() => onSelectPalette(palId)}
                />
              ))}
            </div>
          </div>

          <MorphCore3D
            mode={coreMode}
            onModeChange={setCoreMode}
            autoRotate
            speed={0.35}
            theme={theme}
            accentColors={accentColors}
            onTick={onTick}
          />
        </div>

        <div className="ticker-strip hero-load" aria-label="Live Portfolio Telemetry">
          <div className="ticker-card">
            <div className="icon-chip">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </div>
            <div>
              <div className="ticker-val">{String(tickerVals[0]).padStart(2, '0')}</div>
              <div className="ticker-lbl">Shipped Projects</div>
            </div>
          </div>

          <div className="ticker-card">
            <div className="icon-chip">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="5" />
                <path d="m9 13-1 8 4-2 4 2-1-8" />
              </svg>
            </div>
            <div>
              <div className="ticker-val">{String(tickerVals[1]).padStart(2, '0')}</div>
              <div className="ticker-lbl">Verified Creds</div>
            </div>
          </div>

          <div className="ticker-card">
            <div className="icon-chip">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" />
              </svg>
            </div>
            <div>
              <div className="ticker-val">{String(tickerVals[2]).padStart(2, '0')}+</div>
              <div className="ticker-lbl">DSA Commits</div>
            </div>
          </div>

          <div className="ticker-card">
            <div className="icon-chip">
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </div>
            <div>
              <div className="ticker-val">{String(tickerVals[3]).padStart(3, '0')}ms</div>
              <div className="ticker-lbl">Groq P95 Latency</div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll-Illuminated Manifesto */}
      <div className="manifesto-wrap reveal-section" id="manifestoSec">
        <p ref={manifestoRef} className="manifesto-text">
          {MANIFESTO_WORDS.map((word, idx) => (
            <span
              key={`${idx}-${word}`}
              className={`m-word${idx < litWords ? ' lit' : ''}${MANIFESTO_HI.has(word) ? ' hi' : ''}`}
            >
              {word}
            </span>
          ))}
        </p>
      </div>

      <div className="marquee" aria-hidden="true">
        <div className="mtrack">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${idx}-${item}`}>{item}</span>
          ))}
        </div>
      </div>

      {/* Rich Visual Bento Showcase */}
      <div className="section reveal-section" id="bentoSec">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Featured Systems &amp; Live Proof</div>
            <h2 className="sec-title">Engineered to ship, measured in latency.</h2>
          </div>
          <button type="button" className="pill-btn" onClick={() => onNavigate('projects')}>
            View All {String(projects.length).padStart(2, '0')} Projects &rarr;
          </button>
        </div>

        <div className="bento-asym" style={{ marginBottom: 16 }}>
          {featuredProject && (
            <div className={`card${featuredProject.cat === 'ai' ? ' flagship-beam' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="eyebrow" style={{ margin: 0 }}>
                  Featured Work {featuredArtifact?.isPrivateRepo ? '· Private Repo' : ''}
                </span>
                <span className="meta-pill">{featuredProject.status}</span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 25, fontWeight: 700, marginTop: 8 }}>
                {featuredProject.name}
              </h3>
              <p style={{ fontSize: 14, color: 'var(--fg-2)', marginTop: 6 }}>{featuredProject.summary}</p>

              {featuredProject.slug === 'career-compass-ai' && (
                <div className="mini-ui-stage beam-circuit-wrap">
                  <div className="beam-nodes">
                    {['Next.js 16', 'FastAPI', 'Groq Llama 3.3', 'Neon + Redis'].map((lbl, idx) => (
                      <button
                        key={lbl}
                        type="button"
                        className={`beam-node-btn${beamIdx === idx ? ' active' : ''}`}
                        onClick={() => {
                          setAutoFeatured(false);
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
                    <span>Stage: {currentBeamStage?.[0]}</span>
                    <span style={{ color: currentBeamStage?.[2] }}>{currentBeamStage?.[1]}</span>
                  </div>
                </div>
              )}

              {featuredProject.slug === 'authentix' && (
                <div className="mini-ui-stage home-authentix-stage">
                  {featuredArtifact?.thumbnailPath && (
                    <button
                      type="button"
                      className="home-authentix-thumb"
                      aria-label="Preview Authentix laptop view"
                      onClick={() => {
                        setAutoFeatured(false);
                        onTick(580);
                        onQuickLook({
                          title: 'Authentix — Laptop Preview',
                          desc: featuredArtifact.deploymentNote ?? featuredProject.tag,
                          thumb: featuredArtifact.thumbnailPath!,
                          href: featuredArtifact.apkUrl ?? featuredArtifact.thumbnailPath!,
                        });
                      }}
                    >
                      <Image
                        src={featuredArtifact.thumbnailPath}
                        alt={featuredArtifact.thumbnailAlt ?? 'Authentix laptop preview'}
                        width={1344}
                        height={756}
                        sizes="(max-width: 768px) 100vw, 180px"
                        loading="lazy"
                        style={{ width: '100%', height: 'auto', display: 'block' }}
                      />
                    </button>
                  )}
                  <div style={{ display: 'grid', gap: 7, minWidth: 0 }}>
                    <div className="sandbox-row">
                      <span>Multimodal AI + ML Kit OCR</span>
                      <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 11.5 }}>EN / हिंदी</span>
                    </div>
                    <div className="sandbox-row">
                      <span>1930 Panic + IT Rules 2026</span>
                      <span style={{ color: 'var(--green)', fontWeight: 600, fontSize: 11.5 }}>2h / 3h</span>
                    </div>
                    <div className="sandbox-row">
                      <span>Section 63 BSA SHA-256</span>
                      <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: 11.5 }}>Zero-Storage</span>
                    </div>
                  </div>
                </div>
              )}

              {featuredProject.slug === 'gate-pass' && (
                <div className="mini-ui-stage home-authentix-stage">
                  {featuredArtifact?.thumbnailPath && (
                    <button
                      type="button"
                      className="home-authentix-thumb"
                      aria-label="Preview GatePass Admin Dashboard view"
                      onClick={() => {
                        setAutoFeatured(false);
                        onTick(580);
                        onQuickLook({
                          title: 'GatePass — Admin Dashboard Preview',
                          desc: featuredArtifact.deploymentNote ?? featuredProject.tag,
                          thumb: featuredArtifact.thumbnailPath!,
                          href: featuredProject.demoUrl ?? featuredArtifact.thumbnailPath!,
                        });
                      }}
                    >
                      <Image
                        src={featuredArtifact.thumbnailPath}
                        alt={featuredArtifact.thumbnailAlt ?? 'GatePass dashboard preview'}
                        width={1920}
                        height={986}
                        sizes="(max-width: 768px) 100vw, 180px"
                        loading="lazy"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          objectPosition: 'center top',
                          display: 'block',
                        }}
                      />
                    </button>
                  )}
                  <div style={{ display: 'grid', gap: 7, minWidth: 0 }}>
                    <div className="sandbox-row">
                      <span>7-Table 3NF + CHECK Keys</span>
                      <span style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 11.5 }}>MySQL 8.0</span>
                    </div>
                    <div className="sandbox-row">
                      <span>ACID Flow + v_visit_history</span>
                      <span style={{ color: 'var(--green)', fontWeight: 600, fontSize: 11.5 }}>Views · JOINs</span>
                    </div>
                    <div className="sandbox-row">
                      <span>Argon2 RBAC (3 Roles)</span>
                      <span style={{ color: 'var(--muted)', fontWeight: 600, fontSize: 11.5 }}>Render Live</span>
                    </div>
                  </div>
                </div>
              )}

              {featuredProject.slug === 'fifa-2026-player-analysis' && (
                <div className="mini-ui-stage">
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600, marginBottom: 8 }}>
                    PER-90 NORMALIZED OUTPUT (PANDAS)
                  </div>
                  <div style={{ display: 'grid', gap: 8 }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span>xG / 90</span>
                        <span>0.78</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-3)', marginTop: 3 }}>
                        <div style={{ width: '78%', height: '100%', borderRadius: 99, background: 'var(--accent)' }} />
                      </div>
                    </div>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span>Progressive Passes</span>
                        <span>8.4</span>
                      </div>
                      <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-3)', marginTop: 3 }}>
                        <div style={{ width: '66%', height: '100%', borderRadius: 99, background: 'var(--green)' }} />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {featuredProject.slug === 'python-todo-cli' && (
                <div className="mini-ui-stage">
                  <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 600, marginBottom: 8 }}>
                    PERSISTENT JSON STORE PREVIEW
                  </div>
                  <div style={{ display: 'grid', gap: 6, fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    <div className="sandbox-row">
                      <span>[✓] #01 Migrate inference to Groq</span>
                      <span style={{ color: 'var(--green)' }}>HIGH</span>
                    </div>
                    <div className="sandbox-row">
                      <span>[ ] #02 Binary search in Python</span>
                      <span style={{ color: 'var(--accent)' }}>DUE</span>
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {featuredProject.stack.slice(0, 3).map((s) => (
                    <span key={s} className="chip-pill" style={{ height: 26, fontSize: 11.5 }}>
                      {s}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  {featuredProject.demoUrl && (
                    <a
                      href={featuredProject.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill-btn"
                      onClick={() => setAutoFeatured(false)}
                    >
                      Live Demo &#8599;
                    </a>
                  )}
                  {featuredArtifact?.apkUrl && (
                    <a
                      href={featuredArtifact.apkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pill-btn"
                      onClick={() => setAutoFeatured(false)}
                    >
                      Download APK &#8599;
                    </a>
                  )}
                  <button
                    type="button"
                    className="pill-btn"
                    onClick={() => onNavigate('projects', featuredProject.slug)}
                  >
                    Case Study &rarr;
                  </button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gap: 16 }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow" style={{ margin: 0 }}>Right Now &middot; /now</span>
                <span style={{ color: 'var(--green)', fontSize: 12, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span className="dot-live" />
                  Active
                </span>
              </div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginTop: 8 }}>
                Shipping Neon PG Vector Search &amp; Striver A2Z
              </h3>
              <p style={{ fontSize: 13.5, color: 'var(--fg-2)', marginTop: 6 }}>
                Running Hybrid RAG across Next.js 16 + Render FastAPI while logging daily Python DSA commits.
              </p>
              <div style={{ marginTop: 12 }}>
                <button type="button" className="pill-btn" onClick={() => onNavigate('notes')}>
                  Read Field Notes &rarr;
                </button>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow" style={{ margin: 0 }}>Live Telemetry</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)' }}>
                  {dsaStreak}d Streak
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, margin: '12px 0' }}>
                <div style={{ padding: 10, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: 20 }}>{String(projects.length).padStart(2, '0')}</strong>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>Projects</div>
                </div>
                <div style={{ padding: 10, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: 20 }}>{String(certsCount).padStart(2, '0')}</strong>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>Certs</div>
                </div>
                <div style={{ padding: 10, borderRadius: 12, background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <strong style={{ fontSize: 20, color: 'var(--green)' }}>
                    {String(dsaSolvedCount).padStart(2, '0')}+
                  </strong>
                  <div style={{ fontSize: 11, color: 'var(--muted)' }}>DSA Logs</div>
                </div>
              </div>
              <button
                type="button"
                className="pill-btn"
                style={{ justifySelf: 'start' }}
                onClick={() => onNavigate('dsa')}
              >
                Open 12-Month DSA Grid &rarr;
              </button>
            </div>
          </div>
        </div>

        <div className="worm-pager">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`worm-dot${featuredSlide === idx ? ' active' : ''}`}
              aria-label={`Featured Slide ${idx + 1}`}
              onClick={() => {
                setAutoFeatured(false);
                onTick(580);
                setFeaturedSlide(idx);
              }}
            />
          ))}
        </div>
      </div>

      {/* Recruiter Quick-Brief & Milestones */}
      <div className="section reveal-section" id="milestonesSec">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Background &amp; Recruiter vCard</div>
            <h2 className="sec-title">Education, Hackathons &amp; Engineering Cadence</h2>
          </div>
          <button type="button" className="pill-btn" onClick={() => onNavigate('contact')}>
            Direct Contact &rarr;
          </button>
        </div>

        <div className="recruiter-strip">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>
              Recruiter Quick-Brief · Instant Actions
            </div>
            <strong style={{ fontSize: 15 }}>
              B.Tech CSE · Sem 3 · NIST University · Open to AI &amp; Full-Stack Internships
            </strong>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pill-btn"
              onClick={() => onCopy(email, '✓ Email copied to clipboard')}
            >
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span>Copy Email</span>
            </button>
            <button
              type="button"
              className="pill-btn"
              onClick={() =>
                onQuickLook({
                  title: 'VIBE2SHIP Hackathon',
                  desc: 'Google × Coding Ninjas Hackathon',
                  thumb: '/assets/certs/thumbs/vibe2ship-hackathon.png',
                  href: '/assets/certs/vibe2ship-hackathon.pdf',
                })
              }
            >
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              <span>QuickLook VIBE2SHIP</span>
            </button>
            <a className="pill-btn" href={githubUrl} target="_blank" rel="noopener noreferrer">
              <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <circle cx="18" cy="18" r="3" />
                <circle cx="6" cy="6" r="3" />
                <path d="M6 9v12M13 6h3a2 2 0 0 1 2 2v7" />
              </svg>
              <span className="nowrap-badge">GitHub &#8599;</span>
            </a>
          </div>
        </div>

        <div className="bento-3">
          {milestones.map((m) => (
            <div key={m.slug} className="milestone-card">
              <span className="milestone-tag">{m.tag}</span>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>{m.title}</h3>
              <p style={{ fontSize: 13.5, color: 'var(--fg-2)' }}>{m.description}</p>
              <div
                style={{
                  fontSize: 12,
                  color:
                    m.tone === 'green'
                      ? 'var(--green)'
                      : m.tone === 'accent'
                        ? 'var(--accent)'
                        : 'var(--muted)',
                  fontWeight: m.tone === 'muted' ? 400 : 600,
                  marginTop: 4,
                }}
              >
                {m.tone === 'green' ? '● ' : ''}
                {m.footerLabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Isometric My Desk Workspace */}
      <MyDeskSection onTick={onTick} />

      {/* Live System Walkthrough (Real Screenshots + Animated Pipeline) */}
      <LiveSystemWalkthroughSection
        projects={projects}
        onNavigate={onNavigate}
        onOpenAi={onOpenAi}
        onTick={onTick}
      />

      {/* Understated Closing Sign-Off & Telemetry Footer */}
      <HomeClosingFooter
        email={email}
        githubUrl={githubUrl}
        onCopy={onCopy}
        onNavigate={onNavigate}
        onTick={onTick}
      />
    </section>
  );
}
