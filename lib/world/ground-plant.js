// lib/world/ground-plant.js — THE FEET-PLANTED LAW (Merlin,
// Dec 28 2026: "no characters/companions walk through floor").
//
// One pure helper every realm's characters, companions and NPCs
// share, so feet stay ON the floor they are actually over:
//
//   1. Ground is sampled at the BODY's own (x, z) — never the
//      owner's/player's height copied sideways. A companion in a
//      formation slot beside a platform stands on the platform
//      (or the street), whichever is under ITS feet.
//   2. Easing toward a new ground height may only lag ABOVE the
//      floor (stepping down settles), never below it: stepping
//      UP onto a platform/stair/crest plants instantly, so the
//      body never clips through the rising floor while a lerp
//      catches up. This was the shared root bug — smooth-settle
//      lerps in walk-controls / pose-driver lift / companion
//      follow all lagged under rising ground.
//   3. Bob/breathing offsets are lift-only (>= 0). A signed sine
//      bob dips feet through the floor for half of every cycle.
//
// Pure math, no three.js/DOM: node-testable, importable anywhere.

/** Lift-only bob: a signed breathing/gait bob can never dip
 *  feet below the floor plane the body stands on. NaN-safe. */
export function plantedBob(bob) {
  const v = typeof bob === 'number' && Number.isFinite(bob) ? bob : 0;
  return v > 0 ? v : 0;
}

/** Highest finite candidate, or fallback when none is finite.
 *  Ground truth is the TOP surface under the feet: base floor,
 *  platform, stair tread, ramp and deck compete and the highest
 *  one the body is over wins — never an average, never the
 *  lowest (that is how bodies end up inside platforms). */
export function maxGroundY(candidates, fallback = 0) {
  let best = null;
  for (const c of candidates || []) {
    if (typeof c === 'number' && Number.isFinite(c)) {
      if (best == null || c > best) best = c;
    }
  }
  return best == null ? fallback : best;
}

/**
 * Ground height from flat-topped surfaces at (x, z).
 * Each surface: { x, z, y, halfX, halfZ } (rect) or
 * { x, z, y, r } (disc). Returns the highest surface top the
 * point is over, or null when no surface is underfoot.
 * Stepped platforms register one surface per tread (widest,
 * lowest first is fine — the max wins).
 */
export function surfaceGroundY(x, z, surfaces) {
  let best = null;
  for (const s of surfaces || []) {
    if (!s || !Number.isFinite(s.y)) continue;
    const dx = x - s.x;
    const dz = z - s.z;
    const inside = s.r != null
      ? dx * dx + dz * dz <= s.r * s.r
      : Math.abs(dx) <= (s.halfX || 0) && Math.abs(dz) <= (s.halfZ || 0);
    if (inside && (best == null || s.y > best)) best = s.y;
  }
  return best;
}

/**
 * One frame of feet height toward `groundY` (the floor under
 * the body's own x/z). Rising ground plants instantly — the
 * returned y is NEVER below groundY. Falling ground eases down
 * at `rate`/s so stepping off a platform settles instead of
 * snapping, still never crossing below the new floor. A level
 * change (teleport between floors, |diff| > snapM) snaps, so a
 * companion never lerps hundreds of metres through the world
 * when its owner takes a portal/elevator.
 */
export function stepPlantedY(currentY, groundY, dt, { rate = 10, snapM = 4 } = {}) {
  const ground = Number.isFinite(groundY) ? groundY : 0;
  const cur = Number.isFinite(currentY) ? currentY : ground;
  if (Math.abs(ground - cur) > snapM) return ground;
  if (ground >= cur) return ground; // step up: plant now, never clip
  const step = Math.max(0, Math.min(0.1, Number(dt) || 0));
  const eased = cur + (ground - cur) * (1 - Math.exp(-rate * step));
  return Math.max(ground, eased);
}

/**
 * Feet height for a body whose model origin may not be at its
 * soles: given the model's measured lowest point in local units
 * (bbox min.y, already scaled), the root y that puts the lowest
 * point exactly on `groundY`. Center-origin GLBs (min.y = -h/2)
 * and feet-origin GLBs (min.y = 0) both plant correctly.
 */
export function rootYForFeet(groundY, modelMinY) {
  const ground = Number.isFinite(groundY) ? groundY : 0;
  const min = Number.isFinite(modelMinY) ? modelMinY : 0;
  return ground - min;
}
