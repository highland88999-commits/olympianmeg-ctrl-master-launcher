// lib/truman/camera-collide.js — camera never enters a house/tree.
// March from the player's head toward the desired camera spot;
// stop short of the first solid collider so the camera slides
// along walls instead of clipping inside geometry (Dec 20 footage).

export function clampCameraDistance(from, to, colliders, pad = 0.6, minDist = 2.2) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const full = Math.hypot(dx, dz);
  if (full < 1e-6) return { x: to.x, z: to.z, dist: 0 };
  const steps = Math.max(8, Math.ceil(full / 0.35));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = from.x + dx * t, z = from.z + dz * t;
    for (const b of colliders || []) {
      if (x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad) {
        const safe = Math.max(minDist, full * ((i - 1) / steps));
        const k = Math.min(1, safe / full);
        return { x: from.x + dx * k, z: from.z + dz * k, dist: safe };
      }
    }
  }
  return { x: to.x, z: to.z, dist: full };
}

export function treeColliders(leafBase, half = 0.45) {
  return (leafBase || []).filter((t) => !t.hidden && t.s > 0).map((t) => ({
    minX: t.x - half, maxX: t.x + half, minZ: t.z - half, maxZ: t.z + half,
  }));
}
