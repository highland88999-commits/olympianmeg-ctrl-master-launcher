// lib/social/holo-share.js — pure law for Holo tab sharing (Merlin
// Dec 21 2026): copy your own holo code, copy your referral link,
// paste a code to call/add, plus/check marker on a global-chat author.
// Referral credit rides the EXISTING affiliate system: the link is
// /?ref=<aff code>, captured on any landing page and bound to the
// sharer by ReferralCapture + /api/affiliates/bind. Attribution only —
// no payout is promised here; program rules live in /affiliates.
import { isAccountId, markerFor } from './presence-social.js';

export const COPY_FEEDBACK_MS = 2000;

export function referralLink(origin, code) {
  const c = String(code || '').trim();
  if (!c) return null;
  const o = String(origin || '').replace(/\/+$/, '');
  return `${o}/?ref=${encodeURIComponent(c)}`;
}

/** What the referral row says, honestly, for each real state. */
export function referralRowState({ signedIn, code, loading, error } = {}) {
  if (!signedIn) return 'signed-out';
  if (loading) return 'loading';
  if (error) return 'error';
  return code ? 'ready' : 'no-code';
}

export const REFERRAL_NOTE =
  'Anyone who joins Olympus through your link is credited to you as their referrer. ' +
  'Rewards follow the affiliate program rules — see Affiliates for your balance.';

/**
 * Parse a pasted code: a bare Olympus code (account id), or a pasted
 * link carrying one (?code= / ?holo= / trailing uuid). A referral
 * ?ref= link is NOT a holo code — said plainly, never misdialed.
 */
export function parsePastedCode(input) {
  const raw = String(input || '').trim();
  if (!raw) return { ok: false, reason: 'Paste their Olympus code first.' };
  if (isAccountId(raw)) return { ok: true, id: raw.toLowerCase() };
  let url = null;
  try { url = new URL(raw); } catch { /* not a link */ }
  if (url) {
    for (const key of ['code', 'holo', 'user']) {
      const v = (url.searchParams.get(key) || '').trim();
      if (isAccountId(v)) return { ok: true, id: v.toLowerCase() };
    }
    if (url.searchParams.get('ref')) {
      return { ok: false, reason: 'That is a referral link, not a holo code — open it to credit them, or paste their Olympus code.' };
    }
  }
  const m = raw.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (m && raw.length <= m[0].length + 8) return { ok: true, id: m[0].toLowerCase() };
  return { ok: false, reason: 'That does not look like an Olympus code.' };
}

/** Plus/check law for a global-chat message author (same markerFor). */
export function authorMarker({ meId, authorId, friendIds, sentIds, incomingIds, blockedIds } = {}) {
  const has = (s) => !!s && (typeof s.has === 'function' ? s.has(authorId) : s.includes(authorId));
  let friendship = null;
  if (has(friendIds)) friendship = { status: 'accepted' };
  else if (has(blockedIds)) friendship = { status: 'blocked' };
  else if (has(sentIds)) friendship = { status: 'pending', requester_id: meId };
  else if (has(incomingIds)) friendship = { status: 'pending', requester_id: authorId };
  return markerFor({ meId, peerId: authorId, friendship });
}
