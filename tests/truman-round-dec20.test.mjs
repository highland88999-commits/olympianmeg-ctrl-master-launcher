import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clampCameraDistance, treeColliders } from '../lib/truman/camera-collide.js';

const house = [{ minX: 4, maxX: 10, minZ: -3, maxZ: 3 }];

test('camera stops short of a house, never inside it', () => {
  const c = clampCameraDistance({ x: 0, z: 0 }, { x: 12, z: 0 }, house);
  assert.ok(c.x < 4, `camera x ${c.x} inside house`);
  assert.ok(c.dist >= 2.2);
});

test('clear line keeps full distance', () => {
  const c = clampCameraDistance({ x: 0, z: 10 }, { x: 12, z: 10 }, house);
  assert.equal(c.x, 12);
});

test('tree colliders skip hidden slots', () => {
  const cols = treeColliders([{ x: 1, z: 2, s: 1 }, { x: 0, z: 0, s: 0, hidden: true }]);
  assert.equal(cols.length, 1);
  assert.ok(cols[0].maxX > cols[0].minX);
});

test('truman page: single fading pill, orb picker, labelled money, POI minimap', () => {
  const page = fs.readFileSync(new URL('../app/truman/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /setTimeout\(\(\) => setMsgVisible\(false\), 7000\)/);
  assert.match(page, /variant="orb"/);
  assert.match(page, /Town money/);
  assert.match(page, /pois=\{hud\.pois\}/);
  assert.match(page, /left=\{88\}/);
  assert.doesNotMatch(page, /tap E to enter/);
});

test('shared hud: circular labelled minimap, plain JUMP/INTERACT', () => {
  const hud = fs.readFileSync(new URL('../lib/gta/hud.jsx', import.meta.url), 'utf8');
  assert.match(hud, /borderRadius: '50%'/);
  assert.match(hud, /fillText\('YOU'/);
  assert.match(hud, />JUMP</);
  assert.match(hud, />INTERACT</);
});

test('character names never truncate', () => {
  const tok = fs.readFileSync(new URL('../components/characters/CharacterToken.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(tok, /truncate/);
});
