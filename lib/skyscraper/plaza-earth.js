// lib/skyscraper/plaza-earth.js
//
// Merlin Dec 28 2026: swap the Skyscraper plaza Christmas tree
// for the Earth as it appears in /hub — a turning globe atop a
// stepped plinth, Daily Planet style (globe crowning the
// building, diameter a touch wider than the cornice it sits
// on), sized to fit the tree's spot. Tap the globe = dive to
// the hub (the Dec 27 hub Earth-at-tree behaviour: tap runs
// the same dive the hub Earth gives; here the dive lands in
// /hub via the flame cutscene Exterior already owns).
//
// Placement law (pure, pinned by tests/plaza-earth):
//  - same spot the tree stood: [-20, -479.9, 92], left of the
//    Eternal Flame inside the spawn frame (0,-478.3,148).
//  - total height stays under the tree's 40.56 m envelope, so
//    the spawn-frame elevations the tree was pinned to hold.
//  - globe diameter (21) overhangs the cornice (20) and shaft
//    (18) — Daily Planet fit — while its east edge (-9.5) and
//    the plinth base east edge (-8) stay west of x=-3, never
//    blocking the spawn -> flame -> entrance path.
//  - permanent, not seasonal: no treeVisible gate. The tree,
//    mistletoe, snowy platform and MERRY CHRISTMAS label are
//    gone from this spot; the PHOTO orb (Dec 27 wraps) stays.

export const PLAZA_EARTH_POSITION = [-20, -479.9, 92];
export const PLAZA_EARTH_LABEL = 'HUB';
export const PLAZA_EARTH_ROUTE = '/hub?from=ground';

// Hub Earth treatment, reused (components/SeasonalDecor.jsx
// HubEarthAtTree, Dec 27): real day texture, plain blue until
// it lands, atmosphere rim, gold ring, spin 0.12 rad/s.
export const PLAZA_EARTH_TEXTURE = '/textures/earth/earth-day.jpg';
export const PLAZA_EARTH_SPIN_RAD_S = 0.12;
export const PLAZA_EARTH_RADIUS = 10.5;

// Stepped Art-Deco plinth, bottom tier first. Widths are the
// square footprint; heights stack to PLAZA_EARTH_PLINTH_H.
export const PLAZA_EARTH_TIERS = Object.freeze([
  Object.freeze({ name: 'base', width: 24, height: 3 }),
  Object.freeze({ name: 'step', width: 21, height: 3 }),
  Object.freeze({ name: 'shaft', width: 18, height: 11 }),
  Object.freeze({ name: 'cornice', width: 20, height: 1.6 }),
]);

export const PLAZA_EARTH_PLINTH_H = PLAZA_EARTH_TIERS
  .reduce((sum, t) => sum + t.height, 0); // 18.6

// Globe nestles into the cornice cradle: centre sits 8.4 above
// the plinth top, so 2.1 of the radius is sunk in the cradle
// ring and the globe reads seated, not floating or swallowed.
export const PLAZA_EARTH_CENTRE_ABOVE_PLINTH = 8.4;
export const PLAZA_EARTH_CENTRE_Y = PLAZA_EARTH_POSITION[1]
  + PLAZA_EARTH_PLINTH_H + PLAZA_EARTH_CENTRE_ABOVE_PLINTH;
export const PLAZA_EARTH_TOP_Y = PLAZA_EARTH_CENTRE_Y + PLAZA_EARTH_RADIUS;
export const PLAZA_EARTH_LABEL_Y = PLAZA_EARTH_TOP_Y + 3.2;

// PHOTO orb keeps its Dec 27 spot at the spawn-side edge.
export const PLAZA_EARTH_PHOTO_ORB = [-6.5, -476.6, 106];

export const SPAWN_POSITION = [0, -478.3, 148];
export const FLAME_POSITION = [0, -479.9, 120];

export function plazaEarthHeightM() {
  return PLAZA_EARTH_PLINTH_H + PLAZA_EARTH_CENTRE_ABOVE_PLINTH
    + PLAZA_EARTH_RADIUS; // 37.5, under the tree's 40.56
}

// Widest east reach (globe or plinth base) — west of the path.
export function plazaEarthPathEdgeX() {
  const widest = Math.max(PLAZA_EARTH_RADIUS,
    ...PLAZA_EARTH_TIERS.map((t) => t.width / 2));
  return PLAZA_EARTH_POSITION[0] + widest;
}

export function plazaEarthFlameClearanceM() {
  const dx = PLAZA_EARTH_POSITION[0] - FLAME_POSITION[0];
  const dz = PLAZA_EARTH_POSITION[2] - FLAME_POSITION[2];
  return Math.hypot(dx, dz) - PLAZA_EARTH_RADIUS;
}

// Angle (deg) of the globe centre left of spawn forward (-z).
export function plazaEarthSpawnBearingDeg() {
  const dx = PLAZA_EARTH_POSITION[0] - SPAWN_POSITION[0];
  const dz = SPAWN_POSITION[2] - PLAZA_EARTH_POSITION[2];
  return Math.atan2(Math.abs(dx), dz) * 180 / Math.PI;
}

// Angle (deg) up from spawn eye to the top of the globe.
export function plazaEarthTopElevationDeg() {
  const dx = PLAZA_EARTH_POSITION[0] - SPAWN_POSITION[0];
  const dz = SPAWN_POSITION[2] - PLAZA_EARTH_POSITION[2];
  const dist = Math.hypot(dx, dz);
  return Math.atan2(PLAZA_EARTH_TOP_Y - SPAWN_POSITION[1], dist)
    * 180 / Math.PI;
}
