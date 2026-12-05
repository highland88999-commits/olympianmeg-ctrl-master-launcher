// tests/music-playlists.test.mjs — service playlists -> library (node, no browser).
// Run: node --test tests/music-playlists.test.mjs (from the repo root).
// Pins the Dec 4 playlist-add work:
// - Spotify playlists + playlist tracks map to track-shaped library rows
//   (makeTrack-compatible), deduped by Spotify id.
// - The playlist client helpers never throw and report honest statuses.
// - The shared Google sign-in requests BOTH scopes (drive.file for Drive,
//   youtube.readonly for the YouTube Music pull) — the Supabase dashboard
//   has no scopes field, so the scopes live in code (google-scopes.js)
//   and connectGoogle() must pass them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  mapSpotifyPlaylists,
  mapSpotifyPlaylistTracks,
  listSpotifyPlaylists,
  listSpotifyPlaylistTracks,
} from '../lib/music/search.js';
import { GOOGLE_SCOPES } from '../lib/music/google-scopes.js';
import { YOUTUBE_SCOPE } from '../lib/music/youtube.js';
import { DRIVE_SCOPE } from '../lib/music/drive.js';

// --- Spotify playlist mapping ------------------------------------------------

test('mapSpotifyPlaylists keeps id, name and track count, deduped by id', () => {
  const out = mapSpotifyPlaylists([
    { id: 'p1', name: 'Road Trip', trackCount: 42 },
    { id: 'p2', name: 'Chill', trackCount: 7 },
    { id: 'p1', name: 'Road Trip (dup)', trackCount: 42 },
    { id: '', name: 'No id' },
    { id: 'p3', name: '' },
    null,
  ]);
  assert.deepEqual(out, [
    { id: 'p1', name: 'Road Trip', trackCount: 42 },
    { id: 'p2', name: 'Chill', trackCount: 7 },
  ]);
});

test('mapSpotifyPlaylists defaults a missing track count to 0', () => {
  assert.deepEqual(mapSpotifyPlaylists([{ id: 'p1', name: 'Mix' }]), [
    { id: 'p1', name: 'Mix', trackCount: 0 },
  ]);
});

test('mapSpotifyPlaylistTracks returns track-shaped rows, deduped by Spotify id', () => {
  const out = mapSpotifyPlaylistTracks([
    { id: 't1', title: 'Get Lucky', artist: 'Daft Punk', uri: 'spotify:track:t1' },
    { id: 't2', title: 'Dreams', artist: 'Fleetwood Mac', uri: '' },
    { id: 't1', title: 'Get Lucky (dup)', artist: 'Daft Punk', uri: 'spotify:track:t1' },
    { id: '', title: 'No id', artist: 'X', uri: '' },
    { id: 't3', title: '', artist: 'X', uri: '' },
    null,
  ]);
  assert.deepEqual(out, [
    { title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify', spotifyId: 't1', spotifyUri: 'spotify:track:t1' },
    { title: 'Dreams', artist: 'Fleetwood Mac', source: 'spotify', spotifyId: 't2', spotifyUri: 'spotify:track:t2' },
  ]);
});

// --- Spotify playlist client (stubbed fetch) ---------------------------------

function stubFetch(body, status = 200) {
  return async () => ({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  });
}

test('listSpotifyPlaylists returns the mapped playlists on ok', async () => {
  const r = await listSpotifyPlaylists(async () => 'tok', {
    fetchFn: stubFetch({ playlists: [{ id: 'p1', name: 'Road Trip', trackCount: 3 }] }),
  });
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.playlists, [{ id: 'p1', name: 'Road Trip', trackCount: 3 }]);
});

test('listSpotifyPlaylists reports none when the user has no playlists', async () => {
  const r = await listSpotifyPlaylists(async () => 'tok', { fetchFn: stubFetch({ playlists: [] }) });
  assert.equal(r.status, 'none');
  assert.deepEqual(r.playlists, []);
});

test('listSpotifyPlaylists reports not-connected on 401, unconfigured on the flag', async () => {
  const gone = await listSpotifyPlaylists(async () => 'tok', { fetchFn: stubFetch({ error: 'x' }, 401) });
  assert.equal(gone.status, 'not-connected');
  const unconf = await listSpotifyPlaylists(async () => 'tok', { fetchFn: stubFetch({ unconfigured: true }) });
  assert.equal(unconf.status, 'unconfigured');
});

test('listSpotifyPlaylists reports not-connected with no Supabase token', async () => {
  const r = await listSpotifyPlaylists(async () => null, { fetchFn: stubFetch({ playlists: [] }) });
  assert.equal(r.status, 'not-connected');
});

test('listSpotifyPlaylists never throws (network failure -> unavailable)', async () => {
  const r = await listSpotifyPlaylists(async () => 'tok', {
    fetchFn: async () => { throw new Error('down'); },
  });
  assert.equal(r.status, 'unavailable');
  assert.deepEqual(r.playlists, []);
});

test('listSpotifyPlaylistTracks returns the mapped tracks on ok', async () => {
  const r = await listSpotifyPlaylistTracks('p1', async () => 'tok', {
    fetchFn: stubFetch({ items: [{ id: 't1', title: 'Get Lucky', artist: 'Daft Punk', uri: 'spotify:track:t1' }] }),
  });
  assert.equal(r.status, 'ok');
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].spotifyId, 't1');
});

test('listSpotifyPlaylistTracks reports none for an empty playlist id', async () => {
  const r = await listSpotifyPlaylistTracks('', async () => 'tok', { fetchFn: stubFetch({ items: [] }) });
  assert.equal(r.status, 'none');
});

// --- Google scopes (the Dec 4 code fix) ---------------------------------------

test('GOOGLE_SCOPES carries both the Drive and YouTube Music scopes', () => {
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file');
  assert.equal(YOUTUBE_SCOPE, 'https://www.googleapis.com/auth/youtube.readonly');
  assert.ok(GOOGLE_SCOPES.includes(DRIVE_SCOPE), GOOGLE_SCOPES);
  assert.ok(GOOGLE_SCOPES.includes(YOUTUBE_SCOPE), GOOGLE_SCOPES);
});

test('connectGoogle() in app/music/page.jsx passes the scopes to signInWithOAuth', () => {
  const src = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('async function connectGoogle()'), 'connectGoogle exists');
  const at = src.indexOf('async function connectGoogle()');
  const window = src.slice(at, at + 800);
  assert.ok(window.includes('signInWithOAuth'), 'connectGoogle signs in with OAuth');
  assert.ok(window.includes('scopes: GOOGLE_SCOPES'), 'connectGoogle passes GOOGLE_SCOPES');
  assert.ok(window.includes("provider: 'google'"), 'connectGoogle uses the Google provider');
});

test('page.jsx imports GOOGLE_SCOPES from lib/music/google-scopes.js', () => {
  const src = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes("from '@/lib/music/google-scopes'"), 'google-scopes import present');
  assert.ok(src.includes('GOOGLE_SCOPES'), 'GOOGLE_SCOPES referenced');
});
