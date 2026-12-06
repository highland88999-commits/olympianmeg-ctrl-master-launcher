// lib/blade-runner/wraps.js — Blade Runner building wraps (WRAPS part, Dec 6, 2026).
//
// Pure, node-safe: the scene and the tests share these numbers. No
// three.js here — only seeded wrap specs + face math. The canvas
// textures themselves live in app/blade-runner/world3d.js (browser-only,
// Annwn pattern: canvas-generated in-scene, no catalog entry needed).
//
// The wrap: every building face gets a procedural lit-window texture
// (the instanced box keeps its per-instance colour tint — the wrap
// works WITH instancing, not instead of it), mirrored on all four
// faces so no bare flat face survives from any viewing angle.
// 2049 sparse feel: three variants (dense / mixed / dark) per city
// temperature, window grids tiled by height bucket so a floor reads
// ~3 m on a 30 m block and on a 170 m tower alike. Tinted blacks
// only — never pure black (style guide checklist item 10).

import { BLADE_RUNNER_SEED, hashSeed, mulberry32 } from './world.js';

export const WRAP_VARIANTS = ['dense', 'mixed', 'dark'];
export const WRAP_LIT_RATIO = { dense: 0.55, mixed: 0.32, dark: 0.12 };
export const WRAP_TEXTURE_COLS = 8;
export const WRAP_TEXTURE_ROWS = 16;

// Height buckets: a wrap texture tiles 1x / 2x / 4x vertically so the
// window grid keeps a ~3 m floor height whatever the tower height.
export const WRAP_HEIGHT_EDGES = [55, 110];
export const WRAP_REPEAT_Y = [1, 2, 4];

export function wrapHeightBucket(h) {
  if (h < WRAP_HEIGHT_EDGES[0]) return 0;
  if (h < WRAP_HEIGHT_EDGES[1]) return 1;
  return 2;
}

// Warm-window bias per city temperature: teal LA runs cool cyan,
// gold + orange run warm gold (style guide: one dominant temperature
// per location, colour in the haze, not competing accents).
export const WRAP_WARM_BIAS = { teal: 0.35, gold: 0.85, orange: 0.9 };

export function wrapWarmBias(temp) {
  return WRAP_WARM_BIAS[temp] ?? 0.6;
}

// Tinted darks only — every colour the wraps draw, in one place so
// the no-pure-black rule is assertable in node.
export const WRAP_PALETTE = {
  wall: { teal: '#131a24', gold: '#1a1409', orange: '#1e130b' },
  windowOff: { teal: '#0e141d', gold: '#14100a', orange: '#170f08' },
  windowWarm: '#ffca6a',
  windowWarmHi: '#ffe9b0',
  windowWarmHot: '#fff3c4',
  windowCool: '#9fd8e8',
  panelLine: '#0a0e14',
  grime: '#080b10',
  pyramidWall: '#2a1f10',
  pyramidOff: '#171208',
  pyramidLine: '#1c1408',
  towerWall: '#2a2118',
  towerOff: '#171208',
  towerBand: '#33291c',
  ruinWall: '#241a10',
  ruinOff: '#120d07',
  ruinBroken: '#3a2c1c',
  ruinLit: '#b4762a',
};

export function isPureBlack(hex) {
  return typeof hex === 'string' && /^#0{6}$/i.test(hex.trim());
}

export function wrapPaletteHasNoPureBlack() {
  const seen = [];
  const walk = (v) => {
    if (typeof v === 'string') seen.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(WRAP_PALETTE);
  return seen.every((c) => !isPureBlack(c));
}

// --- per-building wrap spec (deterministic per seed) -----------------------

export function makeBuildingWraps(city, seed = BLADE_RUNNER_SEED) {
  const rng = mulberry32(hashSeed(`${seed}-${city.key}-WRAPS`));
  return city.buildings.map((b) => {
    const r = rng();
    const variant = r < 0.45 ? 'dense' : r < 0.8 ? 'mixed' : 'dark';
    return {
      id: b.id,
      variant,
      bucket: wrapHeightBucket(b.h),
      warmBias: wrapWarmBias(city.temp),
      // Mirrored in every edge: the same wrap on all four faces.
      faces: [0, 1, 2, 3],
    };
  });
}

// --- face math (pure, testable) --------------------------------------------
// Faces: 0 = -z, 1 = +z, 2 = -x, 3 = +x. Buildings carry a small yaw
// (rot ±0.06); the face point rotates with the building so a full-face
// wrap plane sits flush instead of clipping a corner into the box.
// ry is the plane's outward-facing yaw: 0 faces +z, PI faces -z,
// -PI/2 faces -x, +PI/2 faces +x.
//
// (The base scene had the ±x faces swapped — ry +PI/2 on the -x face
// and -PI/2 on the +x face — so every sign and window on those faces
// faced INTO the building and was backface-culled from the street.
// Half the neon never rendered. facePoint is the corrected mapping,
// and the signs + windows now route through it too.)
export function facePoint(building, face, offset, along = 0) {
  const w = building.w;
  const d = building.d;
  const rot = building.rot || 0;
  const faceW = face === 0 || face === 1 ? w : d;
  const a = Math.max(-(faceW / 2 - 1), Math.min(faceW / 2 - 1, along));
  let lx = 0;
  let lz = 0;
  let base = 0;
  if (face === 0) { lx = a; lz = -(d / 2 + offset); base = Math.PI; }
  else if (face === 1) { lx = a; lz = d / 2 + offset; base = 0; }
  else if (face === 2) { lx = -(w / 2 + offset); lz = a; base = -Math.PI / 2; }
  else { lx = w / 2 + offset; lz = a; base = Math.PI / 2; }
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  return {
    x: building.x + lx * cos + lz * sin,
    z: building.z - lx * sin + lz * cos,
    ry: base + rot,
  };
}

// Second-tallest building: the second holo facade hangs on it.
export function secondTallestBuilding(buildings) {
  let best = null;
  let second = null;
  for (const b of buildings) {
    if (!best || b.h > best.h) {
      second = best;
      best = b;
    } else if (!second || b.h > second.h) {
      second = b;
    }
  }
  return second;
}
