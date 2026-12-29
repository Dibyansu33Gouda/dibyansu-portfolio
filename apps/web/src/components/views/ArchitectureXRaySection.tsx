'use client';

import dynamic from 'next/dynamic';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildArchitectureSystems,
  type ArchitectureLayerId,
} from '@/data/architecture-xray';
import type { ProjectItem, ViewId } from '@/types/portfolio';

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
  const [selectedLayerId, setSelectedLayerId] = useState<ArchitectureLayerId>('inference');
  const [hoveredLayerId, setHoveredLayerId] = useState<ArchitectureLayerId | null>(null);
  const [autoCycle, setAutoCycle] = useState<boolean>(false);

  const activeSystem = useMemo(
    () => systems.find((s) => s.id === activeSystemId) ?? systems[0],
    [systems, activeSystemId],
  );

  const targetSwitcherId = pendingSystemId ?? activeSystem.id;
  const inspectedLayerId = hoveredLayerId ?? selectedLayerId;
  const inspectedLayer = useMemo(
    () =>
      activeSystem.layers.find((l) => l.id === inspectedLayerId) ??
      activeSystem.layers[0],
    [activeSystem, inspectedLayerId],
  );

  const requestSystemSwitch = useCallback(
    (nextId: string, fromUser: boolean) => {
      if (fromUser) {
        setAutoCycle(false);
        onTick(580);
      }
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

  const pauseAutoCycle = useCallback(() => {
    setAutoCycle(false);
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
          {/* Left 3D Obsidian Viewport + Explode Slider */}
          <div className="xray-viewport-col">
            <div className="xray-hud-top">
              <div className="xray-hud-badge">
                <span className="xray-hud-code">SYS {activeSystem.indexLabel}</span>
                <span className="xray-hud-sep">/</span>
                <span>{activeSystem.name}</span>
              </div>
              <div className="xray-hud-status">
                {pendingSystemId ? 'Morphing Stack...' : 'Drag to Orbit · Click Slab'}
              </div>
            </div>

            <ArchitectureXRay3D
              system={activeSystem}
              pendingSystemId={pendingSystemId}
              explodePct={explodePct}
              selectedLayerId={selectedLayerId}
              hoveredLayerId={hoveredLayerId}
              onSelectLayer={(layerId) => setSelectedLayerId(layerId)}
              onHoverLayer={(layerId) => setHoveredLayerId(layerId)}
              onFlipMidpoint={handleFlipMidpoint}
              onTransitionComplete={handleTransitionComplete}
              onUserInteraction={pauseAutoCycle}
              onTick={onTick}
            />

            <div className="xray-explode-dock">
              <div className="xray-explode-meta">
                <span className="xray-explode-label">Explode Stack</span>
                <span className="xray-explode-val">{explodePct}%</span>
              </div>

              <div className="xray-slider-row">
                <button
                  type="button"
                  className={`xray-snap-btn${explodePct === 0 ? ' active' : ''}`}
                  onClick={() => {
                    pauseAutoCycle();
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
                    pauseAutoCycle();
                    setExplodePct(Number(e.target.value));
                  }}
                />
                <button
                  type="button"
                  className={`xray-snap-btn${explodePct === 100 ? ' active' : ''}`}
                  onClick={() => {
                    pauseAutoCycle();
                    onTick(560);
                    setExplodePct(100);
                  }}
                >
                  100%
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
                    onMouseEnter={() => setHoveredLayerId(layer.id)}
                    onMouseLeave={() => setHoveredLayerId(null)}
                    onClick={() => {
                      pauseAutoCycle();
                      onTick(580);
                      setSelectedLayerId(layer.id);
                    }}
                  >
                    <span className="xray-layer-tab-num">{layer.layerNumber}</span>
                    <span className="xray-layer-tab-name">{layer.shortLabel}</span>
                    <span className="xray-layer-tab-tech">{layer.slabLabel}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSystem.id}-${inspectedLayer.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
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

                <div className="xray-dossier-tags">
                  {inspectedLayer.stackTags.map((tag) => (
                    <span key={tag} className="xray-dossier-tag">
                      {tag}
                    </span>
                  ))}
                </div>

                <p className="xray-dossier-detail">{inspectedLayer.engineeringDetail}</p>
              </motion.div>
            </AnimatePresence>

            <div className="xray-dossier-foot">
              <button
                type="button"
                className="xray-case-link"
                onClick={() => {
                  pauseAutoCycle();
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
