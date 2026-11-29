// app/training-ground/training.js — THE TRAINING GROUND'S PURE MATH
// (Merlin, Nov 28 ~16:58).
//
// One ground, one set of dummies, feedback for every power — and
// nothing granted: the ground only practices rings the user already
// owns and wears. The One Ring practices all its powers there.
//
// The dummies: five in a row, 100 HP each, regenerating after a
// few quiet seconds so the next power can be tried fresh. Damage
// powers show damage numbers; Mending shows healing; the sense
// powers read the two practice props (a practice chest for
// Oresight, a dragon-echo beacon for Dawnlight — props only,
// labelled as such, never real dragons or chests); Shadowstep and
// the Gondor invisibility shrink the sentry's detection ring; the
// practice striker hits softly (10 damage, one hit per 2 s, only
// while the walker stands near it) so Second Wind and Stoneward
// can be felt without dying.
//
// Pure: no DOM, no React, no three — node tests drive this module
// directly. The page owns the scene, the walker, and the HUD.

/** The dummies: five in a row, north of the spawn. */
export const TRAINING_DUMMY_COUNT = 5;
export const TRAINING_DUMMY_HP = 100;
/** Seconds a dummy waits after its last hit before regenerating. */
export const TRAINING_DUMMY_REGEN_DELAY_S = 3;
/** HP per second a quiet dummy regains. */
export const TRAINING_DUMMY_REGEN_PER_S = 10;
/** A strike only lands within this reach of a dummy (m). */
export const TRAINING_STRIKE_RANGE_M = 4;

/** The practice striker: soft hits, so the saves can be felt. */
export const TRAINING_STRIKER_DMG = 10;
export const TRAINING_STRIKER_INTERVAL_MS = 2000;
/** The striker only swings while the walker stands this near (m). */
export const TRAINING_STRIKER_RANGE_M = 6;

/** The sentry's base detection radius (m) — the range a worn
 *  Shadowstep halves, and the Gondor invisibility erases. */
export const TRAINING_SENTRY_BASE_RADIUS_M = 12;

/** The practice props: a chest for Oresight, a dragon echo for
 *  Dawnlight. Props only — they are never real dragons or chests. */
export const TRAINING_PRACTICE_CHEST = { x: 10, z: -8, label: 'practice chest' };
export const TRAINING_DRAGON_ECHO = { x: -10, z: -8, label: 'dragon echo' };

/** Fresh dummies: five in a row, full HP, never hit. */
export function createDummies() {
  const xs = [-8, -4, 0, 4, 8];
  return xs.map((x, i) => ({
    id: `dummy-${i + 1}`,
    name: `Dummy ${i + 1}`,
    x,
    z: -12,
    hp: TRAINING_DUMMY_HP,
    maxHp: TRAINING_DUMMY_HP,
    lastHitMs: null,
  }));
}

/**
 * One strike on a dummy. Returns the new dummies array (the hit one
 * loses `dmg`, floored at 0) and the damage number shown.
 */
export function hitDummy(dummies, id, dmg, nowMs) {
  const dealt = Math.max(0, Math.round(dmg));
  const next = (dummies || []).map((d) => (d.id === id
    ? { ...d, hp: Math.max(0, d.hp - dealt), lastHitMs: nowMs }
    : d));
  return { dummies: next, dealt, text: `-${dealt}` };
}

/** One quiet step: dummies untouched for REGEN_DELAY_S regain HP. */
export function stepDummies(dummies, nowMs, dtS) {
  return (dummies || []).map((d) => {
    if (d.hp >= d.maxHp) return d;
    if (d.lastHitMs == null || nowMs - d.lastHitMs < TRAINING_DUMMY_REGEN_DELAY_S * 1000) return d;
    return { ...d, hp: Math.min(d.maxHp, d.hp + TRAINING_DUMMY_REGEN_PER_S * dtS) };
  });
}

/** The nearest dummy within strike range of (x, z), or null. */
export function nearestDummyInRange(dummies, x, z) {
  let best = null;
  let bestD = TRAINING_STRIKE_RANGE_M;
  for (const d of dummies || []) {
    const dist = Math.hypot(d.x - x, d.z - z);
    if (dist <= bestD) { best = d; bestD = dist; }
  }
  return best;
}

/** Fresh striker state: off, never swung. */
export function createStriker() {
  return { active: false, lastHitMs: 0 };
}

/** True when the striker should swing now: on, in range, and its
 *  interval has passed. `intervalMs` lets Foresight stretch the
 *  wind-up (×1.33) — the page passes the worn ring's interval.
 *  Returns the new striker state. */
export function strikerShouldHit(striker, nowMs, inRange, intervalMs = TRAINING_STRIKER_INTERVAL_MS) {
  if (!striker || !striker.active || !inRange) return { hit: false, striker };
  if (nowMs - striker.lastHitMs < intervalMs) return { hit: false, striker };
  return { hit: true, striker: { ...striker, lastHitMs: nowMs } };
}

/**
 * The sentry's detection radius for the worn ring: Shadowstep
 * halves it, the Gondor invisibility erases it (null = never seen),
 * anything else reads the base radius.
 * `worn` is { shadowstep: bool, invisible: bool }.
 */
export function sentryDetectionRadius(worn) {
  if (worn && worn.invisible) return null;
  if (worn && worn.shadowstep) return TRAINING_SENTRY_BASE_RADIUS_M / 2;
  return TRAINING_SENTRY_BASE_RADIUS_M;
}

/** True when the sentry sees a walker `dist` metres away. */
export function sentrySeesPlayer(dist, radius) {
  if (radius == null) return false;
  return dist < radius;
}

/**
 * Second Wind, as the practice striker's killing blow: once per
 * visit, a blow that would kill leaves the walker at 1 HP.
 * Returns { hp, saved }.
 */
export function secondWindSave(hp, dmg, used) {
  if (!used && hp - dmg <= 0) return { hp: 1, saved: true };
  return { hp: Math.max(0, hp - dmg), saved: false };
}

/**
 * Stoneward, as the practice striker's blow: once every 20 s, a blow
 * is turned aside entirely. Returns { blocked, lastBlockMs }.
 */
export function stonewardBlock(nowMs, lastBlockMs) {
  if (lastBlockMs == null) return { blocked: true, lastBlockMs: nowMs };
  if (nowMs - lastBlockMs >= 20000) return { blocked: true, lastBlockMs: nowMs };
  return { blocked: false, lastBlockMs };
}
