// lib/shows/refund-reversal.js
// Server-only: reverse a show sale's Olympus take (10% + $1) and
// performer share in the unified ledger when a charge is refunded.
//
// Merlin's ruling (Dec 11, 2026): shows pay 10% to Olympus plus the
// $1 platform fee plus the transaction fee (lib/shows/fee.js). On a
// refund the take comes back proportionally to how much of the charge
// was refunded, following the Creator clawback pattern: cumulative
// target minus what prior refund rows already reversed, so retries
// and successive partial refunds can never double-reverse. The
// reversal is a new append-only 'refund' row; pools.js subtracts its
// platform_fee_cents from revenue, giving the take back out of the
// profit/pot math.

import { recordLedgerOrThrow } from '../ledger/write.js';
import { showsSplit, proportionalReversalCents } from './fee.js';

function cents(v) {
  const n = Math.round(Number(v) || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function isMissingLedgerTable(err) {
  if (!err) return false;
  if (String(err.code) === '42P01' || String(err.code) === 'PGRST205') return true;
  const msg = String(err.message || '');
  return /relation .* does not exist/i.test(msg) || /could not find the table/i.test(msg);
}

/**
 * Reverse a show sale's Olympus take (10% + $1) and performer share in
 * the unified ledger, proportionally to the refunded share of the
 * charge. Writes ONE 'refund' row for the incremental delta since any
 * prior refund rows for the same session, keyed on the Stripe event
 * id, so redelivery is a no-op and successive partial refunds stack
 * to the cumulative target without double-reversing.
 *
 * The original take is recomputed from the session gross + real Stripe
 * fee with the same showsSplit math the payment row used, so the
 * reversal always matches what was booked. If the unified_ledger
 * table does not exist yet (migration not run), the prior-rows read
 * treats it as empty and recordLedgerOrThrow logs tables_missing
 * without throwing — the same behaviour as the payment rows.
 *
 * Returns { reversed, platformReversedCents, sellerReversedCents,
 * targetPlatformCents, alreadyReversedCents }.
 */
export async function reverseShowsLedgerTake(admin, {
  surface,
  sessionId,
  eventId,
  grossCents,
  stripeFeeCents,
  refundedCents,
  chargeTotalCents,
  currency = 'cad',
  userId = null,
} = {}) {
  const split = showsSplit({ grossCents, stripeFeeCents, transactions: 1 });
  const targetPlatform = proportionalReversalCents({
    amountCents: split.olympusTakeCents,
    refundedCents,
    chargeTotalCents,
  });
  const targetSeller = proportionalReversalCents({
    amountCents: split.performerNetCents,
    refundedCents,
    chargeTotalCents,
  });

  let priorPlatform = 0;
  let priorSeller = 0;
  const { data: priorRows, error: priorErr } = await admin
    .from('unified_ledger')
    .select('platform_fee_cents, seller_net_cents')
    .eq('surface', surface)
    .eq('kind', 'refund')
    .eq('reverses_reference', sessionId);
  if (priorErr) {
    if (!isMissingLedgerTable(priorErr)) {
      throw new Error(`Shows refund reversal lookup failed: ${priorErr.message || priorErr}`);
    }
    // Ledger migration not run yet: no prior rows can exist.
  } else {
    for (const r of priorRows || []) {
      priorPlatform += cents(r.platform_fee_cents);
      priorSeller += cents(r.seller_net_cents);
    }
  }

  const deltaPlatform = targetPlatform - priorPlatform;
  const deltaSeller = targetSeller - priorSeller;
  if (deltaPlatform <= 0 && deltaSeller <= 0) {
    return {
      reversed: false,
      reason: 'already_reversed',
      platformReversedCents: 0,
      sellerReversedCents: 0,
      targetPlatformCents: targetPlatform,
      alreadyReversedCents: priorPlatform,
    };
  }

  // Incremental refunded gross for the row: cumulative refunded minus
  // the share prior rows already covered (implied by their platform
  // reversal against the full take). Exact on a full refund.
  const total = Math.round(Number(chargeTotalCents) || 0);
  const cumulativeRefunded = total > 0 ? Math.min(cents(refundedCents), total) : cents(refundedCents);
  const priorRefundedImplied = split.olympusTakeCents > 0
    ? Math.round((priorPlatform / split.olympusTakeCents) * (total > 0 ? total : split.grossCents))
    : 0;
  const deltaGross = Math.max(0, cumulativeRefunded - priorRefundedImplied);

  await recordLedgerOrThrow(admin, {
    user_id: userId || null,
    surface,
    kind: 'refund',
    gross_cents: deltaGross,
    stripe_fee_cents: 0,
    platform_fee_cents: Math.max(0, deltaPlatform),
    seller_net_cents: Math.max(0, deltaSeller),
    currency: String(currency || 'cad').toLowerCase(),
    processor: 'stripe',
    processor_reference: `${surface}:refund:${sessionId}:${eventId}`,
    reverses_reference: sessionId,
    status: 'settled',
    meta: {
      ten_percent_cents: split.tenPercentCents,
      dollar_fee_cents: split.dollarFeeCents,
      olympus_take_cents: split.olympusTakeCents,
      refunded_cents_cumulative: cumulativeRefunded,
    },
  });

  return {
    reversed: true,
    platformReversedCents: Math.max(0, deltaPlatform),
    sellerReversedCents: Math.max(0, deltaSeller),
    targetPlatformCents: targetPlatform,
    alreadyReversedCents: priorPlatform,
  };
}
