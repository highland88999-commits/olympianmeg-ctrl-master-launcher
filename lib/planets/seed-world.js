// lib/planets/seed-world.js — shared upgrade core for the non-god
// seed planets (Merlin footage, Dec 16 2026: Venus/Saturn seed worlds
// read as flat shapes, a rectangle CONTROLS pill, info cards over
// titles). One shared component set so every seed planet inherits:
// endless chunk-streamed dressing (Earth 2 regionalization pattern —
// render by region around the walker, evict behind), solid
// trees/rocks/animals, circle orbs only, INFO behind a 7 s fade.
//
// COVERED: the seven raw-seed hub planets — Venus, Saturn, Neptune,
// Uranus, Tempest, Vesta, Mercury — plus Aethelgard (its own page,
// same laws). NOT covered, by Merlin's word: Earth 2, Mars 2,
// Jupiter 1, Jupiter 2. Earth 1 / Mars 1 keep their own doors
// (app/page.jsx beginPlanetDive refuses them here) and are untouched;
// Mars 1's scene is shared, so every upgrade hook below is opt-in
// (collidersAt defaults null) and Jupiter 1 / Mars 1 render exactly
// as before.
//
// Pure law only: no React, no three.js. Deterministic per seed+chunk,
// so the dressing a chunk draws is the dressing collision reads.

import { chunksAround } from '../world/streaming.js';

export const SEED_PLANET_KEYS = Object.freeze([
  'venus', 'saturn', 'neptune', 'uranus', 'tempest', 'vesta', 'mercury',
]);
export const SEED_WORLD_KEYS = Object.freeze([...SEED_PLANET_KEYS, 'aethelgard']);

export function isUpgradedSeedWorld(key) {
  return SEED_WORLD_KEYS.includes(key);
}

// Chunk streaming, Earth 2's regional pattern at Mars 1's scale:
// 64 m chunks, radius 2 (5x5 = 25 chunks, 320 m ring), centre-first
// build, evict what leaves the ring. Fog (120-210 m) hazes the edge.
export const SEED_CHUNK_M = 64;
export const SEED_CHUNK_TILES = 32;
export const SEED_STREAM_RADIUS = 2;
export const SEED_STREAM_CHUNKS = (2 * SEED_STREAM_RADIUS + 1) ** 2;

export function seedChunksAround(x, z) {
  return chunksAround(x, z, SEED_CHUNK_M, SEED_STREAM_RADIUS);
}

// INFO law: shown on entry, fades at 7 s, tap INFO to show/hide.
export const SEED_INFO_FADE_MS = 7000;

// Earth solid-object law: trees/rocks/animals are solid; small rocks
// under 0.5 m are the one walk-over exception (flagged per item).
export const SMALL_ROCK_WALK_OVER_M = 0.5;
export const PLAYER_RADIUS_M = 0.35;

// Per-planet identity: accent + dressing colours. Wrap surfaces live
// in lib/planets/seed-wraps.js; these colours are the honest
// procedural fallback until the graphics package lands (Aethelgard
// treatment: identity art behind panel/backdrop, scrim over it).
export const SEED_WORLD_IDENTITY = Object.freeze({
  venus:   { name: 'Venus',     accent: '#ffb347', deep: 'rgba(24,12,4,0.93)',  flora: '#c96a2e', canopy: '#e08a3c', trunk: '#5a3418', rock: '#8a5a34' },
  saturn:  { name: 'Saturn',    accent: '#f2d492', deep: 'rgba(20,16,6,0.93)',  flora: '#d8b25a', canopy: '#eed9a0', trunk: '#6a5426', rock: '#a8895a' },
  neptune: { name: 'Neptune',   accent: '#6ab8ff', deep: 'rgba(4,10,24,0.93)',  flora: '#2e6ac9', canopy: '#4a9ae0', trunk: '#1c3050', rock: '#3a5a8a' },
  uranus:  { name: 'Uranus',    accent: '#7de8d8', deep: 'rgba(4,20,20,0.93)',  flora: '#2e9a8a', canopy: '#5ac9b0', trunk: '#20483e', rock: '#4a7a72' },
  tempest: { name: 'Tempest',   accent: '#c9d4e0', deep: 'rgba(10,12,16,0.93)', flora: '#5a6a7a', canopy: '#8a9aaa', trunk: '#323a44', rock: '#6a7684' },
  vesta:   { name: 'Vesta',     accent: '#ff9ab0', deep: 'rgba(24,6,12,0.93)',  flora: '#c95a72', canopy: '#e08aa0', trunk: '#5a2434', rock: '#8a4a5a' },
  mercury: { name: 'Mercury',   accent: '#ffd9a0', deep: 'rgba(18,14,8,0.93)',  flora: '#9a8a72', canopy: '#c9b896', trunk: '#4a4034', rock: '#7a6e5e' },
  aethelgard: { name: 'Aethelgard', accent: '#7ddf9a', deep: 'rgba(6,14,8,0.93)', flora: '#2a7a3a', canopy: '#35994a', trunk: '#4c3a28', rock: '#5a6658' },
});

export function seedIdentity(key) {
  return SEED_WORLD_IDENTITY[key] || SEED_WORLD_IDENTITY.venus;
}

// --- deterministic per-chunk scatter ---------------------------------
function seedInt(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(a) {
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Dressing for one chunk: trees (trunk+canopy, solid), rocks (solid),
 * small rocks (<0.5 m, walk-over flag). Same seed+chunk => same list,
 * forever, in any order — the renderer and collision share this.
 * Items: {kind, x, z, scale, rot, heightM, radiusM, walkOver}
 */
export function scatterChunk(seedKey, cx, cz) {
  const rand = mulberry32(seedInt(`${seedKey}-DRESS-${cx},${cz}`));
  const x0 = cx * SEED_CHUNK_M;
  const z0 = cz * SEED_CHUNK_M;
  const items = [];
  const place = (kind, count, make) => {
    for (let i = 0; i < count; i++) {
      const x = x0 + 3 + rand() * (SEED_CHUNK_M - 6);
      const z = z0 + 3 + rand() * (SEED_CHUNK_M - 6);
      items.push({ kind, x, z, rot: rand() * Math.PI * 2, ...make(rand) });
    }
  };
  place('tree', 22, (r) => {
    const scale = 0.8 + r() * 1.1;
    return { scale, heightM: 3.2 * scale, radiusM: 0.42 * scale, walkOver: false };
  });
  place('rock', 12, (r) => {
    const scale = 0.55 + r() * 1.15;
    return { scale, heightM: 0.9 * scale, radiusM: 0.62 * scale, walkOver: false };
  });
  place('small-rock', 16, (r) => {
    const scale = 0.16 + r() * 0.3;
    const heightM = 0.55 * scale; // always < 0.5 m: walk-over
    return { scale, heightM, radiusM: 0.5 * scale, walkOver: heightM < SMALL_ROCK_WALK_OVER_M };
  });
  return items;
}

/** Solid colliders near a point (3x3 chunks, walk-overs excluded). */
export function collidersNear(seedKey, x, z, withinM = 10) {
  const cx = Math.floor(x / SEED_CHUNK_M);
  const cz = Math.floor(z / SEED_CHUNK_M);
  const out = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      for (const it of scatterChunk(seedKey, cx + dx, cz + dz)) {
        if (it.walkOver) continue;
        if (Math.hypot(it.x - x, it.z - z) < withinM + it.radiusM) out.push(it);
      }
    }
  }
  return out;
}

/**
 * Push a walker out of solid colliders (trees/rocks/animals share
 * this). Walk-over items never block. Two passes settle corners.
 * Returns {x, z, hit} — hit names the kind last touched, or null.
 */
export function resolveCollision(x, z, colliders, playerR = PLAYER_RADIUS_M) {
  let px = x;
  let pz = z;
  let hit = null;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.walkOver) continue;
      const dx = px - c.x;
      const dz = pz - c.z;
      const min = c.radiusM + playerR;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2);
      if (d < 1e-6) { px = c.x + min; hit = c.kind; continue; }
      px = c.x + (dx / d) * min;
      pz = c.z + (dz / d) * min;
      hit = c.kind;
    }
  }
  return { x: px, z: pz, hit };
}

// --- HUD layout law (390 px phone, no overlaps) -----------------------
// Title top-left, INFO/fullscreen orbs top-right, info panel BELOW
// the title block, bottom orb row clear of the joystick. Rects are
// the contract the consoles render to; tests pin pairwise disjoint.
export function seedHudLayout(w = 390, h = 844) {
  const orb = 56;
  const gap = 10;
  return {
    title: { x: 16, y: 14, w: w - 16 - (orb * 2 + gap * 3), h: 64 },
    infoOrb: { x: w - gap - orb, y: 14, w: orb, h: orb },
    fullOrb: { x: w - gap * 2 - orb * 2, y: 14, w: orb, h: orb },
    panel: { x: 12, y: 14 + 64 + gap, w: Math.min(340, w - 24), h: Math.min(430, h - 260) },
    joystick: { x: 16, y: h - 16 - 104, w: 104, h: 104 },
    orbRow: { x: w - gap - orb * 4 - gap * 3, y: h - 16 - orb, w: orb * 4 + gap * 3, h: orb },
  };
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}
