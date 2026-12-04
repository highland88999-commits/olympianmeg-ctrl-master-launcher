// lib/music/sync.js
// /music — per-user server sync (client side).
//
// The track list lives in two places: the server row (one per account,
// app/api/music/library) and the device cache (localStorage + IndexedDB).
// The server is the source of truth for the TRACK LIST; the device cache
// is the offline fallback and the only home for audio FILE blobs (those
// never leave the device — see lib/music/library.js).
//
// - Pure helpers (mergeLibraries, chooseInitialLibrary): headless-testable.
// - Client fetch wrappers (fetchMusicLibrary, saveMusicLibrary): talk to
//   /api/music/library with the Supabase access token as a Bearer token.
//   The server derives user_id from that token — the client NEVER asserts
//   identity and never writes to Supabase directly (same pattern as
//   lib/rider-state.js). Both wrappers never throw: no token, a 401, a
//   503, or a network failure all resolve to a "stay local" answer, so
//   the page keeps working signed-out or offline.

import { deserializeLibrary, serializeLibrary } from './library.js';

export const SYNC_DEBOUNCE_MS = 800;

function trackKey(t) {
  return `${String(t.artist || '').toLowerCase()}|${String(t.title || '').toLowerCase()}`;
}

// mergeLibraries: the server list wins its order and its contents; local
// tracks the server does not have are appended after it, in local order.
// A local track counts as "already on the server" when its id matches a
// server track, or when its title + artist match one (the same song added
// on two devices under different ids is still one song).
export function mergeLibraries(serverTracks, localTracks) {
  const server = serverTracks || [];
  const ids = new Set(server.map((t) => t.id));
  const keys = new Set(server.map(trackKey));
  const merged = [...server];
  for (const t of localTracks || []) {
    if (!t || !t.id) continue;
    if (ids.has(t.id)) continue;
    if (keys.has(trackKey(t))) continue;
    ids.add(t.id);
    keys.add(trackKey(t));
    merged.push(t);
  }
  return merged;
}

// chooseInitialLibrary: what the page starts with once it knows both
// sides. serverTracks is null when the account has no saved row yet.
//   - No server row: first sync — upload what this device has (the
//     demos on a brand-new account, the local library otherwise).
//   - Fresh device (nothing ever saved locally): the server wins
//     outright. The demos are NOT seeded over a saved library — a
//     library the user deliberately cleared stays cleared.
//   - Saved local library: merge the local-only tracks in once, and
//     upload the merged list when anything was added.
export function chooseInitialLibrary({ serverTracks, localTracks, hadLocalSave }) {
  if (serverTracks === null) {
    return { tracks: localTracks || [], needsUpload: true };
  }
  if (!hadLocalSave) {
    return { tracks: serverTracks, needsUpload: false };
  }
  const merged = mergeLibraries(serverTracks, localTracks);
  return { tracks: merged, needsUpload: merged.length > serverTracks.length };
}

/**
 * Load the caller's server library. Returns one of:
 *   { status: 'ok', tracks } — tracks is null when no row exists yet.
 *   { status: 'signed-out' } — no session (or a 401): stay local.
 *   { status: 'unavailable' } — cloud not set up / table missing /
 *     network down: stay local, silently.
 */
export async function fetchMusicLibrary(getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'signed-out' };
    const res = await fetch('/api/music/library', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'signed-out' };
    if (!res.ok) return { status: 'unavailable' };
    const body = await res.json();
    if (!body || body.ok !== true) return { status: 'unavailable' };
    if (body.tracks === null || body.tracks === undefined) return { status: 'ok', tracks: null };
    const tracks = deserializeLibrary(body.tracks);
    return tracks === null ? { status: 'unavailable' } : { status: 'ok', tracks };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Persist the track list server-side. Fire-and-forget safe: resolves
 * true on save, false otherwise — never throws.
 */
export async function saveMusicLibrary(tracks, getToken) {
  try {
    const token = await getToken();
    if (!token) return false;
    const res = await fetch('/api/music/library', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ tracks: serializeLibrary(tracks) }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// --- Cloud files (the music-files bucket) -----------------------------------
// Uploaded files stream from the bucket; nothing is kept on the device
// unless the user explicitly downloads a track for offline. All three
// wrappers never throw: every failure resolves to a status the page
// turns into plain words.

/**
 * A signed playback URL for one of the caller's own cloud files.
 * Returns { status: 'ok', url } | 'signed-out' | 'forbidden' |
 * 'unavailable'.
 */
export async function fetchSignedFileUrl(storagePath, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'signed-out' };
    const res = await fetch(`/api/music/file-url?path=${encodeURIComponent(storagePath)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'signed-out' };
    if (res.status === 403) return { status: 'forbidden' };
    if (!res.ok) return { status: 'unavailable' };
    const body = await res.json();
    if (!body || body.ok !== true || typeof body.url !== 'string' || !body.url) {
      return { status: 'unavailable' };
    }
    return { status: 'ok', url: body.url };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Upload one audio file to the caller's bucket folder and return its
 * storage path. The file goes straight from the browser to Storage
 * (PUT to the signed URL) — never through Vercel.
 * Returns { status: 'ok', path } | 'signed-out' | 'unsupported' |
 * 'too-large' | 'unavailable'.
 */
export async function uploadTrackFile(file, trackId, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'signed-out' };
    const mint = await fetch('/api/music/upload-url', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        trackId,
        contentType: file.type || '',
        sizeBytes: file.size || 0,
      }),
    });
    if (mint.status === 401) return { status: 'signed-out' };
    if (!mint.ok) {
      const body = await mint.json().catch(() => null);
      const msg = String((body && body.error) || '');
      if (/too large/i.test(msg)) return { status: 'too-large' };
      if (/only audio/i.test(msg)) return { status: 'unsupported' };
      return { status: 'unavailable' };
    }
    const { uploadUrl, path } = await mint.json();
    if (!uploadUrl || !path) return { status: 'unavailable' };
    const put = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    if (!put.ok) return { status: 'unavailable' };
    return { status: 'ok', path };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Delete one of the caller's own cloud files (when its track is removed).
 * Fire-and-forget safe: resolves true on delete, false otherwise.
 */
export async function deleteCloudFile(storagePath, getToken) {
  try {
    const token = await getToken();
    if (!token) return false;
    const res = await fetch('/api/music/delete-file', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ path: storagePath }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
