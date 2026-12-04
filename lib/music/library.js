// lib/music/library.js
// /music — the library player's pure logic + persistence.
//
// The page (app/music/page.jsx) renders this; the logic lives here so the
// behaviour is unit-testable in node with no browser. Nothing in this file
// touches the DOM at import time — the IndexedDB / localStorage helpers
// only reach for browser globals when called, so importing in node is safe.
//
// Persistence (the preview's "library lives in this session" limit is gone):
//   - Track list -> localStorage key LIBRARY_STORAGE_KEY (serializable only:
//     id/title/artist/source/url/ytId — never a blob URL, those die on reload).
//   - Added audio files -> IndexedDB (MUSIC_DB_NAME / MUSIC_DB_STORE), one
//     blob per track id. On load the blobs come back and fresh object URLs
//     are made, so "ready offline" survives a reload.
//   - A track is offline-ready only when it has a live localUrl (a file
//     blob). A file track whose blob is missing is honest about it:
//     "My file • Needs audio", not offline.

export const LIBRARY_STORAGE_KEY = 'olympus:music:library:v1';
export const MUSIC_DB_NAME = 'olympus-music';
export const MUSIC_DB_STORE = 'files';

export const DEMO_TRACKS = [
  { id: 'demo-1', title: 'SoundHelix Song 1', artist: 'Starter demo — replace with your own', source: 'url', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', ytId: '' },
  { id: 'demo-2', title: 'SoundHelix Song 2', artist: 'Starter demo — replace with your own', source: 'url', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', ytId: '' },
  { id: 'demo-3', title: 'SoundHelix Song 3', artist: 'Starter demo — replace with your own', source: 'url', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', ytId: '' },
];

const COLORS = ['#e94e1b', '#1a7f4b', '#2563eb', '#9333ea', '#b45309', '#0f766e', '#be185d', '#334155'];

export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function colorFor(s) {
  let h = 0;
  const str = String(s || '');
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 997;
  return COLORS[h % COLORS.length];
}

export function initials(title) {
  const parts = String(title || '').split(/\s+/).filter(Boolean).slice(0, 2);
  const ini = parts.map((w) => w[0].toUpperCase()).join('');
  return ini || '♪';
}

export function fmt(seconds) {
  if (!isFinite(seconds) || seconds == null) seconds = 0;
  seconds = Math.floor(seconds);
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function makeTrack({ title, artist, source, url, ytId, storagePath, driveFileId, oneDriveFileId, dropboxFileId, spotifyId, spotifyUri, appleMusicId }) {
  return {
    id: uid(),
    title: String(title || 'Song').trim() || 'Song',
    artist: String(artist || '').trim(),
    source: source || 'url',
    url: url || '',
    ytId: ytId || '',
    // Supabase Storage path (music-files bucket, <userId>/<trackId>.<ext>)
    // for a file that streams from the user's cloud library. Empty for
    // local-only files and for link/import tracks. Never a blob URL.
    storagePath: storagePath || '',
    // The same file in the user's own drives (one id per drive — a track
    // lives in ONE place). Empty when the track is not stored there.
    driveFileId: driveFileId || '',
    oneDriveFileId: oneDriveFileId || '',
    dropboxFileId: dropboxFileId || '',
    // The service ids that let the paid transports play the FULL track:
    // Spotify's track id / spotify:track: URI (Web Playback SDK, Premium)
    // and the Apple Music catalog id (MusicKit — the iTunes trackId).
    // Empty until a preview lookup or an import finds them. Never a secret.
    spotifyId: spotifyId || '',
    spotifyUri: spotifyUri || '',
    appleMusicId: appleMusicId || '',
  };
}

// Audio types the library accepts, everywhere (bucket upload, drive
// search, file picker). One list, so a type is never accepted in one
// place and refused in another.
export const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac', 'webm'];
export const AUDIO_EXT_BY_TYPE = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/aac': 'aac',
  'audio/webm': 'webm',
};
export const AUDIO_MIME_TYPES = Object.keys(AUDIO_EXT_BY_TYPE);

// --- import parsing ---------------------------------------------------------
// One track per line: "Artist — Title" (em dash) or "Artist - Title"
// (hyphen). A bare line is a title with no artist. Blank lines are skipped.
// Tracks already in the library (same title + artist, case-insensitive)
// are not added twice.
export function parseImportLines(text, source, existingTracks = []) {
  const seen = new Set(
    (existingTracks || []).map((t) => `${String(t.artist || '').toLowerCase()}|${String(t.title || '').toLowerCase()}`),
  );
  const added = [];
  String(text || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((line) => {
      const sep = line.includes('—') ? '—' : line.includes(' - ') ? ' - ' : null;
      let artist = 'Unknown artist';
      let title = line;
      if (sep) {
        const parts = line.split(sep);
        artist = (parts[0] || '').trim() || 'Unknown artist';
        title = parts.slice(1).join(sep).trim() || line;
      }
      const key = `${artist.toLowerCase()}|${title.toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      added.push(makeTrack({ title, artist, source }));
    });
  return added;
}

// "Artist - Title.mp3" -> { artist, title }. A bare filename is a title.
// Split on the separator FIRST, then tidy each part — replacing the
// hyphens before splitting would destroy the separator itself (the
// standalone HTML does exactly that, so its filename split never fires).
export function trackFromFileName(fileName) {
  const base = String(fileName || '').replace(/\.[^.]+$/, '');
  const tidy = (s) => String(s || '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  const parts = base.split(' - ');
  if (parts.length > 1) {
    return { title: tidy(parts.slice(1).join(' - ')) || 'Untitled', artist: tidy(parts[0]) || 'My files' };
  }
  return { title: tidy(base) || 'Untitled', artist: 'My files' };
}

// --- YouTube ----------------------------------------------------------------
export function parseYouTubeId(url) {
  const m = String(url || '').match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

export function youTubeSearchUrl(query) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(query || ''));
}

// --- track state ------------------------------------------------------------
// A cloud track streams from the user's own storage (bucket or a drive);
// a downloaded track also has a local blob and plays offline. A local-only
// file (signed-out, or added before the bucket) lives in IndexedDB only.
export function isCloudTrack(track) {
  return Boolean(track && (track.storagePath || track.driveFileId || track.oneDriveFileId || track.dropboxFileId));
}

// Which cloud holds this track: 'bucket' | 'drive' | 'onedrive' |
// 'dropbox' | null. One track lives in one place.
export function cloudKind(track) {
  if (!track) return null;
  if (track.storagePath) return 'bucket';
  if (track.driveFileId) return 'drive';
  if (track.oneDriveFileId) return 'onedrive';
  if (track.dropboxFileId) return 'dropbox';
  return null;
}

export function isDownloaded(track) {
  return Boolean(track && track.localUrl);
}

export function isOfflineReady(track) {
  return Boolean(track && track.localUrl);
}

export function sourceLabel(track) {
  if (!track) return '';
  if (track.localUrl) {
    if (isCloudTrack(track)) return 'On device • Offline';
    if (track.source === 'file') return 'My file • Offline';
    return 'File attached • Offline';
  }
  if (track.storagePath) return 'Streamed from your library';
  if (track.driveFileId) return 'Google Drive • Streamed';
  if (track.oneDriveFileId) return 'OneDrive • Streamed';
  if (track.dropboxFileId) return 'Dropbox • Streamed';
  if (track.source === 'file') return 'My file • Needs audio';
  if (track.previewUrl) return '30-second preview';
  if (track.source === 'youtube') return 'YouTube link';
  if (track.source === 'spotify') return 'From Spotify • Needs audio';
  if (track.source === 'apple') return 'From Apple Music • Needs audio';
  if (track.source === 'ytmusic') return 'From YouTube Music • Needs audio';
  if (track.source === 'soundcloud') return 'SoundCloud link';
  return 'Streaming link';
}

// The plain service title shown in small print under every song —
// in the library AND in discovery results — next to the artist
// (Merlin, Dec 4 ~03:56): "Artist name • Spotify", "Artist name •
// YouTube", "Artist name • Your library" for bucket/drive files.
// The source is always visible, never hidden.
export function sourceName(track) {
  if (!track) return '';
  if (track.localUrl) return 'On device';
  if (track.storagePath) return 'Your library';
  if (track.driveFileId) return 'Google Drive';
  if (track.oneDriveFileId) return 'OneDrive';
  if (track.dropboxFileId) return 'Dropbox';
  switch (track.source) {
    case 'spotify': return 'Spotify';
    case 'apple': return 'Apple Music';
    case 'ytmusic': return 'YouTube Music';
    case 'youtube': return 'YouTube';
    case 'soundcloud': return 'SoundCloud';
    case 'amazon': return 'Amazon Music';
    case 'station': return 'Nexus Radio';
    case 'file': return 'Your library';
    case 'url': return 'Direct link';
    default: break;
  }
  if (track.previewUrl) return 'Preview';
  if (track.url) return 'Direct link';
  return 'Your library';
}

// --- duplicates -------------------------------------------------------------
// DEDUPE RULE (Merlin, Dec 4 ~03:05): a track already in the library is
// skipped, never added twice — on import, on sync, and on add. A track
// counts as a duplicate when it has the same service identity (same
// bucket path, same Drive / OneDrive / Dropbox file id, same YouTube id,
// same Spotify id, same Apple Music id, or same direct URL) OR the same
// title + artist (case-insensitive, punctuation-normalized). First copy
// wins; later copies are skipped with an "Already in your library" note.
function normalizeIdentity(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isDuplicateTrack(track, existingTracks) {
  if (!track) return false;
  const list = existingTracks || [];
  const titleKey = `${normalizeIdentity(track.artist)}|${normalizeIdentity(track.title)}`;
  for (const t of list) {
    if (!t) continue;
    if (track.storagePath && t.storagePath === track.storagePath) return true;
    if (track.driveFileId && t.driveFileId === track.driveFileId) return true;
    if (track.oneDriveFileId && t.oneDriveFileId === track.oneDriveFileId) return true;
    if (track.dropboxFileId && t.dropboxFileId === track.dropboxFileId) return true;
    if (track.ytId && t.ytId === track.ytId) return true;
    if (track.spotifyId && t.spotifyId === track.spotifyId) return true;
    if (track.appleMusicId && t.appleMusicId === track.appleMusicId) return true;
    if (track.url && t.url === track.url) return true;
    if (titleKey && `${normalizeIdentity(t.artist)}|${normalizeIdentity(t.title)}` === titleKey) return true;
  }
  return false;
}

export function filterTracks(tracks, filter, query) {
  const q = String(query || '').trim().toLowerCase();
  return (tracks || []).filter((t) => {
    if (filter === 'offline' && !isOfflineReady(t)) return false;
    if (filter === 'youtube' && t.source !== 'youtube') return false;
    if (filter === 'spotify' && t.source !== 'spotify') return false;
    if (filter === 'apple' && t.source !== 'apple' && t.source !== 'ytmusic') return false;
    if (filter === 'file' && t.source !== 'file' && !t.localUrl) return false;
    if (q && !(`${t.title || ''} ${t.artist || ''}`).toLowerCase().includes(q)) return false;
    return true;
  });
}

// --- serialisation (localStorage + server shape — never a blob URL) --------
export function serializeLibrary(tracks) {
  return (tracks || []).map((t) => ({
    id: t.id,
    title: t.title,
    artist: t.artist,
    source: t.source,
    url: t.source === 'file' ? '' : t.url || '',
    ytId: t.ytId || '',
    storagePath: t.storagePath || '',
    driveFileId: t.driveFileId || '',
    oneDriveFileId: t.oneDriveFileId || '',
    dropboxFileId: t.dropboxFileId || '',
    spotifyId: t.spotifyId || '',
    spotifyUri: t.spotifyUri || '',
    appleMusicId: t.appleMusicId || '',
  }));
}

function cleanDriveId(v) {
  if (typeof v !== 'string') return '';
  const s = v.trim();
  if (!s || s.length > 256 || /\s/.test(s)) return '';
  return s;
}

export function deserializeLibrary(data) {
  if (!Array.isArray(data)) return null;
  const tracks = [];
  for (const o of data) {
    if (!o || typeof o !== 'object') continue;
    const title = String(o.title || '').trim();
    if (!title) continue;
    const storagePath = typeof o.storagePath === 'string' ? o.storagePath : '';
    tracks.push({
      id: String(o.id || uid()),
      title,
      artist: String(o.artist || ''),
      source: ['file', 'youtube', 'spotify', 'apple', 'ytmusic', 'soundcloud', 'url'].includes(o.source) ? o.source : 'url',
      url: String(o.url || ''),
      ytId: String(o.ytId || ''),
      // A path that escapes the user's own folder is dropped, never trusted.
      storagePath: storagePath && !storagePath.includes('..') && storagePath.length <= 512 ? storagePath : '',
      driveFileId: cleanDriveId(o.driveFileId),
      oneDriveFileId: cleanDriveId(o.oneDriveFileId),
      dropboxFileId: cleanDriveId(o.dropboxFileId),
      spotifyId: typeof o.spotifyId === 'string' ? o.spotifyId.trim().slice(0, 64) : '',
      spotifyUri: typeof o.spotifyUri === 'string' ? o.spotifyUri.trim().slice(0, 128) : '',
      appleMusicId: typeof o.appleMusicId === 'string' ? o.appleMusicId.trim().slice(0, 64) : '',
    });
  }
  return tracks;
}

export function exportLibrary(tracks) {
  return JSON.stringify(serializeLibrary(tracks), null, 2);
}

// Parses an exported list back into track inputs. Throws on bad JSON or a
// non-array payload — the caller shows "That file could not be read".
export function importLibraryJson(text) {
  const arr = JSON.parse(String(text || ''));
  if (!Array.isArray(arr)) throw new Error('music list is not an array');
  const tracks = deserializeLibrary(arr);
  if (tracks === null) throw new Error('music list is not an array');
  return tracks;
}

// --- localStorage -----------------------------------------------------------
export function loadLibrary() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return null;
    const tracks = deserializeLibrary(JSON.parse(raw));
    // null = nothing saved (seed the demos); [] = a saved empty library
    // (the user cleared it — do NOT re-seed).
    return tracks;
  } catch {
    return null;
  }
}

export function saveLibrary(tracks) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(serializeLibrary(tracks)));
    return true;
  } catch {
    return false;
  }
}

// --- Storage bucket paths ---------------------------------------------------
// Uploaded files live in the private `music-files` bucket, one file per
// track, namespaced by the owner's user id: <userId>/<trackId>.<ext>.
// The first path segment is the owner, so the bucket's storage policies
// (foldername(name)[1] = auth.uid()) and the API routes can both prove
// ownership from the path alone. The server builds the path; the client
// never invents one.
export function storagePathFor(userId, trackId, ext) {
  const owner = String(userId || '').trim();
  const id = String(trackId || '').trim();
  const cleanExt = String(ext || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8);
  if (!owner || !id || !cleanExt) return '';
  if (owner.includes('/') || owner.includes('..')) return '';
  if (id.includes('/') || id.includes('..')) return '';
  return `${owner}/${id}.${cleanExt}`;
}

// A path belongs to this user only when its first segment IS the user id
// and it stays inside that folder. Anything else is rejected — the
// file-url route answers 403 on it, never a signed URL.
export function isValidStoragePath(path, userId) {
  if (typeof path !== 'string' || !path) return false;
  if (path.includes('..') || path.includes('\\')) return false;
  if (path.startsWith('/') || path.endsWith('/')) return false;
  const parts = path.split('/');
  if (parts.length !== 2) return false;
  if (parts[0] !== String(userId || '')) return false;
  if (!parts[1] || parts[1].includes(' ')) return false;
  return path.length <= 512;
}

// --- queue / playback decisions (pure — the page applies the result) --------
// advanceTrack: what plays next when the user taps Next, or when a track
// ends (autoAdvance). The queue always wins; then shuffle; then library
// order. With repeat off and auto-advance at the last track, it stops
// instead of wrapping. Returns { action: 'play', id, queue } or
// { action: 'stop', queue } — queue is the remaining queue after the
// winning entry was taken.
export function advanceTrack({ tracks, currentId, queue, shuffle, repeatMode, autoAdvance, random = Math.random }) {
  const list = tracks || [];
  const q = [...(queue || [])];
  if (!list.length) return { action: 'stop', queue: q };
  while (q.length) {
    const nid = q.shift();
    if (list.some((t) => t.id === nid)) return { action: 'play', id: nid, queue: q };
  }
  if (shuffle) {
    let cand = list[Math.floor(random() * list.length)];
    if (list.length > 1) {
      let tries = 0;
      while (cand.id === currentId && tries < 6) {
        cand = list[Math.floor(random() * list.length)];
        tries++;
      }
    }
    return { action: 'play', id: cand.id, queue: q };
  }
  const idx = list.findIndex((t) => t.id === currentId);
  if (autoAdvance && repeatMode === 'off' && idx === list.length - 1) {
    return { action: 'stop', queue: q };
  }
  const nextIdx = (idx + 1 + list.length) % list.length;
  return { action: 'play', id: list[nextIdx].id, queue: q };
}

// previousTrack: what the Previous button does. More than 3 s into a track
// restarts it (standard behaviour); otherwise it walks the play history,
// then falls back to shuffle / the previous track in order.
export function previousTrack({ tracks, currentId, history, currentTime, shuffle, random = Math.random }) {
  const list = tracks || [];
  if (!list.length) return { action: 'stop', history: [...(history || [])] };
  if (currentTime > 3) return { action: 'restart', history: [...(history || [])] };
  const h = [...(history || [])];
  while (h.length) {
    const prev = h.pop();
    if (list.some((t) => t.id === prev)) return { action: 'play', id: prev, history: h };
  }
  if (shuffle) {
    return { action: 'play', id: list[Math.floor(random() * list.length)].id, history: h };
  }
  const idx = list.findIndex((t) => t.id === currentId);
  const prevIdx = (idx - 1 + list.length) % list.length;
  return { action: 'play', id: list[prevIdx].id, history: h };
}

// --- IndexedDB (audio file blobs — browser only) ----------------------------
// Every function rejects (never throws synchronously) when IndexedDB is
// unavailable, so node tests can import this module safely.
function musicDbUnavailable() {
  return new Error('IndexedDB is not available here');
}

export function openMusicDb() {
  return new Promise((resolve, reject) => {
    try {
      if (typeof indexedDB === 'undefined') return reject(musicDbUnavailable());
      const req = indexedDB.open(MUSIC_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(MUSIC_DB_STORE)) {
          req.result.createObjectStore(MUSIC_DB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('could not open music library database'));
    } catch (e) {
      reject(e);
    }
  });
}

function dbTx(db, mode) {
  return db.transaction(MUSIC_DB_STORE, mode).objectStore(MUSIC_DB_STORE);
}

export async function saveFileBlob(id, blob) {
  const db = await openMusicDb();
  try {
    await new Promise((resolve, reject) => {
      const req = dbTx(db, 'readwrite').put({ id, blob });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('could not save audio file'));
    });
  } finally {
    db.close();
  }
}

export async function loadFileBlob(id) {
  const db = await openMusicDb();
  try {
    const row = await new Promise((resolve, reject) => {
      const req = dbTx(db, 'readonly').get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('could not read audio file'));
    });
    return row ? row.blob : null;
  } finally {
    db.close();
  }
}

export async function deleteFileBlob(id) {
  const db = await openMusicDb();
  try {
    await new Promise((resolve, reject) => {
      const req = dbTx(db, 'readwrite').delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('could not delete audio file'));
    });
  } finally {
    db.close();
  }
}

// All stored blobs, as Map<trackId, Blob> — used on load to re-create
// object URLs for the file tracks.
export async function loadAllFileBlobs() {
  const db = await openMusicDb();
  try {
    const rows = await new Promise((resolve, reject) => {
      const req = dbTx(db, 'readonly').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error || new Error('could not read audio files'));
    });
    return new Map(rows.map((r) => [r.id, r.blob]));
  } finally {
    db.close();
  }
}
