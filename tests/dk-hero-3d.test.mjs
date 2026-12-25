// tests/dk-hero-3d.test.mjs — DK Hero 3D miniature world pins
// (Merlin Dec 25 2026: wrap the world + miniature user character,
// 3D version). Pure law + wiring pins; the phone proves the feel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import {
  DK_WRAPS, WORLD_W, MINIATURE_SIZE,
  worldHeight, toWorldX, toWorldY, heroPose, barrelPose, shipPose,
} from '../lib/dk-hero/world.js';
import { createLevel } from '../app/dk-hero/game.js';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('wrap pack: all five catalog wraps on disk', () => {
  assert.deepEqual(Object.keys(DK_WRAPS).sort(), ['background', 'hero', 'letter', 'orbs', 'panel']);
  for (const file of Object.values(DK_WRAPS)) {
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
});

test('mapping: tower centred, portrait stretches taller, capped', () => {
  const phone = createLevel(1, 390, 844);
  const desk = createLevel(1, 1440, 900);
  assert.equal(toWorldX(phone, 0), -WORLD_W / 2);
  assert.equal(toWorldX(phone, phone.W), WORLD_W / 2);
  assert.ok(worldHeight(phone) > worldHeight(desk));
  assert.ok(worldHeight(phone) <= 24);
  assert.equal(toWorldY(desk, 0), worldHeight(desk) / 2);
  assert.equal(toWorldY(desk, desk.H), -worldHeight(desk) / 2);
});

test('miniature: hero pose faces run direction, climb faces ladder', () => {
  assert.ok(MINIATURE_SIZE.y < 1.2, 'miniature, not full figure');
  const s = createLevel(1, 390, 844);
  let pose = heroPose(s);
  assert.equal(pose.pose, 'idle');
  assert.equal(pose.yaw, Math.PI / 2);
  s.hero.facing = -1;
  s.hero.vx = -120;
  pose = heroPose(s);
  assert.equal(pose.yaw, -Math.PI / 2);
  assert.equal(pose.pose, 'walk');
  s.hero.climb = { ladder: s.ladders[0], feetY: s.ladders[0].bottomY };
  pose = heroPose(s);
  assert.equal(pose.yaw, 0);
  assert.equal(pose.climbing, true);
  s.hero.climb = null;
  s.hero.airborne = true;
  assert.equal(heroPose(s).pose, 'special');
  s.status = 'levelclear';
  assert.equal(heroPose(s).pose, 'win');
  s.status = 'dying';
  assert.equal(heroPose(s).pose, 'hit');
});

test('barrel + ship poses stay inside the tower', () => {
  const s = createLevel(3, 390, 844);
  const bp = barrelPose(s, { x: s.W / 2, y: s.H / 2, r: 14, rot: 1 });
  assert.equal(bp.x, 0);
  assert.ok(bp.r >= 0.16);
  const sp = shipPose(s, 0);
  assert.ok(Math.abs(sp.x) < WORLD_W / 2);
  assert.ok(sp.y > 0, 'ship above centre');
});

test('scene: travelling miniature + every surface wrapped, mirrored', () => {
  const scene = read('components/dk-hero/DkHeroWorld.jsx');
  assert.match(scene, /createTravellingEmbodiment/);
  assert.match(scene, /surface: 'dk-hero'/);
  assert.match(scene, /procSize: \{ \.\.\.MINIATURE_SIZE \}/);
  assert.match(scene, /MirroredRepeatWrapping/);
  assert.match(scene, /emissiveMap: map/);
  // No bare flat-colour mesh material: every MeshStandardMaterial
  // is built by mat() with a wrap map.
  assert.equal((scene.match(/new THREE\.MeshStandardMaterial/g) || []).length, 1);
  assert.match(scene, /native\.visible = !showing/);
});

test('page: 3D world + character orb, canvas renderer gone, board stays', () => {
  const page = read('app/dk-hero/page.jsx');
  assert.match(page, /<DkHeroWorld stateRef=\{stateRef\} timeRef=\{timeRef\} \/>/);
  assert.match(page, /<CharacterPicker/);
  assert.match(page, /surface="dk-hero"/);
  assert.match(page, /olympus:character-pick/);
  assert.doesNotMatch(page, /drawScene|makeStars|<canvas/);
  assert.match(page, /Global leaderboard|LeaderboardPanel/);
  assert.match(page, /rounded-full/);
  assert.ok(!existsSync(new URL('../app/dk-hero/render.js', import.meta.url)), '2D renderer deleted');
});
