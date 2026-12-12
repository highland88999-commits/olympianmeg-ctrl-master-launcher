// Headless tests: credit economy — Merlin's rule, Dec 11, 2026:
// 20 free creations per user per 6 months, then $2 per 10 creations
// (20 cents each, charged as 4 Aether on the existing rail).
//
// These tests FAIL on the old rule (20 free per calendar month, then
// the per-category Aether cost map) and PASS on the new rule.
import assert from 'node:assert/strict';
import {
  CREATION_PRICE_AETHER, CREATION_PRICE_CENTS, CREATIONS_PER_PRICE_BLOCK,
  costFor, CREDIT_TIERS, tierById,
  FREE_CREATIONS_PER_WINDOW, WINDOW_MONTHS,
  addMonths, windowEndsAt, windowExpired, computeBilling, formatBalance,
} from './economy.js';

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; console.log(`ok - ${name}`); }
  catch (e) { console.error(`FAIL - ${name}\n  ${e.message}`); process.exitCode = 1; }
};

const JAN15 = new Date(2026, 0, 15, 12, 0, 0);
const FEB3 = new Date(2026, 1, 3, 12, 0, 0);
const JUL15 = new Date(2026, 6, 15, 12, 0, 0);
const JUL14 = new Date(2026, 6, 14, 12, 0, 0);
const windowFrom = (d) => d.toISOString();

// --- flat price: $2 per 10 creations (20 cents each = 4 Aether) ---
test('price is $2 per 10 creations: 20 cents each, 4 Aether on the rail', () => {
  assert.equal(CREATION_PRICE_CENTS, 20);
  assert.equal(CREATIONS_PER_PRICE_BLOCK, 10);
  assert.equal(CREATION_PRICE_CENTS * CREATIONS_PER_PRICE_BLOCK, 200); // $2 per 10
  assert.equal(CREATION_PRICE_AETHER, 4);
  assert.equal(CREATION_PRICE_AETHER * CREATIONS_PER_PRICE_BLOCK, 40); // 40 Aether per 10
});
test('costFor is flat: every category costs the same 4 Aether', () => {
  for (const category of ['world', 'weather', 'character', 'creature', 'vehicle', 'object', 'weapon', 'asset_link', 'spaceship', undefined, '']) {
    assert.equal(costFor(category), 4, `costFor(${String(category)})`);
  }
  assert.notEqual(costFor('world'), 500); // the old per-category map is gone
});

// --- tiers (unchanged) ---
test('tiers are server-defined with exact token amounts and cent prices', () => {
  assert.equal(CREDIT_TIERS.length, 2);
  assert.deepEqual(tierById('aether-100'), { id: 'aether-100', tokens: 100, cents: 499, label: '100 Aether', price: '$4.99' });
  assert.equal(tierById('aether-1000').tokens, 1000);
  assert.equal(tierById('aether-1000').cents, 1999);
  assert.equal(tierById('nope'), undefined);
});

// --- window helpers ---
test('WINDOW_MONTHS is 6', () => {
  assert.equal(WINDOW_MONTHS, 6);
});
test('addMonths clamps to the end of the target month', () => {
  assert.equal(addMonths(new Date(2026, 0, 31), 6).toISOString().slice(0, 10), '2026-07-31');
  assert.equal(addMonths(new Date(2026, 7, 31), 6).toISOString().slice(0, 10), '2027-02-28');
});
test('windowEndsAt is 6 months after the window start', () => {
  assert.equal(windowEndsAt(windowFrom(JAN15)).toISOString().slice(0, 10), '2026-07-15');
});
test('windowExpired is true with no start and false inside the window', () => {
  assert.equal(windowExpired(null, JAN15), true);
  assert.equal(windowExpired(undefined, JAN15), true);
  assert.equal(windowExpired('not-a-date', JAN15), true);
  assert.equal(windowExpired(windowFrom(JAN15), FEB3), false);
  assert.equal(windowExpired(windowFrom(JAN15), JUL14), false);
  assert.equal(windowExpired(windowFrom(JAN15), JUL15), true); // ends ON the 6-month mark
});

// --- billing: the 6-month window ---
test('brand-new user gets a free creation and opens a 6-month window starting now', () => {
  const r = computeBilling(null, 4, JAN15);
  assert.equal(r.ok, true);
  assert.equal(r.isFree, true);
  assert.equal(r.cost, 0);
  assert.equal(r.updates.free_used, 1);
  assert.equal(r.updates.free_window_start, JAN15.toISOString());
  assert.equal(r.freeRemaining, FREE_CREATIONS_PER_WINDOW - 1);
  assert.equal(r.windowEndsAt, windowEndsAt(JAN15).toISOString());
});
test('user with free creations left stays free and increments', () => {
  const r = computeBilling({ tokens: 0, free_used: 5, free_window_start: windowFrom(JAN15) }, 4, JAN15);
  assert.equal(r.ok, true);
  assert.equal(r.isFree, true);
  assert.deepEqual(r.updates, { free_used: 6 });
  assert.equal(r.freeRemaining, FREE_CREATIONS_PER_WINDOW - 6);
});
test('20th free creation leaves zero remaining', () => {
  const r = computeBilling({ tokens: 0, free_used: 19, free_window_start: windowFrom(JAN15) }, 4, JAN15);
  assert.equal(r.ok, true);
  assert.equal(r.freeRemaining, 0);
  assert.deepEqual(r.updates, { free_used: 20 });
});
test('a new calendar month does NOT reset the window', () => {
  // Old rule: February reset the 20 even mid-count. New rule: the window
  // opened Jan 15 runs to Jul 15, so Feb 3 is still inside it.
  const r = computeBilling({ tokens: 3, free_used: 20, free_window_start: windowFrom(JAN15) }, 4, FEB3);
  assert.equal(r.ok, false); // allowance used up and only 3 tokens: no free reset in Feb
  assert.equal(r.required, 4);
  assert.equal(r.available, 3);
});
test('exhausted window with enough tokens deducts the flat 4 Aether', () => {
  const r = computeBilling({ tokens: 600, free_used: 20, free_window_start: windowFrom(JAN15) }, 4, FEB3);
  assert.equal(r.ok, true);
  assert.equal(r.isFree, false);
  assert.equal(r.cost, 4);
  assert.deepEqual(r.updates, { tokens: 596 });
  assert.equal(r.tokensRemaining, 596);
});
test('exhausted window with too few tokens returns 402 data', () => {
  const r = computeBilling({ tokens: 3, free_used: 20, free_window_start: windowFrom(JAN15) }, 4, FEB3);
  assert.equal(r.ok, false);
  assert.equal(r.required, 4);
  assert.equal(r.available, 3);
});
test('the window resets 6 months after it started, even mid-count', () => {
  const r = computeBilling({ tokens: 10, free_used: 20, free_window_start: windowFrom(JAN15) }, 4, JUL15);
  assert.equal(r.ok, true);
  assert.equal(r.isFree, true);
  assert.equal(r.updates.free_used, 1);
  assert.equal(r.updates.free_window_start, JUL15.toISOString());
  assert.equal(r.tokensRemaining, 10); // tokens untouched on free creations
});
test('exact balance can pay the exact flat cost', () => {
  const r = computeBilling({ tokens: 4, free_used: 20, free_window_start: windowFrom(JAN15) }, 4, FEB3);
  assert.equal(r.ok, true);
  assert.equal(r.tokensRemaining, 0);
});

// --- misc ---
test('formatBalance renders a readable credit line', () => {
  assert.equal(formatBalance(1000), '1,000 Aether');
  assert.equal(formatBalance(0), '0 Aether');
  assert.equal(formatBalance(undefined), '0 Aether');
});

console.log(`\n${passed} economy tests passed.`);
