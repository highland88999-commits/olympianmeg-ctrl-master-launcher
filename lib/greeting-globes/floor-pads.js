// lib/greeting-globes/floor-pads.js — the three floor portals at the
// centre of the Greeting Globes world (plan §4.4: the triangle-point
// floor portals, Krampus shape — walk ONTO to drop in).
//
// The Hub in one, Krampus in another, the Fortress of Solitude in the
// third. The Hub is the site root (app/page.jsx is the hub world).
// The pads wear procedural CGI faces (warm gold swirl, dark red/gold,
// ice blue) — no portal videos, so a pad can never go black for a
// missing video.
//
// Shape mirrors lib/krampus/floor-pads.js: one disc constant + one
// `isOn…` position test + one guard (own once-per-entry state, 1500 ms
// re-arm) + the page navigates. Pure: no DOM, no React, no three.js —
// node tests drive this module.

/** Radius of every centre pad (metres). */
export const FLOOR_PAD_R = 2.2;

/** Radius of the central plaza disc the pads sit in (metres). */
export const PLAZA_R = 10;

/** How far each pad sits from the plaza centre (metres). */
export const FLOOR_PAD_RING = 5;

/** Guard re-arm, mirroring the floor-drop guard (ms). */
export const FLOOR_PAD_GUARD_REARM_MS = 1500;

/**
 * The three centre pads, 120 degrees apart around the plaza centre,
 * each r 2.2 — chord ~8.66 m apart, rim-to-rim lanes 4.26 m, so they
 * never clash and the walker has wide lanes around every pad
 * (Krampus, Dec 2 ~00:51). The Hub sits on the far side, dead ahead
 * from the spawn (0, 18).
 */
export const GREETING_FLOOR_PADS = [
  {
    key: 'hub',
    name: 'Hub',
    route: '/',
    x: 0,
    z: -5,
    r: FLOOR_PAD_R,
    style: 'gold',
    rim: 0xffd97a,
    glow: 0xffc24d,
  },
  {
    key: 'krampus',
    name: 'Krampus',
    route: '/krampus',
    x: (-5 * Math.sqrt(3)) / 2,
    z: 2.5,
    r: FLOOR_PAD_R,
    style: 'ember',
    rim: 0xc8102e,
    glow: 0xff5a1f,
  },
  {
    key: 'fortress',
    name: 'Fortress of Solitude',
    route: '/fortress-of-solitude',
    x: (5 * Math.sqrt(3)) / 2,
    z: 2.5,
    r: FLOOR_PAD_R,
    style: 'ice',
    rim: 0x7fd8ff,
    glow: 0x00f2ff,
  },
];

/** The pad for a key, or null. */
export function greetingFloorPadByKey(key) {
  if (typeof key !== 'string') return null;
  return GREETING_FLOOR_PADS.find((p) => p.key === key) || null;
}

/**
 * True when (x, z) is standing on the pad. A walker standing exactly
 * on the rim is not yet in — same rule as the floor-drop disc.
 */
export function isOnGreetingFloorPad(x, z, pad) {
  if (!pad || typeof pad.x !== 'number' || typeof pad.z !== 'number' || typeof pad.r !== 'number') return false;
  const dx = Number(x) - pad.x;
  const dz = Number(z) - pad.z;
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
  return dx * dx + dz * dz < pad.r * pad.r;
}

/** The pad under (x, z), or null when the walker stands on none. */
export function greetingFloorPadAt(x, z) {
  for (const pad of GREETING_FLOOR_PADS) {
    if (isOnGreetingFloorPad(x, z, pad)) return pad;
  }
  return null;
}

/** Fresh guard state. Each page holds its OWN guard object. */
export function createGreetingFloorPadGuard() {
  return { lastMs: 0, traveling: false };
}

/**
 * The once-per-entry guard, mirroring floorPadGuardShouldFire: fires
 * true the first frame the walker is on a pad, then stays silent while
 * they stand on it, and re-arms only after they step back out AND
 * FLOOR_PAD_GUARD_REARM_MS have passed since the last firing.
 * `nowMs` is the page clock in ms. Returns the pad that fired, or null.
 */
export function greetingFloorPadGuardShouldFire(guard, x, z, nowMs) {
  if (!guard || !Number.isFinite(nowMs)) return null;
  const pad = greetingFloorPadAt(x, z);
  if (!pad) {
    guard.traveling = false;
    return null;
  }
  if (guard.traveling) return null;
  if (nowMs - guard.lastMs <= FLOOR_PAD_GUARD_REARM_MS) return null;
  guard.traveling = true;
  guard.lastMs = nowMs;
  return pad;
}

/** Plain-English hint for the HUD, one line. */
export const GREETING_FLOOR_PAD_HINT = 'Step onto a floor pad to drop into that realm';
