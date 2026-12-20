// lib/agora/social.js — AGORA social-graph pure logic (headless-testable).
//
// The follow graph lives in public.agora_follows (supabase/agora-follows.sql,
// now running; if the table is ever missing, every follow surface says
// the table is not switched on yet instead of pretending). These helpers
// decide what
// state a follow control is in and how counts move, so the components stay
// thin and the honesty rules are testable without a database.

/**
 * True when a Supabase/PostgREST error means "that table does not exist
 * yet" — i.e. the staged SQL has not been run. Covers Postgres 42P01
 * (undefined_table) and PostgREST PGRST205 (table not in schema cache),
 * plus the message shapes both produce.
 */
export function isMissingTableError(err) {
  if (!err) return false;
  const code = String(err.code || '');
  if (code === '42P01' || code === 'PGRST205') return true;
  const msg = String(err.message || err || '');
  return /relation .* does not exist/i.test(msg)
    || /could not find the table/i.test(msg)
    || /schema cache/i.test(msg);
}

/**
 * Classify a database error for display:
 *  - 'missing'  the table is not there yet (staged SQL not run)
 *  - 'error'    anything else (network, RLS, …) — still not "empty"
 * A failed query must NEVER be rendered as an empty feed/list: empty is a
 * claim about the world, an error is a claim about us.
 */
export function classifyDbError(err) {
  if (!err) return null;
  return isMissingTableError(err) ? 'missing' : 'error';
}

/**
 * What a follow control should show.
 *  viewerId/targetId: auth user ids (null viewer = signed out)
 *  following: true/false when known, null when not loaded yet
 *  backendReady: false when agora_follows is missing (SQL not run)
 * Returns: 'self' | 'sign-in' | 'offline' | 'loading' | 'follow' | 'following'
 */
export function followButtonState({ viewerId, targetId, following, backendReady }) {
  if (!targetId) return 'offline';
  if (viewerId && viewerId === targetId) return 'self';
  if (backendReady === false) return 'offline';
  if (!viewerId) return 'sign-in';
  if (following === null || following === undefined) return 'loading';
  return following ? 'following' : 'follow';
}

/** Counts after a follow/unfollow lands. Never below zero, never NaN. */
export function applyFollowToggle(counts, nowFollowing) {
  const followers = Math.max(0, Math.floor(counts?.followers) || 0);
  const followingCount = Math.max(0, Math.floor(counts?.following) || 0);
  return {
    followers: Math.max(0, followers + (nowFollowing ? 1 : -1)),
    following: followingCount,
  };
}

/** Ids a viewer follows, from agora_follows rows. Deduped, junk dropped. */
export function followingIdsFromRows(rows) {
  const ids = [];
  const seen = new Set();
  for (const r of rows || []) {
    const id = r && r.following_id;
    if (typeof id === 'string' && id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

/**
 * Next like state after a toggle succeeds. The count moves only on a
 * confirmed write — callers must not apply this optimistically and then
 * swallow a failed insert/delete (that is how counts drift from truth).
 */
export function nextLikeState({ liked, likeCount }) {
  const n = Math.max(0, Math.floor(likeCount) || 0);
  return liked
    ? { liked: false, likeCount: Math.max(0, n - 1) }
    : { liked: true, likeCount: n + 1 };
}
