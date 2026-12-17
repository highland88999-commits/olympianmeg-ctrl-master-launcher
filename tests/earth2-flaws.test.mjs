// tests/earth2-flaws.test.mjs — Dec 17, 2026 Earth 2 footage flaws:
// backpack duplicate stacks (silicon/water/iron/helium split by
// meta.source), ATTACK label clipping, controls behind INFO orb.
// Run: node --test tests/earth2-flaws.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addItem, countItem, emptyBackpackRecord, itemsOfKind, itemsStack,
  mergeStackedItems, removeItem, sanitizeBackpackRecord,
} from '../lib/backpack/backpack.js';
import { materialItemFor } from '../lib/economy/materials.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('backpack: same material from different sources merges into one stack', () => {
  let rec = emptyBackpackRecord();
  rec = addItem(rec, materialItemFor('silicon', 3, 'mars-2-mine'));
  rec = addItem(rec, materialItemFor('silicon', 4, 'mars-2-trade'));
  rec = addItem(rec, materialItemFor('water-ice', 2, 'mars-2-mine'));
  rec = addItem(rec, materialItemFor('water-ice', 5, 'heaven-kill'));
  rec = addItem(rec, materialItemFor('iron-ore', 1, 'medusa-statue-crumble'));
  rec = addItem(rec, materialItemFor('iron-ore', 6, 'mars-2-mine'));
  rec = addItem(rec, materialItemFor('helium', 10, 'jupiter-1-trade'));
  rec = addItem(rec, materialItemFor('helium', 7, 'star-base-collector'));
  const mats = itemsOfKind(rec, 'material');
  assert.equal(mats.length, 4);
  assert.equal(countItem(rec, 'silicon'), 7);
  assert.equal(countItem(rec, 'water-ice'), 7);
  assert.equal(countItem(rec, 'iron-ore'), 7);
  assert.equal(countItem(rec, 'helium'), 17);
});

test('backpack: pre-fix duplicate rows heal on sanitize (display grouping)', () => {
  const legacy = {
    ...emptyBackpackRecord(),
    items: [
      { uid: 'a', id: 'silicon', kind: 'material', name: 'Silicon', qty: 3, meta: { source: 'mars-2-mine' } },
      { uid: 'b', id: 'silicon', kind: 'material', name: 'Silicon', qty: 4, meta: { source: 'heaven-kill' } },
      { uid: 'c', id: 'helium', kind: 'material', name: 'Helium', qty: 2, meta: { source: 'star-base-collector' } },
    ],
  };
  const healed = sanitizeBackpackRecord(legacy);
  assert.equal(healed.items.length, 2);
  assert.equal(healed.items[0].uid, 'a');
  assert.equal(healed.items[0].qty, 7);
  // Spending across what were split rows now works.
  assert.equal(countItem(removeItem(healed, 'silicon', 6), 'silicon'), 1);
});

test('backpack: instances and distinguishing meta never merge', () => {
  const fossil = { id: 'fossil', kind: 'material', name: 'Fossil', qty: 1, meta: { fossil: { id: 'f1' } } };
  const fossil2 = { ...fossil, meta: { fossil: { id: 'f2' } } };
  assert.equal(itemsStack(fossil, fossil2), false);
  assert.equal(mergeStackedItems([fossil, fossil2]).length, 2);
  const a = { id: 'x', kind: 'collectible', name: 'X', qty: 1, meta: { rarity: 'rare', source: 'a' } };
  const b = { id: 'x', kind: 'collectible', name: 'X', qty: 2, meta: { source: 'b', rarity: 'rare' } };
  const c = { id: 'x', kind: 'collectible', name: 'X', qty: 1, meta: { rarity: 'common', source: 'a' } };
  assert.equal(itemsStack(a, b), true); // key order + source ignored
  assert.equal(itemsStack(a, c), false); // rarity still distinguishes
});

test('earth2: controls behind INFO orb, 7s fade, fullscreen top-right', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.match(src, /setTimeout\(\(\) => setInfoHidden\(true\), 7000\)/);
  assert.match(src, /\{!infoHidden && \(<>/);
  assert.match(src, /fn="info"[^>]*right: 76/s);
  assert.match(src, /fn=\{isFullscreen \? 'fullscreen-exit' : 'fullscreen'\}[\s\S]*?right: 12/);
  assert.match(src, /max-h-\[28dvh\]/); // compact, scrolls instead of walling
});

test('attack orb: label alone, sized to fit the circle', () => {
  const src = read('components/combat/AttackOrbCombat.jsx');
  assert.doesNotMatch(src, /◎/);
  assert.match(src, /fontSize: 10, letterSpacing: 0\.5.*>ATTACK</);
  assert.match(src, /fontSize: 8, letterSpacing: 0\.4.*>ATTACK</);
});
