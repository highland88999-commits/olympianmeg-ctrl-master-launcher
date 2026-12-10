// Fortress of Solitude: 5 TB tier pricing + the old-$25 guard.
//
// Verifies lib/fortress/tiers.js — the 5 TB tier is $35 CAD/month with NO
// dashboard fallback Price ID, and resolveFiveTbPriceId only ever trusts
// an env Price ID after Stripe itself confirms it charges $35 CAD/month.
// The old $25 Price ID (price_1TbAYBC6BMYhx5j918mHps5L) must never be
// used — these tests pin that, statically and functionally.
// Run: node --test tests/fortress-pricing.test.mjs (from the repo root)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  getTier,
  FIVE_TB_PRICE_CENTS,
  resolveFiveTbPriceId,
} from '../lib/fortress/tiers.js';

const OLD_25_PRICE_ID = 'price_1TbAYBC6BMYhx5j918mHps5L';
const __dirname = dirname(fileURLToPath(import.meta.url));
const tiersSource = readFileSync(join(__dirname, '..', 'lib', 'fortress', 'tiers.js'), 'utf8');
const checkoutSource = readFileSync(join(__dirname, '..', 'app', 'api', 'fortress', 'checkout', 'route.js'), 'utf8');

function fakeStripe({ retrieveResult = null, retrieveError = null, createResult = { id: 'price_dyn_123' }, createError = null } = {}) {
  const calls = { retrieve: [], create: [] };
  return {
    calls,
    prices: {
      async retrieve(id) {
        calls.retrieve.push(id);
        if (retrieveError) throw retrieveError;
        return retrieveResult;
      },
      async create(params) {
        calls.create.push(params);
        if (createError) throw createError;
        return createResult;
      },
    },
  };
}

test('5 TB tier is $35 CAD/month with no fallback Price ID', () => {
  assert.equal(FIVE_TB_PRICE_CENTS, 3500);
  const t = getTier('5tb');
  assert.equal(t.priceLabel, '$35.00 CAD/month');
  assert.equal(t.priceId, null);
  assert.equal(t.bytes, 5_000_000_000_000);
});

test('the old $25 Price ID appears nowhere in the pricing code', () => {
  assert.ok(!tiersSource.includes(OLD_25_PRICE_ID), 'tiers.js must not contain the old $25 Price ID');
  assert.ok(!checkoutSource.includes(OLD_25_PRICE_ID), 'checkout route must not contain the old $25 Price ID');
});

test('checkout resolves 5 TB through the verified resolver, not the raw env value', () => {
  assert.ok(checkoutSource.includes('resolveFiveTbPriceId'), 'checkout must use resolveFiveTbPriceId for 5 TB');
});

test('env Price ID verified at $35 CAD/month is used as-is', async () => {
  const stripe = fakeStripe({
    retrieveResult: { unit_amount: 3500, currency: 'cad', recurring: { interval: 'month' } },
  });
  const out = await resolveFiveTbPriceId(stripe, { FORTRESS_PRICE_5TB: 'price_35_verified' });
  assert.deepEqual(out, { priceId: 'price_35_verified', dynamic: false });
  assert.equal(stripe.calls.retrieve.length, 1);
  assert.equal(stripe.calls.create.length, 0);
});

test('env Price ID at the OLD $25 is rejected — dynamic $35 pricing instead', async () => {
  const stripe = fakeStripe({
    retrieveResult: { unit_amount: 2500, currency: 'cad', recurring: { interval: 'month' } },
    createResult: { id: 'price_dyn_35' },
  });
  const out = await resolveFiveTbPriceId(stripe, { FORTRESS_PRICE_5TB: OLD_25_PRICE_ID });
  assert.deepEqual(out, { priceId: 'price_dyn_35', dynamic: true });
  assert.equal(stripe.calls.retrieve.length, 1);
  assert.equal(stripe.calls.create.length, 1);
  assert.equal(stripe.calls.create[0].unit_amount, 3500);
  assert.equal(stripe.calls.create[0].currency, 'cad');
  assert.equal(stripe.calls.create[0].recurring.interval, 'month');
  assert.equal(stripe.calls.create[0].product_data.name, 'Fortress God');
});

test('env Price ID with the right amount but wrong currency or interval is rejected', async () => {
  const usd = fakeStripe({
    retrieveResult: { unit_amount: 3500, currency: 'usd', recurring: { interval: 'month' } },
  });
  assert.equal((await resolveFiveTbPriceId(usd, { FORTRESS_PRICE_5TB: 'price_x' })).dynamic, true);
  assert.equal(usd.calls.create.length, 1);

  const yearly = fakeStripe({
    retrieveResult: { unit_amount: 3500, currency: 'cad', recurring: { interval: 'year' } },
  });
  assert.equal((await resolveFiveTbPriceId(yearly, { FORTRESS_PRICE_5TB: 'price_x' })).dynamic, true);
  assert.equal(yearly.calls.create.length, 1);
});

test('no env Price ID: dynamic $35 pricing, no retrieve call', async () => {
  const stripe = fakeStripe({ createResult: { id: 'price_dyn_35' } });
  const out = await resolveFiveTbPriceId(stripe, {});
  assert.deepEqual(out, { priceId: 'price_dyn_35', dynamic: true });
  assert.equal(stripe.calls.retrieve.length, 0);
  assert.equal(stripe.calls.create.length, 1);
  assert.equal(stripe.calls.create[0].unit_amount, 3500);
});

test('a retrieve failure falls through to dynamic pricing, never fatal', async () => {
  const stripe = fakeStripe({
    retrieveError: new Error('stripe is down'),
    createResult: { id: 'price_dyn_35' },
  });
  const out = await resolveFiveTbPriceId(stripe, { FORTRESS_PRICE_5TB: 'price_35_verified' });
  assert.deepEqual(out, { priceId: 'price_dyn_35', dynamic: true });
});

test('a prices.create failure throws (caller answers 502)', async () => {
  const stripe = fakeStripe({ createError: new Error('cannot create price') });
  await assert.rejects(() => resolveFiveTbPriceId(stripe, {}), /cannot create price/);
});
