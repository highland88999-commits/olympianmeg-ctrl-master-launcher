// lib/hub-messages.js — the hub's floating messages (Dec 17, 2026).
//
// Merlin was happy the messages worked; this round makes them read
// clean: true colour (never washed out), a hard per-ring limit, and
// labels that carry only the message and its author — no feature
// name is ever shown to the user.
//
// Data: the hosted greeting globes are the hub's public messages
// (note text + the name it was made for). Each globe category is one
// ring; the ring floats in hub space around the orbit centre.

/**
 * FLAGGED PROPOSAL (Dec 17, 2026 — Merlin to ratify or change the
 * number): at most 12 messages per ring, newest first. Older
 * messages stay in their hall; only the ring is capped, so the hub
 * never fills with stale cards and the frame cost stays bounded.
 */
export const MESSAGE_RING_CAP = 12;

/** Ring placement in hub space: inside the satellite ring (110),
 *  above Earth's top (centre y -30 + radius 55 = 25), clear of the
 *  tower ring (150). Cards billboard, so they never sit edge-on. */
export const MESSAGE_RING = Object.freeze({
  center: Object.freeze([0, 58, -80]),
  radius: 92,
  cardWidth: 20,
  cardHeight: 11,
});

/**
 * True-colour material spec. The washed-out look came from the usual
 * trio — additive blending (colour adds toward white), partial
 * opacity, and tone mapping desaturating bright hues. A clean
 * floating message uses none of them: normal blending, full
 * opacity, tone mapping off, so the card shows exactly the colours
 * painted on it.
 */
export const MESSAGE_MATERIAL = Object.freeze({
  blending: 'normal',
  opacity: 1,
  transparent: false,
  toneMapped: false,
});

/** One message, normalised: text + author + ring + time. Nothing
 *  else rides along, so no label can leak a feature name. */
export function normalizeMessage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const text = String(raw.noteText ?? raw.text ?? raw.message ?? '').trim();
  if (!text) return null;
  const author = String(raw.recipientName ?? raw.author ?? raw.name ?? '').trim();
  const ring = String(raw.category ?? raw.ring ?? 'hub').trim() || 'hub';
  const createdAt = raw.createdAt ?? raw.created_at ?? null;
  const time = createdAt ? Date.parse(createdAt) : NaN;
  return {
    id: String(raw.id ?? `${ring}-${text.slice(0, 24)}`),
    text: text.slice(0, 280),
    author: author.slice(0, 60),
    ring,
    createdAt: Number.isFinite(time) ? time : 0,
  };
}

/**
 * Cap every ring at MESSAGE_RING_CAP newest messages. Input order
 * never matters; ties keep input order (stable). Returns a flat
 * list grouped by ring, newest first inside each ring.
 */
export function capNewestPerRing(messages, cap = MESSAGE_RING_CAP) {
  const byRing = new Map();
  (Array.isArray(messages) ? messages : []).forEach((raw, i) => {
    const m = normalizeMessage(raw);
    if (!m) return;
    if (!byRing.has(m.ring)) byRing.set(m.ring, []);
    byRing.get(m.ring).push({ ...m, _i: i });
  });
  const out = [];
  for (const list of byRing.values()) {
    list.sort((a, b) => (b.createdAt - a.createdAt) || (a._i - b._i));
    for (const m of list.slice(0, Math.max(0, cap))) {
      const { _i, ...clean } = m;
      out.push(clean);
    }
  }
  return out;
}

/** The only label a message ever carries: its author, or nothing. */
export function messageAuthorLabel(message) {
  const author = String(message?.author ?? '').trim();
  return author ? `for ${author}` : '';
}

/** Even ring slots for `count` cards, starting at angle 0 (+x). */
export function ringPositions(count, ring = MESSAGE_RING) {
  const n = Math.max(0, Math.floor(count) || 0);
  const [cx, cy, cz] = ring.center;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / Math.max(1, n)) * Math.PI * 2;
    return [cx + Math.cos(a) * ring.radius, cy, cz + Math.sin(a) * ring.radius];
  });
}

/**
 * Wrap registry for the message ring (Dec 17, 2026). Eight upgrade
 * wraps requested from the Graphics Muse — see
 * ~/workspace/your_files/hub-hologram-graphics/ (relay + map).
 * Registered in lib/textures/catalog.js as unassigned with file
 * null until the art returns; the component paints a clean canvas
 * card meanwhile, so a missing wrap never breaks the ring.
 * Magenta never appears: magenta means "wrap me".
 */
export const MESSAGE_WRAPS = Object.freeze([
  { id: 'hub-message-card', surface: 'floating message card face', plannedPath: '/textures/hub/messages/hub-message-card.jpg', size: '2340x1170' },
  { id: 'hub-message-card-back', surface: 'floating message card back', plannedPath: '/textures/hub/messages/hub-message-card-back.jpg', size: '2340x1170' },
  { id: 'hub-message-ring-band', surface: 'message ring band', plannedPath: '/textures/hub/messages/hub-message-ring-band.jpg', size: '2340x1170' },
  { id: 'hub-message-orb', surface: 'messages toggle orb face', plannedPath: '/textures/hub/messages/hub-message-orb.jpg', size: '1170x1170' },
  { id: 'hub-message-info-orb', surface: 'INFO orb face', plannedPath: '/textures/hub/messages/hub-message-info-orb.jpg', size: '1170x1170' },
  { id: 'hub-message-info-panel', surface: 'INFO panel background', plannedPath: '/textures/hub/messages/hub-message-info-panel.jpg', size: '2340x1170' },
  { id: 'hub-message-author-plate', surface: 'author name plate strip', plannedPath: '/textures/hub/messages/hub-message-author-plate.jpg', size: '2340x1170' },
  { id: 'hub-message-glow-sprite', surface: 'soft halo sprite behind each card', plannedPath: '/textures/hub/messages/hub-message-glow-sprite.jpg', size: '1170x1170' },
]);
