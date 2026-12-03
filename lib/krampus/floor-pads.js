// lib/krampus/floor-pads.js — the three floor portals at the centre of
// the Krampus world (Merlin, Dec 1 ~23:21 — correction: "Walking ON
// these drops you into that realm"). They are FLOOR pads you walk onto,
// NOT standing walk-through portals. The Fortress mountain-face portals
// stay walk-through; this correction is for the Krampus centre pads only.
//
// Shape mirrors lib/world/floor-drop.js: one disc constant + one
// `isOn…` position test + one guard (own once-per-entry state, 1500 ms
// re-arm) + the page navigates. The difference: no fall, no shaft —
// stepping on a pad travels straight to the destination route.
//
// Pure: no DOM, no React, no three.js — node tests drive this module.

/** Radius of every centre pad (metres). */
export const FLOOR_PAD_R = 2.2;

/** Radius of the central plaza disc the pads sit in (metres). */
export const PLAZA_R = 10;

/**
 * How far the portal floor podium (plaza + pads) sits BACK from the
 * halls (Merlin, Dec 2 ~16:51: "Move the portal floor podium in
 * Krampus back away from the halls a bit"). The hall mouths sit at
 * r 12 and the plaza edge at r 10 — a 2 m gap; 4 m back puts the
 * podium's north edge ~6 m from the mouths and its south edge 4 m
 * from the spawn, so the pads read as their own platform instead of
 * crowding the canyon entrances. Applied to every pad's z and to the
 * plaza disc + rim in the world builder, so the guard, the meshes
 * and the labels all move together.
 */
export const PLAZA_BACK_M = 4;

/** How far each pad sits from the plaza centre (metres). */
export const FLOOR_PAD_RING = 5;

/**
 * The clear walking space around the pads (Merlin, Dec 2 ~00:51:
 * "Leave enough space around the floor portals for users to walk
 * around and easily access both canyons"). All in metres:
 * - chord: centre-to-centre between adjacent pads (120° on the ring)
 * - rimGap: clear lane between two pad rims (the walk-through lanes)
 * - outerLane: clear lane between a pad rim and the plaza edge
 * - centreClear: clear standing circle at the plaza centre
 * At ring 5: chord 8.66, rim gap 4.26, outer lane 2.8, centre 2.8.
 * The paths from spawn past the pads to BOTH canyon mouths run the
 * 4.26 m inter-pad lanes — nobody squeezes past a pad or a rim.
 */
export function plazaClearances() {
  const chord = FLOOR_PAD_RING * Math.sqrt(3);
  return {
    ring: FLOOR_PAD_RING,
    chord,
    rimGap: chord - 2 * FLOOR_PAD_R,
    outerLane: PLAZA_R - (FLOOR_PAD_RING + FLOOR_PAD_R),
    centreClear: FLOOR_PAD_RING - FLOOR_PAD_R,
  };
}

/** Guard re-arm, mirroring the floor-drop guard (ms). */
export const FLOOR_PAD_GUARD_REARM_MS = 1500;

/**
 * The three centre pads, 120 degrees apart around the plaza centre,
 * each r 2.2 — chord ~8.66 m apart, rim-to-rim lanes 4.26 m, so they
 * never clash and the walker has wide lanes around every pad
 * (Merlin, Dec 2 ~00:51). Hell sits on the far side, dead ahead
 * from the spawn (0, 18).
 * Video faces follow Merlin's standing rule: the same video the
 * portal menu uses for that program. All three exist now (video
 * round, Dec 2, 2026): middle-earth.mp4, hell.mp4 and
 * fortress-of-solitude.mp4 in public/videos/portals/. Before the
 * round, Hell + Fortress wore a procedural CGI face.
 */
export const FLOOR_PADS = [
  {
    key: 'hell',
    name: 'Hell',
    route: '/hell',
    x: 0,
    z: -5 + PLAZA_BACK_M,
    r: FLOOR_PAD_R,
    style: 'fiery',
    video: '/videos/portals/hell.mp4',
    videoOwed: false,
    rim: 0xff5a1f,
    glow: 0xff2d00,
  },
  {
    key: 'middle-earth',
    name: 'Middle-earth',
    route: '/middle-earth',
    x: (-5 * Math.sqrt(3)) / 2,
    z: 2.5 + PLAZA_BACK_M,
    r: FLOOR_PAD_R,
    style: 'elvish',
    video: '/videos/portals/middle-earth.mp4',
    videoOwed: false,
    rim: 0x7ddc6a,
    glow: 0x2f7d32,
  },
  {
    key: 'fortress',
    // "Fortress" only (Merlin, Dec 2 ~16:51): the full "Fortress of
    // Solitude" was cut off on the pad label — the sprite canvas is
    // 512 px wide at 56 px type and the full name measures ~720 px.
    // The key + route stay 'fortress' / '/fortress-of-solitude'.
    name: 'Fortress',
    route: '/fortress-of-solitude',
    x: (5 * Math.sqrt(3)) / 2,
    z: 2.5 + PLAZA_BACK_M,
    r: FLOOR_PAD_R,
    style: 'ice',
    video: '/videos/portals/fortress-of-solitude.mp4',
    videoOwed: false,
    rim: 0x7fd8ff,
    glow: 0x00f2ff,
  },
];

/** The pad for a key, or null. */
export function floorPadByKey(key) {
  if (typeof key !== 'string') return null;
  return FLOOR_PADS.find((p) => p.key === key) || null;
}

/**
 * True when (x, z) is standing on the pad. A walker standing exactly
 * on the rim is not yet in — same rule as the floor-drop disc.
 */
export function isOnFloorPad(x, z, pad) {
  if (!pad || typeof pad.x !== 'number' || typeof pad.z !== 'number' || typeof pad.r !== 'number') return false;
  const dx = Number(x) - pad.x;
  const dz = Number(z) - pad.z;
  if (!Number.isFinite(dx) || !Number.isFinite(dz)) return false;
  return dx * dx + dz * dz < pad.r * pad.r;
}

/** The pad under (x, z), or null when the walker stands on none. */
export function floorPadAt(x, z) {
  for (const pad of FLOOR_PADS) {
    if (isOnFloorPad(x, z, pad)) return pad;
  }
  return null;
}

/** Fresh guard state. Each page holds its OWN guard object. */
export function createFloorPadGuard() {
  return { lastMs: 0, traveling: false };
}

/**
 * The once-per-entry guard, mirroring floorDropGuardShouldFire: fires
 * true the first frame the walker is on a pad, then stays silent while
 * they stand on it, and re-arms only after they step back out AND
 * FLOOR_PAD_GUARD_REARM_MS have passed since the last firing.
 * `nowMs` is the page clock in ms. Returns the pad that fired, or null.
 */
export function floorPadGuardShouldFire(guard, x, z, nowMs) {
  if (!guard || !Number.isFinite(nowMs)) return null;
  const pad = floorPadAt(x, z);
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
export const FLOOR_PAD_HINT = 'Step onto a floor pad to drop into that realm';
