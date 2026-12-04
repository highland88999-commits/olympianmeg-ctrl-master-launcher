// tests/radio-music.test.mjs — the radio on the /music system (node, no browser).
// Run: node --test tests/radio-music.test.mjs (from the repo root).
// Pins the radio rewire (Merlin, Dec 4 ~03:31): the radio plays from the
// same system as /music — the same library, the same source resolver
// (paid first, then free, no prompt), the same playback engine. The
// house station converts to /music tracks at the queue boundary; the
// second source is the listener's own /music library ("My Music"); the
// retired "My Spotify" radio source normalizes to it. The Spotify
// callback for /music lands back on /music, under distinct param names
// the radio's finish effect ignores.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATION,
  STATION_TRACKS,
  buildQueue,
  stationTrackToMusicTrack,
  queueTrackLabel,
} from '../lib/radio/station.js';
import {
  SOURCES,
  SOURCE_LABELS,
  isValidSource,
  normalizeSource,
  redirectUriForMusic,
  buildMusicCallbackBackUrl,
} from '../lib/radio/spotify-auth.js';
import { resolveTrackSources } from '../lib/music/sources.js';

test('the station converts to /music tracks, lossless', () => {
  // The queue (not the raw album order) opens with The Grid first
  // (Merlin's order); the raw album starts with Overture.
  const first = buildQueue(false, null)[0];
  assert.equal(first.title, 'The Grid');
  const converted = stationTrackToMusicTrack(first);
  assert.equal(converted.id, `station:${first.uri.split(':')[2]}`);
  assert.equal(converted.title, 'The Grid');
  assert.equal(converted.source, 'station');
  assert.equal(converted.spotifyUri, first.uri);
  assert.equal(converted.spotifyId, first.uri.split(':')[2]);
  assert.equal(converted.durationMs, first.durationMs);
  // The converted track resolves through the SAME resolver /music uses.
  const out = resolveTrackSources(converted, { spotifyPremium: true });
  assert.equal(out[0].kind, 'paid');
  assert.equal(out[0].service, 'spotify');
  const preview = resolveTrackSources(converted);
  assert.equal(preview[preview.length - 1].kind, 'spotify-embed');
});

test('the station converter keeps the block source (station / vault / module)', () => {
  const station = stationTrackToMusicTrack({ uri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK', title: 'A', artist: 'B', source: 'station' });
  assert.equal(station.source, 'station');
  const vault = stationTrackToMusicTrack({ uri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK', title: 'A', artist: 'B', source: 'vault' });
  assert.equal(vault.source, 'vault');
  const module = stationTrackToMusicTrack({ uri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK', title: 'A', artist: 'B', source: 'module', moduleName: 'NOVA' });
  assert.equal(module.source, 'module');
  assert.equal(module.moduleName, 'NOVA');
});

test('the station converter returns null for a track with no usable URI', () => {
  assert.equal(stationTrackToMusicTrack(null), null);
  assert.equal(stationTrackToMusicTrack({ uri: 'not-a-uri', title: 'A' }), null);
  assert.equal(stationTrackToMusicTrack({ title: 'A' }), null);
});

test('the queue label reads the block for station tracks and the source for library tracks', () => {
  assert.equal(queueTrackLabel(stationTrackToMusicTrack(buildQueue(false, null)[0])), "From Merlin's TRON: Legacy station");
  assert.equal(queueTrackLabel({ source: 'vault', title: 'A' }), 'From the Full Vault playlist');
  assert.equal(queueTrackLabel({ source: 'module', moduleName: 'NOVA', title: 'A' }), 'Contributed by NOVA');
  assert.equal(queueTrackLabel({ source: 'youtube', ytId: 'abc', title: 'A' }), 'YouTube');
  assert.equal(queueTrackLabel({ source: 'file', storagePath: 'u/t.mp3', title: 'A' }), 'Your library');
  assert.equal(queueTrackLabel({ source: 'spotify', title: 'A', previewUrl: 'https://x/p.m4a' }), 'Preview');
  assert.equal(queueTrackLabel(null), '');
});

test('the station still opens with The Grid first, and the album is unchanged', () => {
  assert.equal(buildQueue(false, null)[0].uri, 'spotify:track:2tRWMCijEFsGPDxBgHxHre');
  assert.equal(buildQueue(false, null)[0].title, 'The Grid');
  assert.equal(STATION_TRACKS.length, 22);
  assert.equal(STATION.shortName, 'Tron Legacy Radio');
});

test('the radio sources are Nexus Radio and My Music; My Spotify is legacy', () => {
  assert.equal(SOURCES.NEXUS, 'nexus');
  assert.equal(SOURCES.MY_MUSIC, 'my-music');
  assert.equal(SOURCES.MY_SPOTIFY, 'my-spotify');
  assert.equal(SOURCE_LABELS[SOURCES.NEXUS], 'Nexus Radio');
  assert.equal(SOURCE_LABELS[SOURCES.MY_MUSIC], 'My Music');
  assert.ok(isValidSource('nexus'));
  assert.ok(isValidSource('my-music'));
  assert.ok(isValidSource('my-spotify'), 'the legacy value still validates');
  assert.ok(!isValidSource('vault'));
});

test('the retired My Spotify preference normalizes to My Music', () => {
  assert.equal(normalizeSource('my-spotify'), 'my-music');
  assert.equal(normalizeSource('my-music'), 'my-music');
  assert.equal(normalizeSource('nexus'), 'nexus');
  assert.equal(normalizeSource('bogus'), 'nexus');
  assert.equal(normalizeSource(null), 'nexus');
});

test('the music callback URI points at the music route', () => {
  assert.equal(
    redirectUriForMusic('https://olympusverse.com/'),
    'https://olympusverse.com/api/spotify/callback-music'
  );
  assert.equal(
    redirectUriForMusic('http://localhost:3000'),
    'http://localhost:3000/api/spotify/callback-music'
  );
});

test('the music callback bounces back to /music under distinct param names', () => {
  const back = buildMusicCallbackBackUrl('https://olympusverse.com', { code: 'auth-code', state: 'state-xyz' });
  const u = new URL(back);
  assert.equal(`${u.origin}${u.pathname}`, 'https://olympusverse.com/music');
  assert.equal(u.searchParams.get('music_spotify_code'), 'auth-code');
  assert.equal(u.searchParams.get('music_spotify_state'), 'state-xyz');
  // The radio's finish effect only watches spotify_code — it must NOT see these.
  assert.equal(u.searchParams.get('spotify_code'), null);
  assert.equal(u.searchParams.get('spotify_state'), null);
});

test('the music callback carries errors back to /music, never the home page', () => {
  const denied = new URL(buildMusicCallbackBackUrl('https://olympusverse.com', { error: 'access_denied' }));
  assert.equal(`${denied.origin}${denied.pathname}`, 'https://olympusverse.com/music');
  assert.equal(denied.searchParams.get('music_spotify_error'), 'denied');
  const failed = new URL(buildMusicCallbackBackUrl('https://olympusverse.com', { error: 'server_error' }));
  assert.equal(failed.searchParams.get('music_spotify_error'), 'failed');
  const noCode = new URL(buildMusicCallbackBackUrl('https://olympusverse.com', {}));
  assert.equal(noCode.searchParams.get('music_spotify_error'), 'failed');
});
