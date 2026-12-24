'use client';
import { useEffect, useRef } from 'react';
import CharacterDroneSwarm from '@/components/drones/CharacterDroneSwarm'; // drones follow the character in world (Dec 23 2026)
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGrappleHost } from '@/components/world/useGrappleHost';
import {
  WALK_EYE,
  clampWalker,
  resolveWalkSpawn,
  stepWalker,
  applyLook,
  prefersReducedMotion,
} from '@/lib/babel/walk';
import { pushOutOfCircles } from '@/lib/babel/arena-collide';
import { slideMove } from '@/lib/babel/duat-elements';

// BABEL walk mode — first-person walker. The page shell owns input:
// it writes key/joystick/look deltas into `inputRef`, this component
// consumes them every frame and drives the camera.
//
//   inputRef.current = {
//     pos: { x, z }, yaw, pitch,       // walker state (page resets on spawn)
//     keys: { fwd, back, left, right },// -1..1 from WASD/arrows
//     joy: { x, y },                   // -1..1 from the touch joystick
//     look: { dx, dy },                // accumulated drag-look pixels
//   }
//
// Transitions are instant (no camera glides) — the page handles the fade.
export default function WalkMode({ view, inputRef, orbitCamera, spawnOverride }) {
  const { camera, scene, gl } = useThree();
  const reduced = useRef(false);
  const bobT = useRef(0);
  // UNIVERSAL GRAPPLE host adoption (Dec 21 2026): the shared
  // host (lib/world/grapple-host) listens for world 'babel'
  // bridge events — 200 m exact, dual tethers, kinetic pull,
  // perch. NOTE: /babel still runs its own joystick (no
  // ControlsCore GRAPPLE orb on the page yet), so this host is
  // dormant until the orb lands; the walker side is ready.
  const grappleYRef = useRef(0);
  const grappleRef = useGrappleHost({
    world: 'babel',
    THREE, scene, camera, domElement: gl.domElement,
    eyeHeight: WALK_EYE,
    getWalker: () => ({
      x: inputRef.current.pos.x, y: grappleYRef.current, z: inputRef.current.pos.z,
    }),
    setWalker: (w) => {
      inputRef.current.pos = clampWalker({ x: w.x, z: w.z }, view);
      grappleYRef.current = Math.max(0, w.y);
    },
    groundYAt: () => 0,
    collide: (x, z, y) => {
      const cols = Array.isArray(inputRef.current.colliders)
        ? inputRef.current.colliders : [];
      return y < 2 && cols.length ? pushOutOfCircles({ x, z }, cols) : { x, z };
    },
  });

  // Snap the camera to the walk spawn on mount; remember reduced-motion once.
  useEffect(() => {
    reduced.current = prefersReducedMotion();
    // Restored pose (persistence) wins over the view spawn; a fresh
    // floor always starts at its spawn.
    const s = resolveWalkSpawn(view, spawnOverride);
    const inp = inputRef.current;
    inp.pos = { x: s.x, z: s.z };
    inp.yaw = s.yaw;
    inp.pitch = s.pitch;
    inp.look = { dx: 0, dy: 0 };
    camera.rotation.order = 'YXZ';
    return () => {
      // Hand control back to orbit: restore a calm default viewpoint.
      camera.rotation.order = 'XYZ';
      camera.position.set(...orbitCamera.position);
      camera.rotation.set(0, 0, 0);
      camera.lookAt(...orbitCamera.target);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const inp = inputRef.current;

    // Look: consume accumulated drag deltas.
    if (inp.look.dx !== 0 || inp.look.dy !== 0) {
      const l = applyLook(inp.yaw, inp.pitch, inp.look.dx, inp.look.dy);
      inp.yaw = l.yaw;
      inp.pitch = l.pitch;
      inp.look.dx = 0;
      inp.look.dy = 0;
    }

    // Move: keyboard + joystick, clamped inside the walk bounds.
    // While the grapple pull owns the walker, the stick is silent.
    const grappleOwns = !!(grappleRef.current && grappleRef.current.ownsWalker());
    const fwd = grappleOwns ? 0 : (inp.keys.fwd ? 1 : 0) - (inp.keys.back ? 1 : 0) - inp.joy.y;
    const strafe = grappleOwns ? 0 : (inp.keys.right ? 1 : 0) - (inp.keys.left ? 1 : 0) + inp.joy.x;
    const next = stepWalker(inp.pos, inp.yaw, { fwd, strafe }, dt);
    // Solid pyramid/tower/obelisks: axis-separated slide + push-out in
    // the SAME frame the camera moves (combat collision ran before the
    // step, so the camera could end the frame inside the pyramid).
    const cols = Array.isArray(inp.colliders) ? inp.colliders : [];
    let resolved = cols.length ? slideMove(inp.pos, next, cols, pushOutOfCircles) : next;
    if (typeof inp.riverCheck === 'function') resolved = inp.riverCheck(resolved.x, resolved.z);
    const clamped = clampWalker(resolved, view);
    const moving = Math.hypot(clamped.x - inp.pos.x, clamped.z - inp.pos.z) > 1e-5;
    inp.pos = clamped;

    // Grapple pull/perch height rides on the eye.
    if (grappleRef.current) grappleRef.current.step(dt);

    // Gentle walk bob — skipped entirely under reduced motion.
    let y = WALK_EYE + grappleYRef.current;
    if (!reduced.current && moving) {
      bobT.current += dt * 9;
      y += Math.abs(Math.sin(bobT.current)) * 0.06;
    }

    camera.position.set(inp.pos.x, y, inp.pos.z);
    camera.rotation.set(inp.pitch, inp.yaw, 0);
  });

  return (
    <CharacterDroneSwarm getPose={() => {
      const inp = inputRef.current;
      return inp && inp.pos ? { x: inp.pos.x, y: grappleYRef.current, z: inp.pos.z, yaw: inp.yaw } : null;
    }} />
  );
}
