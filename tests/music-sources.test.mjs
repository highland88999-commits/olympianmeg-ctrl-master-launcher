// tests/music-sources.test.mjs — /music source selection (node, no browser).
// Run: node --test tests/music-sources.test.mjs (from the repo root).
// Pins the source-selection rule (Merlin, Dec 4 ~03:08): the system
// resolves each track to the optimal source AUTOMATICALLY — paid
// subscription services first, then free ones — with NO prompt. The
// player tries the ordered candidates in turn and falls through on
// failure. The paid slot is WIRED (Dec 4, 2026): Spotify Premium plays
// full tracks through the Web Playback SDK and Apple Music through
// MusicKit, above the free sources; the anonymous Spotify Embed is the
// last resort, after previews, so a track with a Spotify URI never
// goes silent for a listener with no connected account.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTrackSources, sourceWord, SOURCE_PRIORITY, PAID_SERVICES, spotifyIdFromUri } from '../lib/music/sources.js';
import { makeTrack } from '../lib/music/library.js';

test('the priority order is device, owned, direct, paid, youtube-audio, free, preview, spotify-embed', () => {
  assert.deepEqual(SOURCE_PRIORITY, ['device', 'owned', 'direct', 'paid', 'youtube-audio', 'free', 'preview', 'spotify-embed']);
});

test('the paid slot is wired for the services that offer full playback', () => {
  assert.deepEqual(PAID_SERVICES, ['spotify', 'apple', 'ytmusic', 'amazon']);
});

test('a downloaded track resolves to the device first, then its cloud copy', () => {
  const t = { ...makeTrack({ title: 'A', artist: 'B', source: 'file', storagePath: 'u/t.mp3' }), localUrl: 'blob:x' };
  const kinds = resolveTrackSources(t).map((c) => c.kind);
  assert.deepEqual(kinds, ['device', 'owned']);
  assert.equal(resolveTrackSources(t)[1].cloud, 'bucket');
});

test('a cloud-only track resolves to its cloud, nothing local', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'file', storagePath: 'u/t.mp3' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['owned']);
  assert.equal(out[0].cloud, 'bucket');
  assert.equal(out[0].ref, 'u/t.mp3');
});

test('a Drive track resolves to the Drive cloud', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'file', driveFileId: 'd-1' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['owned']);
  assert.equal(out[0].cloud, 'drive');
  assert.equal(out[0].ref, 'd-1');
});

test('a OneDrive / Dropbox track resolves to its own cloud', () => {
  assert.equal(resolveTrackSources(makeTrack({ title: 'A', artist: 'B', source: 'file', oneDriveFileId: 'o-1' }))[0].cloud, 'onedrive');
  assert.equal(resolveTrackSources(makeTrack({ title: 'A', artist: 'B', source: 'file', dropboxFileId: 'b-1' }))[0].cloud, 'dropbox');
});

test('a direct link resolves to a direct candidate', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'url', url: 'https://x/a.mp3' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['direct']);
  assert.equal(out[0].src, 'https://x/a.mp3');
});

test('a YouTube track resolves to attached audio first, then the free embed (needs app open)', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'youtube', url: 'https://youtu.be/abc', ytId: 'abc12345678' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['youtube-audio', 'free']);
  assert.equal(out[0].ytId, 'abc12345678');
  assert.equal(out[1].embed, 'youtube');
  assert.equal(out[1].ytId, 'abc12345678');
});

test('a SoundCloud track resolves to the free embed', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'soundcloud', url: 'https://soundcloud.com/x/a' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['free']);
  assert.equal(out[0].embed, 'soundcloud');
});

test('a preview-only track resolves to the preview, then the embed when it has a Spotify URI', () => {
  const t = { ...makeTrack({ title: 'A', artist: 'B', source: 'spotify' }), previewUrl: 'https://x/preview.m4a' };
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['preview']);
  assert.equal(out[0].src, 'https://x/preview.m4a');
});

test('a track with a Spotify URI always offers the anonymous embed last', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyId: '12ZkaSkfGUpfsKujyiq1YK', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' });
  const out = resolveTrackSources(t);
  assert.deepEqual(out.map((c) => c.kind), ['spotify-embed']);
  assert.equal(out[0].uri, 'spotify:track:12ZkaSkfGUpfsKujyiq1YK');
});

test('a track with a Spotify id but no URI still offers the embed (URI derived)', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyId: '12ZkaSkfGUpfsKujyiq1YK' });
  const out = resolveTrackSources(t);
  assert.equal(out[out.length - 1].kind, 'spotify-embed');
  assert.equal(out[out.length - 1].uri, 'spotify:track:12ZkaSkfGUpfsKujyiq1YK');
});

test('a Premium Spotify track offers the paid SDK candidate before free and preview', () => {
  const t = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyId: '12ZkaSkfGUpfsKujyiq1YK', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' }),
    previewUrl: 'https://x/preview.m4a',
  };
  const out = resolveTrackSources(t, { spotifyPremium: true });
  assert.deepEqual(out.map((c) => c.kind), ['paid', 'preview', 'spotify-embed']);
  assert.equal(out[0].service, 'spotify');
  assert.equal(out[0].uri, 'spotify:track:12ZkaSkfGUpfsKujyiq1YK');
});

test('no paid Spotify candidate without Premium, even with a Spotify URI', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' });
  assert.deepEqual(resolveTrackSources(t, { spotifyPremium: false }).map((c) => c.kind), ['spotify-embed']);
  assert.deepEqual(resolveTrackSources(t).map((c) => c.kind), ['spotify-embed']);
});

test('an Apple Music track offers the paid MusicKit candidate before the preview', () => {
  const t = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'apple', appleMusicId: '1440833098' }),
    previewUrl: 'https://x/preview.m4a',
  };
  const out = resolveTrackSources(t, { appleMusic: true });
  assert.deepEqual(out.map((c) => c.kind), ['paid', 'preview']);
  assert.equal(out[0].service, 'apple');
  assert.equal(out[0].appleId, '1440833098');
});

test('no paid Apple candidate without an authorized Apple Music account', () => {
  const t = makeTrack({ title: 'A', artist: 'B', source: 'apple', appleMusicId: '1440833098' });
  assert.deepEqual(resolveTrackSources(t, { appleMusic: false }).map((c) => c.kind), []);
  assert.deepEqual(resolveTrackSources(t).map((c) => c.kind), []);
});

test('both paid services connected: Spotify first, then Apple, then the preview', () => {
  const t = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'spotify', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK', appleMusicId: '1440833098' }),
    previewUrl: 'https://x/preview.m4a',
  };
  const out = resolveTrackSources(t, { spotifyPremium: true, appleMusic: true });
  assert.deepEqual(out.map((c) => `${c.kind}:${c.service || ''}`), ['paid:spotify', 'paid:apple', 'preview:', 'spotify-embed:']);
});

test('spotifyIdFromUri reads the id from a track URI and nothing else', () => {
  assert.equal(spotifyIdFromUri('spotify:track:12ZkaSkfGUpfsKujyiq1YK'), '12ZkaSkfGUpfsKujyiq1YK');
  assert.equal(spotifyIdFromUri('spotify:album:6r6w0f8sK1e4f9g2h3j4k5l6m'), '');
  assert.equal(spotifyIdFromUri(''), '');
  assert.equal(spotifyIdFromUri(null), '');
});

test('a track with several sources orders them device, owned, youtube-audio, free, preview', () => {
  const t = {
    ...makeTrack({ title: 'A', artist: 'B', source: 'youtube', url: 'https://youtu.be/abc', ytId: 'abc12345678', storagePath: 'u/t.mp3' }),
    localUrl: 'blob:x',
    previewUrl: 'https://x/preview.m4a',
  };
  assert.deepEqual(resolveTrackSources(t).map((c) => c.kind), ['device', 'owned', 'youtube-audio', 'free', 'preview']);
});

test('a track with no audio resolves to nothing (the player says so)', () => {
  assert.deepEqual(resolveTrackSources(makeTrack({ title: 'A', artist: 'B', source: 'spotify' })), []);
  assert.deepEqual(resolveTrackSources(null), []);
});

test('sourceWord names the source in plain words', () => {
  assert.equal(sourceWord({ ...makeTrack({ title: 'A', artist: 'B', source: 'file' }), localUrl: 'blob:x' }), 'On device');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'file', storagePath: 'u/t.mp3' })), 'Your library');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'file', driveFileId: 'd-1' })), 'Google Drive');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'youtube', ytId: 'abc' })), 'YouTube');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'soundcloud', url: 'https://soundcloud.com/x/a' })), 'SoundCloud');
  assert.equal(sourceWord({ ...makeTrack({ title: 'A', artist: 'B', source: 'spotify' }), previewUrl: 'https://x/p.m4a' }), 'Preview');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'spotify' })), 'No audio yet');
  assert.equal(sourceWord(makeTrack({ title: 'A', artist: 'B', source: 'station', spotifyUri: 'spotify:track:12ZkaSkfGUpfsKujyiq1YK' })), 'Nexus Radio');
});
