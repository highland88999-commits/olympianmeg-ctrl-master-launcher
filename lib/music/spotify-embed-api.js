// lib/music/spotify-embed-api.js
// The official Spotify Embed IFrame API loader, shared by the radio's
// SpotifyEmbed host and the /music playback engine (which uses the
// embed as the last-resort transport for spotify:track URIs).
//
// Extracted from components/radio/SpotifyEmbed.jsx — same behaviour:
// loads Spotify's own script once per page, resolves to the IFrame API,
// rejects with a short code on timeout or load failure ('no-window',
// 'spotify-api-timeout', 'spotify-api-load-failed'). Never hangs.

export const SPOTIFY_IFRAME_API_URL = 'https://open.spotify.com/embed/iframe-api/v1';
export const SPOTIFY_IFRAME_API_TIMEOUT_MS = 15000;

let apiPromise = null;

export function loadSpotifyIframeApi({ windowRef, documentRef } = {}) {
  const w = windowRef || (typeof window !== 'undefined' ? window : null);
  const d = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!w || !d) return Promise.reject(new Error('no-window'));
  if (w.SpotifyIframeApiReady) return w.SpotifyIframeApiReady;
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('spotify-api-timeout')), SPOTIFY_IFRAME_API_TIMEOUT_MS);
    const prev = w.onSpotifyIframeApiReady;
    w.onSpotifyIframeApiReady = (api) => {
      clearTimeout(timeout);
      if (typeof prev === 'function') {
        try { prev(api); } catch {}
      }
      w.SpotifyIframeApiReady = Promise.resolve(api);
      resolve(api);
    };
    const script = d.querySelector(`script[src="${SPOTIFY_IFRAME_API_URL}"]`);
    if (!script) {
      const el = d.createElement('script');
      el.src = SPOTIFY_IFRAME_API_URL;
      el.async = true;
      el.onerror = () => {
        clearTimeout(timeout);
        apiPromise = null;
        reject(new Error('spotify-api-load-failed'));
      };
      d.head.appendChild(el);
    }
  });
  return apiPromise;
}
