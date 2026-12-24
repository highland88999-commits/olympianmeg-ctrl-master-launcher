/*
 * NORTHERN LIGHTS wraps + camera tests (Merlin Dec 23 2026:
 * "Wrap this world and fix the camera controls").
 * Run: node --test tests/northern-lights-wraps-camera.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { NORTHERN_LIGHTS_WRAPS } from '../lib/northern-lights/wraps.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const world = read('components/northern-lights/NorthernLightsWorld.jsx');
const page = read('app/northern-lights/page.jsx');
const portal = read('components/fortress/ReturnPortal.jsx');

test('every wrap file exists in public/', () => {
  for (const [key, file] of Object.entries(NORTHERN_LIGHTS_WRAPS)) {
    assert.ok(existsSync(path.join(ROOT, 'public', file)), `${key}: ${file}`);
  }
});

test('world wears wraps mirrored every edge, zero bare flat colours', () => {
  assert.match(world, /MirroredRepeatWrapping/);
  assert.match(world, /wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(world, /wrapT = THREE\.MirroredRepeatWrapping/);
  // No material is created from colour alone.
  assert.doesNotMatch(world, /makeMat\(\{ color:/);
  assert.doesNotMatch(world, /makeBasicMat\(\{ color:/);
  for (const key of Object.keys(NORTHERN_LIGHTS_WRAPS)) {
    assert.ok(
      world.includes(`'${key}'`) || world.includes(`WRAPS.${key}`),
      `wrap ${key} is used`,
    );
  }
});

test('return portal wraps mirrored, zero bare flat colours', () => {
  assert.match(portal, /MirroredRepeatWrapping/);
  assert.doesNotMatch(portal, /MeshStandardMaterial\(\{\s*color:/);
  assert.doesNotMatch(portal, /MeshBasicMaterial\(\{\s*color:/);
});

test('camera: one pointer owns the look, capture + cancel, no tap on leave', () => {
  assert.match(page, /lookPointerRef/);
  assert.match(page, /e\.pointerId !== look\.id/);
  assert.match(page, /setPointerCapture/);
  assert.match(page, /onPointerCancel=\{handlePointerCancel\}/);
  assert.doesNotMatch(page, /onPointerLeave=\{handlePointerUp\}/);
  assert.match(page, /touch-none/);
});

test('camera: eyepiece sits behind the mesh, drag scales with zoom', () => {
  assert.match(page, /telescope\.eye\.x - telescope\.aim\.x \* 0\.45/);
  assert.match(page, /LOOK_SENS \* \(TELESCOPE_FOV \/ WALK_FOV\)/);
});

test('camera: resize observes the container and visual viewport', () => {
  assert.match(page, /ResizeObserver/);
  assert.match(page, /visualViewport/);
});

test('camera: sky travels with the walker on the unbounded plain', () => {
  assert.match(page, /world\.update\(dt, now \/ 1000, walker\.pos\)/);
  assert.match(world, /update\(dt, timeS, focus\)/);
  assert.match(world, /sky\.position\.set\(focus\.x, 0, focus\.z\)/);
  assert.match(world, /ground\.position\.set\(/);
});
