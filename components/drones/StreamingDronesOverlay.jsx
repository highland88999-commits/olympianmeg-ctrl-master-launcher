'use client';

// components/drones/StreamingDronesOverlay.jsx — the streaming
// drones in EVERY 3D world (Merlin, Dec 22 2026: "the streaming
// drones follow user everywhere they go as long as it's within a
// 3d world").
//
// Mounted by ControlsCore (the universal 3D overlay), so every
// realm on the core gets them; exempt hosts pass
// hideStreamingDrones (Mars 2). The hub keeps its world-space
// DroneSwarm inside its own scene — this overlay is for everywhere
// else, where ControlsCore has no handle on the host camera.
//
// Honest shape: this is a SCREEN-space follow — its own small
// transparent R3F canvas over the game screen, 4 drones in
// formation around screen centre (where the character sits),
// upper-third side slots, gentle bob, lag/sway behind pointer
// movement (lib/drones/drone-follow.js). It is a second WebGL
// context on top of the realm's own; kept cheap on purpose:
// dpr 1, alpha, no shadows, ~24 small meshes, shared materials,
// pointer-events none so it can never eat a tap or a joystick
// drag. prefers-reduced-motion pins the static formation and
// stops the render loop (frameloop demand).

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  DRONE_BODY_COLOR,
  DRONE_PANEL_COLOR,
  DRONE_GOLD,
  DRONE_LENS_COLOR,
  DRONE_LENS_METALNESS,
  DRONE_LENS_ROUGHNESS,
  DRONE_GOLD_EMISSIVE_INTENSITY,
} from '@/lib/drones/drone-look';
import { spawnFollowState, stepFollow, swayImpulse, slotToWorld } from '@/lib/drones/drone-follow';

// Overlay body radius in canvas world units (camera z 6, fov 50:
// viewport height ~5.6, so a drone reads ~45 px on a phone).
const R = 0.14;

function OverlayDrone({ mats }) {
  return (
    <group>
      {/* Gunmetal sphere body (drone-look constants; no wrap fetch —
          the overlay stays light, the hub swarm wears the wraps). */}
      <mesh material={mats.body}>
        <sphereGeometry args={[R, 24, 24]} />
      </mesh>
      {/* Panel seam. */}
      <mesh material={mats.panel} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R * 1.001, 0.004, 8, 40]} />
      </mesh>
      {/* Gold omega double-arch inlays. */}
      <mesh material={mats.gold} position={[-R * 0.32, -R * 0.08, R * 0.88]}>
        <torusGeometry args={[R * 0.28, R * 0.045, 8, 24, Math.PI]} />
      </mesh>
      <mesh material={mats.gold} position={[R * 0.32, -R * 0.08, R * 0.88]}>
        <torusGeometry args={[R * 0.28, R * 0.045, 8, 24, Math.PI]} />
      </mesh>
      {/* Lens: glossy black one-way mirror + smaller gold omega. */}
      <mesh material={mats.lens} position={[0, -R * 0.08, R * 0.99]}>
        <circleGeometry args={[R * 0.42, 24]} />
      </mesh>
      <mesh material={mats.gold} position={[0, -R * 0.14, R * 1.0]}>
        <torusGeometry args={[R * 0.2, R * 0.04, 8, 24, Math.PI]} />
      </mesh>
    </group>
  );
}

function Formation({ reducedMotion, swayRef }) {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = spawnFollowState();
  const groupRefs = useRef([]);
  // Shared materials across the 4 drones, built once imperatively
  // (ref-captured JSX materials would land after first render).
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: DRONE_BODY_COLOR, metalness: 0.85, roughness: 0.35 }),
    panel: new THREE.MeshStandardMaterial({ color: DRONE_PANEL_COLOR, metalness: 0.7, roughness: 0.5 }),
    gold: new THREE.MeshStandardMaterial({
      color: DRONE_GOLD, emissive: DRONE_GOLD,
      emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY, metalness: 0.6, roughness: 0.3,
    }),
    lens: new THREE.MeshStandardMaterial({
      color: DRONE_LENS_COLOR, metalness: DRONE_LENS_METALNESS, roughness: DRONE_LENS_ROUGHNESS,
    }),
  }), []);
  useEffect(() => () => { Object.values(mats).forEach((m) => m.dispose()); }, [mats]);

  useFrame((state, delta) => {
    const follow = stateRef.current;
    if (swayRef.current.x || swayRef.current.y) {
      swayImpulse(follow, swayRef.current.x, swayRef.current.y);
      swayRef.current.x = 0;
      swayRef.current.y = 0;
    }
    stepFollow(follow, {
      t: state.clock.elapsedTime,
      dt: Math.min(delta, 0.05),
      reducedMotion,
    });
    const { width, height } = state.viewport;
    follow.drones.forEach((d, i) => {
      const g = groupRefs.current[i];
      if (!g) return;
      const w = slotToWorld(d, width, height);
      g.position.set(w.x, w.y, 0);
      g.scale.setScalar(d.scale);
    });
  });

  return (
    <group>
      {stateRef.current.drones.map((d, i) => (
        <group key={d.id} ref={(g) => { groupRefs.current[i] = g; }}>
          <OverlayDrone mats={mats} />
        </group>
      ))}
    </group>
  );
}

export default function StreamingDronesOverlay() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const swayRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    const onVis = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    // Pointer drags (look / joystick) trail the formation: the
    // drones lag behind the user's movement, then settle back.
    let last = null;
    const onMove = (e) => {
      if (last && e.buttons) {
        swayRef.current.x += e.clientX - last.x;
        swayRef.current.y += e.clientY - last.y;
      }
      last = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      mq.removeEventListener('change', apply);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  return (
    <div aria-hidden="true" data-streaming-drones="overlay"
      style={{ position: 'absolute', inset: 0, zIndex: 1, pointerEvents: 'none' }}>
      <Canvas
        dpr={1}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        camera={{ position: [0, 0, 6], fov: 50, near: 0.1, far: 20 }}
        frameloop={reducedMotion || hidden ? 'demand' : 'always'}
        style={{ pointerEvents: 'none' }}
      >
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 4]} intensity={1.2} />
        <Formation reducedMotion={reducedMotion} swayRef={swayRef} />
      </Canvas>
    </div>
  );
}
