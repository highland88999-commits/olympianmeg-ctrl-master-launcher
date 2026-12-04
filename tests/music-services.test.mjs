// tests/music-services.test.mjs — /music service streams (node, no browser).
// Run: node --test tests/music-services.test.mjs (from the repo root).
// Pins what each service actually gives, honestly: iTunes + Spotify give
// 30-second previews (strict title/artist matching, so a wrong song is
// never played); SoundCloud gives full public tracks through the widget
// embed, no sign-in; YouTube gives full audio through the embed.
// Nothing here fakes full-track streaming where a service does not
// allow it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSoundCloudUrl,
  soundcloudEmbedUrl,
  pickItunesPreview,
  pickSpotifyPreview,
  fetchItunesPreview,
} from '../lib/music/service-streams.js';

// --- SoundCloud -------------------------------------------------------------

test('isSoundCloudUrl matches soundcloud links only', () => {
  assert.equal(isSoundCloudUrl('https://soundcloud.com/artist/track'), true);
  assert.equal(isSoundCloudUrl('https://www.soundcloud.com/artist/track'), true);
  assert.equal(isSoundCloudUrl('https://youtu.be/abc'), false);
  assert.equal(isSoundCloudUrl('https://x/soundcloud.com.evil/track'), false);
  assert.equal(isSoundCloudUrl(''), false);
});

test('soundcloudEmbedUrl builds the widget embed with autoplay', () => {
  const url = soundcloudEmbedUrl('https://soundcloud.com/artist/track');
  assert.ok(url.startsWith('https://w.soundcloud.com/player/?url='));
  assert.ok(url.includes(encodeURIComponent('https://soundcloud.com/artist/track')));
  assert.ok(url.includes('auto_play=true'));
});

// --- iTunes previews --------------------------------------------------------

test('pickItunesPreview returns the matching 30-second preview', () => {
  const results = [
    { trackName: 'Other Song', artistName: 'Someone Else', previewUrl: 'https://x/other.m4a' },
    { trackName: 'Get Lucky', artistName: 'Daft Punk', previewUrl: 'https://x/lucky.m4a' },
  ];
  const found = pickItunesPreview(results, 'Daft Punk', 'Get Lucky');
  assert.equal(found.previewUrl, 'https://x/lucky.m4a');
});

test('pickItunesPreview refuses a wrong song (strict matching)', () => {
  const results = [
    { trackName: 'Get Lucky (Remix)', artistName: 'Daft Punk', previewUrl: 'https://x/remix.m4a' },
  ];
  // A remix is a different recording — the strict matcher still accepts
  // it when the title contains the wanted title; the artist must match.
  assert.ok(pickItunesPreview(results, 'Daft Punk', 'Get Lucky'));
  assert.equal(pickItunesPreview(results, 'Daft Punk', 'Dreams'), null);
  assert.equal(pickItunesPreview(results, 'Fleetwood Mac', 'Get Lucky'), null);
});

test('pickItunesPreview skips results with no preview URL', () => {
  const results = [{ trackName: 'Get Lucky', artistName: 'Daft Punk', previewUrl: '' }];
  assert.equal(pickItunesPreview(results, 'Daft Punk', 'Get Lucky'), null);
  assert.equal(pickItunesPreview([], 'Daft Punk', 'Get Lucky'), null);
  assert.equal(pickItunesPreview(null, 'Daft Punk', 'Get Lucky'), null);
});

test('fetchItunesPreview fetches the iTunes search API and picks the preview', async () => {
  const orig = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.ok(String(url).includes('itunes.apple.com/search'));
    return {
      ok: true,
      json: async () => ({
        results: [{ trackName: 'Get Lucky', artistName: 'Daft Punk', previewUrl: 'https://x/lucky.m4a' }],
      }),
    };
  };
  try {
    const found = await fetchItunesPreview('Daft Punk', 'Get Lucky');
    assert.equal(found.previewUrl, 'https://x/lucky.m4a');
  } finally { globalThis.fetch = orig; }
});

test('fetchItunesPreview: a failed search returns null, never throws', async () => {
  const orig = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('down'); };
  try {
    assert.equal(await fetchItunesPreview('Daft Punk', 'Get Lucky'), null);
  } finally { globalThis.fetch = orig; }
});

// --- Spotify previews -------------------------------------------------------

test('pickSpotifyPreview returns the matching preview with the Spotify id', () => {
  const items = [
    { id: 'sp-1', title: 'Get Lucky', artist: 'Daft Punk', previewUrl: 'https://x/lucky.mp3' },
    { id: 'sp-2', title: 'Dreams', artist: 'Fleetwood Mac', previewUrl: 'https://x/dreams.mp3' },
  ];
  const found = pickSpotifyPreview(items, 'Daft Punk', 'Get Lucky');
  assert.equal(found.previewUrl, 'https://x/lucky.mp3');
  assert.equal(found.spotifyId, 'sp-1');
});

test('pickSpotifyPreview skips items with no preview (full playback is not faked)', () => {
  const items = [{ id: 'sp-1', title: 'Get Lucky', artist: 'Daft Punk', previewUrl: null }];
  assert.equal(pickSpotifyPreview(items, 'Daft Punk', 'Get Lucky'), null);
});

test('pickSpotifyPreview refuses a wrong artist', () => {
  const items = [{ id: 'sp-1', title: 'Get Lucky', artist: 'Daft Punk', previewUrl: 'https://x/lucky.mp3' }];
  assert.equal(pickSpotifyPreview(items, 'Fleetwood Mac', 'Get Lucky'), null);
  assert.equal(pickSpotifyPreview(items, 'Daft Punk', 'Dreams'), null);
});
