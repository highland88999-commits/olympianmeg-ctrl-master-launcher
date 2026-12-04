// lib/music/musickit.js
// /music — Apple Music full playback through MusicKit JS.
//
// What MusicKit needs (checked Dec 4, 2026 — do not pretend otherwise):
// - A DEVELOPER TOKEN: a JWT signed with a MusicKit private key, which
//   only exists for Apple Developer Program members ($99 USD/year).
//   The key lives server-side; the browser fetches the token from
//   /api/apple-music/token and never sees the private key. Until the
//   key exists, the route answers { configured: false } and nothing
//   here can play — the onboarding row says exactly that, with the cost.
// - The LISTENER's Apple Music subscription ($11.99 CAD/month in
//   Canada): the user authorizes with their Apple ID in the browser,
//   and MusicKit plays their subscription's catalogue. Without it,
//   authorize() fails and the caller falls through to previews.
//
// MusicKit JS itself comes from Apple's own CDN
// (js-cdn.music.apple.com/musickit/v3/musickit.js), loaded lazily once
// per page. Every loader/configure failure resolves to a plain-English
// status — never a hang, never a faked track.

export const MUSICKIT_URL = 'https://js-cdn.music.apple.com/musickit/v3/musickit.js';
export const MUSICKIT_LOAD_TIMEOUT_MS = 15000;

let musickitPromise = null;

// Load MusicKit JS once per page. Resolves to the `MusicKit` global,
// or rejects with a short code ('no-window', 'musickit-timeout',
// 'musickit-load-failed').
export function loadMusicKit({ windowRef, documentRef } = {}) {
  const w = windowRef || (typeof window !== 'undefined' ? window : null);
  const d = documentRef || (typeof document !== 'undefined' ? document : null);
  if (!w || !d) return Promise.reject(new Error('no-window'));
  if (w.MusicKit) return Promise.resolve(w.MusicKit);
  if (musickitPromise) return musickitPromise;
  musickitPromise = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      musickitPromise = null;
      reject(new Error('musickit-timeout'));
    }, MUSICKIT_LOAD_TIMEOUT_MS);
    const script = d.querySelector(`script[src="${MUSICKIT_URL}"]`);
    if (script) {
      // Already in the document but the global is not up yet — wait for it.
      const tick = () => {
        if (w.MusicKit) {
          clearTimeout(timeout);
          resolve(w.MusicKit);
        } else {
          setTimeout(tick, 50);
        }
      };
      tick();
      return;
    }
    const el = d.createElement('script');
    el.src = MUSICKIT_URL;
    el.async = true;
    el.onload = () => {
      clearTimeout(timeout);
      if (w.MusicKit) resolve(w.MusicKit);
      else {
        musickitPromise = null;
        reject(new Error('musickit-load-failed'));
      }
    };
    el.onerror = () => {
      clearTimeout(timeout);
      musickitPromise = null;
      reject(new Error('musickit-load-failed'));
    };
    d.head.appendChild(el);
  });
  return musickitPromise;
}

// Fetch the developer token from our server route. Returns the token
// string, or null when the key is not configured (the route answers
// { configured: false }). Never throws.
export async function fetchAppleDeveloperToken() {
  try {
    const res = await fetch('/api/apple-music/token', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data || data.configured !== true || typeof data.token !== 'string' || !data.token) return null;
    return data.token;
  } catch {
    return null;
  }
}

// Configure MusicKit with the developer token and return the instance.
// Returns { music } on success, or { error: 'unconfigured' |
// 'load-failed' | 'configure-failed' } — the caller shows the matching
// note and falls through to previews.
export async function configureMusicKit({ getDeveloperToken, appName = 'Olympus Music' } = {}) {
  try {
    const MusicKit = await loadMusicKit();
    const token = await (typeof getDeveloperToken === 'function'
      ? getDeveloperToken()
      : fetchAppleDeveloperToken());
    if (!token) return { error: 'unconfigured' };
    try {
      await MusicKit.configure({
        developerToken: token,
        app: { name: appName, build: '1.0.0' },
      });
    } catch {
      return { error: 'configure-failed' };
    }
    return { music: MusicKit.getInstance() };
  } catch {
    return { error: 'load-failed' };
  }
}

// Play one Apple Music catalog song id on the configured instance.
// The user must already be authorized (music.isAuthorized) — the
// caller authorizes first (see authorizeAppleMusic below) and only
// calls this when authorized. Throws plain-English errors.
export async function playAppleSong(music, appleId) {
  if (!music) throw new Error('Apple Music is not set up yet.');
  if (!appleId) throw new Error("Couldn't play that track.");
  await music.setQueue({ song: String(appleId) });
  await music.play();
}

// Ask the user to authorize with their Apple ID (their Apple Music
// subscription). Returns true when authorized, false otherwise.
// Never throws — a failure is a plain false.
export async function authorizeAppleMusic(music) {
  try {
    if (!music) return false;
    if (music.isAuthorized) return true;
    await music.authorize();
    return music.isAuthorized === true;
  } catch {
    return false;
  }
}

// One-shot status check for the onboarding row: is the developer key
// configured server-side? Returns true/false, never throws.
export async function appleMusicConfigured() {
  try {
    const res = await fetch('/api/apple-music/token', { cache: 'no-store' });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    return data ? data.configured === true : false;
  } catch {
    return false;
  }
}

// Whether this browser has an authorized Apple Music user. The flag
// is set by the /music page's Connect flow (the only place that asks
// the user to authorize) and read by the playback engine's
// capabilities — the engine never pops the Apple sign-in sheet on its
// own. If the flag goes stale (the user revoked in Apple settings),
// the engine's own isAuthorized check catches it and clears the flag.
export const APPLE_AUTHORIZED_KEY = 'nexus.music.apple.authorized';

export function appleMusicAuthorized() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(APPLE_AUTHORIZED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAppleMusicAuthorized(value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (value) window.localStorage.setItem(APPLE_AUTHORIZED_KEY, '1');
    else window.localStorage.removeItem(APPLE_AUTHORIZED_KEY);
  } catch {}
}
