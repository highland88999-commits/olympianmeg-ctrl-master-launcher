// app/api/fortress/webhook/route.js
// Stripe webhook: settles Fortress of Solitude storage tiers after checkout.
// Signature-verified, idempotent. Follows app/api/persephone/webhook/route.js
// and the shared gate in lib/stripe-webhook.js (only act when the
// money has actually arrived).
//
// A purchase only ever changes the ALLOWANCE (tier, quota_bytes) plus the
// Stripe customer/subscription ids for later reconciliation — used_bytes is
// never touched here, so a bigger vault keeps everything already stored.
//
// Settlement itself lives in lib/fortress/settle.js (shared with the
// confirm-on-return route) and guarantees:
//   - paid-only: checkout.session.completed and
//     checkout.session.async_payment_succeeded, payment_status 'paid'.
//   - a tier change cancels/replaces the old subscription after the new
//     payment lands — never two live subscriptions, never a
//     downgrade-by-purchase.
//   - custom-tier stacking is idempotent on the subscription/session id
//     stored on the quota row (fortress_quotas.custom_subscription_ids).
//   - a cancellation only downgrades when the deleted subscription is
//     the one stored on the quota row — a stale cancel never drops a
//     live buyer to free.
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/fortress/webhook
// listening to `checkout.session.completed`,
// `checkout.session.async_payment_succeeded`, and
// `customer.subscription.deleted`,
// and set STRIPE_FORTRESS_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env vars.
import Stripe from 'stripe';
import { customTierBytes, isValidCustomGb } from '@/lib/fortress/tiers';
import { getFortressAdmin } from '@/lib/fortress/server';
import {
  applyCancellation,
  applyStackCancellation,
} from '@/lib/fortress/quota-store';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { settleFortressSession } from '@/lib/fortress/settle';
import { stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

export async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_FORTRESS_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Fortress webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  const admin = await getFortressAdmin();
  if (!admin) {
    console.error('Fortress webhook: service client unavailable.');
    return new Response('Database unavailable.', { status: 503 });
  }

  if (event.type === 'customer.subscription.deleted') {
    const sub = event.data.object;
    const meta = sub?.metadata || {};
    if (meta.surface !== 'fortress' || !meta.user_id) {
      return Response.json({ ok: true, received: true, ignored: true });
    }
    try {
      // A cancelled CUSTOM subscription removes only its own added room,
      // and only when that subscription is recorded on the quota row —
      // a stale cancel removes nothing. The free allowance is the floor
      // and used_bytes never moves.
      if (meta.kind === 'custom') {
        const gb = Number(meta.custom_gb);
        if (!isValidCustomGb(gb)) {
          console.error(`Fortress webhook: bad custom_gb on deleted subscription ${sub.id}.`);
          return Response.json({ ok: true, received: true, ignored: true });
        }
        const res = await applyStackCancellation(admin, {
          userId: meta.user_id,
          removedBytes: customTierBytes(gb),
          subscriptionId: sub.id,
        });
        if (res.removed) {
          console.log(`Fortress webhook: custom +${gb} GB removed for ${meta.user_id} — stacked room reduced.`);
        } else {
          console.log(
            `Fortress webhook: custom cancel ${sub.id} is not recorded on ${meta.user_id}'s row — nothing removed (stale or duplicate).`,
          );
        }
        return Response.json({ ok: true });
      }
      // A cancelled subscription returns the vault to the free allowance —
      // but only when the deleted subscription is the one stored on the
      // quota row. A stale cancel (an old subscription deleted after the
      // buyer moved on) changes nothing. What was already stored stays
      // stored (used_bytes untouched).
      const res = await applyCancellation(admin, meta.user_id, sub.id);
      if (res.ignored) {
        console.log(
          `Fortress webhook: cancel ${sub.id} is not the stored subscription for ${meta.user_id} — vault left alone (stale cancel).`,
        );
      } else {
        console.log(`Fortress webhook: subscription ended for ${meta.user_id} — vault returned to free.`);
      }
      return Response.json({ ok: true });
    } catch (err) {
      console.error('Fortress webhook cancellation DB error:', err?.message || err);
      return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
    }
  }

  // Only act when the money has actually arrived (shared webhook gate):
  // checkout.session.completed / async_payment_succeeded with
  // payment_status === 'paid'. Anything else is acknowledged so Stripe
  // stops retrying what will never become billable.
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({ ok: true, received: true, ignored: true, reason: billable.reason });
  }

  try {
    const outcome = await settleFortressSession({ admin, stripe, session: billable.session });
    if (outcome.outcome === 'ignored') {
      console.error(
        `Fortress webhook: paid session ${billable.session.id} not settled (reason: ${outcome.reason}).`,
      );
      return Response.json({ ok: true, received: true, ignored: true, reason: outcome.reason });
    }
    if (outcome.outcome === 'duplicate') {
      console.log(`Fortress webhook: duplicate delivery for session ${billable.session.id} — already settled.`);
      return Response.json({ ok: true, duplicate: true });
    }
    if (outcome.outcome === 'settled_replaced') {
      console.log(
        `Fortress webhook: ${outcome.row?.user_id} ascended to ${outcome.tierId}, replaced subscription ${outcome.replacedSubId}, session ${billable.session.id}.`,
      );
    } else if (outcome.customGb) {
      console.log(
        `Fortress webhook: ${outcome.row?.user_id} stacked +${outcome.customGb} GB custom, session ${billable.session.id}.`,
      );
    } else {
      console.log(
        `Fortress webhook: ${outcome.row?.user_id} ascended to ${outcome.tierId}, session ${billable.session.id}.`,
      );
    }
    // Unified ledger: Fortress IS Olympus revenue — the whole tier price
    // is platform revenue. Idempotent on the session id.
    let feeCents = 0;
    try { feeCents = await stripeFeeCents(stripe, billable.session); } catch { feeCents = 0; }
    const fortressGross = typeof billable.session.amount_total === 'number' ? billable.session.amount_total : 0;
    await recordLedgerOrThrow(admin, {
      user_id: outcome.row?.user_id || null, surface: 'fortress', kind: 'payment',
      gross_cents: fortressGross, stripe_fee_cents: feeCents,
      platform_fee_cents: fortressGross, seller_net_cents: 0,
      currency: (billable.session.currency || 'cad').toLowerCase(),
      processor: 'stripe', processor_reference: billable.session.id, status: 'settled',
    });
    return Response.json({ ok: true });
  } catch (err) {
    console.error('Fortress webhook DB error:', err?.message || err);
    return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
  }
}
