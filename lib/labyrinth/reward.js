// lib/labyrinth/reward.js — Labyrinth stage-clear gold (Dec 16).
// Merlin: "the crediting should happen". Rate DERIVED + FLAGGED for his
// ratification: base grows with stage depth, efficiency bonus from the
// real score, hard cap per stage and per day. Gold only, wallet-locked
// to the earning account (gold_apply ledger), never aether/money.
export const LABYRINTH_REWARD_FLAGGED = Object.freeze({
  basePerStage: 10,        // stage 1 base; +5 per deeper stage
  baseStep: 5,
  scoreDivisor: 20,        // efficiency bonus = floor(score / 20)
  capPerStage: 60,
  capPerDay: 200,          // gold_apply cap group 'labyrinth'
  flagged: true,
  note: 'Derived rate/caps — Merlin to ratify or replace.',
});

export function labyrinthStageScore({ stageIndex = 0, moves = 0, seconds = 0 } = {}) {
  return Math.max(0, 400 + stageIndex * 100 - moves * 2 - seconds);
}

export function labyrinthGoldFor({ stageIndex = 0, moves = 0, seconds = 0 } = {}) {
  const r = LABYRINTH_REWARD_FLAGGED;
  const base = r.basePerStage + stageIndex * r.baseStep;
  const bonus = Math.floor(labyrinthStageScore({ stageIndex, moves, seconds }) / r.scoreDivisor);
  return Math.max(1, Math.min(r.capPerStage, base + bonus));
}

/** Plausibility: a real win needs at least the shortest route's moves
 *  and a humanly possible pace (>=0.2s per move). */
export function labyrinthRunPlausible({ moves, seconds, minMoves }) {
  if (!Number.isInteger(moves) || !Number.isFinite(seconds)) return false;
  if (moves < minMoves || moves > minMoves * 20 + 500) return false;
  if (seconds < moves * 0.2 || seconds > 6 * 3600) return false;
  return true;
}
