'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

export type CompanionReaction =
  | 'idle'
  | 'roam'
  | 'curious'
  | 'point'
  | 'cheer'
  | 'amazed'
  | 'wave';

export interface CompanionActorProps {
  position?: [number, number, number];
  scale?: number;
  facingYaw?: number;
  reaction?: CompanionReaction;
  pointVector?: [number, number, number] | null;
  reducedMotion?: boolean;
  phaseOffset?: number;
}

const _targetVec = new THREE.Vector3();

function createTorsoLatheGeometry(
  height: number,
  hipRadius: number,
  chestRadius: number,
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.002, 0),
    new THREE.Vector2(hipRadius * 0.72, height * 0.06),
    new THREE.Vector2(hipRadius, height * 0.24),
    new THREE.Vector2(hipRadius * 0.96, height * 0.45),
    new THREE.Vector2(chestRadius * 0.98, height * 0.72),
    new THREE.Vector2(chestRadius * 0.78, height * 0.9),
    new THREE.Vector2(0.002, height),
  ];
  return new THREE.LatheGeometry(pts, 26);
}

function createWhiskerCurves(
  side: 1 | -1,
  originX: number,
  originY: number,
  originZ: number,
  span: number,
): THREE.TubeGeometry[] {
  const angles = [0.16, 0.0, -0.18];
  return angles.map((dy, idx) => {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(originX * side, originY + (1 - idx) * 0.015, originZ),
      new THREE.Vector3(
        (originX + span * 0.45) * side,
        originY + dy * 0.08 + 0.01,
        originZ - 0.01,
      ),
      new THREE.Vector3(
        (originX + span * 0.8) * side,
        originY + dy * 0.14 - 0.01,
        originZ - 0.035,
      ),
      new THREE.Vector3(
        (originX + span) * side,
        originY + dy * 0.18 - 0.025,
        originZ - 0.06,
      ),
    );
    return new THREE.TubeGeometry(curve, 12, 0.0045, 5, false);
  });
}

function createTailGeometry(scaleLen: number, radius: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04 * scaleLen, 0.1 * scaleLen, -0.18 * scaleLen),
    new THREE.Vector3(-0.08 * scaleLen, 0.34 * scaleLen, -0.34 * scaleLen),
    new THREE.Vector3(0.06 * scaleLen, 0.56 * scaleLen, -0.26 * scaleLen),
    new THREE.Vector3(0.14 * scaleLen, 0.66 * scaleLen, -0.14 * scaleLen),
  ]);
  return new THREE.TubeGeometry(curve, 28, radius, 8, false);
}

/**
 * Articulated procedural 3D Studio Cat sculpture (slate-blue coat, cream cheeks & paws,
 * glossy catchlight eyes with animated blinking & brows, S-curve tail, and node pointing).
 */
export function CatCharacter3D({
  position = [0, 0, 0],
  scale = 1,
  facingYaw = 0.32,
  reaction = 'idle',
  pointVector = null,
  reducedMotion = false,
  phaseOffset = 0,
}: CompanionActorProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const lidLRef = useRef<THREE.Mesh | null>(null);
  const lidRRef = useRef<THREE.Mesh | null>(null);
  const browLRef = useRef<THREE.Mesh | null>(null);
  const browRRef = useRef<THREE.Mesh | null>(null);
  const armLRef = useRef<THREE.Group | null>(null);
  const armRRef = useRef<THREE.Group | null>(null);
  const legLRef = useRef<THREE.Group | null>(null);
  const legRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Group | null>(null);
  const sparkRef = useRef<THREE.Mesh | null>(null);

  const { torsoGeom, tailGeom, whiskers } = useMemo(() => {
    return {
      torsoGeom: createTorsoLatheGeometry(0.52, 0.23, 0.175),
      tailGeom: createTailGeometry(0.95, 0.028),
      whiskers: [
        ...createWhiskerCurves(1, 0.095, 0.105, 0.22, 0.22),
        ...createWhiskerCurves(-1, 0.095, 0.105, 0.22, 0.22),
      ],
    };
  }, []);

  useEffect(() => {
    return () => {
      torsoGeom.dispose();
      tailGeom.dispose();
      whiskers.forEach((g) => g.dispose());
    };
  }, [torsoGeom, tailGeom, whiskers]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + phaseOffset;
    if (!rootRef.current) return;

    // Gentle body bounce/stride
    let bobY = 0;
    let bodyTiltX = 0;
    let targetYaw = facingYaw;
    if (pointVector) {
      _targetVec.set(pointVector[0], 0, pointVector[2]);
      if (_targetVec.lengthSq() > 0.001) {
        targetYaw = Math.atan2(_targetVec.x, _targetVec.z);
      }
    }

    if (!reducedMotion) {
      if (reaction === 'roam') {
        bobY = Math.abs(Math.sin(t * 7.2)) * 0.065;
        bodyTiltX = 0.12;
      } else if (reaction === 'cheer') {
        bobY = Math.abs(Math.sin(t * 5.6)) * 0.09;
        bodyTiltX = -0.05;
      } else if (reaction === 'amazed') {
        bobY = Math.sin(t * 4.5) * 0.02 + 0.03;
        bodyTiltX = -0.08;
      } else {
        bobY = Math.sin(t * 2.1) * 0.018;
      }
    }

    rootRef.current.position.set(position[0], position[1] + bobY, position[2]);
    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      targetYaw,
      Math.min(1, delta * 7),
    );
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      bodyTiltX,
      Math.min(1, delta * 8),
    );

    // Expressive head tilt
    if (headRef.current && !reducedMotion) {
      const headPitch =
        reaction === 'point'
          ? -0.06
          : reaction === 'amazed'
            ? -0.14
            : reaction === 'curious'
              ? 0.08
              : Math.sin(t * 1.4) * 0.04;
      const headRoll =
        reaction === 'curious'
          ? 0.16
          : reaction === 'cheer'
            ? Math.sin(t * 3.8) * 0.1
            : Math.sin(t * 1.1) * 0.04;
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headPitch, 0.14);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, headRoll, 0.14);
    }

    // Periodic natural blink + reaction squint
    if (lidLRef.current && lidRRef.current) {
      const cycle = t % 3.6;
      const isBlinking = !reducedMotion && cycle > 3.44;
      const baseLidScale =
        reaction === 'amazed'
          ? 0.08
          : reaction === 'cheer'
            ? 0.34
            : isBlinking
              ? 1.05
              : 0.18;
      lidLRef.current.scale.y = THREE.MathUtils.lerp(lidLRef.current.scale.y, baseLidScale, 0.35);
      lidRRef.current.scale.y = THREE.MathUtils.lerp(lidRRef.current.scale.y, baseLidScale, 0.35);
    }

    // Dynamic brows
    if (browLRef.current && browRRef.current) {
      const browY = reaction === 'amazed' ? 0.355 : reaction === 'curious' ? 0.335 : 0.315;
      const browTilt =
        reaction === 'curious' ? 0.24 : reaction === 'point' ? -0.14 : 0.1;
      browLRef.current.position.y = THREE.MathUtils.lerp(browLRef.current.position.y, browY, 0.15);
      browRRef.current.position.y = THREE.MathUtils.lerp(
        browRRef.current.position.y,
        reaction === 'curious' ? browY - 0.016 : browY,
        0.15,
      );
      browLRef.current.rotation.z = THREE.MathUtils.lerp(browLRef.current.rotation.z, browTilt, 0.15);
      browRRef.current.rotation.z = THREE.MathUtils.lerp(
        browRRef.current.rotation.z,
        reaction === 'curious' ? -0.05 : -browTilt,
        0.15,
      );
    }

    // Ear perk/wiggle
    if (earLRef.current && earRRef.current && !reducedMotion) {
      const wiggle = reaction === 'cheer' || reaction === 'amazed' ? Math.sin(t * 9) * 0.1 : Math.sin(t * 2.2) * 0.03;
      earLRef.current.rotation.z = 0.24 + wiggle;
      earRRef.current.rotation.z = -0.24 - wiggle;
    }

    // Arms: stride, wave, or point at active node
    if (armLRef.current && armRRef.current) {
      if (reaction === 'point') {
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -0.45, 0.15);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -1.22, 0.15);
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 0.42, 0.12);
        armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, 0.12, 0.12);
      } else if (reaction === 'wave' || reaction === 'cheer') {
        const wave = reducedMotion ? 0 : Math.sin(t * 6.4) * 0.28;
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -2.35 + wave, 0.18);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -0.2, 0.15);
        armLRef.current.rotation.z = THREE.MathUtils.lerp(
          armLRef.current.rotation.z,
          reaction === 'cheer' ? 2.25 - wave : 0.35,
          0.16,
        );
        armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, 0, 0.15);
      } else if (reaction === 'amazed') {
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -1.65, 0.16);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -0.45, 0.16);
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 1.65, 0.16);
        armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, -0.45, 0.16);
      } else if (reaction === 'roam') {
        const swing = reducedMotion ? 0 : Math.sin(t * 7.2) * 0.45;
        armRRef.current.rotation.x = swing;
        armLRef.current.rotation.x = -swing;
        armRRef.current.rotation.z = -0.28;
        armLRef.current.rotation.z = 0.28;
      } else {
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -0.28, 0.12);
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 0.28, 0.12);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -0.1, 0.12);
        armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, -0.1, 0.12);
      }
    }

    // Leg gait
    if (legLRef.current && legRRef.current) {
      if (reaction === 'roam' && !reducedMotion) {
        const legSwing = Math.sin(t * 7.2) * 0.52;
        legLRef.current.rotation.x = legSwing;
        legRRef.current.rotation.x = -legSwing;
      } else {
        legLRef.current.rotation.x = THREE.MathUtils.lerp(legLRef.current.rotation.x, 0, 0.18);
        legRRef.current.rotation.x = THREE.MathUtils.lerp(legRRef.current.rotation.x, 0, 0.18);
      }
    }

    // Tail swish
    if (tailRef.current && !reducedMotion) {
      const tailSpeed = reaction === 'roam' || reaction === 'cheer' ? 4.4 : 2.1;
      tailRef.current.rotation.y = Math.sin(t * tailSpeed) * 0.34;
      tailRef.current.rotation.x = Math.cos(t * tailSpeed * 0.7) * 0.12;
    }

    if (sparkRef.current && !reducedMotion) {
      sparkRef.current.rotation.y += delta * 2.2;
      sparkRef.current.position.y = 1.38 + Math.sin(t * 4.5) * 0.04;
    }
  });
  const showSpark = reaction === 'point' || reaction === 'cheer' || reaction === 'amazed';

  return (
    <group ref={rootRef} position={position} scale={scale}>
      {/* Sculpted Upright Cat Torso + Soft Cream Bib */}
      <mesh geometry={torsoGeom} position={[0, 0.16, 0]}>
        <meshPhysicalMaterial
          color="#4c6282"
          roughness={0.44}
          metalness={0.04}
          clearcoat={0.14}
          sheen={0.7}
          sheenRoughness={0.5}
          sheenColor="#9db4d4"
        />
      </mesh>
      <mesh position={[0, 0.42, 0.14]} scale={[0.92, 1.28, 0.52]}>
        <sphereGeometry args={[0.165, 20, 16]} />
        <meshPhysicalMaterial color="#eef2f7" roughness={0.56} sheen={0.5} sheenColor="#ffffff" />
      </mesh>

      {/* Head Pivot */}
      <group ref={headRef} position={[0, 0.68, 0.02]}>
        {/* Cranium */}
        <mesh position={[0, 0.19, 0]} scale={[1.08, 0.94, 0.98]}>
          <sphereGeometry args={[0.245, 24, 20]} />
          <meshPhysicalMaterial
            color="#4c6282"
            roughness={0.42}
            clearcoat={0.16}
            sheen={0.72}
            sheenRoughness={0.48}
            sheenColor="#9db4d4"
          />
        </mesh>

        {/* Cream Puffed Cheeks + Chin */}
        <mesh position={[-0.088, 0.11, 0.19]} scale={[1.05, 0.85, 0.78]}>
          <sphereGeometry args={[0.1, 18, 14]} />
          <meshPhysicalMaterial color="#f1f5f9" roughness={0.52} sheen={0.4} />
        </mesh>
        <mesh position={[0.088, 0.11, 0.19]} scale={[1.05, 0.85, 0.78]}>
          <sphereGeometry args={[0.1, 18, 14]} />
          <meshPhysicalMaterial color="#f1f5f9" roughness={0.52} sheen={0.4} />
        </mesh>
        <mesh position={[0, 0.055, 0.17]} scale={[1.0, 0.75, 0.8]}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshPhysicalMaterial color="#f1f5f9" roughness={0.54} />
        </mesh>

        {/* Glossy Coral-Pink Nose */}
        <mesh position={[0, 0.158, 0.27]} rotation={[Math.PI * 0.62, 0, 0]}>
          <coneGeometry args={[0.042, 0.052, 12]} />
          <meshPhysicalMaterial color="#fb7185" roughness={0.16} clearcoat={1} />
        </mesh>

        {/* Sculpted Whiskers (3 Left, 3 Right) */}
        {whiskers.map((geom, idx) => (
          <mesh key={`cat-whisker-${idx}`} geometry={geom}>
            <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
          </mesh>
        ))}

        {/* Expressive Eyes + Catchlights + Blink Lids */}
        {([-1, 1] as const).map((side) => (
          <group key={`cat-eye-${side}`} position={[side * 0.084, 0.225, 0.205]}>
            <mesh scale={[0.84, 1.16, 0.52]}>
              <sphereGeometry args={[0.066, 18, 14]} />
              <meshPhysicalMaterial color="#fffef8" roughness={0.12} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, -0.005, 0.025]} scale={[0.85, 1.05, 0.45]}>
              <sphereGeometry args={[0.04, 16, 12]} />
              <meshStandardMaterial color="#10b981" roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.005, 0.032]} scale={[0.8, 1.0, 0.4]}>
              <sphereGeometry args={[0.025, 14, 10]} />
              <meshStandardMaterial color="#090d16" roughness={0.08} />
            </mesh>
            <mesh position={[0.015, 0.016, 0.039]}>
              <sphereGeometry args={[0.01, 10, 10]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh
              ref={side < 0 ? lidLRef : lidRRef}
              position={[0, 0.035, 0.01]}
              scale={[0.92, 0.18, 0.62]}
            >
              <sphereGeometry args={[0.068, 16, 12]} />
              <meshPhysicalMaterial color="#445977" roughness={0.44} />
            </mesh>
          </group>
        ))}

        {/* Articulated Eyebrows */}
        <mesh ref={browLRef} position={[-0.086, 0.315, 0.215]} rotation={[0, 0, 0.1]}>
          <capsuleGeometry args={[0.012, 0.062, 6, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh ref={browRRef} position={[0.086, 0.315, 0.215]} rotation={[0, 0, -0.1]}>
          <capsuleGeometry args={[0.012, 0.062, 6, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>

        {/* Pointed Articulated Ears + Rose Inner Lining */}
        <group ref={earLRef} position={[-0.165, 0.355, -0.02]} rotation={[0.08, 0, 0.24]}>
          <mesh>
            <coneGeometry args={[0.095, 0.22, 18]} />
            <meshPhysicalMaterial color="#4c6282" roughness={0.44} sheen={0.6} />
          </mesh>
          <mesh position={[0.005, -0.01, 0.042]} scale={[0.58, 0.72, 0.45]}>
            <coneGeometry args={[0.082, 0.17, 14]} />
            <meshPhysicalMaterial color="#f9a8d4" roughness={0.55} />
          </mesh>
        </group>
        <group ref={earRRef} position={[0.165, 0.355, -0.02]} rotation={[0.08, 0, -0.24]}>
          <mesh>
            <coneGeometry args={[0.095, 0.22, 18]} />
            <meshPhysicalMaterial color="#4c6282" roughness={0.44} sheen={0.6} />
          </mesh>
          <mesh position={[-0.005, -0.01, 0.042]} scale={[0.58, 0.72, 0.45]}>
            <coneGeometry args={[0.082, 0.17, 14]} />
            <meshPhysicalMaterial color="#f9a8d4" roughness={0.55} />
          </mesh>
        </group>
      </group>

      {/* Left & Right Articulated Arms + White Paws */}
      <group ref={armLRef} position={[-0.2, 0.59, 0.03]}>
        <mesh position={[-0.03, -0.11, 0]} rotation={[0, 0, -0.15]}>
          <capsuleGeometry args={[0.044, 0.18, 8, 12]} />
          <meshPhysicalMaterial color="#4c6282" roughness={0.44} />
        </mesh>
        <mesh position={[-0.05, -0.23, 0.03]} scale={[1.1, 0.9, 1.25]}>
          <sphereGeometry args={[0.062, 14, 12]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>
      <group ref={armRRef} position={[0.2, 0.59, 0.03]}>
        <mesh position={[0.03, -0.11, 0]} rotation={[0, 0, 0.15]}>
          <capsuleGeometry args={[0.044, 0.18, 8, 12]} />
          <meshPhysicalMaterial color="#4c6282" roughness={0.44} />
        </mesh>
        <mesh position={[0.05, -0.23, 0.03]} scale={[1.1, 0.9, 1.25]}>
          <sphereGeometry args={[0.062, 14, 12]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
      </group>

      {/* Left & Right Legs + Soft Cream Feet (Rest Sole cleanly at y = 0) */}
      <group ref={legLRef} position={[-0.105, 0.21, 0.02]}>
        <mesh position={[0, -0.09, 0]}>
          <capsuleGeometry args={[0.056, 0.1, 8, 12]} />
          <meshPhysicalMaterial color="#4c6282" roughness={0.44} />
        </mesh>
        <mesh position={[0, -0.165, 0.05]} scale={[0.92, 0.55, 1.45]}>
          <sphereGeometry args={[0.072, 16, 12]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.48} />
        </mesh>
      </group>
      <group ref={legRRef} position={[0.105, 0.21, 0.02]}>
        <mesh position={[0, -0.09, 0]}>
          <capsuleGeometry args={[0.056, 0.1, 8, 12]} />
          <meshPhysicalMaterial color="#4c6282" roughness={0.44} />
        </mesh>
        <mesh position={[0, -0.165, 0.05]} scale={[0.92, 0.55, 1.45]}>
          <sphereGeometry args={[0.072, 16, 12]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.48} />
        </mesh>
      </group>

      {/* S-Curved Sweeping Tail + White Tip Tuft */}
      <group ref={tailRef} position={[0, 0.24, -0.19]}>
        <mesh geometry={tailGeom}>
          <meshPhysicalMaterial color="#4c6282" roughness={0.44} sheen={0.6} />
        </mesh>
        <mesh position={[0.135, 0.625, -0.13]}>
          <sphereGeometry args={[0.044, 14, 12]} />
          <meshPhysicalMaterial color="#f8fafc" roughness={0.48} />
        </mesh>
      </group>

      {/* Floating 3D Crystal Reaction Accent Above Head */}
      {showSpark && (
        <mesh ref={sparkRef} position={[0, 1.38, 0.05]} scale={[0.7, 1.15, 0.7]}>
          <octahedronGeometry args={[0.065, 0]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive={reaction === 'amazed' ? '#fb7185' : '#fde047'}
            emissiveIntensity={1.6}
            roughness={0.18}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Articulated procedural 3D Caramel Studio Mouse companion with cupped wide ears,
 * pointed snout, blinking catchlight eyes, whippy tail, and animated node reactions.
 */
export function MouseCharacter3D({
  position = [0, 0, 0],
  scale = 1,
  facingYaw = -0.25,
  reaction = 'idle',
  pointVector = null,
  showCheese = false,
  reducedMotion = false,
  phaseOffset = 1.4,
}: CompanionActorProps & { showCheese?: boolean }) {
  const rootRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const lidLRef = useRef<THREE.Mesh | null>(null);
  const lidRRef = useRef<THREE.Mesh | null>(null);
  const armLRef = useRef<THREE.Group | null>(null);
  const armRRef = useRef<THREE.Group | null>(null);
  const legLRef = useRef<THREE.Group | null>(null);
  const legRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Group | null>(null);

  const { torsoGeom, tailGeom, cheeseGeom, whiskers } = useMemo(() => {
    const cheeseShape = new THREE.Shape();
    cheeseShape.moveTo(0, 0);
    cheeseShape.lineTo(0.14, 0.045);
    cheeseShape.lineTo(0.03, 0.14);
    cheeseShape.closePath();
    const wedge = new THREE.ExtrudeGeometry(cheeseShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    wedge.center();

    return {
      torsoGeom: createTorsoLatheGeometry(0.36, 0.175, 0.125),
      tailGeom: createTailGeometry(0.75, 0.014),
      cheeseGeom: wedge,
      whiskers: [
        ...createWhiskerCurves(1, 0.06, 0.06, 0.24, 0.17),
        ...createWhiskerCurves(-1, 0.06, 0.06, 0.24, 0.17),
      ],
    };
  }, []);

  useEffect(() => {
    return () => {
      torsoGeom.dispose();
      tailGeom.dispose();
      cheeseGeom.dispose();
      whiskers.forEach((g) => g.dispose());
    };
  }, [torsoGeom, tailGeom, cheeseGeom, whiskers]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime + phaseOffset;
    if (!rootRef.current) return;

    let bobY = 0;
    let bodyTiltX = 0;
    let targetYaw = facingYaw;
    if (pointVector) {
      _targetVec.set(pointVector[0], 0, pointVector[2]);
      if (_targetVec.lengthSq() > 0.001) {
        targetYaw = Math.atan2(_targetVec.x, _targetVec.z);
      }
    }

    if (!reducedMotion) {
      if (reaction === 'roam') {
        bobY = Math.abs(Math.sin(t * 9.5)) * 0.08;
        bodyTiltX = 0.15;
      } else if (reaction === 'cheer' || reaction === 'amazed') {
        bobY = Math.abs(Math.sin(t * 6.8)) * 0.11;
      } else {
        bobY = Math.sin(t * 2.8) * 0.016;
      }
    }

    rootRef.current.position.set(position[0], position[1] + bobY, position[2]);
    rootRef.current.rotation.y = THREE.MathUtils.lerp(
      rootRef.current.rotation.y,
      targetYaw,
      Math.min(1, delta * 8),
    );
    rootRef.current.rotation.x = THREE.MathUtils.lerp(
      rootRef.current.rotation.x,
      bodyTiltX,
      Math.min(1, delta * 8),
    );

    if (headRef.current && !reducedMotion) {
      const pitch = reaction === 'curious' ? 0.12 : reaction === 'point' ? -0.1 : Math.sin(t * 2.1) * 0.05;
      const roll = reaction === 'curious' ? -0.22 : Math.sin(t * 1.6) * 0.05;
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, pitch, 0.16);
      headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, roll, 0.16);
    }

    if (lidLRef.current && lidRRef.current) {
      const cycle = t % 2.9;
      const isBlinking = !reducedMotion && cycle > 2.75;
      const lidScale = reaction === 'amazed' ? 0.06 : isBlinking ? 1.05 : 0.16;
      lidLRef.current.scale.y = THREE.MathUtils.lerp(lidLRef.current.scale.y, lidScale, 0.35);
      lidRRef.current.scale.y = THREE.MathUtils.lerp(lidRRef.current.scale.y, lidScale, 0.35);
    }

    if (earLRef.current && earRRef.current && !reducedMotion) {
      const earBob = reaction === 'cheer' || reaction === 'roam' ? Math.sin(t * 8.5) * 0.12 : Math.sin(t * 2.6) * 0.04;
      earLRef.current.rotation.z = 0.25 + earBob;
      earRRef.current.rotation.z = -0.25 - earBob;
    }

    if (armLRef.current && armRRef.current) {
      if (reaction === 'point') {
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -0.5, 0.18);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -1.25, 0.18);
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 0.55, 0.14);
      } else if (reaction === 'cheer' || reaction === 'wave') {
        const wave = reducedMotion ? 0 : Math.sin(t * 7.5) * 0.32;
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 2.2 - wave, 0.18);
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -2.2 + wave, 0.18);
      } else if (reaction === 'roam') {
        const swing = reducedMotion ? 0 : Math.sin(t * 9.5) * 0.52;
        armLRef.current.rotation.x = -swing;
        armRRef.current.rotation.x = swing;
        armLRef.current.rotation.z = 0.32;
        armRRef.current.rotation.z = -0.32;
      } else {
        armLRef.current.rotation.z = THREE.MathUtils.lerp(armLRef.current.rotation.z, 0.32, 0.14);
        armRRef.current.rotation.z = THREE.MathUtils.lerp(armRRef.current.rotation.z, -0.32, 0.14);
        armLRef.current.rotation.x = THREE.MathUtils.lerp(armLRef.current.rotation.x, -0.15, 0.14);
        armRRef.current.rotation.x = THREE.MathUtils.lerp(armRRef.current.rotation.x, -0.15, 0.14);
      }
    }

    if (legLRef.current && legRRef.current) {
      if (reaction === 'roam' && !reducedMotion) {
        const legSwing = Math.sin(t * 9.5) * 0.58;
        legLRef.current.rotation.x = legSwing;
        legRRef.current.rotation.x = -legSwing;
      } else {
        legLRef.current.rotation.x = THREE.MathUtils.lerp(legLRef.current.rotation.x, 0, 0.18);
        legRRef.current.rotation.x = THREE.MathUtils.lerp(legRRef.current.rotation.x, 0, 0.18);
      }
    }

    if (tailRef.current && !reducedMotion) {
      tailRef.current.rotation.y = Math.sin(t * 5.2) * 0.42;
      tailRef.current.rotation.x = Math.cos(t * 3.8) * 0.15;
    }
  });

  return (
    <group ref={rootRef} position={position} scale={scale}>
      {/* Sculpted Warm Caramel Mouse Torso + Cream Belly */}
      <mesh geometry={torsoGeom} position={[0, 0.11, 0]}>
        <meshPhysicalMaterial
          color="#b97b49"
          roughness={0.44}
          clearcoat={0.14}
          sheen={0.72}
          sheenColor="#f3cca6"
        />
      </mesh>
      <mesh position={[0, 0.28, 0.095]} scale={[0.92, 1.18, 0.55]}>
        <sphereGeometry args={[0.12, 18, 14]} />
        <meshPhysicalMaterial color="#f6e3cb" roughness={0.55} />
      </mesh>

      {/* Head Pivot */}
      <group ref={headRef} position={[0, 0.46, 0.02]}>
        <mesh position={[0, 0.12, 0]} scale={[1.05, 0.94, 1.02]}>
          <sphereGeometry args={[0.175, 22, 18]} />
          <meshPhysicalMaterial
            color="#b97b49"
            roughness={0.42}
            clearcoat={0.16}
            sheen={0.7}
            sheenColor="#f3cca6"
          />
        </mesh>

        {/* Tapered Forward Mouse Snout + Tan Cream Muzzle */}
        <mesh position={[0, 0.068, 0.165]} scale={[0.76, 0.68, 1.3]}>
          <sphereGeometry args={[0.105, 18, 14]} />
          <meshPhysicalMaterial color="#ecc9a5" roughness={0.5} />
        </mesh>

        {/* Glossy Onyx Button Nose */}
        <mesh position={[0, 0.082, 0.305]}>
          <sphereGeometry args={[0.028, 14, 12]} />
          <meshPhysicalMaterial color="#0f172a" roughness={0.1} clearcoat={1} />
        </mesh>

        {whiskers.map((geom, idx) => (
          <mesh key={`mouse-whisker-${idx}`} geometry={geom}>
            <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
          </mesh>
        ))}

        {/* Big Expressive Eyes */}
        {([-1, 1] as const).map((side) => (
          <group key={`mouse-eye-${side}`} position={[side * 0.068, 0.145, 0.16]}>
            <mesh scale={[0.88, 1.15, 0.55]}>
              <sphereGeometry args={[0.052, 16, 12]} />
              <meshPhysicalMaterial color="#fffef8" roughness={0.12} clearcoat={0.9} />
            </mesh>
            <mesh position={[0, -0.004, 0.022]} scale={[0.82, 1.02, 0.45]}>
              <sphereGeometry args={[0.031, 14, 10]} />
              <meshStandardMaterial color="#0f172a" roughness={0.1} />
            </mesh>
            <mesh position={[0.012, 0.014, 0.032]}>
              <sphereGeometry args={[0.01, 10, 10]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            <mesh
              ref={side < 0 ? lidLRef : lidRRef}
              position={[0, 0.028, 0.008]}
              scale={[0.92, 0.16, 0.62]}
            >
              <sphereGeometry args={[0.054, 14, 10]} />
              <meshPhysicalMaterial color="#a66b3c" roughness={0.44} />
            </mesh>
          </group>
        ))}

        {/* Oversized Iconic Cupped Round Mouse Ears */}
        <group ref={earLRef} position={[-0.165, 0.255, -0.02]} rotation={[0.25, 0.22, 0.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.142, 0.138, 0.032, 24]} />
            <meshPhysicalMaterial color="#b97b49" roughness={0.44} sheen={0.6} />
          </mesh>
          <mesh position={[0.005, -0.005, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.104, 0.104, 0.014, 22]} />
            <meshPhysicalMaterial color="#fbcfe8" roughness={0.58} />
          </mesh>
        </group>
        <group ref={earRRef} position={[0.165, 0.255, -0.02]} rotation={[0.25, -0.22, -0.25]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.142, 0.138, 0.032, 24]} />
            <meshPhysicalMaterial color="#b97b49" roughness={0.44} sheen={0.6} />
          </mesh>
          <mesh position={[-0.005, -0.005, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.104, 0.104, 0.014, 22]} />
            <meshPhysicalMaterial color="#fbcfe8" roughness={0.58} />
          </mesh>
        </group>
      </group>

      {/* Arms + Optional Mini 3D Golden Cheese Wedge Prop */}
      <group ref={armLRef} position={[-0.14, 0.4, 0.02]}>
        <mesh position={[-0.02, -0.07, 0]}>
          <capsuleGeometry args={[0.03, 0.12, 6, 10]} />
          <meshPhysicalMaterial color="#b97b49" roughness={0.45} />
        </mesh>
        <mesh position={[-0.035, -0.15, 0.02]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <meshPhysicalMaterial color="#ecc9a5" roughness={0.5} />
        </mesh>
        {showCheese && (
          <mesh geometry={cheeseGeom} position={[-0.05, -0.16, 0.11]} rotation={[0.3, 0.5, 0.2]}>
            <meshPhysicalMaterial color="#fbbf24" roughness={0.28} clearcoat={0.45} />
          </mesh>
        )}
      </group>
      <group ref={armRRef} position={[0.14, 0.4, 0.02]}>
        <mesh position={[0.02, -0.07, 0]}>
          <capsuleGeometry args={[0.03, 0.12, 6, 10]} />
          <meshPhysicalMaterial color="#b97b49" roughness={0.45} />
        </mesh>
        <mesh position={[0.035, -0.15, 0.02]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <meshPhysicalMaterial color="#ecc9a5" roughness={0.5} />
        </mesh>
      </group>

      {/* Feet Resting Cleanly at y = 0 */}
      <group ref={legLRef} position={[-0.075, 0.14, 0.02]}>
        <mesh position={[0, -0.06, 0]}>
          <capsuleGeometry args={[0.04, 0.06, 6, 10]} />
          <meshPhysicalMaterial color="#b97b49" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.115, 0.045]} scale={[0.9, 0.5, 1.55]}>
          <sphereGeometry args={[0.052, 14, 10]} />
          <meshPhysicalMaterial color="#ecc9a5" roughness={0.5} />
        </mesh>
      </group>
      <group ref={legRRef} position={[0.075, 0.14, 0.02]}>
        <mesh position={[0, -0.06, 0]}>
          <capsuleGeometry args={[0.04, 0.06, 6, 10]} />
          <meshPhysicalMaterial color="#b97b49" roughness={0.45} />
        </mesh>
        <mesh position={[0, -0.115, 0.045]} scale={[0.9, 0.5, 1.55]}>
          <sphereGeometry args={[0.052, 14, 10]} />
          <meshPhysicalMaterial color="#ecc9a5" roughness={0.5} />
        </mesh>
      </group>

      {/* Whippy Curved Pink Mouse Tail */}
      <group ref={tailRef} position={[0, 0.16, -0.14]}>
        <mesh geometry={tailGeom}>
          <meshPhysicalMaterial color="#f4a6b8" roughness={0.42} clearcoat={0.2} />
        </mesh>
      </group>
    </group>
  );
}