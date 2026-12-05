// lib/music/search.js
// /music — SEARCH (Merlin, Dec 4 ~03:56). One search covers two places:
// the user's LIBRARY (filterTracks in lib/music/library.js) and
// DISCOVERY — the connected services. This file is the discovery half:
// what each service can actually search, mapped to track-shaped
// results the library understands (makeTrack-compatible, so ADD TO
// LIBRARY is one dedupe check + one append).
//
// What each service gives (checked Dec 4, 2026 — do not pretend otherwise):
// - Spotify: the user's own connected account, through
//   /api/spotify/search (the token stays server-side). Returns title,
//   artist, spotifyId, spotifyUri, previewUrl. Not connected ->
//   'not-connected'; client id missing -> 'unconfigured'.
// - Apple Music: the public iTunes Search API (no sign-in, no key).
//   Returns title, artist, appleMusicId (the iTunes trackId IS the
//   Apple Music catalog id), previewUrl.
// - YouTube / YouTube Music: no search API without a key — the
//   discovery row opens the service's own search page for the query
//   (the page's existing "Find on YouTube" pattern), never fake results.
// - SoundCloud: search needs a SoundCloud API app (not set up) — the
//   row says so; adding by SoundCloud link still works.
// - Amazon Music: no third-party search or playback API — import only.
//
// Every function never throws: a failed lookup resolves to a status,
// and the page says so in plain words.

export const DISCOVERY_LIMIT = 8;

// The iTunes Search API URL for a free-text discovery query.
export function itunesDiscoveryUrl(query, limit = DISCOVERY_LIMIT) {
  const term = String(query || '').trim().slice(0, 100);
  return `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`;
}

// The YouTube Music search page for a query (opens in a new tab —
// the service's own search, not ours).
export function ytMusicSearchUrl(query) {
  return `https://music.youtube.com/search?q=${encodeURIComponent(String(query || '').trim())}`;
}

// iTunes search results -> track-shaped discovery results. Drops
// entries with no title/artist/id; dedupes by Apple Music id,
// keeping the first occurrence and preserving relevance order.
export function mapItunesDiscovery(results) {
  const list = Array.isArray(results) ? results : [];
  const seen = new Set();
  const out = [];
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    const title = typeof r.trackName === 'string' ? r.trackName.trim() : '';
    const artist = typeof r.artistName === 'string' ? r.artistName.trim() : '';
    const appleMusicId = r.trackId != null ? String(r.trackId) : '';
    if (!title || !artist || !appleMusicId) continue;
    if (seen.has(appleMusicId)) continue;
    seen.add(appleMusicId);
    out.push({
      title,
      artist,
      source: 'apple',
      appleMusicId,
      previewUrl: typeof r.previewUrl === 'string' ? r.previewUrl : '',
    });
  }
  return out;
}

// Search Apple Music (public iTunes API — no sign-in, no key).
// Returns { status: 'ok' | 'none' | 'unavailable', results }.
export async function searchItunes(query, { fetchFn, limit } = {}) {
  try {
    const q = String(query || '').trim();
    if (q.length < 2) return { status: 'none', results: [] };
    const doFetch = fetchFn || fetch;
    const res = await doFetch(itunesDiscoveryUrl(q, limit));
    if (!res.ok) return { status: 'unavailable', results: [] };
    const data = await res.json();
    const results = mapItunesDiscovery(data && data.results);
    return results.length ? { status: 'ok', results } : { status: 'none', results: [] };
  } catch {
    return { status: 'unavailable', results: [] };
  }
}

// /api/spotify/search items -> track-shaped discovery results. Drops
// entries with no id; dedupes by Spotify id, keeping the first
// occurrence and preserving relevance order.
export function mapSpotifyDiscovery(items) {
  const list = Array.isArray(items) ? items : [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const artist = typeof item.artist === 'string' ? item.artist.trim() : '';
    if (!id || !title || !artist) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      title,
      artist,
      source: 'spotify',
      spotifyId: id,
      spotifyUri: typeof item.uri === 'string' && item.uri ? item.uri : `spotify:track:${id}`,
      previewUrl: typeof item.previewUrl === 'string' ? item.previewUrl : '',
    });
  }
  return out;
}

// Search Spotify through the user's own connected account.
// getToken: the caller's Supabase access-token getter (the Spotify
// token itself stays server-side). Returns
// { status: 'ok' | 'none' | 'not-connected' | 'unconfigured' |
//   'unavailable', results }.
export async function searchSpotify(query, getToken, { fetchFn } = {}) {
  try {
    const q = String(query || '').trim();
    if (q.length < 2) return { status: 'none', results: [] };
    const token = typeof getToken === 'function' ? await getToken() : null;
    if (!token) return { status: 'not-connected', results: [] };
    const doFetch = fetchFn || fetch;
    const res = await doFetch(`/api/spotify/search?q=${encodeURIComponent(q)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 409) return { status: 'not-connected', results: [] };
    if (!res.ok) return { status: 'unavailable', results: [] };
    const body = await res.json().catch(() => null);
    if (body && body.unconfigured) return { status: 'unconfigured', results: [] };
    const results = mapSpotifyDiscovery(body && body.items);
    return results.length ? { status: 'ok', results } : { status: 'none', results: [] };
  } catch {
    return { status: 'unavailable', results: [] };
  }
}

// --- Spotify playlists (Merlin, Dec 4 ~19:38) -------------------------------
// The user's own Spotify playlists, and the tracks inside one playlist,
// through /api/spotify/playlists (the token stays server-side, same as
// search). 'playlist-read-private' is already in the connect-time
// scopes, so no re-sign-in is needed to read them. The mappers return
// track-shaped results the library understands (makeTrack-compatible),
// so ADD TO LIBRARY is one dedupe check + one append, same as the
// Drive add.

// /api/spotify/playlists -> [{ id, name, trackCount }]. Drops entries
// with no id/name; dedupes by id, keeping the first occurrence.
export function mapSpotifyPlaylists(items) {
  const list = Array.isArray(items) ? items : [];
  const seen = new Set();
  const out = [];
  for (const p of list) {
    if (!p || typeof p !== 'object') continue;
    const id = typeof p.id === 'string' ? p.id.trim() : '';
    const name = typeof p.name === 'string' ? p.name.trim() : '';
    if (!id || !name) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, name, trackCount: typeof p.trackCount === 'number' ? p.trackCount : 0 });
  }
  return out;
}

// /api/spotify/playlists?playlistId=… -> track-shaped results.
export function mapSpotifyPlaylistTracks(items) {
  const list = Array.isArray(items) ? items : [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    const artist = typeof item.artist === 'string' ? item.artist.trim() : '';
    if (!id || !title || !artist) continue;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({
      title,
      artist,
      source: 'spotify',
      spotifyId: id,
      spotifyUri: typeof item.uri === 'string' && item.uri ? item.uri : `spotify:track:${id}`,
    });
  }
  return out;
}

// List the user's own Spotify playlists.
// Returns { status: 'ok' | 'none' | 'not-connected' | 'unconfigured' |
//   'unavailable', playlists }.
export async function listSpotifyPlaylists(getToken, { fetchFn } = {}) {
  try {
    const token = typeof getToken === 'function' ? await getToken() : null;
    if (!token) return { status: 'not-connected', playlists: [] };
    const doFetch = fetchFn || fetch;
    const res = await doFetch('/api/spotify/playlists', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 409) return { status: 'not-connected', playlists: [] };
    if (!res.ok) return { status: 'unavailable', playlists: [] };
    const body = await res.json().catch(() => null);
    if (body && body.unconfigured) return { status: 'unconfigured', playlists: [] };
    const playlists = mapSpotifyPlaylists(body && body.playlists);
    return playlists.length ? { status: 'ok', playlists } : { status: 'none', playlists: [] };
  } catch {
    return { status: 'unavailable', playlists: [] };
  }
}

// List the tracks inside one Spotify playlist.
// Returns { status: 'ok' | 'none' | 'not-connected' | 'unconfigured' |
//   'unavailable', results }.
export async function listSpotifyPlaylistTracks(playlistId, getToken, { fetchFn } = {}) {
  try {
    const id = String(playlistId || '').trim();
    if (!id) return { status: 'none', results: [] };
    const token = typeof getToken === 'function' ? await getToken() : null;
    if (!token) return { status: 'not-connected', results: [] };
    const doFetch = fetchFn || fetch;
    const res = await doFetch(`/api/spotify/playlists?playlistId=${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401 || res.status === 409) return { status: 'not-connected', results: [] };
    if (!res.ok) return { status: 'unavailable', results: [] };
    const body = await res.json().catch(() => null);
    if (body && body.unconfigured) return { status: 'unconfigured', results: [] };
    const results = mapSpotifyPlaylistTracks(body && body.items);
    return results.length ? { status: 'ok', results } : { status: 'none', results: [] };
  } catch {
    return { status: 'unavailable', results: [] };
  }
}
