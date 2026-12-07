// lib/blade-runner/orb.js — the summonable ORB SPACESHIP for Blade Runner
// (Merlin, Dec 6, 2026 — "Need an orb to call in here like from mars 2").
//
// The Mars 2 see-through orb spaceship (lib/mars2/spaceship.js +
// components/mars2/Mars2Space.jsx ShipRig/ShipModel), adapted for
// Blade Runner: the same see-through bubble the rider sits inside,
// the same flight model (stick throttles, stick left/right turns,
// speed holds on release, no walls, no ceiling), the same
// look-hold law (lib/look-hold.js — the drag turns the LOOK and it
// stays where left; the drag never steers the ship). Blade Runner
// skin: gunmetal + gold in the 2049 palette, not Mars red.
//
// Differences from Mars 2, deliberate:
//  · No FLIGHT AXIS pill: RISE / SINK orbs (and Space / C) climb
//    and descend directly — the ordered controls.
//  · Building collision (Dec 6 camera+light round): the orb collides
//    with the city fabric like the spinner — collideBuildings3D keeps
//    the whole 2.5 m bubble out of any building volume whose roof is
//    above the bubble's bottom. Above the roofs it flies free; the
//    wasteland between cities is open as before.
//  · The ground is flat (y = 0) everywhere — streets and wasteland
//    alike — so the orb can land and step the walker out anywhere.
//
// Pure, node-safe: the scene and the tests share this math.

import { collideBuildings3D } from './world.js';

export const ORB_NAME = 'Orb Spaceship';
export const ORB_ID = 'blade-runner-orb';
// The orb the user sits inside: 2.5 m radius — the same roomy
// bubble as Mars 2 (ORB_RADIUS_M there), not a ball.
export const ORB_RADIUS_M = 2.5;
// 40 m/s (144 km/h): the Mars 2 cruise. The cities sit ~1300 m
// apart, so the far city is a ~30 s cruise — far enough to feel
// like a crossing, close enough to go.
export const ORB_TOP_SPEED_MPS = 40;
export const ORB_ACCEL_MPS2 = 8;
export const ORB_BRAKE_MPS2 = 20;
export const ORB_TURN_RATE_RAD_S = 1.4;
// Climb 12 m/s: the Mars 2 climb rate — the 400 m haze ceiling
// clears in ~30 s of climb.
export const ORB_CLIMB_MPS = 12;
// The auto-landing (LAND while airborne) descends gently, 3 m/s.
export const ORB_LAND_DESCENT_MPS = 3;
// Rest height above the ground when parked / landed: the orb's
// centre sits one radius up, so the bubble touches the street.
export const ORB_REST_M = ORB_RADIUS_M;
// Hover the summon rises to before handing the pilot control.
export const ORB_HOVER_M = 3;
// Haze ceiling: above the blimp (190 m) and the tallest tower
// (~150 m), below the 4000 m far plane. A ceiling on height only
// — never on distance (settled law: no walls).
export const ORB_MAX_ALT_M = 400;
export const ORB_DISMOUNT_SIDE_M = 2.5;

export function orbSpeedKmh(mps) {
  if (!Number.isFinite(mps)) return 0;
  const clamped = Math.max(0, Math.min(ORB_TOP_SPEED_MPS, mps));
  return Math.round(clamped * 3.6);
}

/** Fresh orb state, parked on the street at (x, z), not summoned. */
export function orbSpawn(x, z) {
  return {
    mode: 'grounded',
    x,
    // The centre rests one radius up, so the bubble touches the
    // street — never y = 0 (the camera sits at the centre).
    y: ORB_REST_M,
    z,
    yaw: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    speed: 0,
    summoned: false,
    landing: false,
    landed: false,
  };
}

/**
 * Summon the orb at the walker's feet, facing the way the walker
 * faces. It rises on its own to hover (climbing) — the Mars 2
 * feel: it floats up, no runway — and the pilot takes over there.
 */
export function summonOrbState(x, z, yaw) {
  const s = orbSpawn(x, z);
  s.yaw = Number.isFinite(yaw) ? yaw : 0;
  s.mode = 'climbing';
  s.summoned = true;
  return s;
}

/**
 * One flight step. input: { fwd (-1..1 throttle), turn (-1..1,
 * + = turn right), up (bool), down (bool), liftOff (bool),
 * land (bool) }. Returns a fresh state. No walls, no clamps on
 * x/z — the world is endless; only altitude is bounded (ground
 * below, haze ceiling above). buildings (optional): when given,
 * the orb collides with the city fabric — the whole bubble stays
 * out of any building volume whose roof is above the bubble's
 * bottom, so it stops/slides at a face instead of flying through
 * the wall. Above the roofs it flies free.
 *
 * The stick is the Mars 2 orb's stick: push up to go faster, pull
 * back to slow down, release to hold your speed; left/right turn
 * the orb (the drag never steers — it only turns the look, and
 * the look stays where left). RISE / SINK climb and descend;
 * release holds the height.
 */
export function orbStep(state, input, dt, buildings) {
  const s = { ...state };
  const step = Math.max(0, Math.min(Number.isFinite(dt) ? dt : 0.016, 0.05));
  if (input.liftOff && s.mode === 'grounded') {
    s.mode = 'climbing';
  }
  if (input.land && (s.mode === 'climbing' || s.mode === 'flying')) {
    s.mode = 'landing';
    s.landing = true;
  }

  if (s.mode === 'grounded') {
    s.vx = 0;
    s.vz = 0;
    s.vy = 0;
    s.y = ORB_REST_M;
    s.speed = 0;
    s.landing = false;
    return collideOrbBuildings(s, buildings);
  }

  // Turn: the stick's left/right — the drag never steers the ship.
  // +turn turns right: forward is (-sin yaw, -cos yaw), so turning
  // right DECREASES the yaw (the Mars 2 turn sense, mirrored:
  // Mars 2's left key adds to the heading).
  s.yaw -= (input.turn || 0) * ORB_TURN_RATE_RAD_S * step;

  if (s.mode === 'landing') {
    // Auto-landing: kill forward speed, descend gently. The rig
    // completes the dismount once orbIsLanded reads true.
    s.speed = Math.max(0, s.speed - ORB_BRAKE_MPS2 * step);
    s.vy = -ORB_LAND_DESCENT_MPS;
  } else if (s.mode === 'climbing') {
    // The summon rise: climb on its own to hover, then hand over.
    s.vy = ORB_CLIMB_MPS;
  } else {
    // Vertical: RISE climbs, SINK descends, release holds height.
    const wantVy = (input.up ? ORB_CLIMB_MPS : 0) + (input.down ? -ORB_CLIMB_MPS : 0);
    s.vy += (wantVy - s.vy) * Math.min(1, step * 2.5);
    // Horizontal: throttle — push up to go faster, pull back to
    // slow down, release holds the cruise (the Mars 2 law).
    const fwd = input.fwd || 0;
    if (fwd > 0) s.speed += fwd * ORB_ACCEL_MPS2 * step;
    else if (fwd < 0) s.speed += fwd * ORB_BRAKE_MPS2 * step;
    s.speed = Math.max(0, Math.min(ORB_TOP_SPEED_MPS, s.speed));
  }

  s.y += s.vy * step;
  if (s.y <= ORB_REST_M && s.mode === 'landing') {
    s.y = ORB_REST_M;
    s.vy = 0;
    if (s.speed < 0.5) {
      s.mode = 'grounded';
      s.landed = true;
      s.landing = false;
      s.vx = 0;
      s.vz = 0;
      s.speed = 0;
      return collideOrbBuildings(s, buildings);
    }
    s.vy = 0;
  }
  if (s.y < ORB_REST_M) {
    // The floor: the street / the wasteland, everywhere. The orb
    // never sinks through the ground at any distance.
    s.y = ORB_REST_M;
    if (s.vy < 0) s.vy = 0;
  }
  if (s.y >= ORB_MAX_ALT_M) {
    s.y = ORB_MAX_ALT_M;
    s.vy = Math.min(0, s.vy);
  }
  if (s.mode === 'climbing' && s.y >= ORB_HOVER_M) s.mode = 'flying';

  // Horizontal: advance along the heading.
  const fx = -Math.sin(s.yaw);
  const fz = -Math.cos(s.yaw);
  s.vx = fx * s.speed;
  s.vz = fz * s.speed;
  s.x += s.vx * step;
  s.z += s.vz * step;
  return collideOrbBuildings(s, buildings);
}

// The bubble's bottom is one radius below its centre; the collision
// radius is the bubble itself, so the shell — and the camera at its
// heart — can never enter a building volume. Velocity is NOT zeroed:
// the orb keeps pushing and slides along the face.
function collideOrbBuildings(s, buildings) {
  if (!buildings) return s;
  const next = collideBuildings3D(s.x, s.y - ORB_RADIUS_M, s.z, buildings, ORB_RADIUS_M);
  s.x = next.x;
  s.z = next.z;
  return s;
}

/** True once an auto-landing has touched down slow enough to step out of. */
export function orbIsLanded(orb) {
  return Boolean(orb && orb.mode === 'grounded' && orb.landed && Math.abs(orb.speed || 0) < 0.5);
}

/**
 * Dismount: the walker steps out to the orb's right side, facing
 * the same way the orb faces, at street level. The orb stays
 * parked where it was left (summoned, grounded) and renders there
 * until summoned again.
 */
export function dismountOrb(orb) {
  const rx = Math.cos(orb.yaw);
  const rz = -Math.sin(orb.yaw);
  return {
    x: orb.x + rx * ORB_DISMOUNT_SIDE_M,
    z: orb.z + rz * ORB_DISMOUNT_SIDE_M,
    heading: orb.yaw,
  };
}

/**
 * The gaze direction inside the orb: the heading, swung by the
 * drag's persistent look offset — the ShipRig's gaze formula
 * (forward is (-sin h, -cos h), pitch lifts the gaze). A unit
 * {x, y, z}. yaw 0 / pitch 0 is the bare heading. This is the
 * same identity lib/look-hold.js proves: orbGaze(yaw, lookYaw,
 * lookPitch) === applyLookOffset(dir(yaw, 0), lookYaw, lookPitch).
 */
export function orbGaze(yaw, lookYaw, lookPitch) {
  const total = (Number.isFinite(yaw) ? yaw : 0) + (Number.isFinite(lookYaw) ? lookYaw : 0);
  const p = Number.isFinite(lookPitch) ? lookPitch : 0;
  const cp = Math.cos(p);
  return {
    x: -Math.sin(total) * cp,
    y: Math.sin(p),
    z: -Math.cos(total) * cp,
  };
}
