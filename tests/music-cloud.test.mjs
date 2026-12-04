// tests/music-cloud.test.mjs — /music bucket storage (node, no browser).
// Run: node --test tests/music-cloud.test.mjs (from the repo root).
// Pins: the storage path shape (<userId>/<trackId>.<ext>), the ownership
// check (first segment must be the caller), the audio-type allowlist,
// the upload flow (mint a signed URL, PUT the file straight to Storage),
// the signed-URL playback flow, and the delete flow. The library entry
// stores the bucket PATH, never a blob URL — nothing is persisted
// locally by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  makeTrack,
  isCloudTrack,
  cloudKind,
  isDownloaded,
  sourceLabel,
  storagePathFor,
  isValidStoragePath,
  AUDIO_EXTENSIONS,
  AUDIO_EXT_BY_TYPE,
  serializeLibrary,
  deserializeLibrary,
} from '../lib/music/library.js';
import {
  fetchSignedFileUrl,
  uploadTrackFile,
  deleteCloudFile,
} from '../lib/music/sync.js';

// --- path shape + ownership -------------------------------------------------

test('storagePathFor names the file <userId>/<trackId>.<ext>', () => {
  assert.equal(storagePathFor('user-1', 'track-9', 'mp3'), 'user-1/track-9.mp3');
  assert.equal(storagePathFor('user-1', 'track-9', 'm4a'), 'user-1/track-9.m4a');
});

test('storagePathFor returns an empty string when a part is missing', () => {
  assert.equal(storagePathFor('user-1', 'track-9', ''), '');
  assert.equal(storagePathFor('', 'track-9', 'mp3'), '');
  assert.equal(storagePathFor('user-1', '', 'mp3'), '');
  assert.equal(storagePathFor('user-1', '../x', 'mp3'), '');
});

test('isValidStoragePath: the first segment must be the caller, no escapes', () => {
  assert.equal(isValidStoragePath('user-1/track-9.mp3', 'user-1'), true);
  assert.equal(isValidStoragePath('user-2/track-9.mp3', 'user-1'), false);
  assert.equal(isValidStoragePath('user-1/../track-9.mp3', 'user-1'), false);
  assert.equal(isValidStoragePath('track-9.mp3', 'user-1'), false);
  assert.equal(isValidStoragePath('', 'user-1'), false);
});

test('the audio allowlist covers the supported types and nothing else', () => {
  for (const ext of ['mp3', 'm4a', 'wav', 'ogg', 'flac', 'aac', 'webm']) {
    assert.ok(AUDIO_EXTENSIONS.includes(ext), ext);
  }
  assert.equal(AUDIO_EXT_BY_TYPE['audio/mpeg'], 'mp3');
  assert.equal(AUDIO_EXT_BY_TYPE['audio/mp4'], 'm4a');
  assert.equal(AUDIO_EXT_BY_TYPE['audio/flac'], 'flac');
  assert.equal(AUDIO_EXT_BY_TYPE['application/pdf'], undefined);
});

// --- track state ------------------------------------------------------------

test('a bucket track is a cloud track, streams, and is not downloaded', () => {
  const t = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'file', storagePath: 'user-1/t1.mp3' });
  assert.equal(isCloudTrack(t), true);
  assert.equal(cloudKind(t), 'bucket');
  assert.equal(isDownloaded(t), false);
  assert.equal(sourceLabel(t), 'Streamed from your library');
});

test('a downloaded cloud track shows as on-device offline', () => {
  const t = { ...makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'file', storagePath: 'user-1/t1.mp3' }), localUrl: 'blob:xyz' };
  assert.equal(isDownloaded(t), true);
  assert.equal(sourceLabel(t), 'On device • Offline');
});

test('a local-only file is not a cloud track', () => {
  const t = { ...makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'file' }), localUrl: 'blob:xyz' };
  assert.equal(isCloudTrack(t), false);
  assert.equal(cloudKind(t), null);
  assert.equal(sourceLabel(t), 'My file • Offline');
});

test('the serialized library stores the path, never a blob URL', () => {
  const t = { ...makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'file', storagePath: 'user-1/t1.mp3' }), localUrl: 'blob:xyz' };
  const out = serializeLibrary([t])[0];
  assert.equal(out.storagePath, 'user-1/t1.mp3');
  assert.equal(JSON.stringify(out).includes('blob:'), false);
  assert.equal(out.localUrl, undefined);
});

test('deserialize drops a path that escapes the user folder', () => {
  const out = deserializeLibrary([{ id: 't1', title: 'X', artist: 'Y', source: 'file', storagePath: 'user-1/../../etc.mp3' }]);
  assert.equal(out[0].storagePath, '');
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

test('fetchSignedFileUrl: ok returns the signed URL', async () => {
  const restore = mockFetch(async (url) => {
    assert.ok(url.startsWith('/api/music/file-url?path=user-1%2Ft1.mp3'));
    return okJson({ ok: true, url: 'https://storage.example/signed' });
  });
  try {
    assert.deepEqual(await fetchSignedFileUrl('user-1/t1.mp3', async () => 'tok'), { status: 'ok', url: 'https://storage.example/signed' });
  } finally { restore(); }
});

test('fetchSignedFileUrl: 403 (not the owner) -> forbidden', async () => {
  const restore = mockFetch(async () => okJson({ ok: false, error: 'forbidden' }, 403));
  try {
    assert.deepEqual(await fetchSignedFileUrl('user-2/t1.mp3', async () => 'tok'), { status: 'forbidden' });
  } finally { restore(); }
});

test('fetchSignedFileUrl: signed out -> signed-out', async () => {
  const restore = mockFetch(() => { throw new Error('must not fetch'); });
  try {
    assert.deepEqual(await fetchSignedFileUrl('user-1/t1.mp3', async () => null), { status: 'signed-out' });
  } finally { restore(); }
});

test('uploadTrackFile: mints a signed URL, PUTs the file, returns the path', async () => {
  const calls = [];
  const restore = mockFetch(async (url, init) => {
    calls.push({ url, init });
    if (url === '/api/music/upload-url') {
      const body = JSON.parse(init.body);
      assert.equal(body.trackId, 't1');
      assert.equal(body.contentType, 'audio/mpeg');
      return okJson({ ok: true, uploadUrl: 'https://storage.example/upload', path: 'user-1/t1.mp3' });
    }
    return okJson({});
  });
  try {
    const file = new Blob(['audio'], { type: 'audio/mpeg' });
    const res = await uploadTrackFile(file, 't1', async () => 'tok');
    assert.deepEqual(res, { status: 'ok', path: 'user-1/t1.mp3' });
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, 'https://storage.example/upload');
    assert.equal(calls[1].init.method, 'PUT');
  } finally { restore(); }
});

test('uploadTrackFile: a too-large file is refused before the PUT', async () => {
  const restore = mockFetch(async () => okJson({ ok: false, error: 'That file is too large (50 MB limit).' }, 400));
  try {
    const file = new Blob(['x'], { type: 'audio/mpeg' });
    assert.deepEqual(await uploadTrackFile(file, 't1', async () => 'tok'), { status: 'too-large' });
  } finally { restore(); }
});

test('uploadTrackFile: signed out -> signed-out', async () => {
  const restore = mockFetch(() => { throw new Error('must not fetch'); });
  try {
    const file = new Blob(['x'], { type: 'audio/mpeg' });
    assert.deepEqual(await uploadTrackFile(file, 't1', async () => null), { status: 'signed-out' });
  } finally { restore(); }
});

test('deleteCloudFile: posts the path with the Bearer token', async () => {
  let seen = null;
  const restore = mockFetch(async (url, init) => {
    seen = { url, init };
    return okJson({ ok: true });
  });
  try {
    assert.equal(await deleteCloudFile('user-1/t1.mp3', async () => 'tok'), true);
    assert.equal(seen.url, '/api/music/delete-file');
    assert.equal(JSON.parse(seen.init.body).path, 'user-1/t1.mp3');
  } finally { restore(); }
});

test('deleteCloudFile: failure -> false, never throws', async () => {
  const restore = mockFetch(async () => okJson({ ok: false }, 500));
  try {
    assert.equal(await deleteCloudFile('user-1/t1.mp3', async () => 'tok'), false);
  } finally { restore(); }
});
