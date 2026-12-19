// lib/solar/stars.js
// STAR GENERATOR — the star choices (Blade Runner / spacecraft
// push, Merlin Dec 6, 2026).
//
// A star uses the house sun wrap: its colour and aura come from
// the star choice — a red dwarf burns red, a blue giant burns blue,
// and so on. Bigger and hotter costs more helium.
//
// PROPOSED SCALE (Muse's numbers, for Merlin to correct): the
// design doc proposes red dwarf 50, yellow 100, blue giant 500
// helium; the in-between values (orange dwarf 75, white dwarf 150,
// red giant 300) are Muse's interpolations on the same scale, also
// for Merlin to correct.
//
// More than one star: each extra star pays its own helium to birth,
// and each star generates its own helium + gets its own base.
// Placement styles CONFIRMED Dec 5 ~20:41: twin suns side by side,
// orbiting pair circling each other, triangle for three stars.
// Pure, node-safe.

/** Star choices, cheapest first. Radius is scene units. */
export const STAR_TYPES = Object.freeze([
  Object.freeze({
    id: 'red-dwarf', name: 'M — Red Dwarf', heliumCost: 50,
    color: '#ff5a3c', auraColor: '#ff2e1a', lightColor: '#ff8a6a',
    radius: 18, temp: 'cool',
  }),
  Object.freeze({
    id: 'orange-dwarf', name: 'K — Orange', heliumCost: 75,
    color: '#ff9a3c', auraColor: '#ff7a1a', lightColor: '#ffb37a',
    radius: 22, temp: 'cool',
  }),
  Object.freeze({
    id: 'yellow', name: 'G — Yellow Sun', heliumCost: 100,
    color: '#ffd76a', auraColor: '#ffbe4a', lightColor: '#fff3d6',
    radius: 30, temp: 'warm',
  }),
  Object.freeze({
    id: 'f-yellow-white', name: 'F — Yellow-White', heliumCost: 125,
    color: '#ffe9b8', auraColor: '#ffd98a', lightColor: '#fff6e0',
    radius: 34, temp: 'warm',
  }),
  Object.freeze({
    id: 'white-dwarf', name: 'White Dwarf', heliumCost: 150,
    color: '#f4f8ff', auraColor: '#cfe4ff', lightColor: '#ffffff',
    radius: 12, temp: 'hot',
  }),
  Object.freeze({
    id: 'a-white', name: 'A — White', heliumCost: 250,
    color: '#eef2ff', auraColor: '#c9d8ff', lightColor: '#ffffff',
    radius: 40, temp: 'hot',
  }),
  Object.freeze({
    id: 'red-giant', name: 'Red Giant', heliumCost: 300,
    color: '#ff4a2e', auraColor: '#ff1e00', lightColor: '#ff7a5a',
    radius: 60, temp: 'hot',
  }),
  Object.freeze({
    id: 'blue-giant', name: 'B — Blue Giant', heliumCost: 500,
    color: '#5aa8ff', auraColor: '#2e7dff', lightColor: '#9fd0ff',
    radius: 80, temp: 'hottest',
  }),
  Object.freeze({
    id: 'o-blue-white', name: 'O — Blue-White', heliumCost: 650,
    color: '#a8c8ff', auraColor: '#7aa8ff', lightColor: '#d6e6ff',
    radius: 70, temp: 'hottest',
  }),
]);

/** The star type for an id, or null. */
export function starById(id) {
  if (typeof id !== 'string') return null;
  return STAR_TYPES.find((s) => s.id === id) || null;
}

/** The helium cost to birth a star of a type, or null. */
export function starCost(id) {
  const star = starById(id);
  return star ? star.heliumCost : null;
}

/** The cost of the most expensive star — the gate to leave the hub. */
export function mostExpensiveStarCost() {
  return Math.max(...STAR_TYPES.map((s) => s.heliumCost));
}

/** The cheapest star (the first star most users can afford). */
export function cheapestStarCost() {
  return Math.min(...STAR_TYPES.map((s) => s.heliumCost));
}

/**
 * Multi-star placement styles (CONFIRMED Dec 5 ~20:41).
 * `twin`: two suns side by side. `orbiting-pair`: a pair circling
 * each other (offsets opposite, animation orbits them). `triangle`:
 * three stars in a triangle. Returns one offset per star, in scene
 * units, relative to the system centre. Offsets are spaced by the
 * largest star's radius so the suns never overlap.
 */
export const MULTI_STAR_STYLES = Object.freeze(['twin', 'orbiting-pair', 'triangle']);

/** Offsets for a style + star count; null for an unknown style/count. */
export function starOffsets(style, starTypes) {
  const types = Array.isArray(starTypes) ? starTypes : [];
  if (types.length === 0) return null;
  const radii = types.map((t) => (starById(t) || { radius: 30 }).radius);
  const biggest = Math.max(...radii);
  const gap = biggest * 2.4;
  if (style === 'twin' && types.length === 2) {
    return [{ x: -gap / 2, y: 0, z: 0 }, { x: gap / 2, y: 0, z: 0 }];
  }
  if (style === 'orbiting-pair' && types.length === 2) {
    return [{ x: -gap / 2, y: 0, z: 0 }, { x: gap / 2, y: 0, z: 0 }];
  }
  if (style === 'triangle' && types.length === 3) {
    const r = gap * 0.62;
    return [
      { x: 0, y: 0, z: -r },
      { x: -r * 0.87, y: 0, z: r * 0.5 },
      { x: r * 0.87, y: 0, z: r * 0.5 },
    ];
  }
  return null;
}

/** True when a style fits a star count (twin/pair need 2, triangle needs 3). */
export function styleFitsCount(style, count) {
  if (style === 'twin' || style === 'orbiting-pair') return count === 2;
  if (style === 'triangle') return count === 3;
  return false;
}
