// lib/sports/cgi.js — procedural CGI surfaces for the Olympus sports games.
//
// Seeded PRNG + THREE.DataTexture colour/bump maps, exactly the Earth 4
// creature-textures pattern: pure JS, no DOM canvas, no Tripo, no paid
// assets, so the node test suite can build every texture. The same seed
// always wears the same coat; maps are cached per (kind, seed) by the
// caller-facing builders below.
//
// Used by soccer, hockey, basketball and volleyball pages for:
// players (jersey weave + idle breathing), ball/puck (panelled leather,
// spin), field/court/ice/sand (grain, scratches, planks, mow stripes)
// and the environment (crowd speckle, netting).
//
// RENDER ONLY: nothing here touches game rules, controls or scoring.

import * as THREE from 'three';

export const CGI_TEXTURE_SIZE = 128;

// Deterministic PRNG (mulberry32) — same seed, same surface, every load.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Smooth value noise over a seeded grid — cheap grain for ice/sand/wood.
export function valueNoise2D(seed, cols, rows) {
  const rng = mulberry32(seed);
  const grid = new Float32Array((cols + 1) * (rows + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rng();
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    // x, y in 0..1
    const gx = x * cols;
    const gy = y * rows;
    const x0 = Math.min(Math.floor(gx), cols - 1);
    const y0 = Math.min(Math.floor(gy), rows - 1);
    const fx = smooth(gx - x0);
    const fy = smooth(gy - y0);
    const a = grid[y0 * (cols + 1) + x0];
    const b = grid[y0 * (cols + 1) + x0 + 1];
    const c = grid[(y0 + 1) * (cols + 1) + x0];
    const d = grid[(y0 + 1) * (cols + 1) + x0 + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

// Core builder: paint(x, y, u, v, rng, noise) returns [r, g, b, bump]
// (bump 0..255). Returns { map, bumpMap } DataTextures, RepeatWrapping.
function buildMaps(size, seed, paint) {
  const color = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size);
  const rng = mulberry32(seed);
  const noise = valueNoise2D(seed ^ 0x9e3779b9, 8, 8);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const [r, g, b, h] = paint(x, y, x / size, y / size, rng, noise);
      color[i * 4] = clamp255(r);
      color[i * 4 + 1] = clamp255(g);
      color[i * 4 + 2] = clamp255(b);
      color[i * 4 + 3] = 255;
      bump[i] = clamp255(h);
    }
  }
  const map = new THREE.DataTexture(color, size, size, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  // Mipmaps (Nov 29, 2026 — Omega Olympia's): DataTexture defaults to
  // NearestFilter with no mipmaps, so every speckled coat (crowd, lava,
  // grass, stone) minified into TV static at distance — the stands read
  // as a full-width noise band from the spawn. Sizes here are 128/256
  // (power-of-two), so real mipmaps apply; distant coats now blend to
  // their average tone instead of aliasing. Same for the bump map.
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  const bumpMap = new THREE.DataTexture(bump, size, size, THREE.RedFormat);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.generateMipmaps = true;
  bumpMap.minFilter = THREE.LinearMipmapLinearFilter;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

// Grass: mown stripes baked in (8 bands along v) + blade speckle.
// Base green matches the shipped pitch (#2d8a2d / #359535).
export function grassMaps(seed = 0x5a0cc4) {
  const stripes = 8;
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const stripe = Math.floor(v * stripes) % 2 === 0 ? 1.0 : 1.14;
    const n = noise(u, v);
    const blade = 0.9 + rng() * 0.2 + (n - 0.5) * 0.16;
    const f = stripe * blade;
    return [45 * f, 138 * f, 45 * f, 90 + (n - 0.5) * 90 + rng() * 40];
  });
}

// Ice: pale blue-white with skate scratches (long faint arcs) + scuff.
// Scratches are drawn as a second pass: pixels near a seeded arc darken.
export function iceMaps(seed = 0x1ce5) {
  const rng = mulberry32(seed ^ 0x51);
  const arcs = [];
  for (let i = 0; i < 46; i++) {
    arcs.push({
      x: rng() * 128, y: rng() * 128,
      a: rng() * Math.PI * 2, len: 12 + rng() * 42,
      dark: rng() < 0.6,
    });
  }
  return buildMaps(256, seed, (x, y, u, v, r2, noise) => {
    const n = noise(u, v);
    let f = 0.94 + (n - 0.5) * 0.1 + (r2() - 0.5) * 0.06;
    let scratch = 0;
    const px = x % 128;
    const py = y % 128;
    for (const arc of arcs) {
      const dx = px - arc.x;
      const dy = py - arc.y;
      const along = dx * Math.cos(arc.a) + dy * Math.sin(arc.a);
      const across = Math.abs(-dx * Math.sin(arc.a) + dy * Math.cos(arc.a));
      if (along > 0 && along < arc.len && across < 0.9) {
        scratch = arc.dark ? -0.1 : 0.06;
        break;
      }
    }
    f += scratch;
    return [219 * f, 234 * f, 254 * f, 128 + (n - 0.5) * 60 + scratch * 400];
  });
}

// Sand: warm grain + wind ripples running across v.
export function sandMaps(seed = 0x5a4d) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const ripple = Math.sin(v * Math.PI * 2 * 6 + n * 3) * 0.05;
    const f = 0.9 + (n - 0.5) * 0.14 + (rng() - 0.5) * 0.12 + ripple;
    return [232 * f, 213 * f, 163 * f, 110 + (n - 0.5) * 90 + rng() * 50];
  });
}

// Wood court: planks along u with per-plank tone, grain streaks, seams.
export function woodMaps(seed = 0xc0e77) {
  const plankH = 16; // px per plank at 256
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const plank = Math.floor(y / plankH);
    const tone = 0.88 + ((plank * 2654435761) % 100) / 100 * 0.24;
    const grain = Math.sin(x * 0.35 + noise(u, v) * 6) * 0.05;
    const seam = y % plankH < 1 ? 0.55 : 1.0;
    const f = tone * seam + grain;
    return [146 * f, 96 * f, 52 * f, 100 + (noise(u, v) - 0.5) * 70];
  });
}

// Crowd: plain dark stand base — NO coloured dots.
// Hockey Round 5 (corrected twice): the first fix muted the dots and
// removed the row term, but the "coloured tile patchwork" persisted,
// because the goal-line follow cam hovers ~0.5 m above the end stands'
// top surface — at that distance EVERY texel magnifies into a giant flat
// block, muted or not. Any coloured texel tiles when magnified; a plain
// dark stand cannot tile at any distance or angle. The 3D crowd figures
// on the stand tops (makeCrowd, denser + muted in hockey) carry the
// crowd colour and the wave; the stands are just a dark backdrop.
export function crowdMaps(seed = 0xc0d) {
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    return [10 + n * 14, 16 + n * 14, 32 + n * 18, 90];
  });
}

// Bright crowd speckle for the Omega complex's stands ONLY (Soccer
// Round fix, Nov 30, 2026). The shared crowdMaps is near-black by
// design (mean ~27, pinned < 60 by the hockey round-5 test) and from
// the stone path the stands read as a black void. A colour multiplier
// alone cannot fix it: the scene's dim lighting + the sRGB round-trip
// compress a 3.5x multiplier to ~2.5x in the render, and even a white
// texture would only read as dark grey — the stands' outer faces catch
// almost no light (moon high south-east, lava point lights negligible
// at 23 m with 1/r^2 falloff). So the complex's stands wear this
// brighter speckle (mean ~133) plus the warm south fill light
// (OMEGA_STAND_FILL_* in omega.js). The shared crowdMaps is untouched
// — hockey/soccer/kombat keep their dark stands.
export function brightCrowdMaps(seed = 0xc0d) {
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    return [88 + n * 70, 98 + n * 70, 118 + n * 70, 90];
  });
}

// Netting: white woven grid on transparency (RGBA alpha channel).
// Use with transparent: true, side: DoubleSide.
export function netTexture(size = 128, cell = 10) {
  const color = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const onLine = x % cell < 1 || y % cell < 1;
      color[i * 4] = 245;
      color[i * 4 + 1] = 245;
      color[i * 4 + 2] = 245;
      color[i * 4 + 3] = onLine ? 235 : 0;
    }
  }
  const tex = new THREE.DataTexture(color, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

// Soccer ball: white leather, faint panel shading + dark pentagon patches.
export function soccerBallMaps(seed = 0xba11) {
  const rng = mulberry32(seed);
  const patches = [];
  for (let i = 0; i < 10; i++) {
    patches.push({ u: rng(), v: rng(), r: 0.07 + rng() * 0.05 });
  }
  return buildMaps(128, seed, (x, y, u, v, r2, noise) => {
    let dark = 0;
    for (const p of patches) {
      let du = Math.abs(u - p.u);
      du = Math.min(du, 1 - du);
      const dv = v - p.v;
      const d = Math.hypot(du, dv);
      if (d < p.r) dark = Math.max(dark, 1 - d / p.r);
    }
    const n = noise(u, v);
    const f = 0.94 + (n - 0.5) * 0.08;
    const base = 245 * f;
    const k = dark * 0.85;
    return [base * (1 - k) + 30 * k, base * (1 - k) + 41 * k, base * (1 - k) + 59 * k, 120 + (n - 0.5) * 50];
  });
}

// Volleyball: white with wavy blue / yellow / red panels.
export function volleyballMaps(seed = 0xb011) {
  const panels = ['#2563eb', '#facc15', '#ef4444'];
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const wobble = Math.sin(v * Math.PI * 2 * 2 + noise(u, v) * 2) * 0.06;
    const band = Math.floor(((u + wobble) % 1 + 1) % 1 * 3);
    const n = noise(u, v);
    if (band === 0 && ((u + wobble) % 1 + 1) % 1 < 0.12) {
      // white seam between panels
      return [245, 245, 245, 120];
    }
    const hex = panels[band % 3];
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const f = 0.92 + (n - 0.5) * 0.1;
    // one in three bands stays white for the classic look
    if (band === 2) return [242 * f, 242 * f, 240 * f, 120 + (n - 0.5) * 40];
    return [r * f, g * f, b * f, 120 + (n - 0.5) * 40];
  });
}

// Basketball: pebbled orange leather + black channel seams (the classic
// vertical / horizontal / curved side seams).
export function basketballMaps(seed = 0xba5e) {
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const pebble = (rng() - 0.5) * 0.14 + (noise(u, v) - 0.5) * 0.1;
    const seam = (t) => Math.exp(-((t * t) / 0.0004));
    let s = 0;
    s = Math.max(s, seam(u - 0.5), seam(v - 0.5));
    // curved side seams: arcs centred off-canvas
    const dLeft = Math.abs(Math.hypot(u - 0, v - 0.5) - 0.42);
    const dRight = Math.abs(Math.hypot(u - 1, v - 0.5) - 0.42);
    s = Math.max(s, seam(dLeft), seam(dRight));
    const f = 1 + pebble;
    const k = Math.min(1, s);
    const r = 226 * f;
    const g = 105 * f;
    const b = 30 * f;
    return [r * (1 - k) + 26 * k, g * (1 - k) + 13 * k, b * (1 - k) + 5 * k, 150 + pebble * 300];
  });
}

// Jersey fabric: team colour with a fine weave (±5% checker) so the
// flat solid jerseys read as cloth under the lights.
export function jerseyMaps(seed, baseHex) {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const weave = ((x + y) % 2 === 0 ? 1.04 : 0.96) + (noise(u, v) - 0.5) * 0.06;
    return [r0 * weave, g0 * weave, b0 * weave, 130];
  });
}

// Idle life: breathing scale + sway tilt for a player group standing
// still. phase is per-player (seeded from the player id); t is seconds.
export function breathScale(t, phase) {
  return 1 + 0.016 * Math.sin(t * 1.5 + phase);
}

export function breathTilt(t, phase) {
  return 0.02 * Math.sin(t * 1.1 + phase);
}

// Cheap per-player phase from any id string — stable across frames.
export function phaseFor(id) {
  return (hashString(String(id)) % 628) / 100;
}

// Shared cache: one texture pair per (kind, seed) — never per player.
const cache = new Map();
export function cachedMaps(kind, seed, builder) {
  const key = `${kind}:${seed}`;
  if (!cache.has(key)) cache.set(key, builder(seed));
  return cache.get(key);
}

// ===========================================================================
// Racket games + dodgeball (tennis, table-tennis, dodgeball, air-hockey
// support) — appended 2026-11-14, same DataTexture pattern as above.
// ===========================================================================

// Blue hardcourt: speckle + faint pale wear patches where play wears it.
export function hardcourtMaps(seed = 0xc0d7) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const wear = Math.sin(u * Math.PI * 2 * 2 + n * 4) * Math.sin(v * Math.PI * 2 * 3 + n * 3);
    const f = 0.94 + (n - 0.5) * 0.12 + (rng() - 0.5) * 0.08 + Math.max(0, wear) * 0.08;
    return [59 * f, 130 * f, 196 * f, 120 + (n - 0.5) * 60 + rng() * 30];
  });
}

// Green surround: darker mow stripes + speckle (the apron around the blue).
export function surroundMaps(seed = 0x5e1d) {
  const stripes = 8;
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const stripe = Math.floor(v * stripes) % 2 === 0 ? 1.0 : 1.16;
    const n = noise(u, v);
    const f = stripe * (0.9 + (n - 0.5) * 0.14 + (rng() - 0.5) * 0.1);
    return [45 * f, 106 * f, 45 * f, 100 + (n - 0.5) * 70 + rng() * 30];
  });
}

// Table-tennis table top: matte competition blue, fine grain, centre sheen.
export function tableTopMaps(seed = 0x7a81e) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const sheen = 1 + 0.05 * Math.sin(u * Math.PI);
    const f = (0.94 + (n - 0.5) * 0.08 + (rng() - 0.5) * 0.05) * sheen;
    return [29 * f, 78 * f, 216 * f, 110 + (n - 0.5) * 50];
  });
}

// Wall pads / hall panels: base colour, per-panel tone, dark seams.
export function panelMaps(seed = 0x9a1e, baseHex = '#334155') {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const col = Math.floor(u * 6);
    const row = Math.floor(v * 2);
    const tone = 0.92 + ((col * 7 + row * 13) % 10) / 100 * 1.6;
    const seam = (x % 43 < 2 || y % 128 < 2) ? 0.5 : 1.0;
    const n = noise(u, v);
    const f = tone * seam * (0.96 + (n - 0.5) * 0.08);
    return [r0 * f, g0 * f, b0 * f, 110 + (n - 0.5) * 50];
  });
}

// Tennis ball felt: optic yellow-green fibre + two white curved seams.
export function tennisBallMaps(seed = 0x7e44a) {
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const f = 0.92 + (n - 0.5) * 0.12 + (rng() - 0.5) * 0.12;
    // Two seam curves sweeping across the wrap (classic ball seam).
    const s1 = Math.abs(v - (0.5 + 0.32 * Math.sin(u * Math.PI * 2)));
    const s2 = Math.abs(v - (0.5 - 0.32 * Math.sin(u * Math.PI * 2)));
    const seam = Math.min(s1, s2);
    const k = seam < 0.035 ? 1 - seam / 0.035 : 0;
    const r = 204 * f;
    const g = 255 * f;
    const b = 0 * f;
    return [r * (1 - k) + 248 * k, g * (1 - k) + 250 * k, b * (1 - k) + 250 * k, 150 + (n - 0.5) * 60];
  });
}

// Table-tennis ball: white celluloid, faint equator seam, speckle.
export function tableBallMaps(seed = 0x7a1e) {
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const f = 0.95 + (n - 0.5) * 0.06 + (rng() - 0.5) * 0.05;
    const seam = Math.abs(v - 0.5) < 0.012 ? 0.5 : 0;
    const base = 248 * f;
    return [base * (1 - seam) + 148 * seam, base * (1 - seam) + 163 * seam, base * (1 - seam) + 184 * seam, 120];
  });
}

// Foam dodgeball: off-white with red / blue / amber panel wedges + seams.
export function dodgeballMaps(seed = 0xd06e) {
  const panels = [[239, 68, 68], [59, 130, 246], [245, 158, 11]];
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const wedge = Math.floor(((u * 6) % 6 + 6) % 6);
    const panel = panels[wedge % 3];
    const seam = Math.abs(((u * 6) % 1 + 1) % 1 - 0.5) > 0.47 ? 0.45 : 0;
    const f = 0.9 + (n - 0.5) * 0.1 + (rng() - 0.5) * 0.08;
    const base = 241 * f;
    // Panels tint the foam; seams darken it.
    const k = 0.55;
    const r = base * (1 - k) + panel[0] * k * f;
    const g = base * (1 - k) + panel[1] * k * f;
    const b = base * (1 - k) + panel[2] * k * f;
    return [r * (1 - seam) + 15 * seam, g * (1 - seam) + 23 * seam, b * (1 - seam) + 42 * seam, 150 + (n - 0.5) * 60];
  });
}

// Paddle rubber face: base colour, pimple dots, speckle.
export function paddleFaceMaps(seed = 0x9a1d, baseHex = '#dc2626') {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const pip = (x % 8 < 3 && y % 8 < 3) ? 1.18 : 1.0;
    const n = noise(u, v);
    const f = pip * (0.94 + (n - 0.5) * 0.08);
    return [r0 * f, g0 * f, b0 * f, 150 + (n - 0.5) * 50];
  });
}

// ---------------------------------------------------------------------------
// Per-frame life (pure — node-testable with a fake { rotation } mesh)
// ---------------------------------------------------------------------------
// Roll a ball mesh from its ground-plane velocity (spin you can see).
export function rollBall(mesh, vx, vz, dt) {
  mesh.rotation.x += vz * dt * 2.2;
  mesh.rotation.z -= vx * dt * 2.2;
}

// Squash factor for a ball near the ground: 1 in the air, ~0.65 on impact.
export function squashY(y, threshold = 0.35) {
  if (y >= threshold) return 1;
  return 0.65 + 0.35 * (y / threshold);
}

// ---------------------------------------------------------------------------
// Environment builders (THREE only, no DOM — safe in node with a Scene)
// ---------------------------------------------------------------------------
// Radial white glow texture (cloud puffs, light glows, contact shadows).
export function radialGlowTexture(size = 64) {
  const color = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const d = Math.hypot(dx, dy) * 2; // 0 centre → 1 edge
      const a = d >= 1 ? 0 : Math.round(255 * (1 - d) * (1 - d * 0.4));
      const i = (y * size + x) * 4;
      color[i] = 255;
      color[i + 1] = 255;
      color[i + 2] = 255;
      color[i + 3] = a;
    }
  }
  const tex = new THREE.DataTexture(color, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Gradient sky dome (Earth 4 buildSky method): vertex-coloured sphere.
export function skyDome(scene, radius = 180) {
  const geo = new THREE.SphereGeometry(radius, 24, 12);
  const top = new THREE.Color(0x2e7cd6);
  const mid = new THREE.Color(0x8ec8ee);
  const hor = new THREE.Color(0xd8f0f7);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / radius;
    if (y > 0.25) tmp.lerpColors(mid, top, Math.min(1, (y - 0.25) / 0.75));
    else tmp.lerpColors(hor, mid, Math.max(0, Math.min(1, (y + 0.08) / 0.33)));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  scene.add(mesh);
  return mesh;
}

// Drifting cloud sprites. Returns { update(t, dt) }.
export function makeClouds(scene, seed, { count = 8, spread = 90, yMin = 28, yMax = 48 } = {}) {
  const rng = mulberry32(seed);
  const tex = radialGlowTexture();
  const clouds = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.5 + rng() * 0.3, depthWrite: false,
    });
    const s = new THREE.Sprite(mat);
    const w = 18 + rng() * 22;
    s.scale.set(w, w * 0.38, 1);
    s.position.set((rng() - 0.5) * spread * 2, yMin + rng() * (yMax - yMin), (rng() - 0.5) * spread * 2);
    s.userData.v = 0.6 + rng() * 1.2;
    scene.add(s);
    clouds.push(s);
  }
  return {
    update(t, dt) {
      void t;
      for (const c of clouds) {
        c.position.x += c.userData.v * dt;
        if (c.position.x > spread) c.position.x = -spread;
      }
    },
  };
}

// Floodlight poles: pole + head + emissive bulbs + glow sprite. Visual only.
export function makeFloodlights(scene, positions, height = 12) {
  const tex = radialGlowTexture();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fefce8' });
  for (const [x, z] of positions) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, height, 8), poleMat);
    pole.position.set(x, height / 2, z);
    scene.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 0.25), headMat);
    head.position.set(x, height + 0.4, z);
    head.lookAt(0, 1, 0);
    scene.add(head);
    for (let b = 0; b < 3; b++) {
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), bulbMat);
      bulb.position.set(x + (b - 1) * 0.45, height + 0.4, z);
      bulb.lookAt(0, 1, 0);
      scene.add(bulb);
    }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, color: 0xfff7cc, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    glow.scale.set(5, 5, 1);
    glow.position.set(x, height + 0.4, z);
    scene.add(glow);
  }
}

// Stadium wave (Hockey Round 2, order 10): how high a crowd figure jumps
// for a goal. `angle` is the figure's angle around the arena centre
// (atan2(z, x)); the wavefront starts at angle 0 when the wave starts and
// sweeps one full lap in `lapSeconds`. Only the ~30° band at the front is
// up at any moment, so the wave visibly travels around the arena. Pure,
// node-tested. Returns 0 before the wave starts and after the lap ends.
export function crowdWaveLift(angle, t, waveStart, { lapSeconds = 2.5, lift = 0.45 } = {}) {
  if (waveStart == null || t < waveStart) return 0;
  const elapsed = t - waveStart;
  if (elapsed > lapSeconds) return 0;
  const front = (elapsed / lapSeconds) * Math.PI * 2; // wavefront angle, 0 → 2π
  let d = angle - front;
  d = Math.atan2(Math.sin(d), Math.cos(d)); // wrap to [-π, π]
  const band = Math.PI / 6; // ~30° of seats up at once
  if (Math.abs(d) > band) return 0;
  const k = Math.cos((d / band) * (Math.PI / 2));
  return lift * k * k;
}

// Seated crowd: two InstancedMeshes (bodies + heads), seeded shirt/skin
// colours, per-instance bob + lean. spots: [[x, y, z], ...] (y = seat height).
// Returns { group, update(t), startWave(t) } — startWave kicks off a
// stadium wave (see crowdWaveLift) that travels around the arena once.
export function makeCrowd(scene, { seed = 1, spots = [], palette = ['#ef4444', '#3b82f6', '#f59e0b', '#22c55e', '#a855f7', '#f8fafc'], seated = false, seatMat = null } = {}) {
  const rng = mulberry32(seed);
  const count = spots.length;
  const group = new THREE.Group();
  scene.add(group);
  if (count === 0) return { group, update() {}, startWave() {} };
  const bodyGeo = new THREE.CapsuleGeometry(0.22, 0.55, 3, 8);
  const headGeo = new THREE.SphereGeometry(0.16, 10, 8);
  const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), count);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), count);
  // Seated crowd (Merlin, Dec 16 — soccer): the capsules used to stand
  // on the stand tops. Seated figures get a seat shell, horizontal
  // thighs toward the pitch and shins dropping to the row below.
  // Opt-in per realm; soccer, tennis and table-tennis all seated
  // (Merlin, Dec 16). seatMat lets a realm wrap the seat shells.
  const thighGeo = new THREE.CapsuleGeometry(0.11, 0.34, 3, 8);
  const shinGeo = new THREE.CapsuleGeometry(0.09, 0.32, 3, 8);
  const seatGeo = new THREE.BoxGeometry(0.62, 0.5, 0.14);
  const thighs = seated ? new THREE.InstancedMesh(thighGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), count * 2) : null;
  const shins = seated ? new THREE.InstancedMesh(shinGeo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), count * 2) : null;
  const seats = seated ? new THREE.InstancedMesh(seatGeo, seatMat || new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 }), count) : null;
  const facingOf = (x, z, yaw) => (Number.isFinite(yaw) ? yaw : Math.atan2(-x, -z));
  const placeSeated = (i, x, y, z, yaw, bob) => {
    const fx = Math.sin(yaw); const fz = Math.cos(yaw);
    const rx = fz; const rz = -fx;
    // Seat back behind the figure.
    dummy.position.set(x - fx * 0.3, y + 0.28 + bob * 0.3, z - fz * 0.3);
    dummy.rotation.set(-0.12, yaw, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    seats.setMatrixAt(i, dummy.matrix);
    for (const side of [-1, 1]) {
      const idx = i * 2 + (side < 0 ? 0 : 1);
      // Thigh: horizontal, knee toward the pitch.
      dummy.position.set(x + rx * side * 0.16 + fx * 0.24, y + 0.08 + bob, z + rz * side * 0.16 + fz * 0.24);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.rotateY(yaw);
      dummy.updateMatrix();
      thighs.setMatrixAt(idx, dummy.matrix);
      // Shin: drops from the knee to the row below.
      dummy.position.set(x + rx * side * 0.16 + fx * 0.48, y - 0.22 + bob, z + rz * side * 0.16 + fz * 0.48);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      shins.setMatrixAt(idx, dummy.matrix);
    }
  };
  const skinTones = ['#d9a066', '#b07a4a', '#e8b98a', '#8a5a33'];
  const dummy = new THREE.Object3D();
  const phases = [];
  const speeds = [];
  const angles = []; // angle around the arena centre, for the wave
  let waveStart = null;
  for (let i = 0; i < count; i++) {
    const [x, y, z, yaw] = spots[i];
    const bodyY = seated ? y + 0.42 : y + 0.55;
    const headY = seated ? y + 0.98 : y + 1.12;
    dummy.position.set(x, bodyY, z);
    dummy.rotation.set(seated ? -0.08 : 0, seated ? facingOf(x, z, yaw) : 0, 0);
    dummy.scale.set(1, seated ? 0.82 : 1, 1);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    dummy.position.y = headY;
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    const shirt = new THREE.Color(palette[Math.floor(rng() * palette.length)]);
    bodies.setColorAt(i, shirt);
    heads.setColorAt(i, new THREE.Color(skinTones[Math.floor(rng() * skinTones.length)]));
    if (seated) {
      placeSeated(i, x, y, z, facingOf(x, z, yaw), 0);
      const pants = new THREE.Color('#1e293b');
      thighs.setColorAt(i * 2, pants); thighs.setColorAt(i * 2 + 1, pants);
      shins.setColorAt(i * 2, shirt); shins.setColorAt(i * 2 + 1, shirt);
    }
    phases.push(rng() * Math.PI * 2);
    speeds.push(1.6 + rng() * 1.4);
    angles.push(Math.atan2(z, x));
  }
  bodies.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  group.add(bodies, heads);
  if (seated) {
    for (const m of [thighs, shins, seats]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      group.add(m);
    }
  }
  return {
    group,
    startWave(t) {
      waveStart = t;
    },
    update(t) {
      for (let i = 0; i < count; i++) {
        const [x, y, z, yaw] = spots[i];
        const bob = Math.abs(Math.sin(t * speeds[i] + phases[i])) * 0.07
          + crowdWaveLift(angles[i], t, waveStart);
        const lean = Math.sin(t * 0.9 + phases[i]) * 0.05;
        const bodyY = seated ? y + 0.42 : y + 0.55;
        const headY = seated ? y + 0.98 : y + 1.12;
        dummy.position.set(x, bodyY + bob, z);
        dummy.rotation.set(lean + (seated ? -0.08 : 0), seated ? facingOf(x, z, yaw) : 0, 0);
        dummy.scale.set(1, seated ? 0.82 : 1, 1);
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        dummy.position.y = headY + bob;
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);
        if (seated) placeSeated(i, x, y, z, facingOf(x, z, yaw), bob);
      }
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      if (seated) {
        thighs.instanceMatrix.needsUpdate = true;
        shins.instanceMatrix.needsUpdate = true;
        seats.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// Flat dark contact shadow disc that follows a player/ball.
export function makeContactShadow(radius = 0.6, opacity = 0.32) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: radialGlowTexture(), color: 0x000000, transparent: true, opacity, depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

// ---------------------------------------------------------------------------
// Sports-complex hub surfaces (2026-11-28, CGI sweep wave 1) — same
// DataTexture pattern as above. The hub page (app/sports-complex/page.jsx)
// was the last fully flat-colour sports scene: flat grass plaza, flat
// terracotta track, flat gold trophy, flat tori portals, flat night sky.
// These builders give every hero piece a seeded textured coat; no GLB
// trophy exists in public/models/sports/ (players only), so the trophy
// stays procedural but wears brushed-gold + stone maps and real handles.
// RENDER ONLY: nothing here touches portals, hitboxes or controls.
// ---------------------------------------------------------------------------

// Running track: terracotta with lane wear, speckle and a pale edge line
// baked along u (the page repeats it around the ring).
export function trackMaps(seed = 0x7a4a1) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const laneWear = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 5 + n * 2);
    const f = 0.92 + (n - 0.5) * 0.14 + (rng() - 0.5) * 0.08 + laneWear * 0.04;
    return [168 * f, 58 * f, 42 * f, 120 + (n - 0.5) * 70 + rng() * 40];
  });
}

// Cut-stone pavers: grey blocks with per-block tone, dark seams, speckle.
// Trophy plinth, portal pedestals, stand bases.

// Lava: dark cooling crust with glowing crack veins (Omega Olympia's,
// Merlin, Nov 29, 2026). The crust reads near-black basalt; where the
// fine noise crosses a narrow band the cracks glow bright orange-red.
// Same builder pattern as the other maps (deterministic per seed).
export function lavaMaps(seed = 0x1a7a) {
  // A second noise field for the crack veins (valueNoise2D only takes
  // u,v in [0,1] — scaling the inputs out of range returns garbage).
  const crackNoise = valueNoise2D(seed ^ 0x51ab, 8, 8);
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const n = noise(u, v);
    const n2 = crackNoise(u, v);
    // Crack veins: the crack field near its middle value.
    const crack = Math.abs(n2 - 0.5);
    const glow = crack < 0.08 ? 1 : crack < 0.16 ? 0.45 : 0;
    const crust = 14 + n * 22 + rng() * 8;
    const r = crust + glow * 235;
    const g = crust * 0.7 + glow * 90;
    const b = crust * 0.5 + glow * 8;
    const h = 100 + (n - 0.5) * 80 + glow * 120;
    return [r, g, b, h];
  });
}

export function stoneMaps(seed = 0x5704e) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const bx = Math.floor(u * 4);
    const by = Math.floor(v * 4);
    const tone = 0.86 + (((bx * 7 + by * 13) % 10) / 100) * 2.8;
    const seam = (x % 64 < 2 || y % 64 < 2) ? 0.55 : 1.0;
    const n = noise(u, v);
    const f = tone * seam * (0.95 + (n - 0.5) * 0.1);
    return [148 * f, 148 * f, 156 * f, 130 + (n - 0.5) * 70 + rng() * 30];
  });
}

// Brushed metal: vertical streaks + speckle over a base colour (steel
// floodlight poles/heads, trophy stem). Base is a hex colour string.
export function metalMaps(seed = 0x3e1, baseHex = '#334155') {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const streak = 0.92 + 0.08 * Math.sin(x * 0.9 + noise(u, v) * 5);
    const f = streak * (0.96 + (rng() - 0.5) * 0.08);
    return [r0 * f, g0 * f, b0 * f, 110 + (noise(u, v) - 0.5) * 60];
  });
}

// Brushed gold: warm gold with horizontal brushing streaks + speckle.
// Worn on the trophy cup/rim/handles (metalness stays on the material).
export function goldMaps(seed = 0x601d) {
  return buildMaps(256, seed, (x, y, u, v, rng, noise) => {
    const brush = 0.9 + 0.1 * Math.sin(y * 1.1 + noise(u, v) * 6);
    const tarnish = (noise((u * 2) % 1, (v * 2) % 1) - 0.5) * 0.12;
    const f = brush * (0.98 + tarnish + (rng() - 0.5) * 0.05);
    return [255 * f, 215 * f, 0 * f + 18 * f, 140 + (noise(u, v) - 0.5) * 60];
  });
}

// Championship banner: woven fabric in the banner colour with a pale
// gold chevron stripe and speckle. One builder, seeded per banner.
export function bannerMaps(seed, baseHex) {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const weave = ((x + y) % 2 === 0 ? 1.05 : 0.95) + (noise(u, v) - 0.5) * 0.07;
    // gold chevron band across the middle of the cloth
    const chev = Math.abs(v - 0.5 - 0.18 * Math.abs(u - 0.5));
    const k = chev < 0.045 ? 1 : 0;
    const r = r0 * weave;
    const g = g0 * weave;
    const b = b0 * weave;
    return [
      r * (1 - k) + 212 * k, g * (1 - k) + 175 * k, b * (1 - k) + 55 * k,
      130 + (noise(u, v) - 0.5) * 40,
    ];
  });
}

// Sport portal ring: the sport colour woven with a pale seam thread so
// the torus reads as wrapped tape, not flat paint. Base is a hex string.
export function portalRingMaps(seed, baseHex) {
  const r0 = parseInt(baseHex.slice(1, 3), 16);
  const g0 = parseInt(baseHex.slice(3, 5), 16);
  const b0 = parseInt(baseHex.slice(5, 7), 16);
  return buildMaps(128, seed, (x, y, u, v, rng, noise) => {
    const wrap = 0.94 + 0.06 * Math.sin(v * Math.PI * 2 * 10);
    const seam = Math.abs(((u * 8) % 1 + 1) % 1 - 0.5) > 0.46 ? 0.4 : 0;
    const f = wrap * (0.96 + (noise(u, v) - 0.5) * 0.08);
    return [
      r0 * f * (1 - seam) + 248 * seam, g0 * f * (1 - seam) + 250 * seam,
      b0 * f * (1 - seam) + 252 * seam, 140 + (noise(u, v) - 0.5) * 50,
    ];
  });
}

// Night sky for the hub: dark-navy gradient dome (vertex colours, no
// fog) + a seeded field of star points. The old flat background colour
// is gone; the dome is the sky now. Returns { dome, stars }.
export function nightSkyDome(scene, radius = 180, seed = 0x57a) {
  const geo = new THREE.SphereGeometry(radius, 24, 12);
  const top = new THREE.Color(0x020617);
  const mid = new THREE.Color(0x0b1e3a);
  const hor = new THREE.Color(0x1e3a5f);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / radius;
    if (y > 0.25) tmp.lerpColors(mid, top, Math.min(1, (y - 0.25) / 0.75));
    else tmp.lerpColors(hor, mid, Math.max(0, Math.min(1, (y + 0.08) / 0.33)));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false,
  }));
  scene.add(dome);
  const rng = mulberry32(seed);
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = rng() * Math.PI * 2;
    const y = 0.12 + rng() * 0.85; // above the horizon
    const r = radius * 0.96;
    const horiz = Math.sqrt(Math.max(0, 1 - y * y));
    starPos[i * 3] = Math.cos(a) * horiz * r;
    starPos[i * 3 + 1] = y * r;
    starPos[i * 3 + 2] = Math.sin(a) * horiz * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: 0xe2e8f0, size: 0.9, sizeAttenuation: false, fog: false,
    transparent: true, opacity: 0.85, depthWrite: false,
  }));
  scene.add(stars);
  return { dome, stars };
}
