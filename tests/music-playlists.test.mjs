// tests/music-playlists.test.mjs — service playlists -> library (node, no browser).
// Run: node --test tests/music-playlists.test.mjs (from the repo root).
// Pins the Dec 4 playlist-add work:
// - Spotify playlists + playlist tracks map to track-shaped library rows
//   (makeTrack-compatible), deduped by Spotify id.
// - The playlist client helpers never throw and report honest statuses.
// - Each Google part signs in separately — Google refuses drive.file +
//   youtube.readonly in ONE request (Dec 4 ~23:11 phone check). The
//   Supabase dashboard has no scopes field, so the scopes live in code
//   (google-scopes.js): connectYouTube() requests only youtube.readonly,
//   connectDrive() only drive.file, both with incremental authorization
//   so the grants union into the one provider_token.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  mapSpotifyPlaylists,
  mapSpotifyPlaylistTracks,
  listSpotifyPlaylists,
  listSpotifyPlaylistTracks,
} from '../lib/music/search.js';
import { YOUTUBE_SCOPES, DRIVE_SCOPES } from '../lib/music/google-scopes.js';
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

// --- Google scopes (the Dec 4 split fix: one scope set per flow) ---------------

test('each flow requests only its own scope — never both together', () => {
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file');
  assert.equal(YOUTUBE_SCOPE, 'https://www.googleapis.com/auth/youtube.readonly');
  assert.equal(YOUTUBE_SCOPES, YOUTUBE_SCOPE);
  assert.equal(DRIVE_SCOPES, DRIVE_SCOPE);
  assert.ok(!YOUTUBE_SCOPES.includes('drive.file'), 'YouTube flow never requests drive.file');
  assert.ok(!DRIVE_SCOPES.includes('youtube.readonly'), 'Drive flow never requests youtube.readonly');
});

test('connectYouTube() / connectDrive() in app/music/page.jsx pass only their own scopes', () => {
  const src = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(!src.includes('async function connectGoogle()'), 'the combined connectGoogle is gone');
  assert.ok(!src.includes('GOOGLE_SCOPES'), 'the combined GOOGLE_SCOPES string is gone');
  const yt = src.indexOf('async function connectYouTube()');
  assert.ok(yt !== -1, 'connectYouTube exists');
  const ytWindow = src.slice(yt, yt + 800);
  assert.ok(ytWindow.includes('signInWithOAuth'), 'connectYouTube signs in with OAuth');
  assert.ok(ytWindow.includes('scopes: YOUTUBE_SCOPES'), 'connectYouTube passes YOUTUBE_SCOPES');
  assert.ok(ytWindow.includes("provider: 'google'"), 'connectYouTube uses the Google provider');
  const dr = src.indexOf('async function connectDrive()');
  assert.ok(dr !== -1, 'connectDrive exists');
  const drWindow = src.slice(dr, dr + 800);
  assert.ok(drWindow.includes('signInWithOAuth'), 'connectDrive signs in with OAuth');
  assert.ok(drWindow.includes('scopes: DRIVE_SCOPES'), 'connectDrive passes DRIVE_SCOPES');
  assert.ok(drWindow.includes("provider: 'google'"), 'connectDrive uses the Google provider');
});

test('page.jsx imports the split scopes from lib/music/google-scopes.js', () => {
  const src = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes("from '@/lib/music/google-scopes'"), 'google-scopes import present');
  assert.ok(src.includes('YOUTUBE_SCOPES'), 'YOUTUBE_SCOPES referenced');
  assert.ok(src.includes('DRIVE_SCOPES'), 'DRIVE_SCOPES referenced');
  assert.ok(src.includes('buildGoogleSignInOptions'), 'options builder referenced');
});
