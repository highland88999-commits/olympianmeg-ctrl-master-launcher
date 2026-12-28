// lib/skyscraper/plaza-floor-wrap.js
//
// Merlin Dec 28 2026: the node-tower PLATFORMS share one graphic
// (the light-loop, same as the towers — Exterior TensegrityBuilding),
// and the FLOOR ITSELF gets a separate invented-theme graphic that
// POPS and MOVES TOWARD the platforms/player. This module is that
// floor law, pure and node-tested; Exterior.jsx only loads the
// image and integrates the offset each frame.
//
// The invented theme is "Omega Current": polished near-black
// obsidian slabs with electric-cyan + molten-gold energy veins and
// Greek-key circuit channels (sparse magenta sparks), generated
// Dec 28 2026 for this floor. Dark base, bright veins — it pops
// while white labels / circle-orb controls above it stay readable.
// Mirrored repeat on every edge (wrap law). Plain dark fallback
// colour if the image ever fails to load.
//
// Flow: the pattern travels across the ground TOWARD the player
// (camera xz — third-person camera rides with the player), i.e.
// along the unit vector from the plaza centre to the player, so
// standing out by a node platform the current runs out toward you
// and that platform. Near the centre (direction meaningless) it
// keeps the last direction; before any direction exists it flows
// toward spawn (+z, where the player arrives at z=148).

export const PLAZA_FLOOR_WRAP = Object.freeze({
  id: 'plaza-floor-omega-current',
  file: '/textures/skyscraper/plaza-floor-omega-current.webp',
  // One tile of the graphic covers 40 m of ground everywhere:
  // home floor 4000 m / 40 = repeat 100, streamed chunks take
  // tileM 40, plot slabs (88 m) repeat 2.2.
  tileM: 40,
  homeRepeat: 100,
  slabRepeat: 2.2,
  // Pattern travel speed across the ground. Visible current,
  // slow enough not to fight aiming/reading.
  speedMps: 2.5,
  fallbackColor: '#0a0e16',
  emissiveIntensity: 0.85,
});

// Spawn-side default: player arrives at (0, -478.3, 148).
export const PLAZA_FLOOR_SPAWN_DIRECTION = Object.freeze({ x: 0, z: 1 });

// Inside this radius of the plaza centre the toward-player
// direction is noise; hold the previous direction instead.
export const PLAZA_FLOOR_CENTRE_HOLD_M = 8;

const finite = (v) => typeof v === 'number' && Number.isFinite(v);

function unit(x, z, fallback) {
  const len = Math.hypot(x, z);
  if (!finite(len) || len < 1e-9) return { ...fallback };
  return { x: x / len, z: z / len };
}

/** Unit world-XZ direction the floor pattern should travel:
 *  from the plaza centre toward the player/camera at (px, pz).
 *  Near centre / bad input: previous direction, else spawn. */
export function plazaFloorFlowDirection(px, pz, previous = null) {
  const prev = previous && finite(previous.x) && finite(previous.z)
    ? unit(previous.x, previous.z, PLAZA_FLOOR_SPAWN_DIRECTION)
    : { ...PLAZA_FLOOR_SPAWN_DIRECTION };
  if (!finite(px) || !finite(pz)) return prev;
  if (Math.hypot(px, pz) < PLAZA_FLOOR_CENTRE_HOLD_M) return prev;
  return unit(px, pz, prev);
}

/** Ease the live flow direction toward its target so crossing the
 *  plaza swings the current around smoothly instead of snapping.
 *  Opposite-direction degeneracy keeps the previous heading. */
export function plazaFloorSmoothDirection(previous, target, dtSeconds) {
  const prev = previous && finite(previous.x) && finite(previous.z)
    ? unit(previous.x, previous.z, PLAZA_FLOOR_SPAWN_DIRECTION)
    : { ...PLAZA_FLOOR_SPAWN_DIRECTION };
  const goal = target && finite(target.x) && finite(target.z)
    ? unit(target.x, target.z, prev)
    : prev;
  const dt = finite(dtSeconds) ? Math.min(0.1, Math.max(0, dtSeconds)) : 0;
  const k = 1 - Math.exp(-dt * 1.5);
  return unit(prev.x + (goal.x - prev.x) * k, prev.z + (goal.z - prev.z) * k, prev);
}

/** UV offset delta for one frame so the pattern TRAVELS in world
 *  direction `dir` at speedMps. Derivation (verified against
 *  three r1xx geometry UVs): on the city-floor plane (rotated
 *  -90° about X) and on plot-slab box tops alike, u increases
 *  toward world +x and v increases toward world -z. Sampled UV is
 *  uv*repeat + offset, so raising offset moves the pattern toward
 *  DECREASING uv. Pattern velocity (dx, dz) m/s therefore needs
 *  offset velocity (-dx, +dz) / tileM per second. */
export function plazaFloorOffsetDelta(dir, dtSeconds, tileM = PLAZA_FLOOR_WRAP.tileM, speedMps = PLAZA_FLOOR_WRAP.speedMps) {
  const d = dir && finite(dir.x) && finite(dir.z)
    ? unit(dir.x, dir.z, PLAZA_FLOOR_SPAWN_DIRECTION)
    : { ...PLAZA_FLOOR_SPAWN_DIRECTION };
  const dt = finite(dtSeconds) ? Math.min(0.1, Math.max(0, dtSeconds)) : 0;
  const tile = finite(tileM) && tileM > 0 ? tileM : PLAZA_FLOOR_WRAP.tileM;
  const speed = finite(speedMps) && speedMps >= 0 ? speedMps : PLAZA_FLOOR_WRAP.speedMps;
  const step = (speed * dt) / tile;
  return { u: -d.x * step, v: d.z * step };
}
