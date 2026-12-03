/**
 * lib/babel/duat-anubis-textures.js — CGI skin for the Army of Anubis (Merlin,
 * Dec 2, 2026: "recreate with cgi, same as the scorpion king himself").
 *
 * House CGI idiom (lib/earth4/creature-textures.js + lib/planet-cgi/textures.js):
 * seeded PRNG + value noise painting THREE.DataTextures — node-safe (no DOM
 * canvas), cached per kind+seed, deterministic so every phone paints the
 * same soldier. Maps are 128x128: enough for a figure ~2.5 units tall on a
 * phone screen.
 *
 * Three kinds, all Duat-only (the shared earth4 module is untouched):
 * - linen: pale woven wrap for the kilt + torso — fine thread grid + slub.
 * - nemes: the headdress stripes — lapis blue + gold bands (painted in RGB;
 *   the map carries the colours, the material stays white — same as the
 *   planet maps, where colour IS the identity).
 * - bronze: dark patina for skin + armour — fbm mottling + fine speckle.
 *
 * Materials built here are transparent (the arena fades enemies in on the
 * rise and out on death — see DuatEnemies EnemyModel, which writes
 * m.opacity every frame). Never dispose a shared material per creature.
 *
 * NOTE on sharing: `anubisMaterialFor` caches materials across soldiers,
 * but the arena writes a PER-SOLDIER opacity every frame (rise fade-in,
 * death fade-out), so DuatEnemies builds its own material instances from
 * the cached MAPS (`anubisMaps`) instead — maps shared, materials
 * per-soldier. Use `anubisMaterialFor` only for static figures that never
 * fade (statues, menu figures).
 */

import * as THREE from 'three';
import { hashString, valueNoise } from '../earth4/creature-textures.js';

export const ANUBIS_TEXTURE_SIZE = 128;

export const ANUBIS_TEXTURE_STYLE = {
  linen: { roughness: 0.85, bumpScale: 0.04 },
  nemes: { roughness: 0.45, bumpScale: 0.03 },
  bronze: { roughness: 0.6, bumpScale: 0.05 },
};

export const ANUBIS_TEXTURE_KINDS = Object.keys(ANUBIS_TEXTURE_STYLE);

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const shade = (v) => Math.round(255 * (0.62 + 0.38 * clamp01(v)));

function fbm(x, y, seed) {
  return (
    valueNoise(x, y, seed) * 0.65 +
    valueNoise(x * 2.13 + 7, y * 2.13 + 3, seed) * 0.35
  );
}

// ── per-kind generators ──────────────────────────────────────────────
// Each returns { r, g, b, bump } for one pixel. u, v in [0,1);
// n.seed is this texture's seed int.

const GENERATORS = {
  linen(u, v, n) {
    // Woven wrap: fine thread grid (warp + weft) + slub noise so the
    // cloth reads woven at play distance, not flat.
    const warp = 0.5 + 0.5 * Math.sin(u * Math.PI * 2 * 64);
    const weft = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 64);
    const weave = warp * 0.5 + weft * 0.5;
    const slub = fbm(u * 14, v * 14, n.seed);
    const l = 0.58 + weave * 0.22 + (slub - 0.5) * 0.2;
    const s = shade(l);
    return { r: s, g: s, b: s, bump: Math.round(255 * (0.3 + weave * 0.55)) };
  },
  nemes(u, v, n) {
    // Headdress stripes: lapis blue + gold bands running diagonally,
    // with a little noise so the bands are cloth, not plastic.
    // u spans the wrap twice (the headdress wraps the head), so the
    // band index uses u*2 + v for the diagonal.
    const band = Math.floor(((u * 2 + v) * 6) % 2 + 2) % 2;
    const wobble = fbm(u * 20, v * 20, n.seed) - 0.5;
    const gold = { r: 201, g: 162, b: 39 };
    const lapis = { r: 26, g: 58, b: 138 };
    const c = band === 0 ? gold : lapis;
    const k = 0.82 + wobble * 0.36;
    const s = Math.round(255 * (0.35 + (1 - Math.abs(wobble)) * 0.4));
    return {
      r: Math.round(c.r * k),
      g: Math.round(c.g * k),
      b: Math.round(c.b * k),
      bump: s,
    };
  },
  bronze(u, v, n) {
    // Dark bronze patina: fbm mottling + fine speckle, darker in the
    // pits so the metal reads aged, not painted.
    const mottling = fbm(u * 9, v * 9, n.seed);
    const speckle = valueNoise(u * 160, v * 160, n.seed);
    const l = 0.5 + (mottling - 0.5) * 0.45 + (speckle - 0.5) * 0.25;
    const s = shade(l);
    return { r: s, g: s, b: s, bump: Math.round(255 * (0.3 + mottling * 0.5)) };
  },
};

const textureCache = new Map(); // `${kind}|${seed}` -> { map, bumpMap, roughness, bumpScale }
const materialCache = new Map(); // `${kind}|${seed}|${colorHex}` -> material
let textureBytes = 0;

export function anubisTextureStats() {
  return {
    textures: textureCache.size,
    materials: materialCache.size,
    // 128x128 RGBA colour + 128x128 single-channel bump, per pair.
    bytes: textureBytes,
  };
}

/**
 * Colour + bump maps for one Anubis texture kind, seeded so the pattern
 * is stable per figure. Unknown kinds fall back to bronze.
 */
export function anubisMaps(kind, seed) {
  const k = ANUBIS_TEXTURE_STYLE[kind] ? kind : 'bronze';
  const key = `${k}|${seed}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const gen = GENERATORS[k];
  const seedInt = hashString(`anubis:${k}:${seed}`);
  const W = ANUBIS_TEXTURE_SIZE;
  const H = ANUBIS_TEXTURE_SIZE;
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
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.DataTexture(bump, W, H, THREE.RedFormat);
  bumpMap.needsUpdate = true;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  const style = ANUBIS_TEXTURE_STYLE[k];
  const out = { map, bumpMap, roughness: style.roughness, bumpScale: style.bumpScale };
  textureCache.set(key, out);
  textureBytes += W * H * 4 + W * H;
  return out;
}

/**
 * A shared MeshStandardMaterial for one (kind, seed, base colour): the
 * pattern maps are shared per kind+seed; the colour is the builder's.
 * Transparent: the arena fades enemies in on the rise and out on death.
 * Materials are shared across soldiers — never disposed per soldier.
 */
export function anubisMaterialFor(kind, seed, baseColor, extra) {
  const k = ANUBIS_TEXTURE_STYLE[kind] ? kind : 'bronze';
  const hex =
    baseColor instanceof THREE.Color
      ? `#${baseColor.getHexString()}`
      : String(baseColor);
  const key = `${k}|${seed}|${hex}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const maps = anubisMaps(k, seed);
  const m = new THREE.MeshStandardMaterial({
    map: maps.map,
    bumpMap: maps.bumpMap,
    bumpScale: maps.bumpScale,
    roughness: maps.roughness,
    transparent: true, // rise fade-in + death fade-out write opacity
    color:
      baseColor instanceof THREE.Color
        ? baseColor.clone()
        : new THREE.Color(baseColor),
    ...(extra || {}),
  });
  m.userData.shared = true;
  materialCache.set(key, m);
  return m;
}
