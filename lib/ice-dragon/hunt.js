// lib/ice-dragon/hunt.js — Ice Dragon PvP hunt law (Merlin,
// Dec 25 2026): find the program, pick a friend, set the dragon
// on them anywhere in Olympus.
//
// Storage rides the existing notifications ledger (type
// 'system', meta.kind 'ice-dragon-hunt') — no new SQL. The hunt
// row is addressed to the target with the sender as actor; its
// meta carries status/outcome, and resolving writes a result
// notification back to the sender. Presence (user_presence.realm)
// tells the dragon where the target is; lib/hunters/navigation
// flies it there.
//
// Pure helpers only — the API route owns auth/friendship checks,
// the overlay owns the fight. Numbers derived, Merlin to ratify.

import { isUuid } from '../friends.js';
import { normalizeRealmRoute } from '../hunters/navigation.js';

export const HUNT_KIND = 'ice-dragon-hunt';
export const HUNT_RESULT_KIND = 'ice-dragon-hunt-result';
export const HUNT_TTL_MS = 30 * 60 * 1000; // a hunt waits half an hour
export const HUNT_COOLDOWN_MS = 10 * 60 * 1000; // same pair, derived
export const HUNT_OUTCOMES = Object.freeze(['caught', 'escaped', 'defeated', 'recalled']);

export function validateHuntCreate(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  if (!isUuid(body.friend_id)) return { ok: false, error: 'friend_id must be a UUID.' };
  return { ok: true, value: { friend_id: body.friend_id } };
}

export function validateHuntResolve(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  if (!isUuid(body.hunt_id)) return { ok: false, error: 'hunt_id must be a UUID.' };
  if (!HUNT_OUTCOMES.includes(body.outcome)) {
    return { ok: false, error: `outcome must be one of: ${HUNT_OUTCOMES.join(', ')}.` };
  }
  return {
    ok: true,
    value: {
      hunt_id: body.hunt_id,
      outcome: body.outcome,
      realm: normalizeRealmRoute(typeof body.realm === 'string' ? body.realm : '/'),
    },
  };
}

export function buildHuntMeta({ senderId, senderName, targetId, targetName, senderRealm, targetRealm, targetOnline, now = Date.now() }) {
  return {
    kind: HUNT_KIND,
    status: 'hunting',
    sender_id: senderId,
    sender_name: senderName || 'A friend',
    target_id: targetId,
    target_name: targetName || 'Friend',
    sender_realm: normalizeRealmRoute(senderRealm || '/ice-dragon'),
    target_realm: targetRealm ? normalizeRealmRoute(targetRealm) : null,
    target_online: targetOnline === true,
    created_at: new Date(now).toISOString(),
    expires_at: new Date(now + HUNT_TTL_MS).toISOString(),
    outcome: null,
    resolved_at: null,
    resolved_realm: null,
  };
}

/** A notifications row -> a hunt view for `myId`, or null. */
export function huntFromNotification(row, myId, now = Date.now()) {
  if (!row || !row.meta || row.meta.kind !== HUNT_KIND) return null;
  const meta = row.meta;
  const expiresAt = Date.parse(meta.expires_at || '');
  const expired = Number.isFinite(expiresAt) && now > expiresAt;
  const status = meta.status === 'resolved' ? 'resolved' : expired ? 'expired' : 'hunting';
  return {
    id: row.id,
    role: row.recipient_id === myId ? 'target' : row.actor_id === myId ? 'sender' : null,
    status,
    active: status === 'hunting',
    outcome: meta.outcome || null,
    sender_id: meta.sender_id || row.actor_id || null,
    sender_name: meta.sender_name || 'A friend',
    target_id: meta.target_id || row.recipient_id || null,
    target_name: meta.target_name || 'Friend',
    sender_realm: normalizeRealmRoute(meta.sender_realm || '/ice-dragon'),
    target_realm: meta.target_realm ? normalizeRealmRoute(meta.target_realm) : null,
    target_online: meta.target_online === true,
    created_at: meta.created_at || row.created_at || null,
    expires_at: meta.expires_at || null,
    resolved_at: meta.resolved_at || null,
    resolved_realm: meta.resolved_realm ? normalizeRealmRoute(meta.resolved_realm) : null,
  };
}

/**
 * May senderId set the dragon on targetId right now, given the
 * pair's recent hunts (views)? One active hunt per sender, one
 * per target, and a cooldown between hunts on the same friend —
 * a dragon is a PvP strike, not a spam button.
 */
export function canSendHunt(hunts, { senderId, targetId, now = Date.now() } = {}) {
  const list = (hunts || []).filter(Boolean);
  if (list.some((h) => h.active && h.sender_id === senderId)) {
    return { ok: false, reason: 'Your dragon is already hunting. Recall it or let the hunt finish first.' };
  }
  if (list.some((h) => h.active && h.target_id === targetId)) {
    return { ok: false, reason: 'The dragon is already on them.' };
  }
  const lastPair = list
    .filter((h) => h.sender_id === senderId && h.target_id === targetId && h.created_at)
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
  if (lastPair) {
    const since = now - Date.parse(lastPair.created_at);
    if (since < HUNT_COOLDOWN_MS) {
      const mins = Math.max(1, Math.ceil((HUNT_COOLDOWN_MS - since) / 60000));
      return { ok: false, reason: `The dragon is resting. It can hunt them again in about ${mins} minute${mins === 1 ? '' : 's'}.` };
    }
  }
  return { ok: true };
}

export function huntResultText(hunt) {
  const who = hunt?.target_name || 'Your friend';
  switch (hunt?.outcome) {
    case 'caught': return `The Glacial Dragon caught ${who}.`;
    case 'defeated': return `${who} drove the Glacial Dragon off.`;
    case 'escaped': return `${who} escaped the Glacial Dragon.`;
    case 'recalled': return 'You recalled the Glacial Dragon.';
    default: return 'The hunt is over.';
  }
}
