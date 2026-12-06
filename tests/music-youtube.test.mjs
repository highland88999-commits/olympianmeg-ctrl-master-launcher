// tests/music-youtube.test.mjs — /music YouTube Music library pull (node, no browser).
// Run: node --test tests/music-youtube.test.mjs (from the repo root).
// Pins: the title parser (heuristic, same family as the paste-import),
// the playlist-item -> track mapping, the access check + 403-reason
// parsing, the bounded paging, the pull orchestration (liked + owned
// playlists + tracks, quota counted), the resolver extension so a
// 'ytmusic' track with a ytId plays through the existing YouTube embed,
// and the dedupe rule across pulled tracks. The live Google pull itself
// cannot be tested without Merlin's sign-in — his phone is the proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseYouTubeVideoTitle,
  youTubeItemToTrack,
  youTubeItemsToTracks,
  checkYouTubeAccess,
  listOwnPlaylists,
  listPlaylistTracks,
  pullYouTubeMusicLibrary,
  youTubeForbiddenReason,
  YT_PULL_MAX_PAGES_PER_LIST,
} from '../lib/music/youtube.js';
import { resolveTrackSources, sourceWord } from '../lib/music/sources.js';
import { isDuplicateTrack, sourceName, makeTrack } from '../lib/music/library.js';

// --- a stub fetch that routes by URL ---------------------------------------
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

// --- the title parser -------------------------------------------------------

test('Artist - Title splits on the first separator', () => {
  assert.deepEqual(parseYouTubeVideoTitle('Daft Punk - Get Lucky', 'Daft Punk'), { title: 'Get Lucky', artist: 'Daft Punk' });
});

test('a trailing (Official Video) suffix is stripped', () => {
  assert.deepEqual(
    parseYouTubeVideoTitle('Daft Punk - Get Lucky (Official Video)', 'Daft Punk'),
    { title: 'Get Lucky', artist: 'Daft Punk' },
  );
  assert.deepEqual(
    parseYouTubeVideoTitle('Dreams [Official Audio]', 'Fleetwood Mac'),
    { title: 'Dreams', artist: 'Fleetwood Mac' },
  );
});

test('an "Artist - Topic" channel gives the artist when the title has none', () => {
  assert.deepEqual(parseYouTubeVideoTitle('Midnight City', 'M83 - Topic'), { title: 'Midnight City', artist: 'M83' });
});

test('a bare title falls back to the plain channel name as artist', () => {
  assert.deepEqual(parseYouTubeVideoTitle('Dreams', 'Fleetwood Mac'), { title: 'Dreams', artist: 'Fleetwood Mac' });
  assert.deepEqual(parseYouTubeVideoTitle('Dreams', ''), { title: 'Dreams', artist: 'Unknown artist' });
});

test('an em-dash separator also splits', () => {
  assert.deepEqual(parseYouTubeVideoTitle('Nina Simone — Feeling Good', 'Nina Simone'), { title: 'Feeling Good', artist: 'Nina Simone' });
});

// --- the item -> track mapping ----------------------------------------------

test('a playlist item becomes a ytmusic track with the video id', () => {
  const t = youTubeItemToTrack(item('Daft Punk - Get Lucky (Official Video)', 'v1', 'Daft Punk - Topic'));
  assert.equal(t.title, 'Get Lucky');
  assert.equal(t.artist, 'Daft Punk');
  assert.equal(t.source, 'ytmusic');
  assert.equal(t.ytId, 'v1');
  assert.equal(sourceName(t), 'YouTube Music');
});

test('private / deleted videos and items with no video id are skipped', () => {
  assert.equal(youTubeItemToTrack(item('Private video', 'v9', 'x')), null);
  assert.equal(youTubeItemToTrack(item('Deleted video', 'v9', 'x')), null);
  assert.equal(youTubeItemToTrack({ snippet: { title: 'No id', resourceId: {} } }), null);
  assert.equal(youTubeItemToTrack(null), null);
  assert.deepEqual(youTubeItemsToTracks([
    item('Daft Punk - Get Lucky', 'v1', 'Daft Punk'),
    item('Private video', 'v9', 'x'),
    item('Midnight City', 'v2', 'M83 - Topic'),
  ]).map((t) => t.ytId), ['v1', 'v2']);
});

// --- the access check + 403 reasons -----------------------------------------

test('the access check reads the Liked playlist id from the response', async () => {
  const fetchFn = stubFetch([['/channels?', { items: [{ contentDetails: { relatedPlaylists: { likes: 'LL' } } }] }]]);
  const r = await checkYouTubeAccess('tok', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.likesPlaylistId, 'LL');
});

test('the access check maps 401 / 403 reasons / network / no-channel honestly', async () => {
  assert.deepEqual(await checkYouTubeAccess(null), { status: 'unauthorized' });
  assert.deepEqual(
    await checkYouTubeAccess('tok', stubFetch([['/channels?', { error: { errors: [{ reason: 'authError' }] } }, 401]])),
    { status: 'unauthorized' },
  );
  assert.deepEqual(
    await checkYouTubeAccess('tok', stubFetch([['/channels?', { error: { errors: [{ reason: 'insufficientPermissions' }] } }, 403]])),
    { status: 'forbidden', reason: 'scope' },
  );
  assert.deepEqual(
    await checkYouTubeAccess('tok', stubFetch([['/channels?', { error: { errors: [{ reason: 'accessNotConfigured' }] } }, 403]])),
    { status: 'forbidden', reason: 'api' },
  );
  assert.deepEqual(
    await checkYouTubeAccess('tok', async () => { throw new Error('down'); }),
    { status: 'unavailable' },
  );
  assert.deepEqual(
    await checkYouTubeAccess('tok', stubFetch([['/channels?', { items: [] }]])),
    { status: 'no-channel' },
  );
});

test('youTubeForbiddenReason: accessNotConfigured means the API is not enabled', () => {
  assert.equal(youTubeForbiddenReason({ error: { errors: [{ reason: 'accessNotConfigured' }] } }), 'api');
  assert.equal(youTubeForbiddenReason({ error: { errors: [{ reason: 'insufficientPermissions' }] } }), 'scope');
  assert.equal(youTubeForbiddenReason({ error: { errors: [{ reason: 'forbidden' }] } }), 'scope');
  assert.equal(youTubeForbiddenReason(null), 'scope');
});

// --- playlists + items, bounded paging --------------------------------------

test('listOwnPlaylists pages and maps id / title / itemCount', async () => {
  const fetchFn = stubFetch([
    ['pageToken=pg2', { items: [{ id: 'P2', snippet: { title: 'Chill' }, contentDetails: { itemCount: 3 } }] }],
    ['/playlists?', { items: [{ id: 'P1', snippet: { title: 'Road Trip' }, contentDetails: { itemCount: 1 } }], nextPageToken: 'pg2' }],
  ]);
  const r = await listOwnPlaylists('tok', fetchFn);
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.playlists, [
    { id: 'P1', title: 'Road Trip', itemCount: 1 },
    { id: 'P2', title: 'Chill', itemCount: 3 },
  ]);
  assert.equal(r.quotaUnits, 2);
});

test('listPlaylistTracks pages, skips private videos, and counts quota', async () => {
  const fetchFn = stubFetch([
    ['pageToken=pg2', { items: [item('Midnight City', 'v2', 'M83 - Topic')] }],
    ['/playlistItems?', { items: [item('Daft Punk - Get Lucky', 'v1', 'Daft Punk'), item('Private video', 'v9', 'x')], nextPageToken: 'pg2' }],
  ]);
  const r = await listPlaylistTracks('tok', 'LL', fetchFn);
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.tracks.map((t) => t.ytId), ['v1', 'v2']);
  assert.equal(r.quotaUnits, 2);
});

test('listPlaylistTracks stops at the page bound even when Google keeps paging', async () => {
  const fetchFn = async () => ({ ok: true, status: 200, json: async () => ({ items: [], nextPageToken: 'more' }) });
  const r = await listPlaylistTracks('tok', 'LL', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.quotaUnits, YT_PULL_MAX_PAGES_PER_LIST);
});

// --- the pull -----------------------------------------------------------------

function pullFixture() {
  return stubFetch([
    ['/channels?', { items: [{ contentDetails: { relatedPlaylists: { likes: 'LL' } } }] }],
    ['/playlists?', { items: [
      { id: 'P1', snippet: { title: 'Road Trip' }, contentDetails: { itemCount: 1 } },
      { id: 'P2', snippet: { title: 'Chill' }, contentDetails: { itemCount: 0 } },
    ] }],
    ['playlistId=P1', { items: [item('Dreams', 'v3', 'Fleetwood Mac - Topic')] }],
    ['playlistId=P2', { items: [] }],
    ['playlistId=LL', { items: [
      item('Daft Punk - Get Lucky (Official Video)', 'v1', 'Daft Punk - Topic'),
      item('Midnight City', 'v2', 'M83 - Topic'),
    ] }],
  ]);
}

test('the pull returns liked + playlist tracks with counts and quota', async () => {
  const r = await pullYouTubeMusicLibrary('tok', pullFixture());
  assert.equal(r.status, 'ok');
  assert.deepEqual(r.tracks.map((t) => t.ytId), ['v1', 'v2', 'v3']);
  assert.equal(r.tracks.every((t) => t.source === 'ytmusic'), true);
  assert.equal(r.counts.liked, 2);
  assert.deepEqual(r.counts.playlists, [
    { id: 'P1', title: 'Road Trip', count: 1 },
    { id: 'P2', title: 'Chill', count: 0 },
  ]);
  assert.equal(r.counts.totalTracks, 3);
  // 1 (channels) + 1 (playlists) + 1 (LL) + 1 (P1) + 1 (P2) = 5 units.
  assert.equal(r.quotaUnits, 5);
  assert.equal(r.partial, false);
});

test('the pull reports forbidden honestly and pulls nothing', async () => {
  const fetchFn = stubFetch([['/channels?', { error: { errors: [{ reason: 'insufficientPermissions' }] } }, 403]]);
  const r = await pullYouTubeMusicLibrary('tok', fetchFn);
  assert.equal(r.status, 'forbidden');
  assert.equal(r.reason, 'scope');
  assert.deepEqual(r.tracks, []);
  assert.equal(r.quotaUnits, 1);
});

test('the pull reports unauthorized with no token', async () => {
  const r = await pullYouTubeMusicLibrary(null);
  assert.equal(r.status, 'unauthorized');
  assert.deepEqual(r.tracks, []);
});

test('a playlist that fails mid-pull does not lose the rest', async () => {
  const fetchFn = stubFetch([
    ['/channels?', { items: [{ contentDetails: { relatedPlaylists: { likes: 'LL' } } }] }],
    ['/playlists?', { items: [{ id: 'P1', snippet: { title: 'Road Trip' }, contentDetails: { itemCount: 1 } }] }],
    ['playlistId=P1', { error: { errors: [{ reason: 'forbidden' }] } }, 403],
    ['playlistId=LL', { items: [item('Daft Punk - Get Lucky', 'v1', 'Daft Punk')] }],
  ]);
  const r = await pullYouTubeMusicLibrary('tok', fetchFn);
  assert.equal(r.status, 'ok');
  assert.equal(r.partial, true);
  assert.deepEqual(r.tracks.map((t) => t.ytId), ['v1']);
  assert.equal(r.counts.playlists[0].error, 'forbidden');
});

// --- the resolver: pulled tracks play through the YouTube embed -------------

test('a ytmusic track with a ytId resolves to attached audio, then the free YouTube embed', () => {
  const t = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'ytmusic', ytId: 'v1' });
  const cands = resolveTrackSources(t, { spotifyPremium: false, appleMusic: false });
  assert.deepEqual(cands, [{ kind: 'youtube-audio', ytId: 'v1' }, { kind: 'free', embed: 'youtube', ytId: 'v1' }]);
  assert.equal(sourceWord(t), 'YouTube');
});

test('a ytmusic track with no ytId still has no audio', () => {
  const t = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'ytmusic' });
  assert.deepEqual(resolveTrackSources(t, { spotifyPremium: false, appleMusic: false }), []);
  assert.equal(sourceWord(t), 'No audio yet');
});

test('a youtube track resolves to attached audio, then the embed', () => {
  const t = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'youtube', ytId: 'v1' });
  assert.deepEqual(resolveTrackSources(t, { spotifyPremium: false, appleMusic: false }), [{ kind: 'youtube-audio', ytId: 'v1' }, { kind: 'free', embed: 'youtube', ytId: 'v1' }]);
  assert.equal(sourceWord(t), 'YouTube');
});

// --- dedupe across pulled tracks ---------------------------------------------

test('a pulled track duplicates an existing track by ytId or by title+artist', () => {
  const existing = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'ytmusic', ytId: 'v1' });
  const sameId = makeTrack({ title: 'Get Lucky (Official Video)', artist: 'Daft Punk', source: 'ytmusic', ytId: 'v1' });
  const sameName = makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'ytmusic', ytId: 'v9' });
  const other = makeTrack({ title: 'Midnight City', artist: 'M83', source: 'ytmusic', ytId: 'v2' });
  assert.equal(isDuplicateTrack(sameId, [existing]), true);
  assert.equal(isDuplicateTrack(sameName, [existing]), true);
  assert.equal(isDuplicateTrack(other, [existing]), false);
});
