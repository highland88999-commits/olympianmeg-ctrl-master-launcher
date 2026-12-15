// tests/wallet-currencies.test.mjs
// Wallet zero-balance regression (Merlin, Dec 15, 2026): /wallet
// showed $0.00 while the backpack header showed 90 gold / 18 aether
// because the wallet never read those ledgers. The tile builder must
// show every currency, show real zeros, and never fake a zero for a
// source that was not read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currencyTiles, fmtCents, fmtCount } from '../lib/wallet/currencies.js';

test('all seven currencies render, in order', () => {
  const tiles = currencyTiles({});
  assert.deepEqual(tiles.map((t) => t.id),
    ['usd', 'cad', 'gold', 'aether', 'souls', 'bars', 'e2']);
});

test("Merlin's balances show as read, not zero", () => {
  const tiles = Object.fromEntries(currencyTiles({
    usdCents: 0, cadCents: 0, gold: 90, aether: 18, souls: 0,
    bars: null, e2Gold: 100, e2Aether: 0,
  }).map((t) => [t.id, t.value]));
  assert.equal(tiles.usd, '$0.00');
  assert.equal(tiles.cad, '$0.00');
  assert.equal(tiles.gold, '90');
  assert.equal(tiles.aether, '18');
  assert.equal(tiles.souls, '0');
  assert.equal(tiles.bars, null); // unread source: —, never fake 0
  assert.equal(tiles.e2, '100 gold · 0 aether');
});

test('unread sources are null, real zeros are zero', () => {
  assert.equal(fmtCents(null), null);
  assert.equal(fmtCents(undefined), null);
  assert.equal(fmtCents(0), '$0.00');
  assert.equal(fmtCents(123456), '$1234.56');
  assert.equal(fmtCount(null), null);
  assert.equal(fmtCount(0), '0');
  assert.equal(fmtCount(1234567), '1,234,567');
});

test('aether carries no dollar conversion language', () => {
  const aether = currencyTiles({}).find((t) => t.id === 'aether');
  assert.ok(!/\$|USD|dollar/i.test(aether.note));
  const gold = currencyTiles({}).find((t) => t.id === 'gold');
  assert.match(gold.note, /in-game/i);
});
