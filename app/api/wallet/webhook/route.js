// app/api/wallet/webhook/route.js
// Stripe webhook for wallet loads (same pattern as the Fortress
// webhook: raw body + signature verify; 400 on bad signature; 503
// when unconfigured). Settles ONLY paid checkout sessions with
// metadata surface 'wallet-load' — via the shared paid-only gate
// (checkout.session.completed / checkout.session.async_payment_succeeded
// with payment_status === 'paid'). Everything else is acknowledged
// and ignored so Stripe stops retrying.
//
// Settlement credits the FULL gross amount as CAD credit (load $X →
// $X credit; the Stripe fee is recorded for transparency, never
// subtracted). Idempotent on the Stripe session id: a retried
// webhook credits nothing twice. The credit is applied with the
// optimistic-concurrency helper in lib/wallet/wallet-credit.js, so
// concurrent duplicate deliveries cannot erase each other's credit.
//
// Refunds / chargebacks (charge.refunded, charge.dispute.created)
// reverse the credit for the load the charge paid for (or flag the
// shortfall when the credit was already spent).
//
// Return-code contract with Stripe: a failed fulfilment NEVER answers
// 200 — a missing credit table answers 500 so Stripe retries, and the
// paid load is not silently dropped.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/wallet/server';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { creditCadBalanceAtomic, reverseWalletLoad } from '@/lib/wallet/wallet-credit';
import { isMissingTable } from '@/lib/billboards/request-server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

async function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

/**
 * Map a refund / dispute event back to its wallet-load session:
 * charge -> payment_intent -> checkout session with surface 'wallet-load'.
 * Returns { chargeId, charge, sessionId, userId } — sessionId/userId are
 * null when the charge did not pay for a wallet load.
 */
async function findWalletLoadSession(stripe, event) {
  let chargeId = null;
  if (event.type === 'charge.refunded') {
    chargeId = event?.data?.object?.id || null;
  } else if (event.type === 'charge.dispute.created') {
    const c = event?.data?.object?.charge;
    chargeId = typeof c === 'string' ? c : c?.id || null;
  }
  if (!chargeId) return { chargeId: null, charge: null, sessionId: null, userId: null };
  let charge = null;
  try {
    charge = await stripe.charges.retrieve(chargeId);
  } catch (e) {
    console.error('Wallet webhook: could not read refunded/disputed charge:', e?.message || e);
    return { chargeId, charge: null, sessionId: null, userId: null };
  }
  const paymentIntentId = typeof charge?.payment_intent === 'string'
    ? charge.payment_intent
    : charge?.payment_intent?.id || null;
  if (!paymentIntentId) return { chargeId, charge, sessionId: null, userId: null };
  let sessions = null;
  try {
    sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 5 });
  } catch (e) {
    console.error('Wallet webhook: could not map refund to session:', e?.message || e);
    return { chargeId, charge, sessionId: null, userId: null };
  }
  const ours = (sessions?.data || []).find((s) => (s?.metadata || {}).surface === 'wallet-load');
  if (!ours) return { chargeId, charge, sessionId: null, userId: null };
  return {
    chargeId,
    charge,
    sessionId: ours.id,
    userId: ours.metadata?.user_id || ours.client_reference_id || null,
  };
}

/** Reverse the credit for a refunded / disputed load. { handled } is false when the charge never credited a wallet load. */
async function handleRefund(stripe, admin, event) {
  const mapped = await findWalletLoadSession(stripe, event);
  if (!mapped.sessionId || !mapped.userId) return { handled: false };
  // charge.refunded carries the cumulative refunded amount; a dispute
  // pulls the disputed amount immediately, so use the dispute amount.
  const refundedCents = event.type === 'charge.dispute.created'
    ? Math.round(Number(event?.data?.object?.amount) || 0)
    : Math.round(Number(mapped.charge?.amount_refunded) || 0);
  if (refundedCents <= 0) return { handled: false, reason: 'no-refunded-amount' };
  const result = await reverseWalletLoad(admin, {
    userId: mapped.userId,
    sessionId: mapped.sessionId,
    chargeId: mapped.chargeId,
    eventId: event.id,
    refundedCents,
    reason: `Wallet load refund reversal (${event.type})`,
  });
  if (!result.handled) return { handled: false, reason: result.reason || 'no-matching-load' };
  console.log(
    `Wallet webhook: reversed ${result.reversed} cents for load ${mapped.sessionId}` +
    (result.shortfall ? `; shortfall ${result.shortfall} cents — credit already spent, needs reconcile.` : '')
  );
  // Unified ledger: the reversal of the load. Reverses the payment row
  // wallet-load:<sessionId>. Idempotent, so a redelivery is a no-op.
  await recordLedgerOrThrow(admin, {
    user_id: mapped.userId, surface: 'wallet', kind: 'refund',
    gross_cents: result.reversed, stripe_fee_cents: 0, platform_fee_cents: 0,
    seller_net_cents: result.reversed, currency: 'cad', processor: 'stripe',
    processor_reference: `wallet-load:${mapped.sessionId}`,
    reverses_reference: `wallet-load:${mapped.sessionId}`, status: 'settled',
  });
  return { handled: true, ...result };
}

export async function POST(req) {
  const stripe = await stripeClient();
  const secret = process.env.STRIPE_WALLET_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return NextResponse.json({ ok: false, error: 'Card payments are not connected yet.' }, { status: 503 });
  }
  const sig = req.headers.get('stripe-signature');
  if (!sig) return NextResponse.json({ ok: false, error: 'Missing signature.' }, { status: 400 });
  const raw = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret);
  } catch {
    return NextResponse.json({ ok: false, error: 'Bad signature.' }, { status: 400 });
  }

  // Refunds / chargebacks reverse the credit — handled before the
  // billable gate (they are not checkout sessions).
  if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
    try {
      const admin = await getServiceClient();
      const outcome = await handleRefund(stripe, admin, event);
      if (!outcome.handled) return NextResponse.json({ ok: true, ignored: true });
      return NextResponse.json({
        ok: true,
        refund_reversal: {
          reversed_cents: outcome.reversed,
          shortfall_cents: outcome.shortfall || 0,
          flagged: !!outcome.flagged,
          duplicate: !!outcome.duplicate,
        },
      });
    } catch (e) {
      if (isMissingTable(e)) return NextResponse.json({ ok: false, error: 'not_ready' }, { status: 500 });
      console.error('Wallet webhook: refund reversal failed (not acknowledged; Stripe will retry):', e?.message || e);
      return NextResponse.json({ ok: false, error: 'Refund reversal failed.' }, { status: 500 });
    }
  }

  // Only act when the money has actually arrived (shared paid-only gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return NextResponse.json({ ok: true, ignored: true, reason: billable.reason });
  }
  const session = billable.session;
  const meta = session.metadata || {};
  if (meta.surface !== 'wallet-load') {
    return NextResponse.json({ ok: true, ignored: true });
  }
  const userId = meta.user_id || session.client_reference_id;
  const gross = Math.round(Number(session.amount_total) || 0);
  if (!userId || gross <= 0) {
    return NextResponse.json({ ok: false, error: 'Missing user or amount.' }, { status: 400 });
  }
  // Best-effort fee read (for transparency only — never subtracted).
  let fee = 0;
  try {
    const pi = session.payment_intent
      ? await stripe.paymentIntents.retrieve(session.payment_intent)
      : null;
    const chargeId = typeof pi?.latest_charge === 'string' ? pi.latest_charge : pi?.latest_charge?.id;
    if (chargeId) {
      const charge = await stripe.charges.retrieve(chargeId);
      const bt = charge.balance_transaction;
      if (typeof bt === 'object' && bt) fee = Math.round(Number(bt.fee) || 0);
    }
  } catch {
    fee = 0;
  }
  const admin = await getServiceClient();
  try {
    const result = await creditCadBalanceAtomic(admin, userId, {
      amountCents: gross,
      grossCents: gross,
      stripeFeeCents: fee,
      reference: `wallet-load:${session.id}`,
      reason: 'Wallet load (Stripe)',
    });
    // Unified ledger: the load is a payment into the wallet. Idempotent
    // on wallet-load:<session.id>, so a redelivery is a no-op duplicate.
    await recordLedgerOrThrow(admin, {
      user_id: userId, surface: 'wallet', kind: 'payment',
      gross_cents: gross, stripe_fee_cents: fee, platform_fee_cents: 0,
      seller_net_cents: gross, currency: 'cad', processor: 'stripe',
      processor_reference: `wallet-load:${session.id}`, status: 'settled',
    });
    return NextResponse.json({ ok: true, duplicate: result.duplicate });
  } catch (e) {
    // Never 200 a failed fulfilment: Stripe must retry.
    if (isMissingTable(e)) return NextResponse.json({ ok: false, error: 'not_ready' }, { status: 500 });
    return NextResponse.json({ ok: false, error: e.message || 'Could not credit wallet.' }, { status: 500 });
  }
}
