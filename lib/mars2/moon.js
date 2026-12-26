// lib/mars2/moon.js — MARS'S RED MOON, THE WORLD (Merlin, Nov 17, 2026).
//
// The red moon in Mars 2's sky is a real walkable world now —
// /mars-moon — like the hub's /moon, but Mars's moon: the same
// photo surface the sky moon wears (public/images/moon/
// moon-surface.jpg) tinted blood-red, the same low gravity the
// hub Moon proved (1.62 m/s²), Mars hanging in the sky ahead of
// you instead of Earth.
//
// BIGGER MOON (Merlin, Dec 26 2026: "users can jump around the
// WHOLE moon; make moon bigger"): radius 14 -> 42 (3x, derived —
// flagged for Merlin to ratify), jump take-off raised so a bounce
// rises ~7.7 m, hangs ~6.2 s and carries you across the surface,
// rocks/pebbles spread over the whole sphere in greater number.
// No barrier, no clamp, no wall — the walker stands ON
// the sphere via the shared sphere walker (lib/planet-walker.js),
// so you can never fall through or drift off into space.
//
// Pure: no DOM, no React, no THREE — node tests drive this module
// directly.

import { PLANET_EYE_HEIGHT, scatterSpherePlacements } from '../planet-walker.js';

export const MARS_MOON_ROUTE_KEY = 'mars-moon';
export const MARS_MOON_ROUTE_PATH = '/mars-moon';
export const MARS_MOON_NAME = 'Red Moon';
export const MARS_MOON_SUBTITLE = "Walk Mars's red moon above Mars 2";

/** The moon's radius (m) — 42 since Dec 26 2026 (was 14; 3x, derived). */
export const MARS_MOON_RADIUS = 42;
/** Real lunar gravity (m/s²) — the same low gravity as the hub Moon. */
export const MARS_MOON_GRAVITY = 1.62;
/** Walk speed (m/s) — the Moon's own 2.5. */
export const MARS_MOON_WALK_SPEED = 7;
/** Jump take-off speed (m/s) — 5.0 here (Dec 26 2026) so users can
 * jump around the whole moon: apex 7.72 m, hang 6.17 s at 1.62 g.
 * Derived number, flagged for Merlin. */
export const MARS_MOON_JUMP_SPEED = 5.0;
/** First-person eye height (m) — the shared 1.7. */
export const MARS_MOON_EYE_HEIGHT = PLANET_EYE_HEIGHT;

/** The planet bundle for the shared sphere walker. */
export const MARS_MOON_PLANET = {
  key: 'mars-moon',
  radius: MARS_MOON_RADIUS,
  gravity: MARS_MOON_GRAVITY,
  walkSpeed: MARS_MOON_WALK_SPEED,
  jumpSpeed: MARS_MOON_JUMP_SPEED,
  eyeHeight: MARS_MOON_EYE_HEIGHT,
};

/** Fly-into trigger: radius + 4.5 — the moon law (lib/moon.js). 46.5 now. */
export const MARS_MOON_TRIGGER_RADIUS = MARS_MOON_RADIUS + 4.5; // 46.5
/** Solid collider radius (radius + 1). */
export const MARS_MOON_COLLIDER_RADIUS = MARS_MOON_RADIUS + 1; // 43
/** Free-fly rest distance off the surface (collider + 1.2). */
export const MARS_MOON_FLY_REST = MARS_MOON_COLLIDER_RADIUS + 1.2; // 44.2

/** Mars as seen from its moon: 26° up ahead on arrival, 180 away, radius 45 — a big red planet in the sky, the hub Moon's Earth at the same scale. */
export const MARS_MOON_MARS_DIR = { x: 0, y: 0.5, z: -Math.sqrt(3) / 2 };
export const MARS_MOON_MARS_DISTANCE = 180;
export const MARS_MOON_MARS_RADIUS = 45;

/** The landing site: the +Y pole, |p| = radius exactly. */
export const MARS_MOON_LANDING_DIR = { x: 0, y: 1, z: 0 };
export const MARS_MOON_LANDING_FEET = {
  x: MARS_MOON_LANDING_DIR.x * MARS_MOON_RADIUS,
  y: MARS_MOON_LANDING_DIR.y * MARS_MOON_RADIUS,
  z: MARS_MOON_LANDING_DIR.z * MARS_MOON_RADIUS,
};
/** Spawn offset south of the pad along the surface (arc metres). */
export const MARS_MOON_SPAWN_OFFSET_M = 3;
/** Spawn feet: 3 m south of the pad along the surface, |p| = radius exactly. */
export const MARS_MOON_SPAWN_FEET = (() => {
  const a = MARS_MOON_SPAWN_OFFSET_M / MARS_MOON_RADIUS; // arc angle, radians
  // South at the landing site is +Z (north is -Z, toward Mars's azimuth).
  const dx = 0;
  const dy = Math.cos(a);
  const dz = Math.sin(a);
  const len = Math.hypot(dx, dy, dz);
  return { x: (dx / len) * MARS_MOON_RADIUS, y: (dy / len) * MARS_MOON_RADIUS, z: (dz / len) * MARS_MOON_RADIUS };
})();

/** Fresh walker state: standing at the spawn point, grounded, still. */
export function marsMoonLandingState() {
  return { feet: { ...MARS_MOON_SPAWN_FEET }, vr: 0, grounded: true };
}

/** Height of feet above the moon's surface (m) — 0 when grounded. */
export function marsMoonWalkerHeight(feet) {
  return Math.hypot(feet.x, feet.y, feet.z) - MARS_MOON_RADIUS;
}

// ── seeded scatter (the Moon's shape, the red moon's seeds) ────
function moonLcg(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

// Rocks near the landing site: 0.04–0.19 rad from the pad
// (~1.7–8 m away on the bigger moon), placement math (Rodrigues:
// the landing up rotated by ang around a horizontal axis at
// azimuth az), sunk slightly so they rest on the ground.
function placementsNearPad({ count, seed, minAng, maxAng, minSize, maxSize }) {
  const rnd = moonLcg(seed);
  const up = { x: 0, y: 1, z: 0 };
  const out = [];
  for (let i = 0; i < count; i++) {
    const az = rnd() * Math.PI * 2;
    const ang = minAng + rnd() * (maxAng - minAng);
    const axis = { x: Math.cos(az), y: 0, z: Math.sin(az) };
    const cross = { x: axis.y * up.z - axis.z * up.y, y: axis.z * up.x - axis.x * up.z, z: axis.x * up.y - axis.y * up.x };
    const dir = {
      x: up.x * Math.cos(ang) + cross.x * Math.sin(ang),
      y: up.y * Math.cos(ang) + cross.y * Math.sin(ang),
      z: up.z * Math.cos(ang) + cross.z * Math.sin(ang),
    };
    const size = minSize + rnd() * (maxSize - minSize);
    out.push({
      pos: { x: dir.x * (MARS_MOON_RADIUS - size * 0.3), y: dir.y * (MARS_MOON_RADIUS - size * 0.3), z: dir.z * (MARS_MOON_RADIUS - size * 0.3) },
      size,
      rot: rnd() * Math.PI * 2,
    });
  }
  return out;
}

/** Scattered rocks near the landing zone (seeded — same every load). */
export function marsMoonRockPlacements() {
  return placementsNearPad({ count: 24, seed: 20261117, minAng: 0.04, maxAng: 0.19, minSize: 0.3, maxSize: 1.6 });
}

/** Small pebbles scattered on and around the pad (seeded — same every load). */
export function marsMoonPebblePlacements() {
  return placementsNearPad({ count: 14, seed: 20261118, minAng: 0.015, maxAng: 0.075, minSize: 0.05, maxSize: 0.16 });
}

export const MARS_MOON_GLOBAL_ROCK_COUNT = 140;
export const MARS_MOON_GLOBAL_PEBBLE_COUNT = 90;
export const MARS_MOON_GLOBAL_EXCLUDE_RAD = 0.2;

/** Rocks across the WHOLE moon (seeded — same every load). */
export function marsMoonGlobalRockPlacements() {
  return scatterSpherePlacements({ radius: MARS_MOON_RADIUS, count: MARS_MOON_GLOBAL_ROCK_COUNT, seed: 20261119, minSize: 0.3, maxSize: 1.8, excludeRad: MARS_MOON_GLOBAL_EXCLUDE_RAD });
}

/** Pebbles across the WHOLE moon (seeded — same every load). */
export function marsMoonGlobalPebblePlacements() {
  return scatterSpherePlacements({ radius: MARS_MOON_RADIUS, count: MARS_MOON_GLOBAL_PEBBLE_COUNT, seed: 20261120, minSize: 0.05, maxSize: 0.16, excludeRad: MARS_MOON_GLOBAL_EXCLUDE_RAD });
}

/** Dust motes drifting around the landing site (the Moon's field shape, this moon's seed). */
export const MARS_MOON_DUST_FIELD = { count: 160, width: 12, height: 3.5, depth: 12, yBase: 0.3, seed: 'mars-moon-pad', sprite: 'grain' };
