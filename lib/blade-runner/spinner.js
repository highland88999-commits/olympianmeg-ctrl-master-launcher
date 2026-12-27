// lib/blade-runner/spinner.js — the flyable in-city craft (Merlin, Dec 6, 2026).
//
// A spinner-like VTOL: a car-sized lifting body, bubble canopy,
// spinning roof beacon. In the films they move smoothly and
// deliberately — a slow vertical rise off a wet street, a stately
// climb past the tower faces — not fast jet-fighter motion. So the
// climb is slow (5 m/s) and the cruise is modest (28 m/s).
//
// This is the WORLD part's in-city craft only. The SHIPS part owns
// the long-range ships; nothing here touches ship/solar code.
//
// Pure, node-safe: the scene and the tests share this math.

import { collideBuildings3D } from './world.js';

export const SPINNER_NAME = 'Spinner';
export const SPINNER_ID = 'spinner';
export const SPINNER_TOP_SPEED_MPS = 56;
export const SPINNER_CLIMB_MPS = 5;
export const SPINNER_ACCEL_MPS2 = 9;
export const SPINNER_MIN_ALT_M = 0;
export const SPINNER_MAX_ALT_M = 240;
export const SPINNER_HOVER_M = 3;
export const SPINNER_BEACON_RPM = 42;

export function spinnerSpeedKmh(mps) {
  return Math.round(mps * 3.6);
}

/** Fresh spinner state, parked on the street at (x, z). */
export function spinnerSpawn(x, z) {
  return {
    mode: 'grounded',
    x,
    y: 0,
    z,
    yaw: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    speed: 0,
  };
}

/**
 * One flight step. input: { fwd (-1..1), strafe (-1..1), up (bool),
 * down (bool), yawRate (rad/s), liftOff (bool), land (bool) }.
 * Returns a fresh state. No walls, no clamps on x/z — the world is
 * endless; only altitude is bounded (ground below, haze ceiling above).
 * buildings (optional): when given, the spinner collides with the
 * city fabric — collideBuildings3D pushes it out of any building
 * volume whose roof is above the craft's bottom, so it stops/slides
 * at a face instead of flying through the wall. Above the roofs it
 * flies free.
 * groundAt (optional): (x, z, y) => the ground height under the craft
 * — 0 on the street, a roof top over a building (roofHeightAt). When
 * given, the spinner rests and lands on roofs, not just on the street;
 * without it the ground is 0 everywhere (the old behaviour).
 */
export function spinnerStep(state, input, dt, buildings, groundAt) {
  const s = { ...state };
  const groundHere = (x, z, y) => (typeof groundAt === 'function' ? groundAt(x, z, y) : 0);
  if (input.liftOff && s.mode === 'grounded') {
    s.mode = 'climbing';
  }
  if (input.land && (s.mode === 'climbing' || s.mode === 'flying')) {
    s.mode = 'landing';
  }

  if (s.mode === 'grounded') {
    s.vx = 0;
    s.vz = 0;
    s.vy = 0;
    s.y = groundHere(s.x, s.z, s.y);
    s.speed = 0;
    return collideSpinnerBuildings(s, buildings);
  }

  // Yaw from the look drag / stick.
  s.yaw += (input.yawRate || 0) * dt;

  // Vertical: slow stately climb; hold at hover when neither up nor down.
  // LANDING descends on its own (Merlin Dec 27 2026, flying car
  // controls back): the LAND orb sets her down without also
  // holding SINK; holding RISE aborts the landing back to flying.
  if (s.mode === 'landing' && input.up) s.mode = 'flying';
  const wantVy = (input.up ? SPINNER_CLIMB_MPS : 0)
    + (input.down || s.mode === 'landing' ? -SPINNER_CLIMB_MPS : 0);
  s.vy += (wantVy - s.vy) * Math.min(1, dt * 2.5);
  s.y += s.vy * dt;
  if (s.y >= SPINNER_MAX_ALT_M) {
    s.y = SPINNER_MAX_ALT_M;
    s.vy = Math.min(0, s.vy);
  }
  if (s.mode === 'climbing' && s.y >= SPINNER_HOVER_M) s.mode = 'flying';

  // Horizontal: accelerate toward the commanded direction, capped.
  const fx = -Math.sin(s.yaw);
  const fz = -Math.cos(s.yaw);
  const rx = Math.cos(s.yaw);
  const rz = -Math.sin(s.yaw);
  const tx = (fx * (input.fwd || 0) + rx * (input.strafe || 0)) * SPINNER_TOP_SPEED_MPS;
  const tz = (fz * (input.fwd || 0) + rz * (input.strafe || 0)) * SPINNER_TOP_SPEED_MPS;
  s.vx += (tx - s.vx) * Math.min(1, dt * (SPINNER_ACCEL_MPS2 / SPINNER_TOP_SPEED_MPS) * 3);
  s.vz += (tz - s.vz) * Math.min(1, dt * (SPINNER_ACCEL_MPS2 / SPINNER_TOP_SPEED_MPS) * 3);
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.speed = Math.hypot(s.vx, s.vz);
  // Ground: the street (0) or the roof under the craft. Descending onto
  // a roof rests on it; a landing there grounds the spinner on the roof.
  const ground = groundHere(s.x, s.z, s.y);
  if (s.y <= ground) {
    s.y = ground;
    if (s.mode === 'landing') {
      s.mode = 'grounded';
      s.vy = 0;
      s.vx = 0;
      s.vz = 0;
      s.speed = 0;
      return collideSpinnerBuildings(s, buildings);
    }
    s.vy = Math.max(0, s.vy);
  }
  return collideSpinnerBuildings(s, buildings);
}

// The spinner's bottom sits ~0.5 m above its y; its half-length is
// 2.3 m, so the whole body stays out of the volume. Velocity is
// NOT zeroed — the craft keeps pushing and slides along the face,
// the same slide the walk collision gives.
function collideSpinnerBuildings(s, buildings) {
  if (!buildings) return s;
  const next = collideBuildings3D(s.x, s.y + 0.5, s.z, buildings, 2.3);
  s.x = next.x;
  s.z = next.z;
  return s;
}

/** Beacon angle (radians) at elapsed seconds — the spinning roof beacon. */
export function spinnerBeaconAngle(elapsedS) {
  return ((elapsedS * SPINNER_BEACON_RPM * Math.PI * 2) / 60) % (Math.PI * 2);
}
