// Eternal Flame galaxy video (Merlin Dec 28 2026): ONE load
// instance, copies share — both twin hearths (ground + crown
// Floor 99). Evening order: the ACTUAL mechanism that rises
// (centre orb, portal arch, both gyro rings) wears the galaxy
// wrap and the flat backdrop disc behind the flame is REMOVED.
// HUB letters plate keeps the galaxy; downward base wrap
// untouched; golden fallback until the video can play.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ETERNAL_FLAME_GALAXY_VIDEO_SRC,
  ETERNAL_FLAME_GALAXY_VIDEO_ASPECT,
  ETERNAL_FLAME_GALAXY_HEARTHS,
  ETERNAL_FLAME_GALAXY_MECHANISM,
  ETERNAL_FLAME_GALAXY_PLATE,
  galaxyCoverUv,
  scaleGalaxyMechanismUvs,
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
  assert.ok(galaxy.includes('galaxyRefs += 1'));
  assert.ok(galaxy.includes('galaxyVideo.pause()'));
  assert.ok(galaxy.includes("video.addEventListener('canplay'"));
  assert.ok(galaxy.includes("video.addEventListener('error'"));
  assert.ok(galaxy.includes('galaxyReady && !galaxyFailed ? galaxyTex : null'));
});

test('rising mechanism wears the galaxy; flat disc removed', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  const lib = read('lib/skyscraper/eternal-flame-galaxy.js');
  assert.equal(count(flame, /useEternalFlameGalaxyTexture\(\)/g), 1);
  // orb + arch + both gyro rings + letters plate
  assert.equal(count(flame, /map=\{galaxyTex\}/g), 5, 'mechanism x4 + letters plate');
  assert.equal(count(flame, /emissiveMap=\{galaxyTex\}/g), 4, 'mechanism emissive');
  assert.equal(count(flame, /scaleGalaxyMechanismUvs\(g, (ORB|ARCH|GYRO|GYRO2)_PART\)/g), 4);
  // The flat disc is gone: no disc geometry, mesh or law.
  assert.ok(!flame.includes('CircleGeometry'), 'no flat disc geometry');
  assert.ok(!flame.includes('GALAXY_DISC') && !lib.includes('GALAXY_DISC'),
    'disc law removed');
  assert.ok(!flame.includes('galaxyDiscGeo'));
  assert.ok(!flame.includes('useVideoTexture'));
  assert.ok(!flame.includes('galaxy-nebula-loop'), 'src lives only in the lib');
  assert.ok(!flame.includes("createElement('video')"));
  // Golden fallback on mechanism + plate until the video plays.
  assert.equal(count(flame, /key="golden" map=\{tex\}/g), 4, 'golden mechanism fallback');
  assert.ok(flame.includes('map={tex} transparent opacity={0.35}'),
    'golden letters plate fallback kept');
  // Mechanism is the riseT group.
  assert.ok(flame.includes('riseT)) * 7.5'), 'rising group intact');
});

test('mechanism repeats: orb one frame, rings at ring-law density, integer seams', () => {
  assert.deepEqual(ETERNAL_FLAME_GALAXY_MECHANISM.map((p) => p.name),
    ['orb', 'arch', 'gyro', 'gyro2']);
  assert.deepEqual(ETERNAL_FLAME_GALAXY_MECHANISM.map((p) => p.repeat),
    [[1, 1], [3, 1], [4, 1], [5, 1]]);
  for (const part of ETERNAL_FLAME_GALAXY_MECHANISM) {
    assert.ok(Number.isInteger(part.repeat[0]) && Number.isInteger(part.repeat[1]),
      `${part.name} integer repeats: mirrored seam meets itself`);
  }
  // UV scaler: exact, idempotent, null-safe.
  const uv = {
    count: 2,
    vals: [[0, 0], [1, 1]],
    getX(i) { return this.vals[i][0]; },
    getY(i) { return this.vals[i][1]; },
    setXY(i, x, y) { this.vals[i] = [x, y]; },
  };
  const geo = { attributes: { uv }, userData: {} };
  scaleGalaxyMechanismUvs(geo, ETERNAL_FLAME_GALAXY_MECHANISM[2]);
  assert.deepEqual(uv.vals, [[0, 0], [4, 1]]);
  scaleGalaxyMechanismUvs(geo, ETERNAL_FLAME_GALAXY_MECHANISM[2]);
  assert.deepEqual(uv.vals, [[0, 0], [4, 1]], 'idempotent');
  assert.equal(scaleGalaxyMechanismUvs(null, null), null);
});

test('downward base wrap untouched; plate cover-crop fills without stretch', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  assert.ok(flame.includes('<EternalFlameBase />'), 'base wrap still mounted');
  assert.ok(flame.includes('<sphereGeometry args={[1.5, 32, 32]}'), 'centre orb');
  assert.ok(flame.includes('<torusGeometry args={[2.9, 0.17, 12, 64]}'), 'gyro ring');
  assert.ok(flame.includes('<torusGeometry args={[3.5, 0.09, 10, 64]}'), 'second ring');
  assert.equal(count(flame, /<Sparkles /g), 2);
  const plateAspect = ETERNAL_FLAME_GALAXY_PLATE.width / ETERNAL_FLAME_GALAXY_PLATE.height;
  const plate = galaxyCoverUv(plateAspect);
  assert.equal(plate.repeatX, 1);
  assert.ok(Math.abs(plate.repeatY - ETERNAL_FLAME_GALAXY_VIDEO_ASPECT / plateAspect) < 1e-12);
  assert.ok(Math.abs(plate.offsetY - (1 - plate.repeatY) / 2) < 1e-12);
  assert.deepEqual(galaxyCoverUv(0), { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 });
});
