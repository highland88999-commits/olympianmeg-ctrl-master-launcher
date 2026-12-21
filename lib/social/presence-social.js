// lib/social/presence-social.js — pure law for social presence:
// plus/check markers above player characters, Facebook-style banner
// queue, notification routing, invite validation. Headless-testable.

export const MARKER_FULL_M = 30; // full opacity inside this range
export const MARKER_GONE_M = 120; // faded out by here
export const BANNER_MS = 4500; // banner stays, then slides away
export const INVITE_KINDS = ['realm', 'party', 'trade', 'gift'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isAccountId(v) {
  return typeof v === 'string' && UUID_RE.test(v);
}

/**
 * Marker above a player character (Merlin, Dec 20 2026): a plus sign
 * invites friendship; friends wear a checkmark instead. Own character
 * wears nothing; guests (session ids, not accounts) wear nothing —
 * there is no profile to open. Blocked pairs wear nothing.
 * friendship: { status, requester_id } | null (row between me and peer)
 */
export function markerFor({ meId, peerId, friendship } = {}) {
  if (!isAccountId(peerId) || !isAccountId(meId)) return 'none';
  if (peerId === meId) return 'none';
  if (!friendship) return 'plus';
  if (friendship.status === 'accepted') return 'check';
  if (friendship.status === 'blocked') return 'none';
  if (friendship.status === 'pending') {
    return friendship.requester_id === meId ? 'pending' : 'plus';
  }
  return 'plus'; // declined: may ask again
}

export function markerGlyph(marker) {
  return { plus: '+', check: '✓', pending: '…', none: '' }[marker] || '';
}

/** Distance fade: 1 near, easing to 0 at MARKER_GONE_M. */
export function markerOpacity(distanceM) {
  const d = Number(distanceM);
  if (!Number.isFinite(d) || d <= MARKER_FULL_M) return 1;
  if (d >= MARKER_GONE_M) return 0;
  const t = (d - MARKER_FULL_M) / (MARKER_GONE_M - MARKER_FULL_M);
  return Math.round((1 - t) * 100) / 100;
}

/**
 * De-collide screen-space labels: sort nearest-first (caller order),
 * each label that overlaps an already-placed one stacks below it;
 * past maxStack it hides. Items: {id,x,y,w,h} top-left based.
 * Returns Map id -> {x,y,hidden}.
 */
export function deCollideLabels(items, { gap = 4, maxStack = 3 } = {}) {
  const placed = [];
  const out = new Map();
  for (const it of items || []) {
    let { x, y } = it;
    let stacks = 0;
    let moved = true;
    while (moved && stacks <= maxStack) {
      moved = false;
      for (const p of placed) {
        const overlap = x < p.x + p.w && x + it.w > p.x && y < p.y + p.h && y + it.h > p.y;
        if (overlap) {
          y = p.y + p.h + gap;
          stacks += 1;
          moved = true;
        }
      }
    }
    const hidden = stacks > maxStack;
    if (!hidden) placed.push({ x, y, w: it.w, h: it.h });
    out.set(it.id, { x, y, hidden });
  }
  return out;
}

// --- Banner queue (Facebook-style: down from top, stay, up away) ---
export function bannerReducer(state, action) {
  const s = state || { queue: [], current: null };
  switch (action.type) {
    case 'enqueue': {
      const n = action.notification;
      if (!n || !n.id) return s;
      if (s.current && s.current.id === n.id) return s;
      if (s.queue.some((q) => q.id === n.id)) return s;
      if (action.muted) return s;
      if (!s.current) return { queue: s.queue, current: n };
      return { queue: [...s.queue, n], current: s.current };
    }
    case 'dismiss': {
      const [next, ...rest] = s.queue;
      return { queue: rest, current: next || null };
    }
    case 'clear':
      return { queue: [], current: null };
    default:
      return s;
  }
}

/** Where tapping a banner/inbox row goes. */
export function notificationRoute(n) {
  if (!n) return '/profile';
  const meta = n.meta || {};
  if (meta.kind === 'message' && n.actor_id) return `/omega-comms?tab=p2p&to=${n.actor_id}`;
  if ((meta.kind === 'realm-invite' || meta.kind === 'party-invite') && typeof meta.href === 'string' && meta.href.startsWith('/')) return meta.href;
  if (meta.kind === 'trade-offer' || meta.kind === 'gift-offer') {
    return n.actor_id ? `/profile?user=${n.actor_id}` : '/profile';
  }
  if (n.type === 'friend_request' || meta.kind === 'friend-accepted' || meta.kind === 'friend-request') {
    return n.actor_id ? `/profile?user=${n.actor_id}` : '/profile';
  }
  if (n.type === 'group_invite' && typeof meta.href === 'string' && meta.href.startsWith('/')) return meta.href;
  return n.actor_id ? `/profile?user=${n.actor_id}` : '/profile';
}

export function validateSocialInvite(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object.' };
  const { friend_id, kind, href, item_name, note } = body;
  if (!isAccountId(friend_id)) return { ok: false, error: 'friend_id must be a player account id.' };
  if (!INVITE_KINDS.includes(kind)) return { ok: false, error: `kind must be one of: ${INVITE_KINDS.join(', ')}.` };
  if (href != null && (typeof href !== 'string' || !href.startsWith('/') || href.length > 200)) {
    return { ok: false, error: 'href must be an in-site path.' };
  }
  if ((kind === 'trade' || kind === 'gift') && (typeof item_name !== 'string' || !item_name.trim())) {
    return { ok: false, error: 'Name the item for a trade or gift offer.' };
  }
  return {
    ok: true,
    value: {
      friend_id,
      kind,
      href: href || null,
      item_name: typeof item_name === 'string' ? item_name.trim().slice(0, 80) : null,
      note: typeof note === 'string' ? note.trim().slice(0, 200) : null,
    },
  };
}

export function inviteNotification({ kind, actorName, href, itemName, note }) {
  const name = actorName || 'A player';
  switch (kind) {
    case 'realm':
      return { title: `${name} invites you to join them`, body: note || 'Tap to travel to their realm.', metaKind: 'realm-invite', href };
    case 'party':
      return { title: `${name} invites you to their party`, body: note || 'Tap to join up.', metaKind: 'party-invite', href: href || '/omega-comms?tab=squads' };
    case 'trade':
      return { title: `${name} offers a trade`, body: `They offer: ${itemName}. Open their profile to answer.`, metaKind: 'trade-offer', href: null };
    case 'gift':
      return { title: `${name} wants to gift you something`, body: `Gift: ${itemName}. Open their profile to accept.`, metaKind: 'gift-offer', href: null };
    default:
      return { title: `${name} sent an invite`, body: note || '', metaKind: 'invite', href };
  }
}

/** Mute list (device-local): actor ids whose banners stay silent. */
export function toggleMuted(list, actorId) {
  const arr = Array.isArray(list) ? list : [];
  return arr.includes(actorId) ? arr.filter((x) => x !== actorId) : [...arr, actorId];
}
