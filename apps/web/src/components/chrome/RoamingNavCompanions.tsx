'use client';

import { Environment, Lightformer } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { motion } from 'framer-motion';
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  CatCharacter3D,
  MouseCharacter3D,
  type CompanionReaction,
} from '@/components/canvas/StudioCompanions3D';
import type { ViewId } from '@/types/portfolio';

interface RoamingNavCompanionsProps {
  activeView: ViewId;
  enabled: boolean;
  suppressed: boolean;
}

interface CompanionPose {
  x: number;
  y: number;
  facingYaw: number;
  catReaction: CompanionReaction;
  mouseReaction: CompanionReaction;
  showCheese: boolean;
  spotLabel: string;
}

class CompanionErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    useCallback(
      (onStoreChange) => {
        if (typeof window === 'undefined') return () => {};
        const mq = window.matchMedia(query);
        mq.addEventListener('change', onStoreChange);
        return () => mq.removeEventListener('change', onStoreChange);
      },
      [query],
    ),
    () => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false),
    () => false,
  );
}

const POD_WIDTH = 176;
const POD_HEIGHT = 122;

function measureWaypoint(spotIndex: number, prevX: number): CompanionPose {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isCompact = vw < 981;

  if (isCompact) {
    const mobileSpots: Array<{ x: number; y: number; label: string }> = [
      { x: Math.max(12, vw - 166), y: vh - 122, label: 'corner-right' },
      { x: 12, y: vh - 122, label: 'corner-left' },
    ];
    const pick = mobileSpots[spotIndex % mobileSpots.length];
    const movingRight = pick.x >= prevX;
    return {
      x: pick.x,
      y: pick.y,
      facingYaw: movingRight ? 0.35 : -0.35,
      catReaction: 'curious',
      mouseReaction: 'wave',
      showCheese: spotIndex % 2 === 0,
      spotLabel: pick.label,
    };
  }

  const header = document.querySelector<HTMLElement>('.top-chrome');
  const glassBar = document.querySelector<HTMLElement>('.glass-bar');
  const activeTab = document.querySelector<HTMLElement>('#bubbleTabs [aria-selected="true"]');
  const brand = document.querySelector<HTMLElement>('.brand-cluster');
  const actions = document.querySelector<HTMLElement>('.bar-actions');

  const navVisible = header && !header.classList.contains('is-hidden') && glassBar;
  const candidates: Array<Omit<CompanionPose, 'facingYaw'> & { preferYaw?: number }> = [];

  if (navVisible && glassBar) {
    const gRect = glassBar.getBoundingClientRect();
    const ledgeY = Math.max(48, Math.round(gRect.bottom - 14));

    if (activeTab) {
      const tRect = activeTab.getBoundingClientRect();
      candidates.push({
        x: Math.min(vw - POD_WIDTH - 14, Math.max(14, Math.round(tRect.left + tRect.width * 0.5 - POD_WIDTH * 0.5))),
        y: ledgeY,
        catReaction: 'point',
        mouseReaction: 'cheer',
        showCheese: true,
        spotLabel: 'nav-active-tab',
      });
    }

    if (actions) {
      const aRect = actions.getBoundingClientRect();
      candidates.push({
        x: Math.min(vw - POD_WIDTH - 14, Math.max(14, Math.round(aRect.left - POD_WIDTH * 0.55))),
        y: ledgeY,
        catReaction: 'curious',
        mouseReaction: 'point',
        showCheese: false,
        spotLabel: 'nav-actions',
      });
    }

    if (brand) {
      const bRect = brand.getBoundingClientRect();
      candidates.push({
        x: Math.max(14, Math.round(bRect.right - 22)),
        y: ledgeY,
        catReaction: 'wave',
        mouseReaction: 'curious',
        showCheese: true,
        spotLabel: 'nav-brand',
      });
    }
  }

  candidates.push({
    x: Math.max(16, vw - POD_WIDTH - 24),
    y: Math.max(120, vh - POD_HEIGHT - 18),
    catReaction: 'wave',
    mouseReaction: 'cheer',
    showCheese: true,
    spotLabel: 'viewport-bottom-right',
    preferYaw: -0.35,
  });

  candidates.push({
    x: 24,
    y: Math.max(120, vh - POD_HEIGHT - 18),
    catReaction: 'curious',
    mouseReaction: 'wave',
    showCheese: false,
    spotLabel: 'viewport-bottom-left',
    preferYaw: 0.42,
  });

  const chosen = candidates[spotIndex % candidates.length];
  const dx = chosen.x - prevX;
  const facingYaw = chosen.preferYaw ?? (Math.abs(dx) > 12 ? (dx > 0 ? 0.42 : -0.42) : 0.22);

  return {
    ...chosen,
    facingYaw,
  };
}

export function RoamingNavCompanions({
  activeView,
  enabled,
  suppressed,
}: RoamingNavCompanionsProps) {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const spotRef = useRef(0);
  const [isTraveling, setIsTraveling] = useState(false);
  const [pose, setPose] = useState<CompanionPose>({
    x: 320,
    y: 54,
    facingYaw: 0.28,
    catReaction: 'wave',
    mouseReaction: 'cheer',
    showCheese: true,
    spotLabel: 'nav-active-tab',
  });

  useEffect(() => {
    if (!enabled || suppressed || reducedMotion) return;
    let settleTimer: number | null = null;

    const stepTo = (nextIdx: number) => {
      spotRef.current = nextIdx;
      setPose((prev) => measureWaypoint(nextIdx, prev.x));
      setIsTraveling(true);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        setIsTraveling(false);
      }, 980);
    };

    const raf = window.requestAnimationFrame(() => stepTo(0));
    const interval = window.setInterval(() => stepTo(spotRef.current + 1), 5200);
    const onResize = () => {
      setPose((prev) => measureWaypoint(spotRef.current, prev.x));
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(interval);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      window.removeEventListener('resize', onResize);
    };
  }, [activeView, enabled, suppressed, reducedMotion]);

  if (!enabled || suppressed || reducedMotion) return null;

  const activeCatReaction: CompanionReaction = isTraveling ? 'roam' : pose.catReaction;
  const activeMouseReaction: CompanionReaction = isTraveling ? 'roam' : pose.mouseReaction;

  return (
    <motion.div
      className="roaming-companion-stage"
      data-spot={pose.spotLabel}
      initial={{ opacity: 0, x: pose.x, y: pose.y, scale: 0.85 }}
      animate={{ opacity: 1, x: pose.x, y: pose.y, scale: 1 }}
      transition={{
        x: { type: 'spring', stiffness: 76, damping: 16 },
        y: { type: 'spring', stiffness: 72, damping: 16 },
        opacity: { duration: 0.35 },
        scale: { duration: 0.35 },
      }}
      aria-hidden="true"
    >
      <CompanionErrorBoundary>
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.72, 2.45], fov: 36, near: 0.1, far: 20 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <Environment resolution={128} frames={1} environmentIntensity={1.1}>
            <Lightformer
              form="rect"
              intensity={2.6}
              color="#ffffff"
              position={[0, 4, 3]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[6, 3, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#dbeafe"
              position={[-4, 1.5, 2]}
              rotation={[0, Math.PI / 2, 0]}
              scale={[3, 4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color="#fef3c7"
              position={[4, 1.2, 2]}
              rotation={[0, -Math.PI / 2, 0]}
              scale={[3, 4, 1]}
            />
          </Environment>

          <ambientLight intensity={0.45} />
          <hemisphereLight args={['#f8fafc', '#334155', 0.65]} />
          <directionalLight position={[2.5, 3.5, 3.5]} intensity={1.1} color="#ffffff" />
          <directionalLight position={[-2.5, 2, -2]} intensity={0.75} color="#cbd5e1" />

          <group position={[0, -0.5, 0]}>
            <CatCharacter3D
              position={[-0.28, 0, 0]}
              scale={0.86}
              facingYaw={pose.facingYaw}
              reaction={activeCatReaction}
              pointVector={pose.spotLabel.startsWith('nav') ? [0.2, 1.2, 0.4] : null}
              reducedMotion={reducedMotion}
            />
            <MouseCharacter3D
              position={[0.34, 0, 0.14]}
              scale={0.86}
              facingYaw={pose.facingYaw - 0.14}
              reaction={activeMouseReaction}
              pointVector={pose.spotLabel.startsWith('nav') ? [-0.15, 1.2, 0.35] : null}
              showCheese={pose.showCheese}
              reducedMotion={reducedMotion}
            />
          </group>
        </Canvas>
      </CompanionErrorBoundary>
    </motion.div>
  );
}