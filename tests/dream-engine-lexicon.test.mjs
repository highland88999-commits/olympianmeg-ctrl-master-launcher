import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDream, directDream } from '../lib/dream-engine/parser.js';
import { COVERAGE, lookupWord, searchLexicon } from '../lib/dream-engine/lexicon/index.js';
import { OBJECT_TYPES } from '../lib/dream-engine/schema.js';
import { DREAM_WRAPS } from '../lib/dream-engine/wraps.js';
import { arHeightFor, arScaleFor } from '../lib/dream-engine/ar-scale.js';

test('lexicon coverage is real and every archetype renders', () => {
  assert.ok(COVERAGE.words >= 600, `words=${COVERAGE.words}`);
  assert.ok(COVERAGE.translated >= 80);
  assert.ok(COVERAGE.materials >= 35 && COVERAGE.colors >= 50 && COVERAGE.sounds >= 18);
  for (const w of ['castle','dragon','key','house','boat','moon','guitar','waterfall']) {
    const e = lookupWord(w); assert.ok(e, w); assert.ok(OBJECT_TYPES.includes(e.archetype), `${w}->${e.archetype}`);
    assert.ok(e.size.every((v) => v > 0)); assert.ok(e.sound); assert.ok(e.geometry);
  }
  assert.equal(lookupWord('maison').word, 'house');
  assert.equal(lookupWord('dragón').word, 'dragon');
  assert.ok(searchLexicon('cast').some((e) => e.word === 'castle'));
});

test('prompt spawns scene objects with colour, count, size, sky', () => {
  const r = parseDream('a giant red dragon over a crystal castle, three golden keys floating, violet sky');
  assert.ok(r.matched.includes('dragon') && r.matched.includes('castle') && r.matched.includes('key'));
  assert.equal(r.scene.environment.skyColor, '#7c4dff');
  const dragon = r.scene.objects.find((o) => o.label === 'dragon');
  assert.equal(dragon.color, '#c0392b');
  assert.ok(r.scene.objects.filter((o) => o.label === 'key').length >= 3);
  assert.ok(r.scene.objects.every((o) => OBJECT_TYPES.includes(o.type)));
});

test('unknown words are honest, plurals and materials work', () => {
  const r = parseDream('wooden houses and glass mushrooms beside a zorblax');
  assert.ok(r.matched.includes('house') && r.matched.includes('mushroom'));
  assert.ok(r.unknown.includes('zorblax'));
});

test('directing: add, remove, sky, bigger, clear', () => {
  const start = parseDream('a castle and a dragon').scene;
  const added = directDream('add a waterfall', start);
  assert.ok(added.scene.objects.some((o) => o.label === 'waterfall'));
  const removed = directDream('remove the dragon', added.scene);
  assert.ok(!removed.scene.objects.some((o) => o.label === 'dragon'));
  const sky = directDream('make the sky gold', removed.scene);
  assert.equal(sky.scene.environment.skyColor, '#c9a227');
  const big = directDream('bigger', sky.scene);
  assert.ok(big.scene.objects[0].scale[0] > sky.scene.objects[0].scale[0]);
  assert.equal(directDream('clear', big.scene).scene.objects.length, 0);
});

test('wraps package registered', () => {
  assert.equal(DREAM_WRAPS.length, 12);
  assert.ok(DREAM_WRAPS.every((w) => w.path.startsWith('public/textures/dream-engine/') && !/magenta(?! means)/i.test(w.prompt.replace('no magenta',''))));
});

test('AR objects are true room size, never room-clipping', () => {
  for (const w of ['castle','dragon','crystal','house','mountain','key','candle']) {
    const e = lookupWord(w);
    assert.ok(arHeightFor(e) <= 1.9, `${w} height ${arHeightFor(e)}`);
    assert.ok(arScaleFor(e) < 1, `${w} scale ${arScaleFor(e)}`);
  }
  assert.ok(Math.abs(arHeightFor(lookupWord('candle')) - 1) < 0.01);
});
