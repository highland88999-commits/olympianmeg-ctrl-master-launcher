// Seeded terrain — the world seed grows the terrain itself.
// (Merlin, 2026-11-30 — "upgrade the world seed to use CGI": A, seed the
// noise, then B, feature invention.)
//
// generateTerrainSeed(seed) grows, from a seed string, the two things
// buildWorld used to hold fixed:
//   noise    — the fbm field (offsets, frequency, octave weights, ridge
//              mix, vein offset). Different seeds grow genuinely
//              different mountains.
//   features — the named landforms + structures the seed places on the
//              sphere (crater-fields, canyons, lakes, dune-seas,
//              mountain-ranges, ruins, outposts, monoliths).
//
// Deterministic by construction: the same seed string always grows the
// same noise + features. No unseeded randomness anywhere in this file —
// every draw comes from xmur3/mulberry32 streams seeded off the seed
// string, the same hashing world-seed.js and life-seed.js use. The
// terrain draws from its OWN stream (`terrain:${seed}`), so the terrain
// never disturbs the seven world values' draw order — existing worlds
// keep their terrainType, roughness, sun, atmosphere, light, weather
// and life exactly as they were.
//
// The stamped fields live on the params object under two keys:
//   terrainNoise    — the noise object (8 numbers, all round2)
//   surfaceFeatures — the features array
// stampSeed / withSeed in world-seed.js write them; fillDerivedFromSeed
// deliberately does NOT (read-time never re-rolls a live world); the
// no-re-roll gate is terrainSeedFromParams below — it returns the
// stamped terrain ONLY when the params explicitly carry a valid
// terrainNoise object. A world without those fields renders the legacy
// fixed-offset terrain, exactly as it always has.

export const TERRAIN_NOISE_KEY = 'terrainNoise';
export const SURFACE_FEATURES_KEY = 'surfaceFeatures';

export const LANDFORM_KINDS = ['crater-field', 'canyon', 'lake', 'dune-sea', 'mountain-range'];
export const STRUCTURE_KINDS = ['ruin', 'outpost', 'monolith'];

// Local copies of the seed hashing — the same xmur3 + mulberry32 the
// house seed files use, kept here so this module stays dependency-free.
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round2 = (n) => Math.round(n * 100) / 100;

function shuffled(rng, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeFeature(rng, kind, cls) {
  return {
    kind,
    class: cls,
    lat: round2(-65 + rng() * 130),
    lon: round2(-180 + rng() * 360),
    size: round2(cls === 'landform' ? 0.18 + rng() * 0.32 : 0.08 + rng() * 0.14),
    rotation: round2(rng() * 360),
  };
}

export function generateTerrainSeed(seed) {
  const seedFn = xmur3(`terrain:${String(seed ?? '')}`);
  const rng = mulberry32(seedFn());
  const noise = {
    offsetX: round2(rng() * 100),
    offsetY: round2(rng() * 100),
    offsetZ: round2(rng() * 100),
    freq: round2(1.6 + rng() * 1.2),
    weightLow: round2(0.45 + rng() * 0.3),
    weightMid: round2(0.2 + rng() * 0.2),
    weightHigh: round2(0.05 + rng() * 0.15),
    ridgeMix: round2(0.15 + rng() * 0.3),
    veinOffset: round2(rng() * 100),
  };
  // Normalize the octave weights to sum 1 (keeps the fbm scale stable
  // across seeds — a seed must change the SHAPE, not the loudness).
  const wSum = noise.weightLow + noise.weightMid + noise.weightHigh;
  noise.weightLow = round2(noise.weightLow / wSum);
  noise.weightMid = round2(noise.weightMid / wSum);
  noise.weightHigh = round2(1 - noise.weightLow - noise.weightMid);
  const landformCount = 2 + Math.floor(rng() * 4); // 2..5
  const structureCount = Math.floor(rng() * 4); // 0..3
  const features = [
    ...shuffled(rng, LANDFORM_KINDS).slice(0, landformCount)
      .map((kind) => makeFeature(rng, kind, 'landform')),
    ...shuffled(rng, STRUCTURE_KINDS).slice(0, structureCount)
      .map((kind) => makeFeature(rng, kind, 'structure')),
  ];
  return { noise, features };
}

function isValidNoise(n) {
  if (!n || typeof n !== 'object') return false;
  const keys = ['offsetX', 'offsetY', 'offsetZ', 'freq', 'weightLow', 'weightMid', 'weightHigh', 'ridgeMix', 'veinOffset'];
  return keys.every((k) => Number.isFinite(n[k]));
}

function isValidFeatures(f) {
  return Array.isArray(f);
}

// The no-re-roll gate: returns { noise, features } ONLY when the params
// explicitly carry a valid terrainNoise object. Anything else — a legacy
// world, a bare params object, a broken stamp — returns null, and the
// caller renders the legacy fixed-offset terrain with no features.
export function terrainSeedFromParams(params) {
  if (!params || typeof params !== 'object') return null;
  if (!isValidNoise(params[TERRAIN_NOISE_KEY])) return null;
  if (!isValidFeatures(params[SURFACE_FEATURES_KEY])) return null;
  return { noise: params[TERRAIN_NOISE_KEY], features: params[SURFACE_FEATURES_KEY] };
}

// Convenience: the two stamped fields for a seed, for stampSeed /
// withSeed and for tests that build params by hand.
export function terrainFields(seed) {
  const { noise, features } = generateTerrainSeed(seed);
  return { [TERRAIN_NOISE_KEY]: noise, [SURFACE_FEATURES_KEY]: features };
}
