// Tír na nÓg wraps (Merlin, Dec 23 2026: "Wrap this one").
// Every surface catalog-wrapped, mirrored in every edge, zero bare
// flat-colour materials in the scene.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TIR_WRAPS } from '../app/tir-na-nog/wraps.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const scene = fs.readFileSync(path.join(ROOT, 'app/tir-na-nog/world3d.js'), 'utf8');

test('every wrap file exists in public/', () => {
  for (const [key, url] of Object.entries(TIR_WRAPS)) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', url)), `${key}: ${url}`);
  }
});

test('realm wears its own art', () => {
  assert.match(TIR_WRAPS.panel, /tir-na-nog-panel/);
  assert.match(TIR_WRAPS.letter, /tir-na-nog-letter/);
  assert.match(TIR_WRAPS.orbs, /tir-na-nog-orbs/);
});

test('wraps mirrored in every edge, no plain repeat left', () => {
  assert.match(scene, /wrapS = THREE\.MirroredRepeatWrapping/);
  assert.match(scene, /wrapT = THREE\.MirroredRepeatWrapping/);
  assert.doesNotMatch(scene.replaceAll('MirroredRepeatWrapping', ''), /RepeatWrapping/);
});

test('zero bare flat-colour materials in the scene', () => {
  const bare = [...scene.matchAll(/<mesh(?:Standard|Basic)Material(?![^>]*\bmap=)[^>]*>/g)]
    .map((m) => m[0])
    .filter((m) => !m.includes('archMat'));
  assert.deepEqual(bare, []);
});

test('every register wrap is used by the scene', () => {
  for (const key of Object.keys(TIR_WRAPS)) {
    assert.ok(scene.includes(`useWrap('${key}'`), `unused wrap: ${key}`);
  }
});
