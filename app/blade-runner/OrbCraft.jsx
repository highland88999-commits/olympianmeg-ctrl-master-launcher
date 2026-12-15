// app/blade-runner/OrbCraft.jsx — the summonable ORB SPACESHIP for
// Blade Runner (Merlin, Dec 6, 2026 — "Need an orb to call in here
// like from mars 2").
//
// The Mars 2 orb spaceship (components/mars2/Mars2Space.jsx —
// ShipModel + ShipRig), adapted: the same see-through bubble the
// rider sits inside, the same first-person camera at the orb's
// heart looking out in every direction, the same look-hold law
// (lib/look-hold.js — the drag turns the look and it STAYS where
// left; the drag never steers the ship). Blade Runner skin:
// gunmetal shell + gold equator ring in the 2049 palette, not
// Mars red, and no frost wrap (that is Mars 2's).
//
// The drag funnels through the page (inputRef.lookDx / lookDy —
// the page's mouse + touch look handlers), so this rig adds no
// listeners of its own: the page's handlers and a rig listener
// would double-turn the look. The rig consumes the deltas each
// frame, the same way the walk branch consumes lookDx.
//
// DEPENDENCY (MOTION part, same round): modeRef.current must be a
// STRING ('walk' | 'train' | 'fly' | 'orb'). This rig reads it as
// one; entry goes through the page's setModeBoth, which writes the
// string. See ~/workspace/blade-runner-enhance/orb/STATE.md.

'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { dampLookAngle } from '@/lib/planet-walker';
import { clampLookPitch } from '@/lib/look-hold';
import {
  ORB_RADIUS_M,
  dismountOrb,
  orbGaze,
  orbIsLanded,
  orbStep,
} from '@/lib/blade-runner/orb';

// The drag-to-look rate: the Mars 2 ShipRig's mouse rate
// (0.004 rad/px). The page funnels mouse + touch through one
// delta, so one rate covers both.
const LOOK_RAD_PER_PX = 0.004;

// --- the orb's model -----------------------------------------------------
// A SEE-THROUGH ORB the user sits inside: a transparent bubble,
// 2.5 m radius, with a thin glowing gold ring around its equator
// and a small gunmetal platform disc under the rider's feet. No
// GLB — the orb is procedural, like the Mars 2 one. The shell is
// DoubleSide and depthWrite-off, so the camera sitting at the
// centre sees the cities and the rain through it in every
// direction, and from outside it reads as a glass bubble. The
// orb itself never pitches or banks — a bubble stays level; the
// ring turns slowly, so the craft still feels alive.
export function OrbModel({ orbRef }) {
  const groupRef = useRef();
  const ringRef = useRef();
  useFrame((state) => {
    const g = groupRef.current;
    const orb = orbRef.current;
    if (!g) return;
    if (!orb || !orb.summoned) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(orb.x, orb.y, orb.z);
    if (ringRef.current) ringRef.current.rotation.y = state.clock.elapsedTime * 0.25;
  });
  return (
    <group ref={groupRef} visible={false}>
      {/* the glass shell — gunmetal-tinted, barely there */}
      <mesh renderOrder={10}>
        <sphereGeometry args={[ORB_RADIUS_M, 48, 32]} />
        <meshStandardMaterial color="#c8d4dc" transparent opacity={0.14} roughness={0.08} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {/* the equator ring — gold, the 2049 accent */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]} renderOrder={11}>
        <torusGeometry args={[ORB_RADIUS_M, 0.07, 12, 64]} />
        <meshBasicMaterial color="#d4af37" transparent opacity={0.9} depthWrite={false} />
      </mesh>
      {/* the platform under the rider's feet — gunmetal */}
      <mesh position={[0, -ORB_RADIUS_M + 0.35, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={11}>
        <circleGeometry args={[1.1, 32]} />
        <meshBasicMaterial color="#1a2027" transparent opacity={0.9} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// --- the flight rig --------------------------------------------------------
// Orb mode: the camera sits INSIDE the orb, at its heart, looking
// out in every direction — the whole point of a see-through ship.
// The left stick flies it (push up to go faster, pull back to slow
// down, release to hold your speed; left/right turn the orb — the
// Mars 2 stick law); RISE / SINK climb and descend. A drag swings
// the look around and the look STAYS where the drag leaves it — no
// ease-back onto the heading (Merlin, Dec 6 — "Look stays where
// left"). The drag never steers the ship: the heading stays
// stick/keys only. Pitch runs to the hub's ±84° (clampLookPitch,
// lib/look-hold.js). LAND starts the auto-landing; the rig
// completes the dismount the moment the orb has touched down slow
// — the walker steps out beside it, facing the same way, and the
// page drops back to walk.
export function OrbRig({ inputRef, modeRef, orbRef, playerRef, onOrbLand, buildings }) {
  const lookYaw = useRef(0);
  const lookPitch = useRef(0);
  const lookYawTarget = useRef(0);
  const lookPitchTarget = useRef(0);

  useFrame((state, rawDt) => {
    const dt = Math.min(Number.isFinite(rawDt) ? rawDt : 0.016, 0.05);
    if (modeRef.current !== 'orb') return;
    const orb = orbRef.current;
    if (!orb || !orb.summoned) return;
    const input = inputRef.current;

    // Look: consume the page's drag deltas. Finger-follows (the
    // Moon rig's law): drag right turns the gaze right, drag down
    // looks down. The offset PERSISTS — no recenter on release.
    // Yaw SUBTRACTS the drag, like the walk rig (world3d.js): the
    // three.js yaw+ is look-left, so adding inverted the drag
    // (fixed Dec 15, 2026 — drag right looked left in the orb).
    lookYawTarget.current -= (input.lookDx || 0) * LOOK_RAD_PER_PX;
    lookPitchTarget.current = clampLookPitch(
      lookPitchTarget.current - (input.lookDy || 0) * LOOK_RAD_PER_PX,
    );
    input.lookDx = 0;
    input.lookDy = 0;
    lookYaw.current = dampLookAngle(lookYaw.current, lookYawTarget.current, dt);
    lookPitch.current = dampLookAngle(lookPitch.current, lookPitchTarget.current, dt);

    // Fly: the stick throttles and turns (left/right turn the orb);
    // RISE / SINK climb and descend; LAND starts the auto-landing.
    // BUILDINGS SOLID (Dec 6 camera+light round): the orb collides
    // with the city fabric — orbStep takes the buildings and keeps
    // the whole bubble out of any building volume whose roof is above
    // the bubble's bottom, so it stops/slides at a face instead of
    // flying through the wall. The camera sits at the orb's heart,
    // so a solid orb means a camera that never goes inside a wall.
    const next = orbStep(orb, {
      fwd: input.fwd || 0,
      // Stick right (strafe +) turns right: orbStep turn+ is
      // turn-right. The old negation inverted the stick (fixed
      // Dec 15, 2026 — stick right turned the orb left).
      turn: input.strafe || 0,
      up: !!input.up,
      down: !!input.down,
      liftOff: orb.mode === 'grounded',
      land: !!input.land,
    }, dt, buildings);
    orbRef.current = next;
    input.land = false;

    // The auto-landing touched down: step the walker out beside
    // the orb and hand the page back to walk. The look resets to
    // the heading — a fresh walk starts looking where it faces.
    if (orbIsLanded(next)) {
      const spot = dismountOrb(next);
      playerRef.current.x = spot.x;
      playerRef.current.z = spot.z;
      playerRef.current.yaw = spot.heading;
      lookYaw.current = 0;
      lookPitch.current = 0;
      lookYawTarget.current = 0;
      lookPitchTarget.current = 0;
      if (onOrbLand) onOrbLand();
      return;
    }

    // Inside the orb: the camera sits at the orb's heart and looks
    // out — the gaze is the heading swung by the persistent look
    // offset (orbGaze, the ShipRig formula).
    const camera = state.camera;
    camera.position.set(next.x, next.y, next.z);
    const gaze = orbGaze(next.yaw, lookYaw.current, lookPitch.current);
    camera.lookAt(next.x + gaze.x, next.y + gaze.y, next.z + gaze.z);

    // The walker rides with the orb, so a dismount starts here.
    playerRef.current.x = next.x;
    playerRef.current.z = next.z;
    playerRef.current.yaw = next.yaw;
  });
  return null;
}
