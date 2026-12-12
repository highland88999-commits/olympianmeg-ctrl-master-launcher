// tests/krampus-floor-video.test.mjs — the video round (Merlin, Dec 2
// ~00:46: "1 minute each, looping"; Dec 2 ~02:40: the real blizzard
// floor video joins the round). The krampus intro/portal video was
// rejected as plain/not cinematic and removed; its cinematic remake
// is still owed (deliver in chat for Merlin's verdict, ship by git
// push on his plain-words go-ahead — no substitute video). Until it
// lands, krampus honestly waits: no PORTAL_VIDEO_KEYS entry without
// a file. Shipped truth: hell/fortress pads are the older 10 s portal loops
// (fortress portrait 720x1280); the blizzard floor is 60 s 1280x720.
// The 60 s cinematic remakes (krampus/hell/fortress) remain owed.
// Run: node --test tests/krampus-floor-video.test.mjs (from the repo root).
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const VIDEOS = [
  { rel: 'public/videos/portals/hell.mp4', role: 'Hell floor-portal video', dur: 10, w: 1280, h: 720 },
  { rel: 'public/videos/portals/fortress-of-solitude.mp4', role: 'Fortress floor-portal video', dur: 10, w: 720, h: 1280 },
  { rel: 'public/videos/krampus-blizzard-floor.mp4', role: 'real blizzard floor video', dur: 60, w: 1280, h: 720 },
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

for (const { rel, role, dur: wantDur, w, h } of VIDEOS) {
  test(`${rel} exists, ${wantDur} s, ${w}x${h} h264 (${role})`, () => {
    const abs = path.join(REPO, rel);
    assert.ok(existsSync(abs), `${rel} missing`);
    assert.ok(statSync(abs).size > 100 * 1024, `${rel} suspiciously small`);
    const info = probe(rel);
    const dur = Number(info.format.duration);
    assert.ok(Math.abs(dur - wantDur) <= 1, `${rel} duration ${dur}s, want ~${wantDur}`);
    const video = info.streams.find((s) => s.codec_type === 'video');
    assert.equal(video.codec_name, 'h264', `${rel} codec ${video.codec_name}`);
    assert.equal(video.width, w, `${rel} width ${video.width}`);
    assert.equal(video.height, h, `${rel} height ${video.height}`);
  });
}

test('page.jsx wires the pad + floor videos, loadeddata-gated', () => {
  // The Krampus page plays the three pad videos + the floor video,
  // each swapping in only on loadeddata so a missing/failed file
  // never blacks a pad or the floor.
  const src = readFileSync(path.join(REPO, 'app/krampus/page.jsx'), 'utf8');
  for (const url of ['/videos/portals/hell.mp4', '/videos/portals/fortress-of-solitude.mp4', '/videos/portals/middle-earth.mp4', '/videos/krampus-blizzard-floor.mp4']) {
    assert.ok(src.includes(url), `page.jsx never loads ${url}`);
  }
  assert.ok(src.includes('loadeddata'), 'videos are not loadeddata-gated');
  assert.ok(src.includes('setPadVideoTexture'), 'page never wires pad video faces');
  assert.ok(src.includes('setFloorVideoTexture'), 'page never wires the floor video face');
});

test('krampus portal video honestly waiting (cinematic remake owed)', () => {
  const src = readFileSync(path.join(REPO, 'lib/portal-videos.js'), 'utf8');
  const file = existsSync(path.join(REPO, 'public/videos/portals/krampus.mp4'));
  assert.equal(src.includes(`'krampus',`), file, 'key presence must match file on disk');
  const winter = readFileSync(path.join(REPO, 'lib/fortress/winter-portals.js'), 'utf8');
  assert.ok(winter.includes("'krampus'"), 'winter portal still lists krampus as owed');
});

test('KrampusWorld.jsx uses the floor video and stops scrolling it', () => {
  const src = readFileSync(path.join(REPO, 'components/krampus/KrampusWorld.jsx'), 'utf8');
  assert.ok(src.includes('setFloorVideoTexture'), 'world has no floor-video setter');
  assert.ok(src.includes('if (!floorVideoActive)'), 'world scrolls the offset under the video too');
});
