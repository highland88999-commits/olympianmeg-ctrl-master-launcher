// lib/music/connections.js
// /music — connection probing + OAuth state + filter copy (pure, node-testable).
//
// Why this file exists (Dec 6, 2026 — Spotify connect bug): the page's
// refreshConnections() probed six services one after another and only
// called setConnections() once at the very end, with no timeout on any
// probe. One stalled probe (Drive/YouTube) meant connections.spotify was
// never committed, so the Service playlists section kept saying "Connect
// Spotify" even though the OAuth exchange had succeeded and the toast had
// fired. The helpers here make probing parallel, per-probe timed out, and
// incrementally committed — and move the PKCE verifier/state out of
// sessionStorage, which does not survive the PWA → Safari hop on iOS.

// How long one service probe may run before it stops holding up the rest.
export const CONNECTION_PROBE_TIMEOUT_MS = 8000;

// App-local dismissal list for service playlists (localStorage). Deleting
// a service playlist in /music only ever hides its row here — the playlist
// on the origin account is never touched.
export const DISMISSED_SERVICE_PLAYLISTS_KEY = 'nexus.music.dismissed-service-playlists';

// --- timeouts ---------------------------------------------------------------

// Race a promise against a timer. Resolves/rejects with the promise when
// it settles first; rejects with a timeout error when it doesn't. The
// loser's timer is always cleared.
export function withTimeout(promise, ms = CONNECTION_PROBE_TIMEOUT_MS, label = 'probe') {
  let timer = null;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

// fetch() that actually gives up: aborts the request at ms instead of
// hanging forever. Pass fetchImpl in tests to inject a fake fetch
// (4th arg, or options.fetchImpl); options.timeoutMs overrides ms.
export async function fetchWithTimeout(url, options = {}, ms = CONNECTION_PROBE_TIMEOUT_MS, fetchImpl) {
  const { fetchImpl: optImpl, timeoutMs: optMs, ...fetchOptions } = options || {};
  const impl = fetchImpl || optImpl || fetch;
  const timeout = optMs || ms;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await impl(url, { ...fetchOptions, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) throw new Error(`fetch timed out after ${timeout} ms: ${url}`);
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// --- probe orchestration ----------------------------------------------------
// Run service probes in PARALLEL, each with its own timeout, committing
// each result the moment it settles — so one stalled probe can never hold
// the Connections section hostage.
//
// probes: [{ key, run, timeoutValue }] — run() returns the partial state
// object to commit (or null to leave that service's state alone);
// timeoutValue is committed when run() times out or throws (null = skip).
// onUpdate(partial) is called for every probe that settles or times out.
// Resolves with the merged partials once every probe has settled.
export async function refreshServiceStates(probes, { timeoutMs = CONNECTION_PROBE_TIMEOUT_MS, onUpdate } = {}) {
  const jobs = (probes || []).map(async (probe) => {
    let partial;
    try {
      partial = await withTimeout(
        Promise.resolve().then(() => probe.run()),
        timeoutMs,
        `${probe.key || 'probe'} probe`,
      );
    } catch {
      partial = typeof probe.timeoutValue === 'function' ? probe.timeoutValue() : probe.timeoutValue;
    }
    if (partial != null && onUpdate) onUpdate(partial);
    return partial;
  });
  const settled = await Promise.allSettled(jobs);
  const merged = {};
  for (const s of settled) {
    if (s.status === 'fulfilled' && s.value != null) Object.assign(merged, s.value);
  }
  return merged;
}

// --- OAuth state (PKCE verifier + state) ------------------------------------
// Stored in localStorage, NOT sessionStorage: the Spotify/Dropbox OAuth
// round trip leaves the installed PWA for Safari, and sessionStorage does
// not survive that hop — the return leg then fails the state check
// ("That Spotify sign-in didn't match"). Reads fall back to sessionStorage
// so flows started before this change still complete; writes go to
// localStorage and drop any stale sessionStorage copy.

function oauthStore(overrides) {
  const win = typeof window === 'undefined' ? null : window;
  const ls = (overrides && overrides.local) || (win && win.localStorage ? win.localStorage : null);
  const ss = (overrides && overrides.session) || (win && win.sessionStorage ? win.sessionStorage : null);
  return {
    getItem(k) {
      try {
        const v = ls ? ls.getItem(k) : null;
        return v != null ? v : ss ? ss.getItem(k) : null;
      } catch {
        return null;
      }
    },
    setItem(k, v) {
      try {
        if (ls) ls.setItem(k, v);
      } catch {}
    },
    removeItem(k) {
      try {
        if (ls) ls.removeItem(k);
      } catch {}
      try {
        if (ss) ss.removeItem(k);
      } catch {}
    },
    removeSessionItem(k) {
      try {
        if (ss) ss.removeItem(k);
      } catch {}
    },
  };
}

export function readOAuthState(key, overrides) {
  const s = oauthStore(overrides);
  return {
    state: s.getItem(`music:${key}:state`),
    verifier: s.getItem(`music:${key}:verifier`),
  };
}

export function writeOAuthState(key, state, verifier, overrides) {
  const s = oauthStore(overrides);
  s.setItem(`music:${key}:state`, state);
  s.setItem(`music:${key}:verifier`, verifier);
  // Drop any stale sessionStorage copy so an old flow can't shadow this one.
  s.removeSessionItem(`music:${key}:state`);
  s.removeSessionItem(`music:${key}:verifier`);
}

export function clearOAuthState(key, overrides) {
  const s = oauthStore(overrides);
  s.removeItem(`music:${key}:state`);
  s.removeItem(`music:${key}:verifier`);
}

// --- filter-aware empty state -----------------------------------------------

export const FILTER_LABELS = {
  all: 'All',
  offline: 'Ready offline',
  youtube: 'YouTube',
  spotify: 'Spotify',
  file: 'My files',
  apple: 'Apple / YT Music',
};

// Copy for the Library empty state. When the list is empty because of a
// filter (or a search), say so and offer to clear it — the old copy just
// said "No tracks here yet", which read as an empty library when the user
// had tapped "From Spotify" and owned no Spotify tracks.
export function filterEmptyMessage(filter, query, totalTracks) {
  const q = String(query || '').trim();
  if ((filter === 'all' || !filter) && !q) {
    return {
      title: 'No tracks here yet',
      body: 'Use the Search orb above to find a song — your first song takes under a minute.',
      showClear: false,
    };
  }
  if (q && (filter === 'all' || !filter)) {
    return {
      title: `No tracks match “${q}”`,
      body: 'Try a different search, or show everything.',
      showClear: true,
    };
  }
  const label = FILTER_LABELS[filter] || 'This filter';
  return {
    title: `No ${label} tracks here`,
    body:
      totalTracks > 0
        ? `Your library has ${totalTracks} song${totalTracks === 1 ? '' : 's'}, but none match — you're filtering by ${label}.`
        : `You're filtering by ${label}.`,
    showClear: true,
  };
}

// --- service playlist dismissal (app-local only) ----------------------------
// Dismissing a service playlist only hides its row in this app. It never
// calls the origin service and never touches the origin account.

export function dismissServicePlaylist(dismissed, service, id) {
  const key = `${service}:${id}`;
  const list = Array.isArray(dismissed) ? dismissed : [];
  return list.includes(key) ? list : [...list, key];
}

export function isServicePlaylistDismissed(dismissed, service, id) {
  return (Array.isArray(dismissed) ? dismissed : []).includes(`${service}:${id}`);
}
