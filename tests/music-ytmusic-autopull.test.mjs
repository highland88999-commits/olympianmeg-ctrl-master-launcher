// tests/music-ytmusic-autopull.test.mjs — the music-push-2 merge pins (node, no browser).
// Run: node --test tests/music-ytmusic-autopull.test.mjs (from the repo root).
// Pins the Dec 4 merge of the ytmusic round's auto-pull into the simplified
// /music page (music-simple tree + ytmusic auto-pull wiring):
// - runYouTubeMusicPull() is defined and runs automatically once per session
//   after sign-in/sync (load effect + SIGNED_IN effect), guarded by the
//   24 h throttle; the row's "Sync now" re-pulls any time.
// - The merged tree keeps the split Google sign-in (google-scopes.js):
//   connectYouTube() requests only youtube.readonly, connectDrive()
//   only drive.file — the combined connectGoogle() is gone (Google
//   refuses both scopes in one request, Dec 4 ~23:11 phone check).
// - The YouTube Music row note mentions BOTH the auto-pull and the
//   Service playlists section.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  pullYouTubeMusicLibrary,
  YT_LAST_SYNC_KEY,
  YT_SYNC_MIN_INTERVAL_MS,
} from '../lib/music/youtube.js';

const pageSrc = fs.readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');

// --- the pull wiring -----------------------------------------------------------

test('runYouTubeMusicPull is defined in app/music/page.jsx', () => {
  assert.ok(pageSrc.includes('async function runYouTubeMusicPull({ manual = false } = {}) {'), 'pull function defined');
  assert.ok(pageSrc.includes("pullYouTubeMusicLibrary(token)"), 'pull calls the YouTube library pull');
  assert.ok(pageSrc.includes('ytMusicPulledRef'), 'once-per-session guard present');
  assert.ok(pageSrc.includes('ytMusicPullingRef'), 'never-two-pulls guard present');
});

test('the auto-pull runs after refreshConnections in BOTH the load effect and the SIGNED_IN effect', () => {
  const call = "if (conn && conn.ytmusic === 'connected') runYouTubeMusicPull();";
  const hits = pageSrc.split(call).length - 1;
  assert.equal(hits, 2, `expected 2 auto-pull call sites, found ${hits}`);
  assert.ok(pageSrc.includes('const conn = await refreshConnections();'), 'refreshConnections return is captured');
});

test('the row has a Sync now button that re-pulls manually', () => {
  assert.ok(pageSrc.includes('runYouTubeMusicPull({ manual: true })'), 'manual pull wired');
  assert.ok(pageSrc.includes('Sync now'), 'Sync now label present');
  assert.ok(pageSrc.includes("ytMusicSyncing ? 'Syncing…' : 'Sync now'"), 'button shows Syncing… while a pull runs');
});

test('the pull imports come from lib/music/youtube.js', () => {
  assert.ok(pageSrc.includes('pullYouTubeMusicLibrary, YT_LAST_SYNC_KEY, YT_SYNC_MIN_INTERVAL_MS'), 'auto-pull names imported');
  assert.equal(typeof pullYouTubeMusicLibrary, 'function');
  assert.equal(YT_SYNC_MIN_INTERVAL_MS, 24 * 60 * 60 * 1000, '24 h throttle');
  assert.equal(YT_LAST_SYNC_KEY, 'olympus:music:ytmusic-last-sync:v1');
});

// --- the split scopes survive the merge ------------------------------------------

test('connectYouTube() / connectDrive() each pass only their own scope (the combined version is gone)', () => {
  assert.ok(!pageSrc.includes('async function connectGoogle()'), 'the combined connectGoogle is gone');
  assert.ok(!pageSrc.includes('GOOGLE_SCOPES'), 'the combined GOOGLE_SCOPES string is gone');
  const yt = pageSrc.indexOf('async function connectYouTube()');
  assert.ok(yt !== -1, 'connectYouTube exists');
  assert.ok(pageSrc.slice(yt, yt + 800).includes('scopes: YOUTUBE_SCOPES'), 'connectYouTube passes YOUTUBE_SCOPES');
  const dr = pageSrc.indexOf('async function connectDrive()');
  assert.ok(dr !== -1, 'connectDrive exists');
  assert.ok(pageSrc.slice(dr, dr + 800).includes('scopes: DRIVE_SCOPES'), 'connectDrive passes DRIVE_SCOPES');
});

// --- the row note mentions both the auto-pull and the playlists section ---------

test('the YouTube Music row note mentions both the auto-pull and the Service playlists section', () => {
  const at = pageSrc.indexOf('const ytMusicNote =');
  assert.ok(at !== -1, 'ytMusicNote exists');
  const window = pageSrc.slice(at, at + 1200);
  assert.ok(window.includes('sync into your library'), 'note mentions the auto-pull sync');
  assert.ok(window.includes('Service playlists'), 'note mentions the playlists section');
});
