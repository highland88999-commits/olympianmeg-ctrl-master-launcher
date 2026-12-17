// tests/affiliates-repair.test.mjs — Dec 16 dead-button repair guards.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isMissingAffiliateTable, bindOutcome, computeAffiliateCommission } from '../lib/affiliates.js';
import { isAffiliateOwner, AFF_OWNER_EMAILS } from '../lib/affiliates/server.js';
import { AFFILIATE_WRAPS, affiliateWrap, wrapBackground } from '../lib/affiliates/wraps.js';

test('missing-table detection covers PostgREST PGRST205, not just 42P01', () => {
  assert.equal(isMissingAffiliateTable({ code: 'PGRST205' }), true);
  assert.equal(isMissingAffiliateTable({ code: '42P01' }), true);
  assert.equal(isMissingAffiliateTable({ message: "Could not find the table 'public.aff_codes' in the schema cache" }), true);
  assert.equal(isMissingAffiliateTable({ code: '23505', message: 'duplicate key' }), false);
  assert.equal(isMissingAffiliateTable(null), false);
});

test('bind outcome: clear on success/definitive rejection, keep on transient', () => {
  assert.equal(bindOutcome(200, { ok: true }), 'clear');
  assert.equal(bindOutcome(200, { already: true }), 'clear');
  assert.equal(bindOutcome(400, { ok: false }), 'clear'); // self-referral / bad code
  assert.equal(bindOutcome(404, { ok: false }), 'clear'); // unknown code
  assert.equal(bindOutcome(503, { ok: false }), 'keep'); // tables not provisioned yet
  assert.equal(bindOutcome(500, null), 'keep');
});

test('owner gate opens for BOTH of Merlin accounts, nobody else', () => {
  assert.equal(isAffiliateOwner({ email: 'olympiannexus@gmail.com' }), true);
  assert.equal(isAffiliateOwner({ email: 'highland88999@gmail.com' }), true);
  assert.equal(isAffiliateOwner({ email: 'Highland88999@Gmail.com' }), true);
  assert.equal(isAffiliateOwner({ email: 'someone@example.com' }), false);
  assert.equal(isAffiliateOwner({ email: '' }), false);
  assert.equal(isAffiliateOwner(null), false);
  assert.ok(AFF_OWNER_EMAILS.length >= 2);
});

test('commission is 10% of the house cut (tickets 1% of net, store 10%)', () => {
  assert.equal(computeAffiliateCommission({ net_cents: 10000, surface: 'tickets' }).commission_cents, 100);
  assert.equal(computeAffiliateCommission({ net_cents: 10000, surface: 'store' }).commission_cents, 1000);
  assert.equal(computeAffiliateCommission({ net_cents: 10000, surface: 'art' }).commission_cents, 0);
});

test('wrap registry: 9 unique surfaces, fallback backgrounds render', () => {
  assert.equal(AFFILIATE_WRAPS.length, 9);
  assert.equal(new Set(AFFILIATE_WRAPS.map((w) => w.id)).size, 9);
  for (const w of AFFILIATE_WRAPS) {
    assert.ok(w.planned_path.startsWith('public/textures/affiliates/'));
    assert.ok(w.fallback_base && w.prompt && !/magenta/i.test(w.prompt));
  }
  assert.equal(affiliateWrap('become-hero').id, 'become-hero');
  assert.ok(wrapBackground('liability-banner').backgroundImage.includes('liability-banner.jpg'));
  assert.deepEqual(wrapBackground('nope'), {});
});
