'use client';

import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import * as THREE from 'three';
import type {
  ArchitectureLayerId,
  ArchitectureLayerSpec,
  ArchitectureSystemSpec,
} from '@/data/architecture-xray';
import { createSlabSurfaceTexture } from '@/components/canvas/xray-slab-textures';

const FLOOR_Y = -2.42;
const COLLAPSED_STEP = 0.175;
const EXPLODED_STEP = 0.94;
const CONDUIT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-0.96, -0.54],
  [0.96, -0.54],
  [-0.96, 0.54],
  [0.96, 0.54],
];
const AMBIENT_TRAIL_STEPS = 3;
const PACKET_TRAIL_STEPS = 5;
const TOKEN_BAR_COUNT = 6;

const COLLAPSE_SEC = 0.26;
const FLIP_SEC = 0.44;
const EXPAND_SEC = 0.36;
const PACKET_TRAVEL_SEC = 0.68;

const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

export interface ArchitectureXRay3DProps {
  system: ArchitectureSystemSpec;
  pendingSystemId: string | null;
  explodePct: number;
  selectedLayerId: ArchitectureLayerId;
  hoveredLayerId: ArchitectureLayerId | null;
  isLayerFocused: boolean;
  walkthroughActive: boolean;
  packetSeq: number;
  packetFromIdx: number;
  packetToIdx: number;
  onSelectLayer: (layerId: ArchitectureLayerId) => void;
  onHoverLayer: (layerId: ArchitectureLayerId | null) => void;
  onFlipMidpoint: () => void;
  onTransitionComplete: () => void;
  onUserOrbit: () => void;
  onTick: (freq?: number) => void;
}

interface WebGLErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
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

function easeInOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - u, 3);
}

function createRoundedSlabShape(width: number, depth: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function createBeveledSlabGeometry(
  width: number,
  depth: number,
  coreThickness: number,
  radius: number,
  bevel: number,
): THREE.BufferGeometry {
  const shape = createRoundedSlabShape(width, depth, radius);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: coreThickness,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 8,
  });
  geom.rotateX(Math.PI / 2);
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

function createAmbientShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(2, 4, 9, 0.78)');
  grad.addColorStop(0.5, 'rgba(2, 4, 9, 0.34)');
  grad.addColorStop(1, 'rgba(2, 4, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function StudioEnvironment({
  shadowTexture,
  stackOffsetX,
}: {
  shadowTexture: THREE.CanvasTexture | null;
  stackOffsetX: number;
}) {
  const gridRef = useRef<THREE.GridHelper | null>(null);

  useEffect(() => {
    if (!gridRef.current) return;
    const mats = Array.isArray(gridRef.current.material)
      ? gridRef.current.material
      : [gridRef.current.material];
    for (const m of mats) {
      m.transparent = true;
      m.opacity = 0.085;
      m.depthWrite = false;
    }
  }, []);

  return (
    <>
      <fog attach="fog" args={['#07080c', 13, 28]} />

      <Environment resolution={256} frames={1} environmentIntensity={1.45}>
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#ffffff"
          position={[0, 7.2, 2.2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[11, 3.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#e2e8f0"
          position={[-6.5, 2.6, -1.8]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[2.6, 8.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#dbeafe"
          position={[6.5, 1.8, 3.4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[2.4, 7.0, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#f8fafc"
          position={[0, 2.4, 6.8]}
          rotation={[0, Math.PI, 0]}
          scale={[9, 1.4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.3} />
      <hemisphereLight args={['#cbd5e1', '#0f172a', 0.62]} />
      <spotLight
        position={[stackOffsetX + 0.6, 8.4, 2.8]}
        angle={0.72}
        penumbra={0.92}
        intensity={28}
        distance={24}
        decay={1.6}
        color="#f8fafc"
      />
      <directionalLight position={[4.8, 5.2, 4.8]} intensity={1.15} color="#f8fafc" />
      <directionalLight position={[-5.2, 2.2, 4.6]} intensity={0.82} color="#cbd5e1" />
      <directionalLight position={[0.0, 1.8, -5.6]} intensity={0.92} color="#e2e8f0" />

      <mesh position={[0, FLOOR_Y - 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[18, 64]} />
        <meshStandardMaterial
          color="#070910"
          roughness={0.24}
          metalness={0.82}
          envMapIntensity={0.75}
          transparent
          opacity={0.78}
        />
      </mesh>
      <gridHelper
        ref={gridRef}
        args={[26, 28, '#94a3b8', '#475569']}
        position={[0, FLOOR_Y, 0]}
      />

      {shadowTexture && (
        <mesh position={[stackOffsetX, FLOOR_Y + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 4.2]} />
          <meshBasicMaterial
            map={shadowTexture}
            transparent
            opacity={0.58}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
}

interface ProjectedTagSlot {
  x: number;
  y: number;
  visible: boolean;
  tagWidth: number;
}

interface XRaySceneContentProps {
  system: ArchitectureSystemSpec;
  pendingSystemId: string | null;
  explodePct: number;
  selectedLayerId: ArchitectureLayerId;
  hoveredLayerId: ArchitectureLayerId | null;
  isLayerFocused: boolean;
  walkthroughActive: boolean;
  packetSeq: number;
  packetFromIdx: number;
  packetToIdx: number;
  isMobile: boolean;
  reducedMotion: boolean;
  onMeasureTagWidths: () => readonly number[];
  onProjectTags: (slots: readonly ProjectedTagSlot[]) => void;
  onSelectLayer: (layerId: ArchitectureLayerId) => void;
  onHoverLayer: (layerId: ArchitectureLayerId | null) => void;
  onFlipMidpoint: () => void;
  onTransitionComplete: () => void;
  onUserOrbit: () => void;
  onTick: (freq?: number) => void;
}

type FlipStage = 'idle' | 'collapsing' | 'flipping' | 'expanding';

function XRaySceneContent({
  system,
  pendingSystemId,
  explodePct,
  selectedLayerId,
  hoveredLayerId,
  isLayerFocused,
  walkthroughActive,
  packetSeq,
  packetFromIdx,
  packetToIdx,
  isMobile,
  reducedMotion,
  onMeasureTagWidths,
  onProjectTags,
  onSelectLayer,
  onHoverLayer,
  onFlipMidpoint,
  onTransitionComplete,
  onUserOrbit,
  onTick,
}: XRaySceneContentProps) {
  const { camera } = useThree();
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const stackPivotRef = useRef<THREE.Group | null>(null);
  const slabGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const glassMatRefs = useRef<Array<THREE.MeshPhysicalMaterial | null>>([]);
  const surfaceMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const edgeMatRefs = useRef<Array<THREE.LineBasicMaterial | null>>([]);
  const glowEdgeMatRefs = useRef<Array<THREE.LineBasicMaterial | null>>([]);
  const titaniumMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);

  // Animated slab-surface accents
  const liveDotMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const apiBeadRef = useRef<THREE.Mesh | null>(null);
  const tokenBarRefs = useRef<Array<THREE.Mesh | null>>([]);
  const dataBeaconMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  // Fiber-optic conduits + ambient pulses + step-by-step walkthrough packets
  const conduitRefs = useRef<Array<THREE.Mesh | null>>([]);
  const conduitMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ambientPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ambientPulseMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ambientTrailRefs = useRef<Array<Array<THREE.Mesh | null>>>([]);
  const ambientTrailMatRefs = useRef<Array<Array<THREE.MeshBasicMaterial | null>>>([]);

  const stepPacketRefs = useRef<Array<THREE.Mesh | null>>([]);
  const stepPacketMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const stepTrailRefs = useRef<Array<Array<THREE.Mesh | null>>>([]);
  const stepTrailMatRefs = useRef<Array<Array<THREE.MeshBasicMaterial | null>>>([]);

  const explodeAnimatedRef = useRef(explodePct / 100);
  const stageRef = useRef<FlipStage>('idle');
  const stageClockRef = useRef(0);
  const collapseStartExplodeRef = useRef(explodePct / 100);
  const midpointFiredRef = useRef(false);
  const activePendingRef = useRef<string | null>(null);

  const focusLerpActiveRef = useRef(true);
  const userDraggingRef = useRef(false);
  const packetAnimRef = useRef({
    active: false,
    clock: 0,
    fromIdx: 0,
    toIdx: 0,
  });
  const arrivalFlashRef = useRef<{ layerIdx: number; intensity: number }>({
    layerIdx: -1,
    intensity: 0,
  });

  const stackOffsetX = isMobile ? -0.15 : -0.45;
  const disableRaycasting = useCallback(() => null, []);
  const projectedSlotsRef = useRef<ProjectedTagSlot[]>([
    { x: 0, y: 0, visible: false, tagWidth: 120 },
    { x: 0, y: 0, visible: false, tagWidth: 120 },
    { x: 0, y: 0, visible: false, tagWidth: 120 },
    { x: 0, y: 0, visible: false, tagWidth: 120 },
  ]);

  const callbacksRef = useRef({
    onFlipMidpoint,
    onTransitionComplete,
    onMeasureTagWidths,
    onProjectTags,
  });
  useEffect(() => {
    callbacksRef.current = {
      onFlipMidpoint,
      onTransitionComplete,
      onMeasureTagWidths,
      onProjectTags,
    };
  }, [onFlipMidpoint, onTransitionComplete, onMeasureTagWidths, onProjectTags]);

  const {
    outerSlabGeo,
    outerEdgesGeo,
    innerCoreGeo,
    innerEdgesGeo,
    surfacePlaneGeo,
    conduitGeo,
    nodePinGeo,
    shadowTexture,
  } = useMemo(() => {
    const outer = createBeveledSlabGeometry(3.26, 2.08, 0.088, 0.2, 0.026);
    const outerEdges = new THREE.EdgesGeometry(outer, 22);
    const inner = createBeveledSlabGeometry(2.96, 1.82, 0.036, 0.14, 0.012);
    const innerEdges = new THREE.EdgesGeometry(inner, 24);
    const surfacePlane = new THREE.PlaneGeometry(3.0, 1.875);
    const conduit = new THREE.CylinderGeometry(0.0085, 0.0085, 1, 8);
    const pin = new THREE.CylinderGeometry(0.032, 0.032, 0.144, 12);
    return {
      outerSlabGeo: outer,
      outerEdgesGeo: outerEdges,
      innerCoreGeo: inner,
      innerEdgesGeo: innerEdges,
      surfacePlaneGeo: surfacePlane,
      conduitGeo: conduit,
      nodePinGeo: pin,
      shadowTexture: createAmbientShadowTexture(),
    };
  }, []);

  const slabTextures = useMemo(() => {
    return system.layers.map((layer) => createSlabSurfaceTexture(system, layer));
  }, [system]);

  useEffect(() => {
    return () => {
      for (const tex of slabTextures) {
        tex?.dispose();
      }
    };
  }, [slabTextures]);

  useEffect(() => {
    return () => {
      outerSlabGeo.dispose();
      outerEdgesGeo.dispose();
      innerCoreGeo.dispose();
      innerEdgesGeo.dispose();
      surfacePlaneGeo.dispose();
      conduitGeo.dispose();
      nodePinGeo.dispose();
      shadowTexture?.dispose();
    };
  }, [
    outerSlabGeo,
    outerEdgesGeo,
    innerCoreGeo,
    innerEdgesGeo,
    surfacePlaneGeo,
    conduitGeo,
    nodePinGeo,
    shadowTexture,
  ]);

  useLayoutEffect(() => {
    const initStep = THREE.MathUtils.lerp(COLLAPSED_STEP, EXPLODED_STEP, explodePct / 100);
    const offsets = [initStep * 1.5, initStep * 0.5, -initStep * 0.5, -initStep * 1.5];
    for (let i = 0; i < 4; i += 1) {
      const grp = slabGroupRefs.current[i];
      if (grp) grp.position.y = offsets[i];
    }
    // Initial mount placement only; useFrame owns subsequent Y updates
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-enable smooth camera glide when focus state, active layer, walkthrough, or layout changes
  useEffect(() => {
    focusLerpActiveRef.current = true;
  }, [isLayerFocused, walkthroughActive, selectedLayerId, isMobile, system.id]);

  // Launch directional step-by-step data packet when walkthrough advances or user clicks a layer
  useEffect(() => {
    if (packetSeq <= 0 || reducedMotion) return;
    packetAnimRef.current = {
      active: true,
      clock: 0,
      fromIdx: packetFromIdx,
      toIdx: packetToIdx,
    };
  }, [packetSeq, packetFromIdx, packetToIdx, reducedMotion]);

  useEffect(() => {
    if (!pendingSystemId) return;
    if (reducedMotion) {
      callbacksRef.current.onFlipMidpoint();
      callbacksRef.current.onTransitionComplete();
      return;
    }
    if (activePendingRef.current !== pendingSystemId) {
      activePendingRef.current = pendingSystemId;
      midpointFiredRef.current = false;
      stageClockRef.current = 0;
      collapseStartExplodeRef.current = explodeAnimatedRef.current;
      stageRef.current = explodeAnimatedRef.current > 0.03 ? 'collapsing' : 'flipping';
    }
  }, [pendingSystemId, reducedMotion]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const userTargetExplode = Math.max(0, Math.min(1, explodePct / 100));

    let currentExplode = explodeAnimatedRef.current;
    let flipAngleY = 0;
    let flipScale = 1;
    let flipRimBoost = 0;

    if (stageRef.current === 'collapsing') {
      stageClockRef.current += dt;
      const u = Math.min(1, stageClockRef.current / COLLAPSE_SEC);
      currentExplode = THREE.MathUtils.lerp(
        collapseStartExplodeRef.current,
        0,
        easeOutCubic(u),
      );
      if (u >= 1) {
        currentExplode = 0;
        stageRef.current = 'flipping';
        stageClockRef.current = 0;
      }
    } else if (stageRef.current === 'flipping') {
      stageClockRef.current += dt;
      const u = Math.min(1, stageClockRef.current / FLIP_SEC);
      const eased = easeInOutCubic(u);
      flipAngleY = eased * Math.PI;
      flipScale = 1 - 0.065 * Math.sin(u * Math.PI);
      flipRimBoost = Math.sin(u * Math.PI) * 0.42;
      currentExplode = 0;

      if (!midpointFiredRef.current && u >= 0.5) {
        midpointFiredRef.current = true;
        callbacksRef.current.onFlipMidpoint();
      }
      if (u >= 1) {
        flipAngleY = 0;
        flipScale = 1;
        stageRef.current = 'expanding';
        stageClockRef.current = 0;
      }
    } else if (stageRef.current === 'expanding') {
      stageClockRef.current += dt;
      const u = Math.min(1, stageClockRef.current / EXPAND_SEC);
      currentExplode = THREE.MathUtils.lerp(0, userTargetExplode, easeOutCubic(u));
      if (u >= 1) {
        currentExplode = userTargetExplode;
        stageRef.current = 'idle';
        activePendingRef.current = null;
        callbacksRef.current.onTransitionComplete();
      }
    } else {
      const lerpAlpha = reducedMotion ? 1 : 0.16;
      currentExplode = THREE.MathUtils.lerp(currentExplode, userTargetExplode, lerpAlpha);
    }

    explodeAnimatedRef.current = currentExplode;

    const shouldShowLabels =
      currentExplode >= 0.22 &&
      stageRef.current !== 'flipping' &&
      stageRef.current !== 'collapsing';

    if (stackPivotRef.current) {
      const idleFloatY =
        reducedMotion || stageRef.current === 'flipping'
          ? 0
          : Math.sin(state.clock.elapsedTime * 0.9) * 0.022;
      stackPivotRef.current.position.set(stackOffsetX, idleFloatY, 0);
      stackPivotRef.current.rotation.y = flipAngleY;
      stackPivotRef.current.scale.setScalar(flipScale);
    }

    const stepY = THREE.MathUtils.lerp(COLLAPSED_STEP, EXPLODED_STEP, currentExplode);
    const layerOffsets = [stepY * 1.5, stepY * 0.5, -stepY * 0.5, -stepY * 1.5];
    const hasActiveFocus = isLayerFocused || walkthroughActive;
    const focusedIndex = Math.max(
      0,
      system.layers.findIndex((l) => l.id === selectedLayerId),
    );

    if (arrivalFlashRef.current.intensity > 0) {
      arrivalFlashRef.current.intensity = Math.max(
        0,
        arrivalFlashRef.current.intensity - dt * 0.95,
      );
    }

    for (let i = 0; i < 4; i += 1) {
      const layer = system.layers[i];
      const isSelected = layer.id === selectedLayerId;
      const isHovered = layer.id === hoveredLayerId;
      const isHighlighted = (hasActiveFocus && isSelected) || isHovered;
      const isDimmed = hasActiveFocus && !isSelected && !isHovered;
      const arrivalBoost =
        arrivalFlashRef.current.layerIdx === i ? arrivalFlashRef.current.intensity : 0;

      const slabGroup = slabGroupRefs.current[i];
      if (slabGroup) {
        slabGroup.position.y = layerOffsets[i];
        const targetSlabScale =
          stageRef.current === 'idle' && (hasActiveFocus && isSelected)
            ? 1.036
            : stageRef.current === 'idle' && isHovered
              ? 1.018
              : 1;
        const s = THREE.MathUtils.lerp(slabGroup.scale.x, targetSlabScale, 0.16);
        slabGroup.scale.set(s, 1, s);
      }

      const glassMat = glassMatRefs.current[i];
      if (glassMat) {
        const targetGlassOpacity = isDimmed ? 0.35 : isHighlighted ? 0.86 : 0.72;
        glassMat.opacity = THREE.MathUtils.lerp(glassMat.opacity, targetGlassOpacity, 0.15);
      }

      const surfaceMat = surfaceMatRefs.current[i];
      if (surfaceMat) {
        const targetSurfaceOpacity = isDimmed ? 0.35 : 1;
        surfaceMat.opacity = THREE.MathUtils.lerp(surfaceMat.opacity, targetSurfaceOpacity, 0.16);
        const targetEmissive = isDimmed
          ? 0.14
          : isHighlighted
            ? 0.72 + arrivalBoost * 0.35
            : 0.48;
        surfaceMat.emissiveIntensity = THREE.MathUtils.lerp(
          surfaceMat.emissiveIntensity,
          targetEmissive,
          0.16,
        );
      }

      const edgeMat = edgeMatRefs.current[i];
      if (edgeMat) {
        const baseOpacity = isDimmed ? 0.18 : isHighlighted ? 0.96 : 0.42;
        const targetEdgeOpacity = Math.min(1, baseOpacity + flipRimBoost + arrivalBoost * 0.35);
        edgeMat.opacity = THREE.MathUtils.lerp(edgeMat.opacity, targetEdgeOpacity, 0.18);
      }

      const glowEdgeMat = glowEdgeMatRefs.current[i];
      if (glowEdgeMat) {
        const targetGlow = isDimmed
          ? 0
          : isHighlighted
            ? 0.36 + arrivalBoost * 0.3
            : 0;
        glowEdgeMat.opacity = THREE.MathUtils.lerp(glowEdgeMat.opacity, targetGlow, 0.18);
      }

      const tiMat = titaniumMatRefs.current[i];
      if (tiMat) {
        const targetTiOpacity = isDimmed ? 0.35 : 1;
        tiMat.opacity = THREE.MathUtils.lerp(tiMat.opacity, targetTiOpacity, 0.16);
        const targetEmissive = isDimmed ? 0.01 : isHighlighted ? 0.28 : 0.06;
        tiMat.emissiveIntensity = THREE.MathUtils.lerp(
          tiMat.emissiveIntensity,
          targetEmissive + flipRimBoost * 0.4,
          0.16,
        );
      }
    }

    // Live animated surface details across slabs 01-04
    if (liveDotMatRef.current) {
      const pulse = reducedMotion ? 1 : 0.6 + 0.4 * Math.sin(state.clock.elapsedTime * 3.8);
      liveDotMatRef.current.opacity = pulse;
    }
    if (apiBeadRef.current && !reducedMotion) {
      const routeU = (state.clock.elapsedTime * 0.55) % 1;
      apiBeadRef.current.position.x = THREE.MathUtils.lerp(-0.18, 1.14, routeU);
    }
    for (let b = 0; b < TOKEN_BAR_COUNT; b += 1) {
      const bar = tokenBarRefs.current[b];
      if (!bar) continue;
      const barScale = reducedMotion
        ? 0.85
        : 0.45 + 0.55 * Math.abs(Math.sin(state.clock.elapsedTime * 4.2 + b * 0.65));
      bar.scale.z = barScale;
    }
    if (dataBeaconMatRef.current) {
      const dataPulse = reducedMotion ? 0.85 : 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.9);
      dataBeaconMatRef.current.opacity = dataPulse;
    }

    // Update 4 vertical fiber-optic conduits + ambient + step-by-step walkthrough packets
    const topY = layerOffsets[0];
    const bottomY = layerOffsets[3];
    const spanY = Math.max(0.01, topY - bottomY);
    const midY = (topY + bottomY) * 0.5;
    const fiberVisibility = Math.max(0, Math.min(1, (currentExplode - 0.08) / 0.25));

    // Advance step packet timeline if active
    const pAnim = packetAnimRef.current;
    let stepPacketActive = false;
    let stepPacketY = topY;
    let stepEnvelope = 0;
    let stepFromY = topY;
    let stepToY = topY;

    if (pAnim.active && fiberVisibility > 0.1 && !reducedMotion) {
      pAnim.clock += dt;
      const rawU = Math.min(1, pAnim.clock / PACKET_TRAVEL_SEC);
      const easedU = easeInOutCubic(rawU);
      const fromClamped = Math.max(0, Math.min(3, pAnim.fromIdx));
      const toClamped = Math.max(0, Math.min(3, pAnim.toIdx));
      stepFromY =
        fromClamped === toClamped && toClamped === 0
          ? layerOffsets[0] + 0.34
          : layerOffsets[fromClamped];
      stepToY = layerOffsets[toClamped];
      stepPacketY = THREE.MathUtils.lerp(stepFromY, stepToY, easedU);
      stepEnvelope = Math.sin(rawU * Math.PI);
      stepPacketActive = true;

      if (rawU >= 1) {
        pAnim.active = false;
        arrivalFlashRef.current = { layerIdx: toClamped, intensity: 1 };
      }
    }

    for (let cIdx = 0; cIdx < CONDUIT_OFFSETS.length; cIdx += 1) {
      const [cx, cz] = CONDUIT_OFFSETS[cIdx];
      const conduitMesh = conduitRefs.current[cIdx];
      const conduitMat = conduitMatRefs.current[cIdx];
      if (conduitMesh && conduitMat) {
        conduitMesh.visible = fiberVisibility > 0.01;
        conduitMesh.position.set(cx, midY, cz);
        conduitMesh.scale.set(1, spanY, 1);
        conduitMat.opacity = fiberVisibility * (hasActiveFocus ? 0.52 : 0.4);
      }

      // Ambient subtle bidirectional pulses when no step packet is traveling
      const ambMesh = ambientPulseRefs.current[cIdx];
      const ambMat = ambientPulseMatRefs.current[cIdx];
      const showAmbient = fiberVisibility > 0.12 && !reducedMotion && !stepPacketActive;

      if (ambMesh && ambMat) {
        ambMesh.visible = showAmbient;
        if (showAmbient) {
          const downward = hasActiveFocus ? true : cIdx % 2 === 0;
          const speed = hasActiveFocus ? 0.42 : 0.34 + (cIdx % 2) * 0.08;
          const rawPhase = (state.clock.elapsedTime * speed + cIdx * 0.27) % 1;
          const u = downward ? rawPhase : 1 - rawPhase;
          const py = THREE.MathUtils.lerp(topY, bottomY, u);
          ambMesh.position.set(cx, py, cz);
          ambMat.opacity = Math.sin(rawPhase * Math.PI) * fiberVisibility * (hasActiveFocus ? 0.55 : 0.85);

          const trailArr = ambientTrailRefs.current[cIdx] ?? [];
          const trailMats = ambientTrailMatRefs.current[cIdx] ?? [];
          for (let tIdx = 0; tIdx < AMBIENT_TRAIL_STEPS; tIdx += 1) {
            const tm = trailArr[tIdx];
            const tmat = trailMats[tIdx];
            if (!tm || !tmat) continue;
            const offsetPhase = rawPhase - (tIdx + 1) * 0.025;
            if (offsetPhase <= 0.02) {
              tm.visible = false;
              continue;
            }
            tm.visible = true;
            const trailU = downward ? offsetPhase : 1 - offsetPhase;
            tm.position.set(cx, THREE.MathUtils.lerp(topY, bottomY, trailU), cz);
            const falloff = 1 - (tIdx + 1) / (AMBIENT_TRAIL_STEPS + 1);
            tm.scale.setScalar(falloff * 0.86);
            tmat.opacity = Math.sin(offsetPhase * Math.PI) * falloff * fiberVisibility * 0.48;
          }
        } else {
          const trailArr = ambientTrailRefs.current[cIdx] ?? [];
          for (const tm of trailArr) {
            if (tm) tm.visible = false;
          }
        }
      }

      // Bright, crisp step-by-step walkthrough data packet
      const sMesh = stepPacketRefs.current[cIdx];
      const sMat = stepPacketMatRefs.current[cIdx];
      if (sMesh && sMat) {
        sMesh.visible = stepPacketActive;
        if (stepPacketActive) {
          sMesh.position.set(cx, stepPacketY, cz);
          sMat.opacity = Math.max(0.25, stepEnvelope) * fiberVisibility;
          const sTrail = stepTrailRefs.current[cIdx] ?? [];
          const sTrailMats = stepTrailMatRefs.current[cIdx] ?? [];
          const currentU = Math.min(1, pAnim.clock / PACKET_TRAVEL_SEC);
          for (let tIdx = 0; tIdx < PACKET_TRAIL_STEPS; tIdx += 1) {
            const tm = sTrail[tIdx];
            const tmat = sTrailMats[tIdx];
            if (!tm || !tmat) continue;
            const trailRaw = currentU - (tIdx + 1) * 0.045;
            if (trailRaw <= 0.01) {
              tm.visible = false;
              continue;
            }
            tm.visible = true;
            const easedTrail = easeInOutCubic(trailRaw);
            tm.position.set(cx, THREE.MathUtils.lerp(stepFromY, stepToY, easedTrail), cz);
            const falloff = 1 - (tIdx + 1) / (PACKET_TRAIL_STEPS + 1);
            tm.scale.setScalar(falloff * 1.15);
            tmat.opacity = falloff * fiberVisibility * 0.85;
          }
        } else {
          const sTrail = stepTrailRefs.current[cIdx] ?? [];
          for (const tm of sTrail) {
            if (tm) tm.visible = false;
          }
        }
      }
    }

    // Smoothly glide camera & lookAt target between Overview and Active Layer focus
    if (hasActiveFocus) {
      const targetLayerY = layerOffsets[focusedIndex] ?? 0;
      if (isMobile) {
        _camTargetPos.set(stackOffsetX + 4.6, targetLayerY + 1.65, 6.45);
        _camLookTarget.set(stackOffsetX + 0.48, targetLayerY - 0.04, 0);
      } else {
        _camTargetPos.set(stackOffsetX + 4.15, targetLayerY + 1.48, 5.65);
        _camLookTarget.set(stackOffsetX + 0.68, targetLayerY - 0.04, 0);
      }
    } else if (isMobile) {
      _camTargetPos.set(5.1, 2.7, 7.2);
      _camLookTarget.set(0.14, -0.04, 0);
    } else {
      _camTargetPos.set(4.65, 2.45, 6.45);
      _camLookTarget.set(0.18, -0.04, 0);
    }

    if (focusLerpActiveRef.current && !userDraggingRef.current) {
      const alpha = reducedMotion ? 1 : 0.085;
      camera.position.lerp(_camTargetPos, alpha);
      if (controlsRef.current) {
        controlsRef.current.target.lerp(_camLookTarget, alpha);
        controlsRef.current.update();
      } else {
        camera.lookAt(_camLookTarget);
      }
      if (camera.position.distanceTo(_camTargetPos) < 0.025) {
        focusLerpActiveRef.current = false;
      }
    }

    // Project each slab's right-edge callout anchor cleanly into 2D overlay coordinates
    if (stackPivotRef.current) {
      camera.updateMatrixWorld();
      stackPivotRef.current.updateWorldMatrix(true, true);
      const { width, height } = state.size;
      const widths = callbacksRef.current.onMeasureTagWidths();
      const slots = projectedSlotsRef.current;

      for (let i = 0; i < 4; i += 1) {
        const slabGroup = slabGroupRefs.current[i];
        const slot = slots[i];
        if (!slabGroup || !slot) continue;

        _projVec.set(1.64, 0, 0.22).applyMatrix4(slabGroup.matrixWorld).project(camera);
        const rawX = (_projVec.x * 0.5 + 0.5) * width;
        const rawY = (-_projVec.y * 0.5 + 0.5) * height;
        const tagWidth = widths[i] || 124;
        const clampedX = Math.max(8, Math.min(width - tagWidth - 10, rawX));
        const clampedY = Math.max(54, Math.min(height - 20, rawY));
        const inFront = _projVec.z >= -1 && _projVec.z <= 1;

        slot.x = clampedX;
        slot.y = clampedY;
        slot.visible = shouldShowLabels && inFront;
        slot.tagWidth = tagWidth;
      }
      callbacksRef.current.onProjectTags(slots);
    }
  });

  return (
    <>
      <StudioEnvironment shadowTexture={shadowTexture} stackOffsetX={stackOffsetX} />

      <group ref={stackPivotRef} position={[stackOffsetX, 0, 0]}>
        {system.layers.map((layer: ArchitectureLayerSpec, idx: number) => {
          const isSelected = layer.id === selectedLayerId;
          const isHovered = layer.id === hoveredLayerId;
          const hasActiveFocus = isLayerFocused || walkthroughActive;
          const isHighlighted = (hasActiveFocus && isSelected) || isHovered;
          const surfaceTex = slabTextures[idx];

          return (
            <group
              key={layer.id}
              ref={(el) => {
                slabGroupRefs.current[idx] = el;
              }}
            >
              {/* Single unified hit volume so hovering/clicking child meshes never flickers */}
              <mesh
                onClick={(e) => {
                  if (e.delta > 6) return;
                  e.stopPropagation();
                  onTick(600);
                  onSelectLayer(layer.id);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  onHoverLayer(layer.id);
                  if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  onHoverLayer(null);
                  if (typeof document !== 'undefined') document.body.style.cursor = '';
                }}
              >
                <boxGeometry args={[3.36, 0.24, 2.18]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>

              {/* Inner Dark-Titanium Structural Core */}
              <mesh geometry={innerCoreGeo} raycast={disableRaycasting}>
                <meshStandardMaterial
                  ref={(el) => {
                    titaniumMatRefs.current[idx] = el;
                  }}
                  color="#0d121c"
                  metalness={0.86}
                  roughness={0.28}
                  emissive="#cbd5e1"
                  emissiveIntensity={0.06}
                  envMapIntensity={1.65}
                  transparent
                  opacity={1}
                />
              </mesh>
              <lineSegments geometry={innerEdgesGeo} raycast={disableRaycasting}>
                <lineBasicMaterial
                  color={isHighlighted ? '#e2e8f0' : '#475569'}
                  transparent
                  opacity={isHighlighted ? 0.55 : 0.28}
                />
              </lineSegments>

              {/* Corner Fiber-Optic Conduit Anchor Pins */}
              {CONDUIT_OFFSETS.map(([cx, cz], pinIdx) => (
                <mesh
                  key={`${layer.id}-pin-${pinIdx}`}
                  geometry={nodePinGeo}
                  position={[cx, 0, cz]}
                  raycast={disableRaycasting}
                >
                  <meshStandardMaterial
                    color={isHighlighted ? '#e2e8f0' : '#64748b'}
                    metalness={0.9}
                    roughness={0.22}
                  />
                </mesh>
              ))}

              {/* Outer Beveled Frosted Obsidian-Glass Slab */}
              <mesh geometry={outerSlabGeo} raycast={disableRaycasting}>
                <meshPhysicalMaterial
                  ref={(el) => {
                    glassMatRefs.current[idx] = el;
                  }}
                  color="#182030"
                  metalness={0.22}
                  roughness={0.14}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                  transmission={0.48}
                  thickness={0.44}
                  ior={1.58}
                  envMapIntensity={2.35}
                  transparent
                  opacity={0.74}
                />
              </mesh>

              {/* Branded High-Contrast Top Surface Graphic Layer */}
              {surfaceTex && (
                <mesh
                  geometry={surfacePlaneGeo}
                  position={[0, 0.072, 0]}
                  rotation={[-Math.PI / 2, 0, 0]}
                  raycast={disableRaycasting}
                >
                  <meshStandardMaterial
                    ref={(el) => {
                      surfaceMatRefs.current[idx] = el;
                    }}
                    map={surfaceTex}
                    emissiveMap={surfaceTex}
                    emissive="#ffffff"
                    emissiveIntensity={0.48}
                    roughness={0.24}
                    metalness={0.08}
                    transparent
                    opacity={1}
                  />
                </mesh>
              )}

              {/* Live Animated WebGL Accents per Layer */}
              {layer.id === 'client' && (
                <mesh position={[1.09, 0.077, -0.71]} raycast={disableRaycasting}>
                  <sphereGeometry args={[0.024, 12, 12]} />
                  <meshBasicMaterial
                    ref={liveDotMatRef}
                    color="#30d158"
                    transparent
                    opacity={0.95}
                  />
                </mesh>
              )}

              {layer.id === 'api' && (
                <mesh
                  ref={apiBeadRef}
                  position={[0.4, 0.077, -0.05]}
                  raycast={disableRaycasting}
                >
                  <sphereGeometry args={[0.028, 12, 12]} />
                  <meshBasicMaterial color="#5eead4" transparent opacity={0.95} />
                </mesh>
              )}

              {layer.id === 'inference' &&
                Array.from({ length: TOKEN_BAR_COUNT }).map((_, bIdx) => (
                  <mesh
                    key={`tok-bar-${bIdx}`}
                    ref={(el) => {
                      tokenBarRefs.current[bIdx] = el;
                    }}
                    position={[0.06 + bIdx * 0.21, 0.079, -0.03]}
                    raycast={disableRaycasting}
                  >
                    <boxGeometry args={[0.055, 0.014, 0.28]} />
                    <meshBasicMaterial
                      color={bIdx % 2 === 0 ? '#F55036' : '#fb923c'}
                      transparent
                      opacity={0.85}
                    />
                  </mesh>
                ))}

              {layer.id === 'data' && (
                <mesh position={[0, 0.077, 0.36]} raycast={disableRaycasting}>
                  <sphereGeometry args={[0.024, 12, 12]} />
                  <meshBasicMaterial
                    ref={dataBeaconMatRef}
                    color="#00E599"
                    transparent
                    opacity={0.9}
                  />
                </mesh>
              )}

              {/* Crisp Silver-Edge Rim Border */}
              <lineSegments geometry={outerEdgesGeo} raycast={disableRaycasting}>
                <lineBasicMaterial
                  ref={(el) => {
                    edgeMatRefs.current[idx] = el;
                  }}
                  color={isHighlighted ? '#ffffff' : '#94a3b8'}
                  transparent
                  opacity={isHighlighted ? 0.96 : 0.42}
                />
              </lineSegments>

              {/* Subtle Silver-White Coaxial Outer Glow on Hover / Selection */}
              <lineSegments
                geometry={outerEdgesGeo}
                scale={[1.012, 1.06, 1.012]}
                raycast={disableRaycasting}
              >
                <lineBasicMaterial
                  ref={(el) => {
                    glowEdgeMatRefs.current[idx] = el;
                  }}
                  color="#f8fafc"
                  transparent
                  opacity={isHighlighted ? 0.36 : 0}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </lineSegments>
            </group>
          );
        })}

        {/* 4 Vertical Fiber-Optic Conduits + Ambient & Step-by-Step Pulses */}
        {CONDUIT_OFFSETS.map((_, cIdx) => (
          <group key={`fiber-conduit-${cIdx}`}>
            <mesh
              ref={(el) => {
                conduitRefs.current[cIdx] = el;
              }}
              geometry={conduitGeo}
              visible={explodePct >= 10}
              raycast={disableRaycasting}
            >
              <meshBasicMaterial
                ref={(el) => {
                  conduitMatRefs.current[cIdx] = el;
                }}
                color="#cbd5e1"
                transparent
                opacity={0.4}
              />
            </mesh>

            {/* Ambient photon pulse */}
            <mesh
              ref={(el) => {
                ambientPulseRefs.current[cIdx] = el;
              }}
              visible={false}
              raycast={disableRaycasting}
            >
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshBasicMaterial
                ref={(el) => {
                  ambientPulseMatRefs.current[cIdx] = el;
                }}
                color="#ffffff"
                transparent
                opacity={0.9}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {Array.from({ length: AMBIENT_TRAIL_STEPS }).map((_, tIdx) => (
              <mesh
                key={`amb-trail-${cIdx}-${tIdx}`}
                ref={(el) => {
                  if (!ambientTrailRefs.current[cIdx]) ambientTrailRefs.current[cIdx] = [];
                  ambientTrailRefs.current[cIdx][tIdx] = el;
                }}
                visible={false}
                raycast={disableRaycasting}
              >
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshBasicMaterial
                  ref={(el) => {
                    if (!ambientTrailMatRefs.current[cIdx]) ambientTrailMatRefs.current[cIdx] = [];
                    ambientTrailMatRefs.current[cIdx][tIdx] = el;
                  }}
                  color="#e2e8f0"
                  transparent
                  opacity={0}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            ))}

            {/* High-Contrast Step Walkthrough Data Packet */}
            <mesh
              ref={(el) => {
                stepPacketRefs.current[cIdx] = el;
              }}
              visible={false}
              raycast={disableRaycasting}
            >
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshBasicMaterial
                ref={(el) => {
                  stepPacketMatRefs.current[cIdx] = el;
                }}
                color="#ffffff"
                transparent
                opacity={0.95}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {Array.from({ length: PACKET_TRAIL_STEPS }).map((_, tIdx) => (
              <mesh
                key={`step-trail-${cIdx}-${tIdx}`}
                ref={(el) => {
                  if (!stepTrailRefs.current[cIdx]) stepTrailRefs.current[cIdx] = [];
                  stepTrailRefs.current[cIdx][tIdx] = el;
                }}
                visible={false}
                raycast={disableRaycasting}
              >
                <sphereGeometry args={[0.024, 10, 10]} />
                <meshBasicMaterial
                  ref={(el) => {
                    if (!stepTrailMatRefs.current[cIdx]) stepTrailMatRefs.current[cIdx] = [];
                    stepTrailMatRefs.current[cIdx][tIdx] = el;
                  }}
                  color="#bae6fd"
                  transparent
                  opacity={0}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      <OrbitControls
        ref={(inst) => {
          controlsRef.current = inst as unknown as {
            target: THREE.Vector3;
            update: () => void;
          } | null;
        }}
        target={[0.18, -0.04, 0]}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.68}
        onStart={() => {
          userDraggingRef.current = true;
          focusLerpActiveRef.current = false;
          onUserOrbit();
        }}
        onEnd={() => {
          userDraggingRef.current = false;
        }}
      />
    </>
  );
}

export function ArchitectureXRay3D({
  system,
  pendingSystemId,
  explodePct,
  selectedLayerId,
  hoveredLayerId,
  isLayerFocused,
  walkthroughActive,
  packetSeq,
  packetFromIdx,
  packetToIdx,
  onSelectLayer,
  onHoverLayer,
  onFlipMidpoint,
  onTransitionComplete,
  onUserOrbit,
  onTick,
}: ArchitectureXRay3DProps) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const tagWrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tagWidthsRef = useRef<number[]>([124, 124, 124, 124]);
  const hasActiveFocus = isLayerFocused || walkthroughActive;

  const measureTagWidths = useCallback(() => {
    for (let i = 0; i < 4; i += 1) {
      const el = tagWrapRefs.current[i];
      if (el && el.offsetWidth > 0) {
        tagWidthsRef.current[i] = el.offsetWidth;
      }
    }
    return tagWidthsRef.current;
  }, []);

  const applyTagProjection = useCallback((slots: readonly ProjectedTagSlot[]) => {
    for (let i = 0; i < slots.length; i += 1) {
      const el = tagWrapRefs.current[i];
      const slot = slots[i];
      if (!el || !slot) continue;
      el.style.transform = `translate3d(${slot.x.toFixed(1)}px, ${slot.y.toFixed(1)}px, 0) translateY(-50%)`;
      el.style.opacity = slot.visible ? '1' : '0';
      el.style.pointerEvents = slot.visible ? 'auto' : 'none';
    }
  }, []);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') document.body.style.cursor = '';
    };
  }, []);

  const fallbackUi = (
    <div className="xray-fallback-stack" role="list" aria-label={`${system.name} architecture layers`}>
      {system.layers.map((layer) => {
        const active = layer.id === selectedLayerId;
        return (
          <button
            key={layer.id}
            type="button"
            className={`xray-fallback-slab${active ? ' active' : ''}`}
            onClick={() => {
              onTick(600);
              onSelectLayer(layer.id);
            }}
          >
            <div className="xray-fallback-top">
              <span className="xray-fallback-num">LAYER {layer.layerNumber}</span>
              <span className="xray-fallback-badge">{layer.telemetryBadge}</span>
            </div>
            <strong>{layer.role}</strong>
            <span>{layer.techStack}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="xray-canvas-stage">
      <WebGLErrorBoundary fallback={fallbackUi}>
        <Canvas
          dpr={[1, 2]}
          camera={{
            position: isMobile ? [5.1, 2.7, 7.2] : [4.65, 2.45, 6.45],
            fov: 36,
            near: 0.1,
            far: 45,
          }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <XRaySceneContent
            system={system}
            pendingSystemId={pendingSystemId}
            explodePct={explodePct}
            selectedLayerId={selectedLayerId}
            hoveredLayerId={hoveredLayerId}
            isLayerFocused={isLayerFocused}
            walkthroughActive={walkthroughActive}
            packetSeq={packetSeq}
            packetFromIdx={packetFromIdx}
            packetToIdx={packetToIdx}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onMeasureTagWidths={measureTagWidths}
            onProjectTags={applyTagProjection}
            onSelectLayer={onSelectLayer}
            onHoverLayer={onHoverLayer}
            onFlipMidpoint={onFlipMidpoint}
            onTransitionComplete={onTransitionComplete}
            onUserOrbit={onUserOrbit}
            onTick={onTick}
          />
        </Canvas>
        <div className="xray-tags-overlay" aria-label="3D layer callouts">
          {system.layers.map((layer, idx) => {
            const isSelected = layer.id === selectedLayerId;
            const isHovered = layer.id === hoveredLayerId;
            const active = hasActiveFocus && isSelected;
            return (
              <div
                key={layer.id}
                ref={(el) => {
                  tagWrapRefs.current[idx] = el;
                }}
                style={{ opacity: 0 }}
                className={`xray-slab-tag-wrap${active ? ' active' : ''}${isHovered ? ' hovered' : ''}`}
              >
                <span className="xray-slab-stem" aria-hidden="true" />
                <button
                  type="button"
                  className={`xray-slab-tag${active ? ' active' : ''}${isHovered ? ' hovered' : ''}`}
                  onMouseEnter={() => onHoverLayer(layer.id)}
                  onMouseLeave={() => onHoverLayer(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTick(600);
                    onSelectLayer(layer.id);
                  }}
                >
                  <span className="xray-slab-num">{layer.layerNumber}</span>
                  <span className="xray-slab-name">{layer.slabLabel}</span>
                </button>
              </div>
            );
          })}
        </div>
      </WebGLErrorBoundary>
    </div>
  );
}
