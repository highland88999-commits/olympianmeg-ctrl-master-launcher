// tests/shows-fee.test.mjs
// Merlin's shows ruling (Dec 11, 2026, sweep C3): PERSEPHONE and
// PerSymphony pay 10% to Olympus PLUS the $1 platform fee PLUS the
// transaction (card) fee. These assertions FAIL on the pre-ruling code
// (10% only, no $1) and pass on the new code.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeLedger, ledgerFromTickets } from '../lib/persymphony/tickets.js';
import { splitLedger } from '../lib/persephone/ledger.js';

describe('shows fee — 10% + $1 + transaction fee (Merlin, Dec 11 2026)', () => {
  it('$100 ticket, $3.20 card fee: Olympus $10.68, performer $86.12', async () => {
    const { showsSplit } = await import('../lib/shows/fee.js');
    const s = showsSplit({ grossCents: 10000, stripeFeeCents: 320, transactions: 1 });
    assert.equal(s.netCents, 9680); // gross - card fee
    assert.equal(s.tenPercentCents, 968); // 10% of net
    assert.equal(s.dollarFeeCents, 100); // $1 flat, whole
    assert.equal(s.olympusTakeCents, 1068);
    assert.equal(s.performerNetCents, 8612);
    // Every cent accounted: card fee + Olympus + performer = gross.
    assert.equal(320 + s.olympusTakeCents + s.performerNetCents, 10000);
  });

  it('PerSymphony computeLedger: $20 ticket, 66c fee -> platform 293c, performer 1641c', () => {
    const l = computeLedger({ gross_cents: 2000, stripe_fee_cents: 66 });
    assert.equal(l.net_cents, 1934);
    assert.equal(l.ten_percent_cents, 193);
    assert.equal(l.dollar_fee_cents, 100);
    assert.equal(l.platform_fee_cents, 293); // was 193 before the ruling
    assert.equal(l.performer_share_cents, 1641); // was 1741
  });

  it('the $1 is per transaction, not per ticket (same session = one $1)', () => {
    const same = ledgerFromTickets([
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'valid', stripe_session_id: 'cs_1' },
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'valid', stripe_session_id: 'cs_1' },
    ]);
    assert.equal(same.transactions, 1);
    assert.equal(same.platform_fee_cents, 487); // round(3868*.1)=387 + 100
    assert.equal(same.performer_share_cents, 3381);

    const two = ledgerFromTickets([
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'valid', stripe_session_id: 'cs_1' },
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'valid', stripe_session_id: 'cs_2' },
    ]);
    assert.equal(two.transactions, 2);
    assert.equal(two.platform_fee_cents, 587); // 387 + 2x100
    assert.equal(two.performer_share_cents, 3281);
  });

  it('refunded tickets carry no $1 (their session is excluded)', () => {
    const l = ledgerFromTickets([
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'valid', stripe_session_id: 'cs_1' },
      { amount_cents: 2000, stripe_fee_cents: 66, status: 'refunded', stripe_session_id: 'cs_2' },
    ]);
    assert.equal(l.transactions, 1);
    assert.equal(l.platform_fee_cents, 293);
  });

  it('tiny sale: the $1 stays whole, performer floors at $0', async () => {
    const { showsSplit } = await import('../lib/shows/fee.js');
    const s = showsSplit({ grossCents: 100, stripeFeeCents: 33, transactions: 1 });
    assert.equal(s.netCents, 67);
    assert.equal(s.tenPercentCents, 7);
    assert.equal(s.olympusTakeCents, 107);
    assert.equal(s.performerNetCents, 0);
  });

  it('zero gross (free tickets) carries no dollar fee', () => {
    const l = computeLedger({ gross_cents: 0, stripe_fee_cents: 0 });
    assert.equal(l.platform_fee_cents, 0);
    assert.equal(l.performer_share_cents, 0);
  });

  it('PERSEPHONE splitLedger: 10% of net plus $1 per order', () => {
    // $10,000 tickets, $309 card fees, $2,000 costs, 200 orders.
    const s = splitLedger({
      grossCents: 1_000_000, stripeFeesCents: 30_900, costsCents: 200_000, transactions: 200,
    });
    assert.equal(s.netCents, 769_100);
    assert.equal(s.houseCutCents, 76_910);
    assert.equal(s.platformFeeCents, 20_000);
    assert.equal(s.olympusTakeCents, 96_910);
    assert.equal(s.artistPayoutCents, 672_190);
    assert.equal(s.houseCutCents + s.platformFeeCents + s.artistPayoutCents, s.netCents);
  });

  it('refund reversal is proportional to the refunded share', async () => {
    const { proportionalReversalCents } = await import('../lib/shows/fee.js');
    // Olympus take $10.68 on a $100 charge.
    assert.equal(
      proportionalReversalCents({ amountCents: 1068, refundedCents: 10000, chargeTotalCents: 10000 }),
      1068
    );
    assert.equal(
      proportionalReversalCents({ amountCents: 1068, refundedCents: 5000, chargeTotalCents: 10000 }),
      534
    );
    assert.equal(
      proportionalReversalCents({ amountCents: 1068, refundedCents: 0, chargeTotalCents: 10000 }),
      0
    );
  });

  it('ledger reversal writes one proportional refund row; redelivery is a no-op', async () => {
    const { reverseShowsLedgerTake } = await import('../lib/shows/refund-reversal.js');
    const rows = [];
    const admin = fakeAdmin(rows);
    const args = {
      surface: 'persymphony', sessionId: 'cs_1', eventId: 'evt_1',
      grossCents: 10000, stripeFeeCents: 320,
      refundedCents: 5000, chargeTotalCents: 10000, currency: 'usd',
    };
    const first = await reverseShowsLedgerTake(admin, args);
    assert.equal(first.reversed, true);
    assert.equal(first.platformReversedCents, 534); // half of $10.68
    assert.equal(first.sellerReversedCents, 4306); // half of $86.12
    assert.equal(rows.length, 1);
    assert.equal(rows[0].kind, 'refund');
    assert.equal(rows[0].platform_fee_cents, 534);
    assert.equal(rows[0].reverses_reference, 'cs_1');

    // Same event redelivered: cumulative target already met.
    const again = await reverseShowsLedgerTake(admin, args);
    assert.equal(again.reversed, false);
    assert.equal(rows.length, 1);

    // Second partial refund to full: only the remaining half reverses.
    const rest = await reverseShowsLedgerTake(admin, {
      ...args, eventId: 'evt_2', refundedCents: 10000,
    });
    assert.equal(rest.reversed, true);
    assert.equal(rest.platformReversedCents, 534);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].platform_fee_cents + rows[1].platform_fee_cents, 1068);
  });
});

// Minimal Supabase fake for the unified_ledger table only: supports
// select().eq().eq().eq() (awaited), insert().select().single(), and
// the readLedgerRow select().eq().eq().eq().maybeSingle() chain.
function fakeAdmin(rows) {
  return {
    from(table) {
      assert.equal(table, 'unified_ledger');
      const filters = {};
      const q = {
        select() { return q; },
        eq(col, val) { filters[col] = val; return q; },
        insert(row) { q._row = row; return q; },
        async single() {
          const dup = rows.some(
            (r) => r.processor === q._row.processor
              && r.processor_reference === q._row.processor_reference
              && r.kind === q._row.kind
          );
          if (dup) return { data: null, error: { code: '23505', message: 'duplicate key value' } };
          rows.push(q._row);
          return { data: q._row, error: null };
        },
        async maybeSingle() {
          const hit = rows.find((r) => Object.entries(filters).every(([k, v]) => r[k] === v));
          return { data: hit || null, error: null };
        },
        then(resolve) {
          const hits = rows.filter((r) => Object.entries(filters).every(([k, v]) => r[k] === v));
          resolve({ data: hits, error: null });
        },
      };
      return q;
    },
  };
}
