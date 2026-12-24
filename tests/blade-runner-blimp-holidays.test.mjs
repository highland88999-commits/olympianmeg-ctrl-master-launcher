// tests/blade-runner-blimp-holidays.test.mjs — Merlin Dec 24 2026:
// wrap the hot air balloon (off-world blimp) + "Happy Holidays".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const world = readFileSync(new URL('../app/blade-runner/world3d.js', import.meta.url), 'utf8');

test('balloon wears the holiday wrap, mirrored every edge, glowing', () => {
  assert.match(world, /BLIMP_WRAP_ID = 'photo-function-wrap'/);
  assert.match(world, /texturePath\(BLIMP_WRAP_ID\)/);
  const blimp = world.slice(world.indexOf('function Blimp'));
  assert.match(blimp, /MirroredRepeatWrapping/);
  assert.match(blimp, /emissiveMap=\{wrapTex\}/);
  assert.doesNotMatch(blimp.slice(0, 3000), /color="#2a2f38"/);
});

test('wrap graphic exists in catalog and on disk', () => {
  const catalog = readFileSync(new URL('../lib/textures/catalog.js', import.meta.url), 'utf8');
  assert.match(catalog, /"id": "photo-function-wrap"/);
  assert.ok(existsSync(new URL('../public/textures/skyscraper/photo-function-wrap.jpg', import.meta.url)));
});

test('message reads Happy Holidays on both screens', () => {
  assert.match(world, /BLIMP_MESSAGE = 'HAPPY HOLIDAYS'/);
  assert.match(world, /fillText\(BLIMP_MESSAGE/);
  assert.doesNotMatch(world, /OFF-WORLD {2}• {2}BEGIN AGAIN/);
});
