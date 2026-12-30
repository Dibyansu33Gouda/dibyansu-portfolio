'use client';

import dynamic from 'next/dynamic';
import { MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildArchitectureSystems,
  type ArchitectureLayerId,
} from '@/data/architecture-xray';
import type { ProjectItem, ViewId } from '@/types/portfolio';

const LAYER_ORDER: readonly ArchitectureLayerId[] = [
  'client',
  'api',
  'inference',
  'data',
];

const ArchitectureXRay3D = dynamic(
  () =>
    import('@/components/canvas/ArchitectureXRay3D').then(
      (m) => m.ArchitectureXRay3D,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="xray-canvas-loading" role="status" aria-live="polite">
        <span className="xray-pulse-dot" />
        <span>Initializing 3D Architecture X-Ray...</span>
      </div>
    ),
  },
);

function FastApiBrandSvg() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#009688" />
      <path d="M13.2 4.4L6.4 13.6h5l-1.2 6L17.6 10.4h-5.2z" fill="#ffffff" />
    </svg>
  );
}

function GroqBrandSvg() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="6" fill="#F55036" />
      <path
        d="M16.5 9.2A5.5 5.5 0 1 0 17.2 13.8h-4.8v-2.4h5.1"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function VercelBrandSvg() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#0f172a" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
      <path d="M12 5.4L19 17.4H5z" fill="#ffffff" />
    </svg>
  );
}

function NeonBrandSvg() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#0b1915" stroke="#00E599" strokeWidth="1.6" />
      <path
        d="M7 17V7l8 9V7"
        fill="none"
        stroke="#00E599"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="17.2" cy="16.6" r="1.6" fill="#00E599" />
    </svg>
  );
}

function RedisBrandSvg() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill="#1d0d10" stroke="rgba(220,56,45,0.6)" strokeWidth="1.4" />
      <path d="M12 11.6L18.4 14.6L12 17.6L5.6 14.6Z" fill="#991b1b" />
      <path d="M12 8.4L18.4 11.4L12 14.4L5.6 11.4Z" fill="#dc2626" />
      <path d="M12 5.2L18.4 8.2L12 11.2L5.6 8.2Z" fill="#ef4444" />
    </svg>
  );
}

function DossierLayerPreview({
  systemId,
  layerId,
}: {
  systemId: string;
  layerId: ArchitectureLayerId;
}) {
  const isCareer = systemId === 'career-compass-ai';

  if (layerId === 'client') {
    return (
      <div className="xray-mini-ui" aria-label="Miniature live app UI preview">
        <div className="xray-mini-ui-bar">
          <span className="xray-mini-ui-route">
            {isCareer ? 'app/page.tsx · Next.js 15' : 'SpotlightModal.tsx · Next.js 16'}
          </span>
          <span className="xray-live-ui-pill">
            <span className="xray-live-dot" aria-hidden="true" />
            Live UI
          </span>
        </div>

        {isCareer ? (
          <div className="xray-mini-ui-body">
            <div className="xray-mini-input-row">
              <span className="xray-mini-chip">Applied AI Engineer</span>
              <span className="xray-mini-cta">Generate Roadmap &rarr;</span>
            </div>
            <div className="xray-mini-steps">
              <div>
                <span>Phase 1 · Schema &amp; Core</span>
                <span>1w</span>
              </div>
              <div>
                <span>Phase 2 · FastAPI + Neon</span>
                <span>2w</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="xray-mini-ui-body">
            <div className="xray-mini-search-row">
              <span>Ask about CareerCompass AI...</span>
              <kbd>⌘K</kbd>
            </div>
            <div className="xray-mini-citations">
              <span className="xray-mini-cite">CareerCompass &rarr;</span>
              <span className="xray-mini-cite green">Hybrid RRF · 33 chunks</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (layerId === 'api') {
    return (
      <div className="xray-brand-strip">
        <div className="xray-brand-pill">
          <FastApiBrandSvg />
          <span>FastAPI</span>
        </div>
        <span className="xray-route-trace">
          {isCareer ? 'POST /api/roadmap · Pydantic V2' : 'POST /api/chat · HMAC + Zod'}
        </span>
      </div>
    );
  }

  if (layerId === 'inference') {
    return (
      <div className="xray-brand-strip">
        <div className="xray-brand-pill">
          <GroqBrandSvg />
          <span>{isCareer ? 'Groq Llama 3.3 70B' : 'Groq + Gemini 1536d'}</span>
        </div>
        <span className="xray-token-pulse">
          <span className="xray-token-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          {isCareer ? '380ms P95' : '3-tier failover'}
        </span>
      </div>
    );
  }

  return (
    <div className="xray-brand-strip">
      <div className="xray-brand-pill">
        <VercelBrandSvg />
        <span>Vercel</span>
      </div>
      <div className="xray-brand-pill">
        <NeonBrandSvg />
        <span>{isCareer ? 'Neon SQL' : 'pgvector'}</span>
      </div>
      <div className="xray-brand-pill">
        <RedisBrandSvg />
        <span>Redis</span>
      </div>
    </div>
  );
}

interface ArchitectureXRaySectionProps {
  projects: ProjectItem[];
  onNavigate: (view: ViewId, caseSlug?: string) => void;
  onTick: (freq?: number) => void;
}

export function ArchitectureXRaySection({
  projects,
  onNavigate,
  onTick,
}: ArchitectureXRaySectionProps) {
  const systems = useMemo(() => buildArchitectureSystems(projects), [projects]);

  const [activeSystemId, setActiveSystemId] = useState<string>(
    systems[0]?.id ?? 'career-compass-ai',
  );
  const [pendingSystemId, setPendingSystemId] = useState<string | null>(null);
  const [explodePct, setExplodePct] = useState<number>(65);
  const [selectedLayerId, setSelectedLayerId] = useState<ArchitectureLayerId>('client');
  const [hoveredLayerId, setHoveredLayerId] = useState<ArchitectureLayerId | null>(null);
  const [isLayerFocused, setIsLayerFocused] = useState<boolean>(false);
  const [walkthroughActive, setWalkthroughActive] = useState<boolean>(false);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [packetAnim, setPacketAnim] = useState<{
    seq: number;
    fromIdx: number;
    toIdx: number;
  }>({ seq: 0, fromIdx: 0, toIdx: 0 });

  const activeSystem = useMemo(
    () => systems.find((s) => s.id === activeSystemId) ?? systems[0],
    [systems, activeSystemId],
  );

  const targetSwitcherId = pendingSystemId ?? activeSystem.id;
  const inspectedLayerId = walkthroughActive
    ? selectedLayerId
    : hoveredLayerId ?? selectedLayerId;

  const inspectedLayer = useMemo(
    () =>
      activeSystem.layers.find((l) => l.id === inspectedLayerId) ??
      activeSystem.layers[0],
    [activeSystem, inspectedLayerId],
  );

  const activeLayerIndex = Math.max(0, LAYER_ORDER.indexOf(selectedLayerId));

  const handleSelectLayer = useCallback(
    (layerId: ArchitectureLayerId) => {
      setWalkthroughActive(false);
      setAutoCycle(false);
      const prevIdx = Math.max(0, LAYER_ORDER.indexOf(selectedLayerId));
      const nextIdx = Math.max(0, LAYER_ORDER.indexOf(layerId));
      setSelectedLayerId(layerId);
      setIsLayerFocused(true);
      setPacketAnim((prev) => ({
        seq: prev.seq + 1,
        fromIdx: prevIdx,
        toIdx: nextIdx,
      }));
    },
    [selectedLayerId],
  );

  const handleToggleWalkthrough = useCallback(() => {
    onTick(620);
    setAutoCycle(false);
    if (walkthroughActive) {
      setWalkthroughActive(false);
      return;
    }
    setHoveredLayerId(null);
    setExplodePct((prev) => (prev < 55 ? 75 : prev));
    setSelectedLayerId('client');
    setIsLayerFocused(true);
    setWalkthroughActive(true);
    setPacketAnim((prev) => ({
      seq: prev.seq + 1,
      fromIdx: 0,
      toIdx: 0,
    }));
  }, [walkthroughActive, onTick]);

  // Sequential step-by-step walkthrough 01 -> 02 -> 03 -> 04
  useEffect(() => {
    if (!walkthroughActive) return;
    const timer = window.setInterval(() => {
      setSelectedLayerId((prevLayer) => {
        const curIdx = Math.max(0, LAYER_ORDER.indexOf(prevLayer));
        const nextIdx = (curIdx + 1) % LAYER_ORDER.length;
        setPacketAnim((p) => ({
          seq: p.seq + 1,
          fromIdx: curIdx,
          toIdx: nextIdx,
        }));
        return LAYER_ORDER[nextIdx];
      });
    }, 2600);
    return () => window.clearInterval(timer);
  }, [walkthroughActive]);

  const requestSystemSwitch = useCallback(
    (nextId: string, fromUser: boolean) => {
      if (fromUser) {
        setAutoCycle(false);
        setWalkthroughActive(false);
        onTick(580);
      }
      setIsLayerFocused(false);
      if (nextId === activeSystem.id && !pendingSystemId) return;
      if (nextId === pendingSystemId) return;
      setHoveredLayerId(null);
      setPendingSystemId(nextId);
    },
    [activeSystem.id, pendingSystemId, onTick],
  );

  const handleNextSystem = useCallback(
    (fromUser: boolean) => {
      const currentIdx = systems.findIndex((s) => s.id === targetSwitcherId);
      const nextIdx = (currentIdx + 1) % systems.length;
      const nextSys = systems[nextIdx];
      if (nextSys) {
        requestSystemSwitch(nextSys.id, fromUser);
      }
    },
    [systems, targetSwitcherId, requestSystemSwitch],
  );

  useEffect(() => {
    if (!autoCycle || systems.length < 2) return;
    const timer = window.setInterval(() => {
      if (pendingSystemId) return;
      const currentIdx = systems.findIndex((s) => s.id === activeSystem.id);
      const nextSys = systems[(currentIdx + 1) % systems.length];
      if (nextSys) {
        setHoveredLayerId(null);
        setPendingSystemId(nextSys.id);
      }
    }, 7500);
    return () => window.clearInterval(timer);
  }, [autoCycle, systems, activeSystem.id, pendingSystemId]);

  const handleFlipMidpoint = useCallback(() => {
    if (!pendingSystemId) return;
    setActiveSystemId(pendingSystemId);
  }, [pendingSystemId]);

  const handleTransitionComplete = useCallback(() => {
    setPendingSystemId(null);
  }, []);

  const handleUserOrbit = useCallback(() => {
    setAutoCycle(false);
    setWalkthroughActive(false);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <section className="section" id="architectureSec" aria-labelledby="xrayHeading">
        <div className="sec-head xray-sec-head">
          <div>
            <div className="eyebrow">SYSTEM ARCHITECTURE X-RAY</div>
            <h2 className="sec-title" id="xrayHeading">
              Inside the Stack.
            </h2>
            <p className="sec-sub">
              Drag to explode the 3D layers or switch systems to inspect how each AI pipeline is engineered.
            </p>
          </div>

          <div className="xray-controls-bar" role="toolbar" aria-label="AI System Switcher">
            <div className="xray-switcher-pill" role="tablist" aria-label="Select AI system">
              {systems.map((sys) => {
                const isActive = targetSwitcherId === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`xray-switch-btn${isActive ? ' active' : ''}`}
                    onClick={() => requestSystemSwitch(sys.id, true)}
                  >
                    <span className="xray-switch-num">{sys.indexLabel}</span>
                    <span>{sys.shortName}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="xray-next-btn"
              onClick={() => handleNextSystem(true)}
            >
              <span>Next System &rarr;</span>
            </button>

            <button
              type="button"
              className={`xray-cycle-btn${autoCycle ? ' active' : ''}`}
              aria-pressed={autoCycle}
              onClick={() => {
                onTick(520);
                setWalkthroughActive(false);
                setAutoCycle((v) => !v);
              }}
              title="Auto-cycle between systems (pauses on interaction)"
            >
              <span className="xray-cycle-dot" aria-hidden="true" />
              <span>{autoCycle ? 'Cycling' : 'Auto-Cycle'}</span>
            </button>
          </div>
        </div>

        <div className="xray-studio-shell">
          {/* Left 3D Obsidian Viewport + Explode Slider & Play Walkthrough */}
          <div className="xray-viewport-col">
            <div className="xray-hud-top">
              <div className="xray-hud-badge">
                <span className="xray-hud-code">SYS {activeSystem.indexLabel}</span>
                <span className="xray-hud-sep">/</span>
                <span>{activeSystem.name}</span>
              </div>

              <div className="xray-hud-right">
                {(isLayerFocused || walkthroughActive) && (
                  <button
                    type="button"
                    className="xray-reset-btn"
                    onClick={() => {
                      onTick(520);
                      setWalkthroughActive(false);
                      setIsLayerFocused(false);
                    }}
                  >
                    Overview
                  </button>
                )}
                <div className="xray-hud-status">
                  {pendingSystemId
                    ? 'Morphing Stack...'
                    : walkthroughActive
                      ? `Walkthrough · Step 0${activeLayerIndex + 1}/04`
                      : isLayerFocused
                        ? `Focused · Layer 0${activeLayerIndex + 1}`
                        : 'Drag to Orbit · Click Slab'}
                </div>
              </div>
            </div>

            <ArchitectureXRay3D
              system={activeSystem}
              pendingSystemId={pendingSystemId}
              explodePct={explodePct}
              selectedLayerId={selectedLayerId}
              hoveredLayerId={hoveredLayerId}
              isLayerFocused={isLayerFocused}
              walkthroughActive={walkthroughActive}
              packetSeq={packetAnim.seq}
              packetFromIdx={packetAnim.fromIdx}
              packetToIdx={packetAnim.toIdx}
              onSelectLayer={handleSelectLayer}
              onHoverLayer={(layerId) => setHoveredLayerId(layerId)}
              onFlipMidpoint={handleFlipMidpoint}
              onTransitionComplete={handleTransitionComplete}
              onUserOrbit={handleUserOrbit}
              onTick={onTick}
            />

            <div className="xray-explode-dock">
              <div className="xray-explode-meta">
                <span className="xray-explode-label">Explode Stack</span>
                <span className="xray-explode-val">{explodePct}%</span>
              </div>

              <div className="xray-dock-controls">
                <div className="xray-slider-row">
                  <button
                    type="button"
                    className={`xray-snap-btn${explodePct === 0 ? ' active' : ''}`}
                    onClick={() => {
                      setAutoCycle(false);
                      onTick(500);
                      setExplodePct(0);
                    }}
                  >
                    0%
                  </button>
                  <input
                    type="range"
                    className="xray-range-input"
                    min={0}
                    max={100}
                    value={explodePct}
                    aria-label="Explode 3D architecture layers"
                    onChange={(e) => {
                      setAutoCycle(false);
                      setExplodePct(Number(e.target.value));
                    }}
                  />
                  <button
                    type="button"
                    className={`xray-snap-btn${explodePct === 100 ? ' active' : ''}`}
                    onClick={() => {
                      setAutoCycle(false);
                      onTick(560);
                      setExplodePct(100);
                    }}
                  >
                    100%
                  </button>
                </div>

                <button
                  type="button"
                  className={`xray-walkthrough-btn${walkthroughActive ? ' active' : ''}`}
                  aria-pressed={walkthroughActive}
                  onClick={handleToggleWalkthrough}
                >
                  <span aria-hidden="true">{walkthroughActive ? '❚❚' : '▶'}</span>
                  <span>{walkthroughActive ? 'Pause' : 'Play Walkthrough'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Click-to-Inspect Layer Dossier Panel */}
          <aside className="xray-dossier-panel" aria-label="Layer inspection dossier">
            <div className="xray-dossier-sys-head">
              <div className="xray-dossier-sys-top">
                <span className="xray-sys-eyebrow">
                  SYSTEM {activeSystem.indexLabel} · {activeSystem.status}
                </span>
              </div>
              <h3 className="xray-sys-title">{activeSystem.name}</h3>
              <p className="xray-sys-summary">{activeSystem.summary}</p>
            </div>

            <div className="xray-layer-tabs" role="tablist" aria-label="Architecture layers">
              {activeSystem.layers.map((layer) => {
                const isSelected = layer.id === selectedLayerId;
                const isHovered = layer.id === hoveredLayerId;
                return (
                  <button
                    key={layer.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`xray-layer-tab${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}`}
                    onMouseEnter={() => {
                      if (!walkthroughActive) setHoveredLayerId(layer.id);
                    }}
                    onMouseLeave={() => setHoveredLayerId(null)}
                    onClick={() => {
                      onTick(580);
                      handleSelectLayer(layer.id);
                    }}
                  >
                    <span className="xray-layer-tab-num">{layer.layerNumber}</span>
                    <span className="xray-layer-tab-name">{layer.shortLabel}</span>
                    <span className="xray-layer-tab-tech">{layer.slabLabel}</span>
                  </button>
                );
              })}
            </div>

            <motion.div
              key={`${activeSystem.id}-${inspectedLayer.id}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="xray-dossier-card"
            >
              <div className="xray-dossier-card-top">
                <span className="xray-dossier-layer-kicker">
                  LAYER {inspectedLayer.layerNumber} · {inspectedLayer.role}
                </span>
                <span className="xray-dossier-telemetry">
                  {inspectedLayer.telemetryBadge}
                </span>
              </div>

              <div className="xray-dossier-tech">{inspectedLayer.techStack}</div>

              <DossierLayerPreview
                systemId={activeSystem.id}
                layerId={inspectedLayer.id}
              />

              <div className="xray-dossier-tags">
                {inspectedLayer.stackTags.map((tag) => (
                  <span key={tag} className="xray-dossier-tag">
                    {tag}
                  </span>
                ))}
              </div>

              <p className="xray-dossier-detail">{inspectedLayer.engineeringDetail}</p>
            </motion.div>

            <div className="xray-dossier-foot">
              <button
                type="button"
                className="xray-case-link"
                onClick={() => {
                  setAutoCycle(false);
                  setWalkthroughActive(false);
                  onNavigate(
                    activeSystem.caseStudyTarget.view,
                    activeSystem.caseStudyTarget.slug,
                  );
                }}
              >
                <span>{activeSystem.caseStudyTarget.label} &rarr;</span>
              </button>
            </div>
          </aside>
        </div>
      </section>
    </MotionConfig>
  );
}
