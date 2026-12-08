// lib/hub-baseball/placement.js
// Where the Hub Baseball pieces sit in the hub — pure, headless-testable.
// The blue giant star stands on/near the hub axis, directly above
// Earth. The BALL, the SCOREBOARD and (since Nov 27, 2026) the PLATE
// sit on orbit ring 1 (r = 491.4, lib/hub-orbit-rings.js) — the
// symmetry round (Dec 8, 2026, Merlin) moves them in from ring 2
// onto the first ring, evenly spaced with the planets, and halves
// the ball (r 55 → 27.5). The ball keeps its wrap and its direction
// (ring-1 slot 2, -120°); the plate still sits directly above the
// ball, resting on its top; the scoreboard still sits beside it.
// SWING still works from the plate; the flight starts at the ball,
// not the plate.
//
// Anchors (from lib/god-orbits.js / lib/home-positions.js, imported —
// never re-typed — so a hub-layout move moves these clearances with it):
//   ORBIT_CENTER (0,35,-80) — spawn / hub axis.
//   EARTH_CENTER (0,-30,-80) r=55 — the planet under the plate.
//   God-planet ring 1965.6 — GOD_BANDS radii (all one ring now).
//   Tower ring 982.8, box half-side 16.768.

import { EARTH_CENTER, EARTH_RADIUS, GOD_BANDS, ORBIT_CENTER } from '../god-orbits.js';
import { GOD_TOWER_SPOTS, TOWER_ORBIT_RADIUS } from '../home-positions.js';
import { TOWER_BOX_HALF_SIDE } from '../tower-collider.js';
import { ASTEROID_CENTER, ASTEROID_FIELD_RADIUS } from '../hub-layout.js';

/** Home plate — the batting position sits directly ABOVE the
 * baseball's spot on orbit ring 1 — same x/z as the ball rest, 32.5
 * above the ball centre. That is the mirror of the original
 * arrangement (the plate was 60 BELOW the ball centre): the ball's
 * top is y=62.5 (centre 35 + halved radius 27.5) and the plate sits
 * 5 above it at y=67.5, the plate's bottom edge dipping 3.5 into the
 * ball's top exactly as before — the plate is a marker resting
 * against the ball, not a separate solid. The user bats from above
 * the ball and the flight launches from the ball below. */
export const PLATE_POS = [-245, 67.5, -506];
/**
 * Plate viewpoint — where the camera lands when a flight ends, before
 * the handoff back to hub_freeroam. Derived from the plate (never
 * re-typed): the camera sits 135 toward the hub from the plate along
 * the inward radial + 20 up, and looks at the plate + 15 to the
 * viewer's right + 30 DOWN (the ball now hangs BELOW the plate, so
 * the framing flips from the original: the plate reads ~13° above
 * centre and the ball ~12° below it, vertical half-FOV 26°, and the
 * scoreboard sits ~26° off-axis — in frame on desktop/landscape, at
 * the edge on a portrait phone, plate + ball winning, as before).
 * [-178, 87.5, -389] looks at [-232, 37.5, -513]. The spot is ~145
 * from the ball (clears r=27.5) and ~180 from the scoreboard.
 */
export const PLATE_VIEW_POS = [-178, 87.5, -389];
export const PLATE_VIEW_LOOKAT = [-232, 37.5, -513];
/**
 * Ball rest — MOVED by the symmetry round (Dec 8, 2026, Merlin):
 * the baseball now rests on orbit ring 1 (r = 491.4), slot 2
 * (-120°), evenly spaced with the planets. The DIRECTION is kept
 * from the ring-2 spot ([-501, 35, -926] — angle ≈ -120.6°); only
 * the distance is snapped to ring 1, per the ring placement rule
 * (placePlanetOnRing: a planet keeps its own direction, only its
 * distance is snapped). The height is flattened onto the ring plane
 * (ORBIT_CENTER.y = 35). [-245, 35, -506]: radial 491.43
 * (whole-unit rounding, within 0.5 of 491.4).
 */
export const BALL_REST = [-245, 35, -506];
/** The orbit ring the baseball sits on (ring 1 is Miles Vault's too — the ball shares it, slot 2). */
export const BALL_RING_INDEX = 1;
/** The ball's OLD rest (above home plate) — now the blue giant star's spot. */
export const OLD_BALL_REST = [0, 150, -80];
/** Blue giant star — stands where the baseball was, same planet-sized presence. */
export const BLUE_STAR_POS = [0, 150, -80];
/** Blue giant star radius — STAYS 55. It used to match the baseball's
 * radius; the symmetry round (Dec 8, 2026) halves the baseball to
 * 27.5 and the star is NOT halved (Merlin ordered the baseball
 * halved, not the star), so the link is broken by his order. */
export const BLUE_STAR_RADIUS = 55;
/** Ball radius — HALVED by the symmetry round (Dec 8, 2026, Merlin):
 * diameter 55, half the Earth-sized 110 it was. */
export const BALL_RADIUS = 27.5;
/**
 * Scoreboard — billboard plane 44x26, always faces the camera. MOVED
 * by the symmetry round (Dec 8, 2026): it now sits BESIDE the
 * halved baseball on ring 1, on the right side as approached from
 * the hub — the same side the SWING button sits on (bottom-right).
 * Ball centre + tangent*90, tangent (0.8669, -0.4985) = the viewer's
 * right when flying out from the hub; the offset is perpendicular to
 * the radial, so the board sits beside the ball, never in front of
 * it. Board-ball distance ~90 > 27.5 + 22 = 49.5, so the board clears
 * the ball's silhouette by ~40. Same height as the ball centre
 * (y = 35, the ring plane).
 */
export const SCOREBOARD_POS = [-167, 35, -551];
/** Scoreboard plane size [width, height]. */
export const SCOREBOARD_SIZE = [44, 26];
/** Near-plate radius — inside this the SWING orb shows. The plate is
 * on ring 2 now, so the user flies out to the ball to find it. */
export const PLATE_PROXIMITY_RADIUS = 150;

export function dist3(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Horizontal distance from the hub axis (the x/z of ORBIT_CENTER). */
export function hubRadial(pos) {
  const dx = pos[0] - ORBIT_CENTER.x;
  const dz = pos[2] - ORBIT_CENTER.z;
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Clearance from a sphere of the given radius centred at `pos` to the
 * surface of Earth. Positive = clear. (radius 0 = a bare point.)
 */
export function earthSurfaceClearance(pos, radius = 0) {
  return dist3(pos, [EARTH_CENTER.x, EARTH_CENTER.y, EARTH_CENTER.z]) - EARTH_RADIUS - radius;
}

/**
 * Clearance to the nearest god-planet lane: how far the point's
 * radial distance sits from the ring circle (GOD_BANDS radius
 * 1965.6, one ring now).
 */
export function satelliteLaneClearance(pos) {
  const r = hubRadial(pos);
  let best = Infinity;
  for (const band of GOD_BANDS) best = Math.min(best, Math.abs(r - band.radius));
  return best;
}

/**
 * Conservative clearance to the tower ring: radial distance to the ring
 * circle minus the tower box half-side, i.e. the distance to the nearest
 * tower box face plane along the radial. Positive = clear of every box.
 */
export function towerRingClearance(pos) {
  return Math.abs(hubRadial(pos) - TOWER_ORBIT_RADIUS) - TOWER_BOX_HALF_SIDE;
}

/** Horizontal distance to the nearest tower centre (24 spots). */
export function nearestTowerCentreDistance(pos) {
  let best = Infinity;
  for (const spot of GOD_TOWER_SPOTS) {
    const dx = pos[0] - spot.pos[0];
    const dz = pos[2] - spot.pos[2];
    best = Math.min(best, Math.sqrt(dx * dx + dz * dz));
  }
  return best;
}

/**
 * Clearance from a sphere of the given radius centred at `pos` to the
 * asteroid belt (centre ASTEROID_CENTER, radius ASTEROID_FIELD_RADIUS).
 * Positive = clear of every rock. The moved ball rest must clear it.
 */
export function asteroidBeltClearance(pos, radius = 0) {
  const dx = pos[0] - ASTEROID_CENTER.x;
  const dy = pos[1] - ASTEROID_CENTER.y;
  const dz = pos[2] - ASTEROID_CENTER.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - ASTEROID_FIELD_RADIUS - radius;
}

/** All five clearances for one position. */
export function clearancesFor(pos, radius = 0) {
  return {
    earth: earthSurfaceClearance(pos, radius),
    satelliteLane: satelliteLaneClearance(pos),
    towerRing: towerRingClearance(pos),
    nearestTowerCentre: nearestTowerCentreDistance(pos),
    belt: asteroidBeltClearance(pos, radius),
  };
}

/** The four pieces' clearances, in one object (ball + star count their radius). */
export function placementClearances() {
  return {
    plate: clearancesFor(PLATE_POS, 0),
    ball: clearancesFor(BALL_REST, BALL_RADIUS),
    scoreboard: clearancesFor(SCOREBOARD_POS, 0),
    star: clearancesFor(BLUE_STAR_POS, BLUE_STAR_RADIUS),
  };
}

/**
 * True when every piece clears Earth, the lanes, the tower ring and the
 * asteroid belt. (nearestTowerCentre is informational — the ring
 * clearance is the gate.)
 */
export function isPlacementClear(clearances = placementClearances()) {
  return ['plate', 'ball', 'scoreboard', 'star'].every((key) => {
    const c = clearances[key];
    return c.earth > 0 && c.satelliteLane > 0 && c.towerRing > 0 && c.belt > 0;
  });
}
