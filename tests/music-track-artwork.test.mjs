// tests/music-track-artwork.test.mjs — row art tiles (Merlin, Dec 5
// ~04:04–04:05 CST): video tracks show the video thumbnail, audio-only
// rows show the placeholder graphic — never the initial tile.
//
// Run: node --test tests/music-track-artwork.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
const {
  AUDIO_PLACEHOLDER,
  youTubeThumbnailUrl,
  trackArtwork,
} = await import('../lib/music/track-artwork.js');
const { makeTrack } = await import('../lib/music/library.js');

test('a YouTube track gets its video thumbnail from the video id', () => {
  assert.equal(
    trackArtwork(makeTrack({ title: 'T', artist: 'A', source: 'youtube', ytId: 'dQw4w9WgXcQ' })),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
  );
  assert.equal(
    trackArtwork(makeTrack({ title: 'T', artist: 'A', source: 'ytmusic', ytId: 'abc123' })),
    'https://i.ytimg.com/vi/abc123/hqdefault.jpg',
  );
});

test('hqdefault is the safe size (maxresdefault does not exist for every video)', () => {
  assert.equal(youTubeThumbnailUrl('dQw4w9WgXcQ'), 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  assert.equal(youTubeThumbnailUrl(''), null);
  assert.equal(youTubeThumbnailUrl(null), null);
});

test('a stored thumbnail wins when a track carries one', () => {
  const t = makeTrack({ title: 'T', artist: 'A', source: 'youtube', ytId: 'dQw4w9WgXcQ' });
  t.thumbnail = 'https://example.com/custom.jpg';
  assert.equal(trackArtwork(t), 'https://example.com/custom.jpg');
});

test('audio-only, local, direct and paid tracks get the placeholder — never initials', () => {
  for (const source of ['file', 'url', 'spotify', 'apple', 'soundcloud', 'drive']) {
    assert.equal(
      trackArtwork(makeTrack({ title: 'T', artist: 'A', source, ytId: '' })),
      AUDIO_PLACEHOLDER,
      source,
    );
  }
});

test('a YouTube track with no video id falls back to the placeholder', () => {
  assert.equal(
    trackArtwork(makeTrack({ title: 'T', artist: 'A', source: 'youtube', ytId: '' })),
    AUDIO_PLACEHOLDER,
  );
  assert.equal(trackArtwork(null), AUDIO_PLACEHOLDER);
  assert.equal(trackArtwork(undefined), AUDIO_PLACEHOLDER);
});

test('the placeholder lives where row artwork lives', () => {
  assert.equal(AUDIO_PLACEHOLDER, '/images/music/audio-placeholder.webp');
});
