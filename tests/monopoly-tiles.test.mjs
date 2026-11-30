// tests/monopoly-tiles.test.mjs — tile graphics mapping for every board space.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD } from '../lib/monopoly/engine.js';
import { tileGraphicKey, tileGraphicLabel, TILE_GRAPHIC_KINDS } from '../lib/monopoly/tile-graphics.js';

test('tile graphics: all 40 spaces map to a known kind', () => {
  assert.equal(BOARD.length, 40);
  for (const s of BOARD) {
    const key = tileGraphicKey(s);
    assert.ok(TILE_GRAPHIC_KINDS.includes(key), `${s.name} -> ${key} is not a known kind`);
    assert.ok(tileGraphicLabel(s).length > 0, `${s.name} has an empty label`);
  }
});

test('tile graphics: every property group reads as a house', () => {
  const groups = new Set();
  for (const s of BOARD) {
    if (s.type === 'property') {
      assert.equal(tileGraphicKey(s), 'house', s.name);
      groups.add(s.group);
    }
  }
  assert.deepEqual([...groups].sort(), ['brown', 'darkblue', 'green', 'lightblue', 'orange', 'pink', 'red', 'yellow']);
});

test('tile graphics: railroads are trains, utilities split bolt/drop', () => {
  for (const s of BOARD) {
    if (s.type === 'railroad') assert.equal(tileGraphicKey(s), 'train', s.name);
    if (s.name === 'Electric Company') assert.equal(tileGraphicKey(s), 'bolt');
    if (s.name === 'Water Works') assert.equal(tileGraphicKey(s), 'drop');
  }
  assert.equal(BOARD.filter((s) => s.type === 'railroad').length, 4);
  assert.equal(BOARD.filter((s) => s.type === 'utility').length, 2);
});

test('tile graphics: cards, tax and corners each get their own graphic', () => {
  const byName = Object.fromEntries(BOARD.map((s) => [s.name, tileGraphicKey(s)]));
  assert.equal(byName['Chance'], 'chance');
  assert.equal(byName['Community Chest'], 'chest');
  assert.equal(byName['Income Tax'], 'tax');
  assert.equal(byName['Luxury Tax'], 'tax');
  assert.equal(byName['Go'], 'go');
  assert.equal(byName['Jail / Just Visiting'], 'jail');
  assert.equal(byName['Free Parking'], 'parking');
  assert.equal(byName['Go To Jail'], 'gotojail');
  assert.equal(BOARD.filter((s) => s.type === 'chance').length, 3);
  assert.equal(BOARD.filter((s) => s.type === 'chest').length, 3);
});

test('tile graphics: unknown / missing space falls back to house, never crashes', () => {
  assert.equal(tileGraphicKey(null), 'house');
  assert.equal(tileGraphicKey(undefined), 'house');
  assert.equal(tileGraphicKey({}), 'house');
  assert.equal(tileGraphicKey({ type: 'mystery' }), 'house');
});
