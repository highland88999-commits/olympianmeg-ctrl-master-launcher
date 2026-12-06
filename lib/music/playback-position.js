// lib/music/playback-position.js
// /music — where a track stopped, so it can resume there (Merlin, Dec 5
// 2026).
//
// The PWA used to forget the position entirely: a backgrounded YouTube
// track came back at 0:00 and restarted from the top. The engine keeps
// the live position in memory; this module is the durable half — the
// page saves { trackId, position, duration, updatedAt } to storage
// every few seconds while playing, on visibilitychange-hidden, and on
// pagehide, and reads it back when the same track starts.
//
// Rules (pinned by tests):
// - A position under 5 s is not worth restoring (the track just
//   started); a position within 5 s of the end is not restored either
//   (it would end at once). Both still save — the restore is what
//   filters.
// - A saved position older than 7 days is stale and is not restored.
// - A position only ever restores for the SAME track id it was saved
//   for.
// - Storage is injectable (localStorage in the page, a plain object in
//   tests); every call is guarded and never throws.

export const PLAYBACK_POSITION_KEY = 'olympus:music:playback-position:v1';
export const PLAYBACK_POSITION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const PLAYBACK_POSITION_MIN_SECONDS = 5;

export function savePlaybackPosition(storage, { trackId, position, duration } = {}) {
  try {
    if (!storage || typeof storage.setItem !== 'function') return false;
    if (!trackId || !Number.isFinite(position) || position < 0) return false;
    const record = {
      trackId: String(trackId),
      position: Number(position),
      duration: Number.isFinite(duration) && duration > 0 ? Number(duration) : 0,
      updatedAt: Date.now(),
    };
    storage.setItem(PLAYBACK_POSITION_KEY, JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}

export function loadPlaybackPosition(storage, trackId, { maxAgeMs = PLAYBACK_POSITION_MAX_AGE_MS } = {}) {
  try {
    if (!storage || typeof storage.getItem !== 'function' || !trackId) return 0;
    const raw = storage.getItem(PLAYBACK_POSITION_KEY);
    if (!raw) return 0;
    const record = JSON.parse(raw);
    if (!record || record.trackId !== String(trackId)) return 0;
    const position = Number(record.position);
    if (!Number.isFinite(position) || position < PLAYBACK_POSITION_MIN_SECONDS) return 0;
    const updatedAt = Number(record.updatedAt);
    if (Number.isFinite(updatedAt) && Date.now() - updatedAt > maxAgeMs) return 0;
    const duration = Number(record.duration);
    if (Number.isFinite(duration) && duration > 0 && position >= duration - PLAYBACK_POSITION_MIN_SECONDS) return 0;
    return position;
  } catch {
    return 0;
  }
}

export function clearPlaybackPosition(storage) {
  try {
    if (!storage || typeof storage.removeItem !== 'function') return false;
    storage.removeItem(PLAYBACK_POSITION_KEY);
    return true;
  } catch {
    return false;
  }
}

// resolveStartAt: where a track (re)starts — the LATER of the saved
// position and the player's live clock, never backwards (Dec 6 2026:
// resume jumped 0:09 → 0:05 because the 5 s-throttled save lagged the
// live clock). A zero/invalid side loses to the other; both
// zero/invalid is 0 (play from the top). Pure — unit-tested directly.
export function resolveStartAt(savedAt, livePosition) {
  const saved = Number.isFinite(savedAt) && savedAt > 0 ? savedAt : 0;
  const live = Number.isFinite(livePosition) && livePosition > 0 ? livePosition : 0;
  return Math.max(saved, live);
}
