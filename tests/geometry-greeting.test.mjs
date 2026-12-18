import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PRIMITIVES, OLYMPUS_OBJECTS, searchObjects, searchCatalog,
  imageGridToCells, orbitPosition, clampPhi, clampRadius,
} from '../lib/geometry-engine/objects.js';
import { GEOMETRY_WRAPS } from '../lib/geometry-engine/wraps.js';
import { GREETING_WRAPS } from '../lib/greeting-globes/wraps.js';

test('every Olympus object archetype is in the library', () => {
  assert.equal(OLYMPUS_OBJECTS.length, 52);
  assert.ok(PRIMITIVES.length >= 14);
  assert.ok(searchObjects('castle').some((o) => o.id === 'castle'));
  assert.ok(searchObjects('torus').length >= 2);
  assert.equal(searchObjects('').length, PRIMITIVES.length + 52);
});

test('catalog search covers every graphic', () => {
  const entries = Array.from({ length: 1241 }, (_, i) => ({ id: `g${i}`, name: `Graphic ${i}`, use: 'wrap', file: `/t/${i}.jpg` }));
  assert.equal(searchCatalog(entries, '', 2000).length, 1241);
  assert.equal(searchCatalog(entries, 'graphic 1240')[0].id, 'g1240');
});

test('upload extrusion: silhouette kept, background dropped, brightness = depth', () => {
  // 3x3: white corners (background), dark centre-left, bright centre
  const px = [];
  for (let i = 0; i < 9; i++) px.push(255, 255, 255, 255);
  px.splice(4 * 4, 4, 255, 0, 0, 255); // centre red
  px.splice(3 * 4, 4, 10, 10, 10, 255); // dark
  const cells = imageGridToCells(new Uint8ClampedArray(px), 3, 3);
  assert.equal(cells.length, 2);
  const red = cells.find((c) => c.r === 255);
  const dark = cells.find((c) => c.r === 10);
  assert.ok(red.depth > dark.depth);
  // transparent pixels drop out
  const alpha = new Uint8ClampedArray([255, 0, 0, 0, 0, 255, 0, 255]);
  assert.equal(imageGridToCells(alpha, 2, 1).length, 1);
  assert.deepEqual(imageGridToCells(null, 0, 0), []);
});

test('orbit math: front, right, clamps', () => {
  const front = orbitPosition(0, Math.PI / 2, 6);
  assert.ok(Math.abs(front.z - 6) < 1e-9 && Math.abs(front.x) < 1e-9);
  const right = orbitPosition(Math.PI / 2, Math.PI / 2, 6);
  assert.ok(right.x > 5.9);
  assert.equal(clampPhi(9), 2.9); assert.equal(clampPhi(-1), 0.25);
  assert.equal(clampRadius(99), 16); assert.equal(clampRadius(0), 2.2);
});

test('geometry page: no auth gate, no window globals, canvas always renders', () => {
  const src = readFileSync(new URL('../app/geometry-engine/page.tsx', import.meta.url), 'utf8');
  assert.ok(!/window\.(createNewGeometry|togglePanel|exportGeometry)\s*[=(]/.test(src));
  assert.ok(!src.includes('from \'@/lib/supabase\''));
  assert.ok(src.includes('data-testid="geometry-stage"'));
  assert.ok(src.includes('imageGridToCells'));
  assert.ok(src.includes("import('@/lib/textures/catalog')"));
  assert.ok(src.includes('MirroredRepeatWrapping'));
});

test('greeting preview renders the actual globe from the draft', () => {
  const src = readFileSync(new URL('../components/greeting-globes/GlobePreview.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('buildSingleGreetingGlobe'));
  assert.ok(src.includes('setPhotoTexture'));
  assert.ok(src.includes('draft.noteText'));
  assert.ok(src.includes('pinchDist'));
  const customizer = readFileSync(new URL('../components/greeting-globes/GreetingGlobeCustomizer.jsx', import.meta.url), 'utf8');
  assert.ok(customizer.includes("key: 'preview'"));
  assert.ok(customizer.includes('<GlobePreview draft={draft} />'));
  const page = readFileSync(new URL('../app/greeting-globes/page.jsx', import.meta.url), 'utf8');
  assert.ok(!page.includes("WebkitTextFillColor: 'transparent'"), 'ghost transparent ink gone');
  assert.ok(page.includes("setCustomSection('preview')"));
});

test('wrap registries complete', () => {
  assert.equal(GEOMETRY_WRAPS.length, 12);
  assert.equal(GREETING_WRAPS.length, 12);
  for (const w of [...GEOMETRY_WRAPS, ...GREETING_WRAPS]) {
    assert.ok(w.planned_path.startsWith('public/textures/'));
    assert.ok(w.prompt.length > 20);
  }
});
