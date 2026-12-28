// lib/horse/gait.js — universal horse system core (Merlin,
// Dec 16 2026: summon a horse in any realm; horses run/walk
// properly). Pure math shared by every realm that mounts the
// summon orb: gait bands, stride phase, whole-body pose (the
// horse models are fused unrigged meshes, so gait reads through
// bob/pitch/roll + leg phase readouts for procedural pieces),
// and the summon spot beside the rider.

export const GAIT_SPEEDS = Object.freeze({
  walk: 4, // m/s
  trot: 9,
  gallop: 22,
});

export function gaitForSpeed(speed = 0) {
  if (speed <= 0.5) return 'stand';
  if (speed <= 5.5) return 'walk';
  if (speed <= 13) return 'trot';
  return 'gallop';
}

const STRIDE_M = { stand: 0, walk: 1.8, trot: 2.6, gallop: 3.5 };
const MAX_STRIDES_S = { stand: 0, walk: 2.2, trot: 3.2, gallop: 4.5 };

/** Phase advance rad/s: one cycle = one stride of the gait. */
export function gaitPhaseRate(speed = 0) {
  const gait = gaitForSpeed(speed);
  if (gait === 'stand') return 0;
  return 2 * Math.PI * Math.min(MAX_STRIDES_S[gait], speed / STRIDE_M[gait]);
}

/** Whole-body gait pose. Walk: gentle four-beat sway, two small
 *  bobs per stride. Trot: diagonal bounce, level back. Gallop:
 *  one big suspension bob + pitch rock. Leg phases are readouts
 *  for procedural leg/mane pieces. */
export function horseGaitPose({ speed = 0, phase = 0 } = {}) {
  const gait = gaitForSpeed(speed);
  if (gait === 'stand') {
    return { gait, bobY: 0, pitchX: 0, rollZ: 0, legFront: 0, legRear: 0, maneSway: 0 };
  }
  const s = Math.sin(phase);
  if (gait === 'walk') {
    return {
      gait,
      bobY: Math.abs(Math.sin(phase * 2)) * 0.03, // lift-only (Dec 28 floor law)
      pitchX: s * 0.02,
      rollZ: s * 0.045,
      legFront: s * 0.4,
      legRear: Math.sin(phase + Math.PI * 0.5) * 0.4,
      maneSway: Math.sin(phase + 0.8) * 0.06,
    };
  }
  if (gait === 'trot') {
    return {
      gait,
      bobY: Math.abs(Math.sin(phase)) * 0.07,
      pitchX: Math.sin(phase * 2 + 0.4) * 0.025,
      rollZ: s * 0.02,
      legFront: s * 0.55,
      legRear: s * 0.55, // diagonal pairs move together
      maneSway: Math.sin(phase + 1) * 0.1,
    };
  }
  return {
    gait,
    bobY: Math.abs(s) * 0.12, // suspension lift only — hooves never sink through ground (Dec 28)
    pitchX: Math.sin(phase + 0.6) * 0.1,
    rollZ: s * 0.03,
    legFront: s * 0.5,
    legRear: Math.sin(phase + Math.PI) * 0.5,
    maneSway: Math.sin(phase + 1.2) * 0.15,
  };
}

/** Where a summoned horse arrives: beside and slightly ahead of
 *  the rider, facing the rider's way — never inside the rider,
 *  never behind a wall of UI. Caller settles it on solid terrain
 *  (ground height + collider push-out are realm-owned). */
export function horseSummonSpot({ x, z, yaw }, sideM = 2.4) {
  const fx = Math.sin(yaw);
  const fz = Math.cos(yaw);
  // Right-hand side of the facing direction.
  const rx = fz;
  const rz = -fx;
  return {
    x: x + rx * sideM + fx * 0.8,
    z: z + rz * sideM + fz * 0.8,
    yaw,
  };
}

/** Speed control steps for the mount orb: tap cycles
 *  walk -> trot -> gallop -> walk. */
export function nextGaitSpeed(current = GAIT_SPEEDS.walk) {
  if (current < GAIT_SPEEDS.trot) return GAIT_SPEEDS.trot;
  if (current < GAIT_SPEEDS.gallop) return GAIT_SPEEDS.gallop;
  return GAIT_SPEEDS.walk;
}
