// tests/music-drives.test.mjs — /music drives (node, no browser).
// Run: node --test tests/music-drives.test.mjs (from the repo root).
// Pins: the shared search-item -> track mapping (same flow for Google
// Drive, OneDrive, Dropbox), the dedupe rule across drive identities,
// the Google Drive search (audio only, bounded, progress), and the
// OneDrive / Dropbox OAuth builders (authorize URL, exchange body,
// expiry). The drive search populates the library only with what the
// user selects — the selection itself lives in the page, tested by the
// probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  driveSearchItemToTrack,
  driveSearchItemsToTracks,
  driveLabel,
} from '../lib/music/drives.js';
import { isDuplicateTrack, sourceLabel, isCloudTrack, cloudKind } from '../lib/music/library.js';
import { searchDriveAudio, uploadDriveFile, findDriveFolder } from '../lib/music/drive.js';
import { buildAuthorizeUrl as buildOneDriveAuthorizeUrl, buildExchangeBody as buildOneDriveExchangeBody, isExpired as oneDriveExpired, ONEDRIVE_SCOPE_STRING } from '../lib/onedrive/auth.js';
import { buildAuthorizeUrl as buildDropboxAuthorizeUrl, buildExchangeBody as buildDropboxExchangeBody, isExpired as dropboxExpired, DROPBOX_SCOPE_STRING } from '../lib/dropbox/auth.js';

// --- the shared mapping -----------------------------------------------------

test('a Drive search item becomes a track with the Drive file id', () => {
  const t = driveSearchItemToTrack({ id: 'd-1', name: 'Daft Punk - Get Lucky.mp3', mimeType: 'audio/mpeg', size: 4000000 }, 'drive');
  assert.equal(t.title, 'Get Lucky');
  assert.equal(t.artist, 'Daft Punk');
  assert.equal(t.source, 'file');
  assert.equal(t.driveFileId, 'd-1');
  assert.equal(t.oneDriveFileId, '');
  assert.equal(t.dropboxFileId, '');
});

test('the same item maps to the right id field on each drive', () => {
  const item = { id: 'x-1', name: 'Dreams.mp3', mimeType: 'audio/mpeg', size: 1 };
  assert.equal(driveSearchItemToTrack(item, 'onedrive').oneDriveFileId, 'x-1');
  assert.equal(driveSearchItemToTrack(item, 'dropbox').dropboxFileId, 'x-1');
  assert.equal(driveSearchItemToTrack(item, 'onedrive').driveFileId, '');
});

test('driveSearchItemsToTracks skips items with no id', () => {
  const out = driveSearchItemsToTracks([
    { id: 'a', name: 'A.mp3', mimeType: 'audio/mpeg' },
    { id: '', name: 'B.mp3', mimeType: 'audio/mpeg' },
    null,
  ], 'drive');
  assert.equal(out.length, 1);
  assert.equal(out[0].driveFileId, 'a');
});

test('a Drive track streams from Drive and is a cloud track', () => {
  const t = driveSearchItemToTrack({ id: 'd-1', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'drive');
  assert.equal(isCloudTrack(t), true);
  assert.equal(cloudKind(t), 'drive');
  assert.equal(sourceLabel(t), 'Google Drive • Streamed');
  const od = driveSearchItemToTrack({ id: 'o-1', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'onedrive');
  assert.equal(sourceLabel(od), 'OneDrive • Streamed');
  const db = driveSearchItemToTrack({ id: 'b-1', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'dropbox');
  assert.equal(sourceLabel(db), 'Dropbox • Streamed');
});

test('driveLabel names each drive', () => {
  assert.equal(driveLabel('drive'), 'Google Drive');
  assert.equal(driveLabel('onedrive'), 'OneDrive');
  assert.equal(driveLabel('dropbox'), 'Dropbox');
});

// --- dedupe across drive identities -----------------------------------------

test('the same Drive file id is a duplicate, a different one is not', () => {
  const existing = [driveSearchItemToTrack({ id: 'd-1', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'drive')];
  assert.equal(isDuplicateTrack(driveSearchItemToTrack({ id: 'd-1', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'drive'), existing), true);
  assert.equal(isDuplicateTrack(driveSearchItemToTrack({ id: 'd-2', name: 'A.mp3', mimeType: 'audio/mpeg' }, 'drive'), existing), true); // same title+artist
  assert.equal(isDuplicateTrack(driveSearchItemToTrack({ id: 'd-2', name: 'B.mp3', mimeType: 'audio/mpeg' }, 'drive'), existing), false);
});

test('the same song on a different drive is still a duplicate (title+artist)', () => {
  const existing = [driveSearchItemToTrack({ id: 'd-1', name: 'Daft Punk - Get Lucky.mp3', mimeType: 'audio/mpeg' }, 'drive')];
  const od = driveSearchItemToTrack({ id: 'o-9', name: 'Daft Punk - Get Lucky.mp3', mimeType: 'audio/mpeg' }, 'onedrive');
  assert.equal(isDuplicateTrack(od, existing), true);
});

// --- Google Drive search (mocked fetch) -------------------------------------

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

test('searchDriveAudio queries audio files only and returns the items', async () => {
  let seenUrl = '';
  const restore = mockFetch(async (url) => {
    seenUrl = url;
    return okJson({ files: [{ id: 'd-1', name: 'A.mp3', mimeType: 'audio/mpeg', size: '100' }] });
  });
  try {
    const res = await searchDriveAudio('tok');
    assert.equal(res.status, 'ok');
    assert.equal(res.items.length, 1);
    assert.equal(res.items[0].name, 'A.mp3');
    // encodeURIComponent leaves apostrophes unencoded.
    assert.ok(seenUrl.includes("mimeType%20contains%20'audio%2F'"));
    assert.ok(seenUrl.includes('trashed%20%3D%20false'));
  } finally { restore(); }
});

test('searchDriveAudio reports progress and stops after 3 pages', async () => {
  let pages = 0;
  const seen = [];
  const restore = mockFetch(async () => {
    pages++;
    return okJson({ files: [{ id: `d-${pages}`, name: 'A.mp3', mimeType: 'audio/mpeg' }], nextPageToken: 'tok' });
  });
  try {
    const res = await searchDriveAudio('tok', undefined, (n) => seen.push(n));
    assert.equal(res.status, 'ok');
    assert.equal(pages, 3); // bounded: 3 pages max
    assert.equal(res.items.length, 3);
    assert.deepEqual(seen, [1, 2, 3]);
  } finally { restore(); }
});

test('searchDriveAudio: no token -> unauthorized', async () => {
  assert.deepEqual(await searchDriveAudio(null), { status: 'unauthorized', items: [] });
});

test('searchDriveAudio: 401 -> unauthorized', async () => {
  const restore = mockFetch(async () => okJson(null, 401));
  try {
    assert.deepEqual(await searchDriveAudio('tok'), { status: 'unauthorized', items: [] });
  } finally { restore(); }
});

test('findDriveFolder returns the folder id or null', async () => {
  const restore = mockFetch(async () => okJson({ files: [{ id: 'folder-1', name: 'Olympus Music' }] }));
  try {
    assert.equal(await findDriveFolder('tok'), 'folder-1');
  } finally { restore(); }
});

test('uploadDriveFile posts a multipart upload and returns the file id', async () => {
  let seen = null;
  const restore = mockFetch(async (url, init) => {
    seen = { url, init };
    return okJson({ id: 'd-new', name: 'A.mp3' });
  });
  try {
    const file = new Blob(['audio'], { type: 'audio/mpeg' });
    file.name = 'A.mp3';
    const res = await uploadDriveFile(file, 'folder-1', 'tok');
    assert.deepEqual(res, { status: 'ok', id: 'd-new', name: 'A.mp3' });
    assert.ok(seen.url.includes('upload/drive/v3/files?uploadType=multipart'));
  } finally { restore(); }
});

// --- OneDrive OAuth builders ------------------------------------------------

test('OneDrive authorize URL: PKCE S256, Files.ReadWrite + offline_access', () => {
  const url = buildOneDriveAuthorizeUrl({ clientId: 'cid', redirectUri: 'https://olympusverse.com/api/onedrive/callback', state: 'st', challenge: 'ch' });
  assert.ok(url.startsWith('https://login.microsoftonline.com/common/oauth2/v2.0/authorize?'));
  const q = new URL(url).searchParams;
  assert.equal(q.get('client_id'), 'cid');
  assert.equal(q.get('response_type'), 'code');
  assert.equal(q.get('code_challenge_method'), 'S256');
  assert.equal(q.get('code_challenge'), 'ch');
  assert.equal(q.get('state'), 'st');
  assert.ok(ONEDRIVE_SCOPE_STRING.includes('Files.ReadWrite'));
  assert.ok(ONEDRIVE_SCOPE_STRING.includes('offline_access'));
});

test('OneDrive exchange body carries code + verifier + redirect', () => {
  const body = new URLSearchParams(buildOneDriveExchangeBody({ code: 'c', verifier: 'v'.repeat(43), redirectUri: 'https://x/cb', clientId: 'cid' }));
  assert.equal(body.get('grant_type'), 'authorization_code');
  assert.equal(body.get('code'), 'c');
  assert.equal(body.get('code_verifier'), 'v'.repeat(43));
  assert.equal(body.get('redirect_uri'), 'https://x/cb');
  assert.equal(body.get('client_id'), 'cid');
});

test('OneDrive isExpired: past + skew -> expired, future -> not', () => {
  assert.equal(oneDriveExpired(new Date(Date.now() - 1000).toISOString()), true);
  assert.equal(oneDriveExpired(new Date(Date.now() + 3600 * 1000).toISOString()), false);
  assert.equal(oneDriveExpired(null), true);
  assert.equal(oneDriveExpired('not-a-date'), true);
});

// --- Dropbox OAuth builders -------------------------------------------------

test('Dropbox authorize URL: PKCE S256, offline access, file scopes', () => {
  const url = buildDropboxAuthorizeUrl({ clientId: 'cid', redirectUri: 'https://olympusverse.com/api/dropbox/callback', state: 'st', challenge: 'ch' });
  assert.ok(url.startsWith('https://www.dropbox.com/oauth2/authorize?'));
  const q = new URL(url).searchParams;
  assert.equal(q.get('response_type'), 'code');
  assert.equal(q.get('code_challenge_method'), 'S256');
  assert.equal(q.get('token_access_type'), 'offline');
  assert.ok(DROPBOX_SCOPE_STRING.includes('files.content.write'));
  assert.ok(DROPBOX_SCOPE_STRING.includes('files.content.read'));
});

test('Dropbox exchange body carries code + verifier + redirect', () => {
  const body = new URLSearchParams(buildDropboxExchangeBody({ code: 'c', verifier: 'v'.repeat(43), redirectUri: 'https://x/cb', clientId: 'cid' }));
  assert.equal(body.get('grant_type'), 'authorization_code');
  assert.equal(body.get('code_verifier'), 'v'.repeat(43));
});

test('Dropbox isExpired: past + skew -> expired, future -> not', () => {
  assert.equal(dropboxExpired(new Date(Date.now() - 1000).toISOString()), true);
  assert.equal(dropboxExpired(new Date(Date.now() + 3600 * 1000).toISOString()), false);
});
