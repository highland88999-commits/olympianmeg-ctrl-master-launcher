// tests/krampus-floor-video.test.mjs — the video round (Merlin, Dec 2
// ~00:46: "1 minute each, looping"; Dec 2 ~02:40: the real blizzard
// floor video joins the round). Four videos, all 60 s, 1280x720, h264.
// The world plays them muted, so they carry no audio track.
// Run: node --test tests/krampus-floor-video.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const VIDEOS = [
  { rel: 'public/videos/portals/krampus.mp4', role: 'intro + Concourse portal video' },
  { rel: 'public/videos/portals/hell.mp4', role: 'Hell floor-portal video' },
  { rel: 'public/videos/portals/fortress-of-solitude.mp4', role: 'Fortress floor-portal video' },
  { rel: 'public/videos/krampus-blizzard-floor.mp4', role: 'real blizzard floor video' },
];

function probe(rel) {
  const out = execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-show_entries', 'stream=codec_name,width,height,codec_type',
    '-of', 'json',
    path.join(REPO, rel),
  ], { encoding: 'utf8' });
  return JSON.parse(out);
}

for (const { rel, role } of VIDEOS) {
  test(`${rel} exists, 60 s, 1280x720 h264 (${role})`, () => {
    const abs = path.join(REPO, rel);
    assert.ok(existsSync(abs), `${rel} missing`);
    assert.ok(statSync(abs).size > 100 * 1024, `${rel} suspiciously small`);
    const info = probe(rel);
    const dur = Number(info.format.duration);
    assert.ok(dur >= 59 && dur <= 61, `${rel} duration ${dur}s, want ~60`);
    const video = info.streams.find((s) => s.codec_type === 'video');
    assert.equal(video.codec_name, 'h264', `${rel} codec ${video.codec_name}`);
    assert.equal(video.width, 1280, `${rel} width ${video.width}`);
    assert.equal(video.height, 720, `${rel} height ${video.height}`);
  });
}

test('page.jsx wires the pad + floor videos', () => {
  // The Krampus page plays the three pad videos + the floor video.
  // krampus.mp4 itself is the intro / Concourse portal video — it is
  // wired through PORTAL_VIDEO_KEYS (next test), not through the page.
  const src = readFileSync(path.join(REPO, 'app/krampus/page.jsx'), 'utf8');
  for (const url of ['/videos/portals/hell.mp4', '/videos/portals/fortress-of-solitude.mp4', '/videos/portals/middle-earth.mp4', '/videos/krampus-blizzard-floor.mp4']) {
    assert.ok(src.includes(url), `page.jsx never loads ${url}`);
  }
  assert.ok(src.includes('floorVideoTexture'), 'page.jsx never builds floorVideoTexture');
  assert.ok(src.includes('padVideoTextures'), 'page.jsx never builds padVideoTextures');
});

test('portal-videos.js registers krampus (intro + Concourse portal video)', () => {
  const src = readFileSync(path.join(REPO, 'lib/portal-videos.js'), 'utf8');
  assert.ok(src.includes(`'krampus',`), 'PORTAL_VIDEO_KEYS has no krampus entry');
});

test('KrampusWorld.jsx uses the floor video and stops scrolling it', () => {
  const src = readFileSync(path.join(REPO, 'components/krampus/KrampusWorld.jsx'), 'utf8');
  assert.ok(src.includes('opts.floorVideoTexture'), 'world never reads opts.floorVideoTexture');
  assert.ok(src.includes('if (!floorVideoTex)'), 'world scrolls the offset under the video too');
});
