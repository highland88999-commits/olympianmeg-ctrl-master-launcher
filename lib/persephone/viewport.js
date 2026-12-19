// lib/persephone/viewport.js
// THE VIEWPORT — Persephone's stage screen. Plain meaning, everywhere in UI:
// the streamer streams video INTO the Viewport, viewers watch THROUGH it.
// Pure helpers only (headless-testable): event shape, share-link encode/decode
// (URL fragment — browsers never send fragments to a server), room codes,
// honest stream states, and the small-audience P2P cap.
//
// Honesty contract:
// - 'live' only when a real peer connection carries real media.
// - P2P mesh: streamer sends one copy per viewer, so the cap is small.
//   Big audiences need an ingest/SFU server — future build, said plainly.

export const VIEWPORT_NAME = 'The Viewport';
export const VIEWPORT_PLAIN =
  'The Viewport is the stage screen: the streamer streams video into it, and viewers watch through it.';

/** Streamer sends one copy per viewer (P2P). Past this, honest refusal. */
export const MAX_VIEWERS = 8;

export const STREAM_STATES = ['idle', 'ready', 'live', 'ended'];
export const VIEWER_STATES = ['waiting', 'connecting', 'watching', 'ended', 'full', 'broken'];

const CODE_CHARSET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeRoomCode(randomFn = Math.random) {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += CODE_CHARSET[Math.floor(randomFn() * CODE_CHARSET.length) % CODE_CHARSET.length];
  }
  return code;
}
export function normalizeRoomCode(raw) {
  return String(raw || '').trim().toUpperCase();
}
export function isRoomCode(raw) {
  return /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/.test(normalizeRoomCode(raw));
}

function cleanText(v, max) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

/** Validate + normalize an event the streamer creates. */
export function normalizeEvent(raw = {}) {
  const title = cleanText(raw.title, 80);
  const performer = cleanText(raw.performer, 60);
  const when = cleanText(raw.when, 40);
  const code = normalizeRoomCode(raw.code);
  const errors = [];
  if (!title) errors.push('Give the show a title.');
  if (!performer) errors.push('Who is performing?');
  if (!isRoomCode(code)) errors.push('Event code missing — create the event again.');
  return {
    ok: errors.length === 0,
    errors,
    event: errors.length ? null : { title, performer, when, code },
  };
}

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromBase64Url(s) {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

/** Event -> fragment payload. Link carries the event; no server copy. */
export function encodeEvent(event) {
  const { ok, event: ev } = normalizeEvent(event);
  if (!ok) return null;
  return toBase64Url(JSON.stringify({ v: 1, ...ev }));
}

export function decodeEvent(payload) {
  try {
    if (typeof payload !== 'string' || !payload) return null;
    const parsed = JSON.parse(fromBase64Url(payload));
    const { ok, event } = normalizeEvent(parsed);
    return ok ? event : null;
  } catch {
    return null;
  }
}

/** Full shareable event link viewers join through. */
export function eventLink(origin, event) {
  const payload = encodeEvent(event);
  if (!payload) return null;
  const base = String(origin || '').replace(/\/$/, '');
  return `${base}/persephone/event#e=${payload}`;
}

/** Read event from a location.hash string like '#e=...'. */
export function eventFromHash(hash) {
  const m = String(hash || '').match(/[#&]e=([A-Za-z0-9_-]+)/);
  return m ? decodeEvent(m[1]) : null;
}

/** Realtime channel name for one event's signaling + presence. */
export function viewportChannel(code) {
  return `persephone-viewport-${normalizeRoomCode(code)}`;
}

/** Can the streamer take one more viewer right now? Honest cap. */
export function canAcceptViewer(currentViewers) {
  return Number(currentViewers || 0) < MAX_VIEWERS;
}

export function viewerStateCopy(state, event) {
  const who = event?.performer || 'The streamer';
  switch (state) {
    case 'waiting': return `${who} hasn't gone live yet. Stay here — the Viewport lights up when they start.`;
    case 'connecting': return 'Connecting you to the Viewport…';
    case 'watching': return `You're watching ${who} through the Viewport.`;
    case 'ended': return 'The show has ended. Thanks for coming down to the hall.';
    case 'full': return `This Viewport is full (${MAX_VIEWERS} viewers, small-room stream). Ask ${who} for the next show.`;
    case 'broken': return 'This event link looks broken or cut off. Ask the streamer to send it again.';
    default: return '';
  }
}
