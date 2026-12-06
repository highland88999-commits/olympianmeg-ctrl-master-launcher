// lib/music/spotify-player.js
// /music + radio — Spotify Web Playback SDK, shared by both.
//
// Extracted from components/radio/MySpotifyPanel.jsx (which had the only
// copy): the SDK is the ONLY official way to stream full Spotify tracks
// in a browser, and it requires the LISTENER's Spotify Premium account
// (mobile-only plans excluded). No Premium, no SDK playback — the caller
// must check `premium` first (from /api/spotify/token) and fall through
// to previews instead. Nothing here fakes a track.
//
// - The client secret NEVER exists: public client + PKCE, tokens refresh
//   server-side; the browser only ever holds short-lived access tokens
//   (fetched fresh through `getToken`, which the caller wires to
//   /api/spotify/token).
// - The SDK script comes from Spotify's own CDN (sdk.scdn.co). It is
//   loaded lazily, once per page, and every loader failure resolves to
//   a plain-English status — never a hang.
// - Playback goes through Spotify's own Web API (transfer + play) with
//   the SDK device id, exactly as the radio panel did. The SDK's
//   player_state_changed events are the only source of playing state.

import { SPOTIFY_API_BASE } from '@/lib/radio/spotify-auth';

export const SPOTIFY_SDK_URL = 'https://sdk.scdn.co/spotify-player.js';
export const SPOTIFY_SDK_LOAD_TIMEOUT_MS = 15000;
// How long the play path waits for the SDK device to become ready before
// giving up on the Spotify candidate (Merlin, Dec 5 2026): on iOS the SDK
// can never become ready — Spotify does not support the Web Playback SDK
// on mobile browsers — and without a timeout playUri would wait forever,
// so the track would never play and never fall through to the preview.
export const SPOTIFY_DEVICE_WAIT_TIMEOUT_MS = 10000;

let sdkPromise = null;

// Load the Web Playback SDK script once per page. Resolves to the
// `Spotify` global, or rejects with a short code ('no-window',
// 'spotify-sdk-timeout', 'spotify-sdk-load-failed'). Safe to call
// repeatedly — the same promise is shared.
export function loadSpotifySdk({ windowRef, documentRef } = {}) {
  const w = windowRef || (typeof window !== 'undefined' ? window : null);
  const d = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!w || !d) return Promise.reject(new Error('no-window'));
  if (w.Spotify) return Promise.resolve(w.Spotify);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      sdkPromise = null;
      reject(new Error('spotify-sdk-timeout'));
    }, SPOTIFY_SDK_LOAD_TIMEOUT_MS);
    const prev = w.onSpotifyWebPlaybackSDKReady;
    w.onSpotifyWebPlaybackSDKReady = () => {
      clearTimeout(timeout);
      if (typeof prev === 'function') {
        try { prev(); } catch {}
      }
      resolve(w.Spotify);
    };
    if (!d.querySelector(`script[src="${SPOTIFY_SDK_URL}"]`)) {
      const el = d.createElement('script');
      el.src = SPOTIFY_SDK_URL;
      el.async = true;
      el.onerror = () => {
        clearTimeout(timeout);
        sdkPromise = null;
        reject(new Error('spotify-sdk-load-failed'));
      };
      d.head.appendChild(el);
    }
  });
  return sdkPromise;
}

// Thin client for Spotify's own Web API, through the caller's token
// getter. Throws plain-English errors; 401 means "connect again".
export async function spotifyApiFetch(getToken, path, { method = 'GET', body = null, deviceId = null } = {}) {
  const tok = await getToken();
  const access = tok && tok.access_token;
  if (!access) throw new Error('Not connected to Spotify.');
  const url = deviceId
    ? `${SPOTIFY_API_BASE}${path}${path.includes('?') ? '&' : '?'}device_id=${encodeURIComponent(deviceId)}`
    : `${SPOTIFY_API_BASE}${path}`;
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Couldn't reach Spotify. Check your connection and try again.");
  }
  if (res.status === 401) {
    const e = new Error('That Spotify sign-in expired. Please connect again.');
    e.code = 'auth';
    throw e;
  }
  if (res.status === 403) throw new Error('Spotify refused that action for this account.');
  if (res.status === 404) throw new Error('No Spotify player is available on this device yet.');
  if (!res.ok && res.status !== 204) throw new Error('Spotify refused the request. Please try again.');
  if (res.status === 204) return null;
  try { return await res.json(); } catch { return null; }
}

// Create + connect a Web Playback SDK player for a Premium account.
//   getToken: () => Promise<{ access_token } | null> — fresh token each call.
//   name: the device name shown in Spotify Connect.
//   onState: (state | null) => void — raw player_state_changed events.
//   onError: (code: 'load' | 'init' | 'auth' | 'account') => void.
// Resolves to { player, deviceId (once ready), disconnect() }.
// The device is claimed quietly (transfer, play: false) so later play
// calls land here without autoplaying.
export async function createSpotifyPlayer({ getToken, name = 'Olympus Music', onState, onError, deviceWaitTimeoutMs = SPOTIFY_DEVICE_WAIT_TIMEOUT_MS } = {}) {
  const Spotify = await loadSpotifySdk();
  const player = new Spotify.Player({
    name,
    getOAuthToken: (cb) => {
      getToken()
        .then((t) => cb((t && t.access_token) || ''))
        .catch(() => cb(''));
    },
    volume: 0.8,
  });

  let deviceId = null;
  let deviceWaiters = [];
  const setDevice = (id) => {
    deviceId = id;
    const waiters = deviceWaiters;
    deviceWaiters = [];
    for (const w of waiters) w(id);
  };
  // Wait for the SDK device to become ready. With a timeout (the play
  // path passes one): a never-ready device rejects instead of hanging
  // forever, so the engine falls through to the next source. Pause /
  // resume / next / previous pass no timeout and keep the old behaviour
  // (fail silent when there is no device).
  const waitForDevice = (timeoutMs = 0) => {
    if (deviceId) return Promise.resolve(deviceId);
    return new Promise((resolve, reject) => {
      let timer = null;
      const waiter = (id) => { if (timer) clearTimeout(timer); resolve(id); };
      deviceWaiters.push(waiter);
      if (timeoutMs > 0) {
        timer = setTimeout(() => {
          deviceWaiters = deviceWaiters.filter((w) => w !== waiter);
          reject(new Error('spotify-device-timeout'));
        }, timeoutMs);
      }
    });
  };

  player.addListener('ready', ({ device_id }) => {
    if (!device_id) return;
    setDevice(device_id);
    // Claim the device quietly (no autoplay) so later play calls land here.
    spotifyApiFetch(getToken, '/me/player', {
      method: 'PUT', body: { device_ids: [device_id], play: false },
    }).catch(() => {});
  });
  player.addListener('not_ready', () => setDevice(null));
  player.addListener('player_state_changed', (state) => {
    if (typeof onState === 'function') {
      try { onState(state || null); } catch {}
    }
  });
  const fail = (code) => () => {
    if (typeof onError === 'function') {
      try { onError(code); } catch {}
    }
  };
  player.addListener('initialization_error', fail('init'));
  player.addListener('authentication_error', fail('auth'));
  player.addListener('account_error', fail('account'));
  player.addListener('playback_error', () => {});

  const ok = await player.connect();
  if (!ok) {
    try { player.disconnect(); } catch {}
    throw new Error('spotify-sdk-connect-failed');
  }

  return {
    player,
    get deviceId() { return deviceId; },
    waitForDevice,
    // Play one track URI on this device. Throws the plain-English
    // spotifyApiFetch errors (incl. NO_DEVICE_NOTICE when the device
    // is not ready yet).
    async playUri(uri) {
      if (!uri) throw new Error("Couldn't play that track.");
      const id = await waitForDevice(deviceWaitTimeoutMs);
      if (!id) throw new Error("Couldn't reach a Spotify player on this device. Open Spotify on this device, then try again.");
      await spotifyApiFetch(getToken, '/me/player/play', {
        method: 'PUT', body: { uris: [uri] }, deviceId: id,
      });
    },
    async playUris(uris) {
      const list = (Array.isArray(uris) ? uris : []).filter(Boolean);
      if (!list.length) throw new Error("Couldn't play those tracks.");
      const id = await waitForDevice(deviceWaitTimeoutMs);
      if (!id) throw new Error("Couldn't reach a Spotify player on this device. Open Spotify on this device, then try again.");
      await spotifyApiFetch(getToken, '/me/player/play', {
        method: 'PUT', body: { uris: list }, deviceId: id,
      });
    },
    async pause() {
      const id = await waitForDevice();
      if (!id) return;
      await spotifyApiFetch(getToken, '/me/player/pause', { method: 'PUT', deviceId: id });
    },
    async resume() {
      const id = await waitForDevice();
      if (!id) return;
      await spotifyApiFetch(getToken, '/me/player/play', { method: 'PUT', deviceId: id });
    },
    async next() {
      const id = await waitForDevice();
      if (!id) return;
      await spotifyApiFetch(getToken, '/me/player/next', { method: 'POST', deviceId: id });
    },
    async previous() {
      const id = await waitForDevice();
      if (!id) return;
      await spotifyApiFetch(getToken, '/me/player/previous', { method: 'POST', deviceId: id });
    },
    async setVolume(volume) {
      try {
        if (typeof player.setVolume === 'function') await player.setVolume(Math.max(0, Math.min(1, volume)));
      } catch {}
    },
    // Seek to a position (ms) — the engine's restore path calls this
    // after playUri resolves. Never throws.
    async seek(positionMs) {
      try {
        const ms = Math.max(0, Math.round(Number(positionMs) || 0));
        if (typeof player.seek === 'function') await player.seek(ms);
      } catch {}
    },
    // Current playback state from the SDK itself ({ position, duration
    // in ms, paused, track_window }) — the engine polls it once a
    // second for the progress bar and the natural-end watch. Null when
    // the SDK has no state yet. Never throws.
    async getCurrentState() {
      try {
        if (typeof player.getCurrentState !== 'function') return null;
        return await player.getCurrentState();
      } catch {
        return null;
      }
    },
    disconnect() {
      try { player.disconnect(); } catch {}
    },
  };
}

// Short-lived Spotify access token through OUR server route (the
// refresh token never leaves the server). Returns
// { connected, premium, access_token } or { connected: false, ... }.
// `getBearer` is the caller's Supabase access token getter.
export async function fetchSpotifyAccessToken(getBearer) {
  try {
    const bearer = await getBearer();
    if (!bearer) return { connected: false };
    const res = await fetch('/api/spotify/token', {
      headers: { Authorization: `Bearer ${bearer}` },
      cache: 'no-store',
    });
    if (!res.ok) return { connected: false };
    const data = await res.json().catch(() => null);
    if (!data || !data.connected) return { connected: false };
    return {
      connected: true,
      premium: data.premium === true,
      product: data.product || 'unknown',
      displayName: data.display_name || '',
      access_token: data.access_token || null,
    };
  } catch {
    return { connected: false };
  }
}
