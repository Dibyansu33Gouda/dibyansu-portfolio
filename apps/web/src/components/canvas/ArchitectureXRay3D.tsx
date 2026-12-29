'use client';

import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import * as THREE from 'three';
import type {
  ArchitectureLayerId,
  ArchitectureLayerSpec,
  ArchitectureSystemSpec,
} from '@/data/architecture-xray';

const FLOOR_Y = -2.42;
const COLLAPSED_STEP = 0.175;
const EXPLODED_STEP = 1.06;
const CONDUIT_OFFSETS: ReadonlyArray<readonly [number, number]> = [
  [-0.96, -0.54],
  [0.96, -0.54],
  [-0.96, 0.54],
  [0.96, 0.54],
];
const PULSE_TRAIL_STEPS = 3;

const COLLAPSE_SEC = 0.26;
const FLIP_SEC = 0.44;
const EXPAND_SEC = 0.36;

export interface ArchitectureXRay3DProps {
  system: ArchitectureSystemSpec;
  pendingSystemId: string | null;
  explodePct: number;
  selectedLayerId: ArchitectureLayerId;
  hoveredLayerId: ArchitectureLayerId | null;
  onSelectLayer: (layerId: ArchitectureLayerId) => void;
  onHoverLayer: (layerId: ArchitectureLayerId | null) => void;
  onFlipMidpoint: () => void;
  onTransitionComplete: () => void;
  onUserInteraction: () => void;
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

interface StudioRigProps {
  shadowTexture: THREE.CanvasTexture | null;
}

function StudioEnvironment({ shadowTexture }: StudioRigProps) {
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
      <fog attach="fog" args={['#07080c', 12, 26]} />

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

      <ambientLight intensity={0.28} />
      <hemisphereLight args={['#cbd5e1', '#0f172a', 0.58]} />
      <spotLight
        position={[0.6, 8.2, 2.6]}
        angle={0.68}
        penumbra={0.92}
        intensity={26}
        distance={22}
        decay={1.6}
        color="#f8fafc"
      />
      <directionalLight position={[4.8, 5.2, 4.8]} intensity={1.1} color="#f8fafc" />
      <directionalLight position={[-5.2, 2.2, 4.6]} intensity={0.78} color="#cbd5e1" />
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
        <mesh position={[0, FLOOR_Y + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[5.8, 4.2]} />
          <meshBasicMaterial
            map={shadowTexture}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  );
}

interface XRaySceneContentProps {
  system: ArchitectureSystemSpec;
  pendingSystemId: string | null;
  explodePct: number;
  selectedLayerId: ArchitectureLayerId;
  hoveredLayerId: ArchitectureLayerId | null;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectLayer: (layerId: ArchitectureLayerId) => void;
  onHoverLayer: (layerId: ArchitectureLayerId | null) => void;
  onFlipMidpoint: () => void;
  onTransitionComplete: () => void;
  onUserInteraction: () => void;
  onTick: (freq?: number) => void;
}

type FlipStage = 'idle' | 'collapsing' | 'flipping' | 'expanding';

function XRaySceneContent({
  system,
  pendingSystemId,
  explodePct,
  selectedLayerId,
  hoveredLayerId,
  isMobile,
  reducedMotion,
  onSelectLayer,
  onHoverLayer,
  onFlipMidpoint,
  onTransitionComplete,
  onUserInteraction,
  onTick,
}: XRaySceneContentProps) {
  const { camera } = useThree();
  const stackPivotRef = useRef<THREE.Group | null>(null);
  const slabGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const glassMatRefs = useRef<Array<THREE.MeshPhysicalMaterial | null>>([]);
  const edgeMatRefs = useRef<Array<THREE.LineBasicMaterial | null>>([]);
  const glowEdgeMatRefs = useRef<Array<THREE.LineBasicMaterial | null>>([]);
  const titaniumMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const conduitRefs = useRef<Array<THREE.Mesh | null>>([]);
  const conduitMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pulseMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const trailRefs = useRef<Array<Array<THREE.Mesh | null>>>([]);
  const trailMatRefs = useRef<Array<Array<THREE.MeshBasicMaterial | null>>>([]);

  const [labelsVisible, setLabelsVisible] = useState(explodePct >= 22);
  const labelsVisibleRef = useRef(explodePct >= 22);

  // Ref-driven animation state for 60fps collapse -> 180deg flip -> re-explode
  const explodeAnimatedRef = useRef(explodePct / 100);
  const stageRef = useRef<FlipStage>('idle');
  const stageClockRef = useRef(0);
  const collapseStartExplodeRef = useRef(explodePct / 100);
  const midpointFiredRef = useRef(false);
  const activePendingRef = useRef<string | null>(null);

  const {
    outerSlabGeo,
    outerEdgesGeo,
    innerCoreGeo,
    innerEdgesGeo,
    conduitGeo,
    nodePinGeo,
    shadowTexture,
  } = useMemo(() => {
    const outer = createBeveledSlabGeometry(3.26, 2.08, 0.088, 0.2, 0.026);
    const outerEdges = new THREE.EdgesGeometry(outer, 22);
    const inner = createBeveledSlabGeometry(2.92, 1.76, 0.036, 0.14, 0.012);
    const innerEdges = new THREE.EdgesGeometry(inner, 24);
    const conduit = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
    const pin = new THREE.CylinderGeometry(0.032, 0.032, 0.144, 12);
    return {
      outerSlabGeo: outer,
      outerEdgesGeo: outerEdges,
      innerCoreGeo: inner,
      innerEdgesGeo: innerEdges,
      conduitGeo: conduit,
      nodePinGeo: pin,
      shadowTexture: createAmbientShadowTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      outerSlabGeo.dispose();
      outerEdgesGeo.dispose();
      innerCoreGeo.dispose();
      innerEdgesGeo.dispose();
      conduitGeo.dispose();
      nodePinGeo.dispose();
      shadowTexture?.dispose();
    };
  }, [
    outerSlabGeo,
    outerEdgesGeo,
    innerCoreGeo,
    innerEdgesGeo,
    conduitGeo,
    nodePinGeo,
    shadowTexture,
  ]);

  // Stabilize callback refs so useFrame never drops transitions on parent re-render
  const callbacksRef = useRef({ onFlipMidpoint, onTransitionComplete });
  useEffect(() => {
    callbacksRef.current = { onFlipMidpoint, onTransitionComplete };
  }, [onFlipMidpoint, onTransitionComplete]);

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

  useEffect(() => {
    const targetCam = isMobile
      ? new THREE.Vector3(4.9, 2.5, 6.2)
      : new THREE.Vector3(4.35, 2.18, 5.15);
    camera.position.copy(targetCam);
    camera.lookAt(0, 0.02, 0);
  }, [camera, isMobile]);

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
      currentExplode >= 0.22 && stageRef.current !== 'flipping' && stageRef.current !== 'collapsing';
    if (shouldShowLabels !== labelsVisibleRef.current) {
      labelsVisibleRef.current = shouldShowLabels;
      setLabelsVisible(shouldShowLabels);
    }

    if (stackPivotRef.current) {
      const idleFloatY =
        reducedMotion || stageRef.current === 'flipping'
          ? 0
          : Math.sin(state.clock.elapsedTime * 0.95) * 0.028;
      stackPivotRef.current.position.y = idleFloatY;
      stackPivotRef.current.rotation.y = flipAngleY;
      stackPivotRef.current.scale.setScalar(flipScale);
    }

    const stepY = THREE.MathUtils.lerp(COLLAPSED_STEP, EXPLODED_STEP, currentExplode);
    const layerOffsets = [stepY * 1.5, stepY * 0.5, -stepY * 0.5, -stepY * 1.5];

    for (let i = 0; i < 4; i += 1) {
      const layer = system.layers[i];
      const isSelected = layer.id === selectedLayerId;
      const isHovered = layer.id === hoveredLayerId;
      const isHighlighted = isSelected || isHovered;

      const slabGroup = slabGroupRefs.current[i];
      if (slabGroup) {
        slabGroup.position.y = layerOffsets[i];
        const targetSlabScale =
          stageRef.current === 'idle' && isSelected
            ? 1.032
            : stageRef.current === 'idle' && isHovered
              ? 1.016
              : 1;
        const s = THREE.MathUtils.lerp(slabGroup.scale.x, targetSlabScale, 0.16);
        slabGroup.scale.set(s, 1, s);
      }

      const glassMat = glassMatRefs.current[i];
      if (glassMat) {
        const targetGlassOpacity = isHighlighted ? 0.96 : 0.86;
        glassMat.opacity = THREE.MathUtils.lerp(glassMat.opacity, targetGlassOpacity, 0.15);
      }

      const edgeMat = edgeMatRefs.current[i];
      if (edgeMat) {
        const baseOpacity = isSelected ? 0.95 : isHovered ? 0.78 : 0.34;
        const targetEdgeOpacity = Math.min(1, baseOpacity + flipRimBoost);
        edgeMat.opacity = THREE.MathUtils.lerp(edgeMat.opacity, targetEdgeOpacity, 0.18);
      }

      const glowEdgeMat = glowEdgeMatRefs.current[i];
      if (glowEdgeMat) {
        const targetGlow = isSelected ? 0.34 : isHovered ? 0.18 : 0;
        glowEdgeMat.opacity = THREE.MathUtils.lerp(glowEdgeMat.opacity, targetGlow, 0.18);
      }

      const tiMat = titaniumMatRefs.current[i];
      if (tiMat) {
        const targetEmissive = isSelected ? 0.38 : isHovered ? 0.22 : 0.04;
        tiMat.emissiveIntensity = THREE.MathUtils.lerp(
          tiMat.emissiveIntensity,
          targetEmissive + flipRimBoost * 0.4,
          0.16,
        );
      }
    }

    // Update 4 vertical fiber-optic conduits and photon pulses between Layer 01 & Layer 04
    const topY = layerOffsets[0];
    const bottomY = layerOffsets[3];
    const spanY = Math.max(0.01, topY - bottomY);
    const midY = (topY + bottomY) * 0.5;
    const fiberVisibility = Math.max(0, Math.min(1, (currentExplode - 0.08) / 0.25));

    for (let cIdx = 0; cIdx < CONDUIT_OFFSETS.length; cIdx += 1) {
      const conduitMesh = conduitRefs.current[cIdx];
      const conduitMat = conduitMatRefs.current[cIdx];
      if (conduitMesh && conduitMat) {
        conduitMesh.visible = fiberVisibility > 0.01;
        conduitMesh.position.set(CONDUIT_OFFSETS[cIdx][0], midY, CONDUIT_OFFSETS[cIdx][1]);
        conduitMesh.scale.set(1, spanY, 1);
        conduitMat.opacity = fiberVisibility * 0.42;
      }

      const pulseMesh = pulseRefs.current[cIdx];
      const pulseMat = pulseMatRefs.current[cIdx];
      const showPulses = fiberVisibility > 0.12 && !reducedMotion;

      if (pulseMesh && pulseMat) {
        pulseMesh.visible = showPulses;
        if (showPulses) {
          const downward = cIdx % 2 === 0;
          const speed = 0.38 + (cIdx % 2) * 0.08;
          const rawPhase = (state.clock.elapsedTime * speed + cIdx * 0.27) % 1;
          const u = downward ? rawPhase : 1 - rawPhase;
          const py = THREE.MathUtils.lerp(topY, bottomY, u);
          pulseMesh.position.set(CONDUIT_OFFSETS[cIdx][0], py, CONDUIT_OFFSETS[cIdx][1]);
          const envelope = Math.sin(rawPhase * Math.PI);
          pulseMat.opacity = envelope * fiberVisibility * 0.95;

          const trailArr = trailRefs.current[cIdx] ?? [];
          const trailMats = trailMatRefs.current[cIdx] ?? [];
          for (let tIdx = 0; tIdx < PULSE_TRAIL_STEPS; tIdx += 1) {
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
            tm.position.set(
              CONDUIT_OFFSETS[cIdx][0],
              THREE.MathUtils.lerp(topY, bottomY, trailU),
              CONDUIT_OFFSETS[cIdx][1],
            );
            const falloff = 1 - (tIdx + 1) / (PULSE_TRAIL_STEPS + 1);
            tm.scale.setScalar(falloff * 0.88);
            tmat.opacity = Math.sin(offsetPhase * Math.PI) * falloff * fiberVisibility * 0.55;
          }
        } else {
          const trailArr = trailRefs.current[cIdx] ?? [];
          for (const tm of trailArr) {
            if (tm) tm.visible = false;
          }
        }
      }
    }
  });

  return (
    <>
      <StudioEnvironment shadowTexture={shadowTexture} />

      <group ref={stackPivotRef}>
        {system.layers.map((layer: ArchitectureLayerSpec, idx: number) => {
          const isSelected = layer.id === selectedLayerId;
          const isHovered = layer.id === hoveredLayerId;
          const isHighlighted = isSelected || isHovered;

          return (
            <group
              key={layer.id}
              ref={(el) => {
                slabGroupRefs.current[idx] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                onUserInteraction();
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
              {/* Inner Dark-Titanium Structural Core */}
              <mesh geometry={innerCoreGeo}>
                <meshStandardMaterial
                  ref={(el) => {
                    titaniumMatRefs.current[idx] = el;
                  }}
                  color="#0d121c"
                  metalness={0.86}
                  roughness={0.28}
                  emissive="#cbd5e1"
                  emissiveIntensity={isSelected ? 0.36 : 0.04}
                  envMapIntensity={1.65}
                />
              </mesh>
              <lineSegments geometry={innerEdgesGeo}>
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
                >
                  <meshStandardMaterial
                    color={isHighlighted ? '#e2e8f0' : '#64748b'}
                    metalness={0.9}
                    roughness={0.22}
                  />
                </mesh>
              ))}

              {/* Outer Beveled Frosted Obsidian-Glass Slab */}
              <mesh geometry={outerSlabGeo}>
                <meshPhysicalMaterial
                  ref={(el) => {
                    glassMatRefs.current[idx] = el;
                  }}
                  color="#182030"
                  metalness={0.26}
                  roughness={0.14}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                  transmission={0.36}
                  thickness={0.52}
                  ior={1.58}
                  envMapIntensity={2.4}
                  transparent
                  opacity={0.9}
                />
              </mesh>

              {/* Crisp Silver-Edge Rim Border */}
              <lineSegments geometry={outerEdgesGeo}>
                <lineBasicMaterial
                  ref={(el) => {
                    edgeMatRefs.current[idx] = el;
                  }}
                  color={isHighlighted ? '#ffffff' : '#94a3b8'}
                  transparent
                  opacity={isSelected ? 0.95 : 0.34}
                />
              </lineSegments>

              {/* Subtle Silver-White Coaxial Outer Glow on Hover / Selection */}
              <lineSegments geometry={outerEdgesGeo} scale={[1.012, 1.06, 1.012]}>
                <lineBasicMaterial
                  ref={(el) => {
                    glowEdgeMatRefs.current[idx] = el;
                  }}
                  color="#f8fafc"
                  transparent
                  opacity={isSelected ? 0.34 : 0}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </lineSegments>

              {/* Minimal Right-Edge Telemetry Tag (revealed when stack is exploded) */}
              {labelsVisible && (
                <Html position={[1.78, 0, 0.45]} zIndexRange={[8, 1]}>
                  <div className={`xray-slab-tag-wrap${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}`}>
                    <span className="xray-slab-stem" aria-hidden="true" />
                    <button
                      type="button"
                      className={`xray-slab-tag${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}`}
                      onMouseEnter={() => onHoverLayer(layer.id)}
                      onMouseLeave={() => onHoverLayer(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onUserInteraction();
                        onTick(600);
                        onSelectLayer(layer.id);
                      }}
                    >
                      <span className="xray-slab-num">{layer.layerNumber}</span>
                      <span className="xray-slab-name">{layer.slabLabel}</span>
                    </button>
                  </div>
                </Html>
              )}
            </group>
          );
        })}

        {/* 4 Vertical Fiber-Optic Conduits + Directional Light Pulses */}
        {CONDUIT_OFFSETS.map(([,], cIdx) => (
          <group key={`fiber-conduit-${cIdx}`}>
            <mesh
              ref={(el) => {
                conduitRefs.current[cIdx] = el;
              }}
              geometry={conduitGeo}
              visible={explodePct >= 10}
            >
              <meshBasicMaterial
                ref={(el) => {
                  conduitMatRefs.current[cIdx] = el;
                }}
                color="#cbd5e1"
                transparent
                opacity={0.38}
              />
            </mesh>

            <mesh
              ref={(el) => {
                pulseRefs.current[cIdx] = el;
              }}
              visible={false}
            >
              <sphereGeometry args={[0.024, 10, 10]} />
              <meshBasicMaterial
                ref={(el) => {
                  pulseMatRefs.current[cIdx] = el;
                }}
                color="#ffffff"
                transparent
                opacity={0.95}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>

            {Array.from({ length: PULSE_TRAIL_STEPS }).map((_, tIdx) => (
              <mesh
                key={`fiber-trail-${cIdx}-${tIdx}`}
                ref={(el) => {
                  if (!trailRefs.current[cIdx]) trailRefs.current[cIdx] = [];
                  trailRefs.current[cIdx][tIdx] = el;
                }}
                visible={false}
              >
                <sphereGeometry args={[0.017, 8, 8]} />
                <meshBasicMaterial
                  ref={(el) => {
                    if (!trailMatRefs.current[cIdx]) trailMatRefs.current[cIdx] = [];
                    trailMatRefs.current[cIdx][tIdx] = el;
                  }}
                  color="#e2e8f0"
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
        target={[0, 0.02, 0]}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        rotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.18}
        maxPolarAngle={Math.PI * 0.68}
        onStart={onUserInteraction}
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
  onSelectLayer,
  onHoverLayer,
  onFlipMidpoint,
  onTransitionComplete,
  onUserInteraction,
  onTick,
}: ArchitectureXRay3DProps) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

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
              onUserInteraction();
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
            position: isMobile ? [4.9, 2.5, 6.2] : [4.35, 2.18, 5.15],
            fov: 36,
            near: 0.1,
            far: 40,
          }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <XRaySceneContent
            system={system}
            pendingSystemId={pendingSystemId}
            explodePct={explodePct}
            selectedLayerId={selectedLayerId}
            hoveredLayerId={hoveredLayerId}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            onSelectLayer={onSelectLayer}
            onHoverLayer={onHoverLayer}
            onFlipMidpoint={onFlipMidpoint}
            onTransitionComplete={onTransitionComplete}
            onUserInteraction={onUserInteraction}
            onTick={onTick}
          />
        </Canvas>
      </WebGLErrorBoundary>
    </div>
  );
}
