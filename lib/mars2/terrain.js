// lib/mars2/terrain.js
// MARS 2 terrain height with FLAT MINING ZONES (Merlin, Nov 25, 2026).
//
// The raw seeded dunes (lib/mars/engine.js) slope across a mining
// area, so a flat zone ring floated over dips and sank into rises,
// and buildings sat tilted on the slope. Mining zones are flat by
// default now: inside each zone disc the ground is levelled to the
// area's own height, with a smooth blend at the rim so there is no
// cliff at the boundary and the walker and the rover never trip.
//
// BUILT MINES (Merlin, Dec 3, 2026 — "flatten when they build
// their mine"): the new outer mine plots sit past the zone's 8 m
// flat radius, in the blend band, so without this they would sit
// tilted. Every built mine carries a level disc in this module:
// the ground under it is level to the plot height out to 6 m
// (covers the 8×8 plot square, half-diagonal 5.66 m), blending
// back over 6–8 m. The page syncs the discs from build state;
// chunkHeightField reads them through this module, so rebuilt
// chunks flatten with no streaming.js change.
//
// This is the ONE height function the whole Mars 2 path reads — the
// streaming chunks (lib/mars2/streaming.js), the walker/rover/ship
// ground (Mars2Scene's groundHeight), the build plots and the zone
// visuals. Mars 1 never sees it: getTerrainHeight itself is
// untouched, so the shared engine's terrain is byte-identical
// everywhere else.
//
// Pure, node-safe: no DOM, no React, no THREE.

import { getTerrainHeight } from '../mars/engine.js';
import { miningAreasFor } from './build-mode.js';

/** A mining zone disc is this far across (build-mode.js). */
export const MINING_ZONE_RADIUS_M = 12;
/** The ground is dead level out to this radius from the area centre. */
export const MINING_ZONE_FLAT_RADIUS_M = 8;
/** ...then blends back to the raw dunes over this band to the rim. */
export const MINING_ZONE_BLEND_M = MINING_ZONE_RADIUS_M - MINING_ZONE_FLAT_RADIUS_M;
/** A built mine levels the ground out to this radius from its plot centre. */
export const MINE_LEVEL_FLAT_RADIUS_M = 6;
/** ...then blends back to the underlying height over this band. */
export const MINE_LEVEL_BLEND_M = 2;

// Areas are deterministic per profile (miningAreasFor), so one
// lookup per profile object is enough — the streaming chunks ask
// for the height thousands of times a build.
const areasCache = new WeakMap();

/** The four mining areas for a profile, memoised per profile object. */
export function areasForProfile(profile) {
  if (!profile) return [];
  let areas = areasCache.get(profile);
  if (!areas) {
    areas = miningAreasFor(profile);
    areasCache.set(profile, areas);
  }
  return areas;
}

/** The level height of a mining area: its centre height. */
export function zoneLevelHeight(area) {
  return area ? area.y : 0;
}

// Built-mine level discs, set by the page from build state
// (mineLevelDiscs). Module-level so chunkHeightField — which
// takes no discs — flattens rebuilt chunks too. Empty until the
// page syncs, so existing callers see no change when no mines
// are built.
let builtMineDiscs = [];

/** Replace the built-mine level discs (the page calls this on buildState change). */
export function setBuiltMineDiscs(discs) {
  builtMineDiscs = Array.isArray(discs)
    ? discs.map((d) => ({ x: d.x, z: d.z, y: d.y }))
    : [];
}

/** The current built-mine level discs. */
export function getBuiltMineDiscs() {
  return builtMineDiscs;
}

/** A stable string for the current discs — the scene invalidates cached chunks when it changes. */
export function discsSignature(discs) {
  return (discs || [])
    .map((d) => `${Number(d.x).toFixed(2)},${Number(d.z).toFixed(2)},${Number(d.y).toFixed(2)}`)
    .join('|');
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

/**
 * The Mars 2 ground height at (x, z): the raw seeded height,
 * except inside a mining zone disc, where the ground is levelled
 * to the area's height out to MINING_ZONE_FLAT_RADIUS_M and blends
 * back to the raw dunes over the rim band — and except under a
 * built mine, where a level disc holds the plot height out to
 * MINE_LEVEL_FLAT_RADIUS_M and blends back over the next 2 m.
 * `areas` may be omitted — it is resolved (and memoised) from the
 * profile when needed. `discs`, when passed, overrides the
 * module-level discs for this call.
 */
export function mars2TerrainHeight(x, z, profile, areas, discs) {
  const raw = getTerrainHeight(x, z, profile);
  const list = areas || areasForProfile(profile);
  let h = raw;
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const dx = x - a.x;
    const dz = z - a.z;
    const d = Math.hypot(dx, dz);
    if (d >= MINING_ZONE_RADIUS_M) continue;
    if (d <= MINING_ZONE_FLAT_RADIUS_M) {
      h = a.y;
    } else {
      const t = (d - MINING_ZONE_FLAT_RADIUS_M) / MINING_ZONE_BLEND_M;
      h = a.y + (raw - a.y) * smoothstep(t);
    }
    break;
  }
  const levelDiscs = discs || builtMineDiscs;
  for (let i = 0; i < levelDiscs.length; i++) {
    const disc = levelDiscs[i];
    const d = Math.hypot(x - disc.x, z - disc.z);
    if (d >= MINE_LEVEL_FLAT_RADIUS_M + MINE_LEVEL_BLEND_M) continue;
    if (d <= MINE_LEVEL_FLAT_RADIUS_M) {
      h = disc.y;
    } else {
      const t = (d - MINE_LEVEL_FLAT_RADIUS_M) / MINE_LEVEL_BLEND_M;
      h = disc.y + (h - disc.y) * smoothstep(t);
    }
  }
  return h;
}
