// components/drones/DroneSwarm.jsx — the streaming-drone swarm in 3D
// (Merlin, Dec 6, 2026).
//
// 4 CGI drone cameras hovering ABOVE the walker in the hub, one per
// angle (Close Up / Wide / High / Monument). The walker in the hub IS
// the camera (freeroam / bike / glider all move the camera), so the
// swarm reads state.camera.position live every frame and eases onto
// its formation slots (lib/drones/drone-agent.js — the pure follow
// agent, mirrored on lib/dino-companion.js).
//
// Look (lib/drones/drone-look.js): dark gunmetal sphere, gold omega
// double-arch inlays, centre lens = glossy black one-way mirror with
// a smaller gold omega inside. NO antennas, NO propellers. The gold
// streaks scroll UP RAPIDLY (the living wrap).
//
// Tap / click a drone (onPointerDown on the mesh, the hub idiom) opens
// the service panel. The drone holding the live feed angle wears a
// gold ring, so the cut is visible in the swarm.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  spawnDroneSwarm,
  updateDroneSwarm,
  DRONE_FORMATION,
} from '../../lib/drones/drone-agent';
import {
  DRONE_GOLD_MAP,
  DRONE_BODY_RADIUS_M,
  DRONE_BODY_COLOR,
  DRONE_PANEL_COLOR,
  DRONE_GOLD,
  DRONE_LENS_COLOR,
  DRONE_LENS_RADIUS_M,
  DRONE_LENS_METALNESS,
  DRONE_LENS_ROUGHNESS,
  DRONE_GOLD_EMISSIVE_INTENSITY,
  scrollDroneGold,
} from '../../lib/drones/drone-look';

// Gentle hover bob on top of the agent's formation slot (visual only —
// the agent state is untouched, so the follow math stays testable).
const DRONE_BOB_AMPLITUDE_M = 0.05;
const DRONE_BOB_SPEED = 1.2;

// One drone body. The lens faces +Z; the group looks at the camera
// every frame, so the lens always faces the walker.
function DroneBody({ droneId, active, bodyMat, goldMat, lensMat, omegaTex, onSelect }) {
  const handleTap = (event) => {
    event.stopPropagation();
    if (onSelect) onSelect(droneId);
  };
  return (
    <group>
      {/* Body: dark gunmetal sphere in the gold-streaks wrap. */}
      <mesh material={bodyMat} onPointerDown={handleTap}>
        <sphereGeometry args={[DRONE_BODY_RADIUS_M, 32, 32]} />
      </mesh>
      {/* Panel lines: two thin dark seams around the sphere. */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.001, 0.006, 8, 48]} />
        <meshStandardMaterial color={DRONE_PANEL_COLOR} metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.001, 0.006, 8, 48]} />
        <meshStandardMaterial color={DRONE_PANEL_COLOR} metalness={0.7} roughness={0.5} />
      </mesh>
      {/* Omega double-arch inlays: two glowing gold half-arcs on the front. */}
      <mesh material={goldMat} position={[-0.085, -0.02, DRONE_BODY_RADIUS_M * 0.86]}>
        <torusGeometry args={[0.075, 0.012, 8, 32, Math.PI]} />
      </mesh>
      <mesh material={goldMat} position={[0.085, -0.02, DRONE_BODY_RADIUS_M * 0.86]}>
        <torusGeometry args={[0.075, 0.012, 8, 32, Math.PI]} />
      </mesh>
      {/* Lens: glossy black disc — the one-way mirror. */}
      <mesh material={lensMat} position={[0, -0.02, DRONE_BODY_RADIUS_M * 0.98]}>
        <circleGeometry args={[DRONE_LENS_RADIUS_M, 32]} />
      </mesh>
      {/* Smaller gold omega inside the lens. */}
      {omegaTex && (
        <mesh position={[0, -0.02, DRONE_BODY_RADIUS_M * 0.99]}>
          <planeGeometry args={[0.12, 0.12]} />
          <meshBasicMaterial map={omegaTex} transparent />
        </mesh>
      )}
      {/* Gold ring on the drone holding the live feed angle. */}
      {active && (
        <mesh material={goldMat} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[DRONE_BODY_RADIUS_M * 1.18, 0.01, 8, 48]} />
        </mesh>
      )}
    </group>
  );
}

export default function DroneSwarm({ onDroneSelect, activeAngle }) {
  const swarmRef = useRef(null);
  const groupRefs = useRef([]);
  const goldTexRef = useRef(null);
  const [goldTex, setGoldTex] = useState(null);

  // The gold-streaks wrap, loaded once (the lava-rock hook shape:
  // null until it lands, plain gunmetal meanwhile — never a hole).
  useEffect(() => {
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const tex = loader.load(DRONE_GOLD_MAP, () => {
      if (!cancelled) setGoldTex(tex);
    });
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.repeat.set(2, 1);
    goldTexRef.current = tex;
    return () => {
      cancelled = true;
      tex.dispose();
      goldTexRef.current = null;
    };
  }, []);

  // Body material: the gold photo is map AND emissiveMap (the
  // lava-rock shape) — gold streaks glow, the dark ground does not.
  const bodyMat = useMemo(() => {
    if (!goldTex) {
      return new THREE.MeshStandardMaterial({
        color: DRONE_BODY_COLOR,
        metalness: 0.85,
        roughness: 0.35,
      });
    }
    return new THREE.MeshStandardMaterial({
      map: goldTex,
      emissiveMap: goldTex,
      emissive: '#ffffff',
      emissiveIntensity: 0.9,
      color: DRONE_BODY_COLOR,
      metalness: 0.85,
      roughness: 0.35,
    });
  }, [goldTex]);

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: DRONE_GOLD,
        emissive: DRONE_GOLD,
        emissiveIntensity: DRONE_GOLD_EMISSIVE_INTENSITY,
        metalness: 0.6,
        roughness: 0.3,
      }),
    [],
  );

  const lensMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: DRONE_LENS_COLOR,
        metalness: DRONE_LENS_METALNESS,
        roughness: DRONE_LENS_ROUGHNESS,
      }),
    [],
  );

  // The smaller gold omega inside the lens, drawn once on a canvas.
  const omegaTex = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = DRONE_GOLD;
    ctx.font = 'bold 96px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u03a9', 64, 70);
    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }, []);

  useEffect(
    () => () => {
      bodyMat.dispose();
      goldMat.dispose();
      lensMat.dispose();
      if (omegaTex) omegaTex.dispose();
    },
    [bodyMat, goldMat, lensMat, omegaTex],
  );

  // Follow: the hub camera IS the walker — read it live every frame,
  // ease the swarm onto its formation slots above it, face the lens
  // at the walker, and scroll the gold wrap UP rapidly.
  useFrame((state, delta) => {
    const walkerPos = state.camera.position;
    if (!swarmRef.current) {
      swarmRef.current = spawnDroneSwarm({
        x: walkerPos.x,
        y: walkerPos.y,
        z: walkerPos.z,
      });
    }
    updateDroneSwarm(swarmRef.current, walkerPos, delta);
    if (goldTexRef.current) scrollDroneGold(goldTexRef.current, delta);
    const elapsed = state.clock.elapsedTime;
    for (let i = 0; i < swarmRef.current.length; i++) {
      const group = groupRefs.current[i];
      if (!group) continue;
      const drone = swarmRef.current[i];
      group.position.set(drone.position.x, drone.position.y, drone.position.z);
      group.position.y += Math.sin(elapsed * DRONE_BOB_SPEED + i * 1.7) * DRONE_BOB_AMPLITUDE_M;
      group.lookAt(walkerPos);
    }
  });

  return (
    <group>
      {DRONE_FORMATION.map((slot, i) => (
        <group
          key={slot.droneId}
          ref={(group) => {
            groupRefs.current[i] = group;
          }}
        >
          <DroneBody
            droneId={slot.droneId}
            active={activeAngle === slot.angle}
            bodyMat={bodyMat}
            goldMat={goldMat}
            lensMat={lensMat}
            omegaTex={omegaTex}
            onSelect={onDroneSelect}
          />
        </group>
      ))}
    </group>
  );
}
