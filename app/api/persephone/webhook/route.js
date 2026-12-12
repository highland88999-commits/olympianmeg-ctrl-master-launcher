// app/api/persephone/webhook/route.js
// Stripe webhook: marks a Persephone ticket order paid after checkout.
// Signature-verified, idempotent. Follows app/api/hermes/webhook/route.js.
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/persephone/webhook
// listening to `checkout.session.completed` + `checkout.session.async_payment_succeeded`
// (order payment) AND `charge.refunded` (affiliate-commission reversal —
// the dashboard must subscribe to that event too, or refunds arrive
// with no reversal), and set STRIPE_PERSEPHONE_WEBHOOK_SECRET (or the
// shared STRIPE_WEBHOOK_SECRET) in Vercel env vars.
//
// A missing persephone_orders table (the table is DRAFT in
// supabase/persephone.sql until Merlin runs the consolidated SQL) answers
// 500 so Stripe retries — never 200 for a failed fulfilment.
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import { accrueAffiliateCommission, reverseAffiliateCommission, stripeFeeCents } from '@/lib/affiliates/server';
import { settlePersephoneOrder } from '@/lib/persephone/order-settle';
import { recordLedgerOrThrow } from '@/lib/ledger/write';
import { showsSplit } from '@/lib/shows/fee';
import { reverseShowsLedgerTake } from '@/lib/shows/refund-reversal';

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_PERSEPHONE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripeKey || !webhookSecret) {
    return new Response('Webhook not configured.', { status: 503 });
  }

  const stripe = new Stripe(stripeKey);
  const rawBody = await req.text();
  const signature = req.headers.get('stripe-signature');

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Persephone webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Refunds: reverse the affiliate commission accrued for the session,
  // so the Connect payout run never pays a commission on money that came
  // back (lib/affiliates/server.js reverseAffiliateCommission). A
  // `charge.refunded` event carries the Charge (payment_intent), not the
  // checkout session's metadata, so the session is resolved through
  // Stripe by payment intent. Events that don't belong to a Persephone
  // sale are acknowledged untouched; a reversal that fails to apply is
  // NOT acknowledged (500) so Stripe retries — the reversal is
  // idempotent, so retrying is safe.
  if (event.type === 'charge.refunded') {
    try {
      const outcome = await handlePersephoneRefund(stripe, event);
      if (!outcome.handled) {
        return Response.json({ ok: true, received: true, ignored: true });
      }
      return Response.json({ ok: true, received: true, affiliate_reversal: outcome.result });
    } catch (err) {
      console.error('Persephone webhook: refund handling failed (not acknowledged; Stripe will retry):', err?.message || err);
      return Response.json({ ok: false, error: 'Refund handling failed.' }, { status: 500 });
    }
  }

  // Only act when the money has actually arrived (shared webhook gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({
      ok: true, received: true,
      ...(billable.reason === 'unpaid' ? { pending_payment: true } : {}),
    });
  }

  {
    const session = billable.session;
    const meta = session?.metadata || {};
    if (meta.surface !== 'persephone') {
      // Not ours — acknowledge so Stripe stops retrying.
      return Response.json({ ok: true, received: true, ignored: true });
    }

    try {
      const admin = await getServiceClient();
      if (!admin) throw new Error('service client unavailable');
      // Settle: flip pending -> paid, or insert the order from session
      // metadata when the best-effort pending insert at checkout failed
      // (lib/persephone/order-settle.js). A duplicate delivery returns
      // 'duplicate' — 200, no second fulfilment. Anything else that
      // fails throws and answers 500 below so Stripe retries.
      const settled = await settlePersephoneOrder(admin, session);
      if (settled.outcome === 'duplicate') {
        console.log(`Persephone webhook: session ${session.id} already handled.`);
        return Response.json({ ok: true, duplicate: true });
      }
      console.log(
        `Persephone webhook: order ${settled.outcome === 'inserted' ? 'created + paid' : 'paid'} ` +
          `(${meta.qty}× ${meta.ticket_id}, session ${session.id}).`
      );
      // Real Stripe fee, read once — the affiliate hook and the ledger
      // row share it (never estimated).
      let feeCents = 0;
      try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
      // In-house affiliate hook: 10% of the house's net (revenue - fees).
      // persephone_orders carries no buyer column — email fallback applies.
      try {
        await accrueAffiliateCommission(admin, {
          source: 'persephone',
          source_id: session.id,
          buyer_user_id: null,
          buyer_email: session.customer_details?.email || '',
          gross_cents: typeof session.amount_total === 'number' ? session.amount_total : 0,
          stripe_fee_cents: feeCents,
        });
      } catch (affErr) {
        console.error('Persephone webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
      }
      // Unified ledger: Olympus takes 10% of net (gross − card fee)
      // PLUS the $1.00 platform fee; the artist keeps the rest,
      // floored at $0 (Merlin, Dec 11, 2026 — lib/shows/fee.js).
      // Idempotent on the session id.
      const persephoneGross = typeof session.amount_total === 'number' ? session.amount_total : 0;
      const split = showsSplit({
        grossCents: persephoneGross, stripeFeeCents: feeCents, transactions: 1,
      });
      await recordLedgerOrThrow(admin, {
        user_id: null, surface: 'persephone', kind: 'payment',
        gross_cents: persephoneGross, stripe_fee_cents: feeCents,
        platform_fee_cents: split.olympusTakeCents,
        seller_net_cents: split.performerNetCents,
        currency: (session.currency || 'cad').toLowerCase(),
        processor: 'stripe', processor_reference: session.id, status: 'settled',
        meta: {
          ten_percent_cents: split.tenPercentCents,
          dollar_fee_cents: split.dollarFeeCents,
        },
      });
      return Response.json({ ok: true });
    } catch (err) {
      console.error('Persephone webhook DB error:', err?.message || err);
      return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
    }
  }
});

// ============================================================================
// REFUND RESOLUTION — affiliate commission reversal.
//
// Resolves the checkout session through Stripe by payment intent (the
// only trustworthy link back to the server-stamped surface metadata).
// Returns { handled: false } for anything that isn't a Persephone sale.
// A commission already paid out via Connect cannot be clawed back here
// — that is flagged loudly for Merlin instead of failing the webhook,
// because no retry would change it. Throws on infrastructure failure
// so the caller answers 500 and Stripe retries.
// ============================================================================
async function handlePersephoneRefund(stripe, event) {
  const obj = event?.data?.object || {};
  const paymentIntentId =
    typeof obj.payment_intent === 'string' ? obj.payment_intent : obj.payment_intent?.id || null;
  if (!paymentIntentId) return { handled: false };

  const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
  const session = sessions?.data?.[0];
  if (!session) return { handled: false };
  const meta = session.metadata || {};
  if (meta.surface !== 'persephone') return { handled: false };

  const admin = await getServiceClient();
  if (!admin) throw new Error('service client unavailable');
  const result = await reverseAffiliateCommission(admin, {
    source: 'persephone',
    source_id: session.id,
  });
  // Unified ledger: give back the Olympus take (10% + $1) and the
  // artist share in proportion to the refunded share of the charge
  // (lib/shows/refund-reversal.js). A failure throws, so the caller
  // answers 500 and Stripe retries; the reversal is idempotent.
  const charge = event?.data?.object || {};
  let refundFeeCents = 0;
  try { refundFeeCents = await stripeFeeCents(stripe, session); } catch { refundFeeCents = 0; }
  const ledgerReversal = await reverseShowsLedgerTake(admin, {
    surface: 'persephone',
    sessionId: session.id,
    eventId: event.id,
    grossCents: typeof session.amount_total === 'number' ? session.amount_total : 0,
    stripeFeeCents: refundFeeCents,
    refundedCents: Math.max(0, Math.round(Number(charge.amount_refunded) || 0)),
    chargeTotalCents: Math.max(0, Math.round(Number(charge.amount) || 0)),
    currency: (session.currency || 'cad').toLowerCase(),
    userId: null,
  });
  result.ledger_reversal = ledgerReversal;
  if (result.reversed) {
    console.log(
      `Persephone webhook: affiliate commission reversed ${result.commission_cents}c ` +
        `(refund, session ${session.id}).`
    );
  } else if (result.reason === 'already_paid') {
    console.error(
      `Persephone webhook: affiliate commission for session ${session.id} was already paid out ` +
        `(${result.commission_cents}c) before this refund — needs manual recovery. Noted for Merlin.`
    );
  }
  return { handled: true, result };
}
