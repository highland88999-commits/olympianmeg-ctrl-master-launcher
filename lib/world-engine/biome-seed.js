// Seeded biomes — the world seed grows the climate itself.
// (Merlin, 2026-11-30 — "upgrade the world seed to use CGI": C, the full
// biome engine. And his condition on C: each world should be different.)
//
// generateBiomeSeed(seed) grows, from a seed string, the three things that
// make a world read as one coherent place instead of terrain + scattered
// features:
//   zones   — climate zones, each with its own ground / vegetation / water
//             palette (3–5 per world, distinct kinds, placed across the
//             sphere)
//   rivers  — water flowing across the surface (0–3 per world)
//   weather — the seeded weather system: its type, precipitation, wind,
//             and 0–2 storm cells that hang over the world
//
// DISTINCTNESS (his condition): a biome kind's palette is FIXED — verdant
// is always green, arid always rust, frozen always ice-white — so the
// kinds read as distinct from each other, never samey. What the seed
// decides is WHICH kinds a world grows, WHERE they sit, and HOW BIG they
// are. Two seeds never grow the same arrangement: the zone kinds, centers
// and sizes all come from the seed stream, and the tests pin that.
//
// Deterministic by construction: the same seed string always grows the
// same zones + rivers + weather. No unseeded randomness anywhere in this
// file — every draw comes from xmur3/mulberry32 streams seeded off the
// seed string, the same hashing world-seed.js, life-seed.js and
// terrain-seed.js use. The biomes draw from their OWN stream
// (`biome:${seed}`), so they never disturb the seven world values' draw
// order, the terrain stream, or the life stream — existing worlds keep
// their terrainType, roughness, sun, atmosphere, light, weather and life
// exactly as they were.
//
// The stamped field lives on the params object under one key:
//   biomes — { zones, rivers, weather }
// stampSeed / withSeed in world-seed.js write it; fillDerivedFromSeed
// deliberately does NOT (read-time never re-rolls a live world); the
// migration read path is fillSeededWorldFields (world-seed.js), which
// derives it from the world's EXISTING seed — Merlin's Nov 30 order for
// house planets + user-created planets. The no-re-roll gate is
// biomeSeedFromParams below — it returns the stamped biomes ONLY when
// the params explicitly carry a valid biomes object. A world without
// them renders no biomes at all.

import { WEATHER_TYPES } from './datasheets/weather.js';

export const BIOME_KEY = 'biomes';

export const BIOME_KINDS = ['verdant', 'arid', 'frozen', 'volcanic', 'fungal', 'abyssal'];

// One fixed palette per kind — the kind's identity. The seed never
// repaints a kind; it only chooses which kinds a world grows and where.
export const BIOME_PALETTES = {
  verdant: { ground: '#1a4d2e', vegetation: '#3d8b4f', water: '#1e5fa8' },
  arid: { ground: '#8a5a2b', vegetation: '#b98a3e', water: '#2a6a8a' },
  frozen: { ground: '#dfe9f2', vegetation: '#7fb8c9', water: '#9fd4e8' },
  volcanic: { ground: '#1c1512', vegetation: '#c33d1e', water: '#7a1e08' },
  fungal: { ground: '#5e2a84', vegetation: '#8a4fd0', water: '#2dd4bf' },
  abyssal: { ground: '#0a2a5e', vegetation: '#2a9d8f', water: '#1e5fa8' },
};

// Local copies of the seed hashing — the same xmur3 + mulberry32 the
// house seed files use, kept here so this module stays dependency-free
// apart from the weather vocabulary.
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

function makeZone(rng, kind) {
  return {
    kind,
    lat: round2(-65 + rng() * 130),
    lon: round2(-180 + rng() * 360),
    radiusDeg: round2(25 + rng() * 35), // 25..60
    density: round2(0.3 + rng() * 0.7), // 0.3..1 vegetation density
    moisture: round2(rng()),
    temp: round2(rng()),
  };
}

function makeRiver(rng) {
  return {
    lat: round2(-60 + rng() * 120),
    lon: round2(-180 + rng() * 360),
    heading: round2(rng() * 360),
    length: round2(0.35 + rng() * 0.5), // angular length, radians
    width: round2(0.02 + rng() * 0.03),
  };
}

function makeStormCell(rng) {
  return {
    lat: round2(-60 + rng() * 120),
    lon: round2(-180 + rng() * 360),
    radiusDeg: round2(15 + rng() * 20), // 15..35
    intensity: round2(0.4 + rng() * 0.6),
  };
}

function makeWeather(rng) {
  const type = WEATHER_TYPES[Math.floor(rng() * WEATHER_TYPES.length)];
  // Precipitation + wind follow the type — a clear world stays clear,
  // a storm world blows. The seed picks the type; the type sets the range.
  const precipitation = type === 'clear'
    ? round2(rng() * 0.1)
    : type === 'fog'
      ? round2(0.1 + rng() * 0.2)
      : round2(0.2 + rng() * 0.7);
  const wind = type === 'storm'
    ? round2(40 + rng() * 60)
    : type === 'clear'
      ? round2(rng() * 15)
      : round2(5 + rng() * 55);
  const stormCount = type === 'storm'
    ? 1 + Math.floor(rng() * 2) // 1..2
    : rng() < 0.3 ? 1 : 0;
  const stormCells = [];
  for (let i = 0; i < stormCount; i++) stormCells.push(makeStormCell(rng));
  return { type, precipitation, wind, stormCells };
}

export function generateBiomeSeed(seed) {
  const seedFn = xmur3(`biome:${String(seed ?? '')}`);
  const rng = mulberry32(seedFn());
  const zoneCount = 3 + Math.floor(rng() * 3); // 3..5
  const zones = shuffled(rng, BIOME_KINDS).slice(0, zoneCount)
    .map((kind) => makeZone(rng, kind));
  const riverCount = Math.floor(rng() * 4); // 0..3
  const rivers = [];
  for (let i = 0; i < riverCount; i++) rivers.push(makeRiver(rng));
  const weather = makeWeather(rng);
  return { zones, rivers, weather };
}

function isValidWeather(w) {
  // Shape only — storm cells are filtered one by one in buildWorld,
  // so one bad cell never voids the whole stamp.
  return !!w && typeof w === 'object'
    && WEATHER_TYPES.includes(w.type)
    && Number.isFinite(w.precipitation) && w.precipitation >= 0 && w.precipitation <= 1
    && Number.isFinite(w.wind) && w.wind >= 0 && w.wind <= 100
    && Array.isArray(w.stormCells);
}

function isValidBiomes(b) {
  // Gate on SHAPE, not on every entry — the same pattern as the terrain
  // gate (noise valid + features an array): a stamp with one bad zone
  // still gates open, and buildWorld skips the bad entries one by one.
  // Only a structurally broken stamp (zones not an array, weather
  // nonsense) gates closed entirely.
  return !!b && typeof b === 'object'
    && Array.isArray(b.zones) && b.zones.length <= 6
    && Array.isArray(b.rivers) && b.rivers.length <= 4
    && isValidWeather(b.weather);
}

// The no-re-roll gate: returns the biomes ONLY when the params
// explicitly carry a valid biomes object. Anything else — a legacy
// world, a bare params object, a broken stamp — returns null, and the
// caller renders no biomes. (The migration read path is
// fillSeededWorldFields in world-seed.js, which derives biomes from a
// world's EXISTING seed; the engine's own seed fallback lives in
// world-builder.js.)
export function biomeSeedFromParams(params) {
  if (!params || typeof params !== 'object') return null;
  if (!isValidBiomes(params[BIOME_KEY])) return null;
  return params[BIOME_KEY];
}

// Convenience: the stamped field for a seed, for stampSeed / withSeed
// and for tests that build params by hand.
export function biomeFields(seed) {
  return { [BIOME_KEY]: generateBiomeSeed(seed) };
}
