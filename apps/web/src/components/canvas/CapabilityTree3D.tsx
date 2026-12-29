'use client';

import {
  Environment,
  Html,
  Lightformer,
  OrbitControls,
  RoundedBox,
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

const TUBULAR_SEGMENTS = 56;
const RADIAL_SEGMENTS = 8;
const FULL_DRAW_COUNT = TUBULAR_SEGMENTS * RADIAL_SEGMENTS * 6;
const ROOT_FADE_SEC = 0.26;
const BRANCH_STAGGER_SEC = 0.12;
const BRANCH_DRAW_SEC = 0.42;
const RETRACT_SEC = 0.26;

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

// Smooth cubic-bezier(0.22, 1, 0.36, 1)-like deceleration curve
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

function buildFiberCurve(
  rootPos: [number, number, number],
  branch: SkillBranchNode,
): THREE.CatmullRomCurve3 {
  const p0 = new THREE.Vector3(...rootPos);
  const p3 = new THREE.Vector3(...branch.position);
  const p1 = new THREE.Vector3(
    THREE.MathUtils.lerp(p0.x, branch.curveLift[0], 0.55),
    THREE.MathUtils.lerp(p0.y, branch.curveLift[1], 0.65),
    THREE.MathUtils.lerp(p0.z, branch.curveLift[2], 0.55),
  );
  const p2 = new THREE.Vector3(...branch.curveLift);
  return new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
}

function createMicroDustTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.45, 'rgba(203, 213, 225, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function StudioAtmosphere({ reducedMotion }: { reducedMotion: boolean }) {
  const dustRef = useRef<THREE.Points | null>(null);

  const { geometry, dustTexture } = useMemo(() => {
    const count = 110;
    const positions = new Float32Array(count * 3);
    let seed = 90210;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      positions[i3] = (rand() - 0.5) * 16;
      positions[i3 + 1] = (rand() - 0.45) * 8;
      positions[i3 + 2] = -2 - rand() * 9;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: g, dustTexture: createMicroDustTexture() };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      dustTexture?.dispose();
    };
  }, [geometry, dustTexture]);

  useFrame((state, delta) => {
    if (reducedMotion || !dustRef.current) return;
    dustRef.current.rotation.y += delta * 0.008;
    dustRef.current.position.x = THREE.MathUtils.lerp(
      dustRef.current.position.x,
      state.pointer.x * 0.18,
      0.03,
    );
  });

  return (
    <>
      <fog attach="fog" args={['#08090d', 8.5, 20]} />
      <Environment resolution={128} frames={1} environmentIntensity={0.85}>
        <Lightformer
          form="rect"
          intensity={2.4}
          color="#f8fafc"
          position={[0, 6, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.7}
          color="#dbeafe"
          position={[-6, 2, -2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[3, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#f5f0e8"
          position={[6, 0, 3]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[4, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.45}
          color="#64748b"
          position={[0, -5, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[8, 4, 1]}
        />
      </Environment>

      <ambientLight intensity={0.35} />
      <directionalLight position={[4.5, 6, 4.5]} intensity={1.15} color="#f8fafc" />
      <directionalLight position={[-5, 3, -4]} intensity={0.85} color="#cbd5e1" />

      <points ref={dustRef} geometry={geometry}>
        <pointsMaterial
          size={0.09}
          map={dustTexture ?? undefined}
          color="#cbd5e1"
          transparent
          opacity={0.32}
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
  growthTimeRef,
  retractTimeRef,
  onHover,
  onSelect,
}: FiberBranchNodeProps) {
  const isSelected = selectedBranchId === branch.id;
  const hasSelection = selectedBranchId !== null;
  const isDimmed = hasSelection && !isSelected;
  const isHovered = hoveredId === branch.id;

  const [labelVisible, setLabelVisible] = useState(reducedMotion);
  const labelTriggeredRef = useRef(reducedMotion);

  const splineMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const pulseRef = useRef<THREE.Mesh | null>(null);
  const pulseMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const nodeGroupRef = useRef<THREE.Group | null>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);

  const { curve, splineGeom } = useMemo(() => {
    const c = buildFiberCurve(pillar.rootPosition, branch);
    const sg = new THREE.TubeGeometry(c, TUBULAR_SEGMENTS, 0.013, RADIAL_SEGMENTS, false);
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

  useFrame((state) => {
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

    // Translucent silver-grey fiber-optic spline intensity
    if (splineMatRef.current) {
      const targetOpacity = isClosing
        ? branchProgress * 0.35
        : isSelected
          ? 0.84
          : isDimmed
            ? 0.12
            : isHovered
              ? 0.62
              : 0.34;
      splineMatRef.current.opacity = THREE.MathUtils.lerp(
        splineMatRef.current.opacity,
        targetOpacity,
        0.14,
      );
    }

    // Single subtle crisp light pulse traveling from root to node
    if (pulseRef.current && pulseMatRef.current) {
      const activePulse = branchProgress >= 0.98 && !isClosing && !reducedMotion;
      pulseRef.current.visible = activePulse;
      if (activePulse) {
        const speed = isSelected ? 0.42 : 0.22;
        const u = (state.clock.elapsedTime * speed + index * 0.17) % 1;
        curve.getPointAt(u, _packetPos);
        pulseRef.current.position.copy(_packetPos);
        const fadeEdge = Math.sin(u * Math.PI);
        pulseMatRef.current.opacity =
          fadeEdge * (isSelected ? 0.95 : isDimmed ? 0.18 : 0.58);
        pulseRef.current.scale.setScalar(isSelected ? 1.25 : 0.9);
      }
    }

    // Frosted glass hardware node smooth scale + gentle breathing
    if (nodeGroupRef.current) {
      const focusScale = isSelected ? 1.15 : isDimmed ? 0.9 : isHovered ? 1.07 : 1;
      const finalScale = Math.max(0.0001, nodeReveal * focusScale);
      nodeGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(nodeGroupRef.current.scale.x, finalScale, 0.16),
      );
      const bobY = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.1 + index * 1.3) * 0.032;
      nodeGroupRef.current.position.set(
        branch.position[0],
        branch.position[1] + bobY,
        branch.position[2],
      );
    }

    // Restrained warm-white / ice-silver inner glow only on active/hovered node
    if (coreMatRef.current) {
      const targetEmissive = isSelected ? 1.55 : isHovered ? 0.85 : 0.08;
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetEmissive,
        0.15,
      );
    }
    if (glassMatRef.current) {
      const targetGlassOpacity = isDimmed ? 0.52 : 1;
      glassMatRef.current.opacity = THREE.MathUtils.lerp(
        glassMatRef.current.opacity,
        targetGlassOpacity,
        0.15,
      );
    }
  });
  return (
    <group>
      {/* Ultra-thin silver-grey fiber-optic spline (radius 0.013 <= 0.018) */}
      <mesh geometry={splineGeom}>
        <meshBasicMaterial
          ref={splineMatRef}
          color={isSelected || isHovered ? '#e2e8f0' : '#94a3b8'}
          transparent
          opacity={0.34}
        />
      </mesh>

      {/* Single crisp subtle light pulse traveling root -> node */}
      <mesh ref={pulseRef} visible={false}>
        <sphereGeometry args={[0.024, 10, 10]} />
        <meshBasicMaterial
          ref={pulseMatRef}
          color="#f8fafc"
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Precision-Machined Dark Titanium + Frosted Glass Hardware Node */}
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
          <boxGeometry args={[0.72, 0.56, 0.72]} />
          <meshBasicMaterial />
        </mesh>

        {/* Anodized Dark Titanium Base Cradle */}
        <RoundedBox args={[0.46, 0.11, 0.46]} radius={0.036} smoothness={4} position={[0, -0.09, 0]}>
          <meshStandardMaterial
            color="#222836"
            metalness={0.88}
            roughness={0.26}
          />
        </RoundedBox>

        {/* Precision Titanium Edge Chamfer Accent */}
        <RoundedBox args={[0.48, 0.025, 0.48]} radius={0.01} smoothness={3} position={[0, -0.032, 0]}>
          <meshStandardMaterial
            color={isSelected || isHovered ? '#e2e8f0' : '#475569'}
            metalness={0.92}
            roughness={0.2}
          />
        </RoundedBox>

        {/* Restrained Inner Warm-White / Ice-Silver Optical Bead */}
        <mesh position={[0, 0.045, 0]}>
          <sphereGeometry args={[0.068, 20, 20]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color="#f5f3ee"
            emissive={isSelected ? '#faf6ef' : '#e2e8f0'}
            emissiveIntensity={0.08}
            roughness={0.2}
            metalness={0.2}
          />
        </mesh>

        {(isSelected || isHovered) && (
          <pointLight
            position={[0, 0.06, 0]}
            intensity={isSelected ? 1.8 : 0.9}
            distance={2.1}
            color={isSelected ? '#faf6ef' : '#e2e8f0'}
          />
        )}

        {/* Frosted Liquid-Glass Rounded Prism Cap */}
        <RoundedBox args={[0.41, 0.24, 0.41]} radius={0.072} smoothness={5} position={[0, 0.065, 0]}>
          <meshPhysicalMaterial
            ref={glassMatRef}
            color="#e7edf7"
            roughness={0.15}
            metalness={0.2}
            transmission={0.85}
            thickness={0.44}
            ior={1.5}
            clearcoat={1}
            clearcoatRoughness={0.1}
            transparent
            opacity={1}
          />
        </RoundedBox>

        {/* Minimalist Editorial Telemetry Label */}
        {labelVisible && !isClosing && (
          <Html
            position={[0, -0.34, 0]}
            center
            zIndexRange={[8, 1]}
            style={{ pointerEvents: 'auto' }}
          >
            <button
              type="button"
              className={`tree-telemetry-label${isSelected ? ' active' : ''}${isDimmed ? ' dimmed' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(branch.id);
              }}
            >
              <span className="tree-telemetry-cat">{branch.category}</span>
              <span className="tree-telemetry-title">{branch.name}</span>
            </button>
          </Html>
        )}
      </group>
    </group>
  );
}

interface TreeSceneContentProps {
  pillar: SkillTreePillar;
  selectedBranchId: string | null;
  isClosing: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  onSelectBranch: (branchId: string | null) => void;
  onRetractComplete: () => void;
  onTick: (freq?: number) => void;
}

function TreeSceneContent({
  pillar,
  selectedBranchId,
  isClosing,
  isMobile,
  reducedMotion,
  onSelectBranch,
  onRetractComplete,
  onTick,
}: TreeSceneContentProps) {
  const { camera } = useThree();
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const rigGroupRef = useRef<THREE.Group | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rootCoreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [rootLabelVisible, setRootLabelVisible] = useState(reducedMotion);
  const rootLabelTriggeredRef = useRef(reducedMotion);

  const growthTimeRef = useRef(0);
  const retractTimeRef = useRef(0);
  const growthStartMsRef = useRef(0);
  const closeStartMsRef = useRef(0);
  const retractDoneRef = useRef(false);
  const focusLerpActiveRef = useRef(true);
  const userDraggingRef = useRef(false);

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

  useFrame((state) => {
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
      const floatY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 0.9) * 0.025;
      rootGroupRef.current.position.set(
        pillar.rootPosition[0],
        pillar.rootPosition[1] + floatY,
        pillar.rootPosition[2],
      );
    }

    if (rootCoreMatRef.current) {
      const targetRootGlow = selectedBranchId === null ? 1.1 : 0.25;
      rootCoreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        rootCoreMatRef.current.emissiveIntensity,
        targetRootGlow,
        0.1,
      );
    }

    if (rigGroupRef.current && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.065;
      const targetRotX = -state.pointer.y * 0.04;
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

    // Camera walkthrough framing: selected node positioned cleanly on the left for right drawer
    if (selectedBranch) {
      if (isMobile) {
        _camTargetPos.set(
          selectedBranch.position[0] * 0.72,
          selectedBranch.position[1] + 0.3,
          selectedBranch.position[2] + 5.6,
        );
        _camLookTarget.set(
          selectedBranch.position[0],
          selectedBranch.position[1] - 0.15,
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
      _camTargetPos.set(0.25, 0.65, 7.6);
      _camLookTarget.set(-0.2, -0.08, 0.15);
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
      <StudioAtmosphere reducedMotion={reducedMotion} />

      <group ref={rigGroupRef}>
        {/* Root Pillar Node — Precision Anodized Titanium & Frosted Optical Lens */}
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
          {/* Dark Titanium Housing */}
          <RoundedBox args={[0.92, 0.34, 0.54]} radius={0.075} smoothness={5} position={[0, -0.1, 0]}>
            <meshStandardMaterial
              color="#202634"
              metalness={0.88}
              roughness={0.24}
            />
          </RoundedBox>

          {/* Warm-White / Ice-Silver Internal Telemetry Strip */}
          <RoundedBox args={[0.54, 0.06, 0.22]} radius={0.02} smoothness={3} position={[0, 0.07, 0]}>
            <meshStandardMaterial
              ref={rootCoreMatRef}
              color="#f8f6f0"
              emissive="#f5f3ed"
              emissiveIntensity={1.1}
              roughness={0.2}
              metalness={0.1}
            />
          </RoundedBox>

          {/* Frosted Glass Lens Crown */}
          <RoundedBox args={[0.78, 0.24, 0.44]} radius={0.07} smoothness={5} position={[0, 0.14, 0]}>
            <meshPhysicalMaterial
              color="#e9eff8"
              roughness={0.15}
              metalness={0.2}
              transmission={0.85}
              thickness={0.48}
              ior={1.5}
              clearcoat={1}
              clearcoatRoughness={0.08}
            />
          </RoundedBox>

          {rootLabelVisible && !isClosing && (
            <Html position={[0, 0.52, 0]} center zIndexRange={[10, 2]}>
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
            hoveredId={hoveredId}
            isClosing={isClosing}
            reducedMotion={reducedMotion}
            growthTimeRef={growthTimeRef}
            retractTimeRef={retractTimeRef}
            onHover={setHoveredId}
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
        {/* Top-Left Minimal Vertical Node Index + Top-Right Stage Controls */}
        <div className="tree-stage-chrome">
          <nav className="tree-stage-index" aria-label={`${pillar.name} node index`}>
            <div className="tree-index-head">
              <span className="tree-index-kicker">{pillar.category}</span>
              <strong>{pillar.name}</strong>
            </div>
            <div className="tree-index-list">
              <button
                type="button"
                className={`tree-index-item${selectedBranchId === null ? ' active' : ''}`}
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
                return (
                  <button
                    key={branch.id}
                    type="button"
                    className={`tree-index-item${active ? ' active' : ''}`}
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

        {/* Matte Obsidian 3D Canvas Container with Generous Bottom Clearance */}
        <div className="tree-canvas-wrap pb-24">
          <WebGLErrorBoundary fallback={fallbackUi}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0.25, 0.65, 7.6], fov: 42, near: 0.1, far: 40 }}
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
                isClosing={isClosing}
                isMobile={isMobile}
                reducedMotion={reducedMotion}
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