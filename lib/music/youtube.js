// lib/music/youtube.js
// /music — YouTube Music library pull, client side (Merlin, Dec 4 2026).
//
// Pulls the user's YouTube Music liked songs, playlists (+ tracks), and
// the user library into the /music library, through the OFFICIAL YouTube
// Data API v3 only. No unofficial ytmusicapi, no scraping.
//
// How the token gets here: the browser calls Google directly with the
// YouTube flow's own token — captured when the user tapped the
// YouTube Music row and stored in its own slot (see
// lib/music/google-scopes.js). The token lives in memory only and is
// read fresh per call. 401/403 becomes an honest status, never a
// silent failure.
//
// What the official API can and cannot pull (verified against Google's
// own docs):
//   CAN: liked songs — the Liked videos playlist, id "LL" (read from
//     channels.list contentDetails.relatedPlaylists.likes every time;
//     never derived from the channel id). The user's own playlists —
//     playlists.list?mine=true. Tracks in any playlist —
//     playlistItems.list?playlistId=... . The reachable "user library"
//     is Liked + owned playlists (+ tracks).
//   CANNOT: saved albums / saved artists in YouTube Music — there is no
//     YouTube Music library endpoint; Data API v3 is YouTube-video
//     centric. Liked videos is a window of the most recent 5,000 likes.
//     No clean music metadata — video titles + channel names only, so
//     titles are parsed heuristically (same family as the paste-import).
//     Watch Later (WL) is not accessible to third-party apps.
//   IMPORT BY LINK (Merlin, Dec 4 ~23:28): paste any YouTube / YouTube
//     Music playlist link and import the WHOLE playlist in one tap —
//     playlistItems.list works for any PUBLIC playlist id, not just the
//     user's own. Title from playlists.list?id=… (1 unit). One playlist
//     reads at most 20 pages (1,000 items); `truncated` says so honestly.
//     Watch Later (WL) is not importable — YouTube does not let other
//     apps read it.
//   SCOPE: https://www.googleapis.com/auth/youtube.readonly — the single
//     read-only scope. It is a Google Sensitive scope (Testing mode =
//     only listed test users; Production = needs Google verification).
//   QUOTA: 10,000 units/day per Google Cloud project (resets midnight
//     Pacific), shared across ALL users. Every list call = 1 unit. A
//     500-item sync costs ~30 units; a heavy user costs a few hundred.
//     Free — no cost, nothing to buy. search.list is never called
//     (100 units a call) and no writes are made (50 units).
//
// Dashboard steps (Merlin's, not the build's): enable YouTube Data API
// v3 in Google Cloud; add the youtube.readonly scope to the Google
// Cloud OAuth consent screen (the Supabase dashboard has NO scopes
// field — the scope is requested in code by connectYouTube, see
// lib/music/google-scopes.js); then sign in with Google again so the
// new token carries it.
//
// Every function below never throws and takes an injectable fetchFn so
// the unit tests can stub Google. Statuses: 'ok' | 'unauthorized' (no
// token / 401) | 'forbidden' (403 — reason parsed: 'api' = YouTube Data
// API v3 not enabled in the Cloud project, 'scope' = the YouTube scope
// is missing from the token) | 'no-channel' (Google account has no
// YouTube channel) | 'unavailable' (network / anything else).
import { makeTrack } from './library.js';

export const YOUTUBE_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
export const YT_API = 'https://www.googleapis.com/youtube/v3';
export const YT_PAGE_SIZE = 50;
// One playlist is read at most 20 pages (1,000 items); the whole pull
// stops at 2,000 tracks. Liked videos itself caps at 5,000 on Google's
// side, so the cap below is the binding one for very large libraries.
export const YT_PULL_MAX_PAGES_PER_LIST = 20;
export const YT_PULL_MAX_PLAYLIST_PAGES = 5; // 250 owned playlists
export const YT_PULL_MAX_TRACKS = 2000;
// Automatic pulls run at most once per 24 h per device; manual
// "Sync now" bypasses the throttle.
export const YT_SYNC_MIN_INTERVAL_MS = 24 * 60 * 60 * 1000;
export const YT_LAST_SYNC_KEY = 'olympus:music:ytmusic-last-sync:v1';

// --- small helpers ----------------------------------------------------------

function ytHeaders(token) {
  return { Authorization: `Bearer ${token}` };
}

async function ytJson(res) {
  try { return await res.json(); } catch { return null; }
}

// The 403 reason tells the user exactly which dashboard step is missing:
// 'accessNotConfigured' = YouTube Data API v3 not enabled in the Cloud
// project; 'insufficientPermissions' (or a plain 'forbidden') = the
// YouTube scope is missing from the token.
export function youTubeForbiddenReason(body) {
  const reason = body && body.error && Array.isArray(body.error.errors)
    && body.error.errors[0] && body.error.errors[0].reason;
  if (reason === 'accessNotConfigured') return 'api';
  return 'scope';
}

function statusFromHttp(res, body) {
  if (res.status === 401) return { status: 'unauthorized' };
  if (res.status === 403) return { status: 'forbidden', reason: youTubeForbiddenReason(body) };
  return { status: 'unavailable' };
}

async function ytGet(url, token, fetchFn) {
  const fetchImpl = fetchFn || fetch;
  try {
    const res = await fetchImpl(url, { headers: ytHeaders(token) });
    const body = await ytJson(res);
    return { res, body };
  } catch {
    return { res: null, body: null };
  }
}

// --- access check -----------------------------------------------------------
// channels.list?mine=true — proves the token reaches the YouTube API
// AND yields the Liked videos playlist id (read from the response every
// time; the literal "LL" is never derived from the channel id).
export async function checkYouTubeAccess(token, fetchFn) {
  if (!token) return { status: 'unauthorized' };
  const { res, body } = await ytGet(
    `${YT_API}/channels?part=contentDetails&mine=true&maxResults=1`,
    token, fetchFn,
  );
  if (!res) return { status: 'unavailable' };
  if (!res.ok) return statusFromHttp(res, body);
  const channel = body && Array.isArray(body.items) ? body.items[0] : null;
  if (!channel) return { status: 'no-channel' };
  const likes = channel.contentDetails
    && channel.contentDetails.relatedPlaylists
    && channel.contentDetails.relatedPlaylists.likes;
  if (!likes) return { status: 'no-channel' };
  return { status: 'ok', likesPlaylistId: likes };
}

// --- playlists --------------------------------------------------------------
// playlists.list?mine=true returns only the playlists the user created —
// Liked videos is NOT in it, so the caller fetches LL separately.
export async function listOwnPlaylists(token, fetchFn) {
  if (!token) return { status: 'unauthorized', playlists: [] };
  const playlists = [];
  let pageToken = '';
  let calls = 0;
  for (let page = 0; page < YT_PULL_MAX_PLAYLIST_PAGES; page++) {
    const url = `${YT_API}/playlists?part=snippet,contentDetails&mine=true`
      + `&maxResults=${YT_PAGE_SIZE}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const { res, body } = await ytGet(url, token, fetchFn);
    calls += 1;
    if (!res) return { status: 'unavailable', playlists, quotaUnits: calls };
    if (!res.ok) return { ...statusFromHttp(res, body), playlists, quotaUnits: calls };
    for (const item of (body && Array.isArray(body.items) ? body.items : [])) {
      playlists.push({
        id: item.id || '',
        title: (item.snippet && item.snippet.title) || 'Untitled playlist',
        itemCount: (item.contentDetails && item.contentDetails.itemCount) || 0,
      });
    }
    pageToken = (body && body.nextPageToken) || '';
    if (!pageToken) break;
  }
  return { status: 'ok', playlists, quotaUnits: calls };
}

// --- playlist items ---------------------------------------------------------

// A video title like "Daft Punk - Get Lucky (Official Video)" becomes
// { title: 'Get Lucky', artist: 'Daft Punk' }. Auto-generated YouTube
// Music uploads carry the artist in the channel ("Daft Punk - Topic").
// Falls back to the channel name, then 'Unknown artist' — the same
// fallback family as the paste-import.
export function parseYouTubeVideoTitle(title, channelTitle) {
  const raw = String(title || '').trim();
  const channel = String(channelTitle || '').trim();
  const topicArtist = channel.replace(/ - Topic$/i, '').trim();
  // Strip a trailing "(Official ...)" / "[Official ...]" suffix.
  const stripOfficial = (s) => s.replace(/\s*[(\[][^)\]]*official[^)\]]*[)\]]\s*$/i, '').trim();
  let artist = '';
  let name = raw;
  const sep = raw.match(/\s+[-–—]\s+/);
  if (sep) {
    const at = sep.index;
    artist = raw.slice(0, at).trim();
    name = raw.slice(at + sep[0].length).trim();
  }
  name = stripOfficial(name);
  if (!artist) artist = topicArtist || channel || 'Unknown artist';
  if (!name) name = raw;
  return { title: name, artist };
}

export function youTubeItemToTrack(item, source = 'ytmusic') {
  if (!item || !item.snippet) return null;
  const videoId = (item.snippet.resourceId && item.snippet.resourceId.videoId) || '';
  const title = item.snippet.title || '';
  // Private / deleted videos have no playable id — skip them.
  if (!videoId || title === 'Private video' || title === 'Deleted video') return null;
  const channelTitle = item.snippet.videoOwnerChannelTitle || item.snippet.channelTitle || '';
  const parsed = parseYouTubeVideoTitle(title, channelTitle);
  if (!parsed.title) return null;
  return makeTrack({ title: parsed.title, artist: parsed.artist, source, ytId: videoId });
}

export function youTubeItemsToTracks(items, source = 'ytmusic') {
  const out = [];
  for (const item of (Array.isArray(items) ? items : [])) {
    const t = youTubeItemToTrack(item, source);
    if (t) out.push(t);
  }
  return out;
}

// --- import by link ---------------------------------------------------------
// Paste a playlist link — YouTube or YouTube Music — and import the WHOLE
// playlist in one tap. The id comes from the link's list= parameter, a
// watch URL carrying list=, or a bare playlist id pasted on its own.
// Watch Later (WL) parses as 'WL' so the caller can say plainly it cannot
// be imported; Liked (LL) parses and imports like any other playlist.
function looksLikePlaylistId(s) {
  if (!s) return false;
  if (s === 'LL' || s === 'WL') return true;
  return /^(PL|OLAK|UU|RD)[A-Za-z0-9_-]{8,}$/.test(s);
}

export function parseYouTubePlaylistId(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (looksLikePlaylistId(raw)) return raw;
  let list = '';
  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    list = url.searchParams.get('list') || '';
  } catch {
    return '';
  }
  if (looksLikePlaylistId(list)) return list;
  // A list= value with no known prefix (a future YouTube format): pass it
  // through and let the API answer honestly instead of refusing it here.
  return /^[A-Za-z0-9_-]{10,}$/.test(list) ? list : '';
}

// The playlist's title, for the result toast ("42 tracks added from Road
// Trip"). playlists.list?id=… works for any PUBLIC playlist; a private or
// deleted one comes back empty ('not-found') or 403/401 like the rest.
export async function fetchYouTubePlaylistTitle(token, playlistId, fetchFn) {
  if (!token) return { status: 'unauthorized', title: '', quotaUnits: 0 };
  if (!playlistId) return { status: 'unavailable', title: '', quotaUnits: 0 };
  const url = `${YT_API}/playlists?part=snippet&id=${encodeURIComponent(playlistId)}&maxResults=1`;
  const { res, body } = await ytGet(url, token, fetchFn);
  if (!res) return { status: 'unavailable', title: '', quotaUnits: 1 };
  if (!res.ok) return { ...statusFromHttp(res, body), title: '', quotaUnits: 1 };
  const item = body && Array.isArray(body.items) ? body.items[0] : null;
  const title = (item && item.snippet && item.snippet.title) || '';
  if (!title) return { status: 'not-found', title: '', quotaUnits: 1 };
  return { status: 'ok', title, quotaUnits: 1 };
}

// Import-by-link, whole playlist in one tap: title first (so the result
// can name it), then the tracks, bounded like every other list read.
// `source` is 'ytmusic' for a music.youtube.com link and 'youtube' for a
// youtube.com link — both play through the same free YouTube embed.
export async function importYouTubePlaylist(token, playlistId, fetchFn, onProgress, source = 'ytmusic') {
  if (!token) return { status: 'unauthorized', title: '', tracks: [], quotaUnits: 0, truncated: false };
  if (!playlistId) return { status: 'unavailable', title: '', tracks: [], quotaUnits: 0, truncated: false };
  const titled = await fetchYouTubePlaylistTitle(token, playlistId, fetchFn);
  if (titled.status !== 'ok') {
    return { status: titled.status, reason: titled.reason || null, title: '', tracks: [], quotaUnits: titled.quotaUnits || 0, truncated: false };
  }
  const items = await listPlaylistTracks(token, playlistId, fetchFn, onProgress, source);
  if (items.status !== 'ok') {
    return { status: items.status, reason: items.reason || null, title: titled.title, tracks: [], quotaUnits: (titled.quotaUnits || 0) + (items.quotaUnits || 0), truncated: false };
  }
  return { status: 'ok', title: titled.title, tracks: items.tracks, quotaUnits: (titled.quotaUnits || 0) + (items.quotaUnits || 0), truncated: items.truncated };
}

// Reads one playlist (liked or owned) end to end, bounded. onProgress
// gets the running track count after each page.
export async function listPlaylistTracks(token, playlistId, fetchFn, onProgress, source = 'ytmusic') {
  if (!token) return { status: 'unauthorized', tracks: [], quotaUnits: 0, truncated: false };
  if (!playlistId) return { status: 'unavailable', tracks: [], quotaUnits: 0, truncated: false };
  const tracks = [];
  let pageToken = '';
  let calls = 0;
  for (let page = 0; page < YT_PULL_MAX_PAGES_PER_LIST; page++) {
    const url = `${YT_API}/playlistItems?part=snippet&playlistId=${encodeURIComponent(playlistId)}`
      + `&maxResults=${YT_PAGE_SIZE}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const { res, body } = await ytGet(url, token, fetchFn);
    calls += 1;
    if (!res) return { status: 'unavailable', tracks, quotaUnits: calls, truncated: false };
    if (!res.ok) return { ...statusFromHttp(res, body), tracks, quotaUnits: calls, truncated: false };
    for (const t of youTubeItemsToTracks(body && body.items, source)) tracks.push(t);
    if (typeof onProgress === 'function') { try { onProgress(tracks.length); } catch {} }
    pageToken = (body && body.nextPageToken) || '';
    if (!pageToken) break;
    if (tracks.length >= YT_PULL_MAX_TRACKS) break;
  }
  // The page bound stopped us while Google still had more — say so honestly.
  const truncated = Boolean(pageToken);
  return { status: 'ok', tracks: tracks.slice(0, YT_PULL_MAX_TRACKS), quotaUnits: calls, truncated };
}

// --- the pull -----------------------------------------------------------------
// Liked songs + every owned playlist (+ tracks) → tracks with source
// 'ytmusic' and a ytId, ready for the library's existing dedupe + add
// path. Returns the tracks plus counts and the quota spent (every list
// call = 1 unit). A playlist that fails mid-pull does not lose the rest:
// its tracks come back empty with the error noted, and `partial` is set.
export async function pullYouTubeMusicLibrary(token, fetchFn, onProgress) {
  if (!token) return { status: 'unauthorized', tracks: [], counts: { liked: 0, playlists: [], totalTracks: 0 }, quotaUnits: 0 };
  let quotaUnits = 0;
  const access = await checkYouTubeAccess(token, fetchFn);
  quotaUnits += 1;
  if (access.status !== 'ok') {
    return { status: access.status, reason: access.reason || null, tracks: [], counts: { liked: 0, playlists: [], totalTracks: 0 }, quotaUnits };
  }
  const owned = await listOwnPlaylists(token, fetchFn);
  quotaUnits += owned.quotaUnits || 0;
  if (owned.status !== 'ok') {
    return { status: owned.status, reason: owned.reason || null, tracks: [], counts: { liked: 0, playlists: [], totalTracks: 0 }, quotaUnits };
  }
  const tracks = [];
  const counts = { liked: 0, playlists: [], totalTracks: 0 };
  let partial = false;
  let truncated = false;
  const progress = (n) => {
    if (typeof onProgress === 'function') {
      try { onProgress(tracks.length + n); } catch {}
    }
  };
  // Liked songs first.
  const liked = await listPlaylistTracks(token, access.likesPlaylistId, fetchFn, progress);
  quotaUnits += liked.quotaUnits || 0;
  if (liked.status === 'ok') {
    for (const t of liked.tracks) tracks.push(t);
    counts.liked = liked.tracks.length;
  } else {
    partial = true;
  }
  // Then every owned playlist.
  for (const playlist of owned.playlists) {
    if (tracks.length >= YT_PULL_MAX_TRACKS) { truncated = true; break; }
    const items = await listPlaylistTracks(token, playlist.id, fetchFn, progress);
    quotaUnits += items.quotaUnits || 0;
    if (items.status === 'ok') {
      for (const t of items.tracks) {
        if (tracks.length >= YT_PULL_MAX_TRACKS) { truncated = true; break; }
        tracks.push(t);
      }
      counts.playlists.push({ id: playlist.id, title: playlist.title, count: items.tracks.length });
    } else {
      partial = true;
      counts.playlists.push({ id: playlist.id, title: playlist.title, count: 0, error: items.status });
    }
  }
  counts.totalTracks = tracks.length;
  return { status: 'ok', tracks, counts, quotaUnits, partial, truncated };
}
