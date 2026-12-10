// app/api/olympus/webhook/route.js
// Stripe webhook: marks an Olympus merch order paid after checkout.
// Signature-verified, idempotent. Follows app/api/store/webhook/route.js
// and app/api/persephone/webhook/route.js.
//
// Why a dedicated endpoint (not the store webhook): Olympus merch is
// fulfilled MANUALLY after email confirmation — the store page promises
// "Ships after email confirmation" and order requests already flow
// through the Supabase dashboard. The store webhook's Printful
// fulfilment does not match this flow: Olympus sessions carry no
// Printful variant metadata and no shipping address collection, and
// Olympus orders live in olympus_orders (different table/columns), so
// routing them through the store webhook would only mark them 'failed'.
// One endpoint per product, one secret per endpoint (WEBHOOK-PLAN.md §1).
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/olympus/webhook
// listening to `checkout.session.completed` + `checkout.session.async_payment_succeeded`,
// and set STRIPE_OLYMPUS_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env vars. Nothing is registered in Stripe by this code.
//
// Fulfilment (decided Dec 10 2026): the paid olympus_orders row IS the
// fulfilment record — status 'paid' plus an AWAITING FULFILMENT marker
// and the buyer's email (lib/olympus/settle.js), visible to Merlin in
// the Supabase dashboard alongside the order requests he already
// fulfils from there. No shipping flow and no notify step are invented
// here; who ships / who is emailed is still Merlin's call. A missing
// olympus_orders table (or any DB failure) answers 500 so Stripe retries
// — never 200 for a failed fulfilment.
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { settleOlympusOrder } from '@/lib/olympus/settle';
import { apiGuard } from '@/lib/api-guard';
import { stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_OLYMPUS_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Olympus webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Only act when the money has actually arrived (shared webhook gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({
      ok: true, received: true,
      ...(billable.reason === 'unpaid' ? { pending_payment: true } : {}),
    });
  }

  const session = billable.session;
  const meta = session?.metadata || {};
  if (meta.surface !== 'olympus') {
    // Not ours — acknowledge so Stripe stops retrying.
    return Response.json({ ok: true, received: true, ignored: true });
  }

  try {
    const admin = await getServiceClient();
    if (!admin) throw new Error('service client unavailable');
    const settled = await settleOlympusOrder(admin, session);
    if (settled.outcome === 'duplicate') {
      console.log(`Olympus webhook: session ${session.id} already handled.`);
    } else {
      console.log(
        `Olympus webhook: order ${settled.outcome} (${settled.orderId}, session ${session.id}) — ` +
          `paid, awaiting manual fulfilment (see olympus_orders).`
      );
    }
    if (settled.outcome !== 'duplicate') {
      // Unified ledger: Olympus IS the seller, so the whole amount is
      // platform revenue. Idempotent on the session id.
      let feeCents = 0;
      try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
      const gross = typeof session.amount_total === 'number' ? session.amount_total : 0;
      await recordLedgerOrThrow(admin, {
        user_id: null, surface: 'olympus', kind: 'payment',
        gross_cents: gross, stripe_fee_cents: feeCents,
        platform_fee_cents: gross, seller_net_cents: 0,
        currency: (session.currency || 'cad').toLowerCase(),
        processor: 'stripe', processor_reference: session.id, status: 'settled',
      });
    }
    return Response.json({ ok: true, outcome: settled.outcome });
  } catch (err) {
    // A missing olympus_orders table (or any other DB failure) must NOT be
    // acknowledged: a 200 tells Stripe to stop retrying and the paid order
    // would never be marked. Return 500 so Stripe retries until the table
    // exists and the order settles.
    console.error('Olympus webhook DB error:', err?.message || err);
    return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
  }
});
