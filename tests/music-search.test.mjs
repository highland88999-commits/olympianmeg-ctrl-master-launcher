// tests/music-search.test.mjs — /music search (node, no browser).
// Run: node --test tests/music-search.test.mjs (from the repo root).
// Pins the search contract (Merlin, Dec 4 ~03:56): one search covers
// the user's LIBRARY (filterTracks, in music-library.test.mjs) AND
// DISCOVERY — the connected services. Every discovery result gets an
// ADD TO LIBRARY button; adding a track already in the library is
// skipped under the dedupe rule ("Already in your library"). Every
// song shows the service source in small print next to the artist
// ("Artist name • Spotify", "Artist name • Your library" ...).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  DISCOVERY_LIMIT,
  itunesDiscoveryUrl,
  ytMusicSearchUrl,
  mapItunesDiscovery,
  searchItunes,
  mapSpotifyDiscovery,
  searchSpotify,
} from '../lib/music/search.js';
import { isDuplicateTrack, makeTrack, sourceName } from '../lib/music/library.js';

const pageSrc = () => readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');

// --- iTunes discovery -------------------------------------------------------

test('itunesDiscoveryUrl: encodes the term, music-only, capped limit', () => {
  const url = itunesDiscoveryUrl('Daft Punk — Get Lucky', 5);
  assert.match(url, /^https:\/\/itunes\.apple\.com\/search\?term=/);
  assert.match(url, /term=Daft%20Punk%20%E2%80%94%20Get%20Lucky/);
  assert.match(url, /media=music/);
  assert.match(url, /entity=song/);
  assert.match(url, /limit=5/);
  assert.equal(itunesDiscoveryUrl('x'.repeat(200)).includes('term='), true);
  assert.ok(itunesDiscoveryUrl('Get Lucky').includes('limit=8'), 'default limit is DISCOVERY_LIMIT');
  assert.equal(DISCOVERY_LIMIT, 8);
});

test('mapItunesDiscovery: maps results to track-shaped Apple results', () => {
  const out = mapItunesDiscovery([
    { trackName: 'Get Lucky', artistName: 'Daft Punk', trackId: 123, previewUrl: 'https://audio.example/p.mp3' },
    { trackName: 'Get Lucky', artistName: 'Daft Punk', trackId: 123, previewUrl: 'https://audio.example/p.mp3' },
    { trackName: 'Harder, Better, Faster, Stronger', artistName: 'Daft Punk', trackId: 456, previewUrl: '' },
    { trackName: '', artistName: 'Daft Punk', trackId: 789 },
    { trackName: 'No Id', artistName: 'Daft Punk' },
    null,
    'junk',
  ]);
  assert.equal(out.length, 2, 'dupes + bad entries dropped, no-preview kept (id is the identity)');
  assert.deepEqual(out[0], {
    title: 'Get Lucky',
    artist: 'Daft Punk',
    source: 'apple',
    appleMusicId: '123',
    previewUrl: 'https://audio.example/p.mp3',
  });
  assert.equal(out[1].appleMusicId, '456');
  assert.equal(out[1].previewUrl, '');
});

test('searchItunes: ok / none / unavailable, never throws', async () => {
  const okFetch = async () => ({
    ok: true,
    json: async () => ({ results: [{ trackName: 'Get Lucky', artistName: 'Daft Punk', trackId: 1, previewUrl: 'https://x/p.mp3' }] }),
  });
  const found = await searchItunes('Get Lucky', { fetchFn: okFetch });
  assert.equal(found.status, 'ok');
  assert.equal(found.results.length, 1);

  const emptyFetch = async () => ({ ok: true, json: async () => ({ results: [] }) });
  assert.equal((await searchItunes('zzzzqq', { fetchFn: emptyFetch })).status, 'none');

  const badFetch = async () => ({ ok: false, json: async () => ({}) });
  assert.equal((await searchItunes('Get Lucky', { fetchFn: badFetch })).status, 'unavailable');

  const throwFetch = async () => { throw new Error('down'); };
  assert.equal((await searchItunes('Get Lucky', { fetchFn: throwFetch })).status, 'unavailable');

  assert.equal((await searchItunes('x', { fetchFn: okFetch })).status, 'none', 'under 2 chars: no search');
});

// --- Spotify discovery ------------------------------------------------------

test('mapSpotifyDiscovery: maps items, dedupes by id, falls back the uri', () => {
  const out = mapSpotifyDiscovery([
    { id: '2tRWMCijEFsGPDxBgHxHre', title: 'The Grid', artist: 'Daft Punk', uri: 'spotify:track:2tRWMCijEFsGPDxBgHxHre', previewUrl: 'https://x/p.mp3' },
    { id: '2tRWMCijEFsGPDxBgHxHre', title: 'The Grid', artist: 'Daft Punk', uri: 'spotify:track:2tRWMCijEFsGPDxBgHxHre' },
    { id: 'abc', title: 'No Uri', artist: 'Someone', previewUrl: null },
    { id: '', title: 'No Id', artist: 'Someone' },
    { title: 'No Id Field', artist: 'Someone' },
    null,
  ]);
  assert.equal(out.length, 2);
  assert.deepEqual(out[0], {
    title: 'The Grid',
    artist: 'Daft Punk',
    source: 'spotify',
    spotifyId: '2tRWMCijEFsGPDxBgHxHre',
    spotifyUri: 'spotify:track:2tRWMCijEFsGPDxBgHxHre',
    previewUrl: 'https://x/p.mp3',
  });
  assert.equal(out[1].spotifyUri, 'spotify:track:abc', 'uri derived from the id');
  assert.equal(out[1].previewUrl, '');
});

test('searchSpotify: ok / not-connected / unconfigured / unavailable', async () => {
  const items = [{ id: 'abc', title: 'The Grid', artist: 'Daft Punk', uri: 'spotify:track:abc', previewUrl: 'https://x/p.mp3' }];
  const okFetch = async (url, opts) => {
    assert.match(url, /^\/api\/spotify\/search\?q=/);
    assert.equal(opts.headers.Authorization, 'Bearer supabase-token');
    return { status: 200, ok: true, json: async () => ({ items }) };
  };
  const found = await searchSpotify('The Grid', async () => 'supabase-token', { fetchFn: okFetch });
  assert.equal(found.status, 'ok');
  assert.equal(found.results.length, 1);
  assert.equal(found.results[0].source, 'spotify');

  assert.equal((await searchSpotify('The Grid', async () => null)).status, 'not-connected', 'no token: not connected');
  const unauthFetch = async () => ({ status: 401, ok: false, json: async () => ({}) });
  assert.equal((await searchSpotify('The Grid', async () => 't', { fetchFn: unauthFetch })).status, 'not-connected');
  const goneFetch = async () => ({ status: 409, ok: false, json: async () => ({}) });
  assert.equal((await searchSpotify('The Grid', async () => 't', { fetchFn: goneFetch })).status, 'not-connected');
  const unconfFetch = async () => ({ status: 200, ok: true, json: async () => ({ unconfigured: true }) });
  assert.equal((await searchSpotify('The Grid', async () => 't', { fetchFn: unconfFetch })).status, 'unconfigured');
  const errFetch = async () => ({ status: 500, ok: false, json: async () => ({}) });
  assert.equal((await searchSpotify('The Grid', async () => 't', { fetchFn: errFetch })).status, 'unavailable');
  const throwFetch = async () => { throw new Error('down'); };
  assert.equal((await searchSpotify('The Grid', async () => 't', { fetchFn: throwFetch })).status, 'unavailable');
  assert.equal((await searchSpotify('x', async () => 't', { fetchFn: okFetch })).status, 'none', 'under 2 chars: no search');
});

// --- YouTube / YouTube Music: the service's own search page -----------------

test('ytMusicSearchUrl: opens the YouTube Music search page for the query', () => {
  assert.equal(
    ytMusicSearchUrl('Daft Punk Get Lucky'),
    'https://music.youtube.com/search?q=Daft%20Punk%20Get%20Lucky',
  );
});

// --- ADD TO LIBRARY + dedupe -------------------------------------------------

test('discovery add dedupes: same Spotify id, same Apple id, same title+artist', () => {
  const library = [
    makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify', spotifyId: '111', spotifyUri: 'spotify:track:111' }),
    makeTrack({ title: 'Instant Crush', artist: 'Daft Punk', source: 'apple', appleMusicId: '222' }),
  ];
  // Same Spotify id, different title spelling — still the same song.
  assert.equal(
    isDuplicateTrack({ title: 'Get Lucky (Radio Edit)', artist: 'Daft Punk', source: 'spotify', spotifyId: '111' }, library),
    true,
  );
  // Same Apple Music id, different title spelling — still the same song.
  assert.equal(
    isDuplicateTrack({ title: 'Instant Crush (feat. Julian Casablancas)', artist: 'Daft Punk', source: 'apple', appleMusicId: '222' }, library),
    true,
  );
  // Same title + artist, no service id — the title rule catches it.
  assert.equal(
    isDuplicateTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify', spotifyId: '999' }, library),
    true,
  );
  // A genuinely different song is not a duplicate.
  assert.equal(
    isDuplicateTrack({ title: 'Around the World', artist: 'Daft Punk', source: 'spotify', spotifyId: '333' }, library),
    false,
  );
});

// --- The source label: artist • service, always visible ----------------------

test('sourceName: the plain service title for every kind of track', () => {
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyId: '1' })), 'Spotify');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'apple', appleMusicId: '2' })), 'Apple Music');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'ytmusic' })), 'YouTube Music');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'youtube' })), 'YouTube');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'soundcloud' })), 'SoundCloud');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'amazon' })), 'Amazon Music');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'file', storagePath: 'uid/x.mp3' })), 'Your library');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'file', driveFileId: 'd1' })), 'Google Drive');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'file', oneDriveFileId: 'o1' })), 'OneDrive');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'file', dropboxFileId: 'b1' })), 'Dropbox');
  assert.equal(sourceName({ ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' }), 'On device');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/a.mp3' })), 'Direct link');
  assert.equal(sourceName(makeTrack({ title: 'A', artist: 'B', source: 'station', spotifyUri: 'spotify:track:1' })), 'Nexus Radio');
  assert.equal(sourceName(null), '');
});

// --- Page wiring (static guards) ---------------------------------------------

test('page: the search bar searches library + services, and the Discovery section renders', () => {
  const src = pageSrc();
  assert.ok(src.includes('placeholder="Search your library + services…"'), 'search input covers both places');
  assert.ok(src.includes('aria-label="Search music"'), 'search input aria-label');
  assert.ok(src.includes('aria-label="Discovery"'), 'Discovery section exists');
  assert.ok(src.includes('Discovery'), 'Discovery heading');
  assert.ok(src.includes('searchItunes'), 'Apple Music discovery runs from the query');
  assert.ok(src.includes('searchSpotify'), 'Spotify discovery runs from the query');
  assert.ok(src.includes("connectionsRef.current.spotify === 'connected'"), 'Spotify search only when connected');
  assert.ok(src.includes('ytMusicSearchUrl'), 'YouTube Music action opens the service search page');
  assert.ok(src.includes('SoundCloud search needs the SoundCloud API app'), 'SoundCloud honest note');
  assert.ok(src.includes('Amazon Music has no search'), 'Amazon Music honest note');
});

test('page: every discovery result gets an Add to library button, deduped', () => {
  const src = pageSrc();
  assert.ok(src.includes('ariaLabel={`Add ${r.title} to library`}'), 'ADD button on every discovery row');
  assert.ok(src.includes('addDiscoveryTrack'), 'add handler exists');
  assert.ok(src.includes("toast('Already in your library')"), 'dedupe toast');
  assert.ok(src.includes("toast('Added to your library')"), 'added toast');
  assert.ok(src.includes('In library'), 'already-in-library rows are marked, not re-addable');
});

test('page: every song shows artist • service in small print', () => {
  const src = pageSrc();
  assert.ok(src.includes('{t.artist} • {sourceName(t)}'), 'library rows: artist • service');
  assert.ok(src.includes('{r.artist} • {sourceName(r)}'), 'discovery rows: artist • service');
  assert.ok(src.includes('${currentTrack.artist} • ${sourceName(currentTrack)}'), 'player meta: artist • service');
  assert.ok(!src.includes('sourceLabel(t)'), 'no row uses the old status label any more');
  assert.ok(!src.includes('sourceLabel(currentTrack)'), 'no player meta uses the old status label any more');
});
