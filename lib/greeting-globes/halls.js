// lib/greeting-globes/halls.js — the halls of occasion.
//
// Plan §4.4: an endless canyon for every holiday + halls of occasion —
// on creation the user CHOOSES whether their globe is hosted in its
// selected category's hall (hosted = on display for others to walk
// past and open; not hosted = their shelf + share link only). The
// choice is recorded with the globe (hosted flag + category hall).
//
// Layout: the 28 halls stand in a ring around the central plaza
// (radius HALL_RING_R), one mouth per category, each mouth opening
// into its own endless canyon running outward. A canyon NEVER has an
// end wall — it grows: its length follows the hosted globes in its
// hall, plus an endless tail, and the world extends it further as the
// walker approaches the end (the Krampus endless-arm shape —
// designed endless, grown procedurally, no cap).
//
// The globe geometry reuses the Krampus constants (same glass, same
// proportions): GLOBE_R 0.55, BASE_H 0.22, shelves at 1.0 m and 2.4 m,
// 1.8 m spacing, 2 rows per wall.
//
// Pure: no DOM, no React, no three.js — node tests drive this module.

import { CATEGORIES, CATEGORY_KEYS, categoryByKey } from './categories.js';
import { wrapForCategoryIndex } from './canyon-wraps.js';
import {
  GLOBE_R, BASE_H, SHELF_SPACING, SHELF_HEIGHTS, SHELF_DEPTH, SHELF_THICK,
  CANYON_HALF_WIDTH, CANYON_WALL_H, HALL_MARGIN, ENDLESS_TAIL,
} from '../krampus/halls.js';

export { GLOBE_R, BASE_H, SHELF_SPACING, SHELF_HEIGHTS, CANYON_HALF_WIDTH, CANYON_WALL_H };

/**
 * How far the hall mouths sit from the plaza centre (metres).
 *
 * 55 m, not 30: at 30 the mouths were only 6.73 m apart on a 10 m-wide
 * canyon, so neighbouring walls crossed through each other's canyon
 * (facing faces overlapped by 1.00 m) and the 10.4 m title bands
 * overlapped by 3.67 m — the live probe shot shows the titles chopped
 * (SYMPA…Y, …RTHDA…, …IRISTM…). At 55 the mouths sit 12.34 m apart:
 * facing wall faces clear by 1.38 m, title bands clear by 1.94 m, and
 * the nearest wall stands 36.8 m from the user landing area (was
 * 12.0 m). Merlin (Dec 3 ~01:29): "If there are 28 halls, then there
 * should be 56 walls" — 2 walls per hall, each standing clear of its
 * neighbours so they count as 56.
 */
export const HALL_RING_R = 55;

/** Wall thickness (metres) — the world builder's wall BoxGeometry depth. */
export const WALL_THICK = 1;

/** Title-band width (metres) — the world builder's title PlaneGeometry width. */
export const TITLE_BAND_W = 10.4;

/**
 * Title-band text fit — no cutoff words (the Krampus title rule,
 * Dec 2 ~05:31; Merlin, Dec 3 ~01:41: the occasion category must not
 * get cut off). The band canvas is 1024 px wide with a 940 px text
 * area; start at 72 px Georgia bold and step down 4 px at a time to
 * a 24 px floor. `measure` is (size, text) => width in px — the world
 * builder passes ctx.measureText with the font set; node tests pass
 * a stub. Measured in the real headless canvas Dec 3: all 28 titles
 * fit at 72 px, widest CONGRATULATIONS 733.4 px of 940 (78%).
 */
export const TITLE_TEXT_W = 940;
export const TITLE_FONT_MAX = 72;
export const TITLE_FONT_MIN = 24;
export const TITLE_FONT_STEP = 4;

export function titleFontSize(measure, title) {
  let size = TITLE_FONT_MAX;
  while (measure(size, title) > TITLE_TEXT_W && size > TITLE_FONT_MIN) size -= TITLE_FONT_STEP;
  return size;
}

/** Empty claimable globes per hall at launch — one per design variant (launch scope: more than one globe per occasion). */
export const EMPTY_GLOBES_PER_HALL = 2;

/** One canyon growth step when the walker nears the end (metres). */
export const CANYON_GROWTH_STEP = 20;

/** How close to a canyon's end the walker must get before it grows (metres). */
export const CANYON_GROWTH_TRIGGER = 30;

/**
 * The hall for a category: its mouth on the ring, the canyon running
 * outward, the wrap it wears. Halls sit in plan order around the ring,
 * starting due north and going clockwise.
 */
export function hallForCategory(key) {
  const index = CATEGORY_KEYS.indexOf(key);
  if (index < 0) return null;
  const category = CATEGORIES[index];
  const angle = (index / CATEGORIES.length) * Math.PI * 2;
  const dirX = Math.sin(angle);
  const dirZ = -Math.cos(angle);
  const originX = dirX * HALL_RING_R;
  const originZ = dirZ * HALL_RING_R;
  return {
    key,
    label: category.label,
    index,
    angle,
    originX,
    originZ,
    dirX,
    dirZ,
    acrossX: Math.cos(angle),
    acrossZ: Math.sin(angle),
    wrap: wrapForCategoryIndex(index),
    endless: true,
  };
}

/** All 28 halls, in plan order. */
export const GREETING_HALLS = CATEGORIES.map((c) => hallForCategory(c.key));

/**
 * The canyon's length for a hall: room for its globes (4 per 1.8 m
 * step — 2 walls × 2 shelf levels) plus the margin and the endless
 * tail past the last globe. No end wall is ever built.
 */
export function canyonLength(hostedCount, emptyCount = EMPTY_GLOBES_PER_HALL) {
  const total = Math.max(0, hostedCount || 0) + Math.max(0, emptyCount || 0);
  const steps = Math.ceil(total / 4);
  return HALL_MARGIN + steps * SHELF_SPACING + ENDLESS_TAIL;
}

/** Where the last globe sits along a canyon of this length (the growth line). */
export function canyonGlobeEnd(length) {
  return length - ENDLESS_TAIL;
}

/**
 * True when the walker has come close enough to a canyon's end that
 * the canyon must grow: the walker is within CANYON_GROWTH_TRIGGER
 * of the end, and the canyon has not already grown past them.
 */
export function shouldExtendCanyon(walkerAlong, length) {
  if (!Number.isFinite(walkerAlong) || !Number.isFinite(length)) return false;
  return walkerAlong > length - CANYON_GROWTH_TRIGGER;
}

/** The length after one growth step. */
export function extendedCanyonLength(length) {
  return (Number.isFinite(length) ? length : 0) + CANYON_GROWTH_STEP;
}

// --- walls: 2 per hall, 56 in all ----------------------------------------
// Each hall's canyon has exactly two walls (left + right), built in
// 10 m segments by the world builder — 56 wall runs in all. These pure
// helpers pin the geometry the builder renders, so the rule survives
// as node tests: neighbouring walls must stand clear of each other,
// the title bands must not overlap, and the walls must stand clear
// of the user landing area.

function segSegDist(a, b, c, d) {
  const ptSeg = (p, s1, s2) => {
    const vx = s2.x - s1.x, vz = s2.z - s1.z;
    const wx = p.x - s1.x, wz = p.z - s1.z;
    const len2 = vx * vx + vz * vz;
    let t = len2 ? (wx * vx + wz * vz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (s1.x + t * vx), p.z - (s1.z + t * vz));
  };
  const cross = (r, s) => r.x * s.z - r.z * s.x;
  const r = { x: b.x - a.x, z: b.z - a.z };
  const s = { x: d.x - c.x, z: d.z - c.z };
  const den = cross(r, s);
  if (Math.abs(den) > 1e-12) {
    const t = cross({ x: c.x - a.x, z: c.z - a.z }, s) / den;
    const u = cross({ x: c.x - a.x, z: c.z - a.z }, r) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
  }
  return Math.min(ptSeg(a, c, d), ptSeg(b, c, d), ptSeg(c, a, b), ptSeg(d, a, b));
}

function ptSegDist(p, s1, s2) {
  const vx = s2.x - s1.x, vz = s2.z - s1.z;
  const wx = p.x - s1.x, wz = p.z - s1.z;
  const len2 = vx * vx + vz * vz;
  let t = len2 ? (wx * vx + wz * vz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (s1.x + t * vx), p.z - (s1.z + t * vz));
}

/**
 * The two wall centrelines of a hall's canyon, as { x1, z1, x2, z2 }
 * runs from the mouth (along 0) to `length` — the world builder turns
 * each run into 10 m wall segments, one mesh per side per segment.
 * Mirrors buildHallSegments in components/greeting-globes/GreetingGlobesWorld.js.
 */
export function wallCenterlines(hall, length) {
  const len = Number.isFinite(length) ? length : 0;
  return [-1, 1].map((side) => ({
    x1: hall.originX + hall.acrossX * side * CANYON_HALF_WIDTH,
    z1: hall.originZ + hall.acrossZ * side * CANYON_HALF_WIDTH,
    x2: hall.originX + hall.dirX * len + hall.acrossX * side * CANYON_HALF_WIDTH,
    z2: hall.originZ + hall.dirZ * len + hall.acrossZ * side * CANYON_HALF_WIDTH,
  }));
}

/**
 * Minimum clearance (metres) between the facing wall FACES of
 * neighbouring halls — negative when the walls interpenetrate.
 * Measured over all 28 halls at the given canyon length; the launch
 * length is the worst case (growth runs outward, where the walls
 * diverge further).
 */
export function minAdjacentWallClearance(length) {
  let min = Infinity;
  for (let i = 0; i < GREETING_HALLS.length; i++) {
    const a = wallCenterlines(GREETING_HALLS[i], length)[1];
    const b = wallCenterlines(GREETING_HALLS[(i + 1) % GREETING_HALLS.length], length)[0];
    const d = segSegDist(
      { x: a.x1, z: a.z1 }, { x: a.x2, z: a.z2 },
      { x: b.x1, z: b.z1 }, { x: b.x2, z: b.z2 },
    ) - WALL_THICK;
    if (d < min) min = d;
  }
  return min;
}

/**
 * Minimum distance (metres) from a point (x, z) to any hall wall FACE.
 * The user landing area is (0, 18) — see LANDING in
 * app/greeting-globes/page.jsx.
 */
export function minLandingClearance(x, z, length) {
  let min = Infinity;
  for (const hall of GREETING_HALLS) {
    for (const w of wallCenterlines(hall, length)) {
      const d = ptSegDist({ x, z },
        { x: w.x1, z: w.z1 }, { x: w.x2, z: w.z2 }) - WALL_THICK / 2;
      if (d < min) min = d;
    }
  }
  return min;
}

/**
 * Minimum clearance (metres) between neighbouring title bands —
 * negative when the bands overlap. Bands sit on the mouth spacing.
 */
export function minTitleBandClearance() {
  return (2 * Math.PI * HALL_RING_R) / GREETING_HALLS.length - TITLE_BAND_W;
}

/**
 * Globe positions along a hall's canyon: 2 walls × 2 shelf levels,
 * 1.8 m apart, in placement order (hosted globes first, then the
 * empty claimable globes). Each position carries its face direction
 * (toward the canyon centreline) and its variant (empty globes
 * alternate variants 0/1 so the hall opens with both designs).
 * `along` is the distance from the hall mouth, in metres.
 */
export function globePositions(categoryKey, hostedCount, emptyCount = EMPTY_GLOBES_PER_HALL) {
  const hall = hallForCategory(categoryKey);
  if (!hall) return [];
  const total = Math.max(0, hostedCount || 0) + Math.max(0, emptyCount || 0);
  const out = [];
  for (let i = 0; i < total; i++) {
    const step = Math.floor(i / 4);
    const slot = i % 4;
    const side = slot < 2 ? -1 : 1;
    const level = slot % 2;
    const along = HALL_MARGIN + step * SHELF_SPACING;
    const across = side * (CANYON_HALF_WIDTH - SHELF_DEPTH / 2 - 0.4);
    const x = hall.originX + hall.dirX * along + hall.acrossX * across;
    const z = hall.originZ + hall.dirZ * along + hall.acrossZ * across;
    const y = SHELF_HEIGHTS[level] + BASE_H + GLOBE_R;
    out.push({
      x, y, z,
      faceX: -hall.acrossX * side,
      faceZ: -hall.acrossZ * side,
      along,
      run: side < 0 ? 'left' : 'right',
      level,
      variant: i < (hostedCount || 0) ? 0 : (i - (hostedCount || 0)) % 2,
      empty: i >= (hostedCount || 0),
    });
  }
  return out;
}

/**
 * Shelf board spans for a hall's canyon: one board per wall per level,
 * running the globe length. { x, y, z, angle, length } — the world
 * builder turns each span into a shelf mesh.
 */
export function shelfSpans(categoryKey, hostedCount, emptyCount = EMPTY_GLOBES_PER_HALL) {
  const hall = hallForCategory(categoryKey);
  if (!hall) return [];
  const length = canyonLength(hostedCount, emptyCount);
  const globeLen = length - ENDLESS_TAIL;
  const midAlong = globeLen / 2 + HALL_MARGIN / 2;
  const angle = Math.atan2(hall.dirX, hall.dirZ);
  const spans = [];
  for (const side of [-1, 1]) {
    for (const level of [0, 1]) {
      spans.push({
        x: hall.originX + hall.dirX * midAlong + hall.acrossX * side * (CANYON_HALF_WIDTH - SHELF_DEPTH / 2 - 0.4),
        y: SHELF_HEIGHTS[level],
        z: hall.originZ + hall.dirZ * midAlong + hall.acrossZ * side * (CANYON_HALF_WIDTH - SHELF_DEPTH / 2 - 0.4),
        angle,
        length: globeLen,
      });
    }
  }
  return spans;
}

/** The empty-globe keys for a hall (one per design variant). */
export function emptyGlobeKeys(categoryKey) {
  if (!categoryByKey(categoryKey)) return [];
  return [0, 1].map((v) => `empty:${categoryKey}:${v}`);
}

/**
 * The hosted globes in a hall, in creation order: paid globes whose
 * hosted flag is set and whose hall is this category.
 */
export function hostedEntriesFor(categoryKey, globes) {
  if (!Array.isArray(globes)) return [];
  return globes.filter((g) => g && g.category === categoryKey && g.hosted === true && g.paid === true);
}

// --- the share deep link -----------------------------------------------
// A globe's share link is /greeting-globes?globe=<share_token> — the
// friend opens it free with just the link, no sign-in. Opening the
// link lands the viewer standing in front of that globe, facing it
// (the Krampus My Shelf shape). An empty globe's key is
// empty:<category>:<variant> and opens the customizer for that hall.

/** The deep-link param for a globe: its share token, or its empty key. */
export function greetingGlobeShareParam(globe) {
  if (!globe) return null;
  if (typeof globe.shareToken === 'string' && globe.shareToken) return globe.shareToken;
  if (typeof globe.key === 'string' && globe.key.startsWith('empty:')) return globe.key;
  return null;
}

/**
 * Find the pick target a deep link points at: a globe by its share
 * token, else an empty globe by its key. Null when the link names
 * nothing in this world (the page spawns normally).
 */
export function findGreetingGlobeTarget(targets, param) {
  if (!Array.isArray(targets) || typeof param !== 'string' || !param) return null;
  return targets.find((t) => t && (t.shareToken === param || t.key === param)) || null;
}
