// lib/land-of-the-dead/world.js — THE LAND OF THE DEAD (Merlin, Nov 16, 2026;
// reshaped Dec 5, 2026: ENDLESS FLAT, by his order from the phone video).
//
// The fields where the dead wander: not one mythology's hell but the
// land itself — ashen ground under a pale moon, dead trees, tilted
// gravestones, cold wisps, and the wandering souls (lib/land-of-the-dead/
// souls.js). The ground is a FLAT ENDLESS PLAIN now — the Nov 18
// afterlife pattern (lib/afterlife/streaming.js, the same streaming
// ground the other 24 afterlife realms walk): the floor streams in
// chunks around the walker, no edge, no wall, no turn-back (the
// no-barriers law). Walk 6 m/s under Earth's own real gravity
// (9.81 m/s²), eye 1.7 m, jump 3.0 m/s take-off (apex 0.46 m,
// hang 0.61 s) — the honest Earth hop, unchanged.
//
// THE SPHERE IS RETIRED (Dec 5, 2026 — Merlin, from the phone video:
// "Make sure the land of the dead has a floor, is walkable, is an
// infinite landscape"). The old shape was a 55 m sphere: the ground
// curved away underfoot within ~10 m and the whole view read as
// cloud/fog, the trees read as floating, and the world ended after
// one 345 m lap. The growth law went with it — an endless world
// never fills, so there is no radius to grow and no lap to walk:
// radiusFor / capacityFor / growthFor are gone, not kept as dead
// code. What stays: the home region (r = 380 m, the other realms'
// radius), the four named places, the moon 26° up ahead on arrival,
// the Pale Gate on the far side of the home region, and the drift
// shades in their three discs (the life-line's flat view — those
// cells were flat all along).
//
// Pure: no DOM, no React, no THREE — node tests drive this module
// directly.

/** The Land of the Dead route. */
export const LAND_OF_THE_DEAD_ROUTE = '/land-of-the-dead';

/** Home-region radius (m) — the other 24 afterlife realms' radius. */
export const WORLD_RADIUS = 380;

/** Spawn: the Arrival Field, the floor drop sets you down here. */
export const SPAWN = { x: 0, z: 0 };

/** Walk speed (m/s), eye height (m), gravity, jump take-off (m/s). */
export const WALK_SPEED = 12;
export const EYE_HEIGHT = 1.7;
export const GRAVITY = 9.81;
export const JUMP_SPEED = 3.0;

/**
 * Forward vector for a camera yaw (three.js convention: camera looks
 * down -Z at yaw 0, rotation.y = yaw). yaw 0 faces north (-Z).
 */
export function forward(yaw) {
  return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
}

/** Right vector for a camera yaw. */
export function right(yaw) {
  return { x: Math.cos(yaw), z: -Math.sin(yaw) };
}

/**
 * One movement step: apply the delta, nothing to enforce. The world
 * is endless (Merlin, Dec 5, 2026) — there is no rim, no wall, no
 * river to bar, so a step past the old 380 m home radius lands
 * where it lands. Returns { x, z, blocked } — blocked is always
 * false here; the shape is kept so the scene's rig reads like the
 * other realms' rigs.
 */
export function stepPosition(x0, z0, dx, dz) {
  return { x: x0 + dx, z: z0 + dz, blocked: false };
}

/** Direction from the walker to the pale moon in the sky (unit): 26° up ahead on arrival, like the Moon over Earth-walk. */
export const LOTD_MOON_DIR = { x: 0, y: 0.5, z: -Math.sqrt(3) / 2 };
/** The pale moon hangs at the hub's own scene scale: the orbit radius away. */
export const LOTD_MOON_DISTANCE = 180;
/** The pale moon's radius in the sky. */
export const LOTD_MOON_RADIUS = 9;

/** The Pale Gate stands on the far side of the home region: the direction the dead walk toward. */
export const PALE_GATE_POS = { x: 0, z: -230 };

/** The floor-drop return portal: 10 m north of spawn, ahead on arrival, toward the moon. */
export const RETURN_PORTAL_POS = { x: 0, z: -10 };

/** Seeded RNG (mulberry32) — the same generator the rest of the repo inlines. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- regions ---------------------------------------------------------------
// A region is a flat disc: a centre (x, z) + a radius. The walker is
// "in" a region when they stand inside its disc. The three outer
// discs are the life-line's drift areas (LOTD_SHADE_AREAS below),
// so the region names and the shade cells always agree.

/** The four named places of the Land of the Dead. */
export const REGIONS = [
  { key: 'arrival-field', name: 'The Arrival Field', x: 0, z: 0, r: 40, line: 'The floor drop sets you down here. The dead arrive the same way — and keep walking.' },
  { key: 'bone-orchard', name: 'The Bone Orchard', x: -160, z: -70, r: 70, line: 'Dead trees in rows, like an orchard that never bore fruit.' },
  { key: 'grey-mere', name: 'The Grey Mere', x: 160, z: -70, r: 70, line: 'Still water, grey as slate. Nothing drinks from it.' },
  { key: 'pale-gate', name: 'The Pale Gate', x: 0, z: -230, r: 80, line: 'Two pale pillars on the far side. The dead pass through — and do not come back.' },
];

/** Plain-English name of the place at (x, z). */
export function regionAt(x, z) {
  for (const region of REGIONS) {
    if (Math.hypot(x - region.x, z - region.z) < region.r) return region.name;
  }
  return 'The Land of the Dead';
}

// --- set dressing ----------------------------------------------------------

/** Ground scatter counts — seeded, the same every load. */
export const LOTD_TREE_COUNT = 36;
export const LOTD_STONE_COUNT = 48;
export const LOTD_WISP_COUNT = 24;
/** Nothing scatters this close to the spawn (m) — the arrival field stays clear. */
export const SPAWN_CLEAR_M = 12;
/** Scatter reaches this far from the spawn (m) — inside the home region. */
export const SCATTER_RADIUS_M = 370;

/** Wisp hues: cold pale green for the field wisps, cold blue for the mere's. */
export const WISP_COLORS = {
  pale: { light: '#bfe8d8', core: '#e8fff4' },
  blue: { light: '#9fc8ff', core: '#dceeff' },
};

// --- drift shades (the life-line system's cells) ---------------------------
// The 18 drifting shades (purposes doc: 12 + 6, spread 8 + 6 + 4
// across the three discs). These are FLAT (x, z) cells in the shared
// skeleton's discs — the coordinates lib/afterlife/operators.js
// SPECIES + lib/afterlife/humanoid-operators.js FIGURE_MATERIALS
// reason about (areaAt, garmentFor, humanoidLifeFor). The renderer
// plants one ShadeFigure per cell at the matching flat spot.
/** The three drift areas, flat discs in the shared skeleton's layout. */
export const LOTD_SHADE_AREAS = [
  { key: 'bone-orchard', name: 'The Bone Orchard', x: -160, z: -70, r: 70 },
  { key: 'grey-mere', name: 'The Grey Mere', x: 160, z: -70, r: 70 },
  { key: 'pale-gate', name: 'The Pale Gate', x: 0, z: -230, r: 80 },
];
/** Shade counts per area, in areas order: 8 + 6 + 4 = 18. */
export const LOTD_SHADE_COUNTS = [8, 6, 4];
/** Id prefixes per area, in areas order (the duat a/t/n convention). */
const LOTD_SHADE_PREFIXES = ['o', 'm', 'g'];

/**
 * Deterministic set dressing for the home region.
 *   deadTrees: { x, z, size, h, lean, rot } — bare trunks, sunk slightly so they read as rooted.
 *   gravestones: { x, z, size, h, tilt, rot } — tilted, half-sunk stones.
 *   wisps: { x, z, size, hue, phase, lift } — cold lights drifting just above the ground.
 *   shades: { x, z, id, area } — the 18 drift-shade cells (flat, unchanged).
 * Everything stands on the flat ground (y = 0); the scene sinks
 * trunks 0.3 m and stones 0.12 m so they read as rooted, never floating.
 */
export function makeWorld(seed = 20261116) {
  const rand = mulberry32(seed);
  // Flat disc scatter: uniform over the home disc, clear of the spawn.
  const scatterDisc = (count, minR = SPAWN_CLEAR_M, maxR = SCATTER_RADIUS_M) => {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const r = minR + Math.sqrt(rand()) * (maxR - minR);
      out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r });
    }
    return out;
  };
  const trees = scatterDisc(LOTD_TREE_COUNT).map((p, i) => ({
    x: p.x, z: p.z, size: 0.5 + rand() * 0.9, rot: rand() * Math.PI * 2, id: i,
    h: 3.2 + rand() * 3.4, lean: (rand() - 0.5) * 0.24,
    branches: 2 + Math.floor(rand() * 3),
  }));
  const stones = scatterDisc(LOTD_STONE_COUNT).map((p, i) => ({
    x: p.x, z: p.z, size: 0.4 + rand() * 0.6, rot: rand() * Math.PI * 2, id: i,
    h: 0.7 + rand() * 0.7, tilt: (rand() - 0.5) * 0.5,
  }));
  const wisps = scatterDisc(LOTD_WISP_COUNT).map((p, i) => ({
    x: p.x, z: p.z, size: 0.2 + rand() * 0.3, id: i,
    // Wisps ride 0.6–1.6 m above the ground (the scene lifts them off the surface).
    lift: 0.6 + rand() * 1.0,
    hue: i % 4 === 3 ? 'blue' : 'pale',
    phase: rand() * Math.PI * 2,
  }));
  // The 18 drift shades: flat cells inside the three discs (r − 8,
  // the duat inDisc rule, so areaAt never calls one 'wilds').
  const inDisc = (cx, cz, r, count) => {
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (r - 8);
      out.push({ x: cx + Math.cos(a) * rr, z: cz + Math.sin(a) * rr });
    }
    return out;
  };
  const shades = LOTD_SHADE_AREAS.flatMap((area, ai) =>
    inDisc(area.x, area.z, area.r, LOTD_SHADE_COUNTS[ai]).map((p, i) => ({
      ...p, id: `${LOTD_SHADE_PREFIXES[ai]}${i}`, area: area.key,
    }))
  );
  return { deadTrees: trees, gravestones: stones, wisps, shades };
}

// --- soul placement (flat) -------------------------------------------------
// Where a ledger / seed soul stands in the 3D world: a deterministic
// flat spot from the soul's id, so the same soul stands in the same
// place on every device and every visit. The scene drifts each figure
// around its anchor; the anchor itself never moves.

function hashString(value) {
  let h = 0;
  const s = String(value);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

/** Where a soul stands in the world (flat x/z + drift). */
export function soulPlacementFor(soul, index = 0) {
  const h = hashString(soul && soul.id ? soul.id : `soul-${index}`);
  const angle = ((h % 360) / 360) * Math.PI * 2;
  const radius = 12 + ((h >>> 8) % 328); // 12..340 m — inside the home region
  return {
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius,
    scale: 0.7 + ((h >>> 16) % 60) / 100, // 0.7..1.3
    driftSeconds: 7 + ((h >>> 20) % 7), // 7..13 s bob
    driftDelaySeconds: -((h >>> 24) % 7), // 0..-6 s stagger
    wanderM: 1 + ((h >>> 28) % 15) / 10, // 1..2.5 m drift around the anchor
  };
}
