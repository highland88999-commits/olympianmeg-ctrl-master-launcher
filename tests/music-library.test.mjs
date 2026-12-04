// tests/music-library.test.mjs — /music library logic (node, no browser).
// Run: node --test tests/music-library.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  isDuplicateTrack,
  makeTrack,
  DEMO_TRACKS,
  colorFor,
  initials,
  fmt,
  parseImportLines,
  parseYouTubeId,
  trackFromFileName,
  isOfflineReady,
  sourceLabel,
  filterTracks,
  serializeLibrary,
  deserializeLibrary,
  exportLibrary,
  importLibraryJson,
  advanceTrack,
  previousTrack,
  openMusicDb,
  saveFileBlob,
} from '../lib/music/library.js';

const demo = () => [
  { id: 'a', title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify', url: '', ytId: '' },
  { id: 'b', title: 'Dreams', artist: 'Fleetwood Mac', source: 'url', url: 'https://x/dreams.mp3', ytId: '' },
  { id: 'c', title: 'Blinding Lights', artist: 'The Weeknd', source: 'youtube', url: '', ytId: 'abc12345678' },
];

test('demo starters: 3 SoundHelix tracks with streamable urls', () => {
  assert.equal(DEMO_TRACKS.length, 3);
  for (const t of DEMO_TRACKS) {
    assert.match(t.url, /^https:\/\/www\.soundhelix\.com\/examples\/mp3\/SoundHelix-Song-\d\.mp3$/);
  }
});

test('fmt: seconds to m:ss', () => {
  assert.equal(fmt(0), '0:00');
  assert.equal(fmt(65), '1:05');
  assert.equal(fmt(600), '10:00');
  assert.equal(fmt(NaN), '0:00');
});

test('colorFor/initials: deterministic, initials from title words', () => {
  assert.equal(colorFor('Get LuckyDaft Punk'), colorFor('Get LuckyDaft Punk'));
  assert.equal(initials('Get Lucky'), 'GL');
  assert.equal(initials('Dreams'), 'D');
  assert.equal(initials(''), '♪');
});

test('parseImportLines: em dash, hyphen, bare title, blanks skipped, dedupe', () => {
  const added = parseImportLines(
    'Daft Punk — Get Lucky\nFleetwood Mac - Dreams\nJust A Title\n\nDaft Punk — Get Lucky\n',
    'spotify',
    demo(),
  );
  // Get Lucky + Dreams are already in the library, so only the bare title is new.
  assert.equal(added.length, 1);
  assert.equal(added[0].title, 'Just A Title');
  assert.equal(added[0].artist, 'Unknown artist');
  assert.equal(added[0].source, 'spotify');
  const fresh = parseImportLines('Daft Punk — Get Lucky\nFleetwood Mac - Dreams', 'apple', []);
  assert.equal(fresh.length, 2);
  assert.equal(fresh[0].artist, 'Daft Punk');
  assert.equal(fresh[0].title, 'Get Lucky');
  assert.equal(fresh[1].artist, 'Fleetwood Mac');
  assert.equal(fresh[1].title, 'Dreams');
});

test('parseYouTubeId: watch, youtu.be, shorts; garbage -> empty', () => {
  assert.equal(parseYouTubeId('https://www.youtube.com/watch?v=abc12345678'), 'abc12345678');
  assert.equal(parseYouTubeId('https://youtu.be/abc12345678'), 'abc12345678');
  assert.equal(parseYouTubeId('https://www.youtube.com/shorts/abc12345678'), 'abc12345678');
  assert.equal(parseYouTubeId('https://example.com/nope'), '');
  assert.equal(parseYouTubeId(''), '');
});

test('trackFromFileName: Artist - Title.mp3 splits; bare name is a title', () => {
  assert.deepEqual(trackFromFileName('Daft Punk - Get Lucky.mp3'), { title: 'Get Lucky', artist: 'Daft Punk' });
  assert.deepEqual(trackFromFileName('mysong.mp3'), { title: 'mysong', artist: 'My files' });
  assert.deepEqual(trackFromFileName('Artist_Name - Song_Title.m4a'), { title: 'Song Title', artist: 'Artist Name' });
});

test('isOfflineReady: only a live localUrl counts', () => {
  assert.equal(isOfflineReady({ source: 'file', localUrl: 'blob:x' }), true);
  assert.equal(isOfflineReady({ source: 'file' }), false);
  assert.equal(isOfflineReady({ source: 'url', url: 'https://x/y.mp3' }), false);
  assert.equal(isOfflineReady({ source: 'url', url: 'https://x/y.mp3', localUrl: 'blob:x' }), true);
});

test('sourceLabel: honest about what still needs audio', () => {
  assert.equal(sourceLabel({ source: 'file' }), 'My file • Needs audio');
  assert.equal(sourceLabel({ source: 'file', localUrl: 'blob:x' }), 'My file • Offline');
  assert.equal(sourceLabel({ source: 'spotify' }), 'From Spotify • Needs audio');
  assert.equal(sourceLabel({ source: 'youtube' }), 'YouTube link');
  assert.equal(sourceLabel({ source: 'url', localUrl: 'blob:x' }), 'File attached • Offline');
});

test('filterTracks: filters + search', () => {
  const tracks = [
    ...demo(),
    { id: 'd', title: 'Offline Song', artist: 'Me', source: 'file', url: '', ytId: '', localUrl: 'blob:x' },
  ];
  assert.equal(filterTracks(tracks, 'all', '').length, 4);
  assert.equal(filterTracks(tracks, 'offline', '').length, 1);
  assert.equal(filterTracks(tracks, 'youtube', '').length, 1);
  assert.equal(filterTracks(tracks, 'spotify', '').length, 1);
  assert.equal(filterTracks(tracks, 'file', '').length, 1);
  // The "Apple / YT Music" chip shows both Apple Music and YouTube Music imports.
  assert.equal(filterTracks([...tracks, { id: 'e', title: 'A', artist: 'B', source: 'apple', url: '', ytId: '' }, { id: 'f', title: 'C', artist: 'D', source: 'ytmusic', url: '', ytId: '' }], 'apple', '').length, 2);
  assert.equal(filterTracks(tracks, 'all', 'dreams').length, 1);
  assert.equal(filterTracks(tracks, 'all', 'DAFT').length, 1);
});

test('serialize/deserialize: blob URLs never persist; bad rows dropped', () => {
  const tracks = [
    { id: 'd', title: 'Offline Song', artist: 'Me', source: 'file', url: '', ytId: '', localUrl: 'blob:x', fileName: 'x.mp3' },
    { id: 'b', title: 'Dreams', artist: 'Fleetwood Mac', source: 'url', url: 'https://x/dreams.mp3', ytId: '' },
  ];
  const saved = serializeLibrary(tracks);
  assert.equal(saved[0].url, '');
  assert.equal('localUrl' in saved[0], false);
  assert.equal('fileName' in saved[0], false);
  const back = deserializeLibrary(saved);
  assert.equal(back.length, 2);
  assert.equal(back[0].source, 'file');
  assert.equal(deserializeLibrary(null), null);
  assert.equal(deserializeLibrary([{ title: '' }, { title: 'OK' }]).length, 1);
});

test('export/import JSON round-trips the library', () => {
  const json = exportLibrary(demo());
  const back = importLibraryJson(json);
  assert.equal(back.length, 3);
  assert.equal(back[0].title, 'Get Lucky');
  assert.throws(() => importLibraryJson('not json'), /JSON/);
  assert.throws(() => importLibraryJson('{"a":1}'), /array/);
});

test('advanceTrack: queue wins, then order; repeat off stops at the end', () => {
  const tracks = demo();
  // Queue wins, and the winning entry is removed from the queue.
  let r = advanceTrack({ tracks, currentId: 'a', queue: ['c', 'b'], shuffle: false, repeatMode: 'all', autoAdvance: false });
  assert.deepEqual(r, { action: 'play', id: 'c', queue: ['b'] });
  // Dead queue entries are skipped.
  r = advanceTrack({ tracks, currentId: 'a', queue: ['gone', 'b'], shuffle: false, repeatMode: 'all', autoAdvance: false });
  assert.deepEqual(r, { action: 'play', id: 'b', queue: [] });
  // Plain order: a -> b.
  r = advanceTrack({ tracks, currentId: 'a', queue: [], shuffle: false, repeatMode: 'all', autoAdvance: false });
  assert.equal(r.id, 'b');
  // Repeat off + auto-advance at the last track stops instead of wrapping.
  r = advanceTrack({ tracks, currentId: 'c', queue: [], shuffle: false, repeatMode: 'off', autoAdvance: true });
  assert.equal(r.action, 'stop');
  // Repeat all wraps.
  r = advanceTrack({ tracks, currentId: 'c', queue: [], shuffle: false, repeatMode: 'all', autoAdvance: true });
  assert.equal(r.id, 'a');
  // Manual next at the last track still wraps (only auto-advance stops).
  r = advanceTrack({ tracks, currentId: 'c', queue: [], shuffle: false, repeatMode: 'off', autoAdvance: false });
  assert.equal(r.id, 'a');
  // Shuffle picks a track (deterministic random).
  r = advanceTrack({ tracks, currentId: 'a', queue: [], shuffle: true, repeatMode: 'all', autoAdvance: false, random: () => 0.99 });
  assert.equal(r.id, 'c');
});

test('previousTrack: >3s restarts; otherwise history, then previous in order', () => {
  const tracks = demo();
  let r = previousTrack({ tracks, currentId: 'b', history: ['a'], currentTime: 10, shuffle: false });
  assert.equal(r.action, 'restart');
  r = previousTrack({ tracks, currentId: 'b', history: ['a'], currentTime: 1, shuffle: false });
  assert.deepEqual(r, { action: 'play', id: 'a', history: [] });
  r = previousTrack({ tracks, currentId: 'b', history: [], currentTime: 1, shuffle: false });
  assert.equal(r.id, 'a');
  r = previousTrack({ tracks, currentId: 'a', history: [], currentTime: 1, shuffle: false });
  assert.equal(r.id, 'c'); // wraps to the last track
});

test('IndexedDB helpers: safe to import in node, reject without a browser', async () => {
  await assert.rejects(() => openMusicDb(), /IndexedDB is not available/);
  await assert.rejects(() => saveFileBlob('x', new Blob(['x'])), /IndexedDB is not available/);
});

test('loadLibrary/saveLibrary: null/false in node (no window)', async () => {
  const { loadLibrary, saveLibrary } = await import('../lib/music/library.js');
  assert.equal(loadLibrary(), null);
  assert.equal(saveLibrary([]), false);
});

// --- the page itself: static behaviour guards --------------------------------
// These pin the PWA background-play contract in the source, since a headless
// probe cannot lock a phone: Media Session handlers registered, position
// state updated, and the visibilitychange handler never pauses audio.
// Media Session lives in the shared playback engine now (Dec 4, 2026 —
// the page + the radio play through one engine), so the handler guards
// read the engine source and the page guard pins the wiring.
function pageSrc() {
  return readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
}

function engineSrc() {
  return readFileSync(new URL('../lib/music/playback.js', import.meta.url), 'utf8');
}

test('page: Media Session handlers for every lock-screen control', () => {
  const src = engineSrc();
  for (const action of ['play', 'pause', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto', 'stop']) {
    assert.ok(src.includes(`setActionHandler('${action}'`), `missing Media Session handler: ${action}`);
  }
  assert.ok(src.includes('setPositionState'), 'missing Media Session position state');
  assert.ok(src.includes('new MediaMetadata'), 'missing Media Session metadata');
  // The page plays through the engine (not its own audio element) and
  // wires the lock-screen next/previous back to its queue.
  const page = pageSrc();
  assert.ok(page.includes('createPlaybackEngine'), 'page does not play through the shared engine');
  assert.ok(page.includes('onNext'), 'page does not wire Media Session next to its queue');
  assert.ok(page.includes('onPrev'), 'page does not wire Media Session previous to its queue');
});

test('page: never auto-pauses when hidden — visibilitychange only updates status', () => {
  const src = pageSrc();
  assert.ok(src.includes("document.addEventListener('visibilitychange'"), 'missing visibilitychange listener');
  const handlerStart = src.indexOf("document.addEventListener('visibilitychange'");
  const handlerSlice = src.slice(handlerStart, handlerStart + 800);
  assert.ok(!handlerSlice.includes('pause('), 'visibilitychange handler pauses audio — background play would die');
  assert.ok(handlerSlice.includes('NEVER auto-pause'), 'visibilitychange handler must carry the never-pause note');
});

test('page: a track that fails from every source is not "Now playing"', () => {
  const src = pageSrc();
  const errStart = src.indexOf('onError: (message) =>');
  assert.ok(errStart > -1, 'page has no engine onError handler');
  const errSlice = src.slice(errStart, errStart + 400);
  assert.ok(errSlice.includes('setCurrentId(null)'), 'onError must clear the current track — otherwise the failed row keeps claiming "Now playing"');
  assert.ok(errSlice.includes('setPlaying(false)'), 'onError must stop the playing state');
});

test('page: the sticky player clears the global radio dock (no overlap)', () => {
  const src = pageSrc();
  // The dock is fixed at the viewport bottom (~92px tall in its
  // collapsed state: transport strip + bar); the player sticks 104px
  // up so its bottom edge sits 12px above the dock, plus the iPhone
  // safe-area inset the dock also grows by. The bottom margin must
  // match the sticky offset exactly — otherwise the sticky rule lifts
  // the player above its flow position at scroll-bottom and it covers
  // the queue content above the footer spacer.
  assert.ok(src.includes('.mu-player{position:sticky;bottom:calc(104px + env(safe-area-inset-bottom, 0px))'), 'player must sit above the radio dock, not under it');
  assert.ok(src.includes('margin:18px auto calc(104px + env(safe-area-inset-bottom, 0px))'), 'player bottom margin must match its sticky offset, or it lifts and covers the queue');
});

test('page: persists library + file blobs, never injects its own manifest', () => {
  const src = pageSrc();
  assert.ok(src.includes('loadLibrary()'), 'page does not load the library from localStorage');
  assert.ok(src.includes('saveLibrary('), 'page does not save the library to localStorage');
  assert.ok(src.includes('loadAllFileBlobs()'), 'page does not restore file blobs from IndexedDB');
  assert.ok(src.includes('saveFileBlob('), 'page does not store file blobs in IndexedDB');
  assert.ok(!src.includes("rel='manifest'"), 'page must not inject its own manifest — the site manifest already exists');
  // The page owns no audio element any more — the engine creates it
  // (playsInline for iOS), so the guard reads the engine source.
  assert.ok(engineSrc().includes('playsInline'), 'engine audio must be playsInline for iOS');
});

// --- duplicates (Merlin, Dec 4 ~03:05) --------------------------------------
// A track already in the library is skipped, never added twice — on
// import, on sync, and on add. Same service identity (bucket path,
// Drive / OneDrive / Dropbox file id, YouTube id, direct URL) OR the
// same title + artist (case-insensitive, punctuation-normalized).

test('isDuplicateTrack: same title+artist is a duplicate', () => {
  const existing = [makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify' })];
  assert.equal(isDuplicateTrack(makeTrack({ title: 'get lucky', artist: 'daft punk', source: 'youtube' }), existing), true);
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Dreams', artist: 'Fleetwood Mac', source: 'spotify' }), existing), false);
});

test('isDuplicateTrack: punctuation is normalized (Daft Punk — Get Lucky)', () => {
  const existing = [makeTrack({ title: 'Get Lucky!', artist: 'Daft Punk', source: 'spotify' })];
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify' }), existing), true);
});

test('isDuplicateTrack: same bucket path / YouTube id / URL is a duplicate', () => {
  const existing = [
    makeTrack({ title: 'A', artist: 'B', source: 'file', storagePath: 'u/t1.mp3' }),
    makeTrack({ title: 'C', artist: 'D', source: 'youtube', ytId: 'abc12345678' }),
    makeTrack({ title: 'E', artist: 'F', source: 'url', url: 'https://x/e.mp3' }),
  ];
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Other', artist: 'Song', source: 'file', storagePath: 'u/t1.mp3' }), existing), true);
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Other', artist: 'Song', source: 'youtube', ytId: 'abc12345678' }), existing), true);
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Other', artist: 'Song', source: 'url', url: 'https://x/e.mp3' }), existing), true);
  assert.equal(isDuplicateTrack(makeTrack({ title: 'Other', artist: 'Song', source: 'file', storagePath: 'u/t2.mp3' }), existing), false);
});

test('isDuplicateTrack: a different song by the same artist is not a duplicate', () => {
  const existing = [makeTrack({ title: 'Get Lucky', artist: 'Daft Punk', source: 'spotify' })];
  assert.equal(isDuplicateTrack(makeTrack({ title: 'One More Time', artist: 'Daft Punk', source: 'spotify' }), existing), false);
});

test('isDuplicateTrack: empty library is never a duplicate', () => {
  assert.equal(isDuplicateTrack(makeTrack({ title: 'A', artist: 'B', source: 'spotify' }), []), false);
  assert.equal(isDuplicateTrack(null, []), false);
});

test('serialize/deserialize round-trips the drive file ids', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'file', driveFileId: 'd-1', oneDriveFileId: 'o-1', dropboxFileId: 'b-1' });
  const out = deserializeLibrary(serializeLibrary([t]));
  assert.equal(out[0].driveFileId, 'd-1');
  assert.equal(out[0].oneDriveFileId, 'o-1');
  assert.equal(out[0].dropboxFileId, 'b-1');
});

test('deserialize drops a drive id with whitespace (never trusted)', () => {
  const out = deserializeLibrary([{ id: 't1', title: 'A', artist: 'B', source: 'file', driveFileId: 'a b' }]);
  assert.equal(out[0].driveFileId, '');
});
