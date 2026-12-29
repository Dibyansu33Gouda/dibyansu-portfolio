'use client';

import {
  Edges,
  Environment,
  Grid,
  Html,
  Lightformer,
  OrbitControls,
} from '@react-three/drei';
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
import type {
  SkillBranchNode,
  SkillTreePillar,
  TreeActionLink,
} from '@/data/capability-tree';

const TUBULAR_SEGMENTS = 80;
const RADIAL_SEGMENTS = 10;
const FULL_DRAW_COUNT = TUBULAR_SEGMENTS * RADIAL_SEGMENTS * 6;
const ROOT_FADE_SEC = 0.26;
const BRANCH_STAGGER_SEC = 0.12;
const BRANCH_DRAW_SEC = 0.44;
const RETRACT_SEC = 0.26;
const FLOOR_Y = -1.78;
const PULSE_TRAIL_STEPS = 5;

// Reusable scratch vectors to avoid per-frame allocations inside useFrame
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _packetPos = new THREE.Vector3();

export interface CapabilityTree3DProps {
  pillar: SkillTreePillar;
  selectedBranchId: string | null;
  isClosing: boolean;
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
 * Watertight flat-faceted obsidian crystal monolith geometry (6-sided asymmetric crown + taper)
 * converted to non-indexed normals so every chamfer catches razor-sharp studio specular reflections.
 */
function createRootCrystalGeometry(): THREE.BufferGeometry {
  const sides = 6;
  const ringProfile: Array<[number, number]> = [
    [0.08, -0.34],
    [0.34, -0.1],
    [0.34, 0.14],
    [0.15, 0.41],
  ];

  const verts: number[] = [];
  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const ringPts = (r: number, y: number): Array<[number, number, number]> =>
    Array.from({ length: sides }, (_, i) => {
      const ang = (i / sides) * Math.PI * 2;
      return [Math.cos(ang) * r, y, Math.sin(ang) * r];
    });

  const rings = ringProfile.map(([r, y]) => ringPts(r, y));
  const bottomCenter: [number, number, number] = [0, -0.36, 0];
  const topApex: [number, number, number] = [0, 0.49, 0];

  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    pushTri(bottomCenter, rings[0][i], rings[0][next]);
    for (let r = 0; r < rings.length - 1; r += 1) {
      const r0 = rings[r];
      const r1 = rings[r + 1];
      pushTri(r0[i], r1[i], r1[next]);
      pushTri(r0[i], r1[next], r0[next]);
    }
    pushTri(rings[rings.length - 1][i], topApex, rings[rings.length - 1][next]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Watertight flat-faceted hexagonal beveled glass prism for child hardware nodes.
 */
function createBeveledPrismGeometry(
  radius = 0.235,
  halfBodyH = 0.04,
  bevelH = 0.054,
  bevelInset = 0.064,
  sides = 6,
): THREE.BufferGeometry {
  const ringProfile: Array<[number, number]> = [
    [radius - bevelInset, -(halfBodyH + bevelH)],
    [radius, -halfBodyH],
    [radius, halfBodyH],
    [radius - bevelInset, halfBodyH + bevelH],
  ];

  const verts: number[] = [];
  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    verts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  const rings = ringProfile.map(([r, y]) =>
    Array.from({ length: sides }, (_, i): [number, number, number] => {
      const ang = (i / sides) * Math.PI * 2 + Math.PI / 6;
      return [Math.cos(ang) * r, y, Math.sin(ang) * r];
    }),
  );

  const bot: [number, number, number] = [0, -(halfBodyH + bevelH), 0];
  const top: [number, number, number] = [0, halfBodyH + bevelH, 0];

  for (let i = 0; i < sides; i += 1) {
    const next = (i + 1) % sides;
    pushTri(bot, rings[0][i], rings[0][next]);
    for (let r = 0; r < rings.length - 1; r += 1) {
      const r0 = rings[r];
      const r1 = rings[r + 1];
      pushTri(r0[i], r1[i], r1[next]);
      pushTri(r0[i], r1[next], r0[next]);
    }
    pushTri(rings[rings.length - 1][i], top, rings[rings.length - 1][next]);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geom.computeVertexNormals();
  return geom;
}

/**
 * Anchors fiber splines cleanly from the exact bottom optical coupler of the root monolith
 * down and smoothly up into the bottom center socket of each child titanium/glass artifact.
 */
function buildFiberCurve(
  rootPos: [number, number, number],
  branch: SkillBranchNode,
): THREE.CubicBezierCurve3 {
  const p0 = new THREE.Vector3(rootPos[0], rootPos[1] - 0.36, rootPos[2]);
  const p3 = new THREE.Vector3(
    branch.position[0],
    branch.position[1] - 0.145,
    branch.position[2],
  );
  const p1 = new THREE.Vector3(
    THREE.MathUtils.lerp(p0.x, branch.curveLift[0], 0.56),
    p0.y - 0.56,
    THREE.MathUtils.lerp(p0.z, branch.curveLift[2], 0.45),
  );
  const p2 = new THREE.Vector3(
    p3.x - (p3.x - branch.curveLift[0]) * 0.28,
    p3.y - 0.36,
    p3.z - (p3.z - branch.curveLift[2]) * 0.28,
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
  shadowTexture,
  reducedMotion,
}: {
  pillar: SkillTreePillar;
  shadowTexture: THREE.CanvasTexture | null;
  reducedMotion: boolean;
}) {
  const nearDustRef = useRef<THREE.Points | null>(null);
  const farDustRef = useRef<THREE.Points | null>(null);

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
        positions[i3 + 1] = -1.4 + rand() * 5.2;
        positions[i3 + 2] = zMin + rand() * (zMax - zMin);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      return g;
    };

    return {
      nearGeom: buildPositions(26, 0.5, 3.6, 41201),
      farGeom: buildPositions(42, -5.5, -1.2, 88177),
      nearTex: createSoftBokehTexture(0.32),
      farTex: createSoftBokehTexture(0.55),
    };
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
      <fog attach="fog" args={['#07080c', 11.5, 26]} />

      {/* Precision Hardware Studio Softbox Lightformers (Zero External HDRI Fetches) */}
      <Environment resolution={256} frames={1} environmentIntensity={1.35}>
        <Lightformer
          form="rect"
          intensity={3.1}
          color="#ffffff"
          position={[0, 6.5, 2.2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[11, 2.8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#dbeafe"
          position={[-6.5, 2.4, -1.5]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[2.6, 8.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#fef3c7"
          position={[6.5, 1.2, 3.2]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[2.4, 6.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.95}
          color="#e2e8f0"
          position={[0, 2.5, 6.5]}
          rotation={[0, Math.PI, 0]}
          scale={[9, 1.2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.42}
          color="#475569"
          position={[0, -5, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[9, 5, 1]}
        />
      </Environment>

      <ambientLight intensity={0.28} />
      <spotLight
        position={[0, 7.2, 1.6]}
        angle={0.58}
        penumbra={0.9}
        intensity={26}
        distance={18}
        decay={1.8}
        color="#eef2ff"
      />
      <directionalLight position={[4.5, 5.5, 4.5]} intensity={1.1} color="#f8fafc" />
      <directionalLight position={[-5.2, 3.2, -3.5]} intensity={0.9} color="#bfdbfe" />

      {/* Reflective Matte Studio Floor Plane + Ultra-Faint Fading Perspective Grid */}
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[16, 64]} />
        <meshStandardMaterial
          color="#0b0f18"
          roughness={0.24}
          metalness={0.78}
          envMapIntensity={1.05}
        />
      </mesh>
      <Grid
        position={[0, FLOOR_Y + 0.005, 0]}
        args={[26, 26]}
        cellSize={0.72}
        cellThickness={0.42}
        cellColor="#263248"
        sectionSize={3.6}
        sectionThickness={0.72}
        sectionColor="#465672"
        fadeDistance={16.5}
        fadeStrength={1.85}
        infiniteGrid
      />

      {/* Projected Soft Ambient Floor Shadows Beneath Root & Child Artifacts */}
      {shadowTexture && (
        <group>
          <mesh
            position={[pillar.rootPosition[0], FLOOR_Y + 0.008, pillar.rootPosition[2]]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <planeGeometry args={[1.9, 1.9]} />
            <meshBasicMaterial
              map={shadowTexture}
              transparent
              opacity={0.46}
              depthWrite={false}
            />
          </mesh>
          {pillar.branches.map((branch) => {
            const heightRatio = Math.max(0.45, 1 - (branch.position[1] - FLOOR_Y) * 0.14);
            const size = 1.05 + (branch.position[1] - FLOOR_Y) * 0.12;
            return (
              <mesh
                key={`shadow-${branch.id}`}
                position={[branch.position[0], FLOOR_Y + 0.008, branch.position[2]]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[size, size]} />
                <meshBasicMaterial
                  map={shadowTexture}
                  transparent
                  opacity={0.42 * heightRatio}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Slow DOF-Blurred Floating Dust Motes */}
      <points ref={farDustRef} geometry={farGeom}>
        <pointsMaterial
          size={0.14}
          map={farTex ?? undefined}
          color="#cbd5e1"
          transparent
          opacity={0.18}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <points ref={nearDustRef} geometry={nearGeom}>
        <pointsMaterial
          size={0.28}
          map={nearTex ?? undefined}
          color="#e2e8f0"
          transparent
          opacity={0.11}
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
            ? 0.78
            : isDimmed
              ? 0.14
              : 0.38;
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

    // Smooth scale + gentle floating prism & rotation
    if (nodeGroupRef.current) {
      const focusScale = isSelected ? 1.14 : isHovered ? 1.07 : isDimmed ? 0.9 : 1;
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
      prismSpinRef.current.position.y = 0.06 + bobY;
      if (!reducedMotion) {
        prismSpinRef.current.rotation.y += delta * (isEmphasized ? 0.46 : 0.14);
      }
    }

    if (coreMatRef.current) {
      const targetEmissive = isSelected ? 1.75 : isHovered ? 1.15 : 0.18;
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetEmissive,
        0.16,
      );
    }

    if (glassMatRef.current) {
      const targetGlassOpacity = isDimmed ? 0.52 : 1;
      glassMatRef.current.opacity = THREE.MathUtils.lerp(
        glassMatRef.current.opacity,
        targetGlassOpacity,
        0.16,
      );
    }
  });  const wrapClass = `tree-telemetry-wrap child${isSelected ? ' active' : ''}${isHovered ? ' hovered' : ''}${isDimmed ? ' dimmed' : ''}`;

  return (
    <group>
      {/* Ultra-smooth CubicBezier fiber-optic spline (80 tubular segments, radius 0.012) */}
      <mesh geometry={splineGeom}>
        <meshBasicMaterial
          ref={splineMatRef}
          color={isEmphasized ? '#f8fafc' : '#94a3b8'}
          transparent
          opacity={0.38}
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

      {/* Precision Floating Beveled Glass Prism & Chamfered Brushed-Titanium Disc */}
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
          <cylinderGeometry args={[0.38, 0.38, 0.44, 16]} />
          <meshBasicMaterial />
        </mesh>

        {/* Precision Underside Optical Port Coupler (Anchored to Spline Endpoint) */}
        <mesh position={[0, -0.105, 0]}>
          <cylinderGeometry args={[0.034, 0.022, 0.08, 16]} />
          <meshStandardMaterial
            color={isEmphasized ? '#f1f5f9' : '#475569'}
            metalness={0.95}
            roughness={0.16}
          />
        </mesh>

        {/* Chamfered Brushed-Titanium Disc */}
        <mesh position={[0, -0.055, 0]}>
          <cylinderGeometry args={[0.268, 0.195, 0.058, 28]} />
          <meshStandardMaterial
            color="#2e384c"
            metalness={0.94}
            roughness={0.14}
            envMapIntensity={2.1}
          />
        </mesh>

        {/* Crisp Specular Titanium Rim Chamfer */}
        <mesh position={[0, -0.027, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.009, 8, 32]} />
          <meshStandardMaterial
            color={isEmphasized ? '#ffffff' : '#94a3b8'}
            metalness={0.98}
            roughness={0.09}
            envMapIntensity={2.3}
          />
        </mesh>

        {/* Slowly Rotating Faceted Beveled Glass Prism & Inner Optical Core */}
        <group ref={prismSpinRef} position={[0, 0.06, 0]}>
          <mesh>
            <octahedronGeometry args={[0.064, 0]} />
            <meshStandardMaterial
              ref={coreMatRef}
              color="#f8f6f1"
              emissive={isSelected ? '#fff5e4' : '#e2e8f0'}
              emissiveIntensity={0.18}
              roughness={0.18}
              metalness={0.25}
            />
          </mesh>

          {isEmphasized && (
            <pointLight
              position={[0, 0.03, 0]}
              intensity={isSelected ? 2.1 : 1.1}
              distance={2.2}
              color={isSelected ? '#fff4e0' : '#e2e8f0'}
            />
          )}

          <mesh geometry={prismGeometry}>
            <meshPhysicalMaterial
              ref={glassMatRef}
              color="#dce6f5"
              roughness={0.11}
              metalness={0.18}
              transmission={0.62}
              thickness={0.55}
              ior={1.62}
              clearcoat={1}
              clearcoatRoughness={0.04}
              envMapIntensity={2.55}
              transparent
              opacity={1}
            />
            <Edges
              threshold={24}
              color={isEmphasized ? '#f8fafc' : '#64748b'}
              lineWidth={isEmphasized ? 1.25 : 0.72}
            />
          </mesh>
        </group>

        {/* Editorial Telemetry Label Offset Cleanly Below Mesh via 12px Vertical Hairline */}
        {labelVisible && !isClosing && (
          <Html position={[0, -0.22, 0]} zIndexRange={[8, 1]}>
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

interface TreeSceneContentProps {
  pillar: SkillTreePillar;
  selectedBranchId: string | null;
  hoveredBranchId: string | null;
  isClosing: boolean;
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

  const { rootCrystalGeometry, prismGeometry, shadowTexture } = useMemo(() => {
    return {
      rootCrystalGeometry: createRootCrystalGeometry(),
      prismGeometry: createBeveledPrismGeometry(),
      shadowTexture: createAmbientShadowTexture(),
    };
  }, []);

  useEffect(() => {
    return () => {
      rootCrystalGeometry.dispose();
      prismGeometry.dispose();
      shadowTexture?.dispose();
    };
  }, [rootCrystalGeometry, prismGeometry, shadowTexture]);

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
      rootCrystalSpinRef.current.rotation.y += delta * 0.2;
    }

    if (rootCoreMatRef.current) {
      const targetRootGlow = selectedBranchId === null ? 1.4 : 0.35;
      rootCoreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        rootCoreMatRef.current.emissiveIntensity,
        targetRootGlow,
        0.1,
      );
    }

    if (rigGroupRef.current && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.06;
      const targetRotX = -state.pointer.y * 0.036;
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

    if (selectedBranch) {
      if (isMobile) {
        _camTargetPos.set(
          selectedBranch.position[0] * 0.72,
          selectedBranch.position[1] + 0.32,
          selectedBranch.position[2] + 5.6,
        );
        _camLookTarget.set(
          selectedBranch.position[0],
          selectedBranch.position[1] - 0.14,
          selectedBranch.position[2],
        );
      } else {
        _camTargetPos.set(
          selectedBranch.position[0] * 0.56 - 0.38,
          selectedBranch.position[1] + 0.28,
          selectedBranch.position[2] + 3.9,
        );
        _camLookTarget.set(
          selectedBranch.position[0] + 1.12,
          selectedBranch.position[1] - 0.08,
          selectedBranch.position[2],
        );
      }
    } else if (isMobile) {
      _camTargetPos.set(0.15, 0.75, 10.1);
      _camLookTarget.set(0, -0.15, 0.1);
    } else {
      _camTargetPos.set(0.25, 0.68, 7.7);
      _camLookTarget.set(-0.2, -0.1, 0.15);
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
        shadowTexture={shadowTexture}
        reducedMotion={reducedMotion}
      />

      <group ref={rigGroupRef}>
        {/* Root Node — Slowly Rotating Faceted Dark-Obsidian Crystal Monolith + Brushed-Silver Frame */}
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
          {/* Fixed Bottom Titanium Fiber Coupler Dock (Anchored at rootPos.y - 0.36) */}
          <mesh position={[0, -0.34, 0]}>
            <cylinderGeometry args={[0.12, 0.075, 0.06, 6]} />
            <meshStandardMaterial
              color="#2c3548"
              metalness={0.95}
              roughness={0.16}
              envMapIntensity={1.9}
            />
          </mesh>
          <mesh position={[0, -0.312, 0]}>
            <cylinderGeometry args={[0.135, 0.135, 0.014, 6]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.98}
              roughness={0.1}
            />
          </mesh>

          {/* Slowly Rotating Obsidian Crystal Monolith + Brushed-Silver Frame */}
          <group ref={rootCrystalSpinRef}>
            {/* Subtle Warm-White Core Crystal Light */}
            <mesh position={[0, 0.03, 0]}>
              <octahedronGeometry args={[0.13, 0]} />
              <meshStandardMaterial
                ref={rootCoreMatRef}
                color="#fff8eb"
                emissive="#f7ebd2"
                emissiveIntensity={1.4}
                roughness={0.15}
                metalness={0.1}
              />
            </mesh>
            <pointLight
              position={[0, 0.04, 0]}
              intensity={selectedBranchId === null ? 1.5 : 0.65}
              distance={2.6}
              color="#fff4e0"
            />

            {/* Brushed-Silver Metallic Waist Bezel Frame */}
            <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.354, 0.012, 4, 6]} />
              <meshStandardMaterial
                color="#e2e8f0"
                metalness={0.98}
                roughness={0.09}
                envMapIntensity={2.4}
              />
            </mesh>

            {/* Faceted Obsidian Beveled Glass Monolith */}
            <mesh geometry={rootCrystalGeometry}>
              <meshPhysicalMaterial
                color="#161e2e"
                roughness={0.07}
                metalness={0.42}
                transmission={0.28}
                thickness={1.1}
                ior={1.72}
                clearcoat={1}
                clearcoatRoughness={0.03}
                attenuationColor="#0f172a"
                attenuationDistance={0.9}
                envMapIntensity={2.8}
              />
              <Edges
                threshold={26}
                color={selectedBranchId === null ? '#94a3b8' : '#64748b'}
                lineWidth={0.78}
              />
            </mesh>
          </group>

          {/* Root Label Cleanly Above Crystal Apex with 12px Hairline Connector */}
          {rootLabelVisible && !isClosing && (
            <Html position={[0, 0.56, 0]} zIndexRange={[10, 2]}>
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
            growthTimeRef={growthTimeRef}
            retractTimeRef={retractTimeRef}
            onHover={onHoverBranch}
            onSelect={handleSelectBranch}
          />
        ))}
      </group>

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
              camera={{ position: [0.25, 0.68, 7.7], fov: 42, near: 0.1, far: 40 }}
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