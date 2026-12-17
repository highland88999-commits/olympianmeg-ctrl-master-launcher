// lib/trampoline/reward.js — Trampoline run credit (Merlin, Dec 16
// 2026: "coming-soon wired properly, crediting server gold").
// Pure: server recomputes score from the run's numbers, never trusts
// a client-sent gold amount. Rate is DERIVED + FLAGGED for Merlin to
// ratify, same honesty rule as Labyrinth/EndScreen previews.

export const TRAMPOLINE_REWARD_FLAGGED = Object.freeze({
  pointsPerGold: 4, // 1 gold per 4 score points
  capPerRun: 250,
  capPerDay: 500,
  flagged: true,
  note: 'Derived rate — Merlin to ratify. 1 gold per 4 points, cap 250/run, 500/day.',
});

export const TRAMPOLINE_LIMITS = Object.freeze({
  peakMax: 265, // goal 240m + overshoot margin
  starsMax: 80,
  bouncesMax: 3000,
  secondsMin: 3,
  secondsMax: 3600,
});

/** Score from real run numbers — mirrors engine scoreOf. */
export function trampolineScore({ peak = 0, stars = 0 } = {}) {
  return Math.floor(peak) + Math.floor(stars) * 25;
}

export function trampolineGoldFor({ peak = 0, stars = 0 } = {}) {
  const score = trampolineScore({ peak, stars });
  if (score <= 0) return 0;
  return Math.min(
    TRAMPOLINE_REWARD_FLAGGED.capPerRun,
    Math.floor(score / TRAMPOLINE_REWARD_FLAGGED.pointsPerGold),
  );
}

/** Plausibility gate: bounds + victory/peak agreement + time/bounce
 *  sanity. Loose on purpose — caps + idempotency bound the farming. */
export function trampolineRunPlausible({ peak, stars, bounces, seconds, victory } = {}) {
  const nums = [peak, stars, bounces, seconds];
  if (!nums.every((n) => Number.isFinite(n))) return false;
  if (peak < 0 || peak > TRAMPOLINE_LIMITS.peakMax) return false;
  if (stars < 0 || stars > TRAMPOLINE_LIMITS.starsMax) return false;
  if (bounces < 0 || bounces > TRAMPOLINE_LIMITS.bouncesMax) return false;
  if (seconds < TRAMPOLINE_LIMITS.secondsMin || seconds > TRAMPOLINE_LIMITS.secondsMax) return false;
  if (victory && peak < 240) return false;
  // Climbing takes bounces and time: a 240m peak in 3 bounces / 4s
  // is not a run, it is a claim.
  if (peak > 60 && bounces < Math.floor(peak / 30)) return false;
  if (peak > 60 && seconds < peak / 12) return false;
  return true;
}
