// lib/aethelgard/canopy-data.js — the home-disc forest layout,
// extracted verbatim from components/aethelgard/Canopy.jsx (Dec 16
// 2026 seed-planet upgrade) so the walker can collide with the same
// trunks the renderer draws. Same seed, same draw order, same
// forest; colours travel as index+multiplier, Canopy paints them.
import { mulberry32 } from '../babel/rand.js';
import { AETHELGARD_LEAF_CARD_COUNT } from './cgi.js';

export const AETHELGARD_WORLD_R = 92;
export const AETHELGARD_GREENS = [
  '#1e5b2e', '#2a7a3a', '#35994a', '#174a26', '#4aa85c', '#256b36',
];

function scatter(rand, count, rMin, rMax, avoid = []) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const r = rMin + rand() * (rMax - rMin);
    const a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    let ok = true;
    for (const [ax, az, ar] of avoid) {
      const dx = x - ax, dz = z - az;
      if (dx * dx + dz * dz < ar * ar) { ok = false; break; }
    }
    if (ok) out.push({ x, z });
  }
  return out;
}

let _cache = null;
export function aethelgardCanopyData() {
  if (_cache) return _cache;
  const rand = mulberry32(20261017);
  const avoid = [[0, -18, 9], [48, 28, 12], [-42, 22, 10], [36, -42, 9]];
  const trunks = [];
  const buttresses = [];
  const blobs = [];
  const green = () => Math.floor(rand() * AETHELGARD_GREENS.length);

  for (const { x, z } of scatter(rand, 36, 12, AETHELGARD_WORLD_R, avoid)) {
    const h = 34 + rand() * 14;
    const r = 0.9 + rand() * 0.6;
    const rot = rand() * Math.PI * 2;
    trunks.push({ x, z, h, r, rot, tint: 0 });
    const nB = 5 + Math.floor(rand() * 3);
    for (let b = 0; b < nB; b++) {
      const ba = (b / nB) * Math.PI * 2 + rot;
      buttresses.push({
        x: x + Math.cos(ba) * (r + 1.6), z: z + Math.sin(ba) * (r + 1.6),
        rot: -ba + Math.PI / 2, s: 2.6 + rand() * 1.6,
      });
    }
    const nBlobs = 3 + Math.floor(rand() * 2);
    for (let b = 0; b < nBlobs; b++) {
      blobs.push({
        x: x + (rand() - 0.5) * 9, z: z + (rand() - 0.5) * 9,
        y: h - 2 + rand() * 5, s: 5.5 + rand() * 3.5,
        colorIdx: green(), colorMul: 1,
      });
    }
  }

  for (const { x, z } of scatter(rand, 150, 6, AETHELGARD_WORLD_R, avoid)) {
    const h = 17 + rand() * 11;
    const r = 0.45 + rand() * 0.4;
    trunks.push({ x, z, h, r, rot: rand() * Math.PI * 2, tint: 1 });
    for (let b = 0; b < 2; b++) {
      blobs.push({
        x: x + (rand() - 0.5) * 7, z: z + (rand() - 0.5) * 7,
        y: h - 3 + rand() * 4, s: 3.6 + rand() * 2.4,
        colorIdx: green(), colorMul: 1,
      });
    }
  }

  for (const { x, z } of scatter(rand, 130, 4, AETHELGARD_WORLD_R, avoid)) {
    const h = 5 + rand() * 7;
    const r = 0.16 + rand() * 0.14;
    trunks.push({ x, z, h, r, rot: rand() * Math.PI * 2, tint: 2 });
    blobs.push({
      x, z, y: h + rand() * 1.5, s: 1.8 + rand() * 1.6,
      colorIdx: green(), colorMul: 1.15,
    });
  }

  const leafCards = [];
  for (let i = 0; i < AETHELGARD_LEAF_CARD_COUNT; i++) {
    const r = 5 + rand() * (AETHELGARD_WORLD_R - 5);
    const a = rand() * Math.PI * 2;
    leafCards.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      y: 7 + rand() * 24,
      s: 2.2 + rand() * 3.4,
      rot: rand() * Math.PI * 2,
      phase: rand() * Math.PI * 2,
      colorIdx: green(), colorMul: 0.9 + rand() * 0.35,
    });
  }
  _cache = { trunks, buttresses, blobs, leafCards };
  return _cache;
}

/** Solid home trunks near a point (walker collision). */
export function aethelgardTrunkColliders(x, z, withinM = 10) {
  return aethelgardCanopyData().trunks
    .filter((t) => Math.hypot(t.x - x, t.z - z) < withinM + t.r)
    .map((t) => ({ kind: 'tree', x: t.x, z: t.z, radiusM: t.r, walkOver: false }));
}
