// lib/friends.js — isomorphic helpers for the friends system.
// Pure validation + friendship math runs anywhere (unit-tested, no DOM).
// Server functions take the service-role client as a param — this module
// never imports server-only modules at top level, so it also loads in
// plain Node (tests) and in client components. Client fetch helpers take
// the supabase access token, like lib/notifications.js.

export const FRIENDSHIP_STATUSES = ['pending', 'accepted', 'declined', 'blocked'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v) {
  return typeof v === 'string' && UUID_RE.test(v);
}

// Search input: letters, digits, underscore, dash, spaces only — this keeps
// the postgrest .or() filter syntax safe. Minimum 2 characters.
export function normalizeSearchQuery(q) {
  const s = String(q || '')
    .trim()
    .replace(/[^a-zA-Z0-9_ \-]/g, '')
    .replace(/\s+/g, ' ');
  return s.length >= 2 ? s.slice(0, 40) : '';
}

/** Canonical unordered pair key — mirrors the SQL unique index on the pair. */
export function pairKey(a, b) {
  const [x, y] = [String(a), String(b)].sort();
  return `${x}:${y}`;
}

export function validateFriendRequest(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { addressee_id } = body;
  if (!isUuid(addressee_id)) return { ok: false, error: 'addressee_id must be a UUID.' };
  return { ok: true, value: { addressee_id } };
}

export function validateFriendRespond(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { friendship_id, action } = body;
  if (!isUuid(friendship_id)) return { ok: false, error: 'friendship_id must be a UUID.' };
  if (action !== 'accept' && action !== 'decline') {
    return { ok: false, error: "action must be 'accept' or 'decline'." };
  }
  return { ok: true, value: { friendship_id, action } };
}

export function validateCallInvite(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { friend_id, room_code } = body;
  if (!isUuid(friend_id)) return { ok: false, error: 'friend_id must be a UUID.' };
  if (typeof room_code !== 'string' || !/^[A-Z0-9]{6}$/.test(room_code)) {
    return { ok: false, error: 'room_code must be a 6-character code.' };
  }
  return { ok: true, value: { friend_id, room_code } };
}

/** The other party's user id in a friendship row, from my perspective. */
export function counterpartId(row, myId) {
  if (!row || !myId) return null;
  if (row.requester_id === myId) return row.addressee_id;
  if (row.addressee_id === myId) return row.requester_id;
  return null;
}

/** Pick the display profile for a user: prefer personal, fall back to any row. */
export function pickProfile(rows) {
  if (!rows || !rows.length) return null;
  return rows.find((r) => r.type === 'personal') || rows[0];
}

export function toFriendView(userId, profile) {
  return {
    user_id: userId,
    username: (profile && profile.username) || 'player',
    display_name: (profile && (profile.display_name || profile.username)) || 'Player',
    avatar_url: (profile && profile.avatar_url) || null,
    // Profile type drives the public profile URL: personal -> /u/[username],
    // business-only -> /u/[username]?v=business (the personal URL would 404).
    type: (profile && profile.type) || null,
  };
}

/** Public profile URL for a friend view — always resolves (no 404s). */
export function profileUrl(view) {
  // One canonical profile (Merlin Dec 19).
  const slug = encodeURIComponent((view && view.username) || 'player');
  return view && view.type === 'business' ? `/profile?username=${slug}&v=business` : `/profile?username=${slug}`;
}

// ---------------------------------------------------------------------------
// Server functions — pass the service-role client as `admin`.
// ---------------------------------------------------------------------------

function codedError(message, status) {
  const e = new Error(message);
  e.status = status;
  return e;
}

/** Every friendship row I am a party to. */
export async function listMyFriendships(admin, userId) {
  // NOTE: Do NOT add .order() here — PostgREST returns [] when .or() is
  // combined with .order() on this table (diagnosed 2026-10-02). Sort in JS
  // if needed.
  const { data, error } = await admin
    .from('friendships')
    .select('*')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  if (error) throw error;
  const rows = data || [];
  rows.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  return rows;
}

export async function getDisplayProfile(admin, userId) {
  const { data, error } = await admin
    .from('user_profiles')
    .select('user_id, username, display_name, avatar_url, type')
    .eq('user_id', userId);
  if (error) throw error;
  return pickProfile(data || []);
}

/**
 * Create (or rekindle) a friend request. Handles the declined-then-retry
 * case by refreshing the old row with the new requester. Throws coded
 * errors (e.status) for 403/404/409 cases.
 */
export async function createFriendRequest(admin, { requesterId, addresseeId }) {
  const mine = await listMyFriendships(admin, requesterId);
  const existing = mine.find(
    (r) => pairKey(r.requester_id, r.addressee_id) === pairKey(requesterId, addresseeId)
  );
  if (existing) {
    if (existing.status === 'accepted') throw codedError('You are already friends.', 409);
    if (existing.status === 'pending') throw codedError('A request is already pending.', 409);
    if (existing.status === 'blocked') throw codedError('This player is unavailable.', 403);
    // declined -> re-request: refresh the row with the new requester
    const { data, error } = await admin
      .from('friendships')
      .update({
        requester_id: requesterId,
        addressee_id: addresseeId,
        status: 'pending',
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw error;
    return { friendship: data, created: false, rekindled: true };
  }
  const { data, error } = await admin
    .from('friendships')
    .insert({ requester_id: requesterId, addressee_id: addresseeId, status: 'pending' })
    .select('*')
    .single();
  if (error) throw error;
  return { friendship: data, created: true, rekindled: false };
}

/** Addressee answers a pending request. Idempotent: non-pending rows pass through. */
export async function respondToFriendship(admin, { userId, friendshipId, action }) {
  const { data: row, error } = await admin
    .from('friendships')
    .select('*')
    .eq('id', friendshipId)
    .maybeSingle();
  if (error) throw error;
  if (!row) throw codedError('Friend request not found.', 404);
  if (row.addressee_id !== userId) {
    throw codedError('Only the recipient can answer this request.', 403);
  }
  if (row.status !== 'pending') return { friendship: row, changed: false };
  const { data, error: upErr } = await admin
    .from('friendships')
    .update({
      status: action === 'accept' ? 'accepted' : 'declined',
      updated_at: new Date().toISOString(),
    })
    .eq('id', friendshipId)
    .select('*')
    .single();
  if (upErr) throw upErr;
  return { friendship: data, changed: true };
}

/**
 * Full answer flow: write the friendship row, mark the matching
 * friend_request notification(s) handled+read, and notify the requester
 * when accepted. Used by POST /api/friends/respond and by the
 * notifications PATCH accept path.
 */
export async function answerFriendRequest(admin, { userId, friendshipId, action }) {
  const { friendship, changed } = await respondToFriendship(admin, { userId, friendshipId, action });
  await markFriendshipNotificationsHandled(admin, {
    userId,
    friendshipId: friendship.id,
    decision: action,
  });
  if (changed && action === 'accept') {
    const me = await getDisplayProfile(admin, userId);
    await notifyFriendAccepted(admin, {
      recipientId: friendship.requester_id,
      actorId: userId,
      actorName: (me && (me.display_name || me.username)) || 'A player',
      friendshipId: friendship.id,
    });
  }
  return { friendship, changed };
}

/** Accepted friends with display profiles. */
export async function listFriends(admin, { userId }) {
  const mine = await listMyFriendships(admin, userId);
  const ids = [
    ...new Set(
      mine
        .filter((r) => r.status === 'accepted')
        .map((r) => counterpartId(r, userId))
        .filter(Boolean)
    ),
  ];
  if (!ids.length) return [];
  const { data, error } = await admin
    .from('user_profiles')
    .select('user_id, username, display_name, avatar_url, type')
    .in('user_id', ids);
  if (error) throw error;
  const byUser = {};
  for (const p of data || []) (byUser[p.user_id] = byUser[p.user_id] || []).push(p);
  return ids.map((id) => toFriendView(id, pickProfile(byUser[id])));
}

/** Incoming pending requests with the requester's display profile. */
export async function listPendingRequests(admin, { userId }) {
  const { data, error } = await admin
    .from('friendships')
    .select('*')
    .eq('addressee_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const ids = [...new Set(rows.map((r) => r.requester_id))];
  const byUser = {};
  if (ids.length) {
    const { data: profs, error: pErr } = await admin
      .from('user_profiles')
      .select('user_id, username, display_name, avatar_url, type')
      .in('user_id', ids);
    if (pErr) throw pErr;
    for (const p of profs || []) (byUser[p.user_id] = byUser[p.user_id] || []).push(p);
  }
  return rows.map((r) => ({
    friendship_id: r.id,
    created_at: r.created_at,
    requester: toFriendView(r.requester_id, pickProfile(byUser[r.requester_id])),
  }));
}

/** Player search: ilike over username/display_name, minus self and anyone
 *  already connected (any status). Returns at most 20. */
export async function searchPlayers(admin, { userId, q }) {
  const query = normalizeSearchQuery(q);
  if (!query) return [];
  const like = `%${query}%`;
  const { data, error } = await admin
    .from('user_profiles')
    .select('user_id, username, display_name, avatar_url, type')
    .or(`username.ilike.${like},display_name.ilike.${like}`)
    .limit(40);
  if (error) throw error;
  const mine = await listMyFriendships(admin, userId);
  const excluded = new Set([userId]);
  for (const r of mine) {
    const c = counterpartId(r, userId);
    if (c) excluded.add(c);
  }
  const byUser = {};
  for (const p of data || []) {
    if (excluded.has(p.user_id)) continue;
    (byUser[p.user_id] = byUser[p.user_id] || []).push(p);
  }
  return Object.keys(byUser)
    .slice(0, 20)
    .map((id) => toFriendView(id, pickProfile(byUser[id])));
}

// ---------------------------------------------------------------------------
// Notification writers (service-role inserts; notifications RLS has no client
// INSERT, so these must run server-side).
// ---------------------------------------------------------------------------

export async function notifyFriendRequest(admin, { recipientId, actorId, actorName, friendshipId }) {
  const { error } = await admin.from('notifications').insert({
    recipient_id: recipientId,
    type: 'friend_request',
    title: `${actorName} wants to be friends`,
    body: 'Accept to add them as a friend — then you can summon each other in Order 67.',
    actor_id: actorId,
    meta: { friendship_id: friendshipId, kind: 'friend-request' },
  });
  if (error) throw error;
}

export async function notifyFriendAccepted(admin, { recipientId, actorId, actorName, friendshipId }) {
  const { error } = await admin.from('notifications').insert({
    recipient_id: recipientId,
    type: 'system',
    title: `${actorName} accepted your friend request`,
    body: 'You are friends now — summon them from Order 67.',
    actor_id: actorId,
    meta: { friendship_id: friendshipId, kind: 'friend-accepted' },
  });
  if (error) throw error;
}

export async function notifyCallInvite(admin, { recipientId, actorId, actorName, roomCode }) {
  const { error } = await admin.from('notifications').insert({
    recipient_id: recipientId,
    type: 'system',
    title: 'Incoming hologram call',
    body: `${actorName} summons you to Order 67 — enter code ${roomCode} on your throne room screen.`,
    actor_id: actorId,
    meta: { kind: 'order67-invite', room_code: roomCode },
  });
  if (error) throw error;
}

/** Stamp the friend_request notification(s) for a friendship handled+read. */
export async function markFriendshipNotificationsHandled(admin, { userId, friendshipId, decision }) {
  const { data, error } = await admin
    .from('notifications')
    .select('id, meta')
    .eq('recipient_id', userId)
    .eq('type', 'friend_request');
  if (error) throw error;
  for (const n of data || []) {
    if (n.meta && n.meta.friendship_id === friendshipId) {
      const { error: upErr } = await admin
        .from('notifications')
        .update({ read: true, meta: { ...n.meta, handled: true, decision } })
        .eq('id', n.id);
      if (upErr) throw upErr;
    }
  }
}

// ---------------------------------------------------------------------------
// Client helpers (browser only; pass the supabase access token).
// ---------------------------------------------------------------------------

async function authed(token, path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    cache: 'no-store', // never serve a stale cached API GET (Safari)
    headers: {
      ...(opts.headers || {}),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
  return data;
}

export function fetchFriends(token) {
  return authed(token, '/api/friends');
}

/** One user's friends (for profile pages) — block-aware on the server. */
export function fetchFriendsOf(token, userId) {
  return authed(token, `/api/friends/of?user_id=${encodeURIComponent(userId)}`);
}

export function fetchPendingRequests(token) {
  return authed(token, '/api/friends/pending');
}

export function searchPlayersClient(token, q) {
  return authed(token, `/api/friends/search?q=${encodeURIComponent(q)}`);
}

export function sendFriendRequest(token, addressee_id) {
  return authed(token, '/api/friends/request', {
    method: 'POST',
    body: JSON.stringify({ addressee_id }),
  });
}

export function respondToFriendshipClient(token, friendship_id, action) {
  return authed(token, '/api/friends/respond', {
    method: 'POST',
    body: JSON.stringify({ friendship_id, action }),
  });
}

export function sendCallInvite(token, friend_id, room_code) {
  return authed(token, '/api/friends/invite', {
    method: 'POST',
    body: JSON.stringify({ friend_id, room_code }),
  });
}

// ---------------------------------------------------------------------------
// Blocking — reuses the friendships table (status 'blocked' is already in the
// check constraint; no migration needed). Convention: a blocked row is always
// stored with requester_id = the blocker, addressee_id = the blocked user,
// so "my blocked list" is a single indexed query. Blocking is silent: no
// notification is ever written for the blocked user. Unblock deletes the row
// (it does NOT restore a friendship — both sides must re-add).
// ---------------------------------------------------------------------------

export function validateBlockBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { friend_id } = body;
  if (!isUuid(friend_id)) return { ok: false, error: 'friend_id must be a UUID.' };
  return { ok: true, value: { friend_id } };
}

/** True when this row is a block (either direction — a block severs both ways). */
export function isBlockedRow(row) {
  return !!row && row.status === 'blocked';
}

/** True when the pair (me, other) has a blocked row, either direction. */
export function isBlockedPair(rows, me, other) {
  const key = pairKey(me, other);
  return (rows || []).some(
    (r) => r.status === 'blocked' && pairKey(r.requester_id, r.addressee_id) === key
  );
}

// --- server functions (service-role client; RLS is bypassed here, rules enforced in code) ---

/**
 * Block `blockedId` as `blockerId`. Any existing row between the pair (friend,
 * pending, declined) becomes the block row, re-pointed at the blocker — the
 * friendship is severed. Silent: the blocked user is never notified; the
 * blocker's own pending request notifications from them are quietly dismissed.
 */
export async function blockUser(admin, { blockerId, blockedId }) {
  if (!blockerId || !blockedId) throw codedError('Two users are required.', 400);
  if (blockerId === blockedId) throw codedError('You cannot block yourself.', 400);
  const target = await getDisplayProfile(admin, blockedId);
  if (!target) throw codedError('Player not found.', 404);
  const mine = await listMyFriendships(admin, blockerId);
  const existing = mine.find(
    (r) => pairKey(r.requester_id, r.addressee_id) === pairKey(blockerId, blockedId)
  );
  const now = new Date().toISOString();
  let row;
  if (existing) {
    const { data, error } = await admin
      .from('friendships')
      .update({
        requester_id: blockerId,
        addressee_id: blockedId,
        status: 'blocked',
        updated_at: now,
      })
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw error;
    row = data;
  } else {
    const { data, error } = await admin
      .from('friendships')
      .insert({ requester_id: blockerId, addressee_id: blockedId, status: 'blocked' })
      .select('*')
      .single();
    if (error) throw error;
    row = data;
  }
  await silenceNotificationsFrom(admin, { userId: blockerId, actorId: blockedId });
  return { friendship: row };
}

/** Unblock: only the blocker can lift it; deletes the row (no auto re-friend). */
export async function unblockUser(admin, { blockerId, blockedId }) {
  const { data, error } = await admin
    .from('friendships')
    .delete()
    .eq('requester_id', blockerId)
    .eq('addressee_id', blockedId)
    .eq('status', 'blocked')
    .select('id');
  if (error) throw error;
  if (!data || !data.length) throw codedError('Nothing to unblock.', 404);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Remove (unfriend) — deletes my accepted friendship row with the other user,
// from either side of the row. Blocks, pending requests, and declines are
// untouched (they have their own flows). Silent: no notification is written;
// re-adding later is a fresh request.
// ---------------------------------------------------------------------------

export function validateRemoveFriendBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { friend_id } = body;
  if (!isUuid(friend_id)) return { ok: false, error: 'friend_id must be a UUID.' };
  return { ok: true, value: { friend_id } };
}

/** Delete my accepted friendship with `friendId` (either direction). 404 when none. */
export async function removeFriend(admin, { userId, friendId }) {
  if (!userId || !friendId) throw codedError('Two users are required.', 400);
  if (userId === friendId) throw codedError('You cannot remove yourself.', 400);
  const mine = await listMyFriendships(admin, userId);
  const row = mine.find(
    (r) =>
      r.status === 'accepted' &&
      pairKey(r.requester_id, r.addressee_id) === pairKey(userId, friendId)
  );
  if (!row) throw codedError('You are not friends with this player.', 404);
  const { error } = await admin.from('friendships').delete().eq('id', row.id);
  if (error) throw error;
  return { ok: true, friend_id: friendId };
}

/** Users I blocked, with display profiles (newest first). */
export async function listBlockedUsers(admin, { userId }) {
  const { data, error } = await admin
    .from('friendships')
    .select('*')
    .eq('requester_id', userId)
    .eq('status', 'blocked')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  const rows = data || [];
  const ids = [...new Set(rows.map((r) => r.addressee_id))];
  const byUser = {};
  if (ids.length) {
    const { data: profs, error: pErr } = await admin
      .from('user_profiles')
      .select('user_id, username, display_name, avatar_url, type')
      .in('user_id', ids);
    if (pErr) throw pErr;
    for (const p of profs || []) (byUser[p.user_id] = byUser[p.user_id] || []).push(p);
  }
  const blockedAt = {};
  for (const r of rows) blockedAt[r.addressee_id] = r.updated_at;
  return ids.map((id) => ({ ...toFriendView(id, pickProfile(byUser[id])), blocked_at: blockedAt[id] || null }));
}

/**
 * Quietly dismiss my unhandled friend_request notifications from `actorId`
 * (used on block — the bell stops nagging, the other user hears nothing).
 */
export async function silenceNotificationsFrom(admin, { userId, actorId }) {
  const { data, error } = await admin
    .from('notifications')
    .select('id, meta')
    .eq('recipient_id', userId)
    .eq('actor_id', actorId)
    .eq('type', 'friend_request');
  if (error) throw error;
  for (const n of data || []) {
    if (n.meta && n.meta.handled) continue;
    const { error: upErr } = await admin
      .from('notifications')
      .update({ read: true, meta: { ...(n.meta || {}), handled: true, decision: 'dismissed' } })
      .eq('id', n.id);
    if (upErr) throw upErr;
  }
}

// --- client helpers ---

export function blockUserClient(token, friend_id) {
  return authed(token, '/api/friends/block', {
    method: 'POST',
    body: JSON.stringify({ friend_id }),
  });
}

export function unblockUserClient(token, friend_id) {
  return authed(token, '/api/friends/unblock', {
    method: 'POST',
    body: JSON.stringify({ friend_id }),
  });
}

export function removeFriendClient(token, friend_id) {
  return authed(token, '/api/friends/remove', {
    method: 'POST',
    body: JSON.stringify({ friend_id }),
  });
}

export function fetchBlockedClient(token) {
  return authed(token, '/api/friends/blocked');
}

// ---------------------------------------------------------------------------
// Presence (Dec 16): heartbeat into user_presence (supabase/friends-presence.sql,
// staged — needs Merlin green light). Until that SQL runs, presence reads
// degrade honestly to online:false / last_seen:null, never fake green dots.
// ---------------------------------------------------------------------------
export const ONLINE_MS = 90000;
export function isOnline(lastSeen, nowMs = Date.now()) {
  const t = Date.parse(lastSeen || '');
  return Number.isFinite(t) && nowMs - t <= ONLINE_MS;
}
export function withPresence(friends, presenceRows, nowMs = Date.now()) {
  const byId = {};
  for (const r of presenceRows || []) byId[r.user_id] = r;
  return (friends || []).map((f) => {
    const p = byId[f.user_id];
    return { ...f, online: p ? isOnline(p.last_seen, nowMs) : false,
      last_seen: p ? p.last_seen : null, realm: p ? (p.realm || null) : null };
  });
}
/** Server: presence rows for ids; missing table -> [] (honest offline). */
export async function listPresence(admin, ids) {
  if (!ids || !ids.length) return [];
  const { data, error } = await admin.from('user_presence')
    .select('user_id,last_seen,realm').in('user_id', ids);
  if (error) return [];
  return data || [];
}
export function heartbeatPresence(token, realm) {
  return authed(token, '/api/friends/presence', {
    method: 'POST', body: JSON.stringify({ realm: realm || null }),
  }).catch(() => null); // presence is best-effort, never breaks a page
}
// P2P programs that register friend state through this one graph.
export const P2P_FRIEND_PROGRAMS = [
  { id: 'beer-pong', label: 'Beer Pong', href: '/beer-pong' },
  { id: 'order-67', label: 'Holo Calls (Order 67)', href: '/order-67' },
  { id: 'agora', label: 'Agora', href: '/agora/people' },
  { id: 'battleship', label: 'Battleship', href: '/battleship/profile' },
  { id: 'volleyball', label: 'Volleyball', href: '/volleyball' },
];
