// tests/music-sync.test.mjs — /music per-user sync logic (node, no browser).
// Run: node --test tests/music-sync.test.mjs (from the repo root).
// Pins: the merge rule (server wins, local-only tracks appended once),
// the first-load choice (no server row -> upload local; fresh device ->
// server wins outright; a cleared library is never re-seeded), the
// signed-out fallback (no token / 401 -> stay local), and the graceful
// failure when the table is missing (503 / network -> stay local).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeLibraries,
  chooseInitialLibrary,
  fetchMusicLibrary,
  saveMusicLibrary,
} from '../lib/music/sync.js';

const serverTrack = (id, title, artist) => ({ id, title, artist, source: 'url', url: '', ytId: '' });
const localTrack = (id, title, artist) => ({ id, title, artist, source: 'url', url: '', ytId: '' });

// --- mergeLibraries ---------------------------------------------------------

test('merge keeps the server order and appends local-only tracks once', () => {
  const server = [serverTrack('s1', 'Get Lucky', 'Daft Punk'), serverTrack('s2', 'Dreams', 'Fleetwood Mac')];
  const local = [localTrack('l1', 'Blinding Lights', 'The Weeknd'), localTrack('s1', 'Get Lucky', 'Daft Punk')];
  const merged = mergeLibraries(server, local);
  assert.deepEqual(merged.map((t) => t.id), ['s1', 's2', 'l1']);
});

test('merge dedupes by title+artist when the ids differ (same song, two devices)', () => {
  const server = [serverTrack('s1', 'Get Lucky', 'Daft Punk')];
  const local = [localTrack('other-id', 'Get Lucky', 'Daft Punk')];
  assert.equal(mergeLibraries(server, local).length, 1);
});

test('merge is case-insensitive on title+artist', () => {
  const server = [serverTrack('s1', 'GET LUCKY', 'daft punk')];
  const local = [localTrack('l1', 'Get Lucky', 'Daft Punk')];
  assert.equal(mergeLibraries(server, local).length, 1);
});

test('merge handles null/empty sides', () => {
  assert.deepEqual(mergeLibraries(null, null), []);
  assert.deepEqual(mergeLibraries([], [localTrack('l1', 'A', 'B')]).map((t) => t.id), ['l1']);
});

// --- chooseInitialLibrary ---------------------------------------------------

test('no server row: upload what this device has (demos on a new account)', () => {
  const local = [localTrack('l1', 'Get Lucky', 'Daft Punk')];
  const picked = chooseInitialLibrary({ serverTracks: null, localTracks: local, hadLocalSave: false });
  assert.deepEqual(picked.tracks, local);
  assert.equal(picked.needsUpload, true);
});

test('fresh device with no local save: the server wins outright', () => {
  const server = [serverTrack('s1', 'Get Lucky', 'Daft Punk')];
  const picked = chooseInitialLibrary({ serverTracks: server, localTracks: [], hadLocalSave: false });
  assert.deepEqual(picked.tracks, server);
  assert.equal(picked.needsUpload, false);
});

test('a library the user deliberately cleared stays cleared (never re-seeded)', () => {
  const picked = chooseInitialLibrary({ serverTracks: [], localTracks: [], hadLocalSave: false });
  assert.deepEqual(picked.tracks, []);
  assert.equal(picked.needsUpload, false);
});

test('saved local library: local-only tracks merge in once and upload', () => {
  const server = [serverTrack('s1', 'Get Lucky', 'Daft Punk')];
  const local = [localTrack('s1', 'Get Lucky', 'Daft Punk'), localTrack('l1', 'Dreams', 'Fleetwood Mac')];
  const picked = chooseInitialLibrary({ serverTracks: server, localTracks: local, hadLocalSave: true });
  assert.deepEqual(picked.tracks.map((t) => t.id), ['s1', 'l1']);
  assert.equal(picked.needsUpload, true);
});

test('saved local library with nothing new: no upload', () => {
  const server = [serverTrack('s1', 'Get Lucky', 'Daft Punk')];
  const local = [localTrack('s1', 'Get Lucky', 'Daft Punk')];
  const picked = chooseInitialLibrary({ serverTracks: server, localTracks: local, hadLocalSave: true });
  assert.equal(picked.needsUpload, false);
});

// --- fetch wrappers (mocked fetch) ------------------------------------------

function mockFetch(handler) {
  const orig = globalThis.fetch;
  globalThis.fetch = handler;
  return () => { globalThis.fetch = orig; };
}

const okJson = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

test('fetchMusicLibrary: no token -> signed-out (stay local)', async () => {
  const restore = mockFetch(() => { throw new Error('must not fetch'); });
  try {
    assert.deepEqual(await fetchMusicLibrary(async () => null), { status: 'signed-out' });
  } finally { restore(); }
});

test('fetchMusicLibrary: 401 -> signed-out (stay local)', async () => {
  const restore = mockFetch(async () => okJson(null, 401));
  try {
    assert.deepEqual(await fetchMusicLibrary(async () => 'tok'), { status: 'signed-out' });
  } finally { restore(); }
});

test('fetchMusicLibrary: 503 (table missing) -> unavailable (stay local)', async () => {
  const restore = mockFetch(async () => okJson({ ok: false, error: 'missing table' }, 503));
  try {
    assert.deepEqual(await fetchMusicLibrary(async () => 'tok'), { status: 'unavailable' });
  } finally { restore(); }
});

test('fetchMusicLibrary: network failure -> unavailable (stay local)', async () => {
  const restore = mockFetch(async () => { throw new Error('down'); });
  try {
    assert.deepEqual(await fetchMusicLibrary(async () => 'tok'), { status: 'unavailable' });
  } finally { restore(); }
});

test('fetchMusicLibrary: ok with a null row -> ok, tracks null (first sync)', async () => {
  const restore = mockFetch(async () => okJson({ ok: true, tracks: null }));
  try {
    assert.deepEqual(await fetchMusicLibrary(async () => 'tok'), { status: 'ok', tracks: null });
  } finally { restore(); }
});

test('fetchMusicLibrary: ok with tracks -> ok, deserialized', async () => {
  const restore = mockFetch(async () => okJson({ ok: true, tracks: [{ id: 's1', title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify', url: '', ytId: '' }] }));
  try {
    const res = await fetchMusicLibrary(async () => 'tok');
    assert.equal(res.status, 'ok');
    assert.equal(res.tracks.length, 1);
    assert.equal(res.tracks[0].title, 'Get Lucky');
  } finally { restore(); }
});

test('saveMusicLibrary: no token -> false, never throws', async () => {
  const restore = mockFetch(() => { throw new Error('must not fetch'); });
  try {
    assert.equal(await saveMusicLibrary([], async () => null), false);
  } finally { restore(); }
});

test('saveMusicLibrary: posts the serialized list with the Bearer token', async () => {
  let seen = null;
  const restore = mockFetch(async (url, init) => {
    seen = { url, init };
    return okJson({ ok: true });
  });
  try {
    const ok = await saveMusicLibrary([serverTrack('s1', 'Get Lucky', 'Daft Punk')], async () => 'tok-123');
    assert.equal(ok, true);
    assert.equal(seen.url, '/api/music/library');
    assert.equal(seen.init.headers.Authorization, 'Bearer tok-123');
    const body = JSON.parse(seen.init.body);
    assert.equal(body.tracks[0].title, 'Get Lucky');
  } finally { restore(); }
});

test('saveMusicLibrary: server error -> false', async () => {
  const restore = mockFetch(async () => okJson({ ok: false }, 500));
  try {
    assert.equal(await saveMusicLibrary([], async () => 'tok'), false);
  } finally { restore(); }
});
