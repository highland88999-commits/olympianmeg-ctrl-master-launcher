// lib/excalibur/ceremony.js — the sword-from-the-stone ceremony
// timeline (Merlin, Dec 20 2026): the hilt sticks out of the
// stone; clicking the hilt plays the scene — the traveller walks
// up, grabs the hilt, physically pulls the sword free (strain,
// stone glow, cracks of light), walks to the knights, and King
// Arthur knights them Defender of Camelot and all its
// subsidiaries.
//
// Staging beats (heavenly light beam + choir swell on the touch,
// resistance that suddenly eases for the worthy, golden glow,
// knights bowing) are the classic legend's beats, implemented
// originally here — no copied assets, dialogue, or music.
//
// Pure and node-safe: the scene owns meshes/camera, the page owns
// grant/persistence, this module owns the phase clock so the
// whole scene is unit-testable and can never trap the player:
// every plan ends in `done`, skip jumps straight there, and the
// scene failsafe-finishes past total + slack.

export const CEREMONY_PHASES = Object.freeze({
  APPROACH: 'approach', // walk up to the stone
  GRAB: 'grab', // hands close on the hilt; light answers
  STRAIN: 'strain', // physical pull: body strain, cracks of light
  FREE: 'free', // the ease: sword slides out, beam + choir, raise
  PROCESSION: 'procession', // walk to the knights, sword in hand
  KNEEL: 'kneel', // kneel before Arthur
  DUBBING: 'dubbing', // Arthur's blade taps each shoulder
  RISE: 'rise', // rise, knights bow
  DONE: 'done',
});

// Full knighting ceremony (derived pacing: long enough to feel
// like a scene, short enough to never feel like a trap; SKIP orb
// is always on screen).
const FULL_PLAN = Object.freeze([
  { id: CEREMONY_PHASES.APPROACH, seconds: 2.6 },
  { id: CEREMONY_PHASES.GRAB, seconds: 1.2 },
  { id: CEREMONY_PHASES.STRAIN, seconds: 3.4 },
  { id: CEREMONY_PHASES.FREE, seconds: 2.2 },
  { id: CEREMONY_PHASES.PROCESSION, seconds: 4.2 },
  { id: CEREMONY_PHASES.KNEEL, seconds: 1.2 },
  { id: CEREMONY_PHASES.DUBBING, seconds: 2.6 },
  { id: CEREMONY_PHASES.RISE, seconds: 1.6 },
]);

// Repeat reclaim for an already-knighted traveller whose sword
// is not in the pack: same pull, no procession, no re-knighting.
const RECLAIM_PLAN = Object.freeze([
  { id: CEREMONY_PHASES.APPROACH, seconds: 1.6 },
  { id: CEREMONY_PHASES.GRAB, seconds: 0.8 },
  { id: CEREMONY_PHASES.STRAIN, seconds: 1.6 },
  { id: CEREMONY_PHASES.FREE, seconds: 1.6 },
]);

/** The phase plan for a ceremony kind ('full' | 'reclaim'). */
export function ceremonyPlan(kind = 'full') {
  return kind === 'reclaim' ? RECLAIM_PLAN : FULL_PLAN;
}

export function ceremonyTotalSeconds(kind = 'full') {
  return ceremonyPlan(kind).reduce((sum, p) => sum + p.seconds, 0);
}

/**
 * Where the ceremony clock stands at `elapsed` seconds:
 * { phase, phaseT (0..1 inside the phase), phaseIndex, done }.
 * Past the end (or junk input past the end) is always `done` —
 * the scene can never hang mid-ceremony.
 */
export function ceremonyStateAt(kind, elapsed) {
  const plan = ceremonyPlan(kind);
  const t = Number.isFinite(elapsed) ? Math.max(0, elapsed) : 0;
  let cursor = 0;
  for (let i = 0; i < plan.length; i += 1) {
    const phase = plan[i];
    if (t < cursor + phase.seconds) {
      return {
        phase: phase.id,
        phaseT: Math.min(1, Math.max(0, (t - cursor) / phase.seconds)),
        phaseIndex: i,
        done: false,
      };
    }
    cursor += phase.seconds;
  }
  return { phase: CEREMONY_PHASES.DONE, phaseT: 1, phaseIndex: plan.length, done: true };
}

/** Seconds from ceremony start until the sword comes free (the
 *  grant moment): end of the STRAIN phase. */
export function swordFreeAtSeconds(kind = 'full') {
  let cursor = 0;
  for (const phase of ceremonyPlan(kind)) {
    cursor += phase.seconds;
    if (phase.id === CEREMONY_PHASES.STRAIN) return cursor;
  }
  return cursor;
}

// ── Staging positions (scene layout, metres) ────────────────────
// Stone at origin; the traveller stands south of it facing north
// (-z). The Round Table is north (z=-26); Arthur steps out to the
// south side of the table to meet the traveller, who kneels
// south of him facing north.
export const STONE_STAND = Object.freeze({ x: 0, z: 1.8, yaw: 0 });
export const ARTHUR_MEET = Object.freeze({ x: 0, z: -17.9, yaw: Math.PI });
export const KNEEL_SPOT = Object.freeze({ x: 0, z: -16.4, yaw: 0 });

/** Smoothstep ease 0..1 (the pull's sudden ease rides this). */
export function easeInOut(t) {
  const x = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  return x * x * (3 - 2 * x);
}

/**
 * How far the sword has crept out of the stone, 0..1, across the
 * STRAIN phase: hard resistance first (barely moves, cracks of
 * light spread), then the worthy ease — it slides. Piecewise:
 * first 70% of the phase creeps to 0.18, the last 30% eases
 * smoothly to 1.
 */
export function swordCreep(strainT) {
  const t = Math.min(1, Math.max(0, Number.isFinite(strainT) ? strainT : 0));
  if (t < 0.7) return (t / 0.7) * 0.18;
  return 0.18 + easeInOut((t - 0.7) / 0.3) * 0.82;
}
