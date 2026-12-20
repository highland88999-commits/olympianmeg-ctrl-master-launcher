// lib/guillotine/leaderboard.js — most beheadings board
// (Merlin, Dec 20 2026): "Add a leaderboard for most amount of
// beheadings... the leader is king Louis the IV."
//
// King Louis the IV is seeded at the top with the Place de la
// Concorde record — 1,119 executions on that plaza (the Paris
// research figure) — flagged in the UI as the house record to
// beat, not a claim about the king's own hand. The player's own
// beheading count (every Head Chop chop, all time) persists on
// this device and syncs to the account when signed in
// (account-sync `guillotine` bundle, max-wins merge so a stale
// device can never lower the count).
//
// Pure helpers only — storage/account glue lives in the page.

export const GUILLOTINE_LEADER = Object.freeze({
  name: 'King Louis the IV',
  beheadings: 1119,
  note: 'House record — executions at Place de la Concorde. Beat it.',
});

export const GUILLOTINE_STORAGE_KEY = 'olympus.guillotine.beheadings';

export function sanitizeBeheadings(value) {
  const n = Math.floor(Number(value) || 0);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100000000) : 0;
}

/** Merge device + account counts: the higher count stands. */
export function mergeBeheadings(local, account) {
  return Math.max(sanitizeBeheadings(local), sanitizeBeheadings(account));
}

/**
 * The board: seeded leader + the player, ranked. The player
 * takes the crown only by passing the house record.
 */
export function beheadingBoard(playerCount, playerName = 'You') {
  const rows = [
    { name: GUILLOTINE_LEADER.name, beheadings: GUILLOTINE_LEADER.beheadings, leader: true },
    { name: playerName || 'You', beheadings: sanitizeBeheadings(playerCount), you: true },
  ].sort((a, b) => b.beheadings - a.beheadings);
  return rows.map((row, i) => ({ ...row, rank: i + 1 }));
}
