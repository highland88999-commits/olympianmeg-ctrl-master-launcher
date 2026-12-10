// app/api/hermes/webhook/route.js
// Stripe webhook: approves a listing after payment. Signature-verified, idempotent.
import Stripe from 'stripe';
import { getAdminClient } from '../_server.js';
import { listingExpiryIso, LISTING_TERM_MONTHS } from '@/lib/hermes/listings.js';
import { billableSessionOrNull } from '@/lib/stripe-webhook.js';
import { apiGuard } from '@/lib/api-guard';
import { accrueAffiliateCommission, stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';
import { LISTING_FEE_CENTS } from '@/lib/hermes/listings.js';

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_HERMES_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Hermes webhook signature error:', err?.message || err);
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

  {
    const session = billable.session;
    const submissionId = session?.metadata?.submission_id;

    if (!submissionId) {
      console.error('Hermes webhook: missing submission_id metadata.');
      return Response.json({ ok: false, error: 'Missing metadata.' }, { status: 400 });
    }

    try {
      const supabase = getAdminClient();
      // Idempotent: only flip pending -> approved. Repeat deliveries are safe.
      const { data, error } = await supabase
        .from('hermes_links')
        .update({
          payment_status: 'approved',
          approved_at: new Date().toISOString(),
          expires_at: listingExpiryIso(),
          stripe_session_id: session.id,
        })
        .eq('submission_id', submissionId)
        .eq('payment_status', 'pending')
        .select('id');

      if (error) throw error;
      if (!data || data.length === 0) {
        // Already approved (or never existed) — acknowledge so Stripe stops retrying.
        console.log(`Hermes webhook: submission ${submissionId} already handled.`);
      } else {
        console.log(`Hermes webhook: approved listing for ${LISTING_TERM_MONTHS} months (${submissionId}).`);
        // Real Stripe fee, read once — the affiliate hook and the ledger
        // row share it (never estimated).
        let feeCents = 0;
        try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
        // In-house affiliate hook: 10% of the house's net (revenue - fees;
        // no COGS on a directory listing). Buyer is email-identified —
        // hermes_links carries no user column, so the email fallback applies.
        try {
          await accrueAffiliateCommission(supabase, {
            source: 'hermes',
            source_id: submissionId,
            buyer_user_id: null,
            buyer_email: session.customer_details?.email || '',
            gross_cents: typeof session.amount_total === 'number' ? session.amount_total : LISTING_FEE_CENTS,
            stripe_fee_cents: feeCents,
          });
        } catch (affErr) {
          console.error('Hermes webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
        }
        // Unified ledger: the $2 listing fee is platform revenue.
        // Idempotent on the session id.
        await recordLedgerOrThrow(supabase, {
          user_id: null, surface: 'hermes', kind: 'payment',
          gross_cents: LISTING_FEE_CENTS, stripe_fee_cents: feeCents,
          platform_fee_cents: LISTING_FEE_CENTS, seller_net_cents: 0,
          currency: (session.currency || 'cad').toLowerCase(),
          processor: 'stripe', processor_reference: session.id, status: 'settled',
        });
      }
      return Response.json({ ok: true });
    } catch (err) {
      console.error('Hermes webhook DB error:', err?.message || err);
      return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
    }
  }
});
