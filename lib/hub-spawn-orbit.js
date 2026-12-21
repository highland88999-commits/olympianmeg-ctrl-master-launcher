// lib/hub-spawn-orbit.js — Merlin Dec 20 2026 spawn design.
// Users spawn just off the hub, facing the hub centre point and the
// planet line, on the radial line of their assigned Venus port
// (port 1, straight ahead -Z), locked in orbit with that port:
// camera and ports rotate together about ORBIT_CENTER until the
// first joystick/key input breaks the lock into free roam. A
// RE-LOCK orb appears near a port to lock again.
import { ORBIT_CENTER, RING_SPIN } from './god-orbits.js';

/** Assigned spawn port (port 1, -Z radial line). */
export const SPAWN_PORT_INDEX = 0;
/** Spawn: just off the hub on the assigned port's radial line,
 *  raised so the planet line reads across the frame (screenshot). */
export const HUB_SPAWN_POS = [0, 150, ORBIT_CENTER.z - 760];
export const HUB_SPAWN_LOOKAT = [ORBIT_CENTER.x, ORBIT_CENTER.y, ORBIT_CENTER.z];
/** Orbit lock angular speed — the god ring's own spin, so spawn,
 *  ports and planet line orbit as one unit. */
export const ORBIT_LOCK_SPIN = RING_SPIN;
/** Within this distance of a port platform the RE-LOCK orb shows. */
export const RELOCK_RANGE = 1100;

/** Rotate a point about ORBIT_CENTER's vertical axis by angle. */
export function rotateAboutHub(point, angle) {
  const dx = point.x - ORBIT_CENTER.x;
  const dz = point.z - ORBIT_CENTER.z;
  const c = Math.cos(angle); const s = Math.sin(angle);
  return {
    x: ORBIT_CENTER.x + dx * c + dz * s,
    y: point.y,
    z: ORBIT_CENTER.z - dx * s + dz * c,
  };
}

/** Normal-mode joystick correction (Merlin Dec 20: every direction
 *  inverted in normal mode, ship fine). Only the freeroam stick
 *  channels flip; keys, ship interior and bike keep their signs. */
export function hubNormalStick(moveX = 0, moveY = 0) {
  return { moveX: -moveX || 0, moveY: -moveY || 0 };
}

/** First real stick/key input breaks the orbit lock. */
export function orbitLockBrokenBy({ moveX = 0, moveY = 0, keyW = 0, keyS = 0, keyA = 0, keyD = 0 } = {}) {
  return Math.abs(moveX) > 0.08 || Math.abs(moveY) > 0.08 || !!(keyW || keyS || keyA || keyD);
}

/** Nearest port platform within RE-LOCK range, or null. */
export function nearestPortWithin(cameraPos, portPlatforms, range = RELOCK_RANGE) {
  let best = null;
  (portPlatforms || []).forEach((p, i) => {
    const d = Math.hypot(cameraPos.x - p.x, cameraPos.y - p.y, cameraPos.z - p.z);
    if (d <= range && (!best || d < best.distance)) best = { index: i, distance: d };
  });
  return best;
}

/** Shared orbit-lock state (scene + page, one object). */
export const hubOrbitState = { locked: true, angle: 0, nearPort: null };

/** Entry pose, one source of truth: just off the hub, facing the
 *  centre, assigned Venus Port 1, orbit-locked until first input. */
export function hubSpawnEntry() {
  return {
    position: [...HUB_SPAWN_POS],
    lookAt: [...HUB_SPAWN_LOOKAT],
    portIndex: SPAWN_PORT_INDEX,
    locked: true,
  };
}

/** SPAWN LEVER (Merlin Dec 20 2026): the physical lever at the spawn
 *  point. It sits ahead-right-below the spawn camera so it reads in
 *  the first frame without covering the hub centre, and rides the
 *  orbit group with the ports. Lever down = orbit locked (the entry
 *  state); lever up = free roam. Tapping it pulls it either way —
 *  the same lock the first joystick input breaks and the RE-LOCK
 *  orb near a port restores. */
export const SPAWN_LEVER_POS = [
  HUB_SPAWN_POS[0] + 30,
  HUB_SPAWN_POS[1] - 22,
  HUB_SPAWN_POS[2] + 64,
];
export const SPAWN_LEVER_LABEL = 'SPAWN LEVER';
export function spawnLeverAngle(locked) { return locked ? -0.62 : 0.62; }
export function spawnLeverStateLabel(locked) {
  return locked ? 'ORBIT LOCKED' : 'FREE ROAM';
}
/** Pull the lever: toggles the shared lock, returns the new state. */
export function pullSpawnLever(state = hubOrbitState) {
  state.locked = !state.locked;
  if (state.locked) state.nearPort = null;
  return state.locked;
}
