// lib/astra/board.js
// Pure leaderboard helpers for Astra. No DOM, no network — shared by
// the game page, the leaderboard API route, and the headless tests.
// Astra's score is drones downed (kills); higher wins, level reached
// breaks ties, then earliest run.

export const MAX_USERNAME_LEN = 24;
export const MAX_SCORE = 1000000; // generous ceiling for an endless patrol
export const MAX_LEVEL = 1000;
export const BOARD_LIMIT = 10; // global top-10

/** Keep only sane entries, sorted best-first, capped at the board limit. */
export function topEntries(rows, limit = BOARD_LIMIT) {
  const clean = (rows || [])
    .filter(
      (r) =>
        r &&
        typeof r.username === 'string' &&
        r.username.trim().length >= 1 &&
        Number.isFinite(Number(r.score)) &&
        Number(r.score) >= 0 &&
        Number(r.score) <= MAX_SCORE
    )
    .map((r) => ({
      username: r.username.trim().slice(0, MAX_USERNAME_LEN),
      score: Math.floor(Number(r.score)),
      level: Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(r.level)) || 1)),
      created_at: r.created_at || null,
    }));
  clean.sort(
    (a, b) =>
      b.score - a.score ||
      b.level - a.level ||
      String(a.created_at || '').localeCompare(String(b.created_at || ''))
  );
  return clean.slice(0, Math.max(1, Math.min(50, Math.floor(limit) || BOARD_LIMIT)));
}

/** Validate a score submission body. Returns { ok, ... } or { ok:false, error }. */
export function validateScore(body) {
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const score = Number(body?.score);
  const level = Number(body?.level);
  if (!username || username.length > MAX_USERNAME_LEN) {
    return { ok: false, error: 'A display name (1–24 characters) is required.' };
  }
  if (!Number.isFinite(score) || score < 0 || score > MAX_SCORE || Math.floor(score) !== score) {
    return { ok: false, error: 'Score out of range.' };
  }
  if (!Number.isFinite(level) || level < 1 || level > MAX_LEVEL || Math.floor(level) !== level) {
    return { ok: false, error: 'Level out of range.' };
  }
  return { ok: true, username, score: Math.floor(score), level: Math.floor(level) };
}
