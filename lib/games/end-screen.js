// lib/games/end-screen.js — universal victory/defeat end-screen logic.
// Pure (no DOM, no React): normalises a finished run into the shape
// components/games/EndScreen.jsx renders, and DERIVES reward previews
// from the run's own numbers.
//
// Honesty rules (house law):
//  - Rewards here are DERIVED and FLAGGED, never granted. Every reward
//    carries granted:false and status:'derived-preview' until a server
//    route actually credits it; the UI labels it "preview — not
//    credited yet" so no player is told they own something they don't.
//  - Stats are the run's real numbers, passed in by the game. Nothing
//    is invented: a stat with no finite value is dropped, not faked.
//  - Prices/caps are Merlin's call: the gold preview rate below is a
//    flagged placeholder (REWARD_RATE_FLAGGED) for him to ratify, in
//    line with the standing 100 gold = $1 economy note. It previews
//    gold only — never aether, never real money.

export const OUTCOMES = Object.freeze(['victory', 'defeat', 'complete']);

// Placeholder preview rate, flagged for Merlin to ratify or replace.
// 1 point of run score previews as 1 gold, capped per run so a single
// marathon cannot preview an absurd amount. NOT a payout promise.
export const REWARD_RATE_FLAGGED = Object.freeze({
  goldPerPoint: 1,
  goldCapPerRun: 250,
  flagged: true,
  note: 'Derived preview only — rate and cap need Merlin\u2019s word before any crediting route exists.',
});

const DEFAULT_COPY = {
  victory: { title: 'VICTORY', subtitle: 'You did it.' },
  defeat: { title: 'DEFEAT', subtitle: 'Down, but not out. Run it again.' },
  complete: { title: 'COMPLETE', subtitle: 'Run finished.' },
};

function cleanStats(stats) {
  if (!Array.isArray(stats)) return [];
  const out = [];
  for (const s of stats) {
    if (!s || typeof s.label !== 'string' || !s.label.trim()) continue;
    const v = s.value;
    if (typeof v === 'number' && !Number.isFinite(v)) continue;
    if (v == null || v === '') continue;
    out.push({ label: s.label.trim(), value: String(v) });
    if (out.length >= 6) break; // 390px: six tiles max, never a wall
  }
  return out;
}

function cleanActions(actions) {
  if (!Array.isArray(actions)) return [];
  const out = [];
  for (const a of actions) {
    if (!a || typeof a.id !== 'string' || !a.id) continue;
    if (typeof a.label !== 'string' || !a.label.trim()) continue;
    out.push({
      id: a.id,
      label: a.label.trim(),
      primary: !!a.primary,
      // Honest coming-soon: an action with no handler is shown as
      // coming soon and disabled, never as a live button that lies.
      comingSoon: typeof a.onSelect !== 'function' && !a.href,
      href: typeof a.href === 'string' ? a.href : null,
    });
    if (out.length >= 4) break;
  }
  // Exactly one primary (the first marked, else the first live action).
  let seenPrimary = false;
  for (const a of out) {
    if (a.primary && !seenPrimary && !a.comingSoon) seenPrimary = true;
    else a.primary = false;
  }
  if (!seenPrimary) {
    const first = out.find((a) => !a.comingSoon);
    if (first) first.primary = true;
  }
  return out;
}

/**
 * Derive the flagged reward preview for a finished run.
 * score: the run's real score (finite number). Victory/complete runs
 * preview gold; a defeat previews nothing (no consolation invented).
 */
export function deriveRewards({ outcome = 'complete', score = 0 } = {}) {
  const rewards = [];
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  if (outcome !== 'defeat' && safeScore > 0) {
    const gold = Math.min(
      REWARD_RATE_FLAGGED.goldCapPerRun,
      safeScore * REWARD_RATE_FLAGGED.goldPerPoint
    );
    if (gold > 0) {
      rewards.push({
        id: 'gold-preview',
        label: 'Gold',
        amount: gold,
        iconSurface: 'end-reward-gold',
        granted: false,
        status: 'derived-preview',
        flagged: true,
        note: REWARD_RATE_FLAGGED.note,
      });
    }
  }
  return rewards;
}

/**
 * Normalise a finished run for EndScreen.
 * input: { outcome, title?, subtitle?, stats?, score?, rewards?,
 *          actions? } — rewards passed in are re-flagged unless the
 *          caller proves a grant (granted:true + status:'granted'),
 *          which only a server-confirmed credit may claim.
 */
export function buildEndScreen(input = {}) {
  const outcome = OUTCOMES.includes(input.outcome) ? input.outcome : 'complete';
  const copy = DEFAULT_COPY[outcome];
  const score = Number.isFinite(input.score) ? input.score : 0;

  let rewards;
  if (Array.isArray(input.rewards)) {
    rewards = input.rewards
      .filter((r) => r && typeof r.label === 'string' && Number.isFinite(r.amount) && r.amount > 0)
      .map((r) => ({
        id: typeof r.id === 'string' && r.id ? r.id : 'reward',
        label: r.label,
        amount: Math.floor(r.amount),
        iconSurface: typeof r.iconSurface === 'string' ? r.iconSurface : 'end-reward-gold',
        granted: r.granted === true && r.status === 'granted',
        status: r.granted === true && r.status === 'granted' ? 'granted' : 'derived-preview',
        flagged: !(r.granted === true && r.status === 'granted'),
        note: typeof r.note === 'string' ? r.note : REWARD_RATE_FLAGGED.note,
      }));
  } else {
    rewards = deriveRewards({ outcome, score });
  }

  return {
    outcome,
    title: typeof input.title === 'string' && input.title.trim() ? input.title.trim() : copy.title,
    subtitle:
      typeof input.subtitle === 'string' && input.subtitle.trim()
        ? input.subtitle.trim()
        : copy.subtitle,
    stats: cleanStats(input.stats),
    rewards,
    hasPreviewRewards: rewards.some((r) => !r.granted),
    actions: cleanActions(input.actions),
  };
}
