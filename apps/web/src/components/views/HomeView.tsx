'use client';

import { useEffect, useRef, useState } from 'react';
import { DottedGlobe3D } from '@/components/canvas/DottedGlobe3D';
import { MorphCore3D } from '@/components/canvas/MorphCore3D';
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
  onToast: (msg: string) => void;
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
  onToast,
  onTick,
}: HomeViewProps) {
  const [lineIdx, setLineIdx] = useState(0);
  const [linePhase, setLinePhase] = useState<'idle' | 'leaving'>('idle');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [phrasePhase, setPhrasePhase] = useState<'idle' | 'out'>('idle');
  const [istClock, setIstClock] = useState('IST --:-- · Berhampur');
  const [litWords, setLitWords] = useState(6);

  const [coreMode, setCoreMode] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [speed, setSpeed] = useState(0.35);
  const [grainOn, setGrainOn] = useState(false);
  const [gyroLabel, setGyroLabel] = useState('Enable Gyroscope');

  const [featuredSlide, setFeaturedSlide] = useState(0);
  const [beamIdx, setBeamIdx] = useState(2);
  const [labRadialOpen, setLabRadialOpen] = useState(false);

  const [ior, setIor] = useState(0.065);
  const [lensPos, setLensPos] = useState({ x: 50, y: 50 });
  const [refractMapUrl, setRefractMapUrl] = useState('');
  const [tickerVals, setTickerVals] = useState([0, 0, 0, 0]);

  const manifestoRef = useRef<HTMLParagraphElement | null>(null);
  const refractBoxRef = useRef<HTMLDivElement | null>(null);
  const lensDragging = useRef(false);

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
    const size = 128;
    const half = 64;
    const hw = 82;
    const hh = 42;
    const r = 42;
    const depth = 18;
    const data = new Uint8ClampedArray(size * size * 4);
    for (let row = 0; row < half; row += 1) {
      const mR = size - 1 - row;
      const ay = -((row + 0.5) * ((2 * hh) / size) - hh);
      const sy = ay - hh + r;
      for (let col = 0; col < half; col += 1) {
        const mC = size - 1 - col;
        const ax = -((col + 0.5) * ((2 * hw) / size) - hw);
        const sx = ax - hw + r;
        const sdf = Math.hypot(Math.max(0, sx), Math.max(0, sy)) + Math.min(Math.max(sx, sy), 0) - r;
        const idx = [row * size + col, row * size + mC, mR * size + col, mR * size + mC].map(
          (v) => v * 4,
        );
        if (sdf >= 0) {
          idx.forEach((i) => {
            data[i] = data[i + 1] = data[i + 2] = 128;
            data[i + 3] = 0;
          });
          continue;
        }
        const edge = 1 - Math.max(0, Math.min(1, 1 + sdf / depth));
        const hx = 0.45 * (ax / hw) * edge;
        const hy = 0.45 * (ay / hh) * edge;
        const rP = Math.round((0.5 + hx) * 255);
        const rM = Math.round((0.5 - hx) * 255);
        const gP = Math.round((0.5 + hy) * 255);
        const gM = Math.round((0.5 - hy) * 255);
        data[idx[0]] = rP; data[idx[0] + 1] = gP; data[idx[0] + 2] = 220; data[idx[0] + 3] = 255;
        data[idx[1]] = rM; data[idx[1] + 1] = gP; data[idx[1] + 2] = 190; data[idx[1] + 3] = 255;
        data[idx[2]] = rP; data[idx[2] + 1] = gM; data[idx[2] + 2] = 190; data[idx[2] + 3] = 255;
        data[idx[3]] = rM; data[idx[3] + 1] = gM; data[idx[3] + 2] = 220; data[idx[3] + 3] = 255;
      }
    }
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.putImageData(new ImageData(data, size, size), 0, 0);
      setRefractMapUrl(c.toDataURL());
    }
  }, []);

  useEffect(() => {
    document.body.classList.toggle('grain-on', grainOn);
  }, [grainOn]);

  const featuredProject = projects[featuredSlide] ?? projects[0];
  const currentBeamStage = beamStages[beamIdx] ?? beamStages[0];

  return (
    <section className="view-panel" id="view-home">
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
            autoRotate={autoRotate}
            speed={speed}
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
      <div className="manifesto-wrap" id="manifestoSec">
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
      <div className="section" id="bentoSec">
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
            <div className={`card${featuredSlide === 0 ? ' flagship-beam' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow" style={{ margin: 0 }}>Featured Work</span>
                <span className="meta-pill">{featuredProject.status}</span>
              </div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 25, fontWeight: 700, marginTop: 8 }}>
                {featuredProject.name}
              </h3>
              <p style={{ fontSize: 14, color: 'var(--fg-2)', marginTop: 6 }}>{featuredProject.summary}</p>

              {featuredSlide === 0 && (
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
                    <span>Stage: {currentBeamStage?.[0]}</span>
                    <span style={{ color: currentBeamStage?.[2] }}>{currentBeamStage?.[1]}</span>
                  </div>
                </div>
              )}

              {featuredSlide === 1 && (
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

              {featuredSlide === 2 && (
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

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {featuredProject.stack.slice(0, 3).map((s) => (
                    <span key={s} className="chip-pill" style={{ height: 26, fontSize: 11.5 }}>
                      {s}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => onNavigate('projects', featuredProject.slug)}
                >
                  Case Study &rarr;
                </button>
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
                onTick(580);
                setFeaturedSlide(idx);
              }}
            />
          ))}
        </div>
      </div>

      {/* Recruiter Quick-Brief & Milestones */}
      <div className="section" id="milestonesSec">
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
              onClick={() => onCopy(email, 'Email copied to clipboard')}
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

      {/* Borderless 360° Orbiting Dotted Globe */}
      <DottedGlobe3D theme={theme} accentRgb={accentColors[0]} onTick={onTick} />

      {/* Interactive 3D Controls & Liquid Glass Optics Lab */}
      <div className="section" id="opticsSec">
        <div className="sec-head">
          <div>
            <div className="eyebrow">Design Engineering Craft</div>
            <h2 className="sec-title">3D Motion &amp; Liquid Glass Optics Lab</h2>
            <p className="sec-sub">
              Tune the 3D hero physics, test real SVG SDF optical refraction, or fan out the radial action orb.
            </p>
          </div>
        </div>

        <div className="bento-2">
          <div
            className="card optics-controls-card"
            style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
          >
            <div>
              <strong style={{ fontSize: 16.5 }}>3D Engine Physics &amp; Tactile Switches</strong>
              <p style={{ fontSize: 13.5, color: 'var(--fg-2)', marginTop: 4 }}>
                Live controls driving the hero particle system, film grain, and device orientation.
              </p>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12.5,
                    fontWeight: 600,
                    marginBottom: 8,
                  }}
                >
                  <span>Rotation Velocity</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                    {speed.toFixed(2)}x
                  </span>
                </div>
                <input
                  type="range"
                  className="range-input"
                  min={0}
                  max={100}
                  value={Math.round(speed * 100)}
                  onChange={(e) => setSpeed(Number(e.target.value) / 100)}
                  aria-label="Rotation Velocity"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '11px 13px',
                    borderRadius: 14,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  <span>Auto-Rotate</span>
                  <button
                    type="button"
                    className={`switch${autoRotate ? ' on' : ''}`}
                    aria-label="Toggle auto rotate"
                    onClick={() => {
                      onTick(520);
                      setAutoRotate((v) => !v);
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '11px 13px',
                    borderRadius: 14,
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  <span>Film Grain</span>
                  <button
                    type="button"
                    className={`switch${grainOn ? ' on' : ''}`}
                    aria-label="Toggle film grain"
                    onClick={() => {
                      onTick(520);
                      setGrainOn((v) => !v);
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ height: 38, fontSize: 13 }}
                onClick={async () => {
                  try {
                    const devOrient = window.DeviceOrientationEvent as unknown as {
                      requestPermission?: () => Promise<string>;
                    };
                    if (devOrient && typeof devOrient.requestPermission === 'function') {
                      const res = await devOrient.requestPermission();
                      if (res !== 'granted') {
                        onToast('Gyroscope permission denied');
                        return;
                      }
                    }
                    setGyroLabel('Gyroscope Active');
                    onToast('Tilt device or drag the 3D core directly');
                  } catch {
                    onToast('Drag the 3D core directly');
                  }
                }}
              >
                {gyroLabel}
              </button>

              <div className={`radial-wrap fan-left${labRadialOpen ? ' open' : ''}`}>
                <button
                  type="button"
                  className="radial-trigger"
                  aria-label="Radial quick actions"
                  onClick={() => {
                    onTick(620);
                    setLabRadialOpen((v) => !v);
                  }}
                >
                  +
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="Copy Email"
                  onClick={() => onCopy(email, 'Email copied')}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m3 7 9 6 9-6" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="GitHub"
                  onClick={() => window.open(githubUrl, '_blank', 'noopener,noreferrer')}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <circle cx="18" cy="18" r="3" />
                    <circle cx="6" cy="6" r="3" />
                    <path d="M6 9v12M13 6h3a2 2 0 0 1 2 2v7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="radial-orb"
                  title="Ask AI"
                  onClick={() => onOpenAi()}
                >
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                    <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <strong style={{ fontSize: 16.5 }}>SVG Optical Refraction Capsule</strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent)' }}>
                {ior.toFixed(3)} IOR
              </span>
            </div>

            {refractMapUrl && (
              <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
                <defs>
                  <filter
                    id="lgF"
                    filterUnits="objectBoundingBox"
                    primitiveUnits="objectBoundingBox"
                    x="0"
                    y="0"
                    width="1"
                    height="1"
                  >
                    <feFlood floodColor="rgb(128,128,128)" result="bg" />
                    <feImage
                      href={refractMapUrl}
                      x={((lensPos.x / 100) - 0.2).toFixed(3)}
                      y={((lensPos.y / 100) - 0.22).toFixed(3)}
                      width="0.40"
                      height="0.44"
                      preserveAspectRatio="none"
                      result="rm"
                    />
                    <feComposite in="rm" in2="bg" operator="over" result="m" />
                    <feDisplacementMap
                      in="SourceGraphic"
                      in2="m"
                      scale={ior}
                      xChannelSelector="R"
                      yChannelSelector="G"
                    />
                  </filter>
                </defs>
              </svg>
            )}

            <div ref={refractBoxRef} className="refract-box">
              <div
                className="refract-target"
                style={{ filter: refractMapUrl ? 'url(#lgF)' : undefined }}
              >
                <div>
                  <h4>
                    Spatial Optics
                    <br />
                    <span style={{ color: 'var(--accent)' }}>Over Live DOM</span>
                  </h4>
                </div>
              </div>
              <div
                className="glass-lens"
                style={{ left: `${lensPos.x}%`, top: `${lensPos.y}%` }}
                aria-label="Drag optical refraction lens"
                onPointerDown={(e) => {
                  lensDragging.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!lensDragging.current || !refractBoxRef.current) return;
                  const rb = refractBoxRef.current.getBoundingClientRect();
                  const xp = Math.max(0.18, Math.min(0.82, (e.clientX - rb.left) / rb.width));
                  const yp = Math.max(0.24, Math.min(0.76, (e.clientY - rb.top) / rb.height));
                  setLensPos({ x: xp * 100, y: yp * 100 });
                }}
                onPointerUp={() => {
                  lensDragging.current = false;
                }}
              />
            </div>

            <div
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 14,
                background: 'var(--surface-2)',
                border: '1px solid var(--border)',
              }}
            >
              <input
                type="range"
                className="range-input"
                min={15}
                max={110}
                value={Math.round(ior * 1000)}
                onChange={(e) => setIor(Number(e.target.value) / 1000)}
                aria-label="Optical refraction IOR"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
