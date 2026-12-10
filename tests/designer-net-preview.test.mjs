// tests/designer-net-preview.test.mjs — designer page net preview (Dec 10, 2026).
// The designer page told creators "your markup is what you earn on every
// sale" and showed the FULL markup as earnings — overstating it, because the
// credited net is markup minus the Stripe fee share minus the $1.00 platform
// fee. The fix: Creator-Studio wording ("net of the Stripe fee and a $1.00
// platform fee") plus an ESTIMATED net figure (no card charge exists yet at
// publish time, so the fee is estimated from Stripe's standard rate; the
// credited net always comes from the real charge fee at sale time).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { estimateCreatorNetCents } from '../lib/store/custom-products.js';

const page = readFileSync(new URL('../app/store/custom/page.jsx', import.meta.url), 'utf8');

describe('estimateCreatorNetCents (mirrors lib/store/creator-payouts.js)', () => {
  it('worked example: $10 markup on a $105 hoodie nets ~$8.68', () => {
    const r = estimateCreatorNetCents({ markupCents: 1000, totalCents: 10500 });
    assert.equal(r.stripeFeeShareCents, 32); // fee ~$3.35, share ~$0.32
    assert.equal(r.platformFeeCents, 100);
    assert.equal(r.netCents, 868);
  });
  it('zero markup nets zero', () => {
    assert.equal(estimateCreatorNetCents({ markupCents: 0, totalCents: 9500 }).netCents, 0);
  });
  it('net never goes below zero (fees can eat a tiny markup)', () => {
    const r = estimateCreatorNetCents({ markupCents: 50, totalCents: 9550 });
    assert.ok(r.netCents >= 0);
  });
  it('full-markup total attributes the whole fee, then the $1 fee', () => {
    const r = estimateCreatorNetCents({ markupCents: 9500, totalCents: 9500 });
    assert.equal(r.stripeFeeShareCents, Math.round(9500 * 0.029) + 30);
    assert.equal(r.netCents, 9500 - r.stripeFeeShareCents - 100);
  });
});

describe('designer page copy', () => {
  it('no longer states the full markup as earnings', () => {
    assert.ok(!page.includes('You earn CA${centsToCadString(markupCents)} per sale.'));
    assert.ok(!page.includes('Your markup is what you earn on every sale.'));
    assert.ok(!page.includes("you earn CA${result.markupCad ?? '0.00'} on every sale."));
  });
  it('uses the Creator-Studio disclosure wording', () => {
    assert.ok(page.includes('net of the Stripe fee and a $1.00 platform fee'));
  });
  it('shows the estimated net, labelled as an estimate', () => {
    assert.ok(page.includes('You earn about CA$'));
    assert.ok(page.includes('estimated'));
  });
});
