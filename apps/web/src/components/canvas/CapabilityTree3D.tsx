'use client';

import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import * as THREE from 'three';
import {
  CatCharacter3D,
  MouseCharacter3D,
  type CompanionReaction,
} from '@/components/canvas/StudioCompanions3D';
import type {
  SkillBranchNode,
  SkillTreePillar,
  TreeActionLink,
} from '@/data/capability-tree';

const TUBULAR_SEGMENTS = 64;
const RADIAL_SEGMENTS = 8;
const FULL_DRAW_COUNT = TUBULAR_SEGMENTS * RADIAL_SEGMENTS * 6;
const ROOT_FADE_SEC = 0.26;
const BRANCH_STAGGER_SEC = 0.12;
const BRANCH_DRAW_SEC = 0.44;
const RETRACT_SEC = 0.26;
const FLOOR_Y = -2.8;
const PULSE_TRAIL_STEPS = 5;

// Reusable scratch vectors to avoid per-frame allocations inside useFrame
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _packetPos = new THREE.Vector3();

export interface CapabilityTree3DProps {
  pillar: SkillTreePillar;
  selectedBranchId: string | null;
  isClosing: boolean;
  companionsEnabled?: boolean;
  onSelectBranch: (branchId: string | null) => void;
  onCollapse: () => void;
  onRetractComplete: () => void;
  onTriggerAction: (action: TreeActionLink) => void;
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

function cubicEaseOut(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - u, 3);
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

/**
 * Smooth 2-control-point CubicBezierCurve3 anchored strictly to the bottom crystal apex
 * of the root octahedron and arriving cleanly at the bottom apex of the target prism.
 */
function buildFiberCurve(
  rootPos: [number, number, number],
  branch: SkillBranchNode,
): THREE.CubicBezierCurve3 {
  const p0 = new THREE.Vector3(rootPos[0], rootPos[1] - 0.56, rootPos[2]);
  const p3 = new THREE.Vector3(
    branch.position[0],
    branch.position[1] - 0.21,
    branch.position[2],
  );
  const dx = p3.x - p0.x;
  const isCenterVertical = Math.abs(dx) < 0.65;
  const lateralSway = isCenterVertical ? (dx >= 0 ? 0.32 : -0.32) : dx * 0.2;
  const p1 = new THREE.Vector3(
    p0.x + lateralSway,
    p0.y - 0.68,
    THREE.MathUtils.lerp(p0.z, p3.z, 0.22),
  );
  const p2 = new THREE.Vector3(
    THREE.MathUtils.lerp(p0.x, p3.x, 0.78) + (isCenterVertical ? -lateralSway * 0.4 : 0),
    p3.y - 0.34,
    THREE.MathUtils.lerp(p0.z, p3.z, 0.8),
  );
  return new THREE.CubicBezierCurve3(p0, p1, p2, p3);
}

function createSoftBokehTexture(coreAlpha: number): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, `rgba(241, 245, 249, ${coreAlpha})`);
  grad.addColorStop(0.32, `rgba(203, 213, 225, ${coreAlpha * 0.42})`);
  grad.addColorStop(0.7, `rgba(148, 163, 184, ${coreAlpha * 0.08})`);
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createAmbientShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(3, 4, 8, 0.72)');
  grad.addColorStop(0.45, 'rgba(3, 4, 8, 0.34)');
  grad.addColorStop(1, 'rgba(3, 4, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function StudioAtmosphere({
  pillar,
  treeOffsetX,
  shadowTexture,
  reducedMotion,
}: {
  pillar: SkillTreePillar;
  treeOffsetX: number;
  shadowTexture: THREE.CanvasTexture | null;
  reducedMotion: boolean;
}) {
  const nearDustRef = useRef<THREE.Points | null>(null);
  const farDustRef = useRef<THREE.Points | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);

  const { nearGeom, farGeom, nearTex, farTex } = useMemo(() => {
    const buildPositions = (count: number, zMin: number, zMax: number, seedInit: number) => {
      const positions = new Float32Array(count * 3);
      let seed = seedInit;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        positions[i3] = (rand() - 0.5) * 14;
        positions[i3 + 1] = -2.2 + rand() * 5.8;
        positions[i3 + 2] = zMin + rand() * (zMax - zMin);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      return g;
    };

    return {
      nearGeom: buildPositions(24, 0.5, 3.6, 41201),
      farGeom: buildPositions(40, -5.5, -1.2, 88177),
      nearTex: createSoftBokehTexture(0.28),
      farTex: createSoftBokehTexture(0.5),
    };
  }, []);

  useEffect(() => {
    if (gridRef.current) {
      const mats = Array.isArray(gridRef.current.material)
        ? gridRef.current.material
        : [gridRef.current.material];
      for (const m of mats) {
        m.transparent = true;
        m.opacity = 0.08;
        m.depthWrite = false;
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      nearGeom.dispose();
      farGeom.dispose();
      nearTex?.dispose();
      farTex?.dispose();
    };
  }, [nearGeom, farGeom, nearTex, farTex]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (nearDustRef.current) {
      nearDustRef.current.rotation.y += delta * 0.004;
      nearDustRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.08;
      nearDustRef.current.position.x = THREE.MathUtils.lerp(
        nearDustRef.current.position.x,
        state.pointer.x * 0.14,
        0.025,
      );
    }
    if (farDustRef.current) {
      farDustRef.current.rotation.y -= delta * 0.003;
      farDustRef.current.position.y = Math.cos(state.clock.elapsedTime * 0.18) * 0.06;
    }
  });

  return (
    <>
      <fog attach="fog" args={['#07080c', 11.5, 25]} />

      {/* Precision Hardware Studio Softbox Lightformers (Zero External HDRI Fetches) */}
      <Environment resolution={256} frames={1} environmentIntensity={1.4}>
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#ffffff"
          position={[0, 7, 2.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[11, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#dbeafe"
          position={[-6.5, 2.4, -1.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[2.6, 8.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#fef3c7"
          position={[6.5, 1.2, 3.2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[2.4, 6.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.05}
          color="#e2e8f0"
          position={[0, 2.5, 6.5]}
          rotation={[0, Math.PI, 0]}
          scale={[9, 1.4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.32} />
      <hemisphereLight args={['#cbd5e1', '#1e293b', 0.6]} />
      <spotLight
        position={[treeOffsetX, 7.8, 2.0]}
        angle={0.72}
        penumbra={0.92}
        intensity={28}
        distance={22}
        decay={1.6}
        color="#eef2ff"
      />
      <directionalLight position={[4.8, 5.2, 4.8]} intensity={1.15} color="#f8fafc" />
      <directionalLight position={[-5.0, 2.6, 5.0]} intensity={0.85} color="#cbd5e1" />
      <directionalLight position={[0.0, 1.6, -5.5]} intensity={0.95} color="#cbd5e1" />

      {/* Faint Fading Studio Grid & Reflective Dark Floor Plane (y = -2.8, opacity = 0.08) */}
      <mesh position={[0, FLOOR_Y - 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[20, 64]} />
        <meshStandardMaterial
          color="#080b13"
          roughness={0.22}
          metalness={0.82}
          envMapIntensity={0.85}
          transparent
          opacity={0.78}
        />
      </mesh>
      <gridHelper
        ref={gridRef}
        args={[28, 30, '#94a3b8', '#64748b']}
        position={[0, FLOOR_Y, 0]}
      />

      {/* Projected Soft Ambient Floor Shadows Aligned Under Tree */}
      {shadowTexture && (
        <group position={[treeOffsetX, 0, 0]}>
          <mesh
            position={[pillar.rootPosition[0], FLOOR_Y + 0.006, pillar.rootPosition[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[1.8, 1.8]} />
            <meshBasicMaterial
              map={shadowTexture}
              transparent
              opacity={0.4}
              depthWrite={false}
            />
          </mesh>
          {pillar.branches.map((branch) => {
            const heightRatio = Math.max(0.4, 1 - (branch.position[1] - FLOOR_Y) * 0.11);
            const size = 1.0 + (branch.position[1] - FLOOR_Y) * 0.1;
            return (
              <mesh
                key={`shadow-${branch.id}`}
                position={[branch.position[0], FLOOR_Y + 0.006, branch.position[2]]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[size, size]} />
                <meshBasicMaterial
                  map={shadowTexture}
                  transparent
                  opacity={0.36 * heightRatio}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Slow DOF-Blurred Dust Motes */}
      <points ref={farDustRef} geometry={farGeom}>
        <pointsMaterial
          size={0.14}
          map={farTex ?? undefined}
          color="#cbd5e1"
          transparent
          opacity={0.16}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <points ref={nearDustRef} geometry={nearGeom}>
        <pointsMaterial
          size={0.26}
          map={nearTex ?? undefined}
          color="#e2e8f0"
          transparent
          opacity={0.1}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </>
  );
}

interface FiberBranchNodeProps {
  pillar: SkillTreePillar;
  branch: SkillBranchNode;
  index: number;
  selectedBranchId: string | null;
  hoveredId: string | null;
  isClosing: boolean;
  reducedMotion: boolean;
  prismGeometry: THREE.BufferGeometry;
  prismEdgesGeometry: THREE.BufferGeometry;
  growthTimeRef: React.MutableRefObject<number>;
  retractTimeRef: React.MutableRefObject<number>;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function FiberBranchNode({
  pillar,
  branch,
  index,
  selectedBranchId,
  hoveredId,
  isClosing,
  reducedMotion,
  prismGeometry,
  prismEdgesGeometry,
  growthTimeRef,
  retractTimeRef,
  onHover,
  onSelect,
}: FiberBranchNodeProps) {
  const isSelected = selectedBranchId === branch.id;
  const hasSelection = selectedBranchId !== null;
  const isDimmed = hasSelection && !isSelected;
  const isHovered = hoveredId === branch.id;
  const isEmphasized = isSelected || isHovered;

  const [labelVisible, setLabelVisible] = useState(reducedMotion);
  const labelTriggeredRef = useRef(reducedMotion);

  const splineMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const haloSplineMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pulseHeadRef = useRef<THREE.Mesh | null>(null);
  const pulseHeadMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const trailRefs = useRef<Array<THREE.Mesh | null>>([]);
  const trailMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const nodeGroupRef = useRef<THREE.Group | null>(null);
  const prismSpinRef = useRef<THREE.Group | null>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const { curve, splineGeom } = useMemo(() => {
    const c = buildFiberCurve(pillar.rootPosition, branch);
    const sg = new THREE.TubeGeometry(c, TUBULAR_SEGMENTS, 0.012, RADIAL_SEGMENTS, false);
    if (!reducedMotion) {
      sg.setDrawRange(0, 0);
    }
    return { curve: c, splineGeom: sg };
  }, [pillar.rootPosition, branch, reducedMotion]);

  useEffect(() => {
    return () => {
      splineGeom.dispose();
    };
  }, [splineGeom]);

  useEffect(() => {
    labelTriggeredRef.current = reducedMotion;
  }, [pillar.id, branch.id, reducedMotion]);

  useFrame((state, delta) => {
    const elapsed = growthTimeRef.current;
    const startSec = ROOT_FADE_SEC * 0.55 + index * BRANCH_STAGGER_SEC;

    let branchProgress = 1;
    let nodeReveal = 1;

    if (isClosing) {
      const retractU = Math.min(1, retractTimeRef.current / RETRACT_SEC);
      branchProgress = 1 - cubicEaseOut(retractU);
      nodeReveal = Math.max(0, 1 - retractU * 1.4);
      if (labelTriggeredRef.current && retractU > 0.18) {
        labelTriggeredRef.current = false;
        setLabelVisible(false);
      }
    } else if (!reducedMotion) {
      const rawU = (elapsed - startSec) / BRANCH_DRAW_SEC;
      branchProgress = cubicEaseOut(rawU);
      const nodeElapsed = Math.max(0, elapsed - (startSec + BRANCH_DRAW_SEC * 0.84));
      nodeReveal = cubicEaseOut(Math.min(1, nodeElapsed / 0.28));

      if (!labelTriggeredRef.current && branchProgress >= 0.92) {
        labelTriggeredRef.current = true;
        setLabelVisible(true);
      }
    }

    const segs = Math.floor(branchProgress * TUBULAR_SEGMENTS);
    const drawCount = Math.max(0, Math.min(FULL_DRAW_COUNT, segs * RADIAL_SEGMENTS * 6));
    splineGeom.setDrawRange(0, drawCount);

    if (splineMatRef.current) {
      const targetOpacity = isClosing
        ? branchProgress * 0.35
        : isSelected
          ? 0.92
          : isHovered
            ? 0.8
            : isDimmed
              ? 0.14
              : 0.4;
      splineMatRef.current.opacity = THREE.MathUtils.lerp(
        splineMatRef.current.opacity,
        targetOpacity,
        0.16,
      );
    }

    if (haloSplineMatRef.current) {
      const haloOpacity = isClosing
        ? 0
        : isSelected
          ? 0.24
          : isHovered
            ? 0.16
            : 0;
      haloSplineMatRef.current.opacity = THREE.MathUtils.lerp(
        haloSplineMatRef.current.opacity,
        haloOpacity,
        0.16,
      );
    }

    // Crisp laser-focused light pulse with short fading photon trail
    const activePulse = branchProgress >= 0.98 && !isClosing && !reducedMotion;
    if (pulseHeadRef.current && pulseHeadMatRef.current) {
      pulseHeadRef.current.visible = activePulse;
      if (activePulse) {
        const speed = isSelected ? 0.44 : isHovered ? 0.36 : 0.24;
        const baseU = (state.clock.elapsedTime * speed + index * 0.19) % 1;
        curve.getPointAt(baseU, _packetPos);
        pulseHeadRef.current.position.copy(_packetPos);
        const fadeEdge = Math.sin(baseU * Math.PI);
        pulseHeadMatRef.current.opacity =
          fadeEdge * (isEmphasized ? 1 : isDimmed ? 0.22 : 0.78);
        pulseHeadRef.current.scale.setScalar(isSelected ? 1.28 : isHovered ? 1.15 : 0.95);

        for (let k = 0; k < PULSE_TRAIL_STEPS; k += 1) {
          const trailMesh = trailRefs.current[k];
          const trailMat = trailMatRefs.current[k];
          if (!trailMesh || !trailMat) continue;
          const trailU = baseU - (k + 1) * 0.017;
          if (trailU <= 0.01) {
            trailMesh.visible = false;
            continue;
          }
          trailMesh.visible = true;
          curve.getPointAt(trailU, _packetPos);
          trailMesh.position.copy(_packetPos);
          const falloff = 1 - (k + 1) / (PULSE_TRAIL_STEPS + 1);
          trailMesh.scale.setScalar((isEmphasized ? 1.1 : 0.85) * falloff);
          trailMat.opacity =
            Math.sin(trailU * Math.PI) *
            falloff *
            (isEmphasized ? 0.65 : isDimmed ? 0.1 : 0.42);
        }
      } else {
        for (let k = 0; k < PULSE_TRAIL_STEPS; k += 1) {
          const tm = trailRefs.current[k];
          if (tm) tm.visible = false;
        }
      }
    }

    // Smooth scale + floating obsidian-glass octahedron rotation
    if (nodeGroupRef.current) {
      const focusScale = isSelected ? 1.16 : isHovered ? 1.08 : isDimmed ? 0.9 : 1;
      const finalScale = Math.max(0.0001, nodeReveal * focusScale);
      nodeGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(nodeGroupRef.current.scale.x, finalScale, 0.16),
      );
      nodeGroupRef.current.position.set(branch.position[0], branch.position[1], branch.position[2]);
    }

    if (prismSpinRef.current) {
      const bobY = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.15 + index * 1.3) * 0.016;
      prismSpinRef.current.position.y = bobY;
      if (!reducedMotion) {
        prismSpinRef.current.rotation.y += delta * (isEmphasized ? 0.5 : 0.16);
      }
    }

    if (coreMatRef.current) {
      const targetEmissive = isSelected ? 1.85 : isHovered ? 1.2 : 0.28;
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetEmissive,
        0.16,
      );
    }

    if (glassMatRef.current) {
      const targetGlassOpacity = isDimmed ? 0.5 : 1;
      glassMatRef.current.opacity = THREE.MathUtils.lerp(
        glassMatRef.current.opacity,
        targetGlassOpacity,
        0.16,
      );
    }
  });

  const wrapClass = `tree-telemetry-wrap child${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}${isDimmed ? ' dimmed' : ''}`;
  return (
    <group>
      {/* Smooth 64-segment CubicBezier fiber-optic spline anchored at bottom crystal apex */}
      <mesh geometry={splineGeom}>
        <meshBasicMaterial
          ref={splineMatRef}
          color={isEmphasized ? '#f8fafc' : '#94a3b8'}
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Subtle coaxial optical sheath on hover or selection */}
      <mesh geometry={splineGeom} scale={1.003}>
        <meshBasicMaterial
          ref={haloSplineMatRef}
          color="#e2e8f0"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Crisp optical light pulse + 5-step tapering photon trail */}
      <mesh ref={pulseHeadRef} visible={false}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshBasicMaterial
          ref={pulseHeadMatRef}
          color="#ffffff"
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {Array.from({ length: PULSE_TRAIL_STEPS }).map((_, idx) => (
        <mesh
          key={`trail-${branch.id}-${idx}`}
          ref={(el) => {
            trailRefs.current[idx] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[0.017, 8, 8]} />
          <meshBasicMaterial
            ref={(el) => {
              trailMatRefs.current[idx] = el;
            }}
            color="#e2e8f0"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}

      {/* Floating Faceted Obsidian-Glass Octahedron Prism (Zero Keycap/Base Discs) */}
      <group
        ref={nodeGroupRef}
        position={branch.position}
        scale={reducedMotion ? 1 : 0.0001}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(branch.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(branch.id);
          if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(null);
          if (typeof document !== 'undefined') document.body.style.cursor = '';
        }}
      >
        <mesh visible={false}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshBasicMaterial />
        </mesh>

        {/* Slowly Rotating Faceted Obsidian-Glass Prism + Subtle Silver EdgesGeometry Rim */}
        <group ref={prismSpinRef}>
          {/* Inner Faceted Optical Crystal Core */}
          <mesh>
            <octahedronGeometry args={[0.072, 0]} />
            <meshStandardMaterial
              ref={coreMatRef}
              color="#f8f6f1"
              emissive={isSelected ? '#fff5e4' : '#e2e8f0'}
              emissiveIntensity={0.28}
              roughness={0.14}
              metalness={0.25}
            />
          </mesh>

          {isEmphasized && (
            <pointLight
              position={[0, 0.04, 0]}
              intensity={isSelected ? 2.2 : 1.15}
              distance={2.4}
              color={isSelected ? '#fff4e0' : '#e2e8f0'}
            />
          )}

          <mesh geometry={prismGeometry}>
            <meshPhysicalMaterial
              ref={glassMatRef}
              color="#222d42"
              metalness={0.32}
              roughness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.04}
              transmission={0.34}
              thickness={0.55}
              ior={1.62}
              envMapIntensity={2.9}
              transparent
              opacity={1}
            />
          </mesh>

          <lineSegments geometry={prismEdgesGeometry}>
            <lineBasicMaterial
              color={isEmphasized ? '#f8fafc' : '#94a3b8'}
              transparent
              opacity={isEmphasized ? 0.82 : 0.35}
            />
          </lineSegments>
        </group>

        {/* Editorial Telemetry Label Cleanly Offset Below Mesh via 12px Vertical Hairline */}
        {labelVisible && !isClosing && (
          <Html position={[0, -0.24, 0]} zIndexRange={[8, 1]}>
            <div className={wrapClass}>
              <span className="tree-telemetry-stem" aria-hidden="true" />
              <button
                type="button"
                className={`tree-telemetry-label${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}${isDimmed ? ' dimmed' : ''}`}
                onMouseEnter={() => onHover(branch.id)}
                onMouseLeave={() => onHover(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(branch.id);
                }}
              >
                <span className="tree-telemetry-cat">{branch.category}</span>
                <span className="tree-telemetry-title">{branch.name}</span>
              </button>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

interface TreeSidekickCompanionsProps {
  pillar: SkillTreePillar;
  selectedBranch: SkillBranchNode | null;
  hoveredBranchId: string | null;
  treeOffsetX: number;
  isClosing: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  growthTimeRef: React.MutableRefObject<number>;
  retractTimeRef: React.MutableRefObject<number>;
}

function TreeSidekickCompanions({
  pillar,
  selectedBranch,
  hoveredBranchId,
  treeOffsetX,
  isClosing,
  isMobile,
  reducedMotion,
  growthTimeRef,
  retractTimeRef,
}: TreeSidekickCompanionsProps) {
  const duoRef = useRef<THREE.Group | null>(null);
  const padRef = useRef<THREE.Mesh | null>(null);

  const hoveredBranch = useMemo(
    () => pillar.branches.find((b) => b.id === hoveredBranchId) ?? null,
    [pillar, hoveredBranchId],
  );

  const focusNode = selectedBranch ?? hoveredBranch;
  const targetPos: [number, number, number] = selectedBranch
    ? [
        selectedBranch.position[0] + treeOffsetX - (isMobile ? 0.92 : 1.15),
        Math.max(FLOOR_Y, selectedBranch.position[1] - 0.72),
        selectedBranch.position[2] - 0.18,
      ]
    : isMobile
      ? [-1.45, FLOOR_Y, 1.85]
      : [-3.12, FLOOR_Y, 1.38];

  const duoScale = selectedBranch ? (isMobile ? 0.66 : 0.76) : isMobile ? 0.74 : 1.08;
  const isElevated = targetPos[1] > FLOOR_Y + 0.15;

  const lookPos: [number, number, number] = focusNode
    ? [focusNode.position[0] + treeOffsetX, focusNode.position[1], focusNode.position[2]]
    : [pillar.rootPosition[0] + treeOffsetX, pillar.rootPosition[1], pillar.rootPosition[2]];

  const pointVector: [number, number, number] = focusNode
    ? [
        lookPos[0] - targetPos[0],
        lookPos[1] - targetPos[1],
        lookPos[2] - targetPos[2],
      ]
    : [0.85, 0.35, 1.25];

  const catReaction: CompanionReaction = isClosing
    ? 'wave'
    : selectedBranch
      ? 'point'
      : hoveredBranch
        ? 'curious'
        : 'wave';

  const mouseReaction: CompanionReaction = isClosing
    ? 'wave'
    : selectedBranch
      ? 'cheer'
      : hoveredBranch
        ? 'point'
        : 'cheer';

  useFrame((_, delta) => {
    if (!duoRef.current) return;
    const elapsed = growthTimeRef.current;
    const reveal = reducedMotion
      ? 1
      : isClosing
        ? Math.max(0, 1 - retractTimeRef.current / RETRACT_SEC)
        : cubicEaseOut(Math.max(0, elapsed - 0.12) / 0.42);

    const alpha = reducedMotion ? 1 : Math.min(1, delta * 5.2);
    duoRef.current.position.x = THREE.MathUtils.lerp(duoRef.current.position.x, targetPos[0], alpha);
    duoRef.current.position.y = THREE.MathUtils.lerp(duoRef.current.position.y, targetPos[1], alpha);
    duoRef.current.position.z = THREE.MathUtils.lerp(duoRef.current.position.z, targetPos[2], alpha);
    duoRef.current.scale.setScalar(
      THREE.MathUtils.lerp(duoRef.current.scale.x, Math.max(0.0001, reveal * duoScale), 0.16),
    );
    if (padRef.current) {
      padRef.current.visible = isElevated;
    }
  });

  return (
    <group
      ref={duoRef}
      position={targetPos}
      scale={reducedMotion ? duoScale : 0.0001}
    >
      {/* Slim dark-titanium studio plinth pad shown when companions glide up beside upper nodes */}
      <mesh ref={padRef} position={[0.04, -0.024, 0.04]} visible={false}>
        <cylinderGeometry args={[0.74, 0.8, 0.042, 28]} />
        <meshStandardMaterial
          color="#1e2636"
          metalness={0.85}
          roughness={0.22}
          envMapIntensity={1.6}
        />
      </mesh>
      <pointLight position={[0.15, 1.65, 1.35]} intensity={1.7} distance={4.5} color="#f8fafc" />
      <CatCharacter3D
        position={[-0.36, 0, -0.06]}
        scale={0.95}
        reaction={catReaction}
        pointVector={pointVector}
        reducedMotion={reducedMotion}
      />
      <MouseCharacter3D
        position={[0.38, 0, 0.14]}
        scale={0.92}
        reaction={mouseReaction}
        pointVector={pointVector}
        showCheese={Boolean(selectedBranch || hoveredBranch)}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

interface TreeSceneContentProps {
  pillar: SkillTreePillar;
  selectedBranchId: string | null;
  hoveredBranchId: string | null;
  isClosing: boolean;
  companionsEnabled: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  onHoverBranch: (branchId: string | null) => void;
  onSelectBranch: (branchId: string | null) => void;
  onRetractComplete: () => void;
  onTick: (freq?: number) => void;
}

function TreeSceneContent({
  pillar,
  selectedBranchId,
  hoveredBranchId,
  isClosing,
  companionsEnabled,
  isMobile,
  reducedMotion,
  onHoverBranch,
  onSelectBranch,
  onRetractComplete,
  onTick,
}: TreeSceneContentProps) {
  const { camera } = useThree();
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const rigGroupRef = useRef<THREE.Group | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rootCrystalSpinRef = useRef<THREE.Group | null>(null);
  const rootCoreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const [rootLabelVisible, setRootLabelVisible] = useState(reducedMotion);
  const rootLabelTriggeredRef = useRef(reducedMotion);

  const growthTimeRef = useRef(0);
  const retractTimeRef = useRef(0);
  const growthStartMsRef = useRef(0);
  const closeStartMsRef = useRef(0);
  const retractDoneRef = useRef(false);
  const focusLerpActiveRef = useRef(true);
  const userDraggingRef = useRef(false);

  const treeOffsetX = isMobile ? 0 : 0.88;

  const {
    rootGeometry,
    rootEdgesGeometry,
    prismGeometry,
    prismEdgesGeometry,
    shadowTexture,
  } = useMemo(() => {
    const rGeom = new THREE.OctahedronGeometry(0.46, 0);
    rGeom.scale(0.84, 1.22, 0.84);
    const rEdges = new THREE.EdgesGeometry(rGeom, 1);

    const pGeom = new THREE.OctahedronGeometry(0.24, 0);
    pGeom.scale(1.06, 0.86, 1.06);
    const pEdges = new THREE.EdgesGeometry(pGeom, 1);

    return {
      rootGeometry: rGeom,
      rootEdgesGeometry: rEdges,
      prismGeometry: pGeom,
      prismEdgesGeometry: pEdges,
      shadowTexture: createAmbientShadowTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      rootGeometry.dispose();
      rootEdgesGeometry.dispose();
      prismGeometry.dispose();
      prismEdgesGeometry.dispose();
      shadowTexture?.dispose();
    };
  }, [rootGeometry, rootEdgesGeometry, prismGeometry, prismEdgesGeometry, shadowTexture]);

  const selectedBranch = useMemo(
    () => pillar.branches.find((b) => b.id === selectedBranchId) ?? null,
    [pillar, selectedBranchId],
  );

  useEffect(() => {
    growthStartMsRef.current = performance.now();
    growthTimeRef.current = 0;
    retractTimeRef.current = 0;
    retractDoneRef.current = false;
    focusLerpActiveRef.current = true;
  }, [pillar.id]);

  useEffect(() => {
    focusLerpActiveRef.current = true;
  }, [selectedBranchId, isMobile]);

  useEffect(() => {
    if (!isClosing) return;
    closeStartMsRef.current = performance.now();
    retractTimeRef.current = 0;
    retractDoneRef.current = false;
    if (reducedMotion) {
      retractDoneRef.current = true;
      onRetractComplete();
      return;
    }
    const failsafe = window.setTimeout(() => {
      if (!retractDoneRef.current) {
        retractDoneRef.current = true;
        onRetractComplete();
      }
    }, Math.round(RETRACT_SEC * 1000) + 90);
    return () => window.clearTimeout(failsafe);
  }, [isClosing, reducedMotion, onRetractComplete]);

  useFrame((state, delta) => {
    const now = performance.now();
    if (isClosing) {
      if (!closeStartMsRef.current) closeStartMsRef.current = now;
      retractTimeRef.current = (now - closeStartMsRef.current) / 1000;
      if (!retractDoneRef.current && retractTimeRef.current >= RETRACT_SEC) {
        retractDoneRef.current = true;
        onRetractComplete();
      }
    } else {
      if (!growthStartMsRef.current) growthStartMsRef.current = now;
      growthTimeRef.current = (now - growthStartMsRef.current) / 1000;
    }

    const rootU = reducedMotion
      ? 1
      : isClosing
        ? Math.max(0, 1 - retractTimeRef.current / RETRACT_SEC)
        : cubicEaseOut(growthTimeRef.current / ROOT_FADE_SEC);

    if (!rootLabelTriggeredRef.current && rootU >= 0.78 && !isClosing) {
      rootLabelTriggeredRef.current = true;
      setRootLabelVisible(true);
    }

    if (rootGroupRef.current) {
      rootGroupRef.current.scale.setScalar(Math.max(0.0001, rootU));
      const floatY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.85) * 0.018;
      rootGroupRef.current.position.set(
        pillar.rootPosition[0],
        pillar.rootPosition[1] + floatY,
        pillar.rootPosition[2],
      );
    }

    if (rootCrystalSpinRef.current && !reducedMotion) {
      rootCrystalSpinRef.current.rotation.y += delta * 0.22;
    }

    if (rootCoreMatRef.current) {
      const targetRootGlow = selectedBranchId === null ? 1.5 : 0.4;
      rootCoreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        rootCoreMatRef.current.emissiveIntensity,
        targetRootGlow,
        0.1,
      );
    }

    if (rigGroupRef.current) {
      rigGroupRef.current.position.x = treeOffsetX;
      if (!reducedMotion) {
        const targetRotY = state.pointer.x * 0.055;
        const targetRotX = -state.pointer.y * 0.032;
        rigGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          rigGroupRef.current.rotation.y,
          targetRotY,
          0.045,
        );
        rigGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          rigGroupRef.current.rotation.x,
          targetRotX,
          0.045,
        );
      }
    }

    if (selectedBranch) {
      const worldX = selectedBranch.position[0] + treeOffsetX;
      const worldY = selectedBranch.position[1];
      const worldZ = selectedBranch.position[2];
      if (isMobile) {
        _camTargetPos.set(worldX * 0.72, worldY + 0.34, worldZ + 5.6);
        _camLookTarget.set(worldX, worldY - 0.14, worldZ);
      } else {
        // Position selected prism inside the open center-left band between sidebar and drawer
        _camTargetPos.set(worldX + 0.48, worldY + 0.3, worldZ + 4.35);
        _camLookTarget.set(worldX + 0.48, worldY - 0.12, worldZ);
      }
    } else if (isMobile) {
      _camTargetPos.set(0.15, 0.72, 10.2);
      _camLookTarget.set(0, -0.25, 0.0);
    } else {
      _camTargetPos.set(0.0, 0.52, 9.05);
      _camLookTarget.set(0.0, -0.32, 0.0);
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
      if (camera.position.distanceTo(_camTargetPos) < 0.02) {
        focusLerpActiveRef.current = false;
      }
    }
  });

  const handleSelectBranch = useCallback(
    (id: string) => {
      onTick(620);
      onSelectBranch(selectedBranchId === id ? null : id);
    },
    [onSelectBranch, onTick, selectedBranchId],
  );

  return (
    <>
      <StudioAtmosphere
        pillar={pillar}
        treeOffsetX={treeOffsetX}
        shadowTexture={shadowTexture}
        reducedMotion={reducedMotion}
      />

      <group ref={rigGroupRef} position={[treeOffsetX, 0, 0]}>
        {/* Root Node — Slowly Rotating Faceted Obsidian-Glass Octahedron + Subtle Silver Edges */}
        <group
          ref={rootGroupRef}
          position={pillar.rootPosition}
          scale={reducedMotion ? 1 : 0.0001}
          onClick={(e) => {
            e.stopPropagation();
            onTick(560);
            onSelectBranch(null);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            if (typeof document !== 'undefined') document.body.style.cursor = '';
          }}
        >
          <group ref={rootCrystalSpinRef}>
            {/* Subtle Warm-White Optical Core Crystal */}
            <mesh>
              <octahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial
                ref={rootCoreMatRef}
                color="#fff8eb"
                emissive="#f7ebd2"
                emissiveIntensity={1.5}
                roughness={0.14}
                metalness={0.15}
              />
            </mesh>
            <pointLight
              position={[0, 0.05, 0]}
              intensity={selectedBranchId === null ? 1.6 : 0.7}
              distance={2.8}
              color="#fff4e0"
            />

            {/* Faceted Dark-Obsidian Crystal Prism */}
            <mesh geometry={rootGeometry}>
              <meshPhysicalMaterial
                color="#161d2b"
                metalness={0.3}
                roughness={0.1}
                clearcoat={1}
                clearcoatRoughness={0.05}
                transmission={0.38}
                thickness={0.9}
                ior={1.68}
                envMapIntensity={2.6}
              />
            </mesh>

            {/* Thin Brushed-Silver Rim Wireframe Accent (#94a3b8 @ 0.35) */}
            <lineSegments geometry={rootEdgesGeometry}>
              <lineBasicMaterial
                color={selectedBranchId === null ? '#cbd5e1' : '#94a3b8'}
                transparent
                opacity={selectedBranchId === null ? 0.55 : 0.35}
              />
            </lineSegments>
          </group>

          {/* Root Label Cleanly High Above Crystal Apex (y + 1.1) with 12px Hairline */}
          {rootLabelVisible && !isClosing && (
            <Html position={[0, 1.1, 0]} zIndexRange={[10, 2]}>
              <div className={`tree-telemetry-wrap root${selectedBranchId === null ? ' active' : ''}`}>
                <button
                  type="button"
                  className={`tree-telemetry-label root${selectedBranchId === null ? ' active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTick(560);
                    onSelectBranch(null);
                  }}
                >
                  <span className="tree-telemetry-cat">{pillar.category}</span>
                  <span className="tree-telemetry-title">{pillar.name}</span>
                </button>
                <span className="tree-telemetry-stem" aria-hidden="true" />
              </div>
            </Html>
          )}
        </group>

        {pillar.branches.map((branch, idx) => (
          <FiberBranchNode
            key={`${pillar.id}-${branch.id}-${reducedMotion ? 'rm' : 'anim'}`}
            pillar={pillar}
            branch={branch}
            index={idx}
            selectedBranchId={selectedBranchId}
            hoveredId={hoveredBranchId}
            isClosing={isClosing}
            reducedMotion={reducedMotion}
            prismGeometry={prismGeometry}
            prismEdgesGeometry={prismEdgesGeometry}
            growthTimeRef={growthTimeRef}
            retractTimeRef={retractTimeRef}
            onHover={onHoverBranch}
            onSelect={handleSelectBranch}
          />
        ))}
      </group>

      {companionsEnabled && (
        <TreeSidekickCompanions
          pillar={pillar}
          selectedBranch={selectedBranch}
          hoveredBranchId={hoveredBranchId}
          treeOffsetX={treeOffsetX}
          isClosing={isClosing}
          isMobile={isMobile}
          reducedMotion={reducedMotion}
          growthTimeRef={growthTimeRef}
          retractTimeRef={retractTimeRef}
        />
      )}

      <OrbitControls
        ref={(inst) => {
          controlsRef.current = inst as unknown as {
            target: THREE.Vector3;
            update: () => void;
          } | null;
        }}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.5}
        minPolarAngle={Math.PI * 0.25}
        maxPolarAngle={Math.PI * 0.65}
        onStart={() => {
          userDraggingRef.current = true;
          focusLerpActiveRef.current = false;
        }}
        onEnd={() => {
          userDraggingRef.current = false;
        }}
      />
    </>
  );
}

interface ProofOfWorkDrawerProps {
  pillar: SkillTreePillar;
  branch: SkillBranchNode;
  onTriggerAction: (action: TreeActionLink) => void;
  onClose: () => void;
  isMobile: boolean;
}

function ProofOfWorkDrawer({
  pillar,
  branch,
  onTriggerAction,
  onClose,
  isMobile,
}: ProofOfWorkDrawerProps) {
  return (
    <motion.aside
      key={`${pillar.id}-${branch.id}`}
      initial={isMobile ? { opacity: 0, y: 16 } : { opacity: 0, x: 28 }}
      animate={isMobile ? { opacity: 1, y: 0 } : { opacity: 1, x: 0 }}
      exit={isMobile ? { opacity: 0, y: 12 } : { opacity: 0, x: 24 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className={`tree-proof-drawer${isMobile ? ' mobile' : ''}`}
      aria-label={`${branch.name} proof of work`}
    >
      <div className="tree-drawer-head">
        <div>
          <span className="tree-drawer-kicker">
            {pillar.name} · {branch.category}
          </span>
          <h4 className="tree-drawer-title">{branch.evidenceTitle}</h4>
          <span className="tree-drawer-role">{branch.role}</span>
        </div>
        <button
          type="button"
          className="tree-drawer-close"
          onClick={onClose}
          aria-label="Close proof-of-work drawer"
          title="Return to overview"
        >
          ×
        </button>
      </div>

      <div className="tree-drawer-section">
        <div className="tree-drawer-label">Shipped Projects</div>
        <div className="tree-drawer-projects">
          {branch.projectsBuilt.map((proj) => (
            <div key={proj.name} className="tree-drawer-project">
              <strong>{proj.name}</strong>
              <p>{proj.description}</p>
            </div>
          ))}
        </div>
      </div>

      {branch.achievements && branch.achievements.length > 0 && (
        <div className="tree-drawer-section">
          <div className="tree-drawer-label">Verified Certificates &amp; Milestones</div>
          <div className="tree-drawer-badges">
            {branch.achievements.map((ach) => (
              <span key={ach} className="tree-drawer-badge">
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  aria-hidden="true"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                {ach}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="tree-drawer-actions">
        {branch.actions.map((action) => (
          <button
            key={`${branch.id}-${action.label}`}
            type="button"
            className="tree-drawer-btn"
            onClick={() => onTriggerAction(action)}
          >
            <span>{action.label}</span>
            <span aria-hidden="true">{action.kind === 'external' ? '↗' : '→'}</span>
          </button>
        ))}
      </div>
    </motion.aside>
  );
}

export function CapabilityTree3D({
  pillar,
  selectedBranchId,
  isClosing,
  companionsEnabled = true,
  onSelectBranch,
  onCollapse,
  onRetractComplete,
  onTriggerAction,
  onTick,
}: CapabilityTree3DProps) {
  const isMobile = useMediaQuery('(max-width: 767px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [hoveredState, setHoveredState] = useState<{
    pillarId: string;
    branchId: string | null;
  }>({ pillarId: pillar.id, branchId: null });

  const hoveredBranchId =
    hoveredState.pillarId === pillar.id ? hoveredState.branchId : null;

  const setHoveredBranchId = useCallback(
    (next: string | null | ((cur: string | null) => string | null)) => {
      setHoveredState((prev) => {
        const currentBranch = prev.pillarId === pillar.id ? prev.branchId : null;
        const resolved = typeof next === 'function' ? next(currentBranch) : next;
        return { pillarId: pillar.id, branchId: resolved };
      });
    },
    [pillar.id],
  );

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') document.body.style.cursor = '';
    };
  }, []);

  const activeBranch = useMemo(
    () => pillar.branches.find((b) => b.id === selectedBranchId) ?? null,
    [pillar, selectedBranchId],
  );

  const fallbackUi = (
    <div className="tree-fallback-shell">
      <div className="tree-fallback-grid">
        {pillar.branches.map((branch) => {
          const isSelected = selectedBranchId === branch.id;
          return (
            <button
              key={branch.id}
              type="button"
              className={`tree-node-card${isSelected ? ' active' : ''}`}
              onClick={() => {
                onTick(600);
                onSelectBranch(branch.id);
              }}
            >
              <div className="tree-node-top">
                <strong>{branch.name}</strong>
                <span className="tree-telemetry-cat">{branch.category}</span>
              </div>
              <span className="tree-node-role">{branch.role}</span>
            </button>
          );
        })}
      </div>
      {activeBranch && (
        <ProofOfWorkDrawer
          pillar={pillar}
          branch={activeBranch}
          onTriggerAction={onTriggerAction}
          onClose={() => onSelectBranch(null)}
          isMobile
        />
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={`tree-obsidian-viewport${isMobile ? ' is-mobile' : ''}`}>
        {/* Top-Left Minimal Vertical Node Index + Top-Right Stage Controls (top-5 right-5 clearance) */}
        <div className="tree-stage-chrome top-5 left-5 right-5">
          <nav className="tree-stage-index" aria-label={`${pillar.name} node index`}>
            <div className="tree-index-head">
              <span className="tree-index-kicker">{pillar.category}</span>
              <strong>{pillar.name}</strong>
            </div>
            <div className="tree-index-list">
              <button
                type="button"
                className={`tree-index-item${selectedBranchId === null ? ' active' : ''}`}
                onMouseEnter={() => setHoveredBranchId(null)}
                onClick={() => {
                  onTick(540);
                  onSelectBranch(null);
                }}
              >
                <span className="tree-index-num">00</span>
                <span>Overview</span>
              </button>
              {pillar.branches.map((branch, idx) => {
                const active = selectedBranchId === branch.id;
                const hovered = hoveredBranchId === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    className={`tree-index-item${active ? ' active' : ''}${hovered ? ' hovered' : ''}`}
                    onMouseEnter={() => setHoveredBranchId(branch.id)}
                    onMouseLeave={() => setHoveredBranchId((cur) => (cur === branch.id ? null : cur))}
                    onFocus={() => setHoveredBranchId(branch.id)}
                    onBlur={() => setHoveredBranchId((cur) => (cur === branch.id ? null : cur))}
                    onClick={() => {
                      onTick(600);
                      onSelectBranch(active ? null : branch.id);
                    }}
                  >
                    <span className="tree-index-num">0{idx + 1}</span>
                    <span>{branch.name}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="tree-hud-controls">
            {!isMobile && activeBranch && (
              <button
                type="button"
                className="tree-hud-btn"
                onClick={() => {
                  onTick(540);
                  onSelectBranch(null);
                }}
              >
                Overview
              </button>
            )}
            <button
              type="button"
              className="tree-hud-btn"
              onClick={() => {
                onTick(500);
                onCollapse();
              }}
            >
              Collapse ×
            </button>
          </div>
        </div>

        {/* Volumetric Studio 3D Canvas Container */}
        <div className="tree-canvas-wrap pb-24">
          <WebGLErrorBoundary fallback={fallbackUi}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0.0, 0.52, 9.05], fov: 42, near: 0.1, far: 40 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
              onPointerMissed={() => {
                if (selectedBranchId) {
                  onTick(520);
                  onSelectBranch(null);
                }
              }}
            >
              <TreeSceneContent
                key={pillar.id}
                pillar={pillar}
                selectedBranchId={selectedBranchId}
                hoveredBranchId={hoveredBranchId}
                isClosing={isClosing}
                companionsEnabled={companionsEnabled}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
                onHoverBranch={setHoveredBranchId}
                onSelectBranch={onSelectBranch}
                onRetractComplete={onRetractComplete}
                onTick={onTick}
              />
            </Canvas>
          </WebGLErrorBoundary>

          {/* Desktop Right-Side Slide-In Proof-of-Work Drawer */}
          <AnimatePresence mode="wait">
            {!isMobile && activeBranch && !isClosing && (
              <ProofOfWorkDrawer
                pillar={pillar}
                branch={activeBranch}
                onTriggerAction={onTriggerAction}
                onClose={() => {
                  onTick(540);
                  onSelectBranch(null);
                }}
                isMobile={false}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Mobile Docked Proof-of-Work Drawer Below Canvas */}
        <AnimatePresence mode="wait">
          {isMobile && activeBranch && !isClosing && (
            <div className="tree-mobile-drawer-wrap">
              <ProofOfWorkDrawer
                pillar={pillar}
                branch={activeBranch}
                onTriggerAction={onTriggerAction}
                onClose={() => {
                  onTick(540);
                  onSelectBranch(null);
                }}
                isMobile
              />
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}