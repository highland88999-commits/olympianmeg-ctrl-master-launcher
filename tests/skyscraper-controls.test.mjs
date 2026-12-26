import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { walkStep, WALK_SPEED, BACKPEDAL_FACTOR, normalizeBackMode, DEFAULT_BACK_MODE } from '../lib/skyscraper/movement.js';

test('hold right: heading turns once to the right, runs +X, no spiral', () => {
  let s = { heading: 0, anchorHeading: null, anchorRel: null };
  for (let i = 0; i < 180; i++) s = walkStep(s, { x: 1, y: 0 }, 1 / 60);
  assert.ok(Math.abs(s.heading + Math.PI / 2) < 0.01);
  assert.ok(s.vx > WALK_SPEED * 0.99 && Math.abs(s.vz) < 0.01);
  assert.equal(s.facing, s.heading);
});
test('default stick down turns and runs (Merlin choice)', () => {
  assert.equal(DEFAULT_BACK_MODE, 'turn-run');
  assert.equal(normalizeBackMode(undefined), 'turn-run');
  assert.equal(normalizeBackMode('backpedal'), 'backpedal');
  let s = { heading: 0 };
  for (let i = 0; i < 180; i++) s = walkStep(s, { x: 0, y: -1 }, 1 / 60);
  assert.notEqual(s.mode, 'backpedal');
  assert.ok(s.vz > 0); // running toward +Z, turned around
  assert.ok(Math.abs(Math.abs(s.heading) - Math.PI) < 0.2);
});
test('stick down backpedals slower facing forward when chosen', () => {
  const s = walkStep({ heading: 0.3 }, { x: 0, y: -1 }, 1 / 60, 'backpedal');
  assert.equal(s.mode, 'backpedal');
  assert.equal(s.heading, 0.3);
  assert.equal(s.facing, 0.3);
  assert.ok(Math.abs(s.speed - WALK_SPEED * BACKPEDAL_FACTOR) < 1e-9);
  assert.ok(s.vz > 0, 'moves backward (+Z at yaw 0)');
});
test('diagonal forward turns gradually, not instantly', () => {
  const s = walkStep({ heading: 0 }, { x: 1, y: 1 }, 1 / 60);
  assert.ok(s.heading < 0 && s.heading > -0.1);
  assert.ok(s.vx > 0 && s.vz < 0);
});
test('release resets anchor and velocity', () => {
  const s = walkStep({ heading: 1, anchorHeading: 0, anchorRel: 1 }, { x: 0, y: 0 }, 1 / 60);
  assert.equal(s.mode, 'idle'); assert.equal(s.anchorHeading, null); assert.equal(s.vx, 0);
});
test('picker panel is viewport-safe fixed sheet with close', () => {
  const src = readFileSync(new URL('../components/characters/CharacterPicker.jsx', import.meta.url), 'utf8');
  assert.match(src, /position: 'fixed'/);
  assert.match(src, /calc\(100vw - 168px\)/, 'panel fits between the orb columns, never over buttons');
  assert.match(src, /top: 118/, 'panel clears the top STATS/INFO row');
  assert.match(src, /calc\(100dvh - 238px\)/, 'panel clears the bottom joystick/JUMP row');
  assert.match(src, /Close character selection/);
  assert.match(src, /repeat\(3, minmax\(0, 1fr\)\)/, 'exactly 3 columns (Merlin Dec 26)');
  assert.doesNotMatch(src, /auto-fill/, 'no auto-fill 2-column phone grid');
  assert.match(src, /size=\{36\}/, 'smaller tokens fit between side orbs');
  assert.doesNotMatch(src, /right: 0,\s*\n\s*width: 'min\(330px/);
});
test('skyscraper uses normal backpack with JOIN companions, no Neural panel', () => {
  const page = readFileSync(new URL('../app/skyscraper/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /BackpackHud realm="skyscraper"/);
  assert.match(page, /onDinoSummon=\{joinCompanion\}/);
  assert.match(page, /onDinoRecall=\{dismissCompanion\}/);
  assert.doesNotMatch(page, /NEURAL BACKPACK/);
  const hud = readFileSync(new URL('../components/backpack/BackpackHud.jsx', import.meta.url), 'utf8');
  assert.match(hud, /Search backpack/);
  assert.match(hud, /JOIN ·/);
  assert.match(hud, /DISMISS ·/);
});
