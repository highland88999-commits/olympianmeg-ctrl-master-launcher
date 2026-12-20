import test from 'node:test';
import assert from 'node:assert/strict';
import { currencyTiles } from '../lib/wallet/currencies.js';
import { queueError } from '../lib/wallet/admin-errors.js';
import { WALLET_WRAPS } from '../lib/wallet/wraps.js';
import fs from 'node:fs';

test('two aethers shown separately, never merged', () => {
  const tiles = currencyTiles({ aether: 18, e2Gold: 100, e2Aether: 0 });
  const a = tiles.find((t) => t.id === 'aether');
  const e2 = tiles.find((t) => t.id === 'e2');
  assert.equal(a.value, '18');
  assert.match(a.note, /not bridged/);
  assert.equal(e2.value, '100 gold · 0 aether');
});
test('unread balances dash with reason, never fake zero', () => {
  const tiles = currencyTiles({ gold: null }, { gold: 'Gold ledger could not be read just now.' });
  const g = tiles.find((t) => t.id === 'gold');
  assert.equal(g.value, null);
  assert.match(g.reason, /could not be read/);
});
test('admin queue errors are plain and specific', () => {
  assert.equal(queueError(Object.assign(new Error('x'), { status: 401 })).status, 401);
  assert.match(queueError(Object.assign(new Error('Only Merlin can release payouts.'), { status: 403 })).error, /different account/);
  assert.match(queueError(new Error('relation "wallet_withdrawals" does not exist')).error, /not set up yet/);
  assert.doesNotMatch(queueError(new Error('boom')).error, /Something went wrong/);
});
test('wrap registry covers admin + how-it-works packs', () => {
  assert.equal(WALLET_WRAPS.length, 18);
  assert.equal(new Set(WALLET_WRAPS).size, 18);
});
test('balance sources trace to real tables', () => {
  const route = fs.readFileSync(new URL('../app/api/wallet/route.js', import.meta.url), 'utf8');
  for (const fn of ['getBalance', 'getAetherBalance', 'getSoulBalance', 'loadRefineryRow', 'getOrCreateCreditBalance', 'getOrCreateWallet'])
    assert.ok(route.includes(fn), fn);
  const page = fs.readFileSync(new URL('../app/wallet/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /AbortController/);
  assert.match(page, /Retry/);
  const admin = fs.readFileSync(new URL('../app/wallet/admin/page.jsx', import.meta.url), 'utf8');
  assert.match(admin, /FINTRAC/);
  assert.ok(admin.indexOf('error ?') < admin.indexOf('queue.length === 0'), 'error state before empty state');
});
