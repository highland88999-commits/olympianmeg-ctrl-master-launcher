// lib/ar/earth2-ar.js — Earth 2 AR pure law (Merlin Dec 20 2026):
// actual Earth 2 renderable in AR, not the bubbly dinosaur.
// Whole 1,400 m world scaled to a room tabletop; parcel tap
// selection maps back to real world metres; LOD counts by quality.
export const EARTH2_AR_WORLD_M = 1400;
export const EARTH2_AR_SIZES_M = [1.6, 2.6, 3.6]; // tabletop widths
export function earth2ArScale(sizeM) {
  const s = Number(sizeM);
  return (Number.isFinite(s) && s > 0 ? s : 2.6) / EARTH2_AR_WORLD_M;
}
// Local AR point (metres, world group at origin, unrotated) -> Earth 2 world metres.
export function earth2ArLocalToWorld(local, sizeM) {
  const k = earth2ArScale(sizeM);
  return { x: local.x / k, z: local.z / k };
}
export function earth2ArWorldToLocal(world, sizeM) {
  const k = earth2ArScale(sizeM);
  return { x: world.x * k, z: world.z * k };
}
// Performance LOD: real GLB clones are the cost, so cap by quality.
export const EARTH2_AR_LOD = {
  low: { terrainSeg: 72, plants: 26, creatures: 7, rocks: 10 },
  high: { terrainSeg: 120, plants: 60, creatures: 14, rocks: 22 },
};
export function earth2ArLod(quality) {
  return EARTH2_AR_LOD[quality] || EARTH2_AR_LOD.low;
}
// Even sample so LOD keeps the whole map represented, not one corner.
export function earth2ArSample(list, cap) {
  const arr = Array.isArray(list) ? list : [];
  const n = Math.max(0, Math.floor(Number(cap) || 0));
  if (arr.length <= n) return arr.slice();
  if (n === 0) return [];
  const out = [];
  for (let i = 0; i < n; i++) out.push(arr[Math.floor((i * arr.length) / n)]);
  return out;
}
export const EARTH2_AR_WRAP_ROWS = [
  { id: 'earth2-ar-parcel-marker', label: 'Earth 2 AR selected parcel marker', kind: 'panel' },
  { id: 'earth2-ar-orb-place', label: 'Earth 2 AR place orb face', kind: 'orb' },
  { id: 'earth2-ar-orb-scale', label: 'Earth 2 AR scale orb face', kind: 'orb' },
];
