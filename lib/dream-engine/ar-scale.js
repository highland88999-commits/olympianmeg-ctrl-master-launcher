// lib/dream-engine/ar-scale.js — true room size for AR placement.
// Lexicon height in metres, capped at 1.9 m so nothing clips the room,
// divided by the builder's unit-space height.
export const ARCH_FALLBACK = { house:'door', castle:'tower', boat:'bridge', book:'monolith', key:'ring',
  eye:'sphere', moon:'sphere', sun:'sphere', star:'crystal', heart:'sphere', chair:'staircase',
  table:'wall', lamp:'candle', sword:'obelisk', crown:'ring', flower:'mushroom', cloud:'island',
  creature:'floating-rock', vehicle:'bridge', figure:'pillar', tent:'pyramid', lighthouse:'tower',
  rainbow:'arch', egg:'sphere', guitar:'mirror', piano:'wall', windmill:'tower', waterfall:'water-plane' };
export const UNIT_H = { tower:6.8, arch:4.5, staircase:4.3, door:3.5, monolith:4.5, sphere:2.4, crystal:2.2,
  tree:4.3, clock:3.5, bridge:2.2, island:2.6, pillar:4.8, ring:3.8, pyramid:3.3, dome:2.9,
  wall:2.7, gate:4.2, mushroom:3.3, obelisk:4.7, 'floating-rock':2.3, 'water-plane':0.4,
  mountain:4.3, candle:1.4, mirror:3.1 };
export function arScaleFor(entry) {
  const type = ARCH_FALLBACK[entry?.archetype] || entry?.archetype || 'crystal';
  const targetH = Math.min(Math.max(entry?.size?.[1] || 1, 0.25), 1.9);
  return targetH / (UNIT_H[type] || 3);
}
export function arHeightFor(entry) {
  const type = ARCH_FALLBACK[entry?.archetype] || entry?.archetype || 'crystal';
  return arScaleFor(entry) * (UNIT_H[type] || 3);
}
