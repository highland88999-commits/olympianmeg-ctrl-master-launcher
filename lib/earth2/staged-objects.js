// lib/earth2/staged-objects.js
// EARTH 2 — STAGED OBJECT PLACEMENT (Merlin, 2026-11-03):
// "On free parcels, throughout earth 2, sized proportionally to the realm."
//
// The 1,884 objects staged off Earth 1 (2026-10-26, inventory in
// ~/workspace/earth1-staged-objects/inventory.json) are placed here
// on Earth 2's FREE COMMONS parcels only — never on ownable parcels.
// Sizes are capped proportionally to the realm (28 m parcels, 1,400 m
// world): vegetation/buildings/props keep their metre scales (they
// fit), landmarks cap at castle scale (40 m), terrain features cap
// at 50 m — a 3,776 m mountain range cannot exist on a 1,400 m world.
//
// Deterministic: seeded RNG per object key, so every visitor sees
// the same world. Pure — no imports from the scene.

import { STAGED_OBJECTS } from './staged-objects-data.js';
import { isOwnableIndex } from './parcels.js';
import { parcelWorldRect, WORLD_CELL_M, heightAt } from './world.js';

// ── Realm-proportional scale caps (metres) ──────────────────────
// Earth 2: 1,400 m world, 28 m parcels. Objects keep their real-metre
// scaleM where it fits; oversized categories are capped so they sit
// proportionally in the realm instead of breaking it.
export const STAGED_SCALE_CAPS = {
  vegetation: 25, // trees/bushes fit inside a parcel
  building: 25, // buildings fit inside a parcel
  prop: 20, // props stay small
  landmark: 40, // castle-scale max (Castle Transylvania is 40 m)
  terrain: 50, // rock formations/outcrops, scaled to the realm
  aether: 5, // collectible shards stay small
};

/** Default scale when the inventory has none (aether shards). */
export const STAGED_DEFAULT_SCALE_M = 3;

// ── Staged source overrides (Earth 2 only) ──────────────────────
// WHITE SPRUCE (compass + companion round, Dec 2, 2026): the staged
// white spruce's Tripo texture came out vivid ROYAL BLUE, so every
// white spruce on Earth 2 reads as a blue spiky tree (the one at
// the right edge of Merlin's Dec 2 video). The shared Supabase file
// is Earth 1's too, so Earth 2 alone swaps in a corrected copy —
// same geometry, texture hue-shifted blue→green — shipped in the
// repo. The path lives HERE, in lib, because the isolation law bans
// '/models/earth2' literals outside lib/earth2
// (tests/earth2-isolation.test.mjs). Earth 1 keeps the blue spruce
// until Merlin says otherwise. Data file
// lib/earth2/staged-objects-data.js is untouched ("Do not edit by
// hand").
export const STAGED_SOURCE_OVERRIDES = Object.freeze({
  'e010-white-spruce': '/models/earth2/white-spruce-fixed.glb',
});

// ── In-between scale overrides (Earth 2 in-between round, Dec 5, 2026) ──
// Merlin: coral reefs IN THE WATER and MUCH SMALLER (sea-life scale
// vs the water itself); white windmills MUCH SMALLER, base flush;
// oil rigs the same treatment as windmills. These are per-asset
// CAPS, not sets — a farm windmill already at 3 m stays 3 m.
export const STAGED_SCALE_OVERRIDES = Object.freeze({
  'e034-coral-reef-cluster': 1.5, // reef ~1.0 m tall in 1.8–2.7 m water — fully submerged
  'e068-wind-turbine': 6, // was 20 m
  'e024-farm-windmill': 4, // was 10 m (the 3 m one stays 3 m)
  'e069-oil-pumpjack': 3, // was 7 m
});

// ── Staged trees, a bit smaller (Dec 5, 2026 — "Yes please") ─────
// Merlin: keep the model trees, make them a bit smaller, instance
// them per area. 15% smaller — a bit, not a new scale. The shrink
// applies to the 16 staged tree assets only: shrubs, grass tufts
// and ground cover are already small and stay as they are. The
// dressing's native trees take the same factor at their mount
// (components/earth2/Earth2World.jsx — placePlantSpecies).
export const STAGED_TREE_SHRINK = 0.85;
export const STAGED_TREES = Object.freeze(new Set([
  'e009-lodgepole-pine', 'e010-white-spruce', 'e011-trembling-aspen',
  'e012-paper-birch', 'e013-douglas-fir', 'e015-date-palm',
  'e016-baobab', 'e017-eucalyptus', 'e018-cherry-blossom-tree',
  'e019-winter-snag', 'e026-bamboo-grove', 'e027-olive-tree',
  'e028-joshua-tree', 'e029-coast-redwood', 'e030-sugar-maple-autumn',
  'e031-bald-cypress',
]));

// ── White-rock burial (Dec 5, 2026) ─────────────────────────────
// Merlin: the white rocks' base goes UNDERGROUND (solid + walkable
// already shipped Dec 4). A quarter of the rendered height sinks
// below the terrain: the iceberg's visible top drops from 26.4 m
// to 19.8 m, the ridge rock's from 8.0 m to 6.0 m — the base edge
// is buried across the whole footprint, never floating.
export const STAGED_WHITE_ROCK_SINK = 0.25;

// ── Measured footprint ratios (Earth 2 grounding round, Dec 4, 2026) ──
// The scene now normalizes each staged GLB by its LARGEST dimension
// (components/earth2/Earth2World.jsx — ensureStagedBase), so scaleM is
// the object's largest dimension in metres. A tall thin object is
// much NARROWER than scaleM — Big Ben is 8.8 m wide, not 40 m — so a
// collider of scaleM/2 would build a 20 m-radius invisible wall
// around an 8.8 m tower. This table is the measured horizontal extent
// divided by the largest dimension, per asset, from the 70 staged
// GLBs (~/workspace/earth2-grounding/glb-measure/all-measured.json —
// bounding boxes from the GLB JSON + node transforms). Collider
// radius = max(0.5, scaleM x ratio / 2). Ratio 1.000 means the object
// is widest horizontally (wide/flat things are unchanged by the fix).
// Regenerate from all-measured.json if a GLB is re-shipped.
// Heights/widths below are the RENDERED sizes after the in-between
// round (tree shrink 0.85x, reef/windmill/oil-rig caps).
export const STAGED_FOOTPRINT = Object.freeze({
  'e001-rocky-outcrop': 1.000, // Rocky outcrop cluster — after fix H 4.6 m, W 6.0 m at cap 6 m
  'e002-prairie-grass-tufts': 1.000, // Prairie grassland tuft cluster — after fix H 0.9 m, W 2.0 m at cap 2 m
  'e003-rolling-grass-mound': 1.000, // Rolling grass hill mound — after fix H 5.9 m, W 18.0 m at cap 18 m
  'e004-riverbank-reeds': 1.000, // Riverbank segment with reeds — after fix H 10.5 m, W 12.0 m at cap 12 m
  'e005-snow-dusted-ridge-rock': 1.000, // Snow-dusted ridge rock — after fix H 8.0 m, W 12.0 m at cap 12 m
  'e006-beach-dune-segment': 1.000, // Sandy beach dune segment — after fix H 4.1 m, W 15.0 m at cap 15 m
  'e007-badlands-hoodoos': 1.000, // Badlands hoodoo cluster — after fix H 11.0 m, W 12.0 m at cap 12 m
  'e008-glacial-erratic': 1.000, // Glacial erratic boulder — after fix H 7.4 m, W 9.0 m at cap 9 m
  'e009-lodgepole-pine': 0.399, // Lodgepole pine (single) — after fix H 18.7 m, W 7.5 m at cap 22 m
  'e010-white-spruce': 0.670, // White spruce (single) — after fix H 21.3 m, W 14.3 m at cap 25 m
  'e011-trembling-aspen': 0.713, // Trembling aspen (single) — after fix H 15.3 m, W 10.9 m at cap 18 m
  'e012-paper-birch': 0.701, // Paper birch (single) — after fix H 13.6 m, W 9.5 m at cap 16 m
  'e013-douglas-fir': 0.801, // Douglas fir (single) — after fix H 21.3 m, W 17.0 m at cap 25 m
  'e014-saguaro-single': 0.681, // Saguaro cactus (single) — after fix H 12.0 m, W 8.2 m at cap 12 m
  'e015-date-palm': 0.978, // Date palm (single) — after fix H 11.9 m, W 11.6 m at cap 14 m
  'e016-baobab': 0.753, // Baobab (single) — after fix H 17.0 m, W 12.8 m at cap 20 m
  'e017-eucalyptus': 0.726, // Eucalyptus (single) — after fix H 20.4 m, W 14.8 m at cap 24 m
  'e018-cherry-blossom-tree': 1.000, // Cherry blossom tree (single) — after fix H 6.8 m, W 7.7 m at cap 9 m
  'e019-winter-snag': 0.951, // Bare winter tree / dead snag (single) — after fix H 11.9 m, W 11.3 m at cap 14 m
  'e020-shrub-cluster': 1.000, // Shrub cluster (single) — after fix H 1.5 m, W 2.0 m at cap 2 m
  'e021-red-gambrel-barn': 1.000, // Red gambrel barn — after fix H 9.0 m, W 12.0 m at cap 12 m
  'e022-grain-silo': 0.568, // Corrugated grain silo — after fix H 11.0 m, W 6.2 m at cap 11 m
  'e023-prairie-farmhouse': 1.000, // Prairie farmhouse — after fix H 6.4 m, W 9.0 m at cap 9 m
  'e024-farm-windmill': 0.505, // Farm windmill (water pump tower) — after fix H 4.0 m, W 2.0 m at cap 4 m
  'e025-mangrove-cluster': 1.000, // Mangrove cluster — after fix H 6.9 m, W 8.0 m at cap 8 m
  'e026-bamboo-grove': 0.911, // Bamboo grove piece — after fix H 10.2 m, W 9.3 m at cap 12 m
  'e027-olive-tree': 1.000, // Olive tree (single) — after fix H 5.4 m, W 6.0 m at cap 7 m
  'e028-joshua-tree': 0.789, // Joshua tree (single) — after fix H 6.8 m, W 5.4 m at cap 8 m
  'e029-coast-redwood': 0.524, // Coast redwood (single) — after fix H 21.3 m, W 11.1 m at cap 25 m
  'e030-sugar-maple-autumn': 0.945, // Sugar maple, autumn (single) — after fix H 17.0 m, W 16.1 m at cap 20 m
  'e031-bald-cypress': 0.638, // Bald cypress with Spanish moss (single) — after fix H 21.3 m, W 13.5 m at cap 25 m
  'e032-iceberg': 1.000, // Iceberg — after fix H 26.4 m, W 50.0 m at cap 50 m
  'e033-sand-dune-ridge': 1.000, // Sand dune ridge — after fix H 6.8 m, W 30.0 m at cap 30 m
  'e034-coral-reef-cluster': 1.000, // Coral reef cluster — after fix H 1.0 m, W 1.5 m at cap 1.5 m
  'e035-waterfall-cliff': 1.000, // Waterfall cliff segment — after fix H 23.4 m, W 25.0 m at cap 25 m
  'e036-dormant-volcano-cone': 1.000, // Dormant volcano cone (vegetated) — after fix H 20.2 m, W 50.0 m at cap 50 m
  'e038-fjord-cliff-wall': 1.000, // Fjord cliff wall segment — after fix H 40.8 m, W 50.0 m at cap 50 m
  'e039-niagara-escarpment-falls': 1.000, // Niagara Horseshoe Falls piece — after fix H 32.9 m, W 50.0 m at cap 50 m
  'e040-uluru-monolith': 0.632, // Uluru-style sandstone monolith — after fix H 50.0 m, W 31.6 m at cap 50 m
  'e041-grand-canyon-butte': 1.000, // Grand Canyon strata butte — after fix H 31.7 m, W 50.0 m at cap 50 m
  'e042-fuji-stratovolcano': 1.000, // Mount Fuji-style stratovolcano — after fix H 23.8 m, W 50.0 m at cap 50 m
  'e043-table-mountain': 1.000, // Table Mountain-style flat-top — after fix H 12.4 m, W 50.0 m at cap 50 m
  'e044-basalt-column-cluster': 1.000, // Basalt column cluster (Giant's Causeway form) — after fix H 9.8 m, W 12.0 m at cap 12 m
  'e045-moraine-lake-peaks': 1.000, // Moraine Lake peaks backdrop piece — after fix H 49.1 m, W 50.0 m at cap 50 m
  'e046-salt-flat-pan': 1.000, // Salt flat pan segment — after fix H 1.8 m, W 20.0 m at cap 20 m
  'e047-sea-cliff-segment': 1.000, // Sea cliff segment (Cliffs of Moher form) — after fix H 36.8 m, W 50.0 m at cap 50 m
  'e049-eiffel-tower': 0.472, // Eiffel Tower — after fix H 40.0 m, W 18.9 m at cap 40 m
  'e050-statue-of-liberty': 0.777, // Statue of Liberty — after fix H 40.0 m, W 31.1 m at cap 40 m
  'e051-big-ben': 0.220, // Big Ben (Elizabeth Tower) — after fix H 40.0 m, W 8.8 m at cap 40 m
  'e052-sydney-opera-house': 1.000, // Sydney Opera House — after fix H 18.5 m, W 40.0 m at cap 40 m
  'e053-cn-tower': 0.185, // CN Tower — after fix H 40.0 m, W 7.4 m at cap 40 m
  'e054-great-pyramid': 1.000, // Great Pyramid of Giza — after fix H 28.8 m, W 40.0 m at cap 40 m
  'e055-colosseum': 1.000, // Colosseum — after fix H 22.6 m, W 40.0 m at cap 40 m
  'e056-great-wall-segment': 1.000, // Great Wall segment — after fix H 7.8 m, W 30.0 m at cap 30 m
  'e057-taj-mahal': 1.000, // Taj Mahal — after fix H 30.0 m, W 40.0 m at cap 40 m
  'e058-christ-the-redeemer': 0.783, // Christ the Redeemer — after fix H 38.0 m, W 29.8 m at cap 38 m
  'e059-golden-gate-segment': 1.000, // Golden Gate Bridge segment — after fix H 18.8 m, W 40.0 m at cap 40 m
  'e060-burj-khalifa': 0.726, // Burj Khalifa — after fix H 40.0 m, W 29.1 m at cap 40 m
  'e061-space-needle': 0.290, // Space Needle — after fix H 40.0 m, W 11.6 m at cap 40 m
  'e062-st-basils': 0.846, // St. Basil's Cathedral — after fix H 40.0 m, W 33.9 m at cap 40 m
  'e063-sagrada-familia': 0.872, // Sagrada Família — after fix H 40.0 m, W 34.9 m at cap 40 m
  'e064-prairie-grain-elevator': 0.868, // Prairie grain elevator — after fix H 25.0 m, W 21.7 m at cap 25 m
  'e065-lighthouse': 1.000, // Lighthouse — after fix H 12.9 m, W 15.0 m at cap 15 m
  'e066-small-town-water-tower': 0.433, // Small-town water tower — after fix H 25.0 m, W 10.8 m at cap 25 m
  'e067-airport-control-tower': 0.646, // Airport control tower — after fix H 25.0 m, W 16.2 m at cap 25 m
  'e068-wind-turbine': 0.567, // Wind turbine — after fix H 6.0 m, W 3.4 m at cap 6 m
  'e069-oil-pumpjack': 1.000, // Oil pumpjack — after fix H 1.9 m, W 3.0 m at cap 3 m
  'e070-totem-pole': 0.199, // Totem pole — after fix H 12.0 m, W 2.4 m at cap 12 m
  'e071-inukshuk': 0.822, // Inukshuk — after fix H 4.0 m, W 3.3 m at cap 4 m
  'e072-santorini-dome-church': 0.933, // Santorini dome church — after fix H 12.0 m, W 11.2 m at cap 12 m
});

// ── White rocks (Earth 2 grounding round, Dec 4, 2026) ─────────────
// Merlin: "The white rocks should be walkable on — solid rock." The
// white-rock assets are terrain category, which the SOLID LAW walks
// through — these three are the exception: they get solid colliders
// (see stagedCollidersWithDoors in lib/earth2/fittings.js) and a
// stand-on-top ground height (see rockTopAt in lib/earth2/world.js).
// e032 iceberg is the big smooth pale rock in Merlin's videos (50 m
// wide, 26.4 m tall); e005 ridge rock + e008 glacial erratic are the
// pale faceted boulders. The way up is the grapple (pull + standY
// perch), as for rooftops and dino backs.
export const STAGED_WHITE_ROCKS = Object.freeze(new Set([
  'e005-snow-dusted-ridge-rock',
  'e008-glacial-erratic',
  'e032-iceberg',
]));

// Rendered-height ratio (sizeY / largest dimension) for the white
// rocks only — measured from the GLBs, same source as
// STAGED_FOOTPRINT. The rock's rendered height is scaleM x ratio;
// its top is that high above the terrain at its centre.
const STAGED_WHITE_ROCK_HEIGHT = Object.freeze({
  'e005-snow-dusted-ridge-rock': 0.671,
  'e008-glacial-erratic': 0.823,
  'e032-iceberg': 0.528,
});
/**
 * Realm-proportional scale for a staged object: its inventory scaleM
 * in real metres, capped by category so it fits Earth 2's 28 m
 * parcels and 1,400 m world.
 */
export function scaleForRealm(scaleM, category) {
  const s = Number(scaleM) > 0 ? Number(scaleM) : STAGED_DEFAULT_SCALE_M;
  const cap = STAGED_SCALE_CAPS[category] || 25;
  return Math.min(s, cap);
}

/**
 * The scale a staged asset actually renders at: its inventory
 * scaleM, capped by category, then the in-between per-asset caps
 * (reefs, windmills, oil rigs), then the tree shrink for the 16
 * staged tree assets.
 */
export function scaleForAsset(assetId, scaleM, category) {
  let s = scaleForRealm(scaleM, category);
  const override = STAGED_SCALE_OVERRIDES[assetId];
  if (override != null) s = Math.min(s, override);
  if (STAGED_TREES.has(assetId)) s *= STAGED_TREE_SHRINK;
  return s;
}

// ── Placement world position ────────────────────────────────────
// Most placements resolve x/z from their parcel + jitter; coral
// reefs carry an explicit water spot (see stagedPlacements). Every
// reader — the scene, the colliders, the white-rock math — goes
// through this one helper, so a placement's spot is never computed
// two different ways.
export function placementXZ(p) {
  if (Number.isFinite(p.x) && Number.isFinite(p.z)) return { x: p.x, z: p.z };
  const parcel = { col: p.parcelIndex % 50, row: Math.floor(p.parcelIndex / 50) };
  const rect = parcelWorldRect(parcel);
  return { x: rect.minX + p.jx * WORLD_CELL_M, z: rect.minZ + p.jz * WORLD_CELL_M };
}

/**
 * The ground a staged object seats on: the LOWEST terrain under
 * its footprint (centre + 8 ring samples at the footprint edge).
 * Seating on the lowest point means the base beds in and never
 * floats on a slope — the thorough version of "flush" (Dec 5,
 * 2026 grounding sweep). The scene seats clones here, minus the
 * white-rock sink, minus 1 mm.
 */
export function stagedBaseY(p) {
  const { x, z } = placementXZ(p);
  const ratio = STAGED_FOOTPRINT[p.assetId] ?? 1;
  const r = Math.max(0.5, (p.scaleM * ratio) / 2);
  let y = heightAt(x, z);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const gy = heightAt(x + Math.cos(a) * r, z + Math.sin(a) * r);
    if (gy < y) y = gy;
  }
  return y;
}

/** How far a white rock's base sinks below the terrain (metres). */
export function whiteRockSinkM(assetId, scaleM) {
  if (!STAGED_WHITE_ROCKS.has(assetId)) return 0;
  return STAGED_WHITE_ROCK_SINK * scaleM * (STAGED_WHITE_ROCK_HEIGHT[assetId] ?? 0.5);
}

/** The burial for a placement record (0 for everything but white rocks). */
export function stagedSinkM(p) {
  return whiteRockSinkM(p.assetId, p.scaleM);
}

// ── Deterministic RNG (mulberry32, same family as world.js) ─────
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Free-parcel pool ────────────────────────────────────────────
// PARCELS lives in parcels.js as a 2,500-entry array in row-major
// order; index i is ownable iff isOwnableIndex(i). We take only the
// Free Commons — Merlin's rule: staged objects never touch ownable land.
function freeParcelIndices() {
  const out = [];
  for (let i = 0; i < 2500; i++) {
    if (!isOwnableIndex(i)) out.push(i);
  }
  return out;
}

// ── Coral-reef water spots (Dec 5, 2026) ────────────────────────
// Depth band for a reef: 1.8–2.7 m. The reef renders ~1.0 m tall
// (1.5 m scale x 0.67 height ratio), so its top stays 0.8–1.7 m
// under the surface. Deeper water sits on ownable parcels (the
// 3 m+ band is all ownable), so the band tops out at 2.7 m — the
// deepest free-parcel water. ~7,800 such spots exist, so 130 reefs
// sample freely. Returns null when no band spot turns up (the
// caller falls back to the parcel draw — a reef on land is better
// than no reef at all, and cannot happen in practice).
const REEF_MIN_DEPTH_M = 1.8;
const REEF_MAX_DEPTH_M = 2.7;
function pickReefWaterSpot(rng) {
  for (let i = 0; i < 4000; i++) {
    const x = -700 + rng() * 1400;
    const z = -700 + rng() * 1400;
    const depth = -heightAt(x, z);
    if (!(depth >= REEF_MIN_DEPTH_M && depth <= REEF_MAX_DEPTH_M)) continue;
    const col = Math.floor((x + 700) / WORLD_CELL_M);
    const row = Math.floor((z + 700) / WORLD_CELL_M);
    if (col < 0 || col > 49 || row < 0 || row > 49) continue;
    const parcelIndex = row * 50 + col;
    if (isOwnableIndex(parcelIndex)) continue;
    return { x, z, parcelIndex, depth };
  }
  return null;
}

// ── Placement ───────────────────────────────────────────────────
// Each staged object gets a deterministic free parcel (round-robin
// over a shuffled free-parcel pool, seeded by the object's key) and
// a jittered position inside it. Returns placement records:
// { key, assetId, name, category, sourceFile, parcelIndex, parcelId,
//   scaleM, headingDeg, jx, jz } — the scene resolves x/z through
// placementXZ (coral reefs carry explicit x/z water spots).

let _placements = null;

export function stagedPlacements() {
  if (_placements) return _placements;
  const free = freeParcelIndices();
  const out = [];
  for (const obj of STAGED_OBJECTS) {
    const rng = mulberry32(hashStr(obj.key));
    // Deterministic free parcel: shuffle-pick by key seed.
    let parcelIndex = free[Math.floor(rng() * free.length)];
    let jx = rng();
    let jz = rng();
    let reefXZ = null;
    // CORAL REEFS (Dec 5, 2026): IN THE WATER — a reef's spot is
    // sampled from the water itself, not drawn from the parcel
    // pool. The parcel is the one the spot lands on, so the
    // free-parcel law still holds; x/z are explicit, so the
    // scene, the colliders and the rock math all read the same
    // spot through placementXZ. Deterministic: the same
    // key-seeded RNG.
    if (obj.assetId === 'e034-coral-reef-cluster') {
      const spot = pickReefWaterSpot(rng);
      if (spot) {
        parcelIndex = spot.parcelIndex;
        reefXZ = { x: spot.x, z: spot.z };
        const parcel = { col: parcelIndex % 50, row: Math.floor(parcelIndex / 50) };
        const rect = parcelWorldRect(parcel);
        jx = (spot.x - rect.minX) / WORLD_CELL_M;
        jz = (spot.z - rect.minZ) / WORLD_CELL_M;
      }
    }
    const parcelId = 'E2-' + String(parcelIndex + 1).padStart(4, '0');
    const rec = {
      key: obj.key,
      assetId: obj.assetId,
      name: obj.name,
      category: obj.category,
      sourceFile: obj.sourceFile,
      parcelIndex,
      parcelId,
      scaleM: scaleForAsset(obj.assetId, obj.scaleM, obj.category),
      // The building's DESIGNED size, before the Earth 2 render
      // caps (reefs/windmills/oil rigs smaller, trees 0.85x).
      // The scene, the colliders and the ground-span seat all read
      // scaleM (the size as rendered); the Sun Base interior reads
      // baseScaleM — its room keeps the building's designed size
      // (the windmill room stays 10 m even though the Earth 2
      // windmill renders at 4 m). Never the other way round.
      baseScaleM: obj.scaleM,
      // LOGICAL DEFAULT ORIENTATION (Merlin, 2026-11-14): a
      // staged entry's own heading stands — including 0, which
      // the ladders and elevators deliberately face. The old
      // `||` randomized headingDeg 0 too (0 is falsy), so
      // entries placed to face a direction spun at random.
      // Randomize ONLY when the entry carries no heading at all.
      headingDeg: Number.isFinite(Number(obj.headingDeg))
        ? Number(obj.headingDeg)
        : Math.floor(rng() * 360),
      // Jitter within the parcel (0..1 fractions, scene multiplies by cell).
      jx,
      jz,
    };
    if (reefXZ) { rec.x = reefXZ.x; rec.z = reefXZ.z; }
    out.push(rec);
  }
  _placements = out;
  return out;
}

/** Count of staged objects placed (should be 1,884). */
export function stagedPlacementCount() {
  return stagedPlacements().length;
}

/** True when every placement sits on a Free Commons parcel. */
export function allOnFreeParcels() {
  return stagedPlacements().every((p) => !isOwnableIndex(p.parcelIndex));
}

// ── Colliders ───────────────────────────────────────────────────
// SOLID LAW (Merlin, 2026-11-03), as amended 2026-11-13: staged
// objects are solid — no pass-through — EXCEPT vegetation (trees/
// shrubs) and terrain (rock formations), which users walk through
// in Earth 2 (Merlin, 2026-11-13). Circle colliders ({ x, z, r })
// matching the placement law's parcel + jitter math, so the
// scene's collider resolution is identical. Radius is half the
// realm scale (the object's footprint), minimum 0.5 m.
// stagedColliders() itself stays parallel to placements (one
// circle each, aether excepted) because stagedCollidersWithDoors
// zips door data onto it by index; the vegetation/terrain
// walk-through filter lives there, after the door zip.

/** Circle colliders for all staged objects: [{ x, z, r }].
 * Radius is half the object's TRUE horizontal footprint (scaleM x
 * the measured footprint ratio / 2), minimum 0.5 m — scaleM is the
 * object's LARGEST dimension after the grounding round, so a tall
 * thin tower is much narrower than scaleM (Big Ben: 8.8 m wide, not
 * 40 m). Unknown assetIds fall back to ratio 1 (the old behaviour).
 * The vegetation/terrain walk-through filter lives in
 * stagedCollidersWithDoors (lib/earth2/fittings.js) — the white
 * rocks (STAGED_WHITE_ROCKS) are the exception there: solid. A
 * white-rock collider also carries topY (its highest VISIBLE point
 * above the terrain at its centre — the rendered height minus the
 * 25% burial) so pushOutOfCircles can let a walker who is already
 * standing on top stay there instead of shoving them off the rock
 * they climbed. */
export function stagedColliders() {
  const out = [];
  for (const p of stagedPlacements()) {
    const { x, z } = placementXZ(p);
    // Aether shards are collectible, not solid — skip them.
    if (p.category === 'aether') continue;
    const ratio = STAGED_FOOTPRINT[p.assetId] ?? 1;
    const c = { x, z, r: Math.max(0.5, (p.scaleM * ratio) / 2) };
    if (STAGED_WHITE_ROCKS.has(p.assetId)) {
      // The rock's visible top at its centre: the seated ground
      // (stagedBaseY — the lowest terrain under the footprint)
      // plus the rendered height minus the burial. topH/baseY
      // let pushOutOfCircles compute the dome top at the walker's
      // own position, so a walker standing on the rock is not
      // shoved off it while a taller adjacent rock still blocks.
      const topH = p.scaleM * (STAGED_WHITE_ROCK_HEIGHT[p.assetId] ?? 0.5) - stagedSinkM(p);
      c.baseY = stagedBaseY(p);
      c.topH = topH;
      c.topY = c.baseY + topH;
    }
    out.push(c);
  }
  return out;
}

// ── White-rock stand-on-top ────────────────────────────────────────
// The clones are lazy-loaded, so the ground function cannot read
// them — it works from the placement records (same parcel + jitter
// math as stagedColliders). The rock top is a dome: full VISIBLE
// height at the centre, falling to the terrain at the footprint
// edge, so walking off the edge is a smooth step down, not a cliff.
let _whiteRocks = null;
function whiteRockRecords() {
  if (_whiteRocks) return _whiteRocks;
  const out = [];
  for (const p of stagedPlacements()) {
    if (!STAGED_WHITE_ROCKS.has(p.assetId)) continue;
    const { x, z } = placementXZ(p);
    const ratio = STAGED_FOOTPRINT[p.assetId] ?? 1;
    const r = Math.max(0.5, (p.scaleM * ratio) / 2);
    const topH = p.scaleM * (STAGED_WHITE_ROCK_HEIGHT[p.assetId] ?? 0.5) - stagedSinkM(p);
    out.push({ x, z, r, topH, groundY: stagedBaseY(p) });
  }
  _whiteRocks = out;
  return out;
}

/**
 * The top of a white rock at (x, z), or null when no white rock
 * covers the point. The caller takes max(terrain, this) for the
 * ground height — the walker stands on the rock when they are on
 * it, and on the terrain when they are not.
 */
export function rockTopAt(x, z) {
  let best = null;
  for (const rec of whiteRockRecords()) {
    const dx = x - rec.x;
    const dz = z - rec.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= rec.r * rec.r) continue;
    const d = Math.sqrt(d2);
    const t = 1 - (d / rec.r) * (d / rec.r);
    const top = rec.groundY + rec.topH * t;
    if (best == null || top > best) best = top;
  }
  return best;
}
