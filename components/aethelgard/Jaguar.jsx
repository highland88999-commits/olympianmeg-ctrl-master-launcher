'use client';
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  JAGUAR_RADIUS,
  createJaguarState,
  jaguarCoatTexture,
  stepJaguar,
} from '@/lib/aethelgard/jaguar';

// AETHELGARD jaguar — the actual animal in the den (Dec 16 2026).
// CHECKED: the den had only two floating eye spheres; no jaguar body
// existed anywhere in the realm. This is an original procedural model
// (stocky jaguar build: deep chest, broad head, short thick tail —
// not a leopard) wearing the procedural rosette coat from
// lib/aethelgard/jaguar.js. Behaviour lives in that module too:
// idle in the den mouth, prowl the clearing, stalk + warning pounce
// when a walker comes close, retreat, cool down. No new lights —
// the night eye-glow is a basic material, same law as the old eyes.
//
// Props: nightFactor 0..1 (eye glow), active (walk mode: the camera
// is a walker the jaguar can stalk), sharedRef (publishes the solid
// body circle {x,z,r} for the walk rig's collision push-out).

const COAT_REPEAT = [2.2, 1.4];

function Leg({ hipRef, kneeRef, position, coatMat, creamMat, darkMat }) {
  return (
    <group ref={hipRef} position={position}>
      {/* upper leg — thick, jaguar-strong */}
      <mesh position={[0, -0.21, 0]} material={coatMat}>
        <capsuleGeometry args={[0.115, 0.24, 4, 10]} />
      </mesh>
      <group ref={kneeRef} position={[0, -0.42, 0]}>
        {/* lower leg */}
        <mesh position={[0, -0.19, 0]} material={coatMat}>
          <capsuleGeometry args={[0.085, 0.22, 4, 10]} />
        </mesh>
        {/* big paw */}
        <mesh position={[0, -0.4, 0.05]} scale={[1, 0.62, 1.35]} material={creamMat}>
          <sphereGeometry args={[0.11, 12, 10]} />
        </mesh>
        {/* toe beans hint */}
        <mesh position={[0, -0.445, 0.13]} scale={[1.4, 0.4, 0.8]} material={darkMat}>
          <sphereGeometry args={[0.055, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
}

// One tail link; nests the next so rotations chain down the tail.
function TailSegment({ depth, tailRefs, coatMat, darkMat }) {
  return (
    <group
      ref={(el) => { tailRefs.current[depth] = el; }}
      position={depth === 0 ? [0, 0, 0] : [0, -0.17, -0.05]}
    >
      <mesh position={[0, -0.1, -0.03]} material={depth === 4 ? darkMat : coatMat}>
        <capsuleGeometry args={[0.075 - depth * 0.008, 0.14, 4, 10]} />
      </mesh>
      {depth < 4 && (
        <TailSegment depth={depth + 1} tailRefs={tailRefs} coatMat={coatMat} darkMat={darkMat} />
      )}
    </group>
  );
}

export default function Jaguar({ nightFactor = 0, active = false, sharedRef }) {
  const { camera } = useThree();
  const state = useRef(null);
  if (!state.current) state.current = createJaguarState();

  const rootRef = useRef();
  const bodyRef = useRef();
  const headRef = useRef();
  const earLRef = useRef();
  const earRRef = useRef();
  const tailRefs = useRef([]);
  const legRefs = useRef({}); // FL FR BL BR -> {hip, knee}
  const eyeMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffb02e' }), []);

  const mats = useMemo(() => {
    const coatTex = jaguarCoatTexture();
    coatTex.repeat.set(COAT_REPEAT[0], COAT_REPEAT[1]);
    const mats = {
      coat: new THREE.MeshStandardMaterial({ map: coatTex, roughness: 0.92 }),
      cream: new THREE.MeshStandardMaterial({ color: '#e8d9b8', roughness: 0.95 }),
      dark: new THREE.MeshStandardMaterial({ color: '#2b1d12', roughness: 0.9 }),
      nose: new THREE.MeshStandardMaterial({ color: '#7a3b34', roughness: 0.65 }),
      head: new THREE.MeshStandardMaterial({ color: '#c98f3d', roughness: 0.92 }),
      legs: new THREE.MeshStandardMaterial({ color: '#c98f3d', roughness: 0.92 }),
      tail: new THREE.MeshStandardMaterial({ color: '#b57f34', roughness: 0.92 }),
    };
    // Dec 16 delivered wraps swap in over the procedural coat.
    const loader = new THREE.TextureLoader();
    const swap = (mat, file, rx = 1, ry = 1) => loader.load(`/textures/aethelgard/${file}`, (tex) => {
      tex.wrapS = THREE.MirroredRepeatWrapping; tex.wrapT = THREE.MirroredRepeatWrapping;
      tex.repeat.set(rx, ry); tex.colorSpace = THREE.SRGBColorSpace;
      mat.map = tex; mat.color.set('#ffffff'); mat.needsUpdate = true;
    });
    swap(mats.coat, 'jaguar-coat-rosette.jpg', COAT_REPEAT[0], COAT_REPEAT[1]);
    swap(mats.head, 'jaguar-head-face.jpg');
    swap(mats.cream, 'jaguar-belly-cream.jpg');
    swap(mats.legs, 'jaguar-legs-paws.jpg');
    swap(mats.tail, 'jaguar-tail.jpg');
    return mats;
  }, []);

  useFrame((frameState, rawDt) => {
    const s = state.current;
    const t = frameState.clock.elapsedTime;
    const player = active
      ? { x: camera.position.x, z: camera.position.z }
      : null;
    stepJaguar(s, rawDt, player);

    if (sharedRef) {
      sharedRef.current = { x: s.x, z: s.z, r: JAGUAR_RADIUS };
    }
    const root = rootRef.current;
    if (!root) return;
    root.position.set(s.x, s.y, s.z);
    root.rotation.y = s.heading;

    const crouch = s.crouch;
    const leapArc = s.mode === 'pounce' ? Math.sin(s.leap * Math.PI) : 0;
    const breathe = Math.sin(t * 1.7) * 0.012;
    const bob = s.speed > 0.05 && s.mode !== 'pounce'
      ? Math.abs(Math.sin(s.gait)) * 0.035
      : 0;

    const body = bodyRef.current;
    if (body) {
      body.position.y = 0.86 - crouch * 0.3 + bob + breathe;
      body.rotation.x = crouch * 0.14 - leapArc * 0.38;
      body.rotation.z = s.speed > 0.05 ? Math.sin(s.gait) * 0.03 : 0;
      const squash = 1 + breathe * 1.6;
      body.scale.set(squash, 1, 1);
    }

    const head = headRef.current;
    if (head) {
      if (s.mode === 'idle') {
        // Slow scan of the clearing, ears up.
        head.rotation.y = Math.sin(t * 0.45) * 0.55;
        head.rotation.x = Math.sin(t * 0.3) * 0.08;
      } else if (s.mode === 'stalk' || s.mode === 'recover') {
        head.rotation.y *= 0.8;
        head.rotation.x = 0.22; // chin low, eyes locked forward
      } else if (s.mode === 'pounce') {
        head.rotation.y *= 0.8;
        head.rotation.x = -0.18 * leapArc;
      } else {
        head.rotation.y = Math.sin(t * 0.8) * 0.12;
        head.rotation.x = Math.sin(s.gait * 2) * 0.04;
      }
    }
    // Ear twitches — brief, alternating, deterministic from the clock.
    const twitchL = Math.max(0, Math.sin(t * 0.9)) > 0.985 ? 0.5 : 0;
    const twitchR = Math.max(0, Math.sin(t * 0.9 + 2.4)) > 0.985 ? 0.5 : 0;
    if (earLRef.current) earLRef.current.rotation.z = 0.25 + twitchL - crouch * 0.35;
    if (earRRef.current) earRRef.current.rotation.z = -0.25 - twitchR + crouch * 0.35;

    // Legs: diagonal pairs (FL+BR, FR+BL) swing together.
    const amp = s.mode === 'stalk' ? 0.3 : s.mode === 'retreat' ? 0.62 : 0.46;
    const phases = { FL: 0, BR: 0, FR: Math.PI, BL: Math.PI };
    for (const key of Object.keys(phases)) {
      const leg = legRefs.current[key];
      if (!leg || !leg.hip || !leg.knee) continue;
      if (s.mode === 'pounce') {
        const front = key === 'FL' || key === 'FR';
        leg.hip.rotation.x = front ? -1.05 * leapArc - 0.15 : 0.95 * leapArc + 0.1;
        leg.knee.rotation.x = front ? 0.35 * leapArc : -0.5 * leapArc;
      } else if (s.speed > 0.05) {
        const ph = s.gait + phases[key];
        leg.hip.rotation.x = Math.sin(ph) * amp - crouch * 0.18;
        leg.knee.rotation.x = Math.max(0, -Math.cos(ph)) * amp * 1.15 + crouch * 0.3;
      } else {
        leg.hip.rotation.x = -crouch * 0.35;
        leg.knee.rotation.x = crouch * 0.55;
      }
    }

    // Tail: chained segments, lash speeds up in the stalk.
    const lash = s.mode === 'stalk' || s.mode === 'recover' ? 5.2 : 1.6;
    tailRefs.current.forEach((seg, i) => {
      if (!seg) return;
      seg.rotation.y = Math.sin(t * lash - i * 0.85) * (0.14 + i * 0.07);
      seg.rotation.x = (i === 0 ? 0.5 - leapArc * 0.7 + crouch * 0.35 : 0.16)
        + Math.sin(t * lash * 0.7 - i) * 0.05;
    });

    // Eyes: amber by day, glowing in the dark (the old den eyes,
    // now attached to the animal they belonged to).
    const glow = 0.55 + nightFactor * 1.15;
    eyeMat.color.setRGB(1.0 * glow, 0.69 * glow, 0.18 * glow);
  });

  const legAt = (key, position) => (
    <Leg
      key={key}
      position={position}
      coatMat={mats.legs}
      creamMat={mats.cream}
      darkMat={mats.dark}
      hipRef={(el) => {
        legRefs.current[key] = { ...(legRefs.current[key] || {}), hip: el };
      }}
      kneeRef={(el) => {
        legRefs.current[key] = { ...(legRefs.current[key] || {}), knee: el };
      }}
    />
  );

  return (
    <group ref={rootRef}>
      <group ref={bodyRef} position={[0, 0.86, 0]}>
        {/* torso — deep-chested, stocky; forward is +z */}
        <mesh scale={[0.42, 0.44, 0.88]} material={mats.coat}>
          <sphereGeometry args={[1, 24, 18]} />
        </mesh>
        {/* chest / shoulders */}
        <mesh position={[0, 0.02, 0.52]} scale={[0.44, 0.46, 0.5]} material={mats.coat}>
          <sphereGeometry args={[1, 20, 16]} />
        </mesh>
        {/* hips */}
        <mesh position={[0, 0.04, -0.55]} scale={[0.4, 0.42, 0.46]} material={mats.coat}>
          <sphereGeometry args={[1, 20, 16]} />
        </mesh>
        {/* cream belly */}
        <mesh position={[0, -0.3, 0.05]} scale={[0.34, 0.26, 0.78]} material={mats.cream}>
          <sphereGeometry args={[1, 18, 14]} />
        </mesh>
        {/* neck */}
        <mesh position={[0, 0.18, 0.82]} rotation={[0.7, 0, 0]} material={mats.coat}>
          <capsuleGeometry args={[0.27, 0.3, 4, 12]} />
        </mesh>

        {/* head — broad jaguar skull, short muzzle */}
        <group ref={headRef} position={[0, 0.34, 1.02]}>
          <mesh scale={[0.34, 0.32, 0.36]} material={mats.head}>
            <sphereGeometry args={[1, 22, 18]} />
          </mesh>
          {/* cheeks / jaw */}
          <mesh position={[0, -0.13, 0.1]} scale={[0.3, 0.22, 0.3]} material={mats.cream}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
          {/* muzzle */}
          <mesh position={[0, -0.08, 0.34]} scale={[0.2, 0.16, 0.2]} material={mats.cream}>
            <sphereGeometry args={[1, 16, 12]} />
          </mesh>
          {/* nose */}
          <mesh position={[0, -0.02, 0.52]} scale={[1.25, 0.7, 0.6]} material={mats.nose}>
            <sphereGeometry args={[0.055, 10, 8]} />
          </mesh>
          {/* eyes */}
          {[-0.14, 0.14].map((dx, i) => (
            <mesh key={`eye${i}`} position={[dx, 0.07, 0.3]} material={eyeMat}>
              <sphereGeometry args={[0.045, 12, 10]} />
            </mesh>
          ))}
          {/* rounded ears, cream inner */}
          {[-1, 1].map((side) => (
            <group
              key={`ear${side}`}
              ref={side < 0 ? earLRef : earRRef}
              position={[side * 0.24, 0.28, -0.02]}
              rotation={[0, 0, side * -0.25]}
            >
              <mesh scale={[1, 1, 0.45]} material={mats.coat}>
                <sphereGeometry args={[0.11, 12, 10]} />
              </mesh>
              <mesh position={[0, 0, 0.035]} scale={[0.62, 0.62, 0.3]} material={mats.cream}>
                <sphereGeometry args={[0.11, 10, 8]} />
              </mesh>
            </group>
          ))}
          {/* whiskers */}
          {[-1, 1].map((side) => [0, 1, 2].map((w) => (
            <mesh
              key={`wh${side}-${w}`}
              position={[side * 0.3, -0.06 - w * 0.035, 0.42]}
              rotation={[0, side * (1.15 - w * 0.12), side * (0.12 - w * 0.1)]}
              material={mats.cream}
            >
              <cylinderGeometry args={[0.0035, 0.0015, 0.42, 4]} />
            </mesh>
          )))}
        </group>

        {/* tail — short and thick for a big cat, chained segments */}
        <group position={[0, 0.16, -0.92]}>
          <TailSegment depth={0} tailRefs={tailRefs} coatMat={mats.tail} darkMat={mats.dark} />
        </group>
      </group>

      {/* legs hang from the root so feet stay planted while the
          body bobs and crouches above them */}
      {legAt('FL', [-0.27, 0.84, 0.58])}
      {legAt('FR', [0.27, 0.84, 0.58])}
      {legAt('BL', [-0.28, 0.86, -0.58])}
      {legAt('BR', [0.28, 0.86, -0.58])}
    </group>
  );
}
