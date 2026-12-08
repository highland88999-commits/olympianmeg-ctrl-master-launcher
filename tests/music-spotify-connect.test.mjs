// Spotify connect fix (Merlin, Dec 6, 2026): the toast said "Spotify
// connected" but the Connections section still showed Spotify as not
// connected, the "From Spotify" orb stayed disabled, and the service
// playlists never loaded. The cause: refreshConnections probed six
// services in a row and only called setConnections once at the very
// end, with no timeout on any probe — one stalled Drive/YouTube probe
// held the whole section hostage. These tests pin the fix in
// lib/music/connections.js (pure, node-safe): every probe has an ~8 s
// timeout, probes run in parallel, and each service's result commits
// as soon as its probe answers (a stalled Drive probe must not stop
// Spotify from showing connected). Also pinned: the OAuth PKCE state
// survives the redirect hop (localStorage-first, sessionStorage
// fallback), the filter-aware empty state ("No Spotify tracks" +
// Show all), playlist dismissal (app-only), and the delete-is-local
// -only rule — app/music/page.jsx must contain no origin-service
// delete call.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  withTimeout,
  fetchWithTimeout,
  refreshServiceStates,
  readOAuthState,
  writeOAuthState,
  clearOAuthState,
  filterEmptyMessage,
  dismissServicePlaylist,
  isServicePlaylistDismissed,
  CONNECTION_PROBE_TIMEOUT_MS,
} from '../lib/music/connections.js';

const never = () => new Promise(() => {});
const flush = () => new Promise((r) => setTimeout(r, 0));

// --- withTimeout -----------------------------------------------------------
test('withTimeout resolves a fast promise with its value', async () => {
  assert.equal(await withTimeout(Promise.resolve('ok'), 1000, 'x'), 'ok');
});

test('withTimeout rejects a never-settling promise after the timeout', async () => {
  await assert.rejects(
    withTimeout(never(), 25, 'Drive probe'),
    /Drive probe timed out after 25 ms/,
  );
});

test('withTimeout does not fire after the promise already settled', async () => {
  const p = withTimeout(Promise.resolve('fast'), 25, 'x');
  assert.equal(await p, 'fast');
  await new Promise((r) => setTimeout(r, 60));
});

test('the probe timeout is ~8 seconds', () => {
  assert.equal(CONNECTION_PROBE_TIMEOUT_MS, 8000);
});

// --- fetchWithTimeout ------------------------------------------------------
test('fetchWithTimeout aborts a stalled fetch and rejects with a timeout', async () => {
  const hanging = (_url, { signal } = {}) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    });
  await assert.rejects(
    fetchWithTimeout('https://example.invalid/slow', { fetchImpl: hanging, timeoutMs: 25 }),
    /timed out after 25 ms/,
  );
});

test('fetchWithTimeout returns a fast fetch untouched', async () => {
  const ok = async () => ({ ok: true, status: 200 });
  const res = await fetchWithTimeout('https://example.invalid/fast', { fetchImpl: ok, timeoutMs: 1000 });
  assert.equal(res.ok, true);
});

// --- refreshServiceStates: the Dec 6 root cause -----------------------------
test('a stalled Drive probe does not stop Spotify from committing connected', async () => {
  const committed = [];
  const final = await refreshServiceStates(
    [
      { key: 'drive', timeoutValue: { drive: 'not-connected' }, run: () => never() },
      {
        key: 'spotify',
        timeoutValue: { spotify: 'not-connected' },
        run: async () => {
          await flush();
          return { spotify: 'connected', spotifyPremium: true };
        },
      },
    ],
    { timeoutMs: 30, onUpdate: (partial) => committed.push(partial) },
  );
  // Spotify committed as soon as its own probe answered — before the
  // Drive probe timed out.
  assert.deepEqual(committed[0], { spotify: 'connected', spotifyPremium: true });
  // The stalled probe fell back to its timeout value instead of hanging.
  assert.deepEqual(committed[1], { drive: 'not-connected' });
  assert.equal(final.spotify, 'connected');
  assert.equal(final.drive, 'not-connected');
});

test('a probe that returns null commits nothing (its slot stays as-is)', async () => {
  const committed = [];
  const final = await refreshServiceStates(
    [{ key: 'ytmusic', timeoutValue: null, run: async () => null }],
    { timeoutMs: 30, onUpdate: (partial) => committed.push(partial) },
  );
  assert.deepEqual(committed, []);
  assert.deepEqual(final, {});
});

test('a throwing probe falls back to its timeout value', async () => {
  const final = await refreshServiceStates(
    [
      {
        key: 'onedrive',
        timeoutValue: { onedrive: 'unavailable' },
        run: async () => { throw new Error('boom'); },
      },
    ],
    { timeoutMs: 30 },
  );
  assert.deepEqual(final, { onedrive: 'unavailable' });
});

// --- OAuth state storage ----------------------------------------------------
function fakeStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  };
}

test('OAuth state round-trips through localStorage and clears', () => {
  const local = fakeStorage();
  const session = fakeStorage();
  writeOAuthState('spotify', 'state-1', 'verifier-1', { local, session });
  assert.equal(local.getItem('music:spotify:state'), 'state-1');
  assert.equal(local.getItem('music:spotify:verifier'), 'verifier-1');
  const read = readOAuthState('spotify', { local, session });
  assert.deepEqual(read, { state: 'state-1', verifier: 'verifier-1' });
  clearOAuthState('spotify', { local, session });
  assert.equal(readOAuthState('spotify', { local, session }).state, null);
});

test('OAuth state written before this change (sessionStorage only) still reads', () => {
  const local = fakeStorage();
  const session = fakeStorage();
  session.setItem('music:dropbox:state', 'old-state');
  session.setItem('music:dropbox:verifier', 'old-verifier');
  const read = readOAuthState('dropbox', { local, session });
  assert.deepEqual(read, { state: 'old-state', verifier: 'old-verifier' });
});

test('a stale sessionStorage copy is dropped when writing to localStorage', () => {
  const local = fakeStorage();
  const session = fakeStorage();
  session.setItem('music:spotify:state', 'stale');
  session.setItem('music:spotify:verifier', 'stale-v');
  writeOAuthState('spotify', 'fresh', 'fresh-v', { local, session });
  assert.equal(session.getItem('music:spotify:state'), null);
  assert.equal(readOAuthState('spotify', { local, session }).state, 'fresh');
});

// --- filter-aware empty state ------------------------------------------------
test('empty state names the Spotify filter and offers Show all', () => {
  const msg = filterEmptyMessage('spotify', '', 101);
  assert.equal(msg.title, 'No Spotify tracks here');
  assert.match(msg.body, /filtering by Spotify/);
  assert.match(msg.body, /101 songs/);
  assert.equal(msg.showClear, true);
});

test('empty state names the search when a query is set', () => {
  const msg = filterEmptyMessage('all', 'xyz', 101);
  assert.equal(msg.title, 'No tracks match \u201cxyz\u201d');
  assert.equal(msg.showClear, true);
});

test('empty state is generic when the library is truly empty', () => {
  const msg = filterEmptyMessage('all', '', 0);
  assert.equal(msg.title, 'No tracks here yet');
  assert.equal(msg.showClear, false);
});

// --- playlist dismissal (app-only) -------------------------------------------
test('dismissing a service playlist hides only that row, and only in the app', () => {
  let list = [];
  list = dismissServicePlaylist(list, 'spotify', 'pl-1');
  assert.equal(isServicePlaylistDismissed(list, 'spotify', 'pl-1'), true);
  assert.equal(isServicePlaylistDismissed(list, 'spotify', 'pl-2'), false);
  assert.equal(isServicePlaylistDismissed(list, 'ytmusic', 'pl-1'), false);
  list = dismissServicePlaylist(list, 'spotify', 'pl-1');
  assert.equal(list.length, 1);
});

// --- delete-is-local-only (source pin) ---------------------------------------
test('delete is local-only: page.jsx contains no origin-service delete call', () => {
  const src = readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /deleteCloudFile/);
  assert.doesNotMatch(src, /trashDriveFile/);
  assert.doesNotMatch(src, /deleteDriveFile/);
  assert.doesNotMatch(src, /deleteDropboxFile/);
  assert.doesNotMatch(src, /deleteOneDriveFile/);
  assert.doesNotMatch(src, /deleteSpotifyPlaylist/);
  assert.doesNotMatch(src, /deletePlaylist/);
});

// --- page wiring pins ---------------------------------------------------------
test('page.jsx wires the fix: parallel probes, OAuth helpers, filter empty state', () => {
  const src = readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.match(src, /refreshServiceStates\(/);
  assert.match(src, /fetchWithTimeout\('https:\/\/www\.googleapis\.com\/drive/);
  assert.match(src, /writeOAuthState\('spotify'/);
  assert.match(src, /writeOAuthState\('dropbox'/);
  assert.match(src, /readOAuthState\(job\.key\)/);
  assert.match(src, /filterEmptyMessage\(filter, query, tracks\.length\)/);
  assert.match(src, /Show all/);
  assert.match(src, /Download to device/);
  assert.match(src, /downloadServicePlaylist\(menuPlaylist\.service, menuPlaylist\)/);
  assert.match(src, /dismissServicePlaylistRow\(menuPlaylist\.service, menuPlaylist\)/);
  assert.doesNotMatch(src, /Download for offline/);
  assert.doesNotMatch(src, /Remove from library/);
  assert.doesNotMatch(src, /sessionStorage\.setItem\('music:/);
  assert.doesNotMatch(src, /sessionStorage\.getItem\(`music:/);
});
