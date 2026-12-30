/* eslint-disable @next/next/no-img-element */
'use client';

import Image from 'next/image';
import {
  MotionConfig,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getProjectArtifact } from '@/data/project-artifacts';
import {
  buildWalkthroughSystems,
  type WalkthroughStepId,
} from '@/data/system-walkthrough';
import type { ProjectItem, ViewId } from '@/types/portfolio';

const STEP_ORDER: readonly WalkthroughStepId[] = [
  'client',
  'api',
  'inference',
  'data',
];

interface LiveSystemWalkthroughSectionProps {
  projects: ProjectItem[];
  onNavigate: (view: ViewId, caseSlug?: string) => void;
  onOpenAi: (preset?: string) => void;
  onTick: (freq?: number) => void;
}

function CircuitConnector({
  active,
  pulsing,
  pulseKey,
  delaySec,
  accentColor,
}: {
  active: boolean;
  pulsing: boolean;
  pulseKey: string;
  delaySec: number;
  accentColor: string;
}) {
  return (
    <div className={`lsw-connector${active ? ' active' : ''}`} aria-hidden="true">
      <svg
        className="lsw-connector-svg desktop-line"
        viewBox="0 0 64 20"
        fill="none"
        preserveAspectRatio="none"
      >
        <circle cx="4" cy="10" r="2.2" fill="rgba(148, 163, 184, 0.45)" />
        <circle cx="60" cy="10" r="2.2" fill="rgba(148, 163, 184, 0.45)" />
        <line
          x1="4"
          y1="10"
          x2="60"
          y2="10"
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />

        {active && (
          <motion.line
            x1="4"
            y1="10"
            x2="60"
            y2="10"
            stroke={accentColor}
            strokeWidth="2"
            strokeOpacity="0.65"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.42, delay: delaySec * 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        )}

        {pulsing && (
          <>
            <motion.line
              key={`beam-${pulseKey}`}
              x1="4"
              y1="10"
              x2="60"
              y2="10"
              stroke={accentColor}
              strokeWidth="2.8"
              strokeLinecap="round"
              initial={{ pathLength: 0.24, pathOffset: 0, opacity: 0.95 }}
              animate={{ pathLength: 0.24, pathOffset: 0.76, opacity: [0.4, 1, 0.25] }}
              transition={{ duration: 0.52, delay: delaySec, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.circle
              key={`dot-${pulseKey}`}
              cy="10"
              r="3.4"
              fill="#ffffff"
              stroke={accentColor}
              strokeWidth="1.6"
              initial={{ cx: 4, opacity: 0, scale: 0.7 }}
              animate={{ cx: 60, opacity: [0, 1, 1, 0], scale: [0.8, 1.15, 0.85] }}
              transition={{
                cx: { type: 'spring', stiffness: 170, damping: 20, delay: delaySec },
                opacity: { duration: 0.54, delay: delaySec },
                scale: { duration: 0.54, delay: delaySec },
              }}
            />
          </>
        )}
      </svg>

      <svg
        className="lsw-connector-svg mobile-line"
        viewBox="0 0 20 26"
        fill="none"
        preserveAspectRatio="none"
      >
        <line
          x1="10"
          y1="2"
          x2="10"
          y2="24"
          stroke={active ? accentColor : 'rgba(148, 163, 184, 0.28)'}
          strokeWidth="1.8"
          strokeDasharray={active ? undefined : '3 3'}
        />
        {pulsing && (
          <motion.circle
            key={`mdot-${pulseKey}`}
            cx="10"
            r="3"
            fill="#ffffff"
            stroke={accentColor}
            strokeWidth="1.5"
            initial={{ cy: 2, opacity: 0 }}
            animate={{ cy: 24, opacity: [0, 1, 0] }}
            transition={{ duration: 0.45, delay: delaySec, ease: [0.22, 1, 0.36, 1] }}
          />
        )}
      </svg>
    </div>
  );
}

export function LiveSystemWalkthroughSection({
  projects,
  onNavigate,
  onOpenAi,
  onTick,
}: LiveSystemWalkthroughSectionProps) {
  const systems = useMemo(() => buildWalkthroughSystems(projects), [projects]);

  const [activeSystemId, setActiveSystemId] = useState<string>(
    systems[0]?.id ?? 'career-compass-ai',
  );
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [tracePlaying, setTracePlaying] = useState<boolean>(false);
  const [autoCycleSystems, setAutoCycleSystems] = useState<boolean>(true);
  const [hasEnteredView, setHasEnteredView] = useState<boolean>(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const firstAutoSwitchDoneRef = useRef<boolean>(false);
  const [pulseSeq, setPulseSeq] = useState<{
    seq: number;
    targetIdx: number;
    staggered: boolean;
  }>({ seq: 0, targetIdx: 0, staggered: false });
  const [missingImages, setMissingImages] = useState<Record<string, boolean>>({});

  const frameRef = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [4.5, -4.5]), {
    stiffness: 220,
    damping: 26,
  });
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-5.5, 5.5]), {
    stiffness: 220,
    damping: 26,
  });

  const activeSystem = useMemo(
    () => systems.find((s) => s.id === activeSystemId) ?? systems[0],
    [systems, activeSystemId],
  );

  const activeStep = activeSystem.steps[activeStepIdx] ?? activeSystem.steps[0];
  const imageMissing = Boolean(missingImages[activeSystem.previewImage]);

  const handleFramePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mx.set(px - 0.5);
    my.set(py - 0.5);
    el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  };

  const handleFramePointerLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const handleSelectSystem = useCallback(
    (sysId: string) => {
      onTick(580);
      setAutoCycleSystems(false);
      setTracePlaying(false);
      setActiveSystemId(sysId);
      setActiveStepIdx(0);
      setPulseSeq((prev) => ({
        seq: prev.seq + 1,
        targetIdx: 0,
        staggered: false,
      }));
    },
    [onTick],
  );

  const handleClickNode = useCallback(
    (idx: number) => {
      onTick(600);
      setAutoCycleSystems(false);
      setTracePlaying(false);
      setActiveStepIdx(idx);
      setPulseSeq((prev) => ({
        seq: prev.seq + 1,
        targetIdx: idx,
        staggered: true,
      }));
    },
    [onTick],
  );

  const handleToggleTrace = useCallback(() => {
    onTick(620);
    setAutoCycleSystems(false);
    if (tracePlaying) {
      setTracePlaying(false);
      return;
    }
    setActiveStepIdx(0);
    setTracePlaying(true);
    setPulseSeq((prev) => ({
      seq: prev.seq + 1,
      targetIdx: 0,
      staggered: false,
    }));
  }, [tracePlaying, onTick]);

  // Observe when the walkthrough scrolls into view before starting system auto-cycle
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      const id = window.setTimeout(() => setHasEnteredView(true), 0);
      return () => window.clearTimeout(id);
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEnteredView(true);
          obs.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Automatically scroll/cycle between projects (CareerCompass AI <-> Authentix -> RAG)
  useEffect(() => {
    if (!autoCycleSystems || tracePlaying || !hasEnteredView || systems.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const delayMs = firstAutoSwitchDoneRef.current ? 5600 : 2800;
    const timer = window.setTimeout(() => {
      firstAutoSwitchDoneRef.current = true;
      const curIdx = systems.findIndex((s) => s.id === activeSystem.id);
      const nextSys = systems[(curIdx + 1) % systems.length];
      if (!nextSys) return;
      setActiveSystemId(nextSys.id);
      setActiveStepIdx(0);
      setPulseSeq((prev) => ({
        seq: prev.seq + 1,
        targetIdx: 0,
        staggered: false,
      }));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [autoCycleSystems, tracePlaying, hasEnteredView, systems, activeSystem.id]);

  // Sequential request trace playback across Steps 01 -> 02 -> 03 -> 04
  useEffect(() => {
    if (!tracePlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => {
        const next = (prev + 1) % STEP_ORDER.length;
        setPulseSeq((p) => ({
          seq: p.seq + 1,
          targetIdx: next,
          staggered: false,
        }));
        return next;
      });
    }, 1850);
    return () => window.clearInterval(timer);
  }, [tracePlaying]);

  const activeArtifact = getProjectArtifact(activeSystem.id);

  return (
    <MotionConfig reducedMotion="user">
      <section ref={sectionRef} className="section reveal-section" id="walkthroughSec" aria-labelledby="walkthroughHeading">
        <div className="sec-head lsw-sec-head">
          <div>
            <div className="eyebrow">LIVE SYSTEM WALKTHROUGH</div>
            <h2 className="sec-title" id="walkthroughHeading">
              Inside the Request Lifecycle.
            </h2>
            <p className="sec-sub">
              Inspect deployed interfaces and trace each request step-by-step from browser UI to AI inference and storage.
            </p>
          </div>

          <div className="lsw-topbar" role="toolbar" aria-label="Live System Switcher">
            <div className="lsw-switcher-pill" role="tablist" aria-label="Select AI system">
              {systems.map((sys) => {
                const isSelected = activeSystem.id === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`lsw-switch-btn${isSelected ? ' active' : ''}`}
                    onClick={() => handleSelectSystem(sys.id)}
                  >
                    <span className="lsw-switch-num">{sys.indexLabel}</span>
                    <span>{sys.shortName}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={`lsw-trace-btn${autoCycleSystems ? ' active' : ''}`}
              aria-pressed={autoCycleSystems}
              onClick={() => {
                onTick(540);
                setTracePlaying(false);
                setAutoCycleSystems((v) => !v);
              }}
              title="Automatically cycle between projects"
            >
              <span aria-hidden="true">{autoCycleSystems ? '●' : '○'}</span>
              <span>{autoCycleSystems ? 'Auto-Scroll' : 'Paused'}</span>
            </button>

            <button
              type="button"
              className={`lsw-trace-btn${tracePlaying ? ' active' : ''}`}
              aria-pressed={tracePlaying}
              onClick={handleToggleTrace}
            >
              <span aria-hidden="true">{tracePlaying ? '❚❚' : '▶'}</span>
              <span>{tracePlaying ? 'Pause Trace' : 'Play Request Trace'}</span>
            </button>
          </div>
        </div>

        {/* Main Stage: Dark Browser Window Mockup with Real App Screenshot */}
        <motion.div
          ref={frameRef}
          className="lsw-browser-shell"
          style={{
            rotateX,
            rotateY,
            transformPerspective: 1200,
          }}
          onPointerMove={handleFramePointerMove}
          onPointerLeave={handleFramePointerLeave}
        >
          <span className="lsw-browser-sheen" aria-hidden="true" />

          <div className="lsw-browser-chrome">
            <div className="lsw-traffic-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>

            <div className="lsw-url-pill">
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                aria-hidden="true"
              >
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span>{activeSystem.urlDisplay}</span>
              <span className="lsw-status-tag">{activeSystem.status}</span>
            </div>

            {activeArtifact?.apkUrl ? (
              <a
                href={activeArtifact.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lsw-inspect-live-btn"
                onClick={() => setAutoCycleSystems(false)}
              >
                <span>{activeArtifact.apkLabel ?? 'Download APK'} &#8599;</span>
              </a>
            ) : activeSystem.liveUrl ? (
              <a
                href={activeSystem.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lsw-inspect-live-btn"
                onClick={() => setAutoCycleSystems(false)}
              >
                <span>Inspect Live App &#8599;</span>
              </a>
            ) : (
              <button
                type="button"
                className="lsw-inspect-live-btn"
                onClick={() => {
                  setAutoCycleSystems(false);
                  onOpenAi('Walk me through the Portfolio Hybrid RAG architecture');
                }}
              >
                <span>Inspect Live App &#8599;</span>
              </button>
            )}
          </div>

          <div className="lsw-browser-viewport">
            {!imageMissing ? (
              <motion.div
                key={activeSystem.previewImage}
                className="lsw-screenshot-frame"
                initial={{ opacity: 0.2, scale: 1.01 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <Image
                  src={activeSystem.previewImage}
                  alt={activeSystem.previewAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 1024px"
                  loading="lazy"
                  className="lsw-screenshot-img"
                  onLoad={() =>
                    setMissingImages((prev) =>
                      prev[activeSystem.previewImage]
                        ? { ...prev, [activeSystem.previewImage]: false }
                        : prev,
                    )
                  }
                  onError={() =>
                    setMissingImages((prev) => ({
                      ...prev,
                      [activeSystem.previewImage]: true,
                    }))
                  }
                />
              </motion.div>
            ) : (
              <div className="lsw-screenshot-placeholder" role="status">
                <div className="lsw-placeholder-kicker">
                  SYSTEM {activeSystem.indexLabel} · REAL SCREENSHOT SLOT
                </div>
                <strong>{activeSystem.name} Live UI Preview</strong>
                <p>
                  No screenshot found at{' '}
                  <code>{activeSystem.placeholderPath}</code>. Drop a PNG
                  capture there to display the live interface in this frame.
                </p>
                {activeSystem.liveUrl ? (
                  <a
                    href={activeSystem.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="lsw-placeholder-cta"
                  >
                    Open Deployed App &#8599;
                  </a>
                ) : (
                  <button
                    type="button"
                    className="lsw-placeholder-cta"
                    onClick={() =>
                      onOpenAi('Walk me through the Portfolio Hybrid RAG architecture')
                    }
                  >
                    Launch Live AI Copilot &rarr;
                  </button>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Horizontal 4-Step Animated Architecture Pipeline */}
        <div className="lsw-pipeline-wrap" role="tablist" aria-label="Request pipeline stages">
          {activeSystem.steps.map((step, idx) => {
            const isActive = activeStepIdx === idx;
            const isReached = idx <= activeStepIdx;
            const isLast = idx === activeSystem.steps.length - 1;
            const connectorActive = idx < activeStepIdx;
            const connectorPulsing =
              pulseSeq.seq > 0 &&
              (pulseSeq.staggered
                ? idx < pulseSeq.targetIdx
                : idx === pulseSeq.targetIdx - 1);

            const nextStep = !isLast ? activeSystem.steps[idx + 1] : null;

            return (
              <div
                key={`${activeSystem.id}-${step.id}`}
                role="presentation"
                className="lsw-pipeline-slot"
              >
                <motion.button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`lsw-node${isActive ? ' active' : ''}${isReached ? ' reached' : ''}`}
                  style={
                    {
                      '--node-glow': step.brandColor,
                    } as React.CSSProperties
                  }
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  onClick={() => handleClickNode(idx)}
                >
                  <div className="lsw-node-top">
                    <span className="lsw-node-num">STEP {step.stepNumber}</span>
                    <span className="lsw-node-latency">{step.latency}</span>
                  </div>

                  <div className="lsw-node-icons">
                    {step.icons.map((icon) => (
                      <span
                        key={icon.name}
                        className={`lsw-icon-badge${icon.lightSurface ? ' light-surface' : ''}`}
                        title={icon.name}
                      >
                        <img
                          src={icon.src}
                          alt={icon.name}
                          width={20}
                          height={20}
                          loading="lazy"
                        />
                      </span>
                    ))}
                  </div>

                  <div className="lsw-node-copy">
                    <strong>{step.title}</strong>
                    <span>{step.subtitle}</span>
                  </div>
                </motion.button>

                {!isLast && nextStep && (
                  <CircuitConnector
                    active={connectorActive}
                    pulsing={connectorPulsing}
                    pulseKey={`${activeSystem.id}-${pulseSeq.seq}-${idx}`}
                    delaySec={pulseSeq.staggered ? idx * 0.14 : 0}
                    accentColor={nextStep.brandColor}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Active Stage Inspector Bar */}
        <motion.div
          key={`${activeSystem.id}-${activeStep.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="lsw-inspector-bar"
          style={
            {
              '--inspector-accent': activeStep.brandColor,
            } as React.CSSProperties
          }
        >
          <div className="lsw-inspector-main">
            <div className="lsw-inspector-badges">
              <span className="lsw-inspector-step">
                STEP {activeStep.stepNumber} · {activeStep.title}
              </span>
              <code className="lsw-inspector-endpoint">{activeStep.endpoint}</code>
              <span className="lsw-inspector-latency">{activeStep.latency}</span>
            </div>
            <p className="lsw-inspector-detail">{activeStep.detail}</p>
          </div>

          <div className="lsw-inspector-actions">
            {activeArtifact?.apkUrl && (
              <a
                href={activeArtifact.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lsw-apk-btn"
                onClick={() => {
                  setAutoCycleSystems(false);
                  setTracePlaying(false);
                }}
              >
                <span>{activeArtifact.apkLabel ?? 'Download APK'} &#8599;</span>
              </a>
            )}
            <button
              type="button"
              className="lsw-case-btn"
              onClick={() => {
                setAutoCycleSystems(false);
                setTracePlaying(false);
                onNavigate(
                  activeSystem.caseStudyTarget.view,
                  activeSystem.caseStudyTarget.slug,
                );
              }}
            >
              <span>{activeSystem.caseStudyTarget.label} &rarr;</span>
            </button>
          </div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
