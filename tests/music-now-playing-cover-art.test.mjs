// tests/music-now-playing-cover-art.test.mjs — expanded now-playing tile
// (Merlin, Dec 5 ~20:12–20:13 CST): the song that is PLAYING must show its
// cover art in the tile at the top-left of the expanded now-playing card.
// The tile used to be a plain green square with a note (his word: two
// letters, the initial tile) even for YouTube tracks whose thumbnail
// exists — the list rows already showed thumbnails, the playing tile never
// asked for the art. The approved gunmetal-and-gold placeholder stays the
// fallback only when the track genuinely has no art.
//
// Run: node --test tests/music-now-playing-cover-art.test.mjs (from repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
register(new URL('./test-loader.mjs', import.meta.url));
const {
  AUDIO_PLACEHOLDER,
  trackArtwork,
} = await import('../lib/music/track-artwork.js');
const { makeTrack } = await import('../lib/music/library.js');

const ROOT = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(ROOT, '..', 'app', 'music', 'page.jsx'), 'utf8');

// The expanded player tile: the mu-playerArt div in mu-playerTop.
const tileAt = src.indexOf('mu-playerArt"');
assert.ok(tileAt !== -1, 'mu-playerArt tile exists in page.jsx');
const tileEnd = src.indexOf('</div>', tileAt);
const tile = src.slice(tileAt, tileEnd);

test('a playing YouTube Music track resolves to its thumbnail URL', () => {
  const t = makeTrack({
    title: 'Set Fire to the Rain (Epic Trailer Remix)',
    artist: 'Adele',
    source: 'ytmusic',
    ytId: 'dQw4w9WgXcQ',
  });
  assert.equal(
    trackArtwork(t),
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
  );
});

test('a track with genuinely no art resolves to the approved placeholder, never initials', () => {
  const t = makeTrack({ title: 'Untitled', artist: '', source: 'file', ytId: '' });
  assert.equal(trackArtwork(t), AUDIO_PLACEHOLDER);
  assert.equal(AUDIO_PLACEHOLDER, '/images/music/audio-placeholder.webp');
});

test('the expanded now-playing tile renders the playing track art', () => {
  assert.ok(
    tile.includes('trackArtwork(currentTrack)'),
    'expanded tile asks trackArtwork for the playing track',
  );
  assert.ok(
    tile.includes('<img src={trackArtwork(currentTrack)}'),
    'expanded tile renders an <img> with the playing track art',
  );
});

test('the expanded tile falls back to the approved placeholder when the art cannot load', () => {
  assert.ok(
    tile.includes("img.src = AUDIO_PLACEHOLDER"),
    'expanded tile onError falls back to the approved placeholder',
  );
  assert.ok(
    tile.includes("if (!img.dataset.fb)"),
    'expanded tile fallback fires only once (no error loop)',
  );
});

test('the expanded tile is no longer a bare note/initials tile while a track plays', () => {
  assert.ok(
    !tile.includes('}>♪</div>'),
    'no bare ♪ tile remains in the expanded player',
  );
  assert.ok(
    tile.includes(": '♪'"),
    'the ♪ survives only for the nothing-playing state',
  );
});

test('list-row art rendering is untouched', () => {
  assert.ok(
    src.includes('<img src={trackArtwork(t)}'),
    'list rows still render trackArtwork(t)',
  );
  assert.ok(
    src.includes('<img src={trackArtwork(r)}'),
    'recommendation rows still render trackArtwork(r)',
  );
});
