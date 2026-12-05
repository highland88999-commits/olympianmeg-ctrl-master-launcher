// app/api/spotify/playlists/route.js
// GET /api/spotify/playlists                  -> the SIGNED-IN user's own
//   Spotify playlists: { playlists: [{ id, name, trackCount }] }.
// GET /api/spotify/playlists?playlistId=<id>  -> that playlist's tracks:
//   { items: [{ id, title, artist, uri }] } (up to 500 tracks).
//
// Lets /music add a whole Spotify playlist to the library (Merlin,
// Dec 4, 2026). No new Spotify scopes are required: 'playlist-read-private'
// is already in the connect-time scope string (lib/radio/spotify-auth.js),
// so a connected account can read its own playlists, public and private.
//
// Security contract (same as the rest of /api/spotify/*):
// - The caller's Supabase session is verified (Bearer <access_token>).
// - The Spotify access token is read (and refreshed) SERVER-SIDE from the
//   spotify_tokens table — it never reaches the browser through this route.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { SPOTIFY_API_BASE, isExpired } from '@/lib/radio/spotify-auth';
import {
  getAdminClient,
  getSpotifyClientId,
  getUserFromRequest,
  refreshTokens,
  jsonError,
} from '../_server';
import { apiGuard } from '@/lib/api-guard';

const PLAYLIST_LIST_LIMIT = 50;
const PLAYLIST_TRACKS_PAGE = 100;
const PLAYLIST_TRACKS_MAX_PAGES = 5; // 500 tracks per playlist

// Server-side read of the user's Spotify access token, refreshing when the
// stored one is past its safety skew. Mirrors app/api/spotify/search/route.js.
async function getServerAccessToken(admin, user) {
  const { data: row, error: readError } = await admin
    .from('spotify_tokens')
    .select('access_token, refresh_token, expires_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (readError || !row) {
    const e = new Error('Spotify is not connected for this account.');
    e.status = 409;
    throw e;
  }

  if (!isExpired(row.expires_at)) return row.access_token;

  try {
    const fresh = await refreshTokens(row.refresh_token);
    const expiresAt = new Date(Date.now() + (fresh.expires_in || 3600) * 1000).toISOString();
    const patch = {
      access_token: fresh.access_token,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    };
    if (fresh.refresh_token) patch.refresh_token = fresh.refresh_token;
    await admin.from('spotify_tokens').update(patch).eq('user_id', user.id);
    return fresh.access_token;
  } catch (e) {
    if (e.code === 'invalid_grant') {
      await admin.from('spotify_tokens').delete().eq('user_id', user.id);
      const err = new Error('That Spotify sign-in expired or was revoked. Please connect again.');
      err.status = 409;
      throw err;
    }
    throw e;
  }
}

function mapPlaylist(p) {
  if (!p || typeof p !== 'object') return null;
  const id = typeof p.id === 'string' ? p.id.trim() : '';
  const name = typeof p.name === 'string' ? p.name.trim() : '';
  if (!id || !name) return null;
  return {
    id,
    name,
    trackCount: p.tracks && typeof p.tracks.total === 'number' ? p.tracks.total : 0,
  };
}

function mapPlaylistTrack(item) {
  const t = item && item.track;
  if (!t || typeof t !== 'object' || t.is_local) return null;
  const id = typeof t.id === 'string' ? t.id.trim() : '';
  const name = typeof t.name === 'string' ? t.name.trim() : '';
  if (!id || !name) return null;
  const artists = Array.isArray(t.artists)
    ? t.artists.map((a) => (a && a.name ? String(a.name) : '')).filter(Boolean).join(', ')
    : '';
  return {
    id,
    title: name,
    artist: artists || 'Unknown artist',
    uri: typeof t.uri === 'string' && t.uri ? t.uri : `spotify:track:${id}`,
  };
}

export const GET = apiGuard(async function GET(req) {
  if (!getSpotifyClientId()) {
    return NextResponse.json({ ok: false, playlists: [], items: [], unconfigured: true });
  }

  const { user, error, status } = await getUserFromRequest(req);
  if (error) return jsonError(error, status);

  let admin;
  try {
    admin = getAdminClient();
  } catch {
    return jsonError('The service is not configured yet.', 503);
  }

  let accessToken;
  try {
    accessToken = await getServerAccessToken(admin, user);
  } catch (e) {
    return jsonError(e.message, e.status || 502);
  }

  const playlistId = (new URL(req.url).searchParams.get('playlistId') || '').trim();

  // --- one playlist's tracks (paged) -------------------------------------
  if (playlistId) {
    const items = [];
    let url = `${SPOTIFY_API_BASE}/playlists/${encodeURIComponent(playlistId)}/tracks?limit=${PLAYLIST_TRACKS_PAGE}&fields=items(track(id,name,artists(name),uri,is_local)),next`;
    for (let page = 0; page < PLAYLIST_TRACKS_MAX_PAGES && url; page++) {
      let res;
      try {
        res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
      } catch {
        return jsonError("Couldn't reach Spotify. Check your connection and try again.", 502);
      }
      if (res.status === 401) return jsonError('That Spotify sign-in expired. Please connect again.', 409);
      if (res.status === 404) return jsonError("That playlist couldn't be found.", 404);
      if (res.status === 429) return jsonError('Spotify is rate-limiting right now. Wait a moment and try again.', 429);
      if (!res.ok) return jsonError('Spotify refused the request. Please try again.', 502);
      let data = null;
      try { data = await res.json(); } catch { data = null; }
      for (const item of (data && data.items) || []) {
        const mapped = mapPlaylistTrack(item);
        if (mapped) items.push(mapped);
      }
      url = (data && data.next) || null;
    }
    return NextResponse.json({ items });
  }

  // --- the user's own playlists -------------------------------------------
  let res;
  try {
    res = await fetch(
      `${SPOTIFY_API_BASE}/me/playlists?limit=${PLAYLIST_LIST_LIMIT}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
  } catch {
    return jsonError("Couldn't reach Spotify. Check your connection and try again.", 502);
  }
  if (res.status === 401) return jsonError('That Spotify sign-in expired. Please connect again.', 409);
  if (res.status === 429) return jsonError('Spotify is rate-limiting right now. Wait a moment and try again.', 429);
  if (!res.ok) return jsonError('Spotify refused the request. Please try again.', 502);
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  const playlists = ((data && data.items) || []).map(mapPlaylist).filter(Boolean);
  return NextResponse.json({ playlists });
});
