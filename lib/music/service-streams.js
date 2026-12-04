// lib/music/service-streams.js
// /music — streaming straight from the service, where the service allows
// it. What each service actually gives (checked Dec 4, 2026 — do not
// pretend otherwise):
//
// - YouTube: the video embed plays the track's audio in full. Already
//   wired in the page (mu-ytBox). Needs the app open — that limit is real.
// - Apple Music / YouTube Music imports: no login, no key — the public
//   iTunes Search API (itunes.apple.com/search, CORS-open) returns a
//   30-second previewUrl for a matched song. A preview plays through the
//   page's own <audio> element, so background + lock-screen controls
//   work for those 30 seconds. Matching is strict: a preview only plays
//   when the title matches (and the artist overlaps) — a wrong song
//   never plays.
// - Spotify imports: the repo already has a Spotify OAuth integration
//   (/api/spotify/search — the SIGNED-IN user's own connected Spotify
//   account, token held server-side). Its search response carries a
//   30-second preview_url per track (added to mapSearchItem for this
//   round). Same deal: 30 seconds, through the <audio> element. When
//   Spotify is not connected for the account, or the client id is not
//   configured, the page says so and falls back to Find on YouTube.
// - Full Spotify playback (whole songs, in-app): needs the user's
//   Premium account + the Spotify Web Playback SDK. That is a bigger
//   lift and is NOT built here — flagged, not faked.
//
// Everything in this file never throws: a lookup that cannot run, finds
// nothing, or finds no match resolves to a "not available" answer, and
// the page says so in plain words.

export function itunesSearchUrl(artist, title) {
  const term = `${String(artist || '').trim()} ${String(title || '').trim()}`.trim();
  return `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=5`;
}

function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Best iTunes result for this song, or null. Title must match (exact, or
// one contains the other); the artist must overlap on at least one word.
// Results are already ranked by relevance, so the first passing match wins.
export function pickItunesPreview(results, artist, title) {
  const list = Array.isArray(results) ? results : [];
  const wantTitle = normalize(title);
  const wantArtist = normalize(artist);
  const wantArtistWords = new Set(wantArtist.split(' ').filter(Boolean));
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    const previewUrl = typeof r.previewUrl === 'string' ? r.previewUrl : '';
    if (!previewUrl) continue;
    const gotTitle = normalize(r.trackName);
    const gotArtist = normalize(r.artistName);
    if (!wantTitle || !gotTitle) continue;
    const titleOk = gotTitle === wantTitle || gotTitle.includes(wantTitle) || wantTitle.includes(gotTitle);
    if (!titleOk) continue;
    const gotArtistWords = new Set(gotArtist.split(' ').filter(Boolean));
    const artistOk =
      wantArtistWords.size === 0 ||
      [...wantArtistWords].some((w) => gotArtistWords.has(w)) ||
      gotArtist.includes(wantArtist) ||
      wantArtist.includes(gotArtist);
    if (!artistOk) continue;
    // The iTunes trackId IS the Apple Music catalog id for the song —
    // keep it so the paid MusicKit transport can play the full track
    // when Apple Music is connected (no extra lookup needed).
    return {
      previewUrl,
      trackName: r.trackName || '',
      artistName: r.artistName || '',
      appleMusicId: r.trackId != null ? String(r.trackId) : '',
    };
  }
  return null;
}

export async function fetchItunesPreview(artist, title, fetchFn) {
  try {
    const doFetch = fetchFn || fetch;
    const res = await doFetch(itunesSearchUrl(artist, title));
    if (!res.ok) return null;
    const data = await res.json();
    return pickItunesPreview(data && data.results, artist, title);
  } catch {
    return null;
  }
}

export function spotifyEmbedUrl(trackId) {
  return `https://open.spotify.com/embed/track/${encodeURIComponent(String(trackId || ''))}`;
}

// SoundCloud: public tracks play IN FULL through the SoundCloud widget
// embed — no sign-in, no key. That is the honest SoundCloud wiring:
// add by link, play the embed. Account sign-in (likes, playlists) needs
// a SoundCloud API app, which is not set up — the onboarding row says so.
export function isSoundCloudUrl(url) {
  try {
    const host = new URL(String(url || '')).hostname.toLowerCase();
    return host === 'soundcloud.com' || host.endsWith('.soundcloud.com');
  } catch {
    return false;
  }
}

export function soundcloudEmbedUrl(trackUrl) {
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(String(trackUrl || ''))}&auto_play=true&color=%23e94e1b`;
}

// Best Spotify search item (the slim shape from /api/spotify/search,
// which now carries previewUrl) for this song, or null. Same strict
// matching as the iTunes picker.
export function pickSpotifyPreview(items, artist, title) {
  const list = Array.isArray(items) ? items : [];
  const wantTitle = normalize(title);
  const wantArtist = normalize(artist);
  const wantArtistWords = new Set(wantArtist.split(' ').filter(Boolean));
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const previewUrl = typeof item.previewUrl === 'string' ? item.previewUrl : '';
    if (!previewUrl) continue;
    const gotTitle = normalize(item.title);
    const gotArtist = normalize(item.artist);
    if (!wantTitle || !gotTitle) continue;
    const titleOk = gotTitle === wantTitle || gotTitle.includes(wantTitle) || wantTitle.includes(gotTitle);
    if (!titleOk) continue;
    const gotArtistWords = new Set(gotArtist.split(' ').filter(Boolean));
    const artistOk =
      wantArtistWords.size === 0 ||
      [...wantArtistWords].some((w) => gotArtistWords.has(w)) ||
      gotArtist.includes(wantArtist) ||
      wantArtist.includes(gotArtist);
    if (!artistOk) continue;
    return { previewUrl, spotifyId: item.id || '', title: item.title || '', artist: item.artist || '' };
  }
  return null;
}

// Resolve a 30-second Spotify preview through the user's own connected
// Spotify account. Statuses: ok / none / not-connected / unconfigured /
// unavailable. Never throws.
export async function fetchSpotifyPreview(artist, title, getToken) {
  try {
    const token = await getToken();
    if (!token) return { status: 'not-connected' };
    const q = `${String(artist || '').trim()} ${String(title || '').trim()}`.trim();
    const res = await fetch(`/api/spotify/search?q=${encodeURIComponent(q)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (res.status === 401) return { status: 'not-connected' };
    if (res.status === 409) return { status: 'not-connected' };
    if (!res.ok) return { status: 'unavailable' };
    const body = await res.json();
    if (body && body.unconfigured) return { status: 'unconfigured' };
    const found = pickSpotifyPreview(body && body.items, artist, title);
    if (!found) return { status: 'none' };
    return { status: 'ok', ...found };
  } catch {
    return { status: 'unavailable' };
  }
}
