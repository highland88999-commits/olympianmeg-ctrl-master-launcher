// lib/music/server.js
// Server-only core for app/api/music/library. No Next.js imports: the
// route is a thin wiring layer (auth + service-role client) so this stays
// headless-testable. getMusicLibrary/saveMusicLibrary take injected deps
// { db, user } — user is derived server-side from the access token
// (requireUser in the route), never asserted by the client.
//
// Mirrors lib/rider-state-server.js: one row per account, service-role
// writes through this route only (the table carries NO client write
// policies — owner-read only), and the same graceful failure when the
// table is not there yet: a missing table is a 503 "not set up yet", so
// the page falls back to its local library instead of breaking.

import { deserializeLibrary, serializeLibrary, storagePathFor, isValidStoragePath, AUDIO_EXT_BY_TYPE } from './library.js';

export const TABLE = 'music_libraries';
export const MAX_TRACKS = 500;
const MAX_TITLE = 200;
const MAX_ARTIST = 200;
const MAX_URL = 2048;
const MAX_YTID = 32;

// --- Supabase Storage: the music-files bucket -------------------------------
// Uploaded files stream from this private bucket (signed URLs), so nothing
// is kept on the device by default. One file per track:
//   <userId>/<trackId>.<ext>
// The first path segment is the owner — the bucket's storage policies and
// isValidStoragePath both prove ownership from the path alone.
export const MUSIC_BUCKET = 'music-files';
export const SIGNED_URL_TTL_SECONDS = 3600; // 1 hour — plenty for playback
export const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB per file

/** Validate a client-supplied POST body. Never trusts more than it checks. */
export function validateMusicPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Body must be a JSON object.' };
  }
  if (!Array.isArray(body.tracks)) {
    return { ok: false, error: 'tracks must be an array.' };
  }
  if (body.tracks.length > MAX_TRACKS) {
    return { ok: false, error: `Library holds at most ${MAX_TRACKS} tracks.` };
  }
  // deserializeLibrary drops rows with no title — a payload whose tracks
  // all drop out is not a library, it is a bad payload.
  const clean = deserializeLibrary(body.tracks);
  if (clean === null) {
    return { ok: false, error: 'tracks must be an array of tracks.' };
  }
  if (body.tracks.length > 0 && clean.length === 0) {
    return { ok: false, error: 'No usable tracks in the library.' };
  }
  for (const t of clean) {
    if (t.title.length > MAX_TITLE) return { ok: false, error: 'A track title is too long.' };
    if (t.artist.length > MAX_ARTIST) return { ok: false, error: 'A track artist is too long.' };
    if (t.url.length > MAX_URL) return { ok: false, error: 'A track link is too long.' };
    if (t.ytId.length > MAX_YTID) return { ok: false, error: 'A YouTube id is too long.' };
  }
  return { ok: true, value: serializeLibrary(clean) };
}

// The table has not been created yet (the SQL runs from the dashboard
// once Merlin reports it run). Supabase surfaces that as a Postgres
// "relation does not exist" — 42P01 — in the error.
function isMissingTable(error) {
  if (!error) return false;
  if (error.code === '42P01') return true;
  return /does not exist/i.test(String(error.message || ''));
}

/** GET core: the caller's music_libraries row, or tracks: null when none exists. */
export async function getMusicLibrary({ db, user }) {
  if (!user) {
    return { status: 401, body: { ok: false, error: 'Sign in to load your music library.' } };
  }
  const { data, error } = await db
    .from(TABLE)
    .select('tracks,updated_at')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) {
    if (isMissingTable(error)) {
      return { status: 503, body: { ok: false, error: 'Music library is not set up yet.' } };
    }
    return { status: 500, body: { ok: false, error: 'Could not load your music library.' } };
  }
  const tracks = data ? deserializeLibrary(data.tracks) : null;
  if (data && tracks === null) {
    return { status: 500, body: { ok: false, error: 'Could not load your music library.' } };
  }
  return { status: 200, body: { ok: true, tracks } };
}

/** POST core: upsert the caller's track list. One row per account. */
export async function saveMusicLibrary({ db, user }, payload) {
  if (!user) {
    return { status: 401, body: { ok: false, error: 'Sign in to save your music library.' } };
  }
  const clean = validateMusicPayload(payload);
  if (!clean.ok) {
    return { status: 400, body: { ok: false, error: clean.error } };
  }
  const { error } = await db.from(TABLE).upsert(
    {
      user_id: user.id,
      tracks: clean.value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    if (isMissingTable(error)) {
      return { status: 503, body: { ok: false, error: 'Music library is not set up yet.' } };
    }
    return { status: 500, body: { ok: false, error: 'Could not save your music library.' } };
  }
  return { status: 200, body: { ok: true } };
}

// The bucket has not been created yet (the SQL runs from the dashboard).
// Supabase surfaces that as a "Bucket not found" error on storage calls.
function isMissingBucket(error) {
  if (!error) return false;
  return /bucket|not found/i.test(String(error.message || ''));
}

/** Mint a signed upload URL for one audio file. The phone PUTs the file
 * straight to Storage — the bytes never pass through Vercel. `storage`
 * is the bucket handle (serviceClient().storage.from(MUSIC_BUCKET)). */
export async function createMusicUploadUrl({ storage, user }, { trackId, contentType, sizeBytes }) {
  if (!user) {
    return { status: 401, body: { ok: false, error: 'Sign in to add audio files.' } };
  }
  const ext = AUDIO_EXT_BY_TYPE[contentType];
  if (!ext) {
    return { status: 400, body: { ok: false, error: 'Only audio files can be added (MP3, M4A, WAV, OGG, FLAC, AAC).' } };
  }
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > MAX_FILE_BYTES) {
    return { status: 400, body: { ok: false, error: 'That file is too large (50 MB limit).' } };
  }
  const path = storagePathFor(user.id, trackId, ext);
  if (!path) {
    return { status: 400, body: { ok: false, error: 'That file could not be added.' } };
  }
  try {
    const { data, error } = await storage.createSignedUploadUrl(path, { upsert: true });
    if (error) throw error;
    if (!data || !data.signedUrl || !data.token) throw new Error('Storage did not return an upload URL.');
    return { status: 200, body: { ok: true, uploadUrl: data.signedUrl, token: data.token, path } };
  } catch (error) {
    if (isMissingBucket(error)) {
      return { status: 503, body: { ok: false, error: 'Music storage is not set up yet.' } };
    }
    return { status: 500, body: { ok: false, error: 'Could not start the upload.' } };
  }
}

/** Mint a short-lived signed URL to STREAM one of the caller's own files.
 * The path must live under the caller's own folder — anything else is a
 * 403, never a URL. */
export async function createMusicFileUrl({ storage, user }, path) {
  if (!user) {
    return { status: 401, body: { ok: false, error: 'Sign in to play your cloud files.' } };
  }
  if (typeof path !== 'string' || !path) {
    return { status: 400, body: { ok: false, error: 'No file was named.' } };
  }
  if (!isValidStoragePath(path, user.id)) {
    return { status: 403, body: { ok: false, error: 'That file is not yours.' } };
  }
  try {
    const { data, error } = await storage.createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
    if (error) throw error;
    if (!data || !data.signedUrl) throw new Error('Storage did not return a playback URL.');
    return { status: 200, body: { ok: true, url: data.signedUrl, expiresIn: SIGNED_URL_TTL_SECONDS } };
  } catch (error) {
    if (isMissingBucket(error)) {
      return { status: 503, body: { ok: false, error: 'Music storage is not set up yet.' } };
    }
    return { status: 500, body: { ok: false, error: 'Could not open that file.' } };
  }
}

/** Delete one of the caller's own files from the bucket (when its track is
 * removed, so orphaned files never pile up in storage). Missing files
 * still answer ok — removal is idempotent. */
export async function deleteMusicFile({ storage, user }, path) {
  if (!user) {
    return { status: 401, body: { ok: false, error: 'Sign in to remove files.' } };
  }
  if (typeof path !== 'string' || !path) {
    return { status: 400, body: { ok: false, error: 'No file was named.' } };
  }
  if (!isValidStoragePath(path, user.id)) {
    return { status: 403, body: { ok: false, error: 'That file is not yours.' } };
  }
  try {
    const { error } = await storage.remove([path]);
    if (error) throw error;
    return { status: 200, body: { ok: true } };
  } catch (error) {
    if (isMissingBucket(error)) {
      return { status: 503, body: { ok: false, error: 'Music storage is not set up yet.' } };
    }
    return { status: 500, body: { ok: false, error: 'Could not remove that file.' } };
  }
}
