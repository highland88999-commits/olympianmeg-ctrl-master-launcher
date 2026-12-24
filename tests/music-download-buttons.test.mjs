// tests/music-download-buttons.test.mjs — per-song + bulk download controls.
// Merlin, Dec 23, 2026: next to each song a download / remove-download
// button, plus download-all / remove-all. Static source guards (the
// handlers need IndexedDB + signed URLs, so node pins the wiring).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app/music/page.jsx', import.meta.url), 'utf8');
const row = src.slice(src.indexOf('function trackRow(t)'), src.indexOf('// One discovery row:'));

test('every library row carries a download or remove-download orb', () => {
  assert.match(row, /cloud && !t\.localUrl/);
  assert.match(row, /Download \$\{t\.title\} to this device/);
  assert.match(row, /onClick=\{\(\) => handleDownload\(t\)\}/);
  assert.match(row, /cloud && t\.localUrl/);
  assert.match(row, /Remove download of \$\{t\.title\} from this device/);
  assert.match(row, /onClick=\{\(\) => handleRemoveDownload\(t\)\}/);
  // Local-only / no-audio rows still show the orb, honestly disabled.
  assert.match(row, /already on this device and has no cloud copy to remove/);
  assert.match(row, /has no downloadable audio file yet/);
});

test('library header carries Download all and Remove all orbs', () => {
  assert.match(src, /ariaLabel=\{`Download all \$\{downloadableCount\} songs not on this device`\}/);
  assert.match(src, /onClick=\{handleDownloadAll\}/);
  assert.match(src, /<OrbLabel>DL ALL<\/OrbLabel>/);
  assert.match(src, /ariaLabel=\{`Remove all \$\{downloadedCloudCount\} downloads from this device`\}/);
  assert.match(src, /onClick=\{handleRemoveAllDownloads\}/);
  assert.match(src, /<OrbLabel>RM ALL<\/OrbLabel>/);
});

test('bulk handlers only touch cloud tracks; local-only files survive', () => {
  assert.match(src, /async function handleDownloadAll\(\)/);
  assert.match(src, /tracksRef\.current\.filter\(\(t\) => isCloudTrack\(t\) && !t\.localUrl\)/);
  assert.match(src, /function handleRemoveAllDownloads\(\)/);
  assert.match(src, /tracksRef\.current\.filter\(\(t\) => isCloudTrack\(t\) && t\.localUrl\)/);
  // Remove-download itself refuses non-cloud tracks.
  assert.match(src, /if \(!track \|\| !isCloudTrack\(track\) \|\| !track\.localUrl\) return false;/);
});

test('double taps are guarded per song and for the bulk run', () => {
  assert.match(src, /downloadingRef\.current\.has\(track\.id\)/);
  assert.match(src, /bulkDownloadRef\.current/);
  assert.match(row, /disabled=\{downloading \|\| bulkDownloadBusy\}/);
});
