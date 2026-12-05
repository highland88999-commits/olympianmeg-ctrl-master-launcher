// tests/music-playlist-import.test.mjs — /music import-by-link (node, no browser).
// Run: node --test tests/music-playlist-import.test.mjs (from the repo root).
// Pins: the playlist-link parser (YouTube + YouTube Music URLs, watch URLs
// carrying list=, bare ids), the title fetch, the whole-playlist import
// (title + tracks + quota, bounded paging with an honest `truncated`
// flag), the source label (youtube.com → 'youtube', music.youtube.com →
// 'ytmusic'), and that re-importing the same playlist yields the same
// track list (the page-level dedupe then adds nothing). The live Google
// pull itself cannot be tested without Merlin's sign-in — his phone is
// the proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseYouTubePlaylistId,
  fetchYouTubePlaylistTitle,
  importYouTubePlaylist,
  listPlaylistTracks,
  YT_PULL_MAX_PAGES_PER_LIST,
} from '../lib/music/youtube.js';
import { isDuplicateTrack } from '../lib/music/library.js';

// --- a stub fetch that routes by URL (same pattern as music-youtube) -------
function stubFetch(routes) {
  return async (url) => {
    for (const [match, body, status = 200] of routes) {
      if (typeof match === 'string' ? url.includes(match) : match.test(url)) {
        return { ok: status >= 200 && status < 300, status, json: async () => body };
      }
    }
    throw new Error(`unexpected YouTube URL in test: ${url}`);
  };
}

const item = (title, videoId, channelTitle) => ({
  snippet: { title, resourceId: { videoId }, videoOwnerChannelTitle: channelTitle },
});

// --- the playlist-link parser -----------------------------------------------

test('a youtube.com playlist link gives its id', () => {
  assert.equal(
    parseYouTubePlaylistId('https://www.youtube.com/playlist?list=PL1234567890abcdef'),
    'PL1234567890abcdef',
  );
});

test('a music.youtube.com playlist link gives its id', () => {
  assert.equal(
    parseYouTubePlaylistId('https://music.youtube.com/playlist?list=OLAK5uy_abcdefghij1234'),
    'OLAK5uy_abcdefghij1234',
  );
});

test('a watch link carrying list= gives the playlist, not the video', () => {
  assert.equal(
    parseYouTubePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890abcdef'),
    'PL1234567890abcdef',
  );
});

test('a link without a protocol and a bare id both parse', () => {
  assert.equal(
    parseYouTubePlaylistId('youtube.com/playlist?list=PL1234567890abcdef'),
    'PL1234567890abcdef',
  );
  assert.equal(parseYouTubePlaylistId('PL1234567890abcdef'), 'PL1234567890abcdef');
  assert.equal(parseYouTubePlaylistId('OLAK5uy_abcdefghij1234'), 'OLAK5uy_abcdefghij1234');
});

test('a video link, an empty string, and junk give no playlist id', () => {
  assert.equal(parseYouTubePlaylistId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), '');
  assert.equal(parseYouTubePlaylistId(''), '');
  assert.equal(parseYouTubePlaylistId('not a link'), '');
});

test('Watch Later parses as WL so the caller can refuse it plainly', () => {
  assert.equal(
    parseYouTubePlaylistId('https://www.youtube.com/playlist?list=WL'),
    'WL',
  );
});

// --- the title fetch ----------------------------------------------------------

test('the title fetch reads the playlist title for any public playlist', async () => {
  const fetchFn = stubFetch([
    ['part=snippet&id=', { items: [{ snippet: { title: 'Road Trip' } }] }],
  ]);
  const r = await fetchYouTubePlaylistTitle('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.title, 'Road Trip');
  assert.equal(r.quotaUnits, 1);
});

test('the title fetch says not-found for a private or deleted playlist', async () => {
  const fetchFn = stubFetch([['part=snippet&id=', { items: [] }]]);
  const r = await fetchYouTubePlaylistTitle('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'not-found');
  assert.equal(r.title, '');
});

test('the title fetch maps 403 and no-token honestly', async () => {
  assert.deepEqual(
    await fetchYouTubePlaylistTitle(null, 'PL1234567890abcdef'),
    { status: 'unauthorized', title: '', quotaUnits: 0 },
  );
  const fetchFn = stubFetch([
    ['part=snippet&id=', { error: { errors: [{ reason: 'insufficientPermissions' }] } }, 403],
  ]);
  const r = await fetchYouTubePlaylistTitle('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'forbidden');
  assert.equal(r.reason, 'scope');
});

// --- the whole-playlist import ----------------------------------------------

function importFixture() {
  return stubFetch([
    ['part=snippet&id=', { items: [{ snippet: { title: 'Road Trip' } }] }],
    ['pageToken=pg2', { items: [item('Midnight City', 'v2', 'M83 - Topic')] }],
    ['playlistId=PL1234567890abcdef', { items: [item('Daft Punk - Get Lucky', 'v1', 'Daft Punk')], nextPageToken: 'pg2' }],
  ]);
}

test('import-by-link returns the title, the tracks, and the quota spent', async () => {
  const r = await importYouTubePlaylist('tok', 'PL1234567890abcdef', importFixture());
  assert.equal(r.status, 'ok');
  assert.equal(r.title, 'Road Trip');
  assert.deepEqual(r.tracks.map((t) => t.ytId), ['v1', 'v2']);
  assert.equal(r.tracks.every((t) => t.source === 'ytmusic'), true);
  // 1 (title) + 2 (items pages) = 3 units.
  assert.equal(r.quotaUnits, 3);
  assert.equal(r.truncated, false);
});

test('a youtube.com link imports as source youtube, a ytmusic link as ytmusic', async () => {
  const r = await importYouTubePlaylist('tok', 'PL1234567890abcdef', importFixture(), undefined, 'youtube');
  assert.equal(r.tracks.every((t) => t.source === 'youtube'), true);
  const r2 = await importYouTubePlaylist('tok', 'PL1234567890abcdef', importFixture());
  assert.equal(r2.tracks.every((t) => t.source === 'ytmusic'), true);
});

test('importing the same playlist twice yields the same track list', async () => {
  const first = await importYouTubePlaylist('tok', 'PL1234567890abcdef', importFixture());
  const second = await importYouTubePlaylist('tok', 'PL1234567890abcdef', importFixture());
  assert.deepEqual(second.tracks.map((t) => t.ytId), first.tracks.map((t) => t.ytId));
  // …so the page-level dedupe has nothing new to add the second time.
  const added = [];
  for (const t of second.tracks) {
    if (!isDuplicateTrack(t, first.tracks) && !isDuplicateTrack(t, added)) added.push(t);
  }
  assert.deepEqual(added, []);
});

test('import reports a missing playlist without reading any items', async () => {
  const fetchFn = stubFetch([['part=snippet&id=', { items: [] }]]);
  const r = await importYouTubePlaylist('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'not-found');
  assert.deepEqual(r.tracks, []);
  assert.equal(r.quotaUnits, 1);
});

test('import reports unauthorized with no token', async () => {
  const r = await importYouTubePlaylist(null, 'PL1234567890abcdef');
  assert.equal(r.status, 'unauthorized');
  assert.deepEqual(r.tracks, []);
});

// --- the truncation flag -----------------------------------------------------

test('listPlaylistTracks says truncated when the page bound stops it early', async () => {
  const fetchFn = async () => ({ ok: true, status: 200, json: async () => ({ items: [], nextPageToken: 'more' }) });
  const r = await listPlaylistTracks('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.quotaUnits, YT_PULL_MAX_PAGES_PER_LIST);
  assert.equal(r.truncated, true);
});

test('listPlaylistTracks says not truncated when Google runs out of pages', async () => {
  const fetchFn = stubFetch([
    ['playlistId=PL1234567890abcdef', { items: [item('Dreams', 'v3', 'Fleetwood Mac - Topic')] }],
  ]);
  const r = await listPlaylistTracks('tok', 'PL1234567890abcdef', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.truncated, false);
});
