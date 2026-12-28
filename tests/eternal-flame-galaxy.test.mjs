// Eternal Flame galaxy area video (Merlin Dec 28 2026): ONE
// load instance, copies share — both twin hearths (ground +
// crown Floor 99), backdrop disc + HUB letters plate. Flame
// itself and the downward base wrap untouched; plain fallback
// until the video can play.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ETERNAL_FLAME_GALAXY_VIDEO_SRC,
  ETERNAL_FLAME_GALAXY_VIDEO_ASPECT,
  ETERNAL_FLAME_GALAXY_HEARTHS,
  ETERNAL_FLAME_GALAXY_DISC,
  ETERNAL_FLAME_GALAXY_PLATE,
  galaxyCoverUv,
} from '../lib/skyscraper/eternal-flame-galaxy.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const count = (s, re) => (s.match(re) || []).length;

test('exactly the twin hearths, shipped video in public/media, phone-sized', () => {
  assert.deepEqual(ETERNAL_FLAME_GALAXY_HEARTHS, ['ground', 'crown']);
  assert.ok(ETERNAL_FLAME_GALAXY_VIDEO_SRC.startsWith('/media/'),
    'real public/media path, never the public/videos symlink store');
  const stat = fs.statSync(new URL(`../public${ETERNAL_FLAME_GALAXY_VIDEO_SRC}`, import.meta.url));
  assert.ok(stat.size > 100_000, 'real clip, not a stub');
  assert.ok(stat.size < 2_000_000,
    `re-encoded under the 3.6 MB source, got ${stat.size}`);
});

test('ONE load instance: single video element, muted loop playsInline, mirrored edges', () => {
  const galaxy = read('app/skyscraper/components/EternalFlameGalaxy.jsx');
  assert.equal(count(galaxy, /document\.createElement\('video'\)/g), 1);
  assert.equal(count(galaxy, /new THREE\.VideoTexture/g), 1);
  assert.equal(count(galaxy, /\.src =/g), 1);
  assert.ok(galaxy.includes('video.muted = true'));
  assert.ok(galaxy.includes('video.loop = true'));
  assert.ok(galaxy.includes('video.playsInline = true'));
  assert.ok(galaxy.includes('tex.wrapS = THREE.MirroredRepeatWrapping'));
  assert.ok(galaxy.includes('tex.wrapT = THREE.MirroredRepeatWrapping'));
  // Ref-counted share: pause when no copy mounted, same element resumes.
  assert.ok(galaxy.includes('galaxyRefs += 1'));
  assert.ok(galaxy.includes('galaxyVideo.pause()'));
  // Null until playable / on failure: plain fallback stands.
  assert.ok(galaxy.includes("video.addEventListener('canplay'"));
  assert.ok(galaxy.includes("video.addEventListener('error'"));
  assert.ok(galaxy.includes('galaxyReady && !galaxyFailed ? galaxyTex : null'));
});

test('both area surfaces wear the shared texture; EternalFlame loads nothing itself', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  assert.equal(count(flame, /useEternalFlameGalaxyTexture\(\)/g), 1);
  assert.equal(count(flame, /map=\{galaxyTex\}/g), 2, 'disc + letters plate');
  assert.ok(!flame.includes('useVideoTexture'));
  assert.ok(!flame.includes('galaxy-nebula-loop'), 'src lives only in the lib');
  assert.ok(!flame.includes("createElement('video')"));
  // Plain fallback on both surfaces.
  assert.ok(flame.includes('ETERNAL_FLAME_GALAXY_DISC.plainColor'));
  assert.ok(flame.includes('map={tex} transparent opacity={0.35}'),
    'golden letters plate fallback kept');
});

test('flame itself and downward base wrap untouched', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  assert.ok(flame.includes('<EternalFlameBase />'), 'base wrap still mounted');
  assert.ok(flame.includes('<sphereGeometry args={[1.5, 32, 32]} />'), 'golden centre orb');
  assert.ok(flame.includes('<torusGeometry args={[2.9, 0.17, 12, 64]} onUpdate='), 'gyro ring');
  assert.ok(flame.includes('<torusGeometry args={[3.5, 0.09, 10, 64]} onUpdate='), 'second ring');
  assert.equal(count(flame, /<Sparkles /g), 2);
  const stage = read('stage.py');
  assert.ok(!stage.includes('EternalFlameBase.jsx'), 'base component not staged');
  assert.ok(!stage.includes('eternal-flame-base.js'), 'base wrap law not staged');
  assert.ok(!stage.includes('Exterior.jsx') && !stage.includes('TowerHall.jsx'),
    'hearth mounts untouched; sharing is inside EternalFlame');
});

test('disc clears floor and letters; cover-crop fills without stretch', () => {
  const { position, radius } = ETERNAL_FLAME_GALAXY_DISC;
  assert.ok(position[1] - radius > 0, 'disc bottom above the floor');
  assert.ok(position[1] + radius > 11.2, 'disc backs the HUB letters');
  assert.ok(position[2] < -2, 'disc behind the gyro rings');
  // Square disc: crop the 16:9 frame sides symmetrically.
  const disc = galaxyCoverUv(1);
  assert.ok(Math.abs(disc.repeatX - 1 / ETERNAL_FLAME_GALAXY_VIDEO_ASPECT) < 1e-12);
  assert.equal(disc.repeatY, 1);
  assert.ok(Math.abs(disc.offsetX - (1 - disc.repeatX) / 2) < 1e-12);
  // Wide letters plate: crop top/bottom symmetrically.
  const plateAspect = ETERNAL_FLAME_GALAXY_PLATE.width / ETERNAL_FLAME_GALAXY_PLATE.height;
  const plate = galaxyCoverUv(plateAspect);
  assert.equal(plate.repeatX, 1);
  assert.ok(Math.abs(plate.repeatY - ETERNAL_FLAME_GALAXY_VIDEO_ASPECT / plateAspect) < 1e-12);
  assert.ok(Math.abs(plate.offsetY - (1 - plate.repeatY) / 2) < 1e-12);
  assert.deepEqual(galaxyCoverUv(0), { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 });
});
