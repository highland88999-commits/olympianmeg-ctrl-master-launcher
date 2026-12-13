// lib/solar/planets.js
// THE 9 BASE PLANETS + RINGS (Solar Suite Round 1, Merlin approved
// Dec 12, 2026; plan ~/workspace/solar-suite-plan/PLAN.md §4–§5).
//
// Merlin's rules: users pick pre-built base planets from 9 — the
// first 3 FREE, each additional $5 via Stripe when Stripe is set up
// (Round 8; pre-Stripe handling OPEN, plan §14 call 27). From-scratch
// planets are unlimited and never count toward the 3. Ring count is
// the user's pick, 1–5, maximum 5.
//
// PROPOSED (build-side, for Merlin to correct — plan §14 calls
// 8–11, 30–31): the archetype list itself, default 3 rings, the
// inside-out distribution rule, ring radii 120/240/480/960/1920
// (the hub's doubling pattern scaled), planet size range 7–20,
// starter contents (yellow star, 3 rings, Terran+Ocean+Desert).
// Pure, node-safe.

/** The 9 base-planet archetypes. Radius is scene units. */
export const PLANET_ARCHETYPES = Object.freeze([
  Object.freeze({ id: 'terran', name: 'Terran', color: '#4a7ab5', radius: 10, terrain: 'terran', blurb: 'Blue oceans, green land — the one that reads as home.' }),
  Object.freeze({ id: 'ocean', name: 'Ocean', color: '#3c7ab0', radius: 10, terrain: 'ocean', blurb: 'Almost all water, scattered islands — build on islands or on the water.' }),
  Object.freeze({ id: 'desert', name: 'Desert', color: '#d8b25a', radius: 9, terrain: 'desert', blurb: 'Red-gold sands and dune seas — wide open ground, long sightlines.' }),
  Object.freeze({ id: 'ice', name: 'Ice', color: '#cfe8f4', radius: 7, terrain: 'ice', blurb: 'Frozen plains and glaciers — stark, bright, everything in silhouette.' }),
  Object.freeze({ id: 'jungle', name: 'Jungle', color: '#3c8a4a', radius: 11, terrain: 'jungle', blurb: 'Dense green canopy and rivers — build in clearings or the canopy.' }),
  Object.freeze({ id: 'rocky', name: 'Rocky', color: '#b0703c', radius: 8, terrain: 'rocky', blurb: 'Cratered bare rock — nothing to clear, nothing in the way.' }),
  Object.freeze({ id: 'gas-giant', name: 'Gas Giant', color: '#c9a06a', radius: 20, terrain: 'gas', blurb: 'Banded clouds, no solid ground — a landmark, all sky.' }),
  Object.freeze({ id: 'ringed', name: 'Ringed', color: '#d8c49a', radius: 20, terrain: 'ringed', blurb: 'A banded giant wearing a flat ring disc — the showpiece.' }),
  Object.freeze({ id: 'volcanic', name: 'Volcanic', color: '#3a2a26', radius: 9, terrain: 'volcanic', blurb: 'Black rock, glowing cracks — light comes from the ground.' }),
]);

/** The archetype for an id, or null. Old seed kinds map across. */
export function archetypeById(id) {
  if (typeof id !== 'string') return null;
  if (id === 'gas') id = 'gas-giant';
  return PLANET_ARCHETYPES.find((a) => a.id === id) || null;
}

/** Free pre-built planets per system (Merlin's rule). */
export const FREE_PREBUILT_PLANETS = 3;
/** Price per additional pre-built planet, USD (charged Round 8). */
export const PREBUILT_PLANET_PRICE_USD = 5;

/** Ring count bounds (max 5 is Merlin's rule) + PROPOSED default. */
export const MIN_RINGS = 1;
export const MAX_RINGS = 5;
export const DEFAULT_RING_COUNT = 3;

/** PROPOSED ring radii — hub doubling pattern, scaled to a system. */
export const RING_RADII = Object.freeze([120, 240, 480, 960, 1920]);

/** PROPOSED planet size-slider range (the seed template range). */
export const PLANET_SIZE_MIN = 7;
export const PLANET_SIZE_MAX = 20;

/** Clamp a ring count into 1–5; non-numbers take the default. */
export function clampRingCount(n) {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v)) return DEFAULT_RING_COUNT;
  return Math.min(MAX_RINGS, Math.max(MIN_RINGS, v));
}

/** Clamp a planet radius into the size-slider range. */
export function clampPlanetRadius(r, fallback = 10) {
  const v = Number(r);
  if (!Number.isFinite(v)) return fallback;
  return Math.min(PLANET_SIZE_MAX, Math.max(PLANET_SIZE_MIN, v));
}

/**
 * Distribute picked planets across rings (PROPOSED rule): one per
 * ring inside-out; extras share the outermost rings, spaced apart.
 * Input planets carry at least { kind, color, radius }; output adds
 * ring (0-based), distance (ring radius), angle. Deterministic:
 * planets sharing a ring spread evenly, offset per ring so inner
 * and outer planets do not line up.
 */
export function distributePlanets(planets, ringCount) {
  const rings = clampRingCount(ringCount);
  const list = Array.isArray(planets) ? planets : [];
  const ringOf = list.map((_, i) => Math.min(i, rings - 1));
  const perRing = new Array(rings).fill(0);
  ringOf.forEach((r) => { perRing[r] += 1; });
  const seenOnRing = new Array(rings).fill(0);
  return list.map((p, i) => {
    const ring = ringOf[i];
    const slot = seenOnRing[ring]++;
    const count = perRing[ring];
    const angle = (count > 1 ? (slot / count) * Math.PI * 2 : 0) + ring * 0.9;
    return { ...p, ring, distance: RING_RADII[ring], angle };
  });
}

/**
 * Price record for a planet pick: how many pre-built, how many free,
 * how many paid, and the USD due when Stripe lands (Round 8).
 * From-scratch planets never count.
 */
export function planetPickPricing(planets) {
  const list = Array.isArray(planets) ? planets : [];
  const prebuilt = list.filter((p) => p && p.source !== 'scratch').length;
  const scratch = list.length - prebuilt;
  const free = Math.min(prebuilt, FREE_PREBUILT_PLANETS);
  const paid = Math.max(0, prebuilt - FREE_PREBUILT_PLANETS);
  return {
    prebuilt, scratch, free, paid,
    priceDueUsd: paid * PREBUILT_PLANET_PRICE_USD,
  };
}

/**
 * The one-tap starter system (DECIDED; contents PROPOSED, plan
 * §14 call 31): yellow star, 3 rings, Terran + Ocean + Desert —
 * the three free pre-built picks.
 */
export function starterSystemSpec() {
  return {
    starType: 'yellow',
    ringCount: DEFAULT_RING_COUNT,
    baseInterior: 'mars-outpost',
    planets: ['terran', 'ocean', 'desert'].map((id) => ({ archetypeId: id, source: 'prebuilt' })),
  };
}
