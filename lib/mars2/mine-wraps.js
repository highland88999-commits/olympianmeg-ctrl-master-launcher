// lib/mars2/mine-wraps.js — procedural resource wraps for Mars 2 mines (Merlin, Dec 5, 2026).
//
// One wrap per mined resource, so a mine reads at a glance: the
// ground ring under a built mine wears the graphic of the resource
// it yields — rust-red ore at the Iron Flats, pale crystal at the
// Silica Dunes, dark slate plates at the Titanium Ridge, pale ice
// at the Ice Cap.
//
//   PROCEDURAL ONLY — no new binary media. The same idiom as the
//   Mars 2 hardware textures (lib/mars2/textures.js): seeded PRNG
//   + value noise painting colour + bump maps as THREE.DataTextures,
//   cached per material, deterministic so every phone paints the
//   same ground. The maps carry their own hues (material colour
//   stays white).
//
//   MIRRORED IN EVERY EDGE: the standing wrap rule —
//   MirroredRepeatWrapping on S and T so the ring tiles seamlessly
//   with no visible seams.
//
//   WHERE IT GOES (with the lava): the lava wrap takes the mine's
//   core structure (silo + drill pad — lib/textures/lava-rock.js),
//   so the resource wrap lives on the plot/ground ring under the
//   built mine AND on the rest of its building parts — the drill
//   mast + drill bit (components/mars2/BuildModeLayer.jsx, Merlin
//   Dec 6 addendum: every building part wears its own mine's
//   resource wrap). The status light + tier pips stay bare lamps:
//   they ARE the working/tier signal. Unbuilt plots keep their
//   blue frames — this wrap only ever dresses a mine that is built.
//
// Maps are 256x256 like the hardware kit. The tint multiplies the
// map (white by default — the maps carry their own hues).

import * as THREE from 'three';
import { hashString, valueNoise } from '../earth4/creature-textures.js';
import { MARS_MINE_MATERIAL_IDS } from '../economy/materials.js';

export const MINE_WRAP_TEXTURE_SIZE = 256;

/** The four mined resources, each with its own wrap. Same list as the economy — no parallel list. */
export const MINE_WRAP_MATERIAL_IDS = MARS_MINE_MATERIAL_IDS;

// Roughness + bump strength per wrap. bumpScale is in texture
// space — tuned by eye; the phone check is the real verdict.
// Ground ring repeat: the plot is 8 m, the texture tiles (2,2),
// so one tile reads ~4 m across — the ore/crystal/ice reads at
// the scale of the mine standing on it, not wallpaper-fine.
export const MINE_WRAP_DEFS = Object.freeze({
  'iron-ore': Object.freeze({ roughness: 0.9, bumpScale: 0.06, metalness: 0.15, repeat: Object.freeze({ x: 2, y: 2 }) }),
  silicon: Object.freeze({ roughness: 0.35, bumpScale: 0.03, metalness: 0.2, repeat: Object.freeze({ x: 2, y: 2 }) }),
  'titanium-ore': Object.freeze({ roughness: 0.45, bumpScale: 0.04, metalness: 0.6, repeat: Object.freeze({ x: 2, y: 2 }) }),
  'water-ice': Object.freeze({ roughness: 0.25, bumpScale: 0.03, metalness: 0.05, repeat: Object.freeze({ x: 2, y: 2 }) }),
});

const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));

function fbm(x, y, seed) {
  return valueNoise(x, y, seed) * 0.65
    + valueNoise(x * 2.13 + 7, y * 2.13 + 3, seed) * 0.35;
}

// Plate seams: a regular grid of dark lines, slightly wobbly so
// they read as cut slabs, not graph paper.
function seamAmount(u, v, cols, rows, seed) {
  const wob = (fbm(u * 3, v * 3, seed) - 0.5) * 0.012;
  const fx = Math.abs(((u + wob) * cols) % 1 - 0.5);
  const fy = Math.abs(((v + wob) * rows) % 1 - 0.5);
  const sx = fx > 0.5 - 0.012 ? 1 : 0;
  const sy = fy > 0.5 - 0.012 ? 1 : 0;
  return Math.max(sx, sy);
}

// ── per-resource generators ──────────────────────────────────────
// Each returns { r, g, b, bump } for one pixel. u, v in [0,1);
// n.seed is this texture's seed int.

const GENERATORS = {
  'iron-ore'(u, v, n) {
    // Rust-red ore ground: dark rust rock, darker veins, bright
    // orange ore nuggets where the high-frequency noise peaks.
    const rock = fbm(u * 6, v * 6, n.seed);
    const vein = fbm(u * 3 + 11, v * 3 + 5, n.seed + 4);
    const nugget = valueNoise(u * 46, v * 46, n.seed + 8);
    const grain = valueNoise(u * 200, v * 200, n.seed);
    let r = 122 + (rock - 0.5) * 52 - (vein < 0.38 ? 34 : 0) + (grain - 0.5) * 18;
    let g = 62 + (rock - 0.5) * 30 - (vein < 0.38 ? 20 : 0) + (grain - 0.5) * 12;
    let b = 38 + (rock - 0.5) * 22 - (vein < 0.38 ? 12 : 0) + (grain - 0.5) * 10;
    if (nugget > 0.74) {
      // A nugget of raw ore: bright rust-orange, metallic glint.
      const hot = (nugget - 0.74) / 0.26;
      r = r * (1 - hot) + 224 * hot;
      g = g * (1 - hot) + 128 * hot;
      b = b * (1 - hot) + 52 * hot;
    }
    const bump = 128 + (rock - 0.5) * 52 + (nugget > 0.74 ? 44 : 0) - (vein < 0.38 ? 26 : 0);
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b), bump: clamp255(bump) };
  },

  silicon(u, v, n) {
    // Pale crystalline ground: light grey-white facets stepping
    // in brightness, with cold blue glints where the noise peaks.
    const facet = Math.floor(fbm(u * 7, v * 7, n.seed + 2) * 5) / 5;
    const glint = valueNoise(u * 60, v * 60, n.seed + 6);
    const grain = valueNoise(u * 180, v * 180, n.seed);
    let r = 196 + facet * 42 + (grain - 0.5) * 12;
    let g = 206 + facet * 40 + (grain - 0.5) * 12;
    let b = 218 + facet * 36 + (grain - 0.5) * 12;
    if (glint > 0.82) {
      const cold = (glint - 0.82) / 0.18;
      r = r * (1 - cold) + 168 * cold;
      g = g * (1 - cold) + 214 * cold;
      b = b * (1 - cold) + 255 * cold;
    }
    const bump = 128 + (facet - 0.4) * 90 + (glint > 0.82 ? 40 : 0);
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b), bump: clamp255(bump) };
  },

  'titanium-ore'(u, v, n) {
    // Dark slate plates: blue-grey slabs with cut seams, each slab
    // a slightly different shade, pale metallic edges on the seams.
    const seam = seamAmount(u, v, 5, 3, n.seed);
    const slab = valueNoise(Math.floor(u * 5) + 0.5, Math.floor(v * 3) + 0.5, n.seed + 3);
    const grain = valueNoise(u * 190, v * 190, n.seed);
    let r = 62 + slab * 34 - seam * 22 + (grain - 0.5) * 12;
    let g = 72 + slab * 36 - seam * 24 + (grain - 0.5) * 12;
    let b = 94 + slab * 42 - seam * 26 + (grain - 0.5) * 12;
    if (seam) {
      // The cut edge catches the light: a pale metallic line.
      r += 52; g += 56; b += 64;
    }
    const bump = 128 + (slab - 0.5) * 40 - seam * 44 + (grain - 0.5) * 20;
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b), bump: clamp255(bump) };
  },

  'water-ice'(u, v, n) {
    // Pale ice ground: blue-white ice with white crack lines
    // (ridged noise) and sparkle glints where the cracks cross.
    const ice = fbm(u * 5, v * 5, n.seed);
    const ridge = 1 - Math.abs(2 * fbm(u * 9 + 4, v * 9 + 9, n.seed + 5) - 1);
    const sparkle = valueNoise(u * 70, v * 70, n.seed + 7);
    const grain = valueNoise(u * 200, v * 200, n.seed);
    let r = 148 + (ice - 0.5) * 36 + (grain - 0.5) * 14 + (ridge > 0.93 ? 90 : 0);
    let g = 200 + (ice - 0.5) * 30 + (grain - 0.5) * 12 + (ridge > 0.93 ? 48 : 0);
    let b = 236 + (ice - 0.5) * 18 + (grain - 0.5) * 10 + (ridge > 0.93 ? 18 : 0);
    if (sparkle > 0.86 && ridge > 0.9) {
      r = 255; g = 255; b = 255;
    }
    const bump = 128 + (ice - 0.5) * 30 + (ridge > 0.93 ? 52 : 0);
    return { r: clamp255(r), g: clamp255(g), b: clamp255(b), bump: clamp255(bump) };
  },
};

// ── caches ─────────────────────────────────────────────────────────

const textureCache = new Map(); // materialId -> { map, bumpMap, roughness, bumpScale, metalness }
const materialCache = new Map(); // materialId -> material
let textureBytes = 0;

export function mineWrapStats() {
  return { textures: textureCache.size, materials: materialCache.size, bytes: textureBytes };
}

/**
 * One pixel of one resource wrap — pure and deterministic, so
 * tests can pin the palette without a renderer. Unknown ids fall
 * back to iron-ore, like the hardware kit falls back to hullGrey.
 */
export function mineWrapPixel(materialId, u, v) {
  const id = GENERATORS[materialId] ? materialId : 'iron-ore';
  const n = { seed: hashString(`mars2-mine-wrap:${id}`) };
  return GENERATORS[id](u, v, n);
}

/**
 * Colour + bump maps for one resource wrap, seeded so the pattern
 * is stable per world. Unknown ids fall back to iron-ore.
 */
export function mineWrapMaps(materialId) {
  const id = GENERATORS[materialId] ? materialId : 'iron-ore';
  if (textureCache.has(id)) return textureCache.get(id);
  const gen = GENERATORS[id];
  const seedInt = hashString(`mars2-mine-wrap:${id}`);
  const W = MINE_WRAP_TEXTURE_SIZE;
  const H = MINE_WRAP_TEXTURE_SIZE;
  const color = new Uint8Array(W * H * 4);
  const bump = new Uint8Array(W * H);
  const n = { seed: seedInt };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const v = y / H;
      const px = gen(u, v, n);
      const i = (y * W + x) * 4;
      color[i] = px.r;
      color[i + 1] = px.g;
      color[i + 2] = px.b;
      color[i + 3] = 255;
      bump[y * W + x] = Math.max(0, Math.min(255, px.bump));
    }
  }
  const map = new THREE.DataTexture(color, W, H, THREE.RGBAFormat);
  map.needsUpdate = true;
  map.wrapS = THREE.MirroredRepeatWrapping;
  map.wrapT = THREE.MirroredRepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const def = MINE_WRAP_DEFS[id];
  map.repeat.set(def.repeat.x, def.repeat.y);
  const bumpMap = new THREE.DataTexture(bump, W, H, THREE.RedFormat);
  bumpMap.needsUpdate = true;
  bumpMap.wrapS = THREE.MirroredRepeatWrapping;
  bumpMap.wrapT = THREE.MirroredRepeatWrapping;
  bumpMap.repeat.set(def.repeat.x, def.repeat.y);
  const out = { map, bumpMap, roughness: def.roughness, bumpScale: def.bumpScale, metalness: def.metalness };
  textureCache.set(id, out);
  textureBytes += W * H * 4 + W * H;
  return out;
}

/**
 * A shared MeshStandardMaterial for one resource wrap: the
 * pattern maps are shared per material id, the colour stays
 * white — the maps carry their own hues. Shared materials are
 * never disposed by callers.
 */
export function materialForMineWrap(materialId) {
  const id = GENERATORS[materialId] ? materialId : 'iron-ore';
  if (materialCache.has(id)) return materialCache.get(id);
  const maps = mineWrapMaps(id);
  const m = new THREE.MeshStandardMaterial({
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: maps.bumpScale,
    roughness: maps.roughness,
    metalness: maps.metalness,
    color: new THREE.Color('#ffffff'),
  });
  m.userData.shared = true;
  materialCache.set(id, m);
  return m;
}
