// lib/skyscraper/eternal-flame-rings.js
//
// Merlin Dec 28 2026: wrap the rings around the Eternal Flame
// in the SAME graphic as the orb that makes up the flame. The
// orb wears the catalog 'eternal-flame-golden' universe wrap;
// the two gyro rings already sampled that texture, but at the
// orb's repeat (2x2) a torus smears it: u runs the whole ring
// circumference (~18-22 units) while v runs the thin tube
// (~0.6-1.1 units), so the graphic stretched into plain gold
// streaks — and the portal arch ring wore no graphic at all
// (flat #ffd700). Now every ring (arch + both gyros) wears
// the orb's graphic at the orb's graphic density.
//
// ONE load, ONE shared texture instance: EternalFlame.jsx
// loads the wrap once and the orb, all three rings and the
// letters-plate fallback sample that single instance. Each
// ring's density lives in its GEOMETRY UVs (scaled here),
// never in a cloned texture, so the animated offset that
// flows across the orb flows across the rings in the same
// phase — flow matching the flame by construction. Mirrored
// in every edge (wrap law): MirroredRepeatWrapping on the
// shared texture, and integer total repeats around each ring
// so the torus seam meets itself without a cut line.
//
// Density math: the orb (r 1.5, repeat 2) puts one graphic
// repeat every 2*pi*1.5/2 = 4.71 units around its equator.
// Ring totals below land at 3.98 (arch), 4.56 (gyro) and
// 4.40 (outer gyro) units per repeat — the orb's scale, read
// as the same graphic. Across the tube the graphic wraps
// exactly once (total v repeat 1), mirrored at the seam.

export const ETERNAL_FLAME_ORB_WRAP_ID = 'eternal-flame-golden';
export const ETERNAL_FLAME_ORB_WRAP_FILE =
  '/textures/eternal-flame/eternal-flame-golden.webp';
export const ETERNAL_FLAME_ORB_RADIUS = 1.5;
export const ETERNAL_FLAME_ORB_REPEAT = [2, 2];
// Animated light travelling across the mirrored wrap, offset
// units per second — the flame's existing flow, unchanged.
// One shared texture means one offset: orb and rings flow
// together, always in phase.
export const ETERNAL_FLAME_ORB_FLOW = [0.03, 0.017];

// The three rings around the flame, geometry exactly as they
// stood, plus the UV scale that brings the shared orb texture
// to orb density on each torus. Total repeat around the ring
// = ETERNAL_FLAME_ORB_REPEAT[0] * uvScale[0] (integer: 3/4/5);
// total repeat around the tube = [1] * uvScale[1] = 1.
export const ETERNAL_FLAME_RINGS = [
  { name: 'arch', torus: [1.9, 0.22, 12, 40], uvScale: [1.5, 0.5] },
  { name: 'gyro', torus: [2.9, 0.17, 12, 64], uvScale: [2, 0.5] },
  { name: 'gyro2', torus: [3.5, 0.09, 10, 64], uvScale: [2.5, 0.5] },
];

/** Total graphic repeats on a ring: [around ring, around tube]. */
export function eternalFlameRingRepeat(ring) {
  return [
    ETERNAL_FLAME_ORB_REPEAT[0] * ring.uvScale[0],
    ETERNAL_FLAME_ORB_REPEAT[1] * ring.uvScale[1],
  ];
}

/** The flame's wrap offset at time t (seconds). Applied once
 *  to the one shared texture, so orb and rings share it. */
export function eternalFlameOrbOffset(t) {
  const s = Number.isFinite(t) && t > 0 ? t : 0;
  return [
    (s * ETERNAL_FLAME_ORB_FLOW[0]) % 1,
    (s * ETERNAL_FLAME_ORB_FLOW[1]) % 1,
  ];
}

/** Scale a ring geometry's UVs to orb graphic density.
 *  Idempotent per geometry instance (R3F onUpdate can fire
 *  again on re-render; the flag stops a double scale), and
 *  null-safe so a missing geometry never crashes the flame. */
export function scaleEternalFlameRingUvs(geometry, ring) {
  if (!geometry || !ring || !geometry.attributes || !geometry.attributes.uv) {
    return geometry;
  }
  if (geometry.userData && geometry.userData.eternalFlameRingUvScaled) {
    return geometry;
  }
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * ring.uvScale[0], uv.getY(i) * ring.uvScale[1]);
  }
  uv.needsUpdate = true;
  if (geometry.userData) geometry.userData.eternalFlameRingUvScaled = true;
  return geometry;
}
