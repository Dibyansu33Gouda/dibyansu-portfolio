'use client';

import { Html, OrbitControls } from '@react-three/drei';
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

const TUBULAR_SEGMENTS = 48;
const RADIAL_SEGMENTS = 10;
const FULL_DRAW_COUNT = TUBULAR_SEGMENTS * RADIAL_SEGMENTS * 6;
const TRUNK_GROW_SEC = 0.28;
const HUB_GROW_SEC = 0.24;
const BRANCH_STAGGER_SEC = 0.125;
const BRANCH_DRAW_SEC = 0.38;
const RETRACT_SEC = 0.28;

const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _sparkPos = new THREE.Vector3();
const _packetPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();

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

function springOvershoot(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const base = 1 - Math.pow(1 - u, 3);
  const bounce = Math.sin(u * Math.PI) * 0.2 * (1 - u);
  return base + bounce;
}

function easeOutCubic(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  return 1 - Math.pow(1 - clamped, 3);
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

function createStarSpriteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(210, 232, 255, 0.72)');
  grad.addColorStop(0.65, 'rgba(110, 180, 255, 0.16)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildTrunkCurve(
  basePos: [number, number, number],
  rootPos: [number, number, number],
): THREE.CatmullRomCurve3 {
  const p0 = new THREE.Vector3(...basePos);
  const p3 = new THREE.Vector3(...rootPos);
  const p1 = new THREE.Vector3(0, THREE.MathUtils.lerp(p0.y, p3.y, 0.35), 0.05);
  const p2 = new THREE.Vector3(0, THREE.MathUtils.lerp(p0.y, p3.y, 0.72), -0.04);
  return new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
}

function buildCanopyBranchCurve(
  rootPos: [number, number, number],
  branch: SkillBranchNode,
): THREE.CatmullRomCurve3 {
  const p0 = new THREE.Vector3(...rootPos);
  const p3 = new THREE.Vector3(...branch.position);
  const p1 = new THREE.Vector3(
    branch.curveLift[0] * 0.52,
    THREE.MathUtils.lerp(p0.y, branch.curveLift[1], 0.58) + 0.12,
    branch.curveLift[2] * 0.52,
  );
  const p2 = new THREE.Vector3(...branch.curveLift);
  return new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
}

function getBranchToneColor(
  tone: 'accent' | 'green' | 'neutral',
  pillar: SkillTreePillar,
): string {
  if (tone === 'green') return '#30d158';
  if (tone === 'accent') return pillar.accentHex === '#30d158' ? '#38bdf8' : pillar.accentHex;
  return '#a5b4fc';
}

interface StarfieldBackdropProps {
  accentHex: string;
  reducedMotion: boolean;
}

function StarfieldBackdrop({ accentHex, reducedMotion }: StarfieldBackdropProps) {
  const pointsRef = useRef<THREE.Points | null>(null);
  const ring1Ref = useRef<THREE.Mesh | null>(null);
  const ring2Ref = useRef<THREE.Mesh | null>(null);

  const { geometry, spriteTexture } = useMemo(() => {
    const count = 220;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const accent = new THREE.Color(accentHex);
    const coolWhite = new THREE.Color('#dbeafe');

    let seed = 133742;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      positions[i3] = (rand() - 0.5) * 20;
      positions[i3 + 1] = (rand() - 0.35) * 11;
      positions[i3 + 2] = -1.5 - rand() * 11;
      const c = i % 3 === 0 ? accent : coolWhite;
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geometry: geom, spriteTexture: createStarSpriteTexture() };
  }, [accentHex]);

  const gridHelper = useMemo(() => {
    const g = new THREE.GridHelper(18, 28, accentHex, '#1c2436');
    const mats = Array.isArray(g.material) ? g.material : [g.material];
    mats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.24;
    });
    return g;
  }, [accentHex]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      spriteTexture?.dispose();
      gridHelper.geometry.dispose();
      const mats = Array.isArray(gridHelper.material)
        ? gridHelper.material
        : [gridHelper.material];
      mats.forEach((m) => m.dispose());
    };
  }, [geometry, spriteTexture, gridHelper]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.015;
      pointsRef.current.position.x = THREE.MathUtils.lerp(
        pointsRef.current.position.x,
        state.pointer.x * 0.32,
        0.04,
      );
      pointsRef.current.position.y = THREE.MathUtils.lerp(
        pointsRef.current.position.y,
        state.pointer.y * 0.18,
        0.04,
      );
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += delta * 0.14;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z -= delta * 0.1;
    }
  });

  return (
    <group>
      <points ref={pointsRef} geometry={geometry}>
        <pointsMaterial
          size={0.22}
          map={spriteTexture ?? undefined}
          vertexColors
          transparent
          opacity={0.78}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      <primitive object={gridHelper} position={[0, -2.08, 0]} />

      <mesh ref={ring1Ref} position={[0, -2.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.65, 1.7, 64]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.32}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh ref={ring2Ref} position={[0, -2.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.44, 72]} />
        <meshBasicMaterial
          color="#64748b"
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
interface ProofOfWorkDossierProps {
  pillar: SkillTreePillar;
  branch: SkillBranchNode;
  onTriggerAction: (action: TreeActionLink) => void;
  onCloseFocus: () => void;
  variant: 'floating' | 'docked';
}

function ProofOfWorkDossier({
  pillar,
  branch,
  onTriggerAction,
  onCloseFocus,
  variant,
}: ProofOfWorkDossierProps) {
  const toneColor = getBranchToneColor(branch.tone, pillar);

  return (
    <motion.div
      key={`${pillar.id}-${branch.id}`}
      initial={{ opacity: 0, y: 14, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={`tree-dossier-card ${variant}`}
      style={{ '--dossier-accent': toneColor } as React.CSSProperties}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="tree-dossier-specular" aria-hidden="true" />
      <div className="tree-dossier-head">
        <div style={{ minWidth: 0 }}>
          <div className="tree-dossier-kicker">
            <span className="tree-dossier-dot" />
            <span>
              {pillar.name} → {branch.name}
            </span>
          </div>
          <h4 className="tree-dossier-title">{branch.evidenceTitle}</h4>
          <span className="tree-dossier-role">{branch.role}</span>
        </div>
        <div className="tree-dossier-head-right">
          <span className={`tree-cadence-pill ${branch.tone}`}>{branch.badge}</span>
          <button
            type="button"
            className="tree-dossier-close"
            onClick={onCloseFocus}
            aria-label="Back to full tree overview"
            title="Reset camera overview"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="tree-dossier-projects">
        <div className="tree-dossier-sec-label">Projects Built</div>
        {branch.projectsBuilt.map((proj) => (
          <div key={proj.name} className="tree-dossier-project-item">
            <strong>{proj.name}</strong>
            <p>{proj.description}</p>
          </div>
        ))}
      </div>

      {branch.achievements && branch.achievements.length > 0 && (
        <div className="tree-dossier-certs">
          <div className="tree-dossier-sec-label">Achievements &amp; Certificates</div>
          <div className="tree-dossier-badges">
            {branch.achievements.map((ach) => (
              <span key={ach} className="tree-achievement-badge">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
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

      <div className="tree-dossier-actions">
        {branch.actions.map((action) => (
          <button
            key={`${branch.id}-${action.label}`}
            type="button"
            className="tree-dossier-action-btn"
            onClick={() => onTriggerAction(action)}
          >
            <span>{action.label}</span>
            <span aria-hidden="true">{action.kind === 'external' ? '↗' : '→'}</span>
          </button>
        ))}
      </div>
    </motion.div>
  );
}

interface BranchUnitProps {
  pillar: SkillTreePillar;
  branch: SkillBranchNode;
  index: number;
  selectedBranchId: string | null;
  hoveredId: string | null;
  isClosing: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  growthTimeRef: React.MutableRefObject<number>;
  retractTimeRef: React.MutableRefObject<number>;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onTriggerAction: (action: TreeActionLink) => void;
  onCloseFocus: () => void;
}

function BranchUnit({
  pillar,
  branch,
  index,
  selectedBranchId,
  hoveredId,
  isClosing,
  isMobile,
  reducedMotion,
  growthTimeRef,
  retractTimeRef,
  onHover,
  onSelect,
  onTriggerAction,
  onCloseFocus,
}: BranchUnitProps) {
  const isSelected = selectedBranchId === branch.id;
  const hasSelection = selectedBranchId !== null;
  const isDimmed = hasSelection && !isSelected;
  const isHovered = hoveredId === branch.id;
  const branchColor = getBranchToneColor(branch.tone, pillar);

  const [labelVisible, setLabelVisible] = useState(reducedMotion);
  const labelTriggeredRef = useRef(reducedMotion);

  const coreMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const auraMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const sparkRef = useRef<THREE.Mesh | null>(null);
  const packet1Ref = useRef<THREE.Mesh | null>(null);
  const packet2Ref = useRef<THREE.Mesh | null>(null);
  const nodeGroupRef = useRef<THREE.Group | null>(null);
  const latticeRef = useRef<THREE.Mesh | null>(null);
  const orbitRingRef = useRef<THREE.Mesh | null>(null);
  const haloFlashRef = useRef<THREE.Mesh | null>(null);
  const haloMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const haloProgressRef = useRef(0);
  const wasRevealedRef = useRef(reducedMotion);

  const { curve, coreGeom, auraGeom } = useMemo(() => {
    const c = buildCanopyBranchCurve(pillar.rootPosition, branch);
    const cg = new THREE.TubeGeometry(c, TUBULAR_SEGMENTS, 0.036, RADIAL_SEGMENTS, false);
    const ag = new THREE.TubeGeometry(c, TUBULAR_SEGMENTS, 0.088, RADIAL_SEGMENTS, false);
    if (!reducedMotion) {
      cg.setDrawRange(0, 0);
      ag.setDrawRange(0, 0);
    }
    return { curve: c, coreGeom: cg, auraGeom: ag };
  }, [pillar.rootPosition, branch, reducedMotion]);

  useEffect(() => {
    return () => {
      coreGeom.dispose();
      auraGeom.dispose();
    };
  }, [coreGeom, auraGeom]);

  useEffect(() => {
    labelTriggeredRef.current = reducedMotion;
    wasRevealedRef.current = reducedMotion;
    haloProgressRef.current = 0;
  }, [pillar.id, branch.id, reducedMotion]);

  const calculateDossierPosition = useCallback(
    (el: THREE.Object3D, camera: THREE.Camera, size: { width: number; height: number }) => {
      _projVec.setFromMatrixPosition(el.matrixWorld);
      _projVec.project(camera);
      const rawX = _projVec.x * (size.width / 2) + size.width / 2 + 24;
      const rawY = -_projVec.y * (size.height / 2) + size.height / 2 - 200;
      const maxW = Math.max(24, size.width - 404);
      const maxH = Math.max(66, size.height - 392);
      return [
        Math.min(Math.max(rawX, 18), maxW),
        Math.min(Math.max(rawY, 66), maxH),
      ];
    },
    [],
  );

  useFrame((state, delta) => {
    const elapsed = growthTimeRef.current;
    const startSec = TRUNK_GROW_SEC + HUB_GROW_SEC * 0.5 + index * BRANCH_STAGGER_SEC;

    let branchProgress = 1;
    let nodeReveal = 1;

    if (isClosing) {
      const retractU = Math.min(1, retractTimeRef.current / RETRACT_SEC);
      branchProgress = 1 - easeOutCubic(retractU);
      nodeReveal = Math.max(0, 1 - retractU * 1.45);
      if (labelTriggeredRef.current && retractU > 0.2) {
        labelTriggeredRef.current = false;
        setLabelVisible(false);
      }
    } else if (!reducedMotion) {
      const rawU = (elapsed - startSec) / BRANCH_DRAW_SEC;
      branchProgress = easeOutCubic(rawU);
      const nodeElapsed = Math.max(0, elapsed - (startSec + BRANCH_DRAW_SEC * 0.88));
      nodeReveal = springOvershoot(Math.min(1, nodeElapsed / 0.34));

      if (!labelTriggeredRef.current && branchProgress >= 0.92) {
        labelTriggeredRef.current = true;
        setLabelVisible(true);
      }
      if (!wasRevealedRef.current && branchProgress >= 0.98) {
        wasRevealedRef.current = true;
        haloProgressRef.current = 0.001;
      }
    }

    const segCount = Math.floor(branchProgress * TUBULAR_SEGMENTS);
    const drawCount = Math.max(0, Math.min(FULL_DRAW_COUNT, segCount * RADIAL_SEGMENTS * 6));
    coreGeom.setDrawRange(0, drawCount);
    auraGeom.setDrawRange(0, drawCount);

    if (sparkRef.current) {
      if (branchProgress > 0.02 && branchProgress < 0.99 && !isClosing && !reducedMotion) {
        curve.getPointAt(branchProgress, _sparkPos);
        sparkRef.current.visible = true;
        sparkRef.current.position.copy(_sparkPos);
      } else {
        sparkRef.current.visible = false;
      }
    }

    if (haloFlashRef.current && haloMatRef.current) {
      if (haloProgressRef.current > 0 && haloProgressRef.current < 1) {
        haloProgressRef.current = Math.min(1, haloProgressRef.current + delta * 2.2);
        const hp = haloProgressRef.current;
        haloFlashRef.current.visible = true;
        const s = 0.4 + hp * 1.85;
        haloFlashRef.current.scale.set(s, s, s);
        haloMatRef.current.opacity = (1 - hp) * 0.85;
      } else {
        haloFlashRef.current.visible = false;
      }
    }

    if (coreMatRef.current) {
      const targetOpacity = isClosing
        ? branchProgress
        : isSelected
          ? 1
          : isDimmed
            ? 0.24
            : isHovered
              ? 0.96
              : 0.78;
      const targetEmissive = isSelected ? 2.15 : isDimmed ? 0.25 : isHovered ? 1.5 : 0.95;
      coreMatRef.current.opacity = THREE.MathUtils.lerp(
        coreMatRef.current.opacity,
        targetOpacity,
        0.14,
      );
      coreMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        coreMatRef.current.emissiveIntensity,
        targetEmissive,
        0.14,
      );
    }

    if (auraMatRef.current) {
      const targetAura = isClosing
        ? branchProgress * 0.24
        : isSelected
          ? 0.34
          : isDimmed
            ? 0.04
            : isHovered
              ? 0.24
              : 0.14;
      auraMatRef.current.opacity = THREE.MathUtils.lerp(
        auraMatRef.current.opacity,
        targetAura,
        0.14,
      );
    }

    const packetsActive = branchProgress >= 0.98 && !isClosing && !reducedMotion;
    const speed = isSelected ? 0.58 : 0.34;
    const pktScale = isSelected ? 1.35 : isDimmed ? 0.55 : 1;

    if (packet1Ref.current) {
      packet1Ref.current.visible = packetsActive;
      if (packetsActive) {
        const u1 = (state.clock.elapsedTime * speed + index * 0.19) % 1;
        curve.getPointAt(u1, _packetPos);
        packet1Ref.current.position.copy(_packetPos);
        packet1Ref.current.scale.setScalar(pktScale);
      }
    }
    if (packet2Ref.current) {
      packet2Ref.current.visible = packetsActive;
      if (packetsActive) {
        const u2 = (state.clock.elapsedTime * speed + index * 0.19 + 0.5) % 1;
        curve.getPointAt(u2, _packetPos);
        packet2Ref.current.position.copy(_packetPos);
        packet2Ref.current.scale.setScalar(pktScale * 0.8);
      }
    }

    if (nodeGroupRef.current) {
      const targetFocusScale = isSelected ? 1.24 : isDimmed ? 0.86 : isHovered ? 1.12 : 1;
      const finalScale = Math.max(0.0001, nodeReveal * targetFocusScale);
      nodeGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(nodeGroupRef.current.scale.x, finalScale, 0.18),
      );
      const bobY = reducedMotion
        ? 0
        : Math.sin(state.clock.elapsedTime * 1.45 + index * 1.25) * 0.048;
      nodeGroupRef.current.position.set(
        branch.position[0],
        branch.position[1] + bobY,
        branch.position[2],
      );
    }

    if (latticeRef.current && !reducedMotion) {
      latticeRef.current.rotation.y += delta * (isSelected ? 0.85 : 0.36);
      latticeRef.current.rotation.x += delta * 0.18;
    }

    if (orbitRingRef.current && !reducedMotion) {
      orbitRingRef.current.rotation.z += delta * (isSelected ? 1.25 : 0.52);
      orbitRingRef.current.rotation.x = Math.PI / 2.55 + Math.sin(state.clock.elapsedTime + index) * 0.12;
    }
  });

  return (
    <group>
      {/* Upward Bough Junction Node */}
      <mesh position={branch.curveLift}>
        <sphereGeometry args={[0.055, 14, 14]} />
        <meshBasicMaterial
          color={branchColor}
          transparent
          opacity={isDimmed ? 0.18 : 0.72}
        />
      </mesh>

      <mesh geometry={coreGeom}>
        <meshStandardMaterial
          ref={coreMatRef}
          color={branchColor}
          emissive={branchColor}
          emissiveIntensity={0.95}
          roughness={0.22}
          metalness={0.48}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh geometry={auraGeom}>
        <meshBasicMaterial
          ref={auraMatRef}
          color={branchColor}
          transparent
          opacity={0.14}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      <mesh ref={sparkRef} visible={false}>
        <sphereGeometry args={[0.072, 14, 14]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      <mesh ref={packet1Ref} visible={false}>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh ref={packet2Ref} visible={false}>
        <sphereGeometry args={[0.042, 12, 12]} />
        <meshBasicMaterial color={branchColor} />
      </mesh>

      <mesh ref={haloFlashRef} position={branch.position} visible={false}>
        <ringGeometry args={[0.26, 0.32, 36]} />
        <meshBasicMaterial
          ref={haloMatRef}
          color={branchColor}
          transparent
          opacity={0.8}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Spatial Glass Capsule Leaf Node */}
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
          <sphereGeometry args={[0.42, 12, 12]} />
          <meshBasicMaterial />
        </mesh>

        {/* Metallic Branch Socket Collar */}
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.052, 0.082, 0.075, 20]} />
          <meshStandardMaterial
            color="#94a3b8"
            emissive={branchColor}
            emissiveIntensity={isSelected ? 0.8 : 0.25}
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Smooth Inner Luminous Core Orb */}
        <mesh>
          <sphereGeometry args={[0.135, 28, 28]} />
          <meshStandardMaterial
            color={branchColor}
            emissive={branchColor}
            emissiveIntensity={isSelected ? 2.0 : isDimmed ? 0.28 : 1.05}
            roughness={0.18}
            metalness={0.4}
          />
        </mesh>

        {/* Frosted Translucent Outer Glass Shell */}
        <mesh>
          <sphereGeometry args={[0.195, 24, 24]} />
          <meshStandardMaterial
            color="#e2e8f0"
            emissive={branchColor}
            emissiveIntensity={isSelected ? 0.35 : 0.1}
            roughness={0.1}
            metalness={0.15}
            transparent
            opacity={isDimmed ? 0.1 : 0.24}
          />
        </mesh>

        {/* Geodesic Lattice Cage */}
        <mesh ref={latticeRef}>
          <icosahedronGeometry args={[0.23, 1]} />
          <meshBasicMaterial
            color={isSelected ? '#ffffff' : branchColor}
            wireframe
            transparent
            opacity={isSelected ? 0.48 : isDimmed ? 0.08 : 0.26}
          />
        </mesh>

        {/* Precision Equatorial Halo Ring */}
        <mesh ref={orbitRingRef}>
          <torusGeometry args={[0.285, 0.013, 14, 52]} />
          <meshBasicMaterial
            color={isSelected ? '#ffffff' : branchColor}
            transparent
            opacity={isSelected ? 0.95 : isDimmed ? 0.2 : 0.68}
          />
        </mesh>

        {/* Sleek Spatial Glass Chip Label */}
        {labelVisible && !isClosing && (
          <Html
            position={[0, -0.4, 0]}
            center
            zIndexRange={[8, 1]}
            style={{ pointerEvents: 'auto' }}
          >
            <button
              type="button"
              className={`tree-3d-node-pill${isSelected ? ' active' : ''}${isDimmed ? ' dimmed' : ''}`}
              style={{ '--pill-accent': branchColor } as React.CSSProperties}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(branch.id);
              }}
            >
              <span className="tree-3d-node-dot" />
              <span className="tree-3d-node-text">
                <strong>{branch.name}</strong>
                <small>{branch.role}</small>
              </span>
            </button>
          </Html>
        )}

        {/* Desktop Floating Proof-of-Work Glassmorphic Dossier */}
        {!isMobile && isSelected && !isClosing && (
          <Html
            position={[0.42, 0.14, 0]}
            zIndexRange={[30, 15]}
            calculatePosition={calculateDossierPosition}
            style={{ pointerEvents: 'auto' }}
          >
            <MotionConfig reducedMotion="user">
              <AnimatePresence mode="wait">
                <ProofOfWorkDossier
                  pillar={pillar}
                  branch={branch}
                  onTriggerAction={onTriggerAction}
                  onCloseFocus={onCloseFocus}
                  variant="floating"
                />
              </AnimatePresence>
            </MotionConfig>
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
  onTriggerAction: (action: TreeActionLink) => void;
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
  onTriggerAction,
  onTick,
}: TreeSceneContentProps) {
  const { camera } = useThree();
  const controlsRef = useRef<{ target: THREE.Vector3; update: () => void } | null>(null);
  const rigGroupRef = useRef<THREE.Group | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const rootRing1Ref = useRef<THREE.Mesh | null>(null);
  const rootRing2Ref = useRef<THREE.Mesh | null>(null);
  const rootPulseRef = useRef<THREE.Mesh | null>(null);
  const rootPulseMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const trunkSparkRef = useRef<THREE.Mesh | null>(null);
  const trunkPacketRef = useRef<THREE.Mesh | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [rootLabelVisible, setRootLabelVisible] = useState(reducedMotion);
  const rootLabelTriggeredRef = useRef(reducedMotion);

  const growthTimeRef = useRef(0);
  const retractTimeRef = useRef(0);
  const retractDoneRef = useRef(false);
  const focusLerpActiveRef = useRef(true);
  const userDraggingRef = useRef(false);

  const selectedBranch = useMemo(
    () => pillar.branches.find((b) => b.id === selectedBranchId) ?? null,
    [pillar, selectedBranchId],
  );

  const { trunkCurve, trunkCoreGeom, trunkAuraGeom } = useMemo(() => {
    const tc = buildTrunkCurve(pillar.trunkBasePosition, pillar.rootPosition);
    const cg = new THREE.TubeGeometry(tc, TUBULAR_SEGMENTS, 0.068, RADIAL_SEGMENTS, false);
    const ag = new THREE.TubeGeometry(tc, TUBULAR_SEGMENTS, 0.145, RADIAL_SEGMENTS, false);
    if (!reducedMotion) {
      cg.setDrawRange(0, 0);
      ag.setDrawRange(0, 0);
    }
    return { trunkCurve: tc, trunkCoreGeom: cg, trunkAuraGeom: ag };
  }, [pillar.trunkBasePosition, pillar.rootPosition, reducedMotion]);

  useEffect(() => {
    return () => {
      trunkCoreGeom.dispose();
      trunkAuraGeom.dispose();
    };
  }, [trunkCoreGeom, trunkAuraGeom]);

  useEffect(() => {
    growthTimeRef.current = 0;
    retractTimeRef.current = 0;
    retractDoneRef.current = false;
    focusLerpActiveRef.current = true;
  }, [pillar.id]);

  useEffect(() => {
    focusLerpActiveRef.current = true;
  }, [selectedBranchId, isMobile]);

  useEffect(() => {
    if (isClosing) {
      retractTimeRef.current = 0;
      retractDoneRef.current = false;
      if (reducedMotion) {
        retractDoneRef.current = true;
        onRetractComplete();
      }
    }
  }, [isClosing, reducedMotion, onRetractComplete]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.5);

    if (isClosing) {
      retractTimeRef.current += dt;
      if (!retractDoneRef.current && retractTimeRef.current >= RETRACT_SEC) {
        retractDoneRef.current = true;
        onRetractComplete();
      }
    } else {
      growthTimeRef.current += dt;
    }

    const trunkU = reducedMotion
      ? 1
      : isClosing
        ? Math.max(0, 1 - retractTimeRef.current / RETRACT_SEC)
        : easeOutCubic(growthTimeRef.current / TRUNK_GROW_SEC);

    const trunkSegs = Math.floor(trunkU * TUBULAR_SEGMENTS);
    const trunkCount = Math.max(0, Math.min(FULL_DRAW_COUNT, trunkSegs * RADIAL_SEGMENTS * 6));
    trunkCoreGeom.setDrawRange(0, trunkCount);
    trunkAuraGeom.setDrawRange(0, trunkCount);

    if (trunkSparkRef.current) {
      if (trunkU > 0.02 && trunkU < 0.99 && !isClosing && !reducedMotion) {
        trunkCurve.getPointAt(trunkU, _sparkPos);
        trunkSparkRef.current.visible = true;
        trunkSparkRef.current.position.copy(_sparkPos);
      } else {
        trunkSparkRef.current.visible = false;
      }
    }

    if (trunkPacketRef.current) {
      const trunkFlow = trunkU >= 0.98 && !isClosing && !reducedMotion;
      trunkPacketRef.current.visible = trunkFlow;
      if (trunkFlow) {
        const pu = (state.clock.elapsedTime * 0.65) % 1;
        trunkCurve.getPointAt(pu, _packetPos);
        trunkPacketRef.current.position.copy(_packetPos);
      }
    }

    const hubElapsed = Math.max(0, growthTimeRef.current - TRUNK_GROW_SEC * 0.85);
    const rootU = reducedMotion
      ? 1
      : isClosing
        ? Math.max(0, 1 - retractTimeRef.current / RETRACT_SEC)
        : Math.min(1, hubElapsed / HUB_GROW_SEC);

    if (!rootLabelTriggeredRef.current && rootU >= 0.82 && !isClosing) {
      rootLabelTriggeredRef.current = true;
      setRootLabelVisible(true);
    }

    if (rootGroupRef.current) {
      const s = isClosing ? rootU : springOvershoot(rootU);
      rootGroupRef.current.scale.setScalar(Math.max(0.0001, s));
      const floatY = reducedMotion ? 0 : Math.sin(state.clock.elapsedTime * 1.2) * 0.032;
      rootGroupRef.current.position.set(
        pillar.rootPosition[0],
        pillar.rootPosition[1] + floatY,
        pillar.rootPosition[2],
      );
    }
    if (rootRing1Ref.current && !reducedMotion) {
      rootRing1Ref.current.rotation.z -= dt * 0.58;
    }
    if (rootRing2Ref.current && !reducedMotion) {
      rootRing2Ref.current.rotation.z += dt * 0.42;
    }
    if (rootPulseRef.current && rootPulseMatRef.current) {
      if (reducedMotion || isClosing) {
        rootPulseRef.current.visible = false;
      } else {
        const pulseCycle = (growthTimeRef.current * 0.65) % 1;
        rootPulseRef.current.visible = true;
        const ps = 0.65 + pulseCycle * 1.55;
        rootPulseRef.current.scale.setScalar(ps);
        rootPulseMatRef.current.opacity = (1 - pulseCycle) * 0.4;
      }
    }

    if (rigGroupRef.current && !reducedMotion) {
      const targetRotY = state.pointer.x * 0.08;
      const targetRotX = -state.pointer.y * 0.045;
      rigGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        rigGroupRef.current.rotation.y,
        targetRotY,
        0.05,
      );
      rigGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        rigGroupRef.current.rotation.x,
        targetRotX,
        0.05,
      );
    }

    if (selectedBranch) {
      if (isMobile) {
        _camTargetPos.set(
          selectedBranch.position[0] * 0.68,
          selectedBranch.position[1] + 0.16,
          selectedBranch.position[2] + 6.0,
        );
        _camLookTarget.set(
          selectedBranch.position[0],
          selectedBranch.position[1] - 0.65,
          selectedBranch.position[2],
        );
      } else {
        _camTargetPos.set(
          selectedBranch.position[0] * 0.56 - 0.52,
          selectedBranch.position[1] + 0.14,
          selectedBranch.position[2] + 4.15,
        );
        _camLookTarget.set(
          selectedBranch.position[0] + 1.02,
          selectedBranch.position[1] - 0.06,
          selectedBranch.position[2],
        );
      }
    } else if (isMobile) {
      _camTargetPos.set(0, 0.45, 10.6);
      _camLookTarget.set(0, -0.25, 0);
    } else {
      _camTargetPos.set(0, 0.35, 7.75);
      _camLookTarget.set(0, 0.1, 0);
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
      <ambientLight intensity={0.64} />
      <pointLight position={[0, 4.5, 4.2]} intensity={22} color="#dbeafe" distance={18} />
      <pointLight position={[0, -0.4, 2.2]} intensity={18} color={pillar.accentHex} distance={14} />
      <pointLight position={[-4, 1.5, 3]} intensity={10} color={pillar.secondaryHex} distance={14} />

      <StarfieldBackdrop accentHex={pillar.accentHex} reducedMotion={reducedMotion} />

      <group ref={rigGroupRef}>
        {/* Grounded Base Energy Pedestal */}
        <group position={pillar.trunkBasePosition}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.36, 0.52, 0.07, 36]} />
            <meshStandardMaterial
              color="#1e293b"
              emissive={pillar.accentHex}
              emissiveIntensity={0.75}
              metalness={0.8}
              roughness={0.25}
            />
          </mesh>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.52, 0.02, 12, 48]} />
            <meshBasicMaterial color={pillar.accentHex} transparent opacity={0.85} />
          </mesh>
        </group>

        {/* Rising Illuminated Central Trunk */}
        <mesh geometry={trunkCoreGeom}>
          <meshStandardMaterial
            color={pillar.accentHex}
            emissive={pillar.accentHex}
            emissiveIntensity={1.25}
            roughness={0.2}
            metalness={0.5}
          />
        </mesh>
        <mesh geometry={trunkAuraGeom}>
          <meshBasicMaterial
            color={pillar.accentHex}
            transparent
            opacity={0.2}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh ref={trunkSparkRef} visible={false}>
          <sphereGeometry args={[0.09, 14, 14]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh ref={trunkPacketRef} visible={false}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        {/* Pillar Core Hub (Glass Gyro Assembly) */}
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
          <mesh>
            <sphereGeometry args={[0.25, 32, 32]} />
            <meshStandardMaterial
              color={pillar.accentHex}
              emissive={pillar.accentHex}
              emissiveIntensity={1.65}
              roughness={0.16}
              metalness={0.45}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.35, 32, 32]} />
            <meshStandardMaterial
              color="#e2e8f0"
              emissive={pillar.accentHex}
              emissiveIntensity={0.25}
              roughness={0.1}
              metalness={0.2}
              transparent
              opacity={0.24}
            />
          </mesh>
          <mesh ref={rootRing1Ref} rotation={[Math.PI / 2.4, 0.25, 0]}>
            <torusGeometry args={[0.46, 0.015, 16, 64]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8} />
          </mesh>
          <mesh ref={rootRing2Ref} rotation={[-Math.PI / 2.8, -0.3, 0]}>
            <torusGeometry args={[0.40, 0.012, 16, 64]} />
            <meshBasicMaterial color={pillar.secondaryHex} transparent opacity={0.72} />
          </mesh>
          <mesh ref={rootPulseRef}>
            <ringGeometry args={[0.42, 0.48, 48]} />
            <meshBasicMaterial
              ref={rootPulseMatRef}
              color={pillar.accentHex}
              transparent
              opacity={0.4}
              side={THREE.DoubleSide}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>

          {rootLabelVisible && !isClosing && (
            <Html position={[0, -0.56, 0]} center zIndexRange={[10, 2]}>
              <button
                type="button"
                className="tree-3d-root-pill"
                style={{ '--pill-accent': pillar.accentHex } as React.CSSProperties}
                onClick={(e) => {
                  e.stopPropagation();
                  onTick(560);
                  onSelectBranch(null);
                }}
              >
                <span className="tree-3d-root-dot" />
                <strong>{pillar.name}</strong>
              </button>
            </Html>
          )}
        </group>

        {pillar.branches.map((branch, idx) => (
          <BranchUnit
            key={`${pillar.id}-${branch.id}-${reducedMotion ? 'rm' : 'anim'}`}
            pillar={pillar}
            branch={branch}
            index={idx}
            selectedBranchId={selectedBranchId}
            hoveredId={hoveredId}
            isClosing={isClosing}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            growthTimeRef={growthTimeRef}
            retractTimeRef={retractTimeRef}
            onHover={setHoveredId}
            onSelect={handleSelectBranch}
            onTriggerAction={onTriggerAction}
            onCloseFocus={() => {
              onTick(540);
              onSelectBranch(null);
            }}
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
        rotateSpeed={0.55}
        minPolarAngle={Math.PI * 0.24}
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
                <span className={`tree-cadence-pill ${branch.tone}`}>{branch.badge}</span>
              </div>
              <span className="tree-node-role">{branch.role}</span>
            </button>
          );
        })}
      </div>
      {activeBranch && (
        <ProofOfWorkDossier
          pillar={pillar}
          branch={activeBranch}
          onTriggerAction={onTriggerAction}
          onCloseFocus={() => onSelectBranch(null)}
          variant="docked"
        />
      )}
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`tree-obsidian-viewport${isMobile ? ' is-mobile' : ''}`}
        style={
          {
            '--stage-accent': pillar.accentHex,
            '--stage-secondary': pillar.secondaryHex,
          } as React.CSSProperties
        }
      >
        <div className="tree-hud-topbar">
          <div className="tree-hud-title-wrap">
            <span className="tree-hud-pulse-dot" />
            <div>
              <strong>{pillar.name} · 3D Capability Tree</strong>
              <span>
                {activeBranch
                  ? `Focused on ${activeBranch.name} — ${activeBranch.role}`
                  : `${pillar.tagline} · Click any canopy node to inspect proof`}
              </span>
            </div>
          </div>

          <div className="tree-hud-controls">
            {activeBranch && (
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
              className="tree-hud-btn danger"
              onClick={() => {
                onTick(500);
                onCollapse();
              }}
            >
              Collapse ✕
            </button>
          </div>
        </div>

        <div className="tree-canvas-wrap">
          <WebGLErrorBoundary fallback={fallbackUi}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0, 0.35, 7.75], fov: 44, near: 0.1, far: 60 }}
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
                onTriggerAction={onTriggerAction}
                onTick={onTick}
              />
            </Canvas>
          </WebGLErrorBoundary>
        </div>

        <div className="tree-hud-bottombar">
          <div className="tree-node-switcher" role="tablist" aria-label="Capability nodes">
            <button
              type="button"
              role="tab"
              aria-selected={selectedBranchId === null}
              className={`tree-switch-pill${selectedBranchId === null ? ' active' : ''}`}
              onClick={() => {
                onTick(540);
                onSelectBranch(null);
              }}
            >
              Root Overview
            </button>
            {pillar.branches.map((branch) => {
              const active = selectedBranchId === branch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`tree-switch-pill${active ? ' active' : ''}`}
                  onClick={() => {
                    onTick(600);
                    onSelectBranch(active ? null : branch.id);
                  }}
                >
                  {branch.name}
                </button>
              );
            })}
          </div>
          {!isMobile && (
            <span className="tree-hud-hint">Drag to orbit · Click node for walkthrough</span>
          )}
        </div>

        <AnimatePresence mode="wait">
          {isMobile && activeBranch && !isClosing && (
            <div className="tree-mobile-dossier-dock">
              <ProofOfWorkDossier
                pillar={pillar}
                branch={activeBranch}
                onTriggerAction={onTriggerAction}
                onCloseFocus={() => {
                  onTick(540);
                  onSelectBranch(null);
                }}
                variant="docked"
              />
            </div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}