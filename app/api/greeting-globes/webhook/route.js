// app/api/greeting-globes/webhook/route.js
// Stripe webhook: settles Greeting Globes purchases after checkout.
// Signature-verified, idempotent. Follows app/api/fortress/webhook/route.js
// and the shared gate in lib/stripe-webhook.js (only act when the
// money has actually arrived).
//
// A purchase marks the globe paid (paid_at) and issues its share
// token — the friend's link. Nothing else changes: the globe's
// customization rides on its own row and is untouched here.
//
// A full refund (charge.refunded) revokes the globe: the share token
// is cleared so the friend's link stops working, and the globe becomes
// unpaid and buyable again. (Globes never accrue affiliate commission,
// so there is no commission to reverse on a refund.)
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/greeting-globes/webhook
// listening to `checkout.session.completed`,
// `checkout.session.async_payment_succeeded` (for delayed payments),
// and `charge.refunded`,
// and set STRIPE_GREETING_GLOBES_WEBHOOK_SECRET (or the shared
// STRIPE_WEBHOOK_SECRET) in Vercel env vars.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { newShareToken } from '@/lib/greeting-globes/server';
import { decideGlobeRefund } from '@/lib/greeting-globes/stripe-helpers';
import { stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_GREETING_GLOBES_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Greeting Globes webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Refunds are a separate event family from billable sessions, so they
  // branch before the paid-only gate (which would ignore them).
  if (event.type === 'charge.refunded') {
    const charge = event.data.object;
    const paymentIntent =
      typeof charge?.payment_intent === 'string'
        ? charge.payment_intent
        : charge?.payment_intent?.id || null;
    let session = null;
    if (paymentIntent) {
      try {
        const listed = await stripe.checkout.sessions.list({ payment_intent: paymentIntent, limit: 1 });
        session = listed?.data?.[0] || null;
      } catch {
        session = null;
      }
    }
    const decision = decideGlobeRefund({ charge, session });
    if (decision.action === 'ignore') {
      return NextResponse.json({ ok: true, received: true, ignored: true, reason: decision.reason });
    }
    const admin = await getServiceClient();
    if (!admin) {
      console.error('Greeting Globes webhook: service client unavailable.');
      return new Response('Database unavailable.', { status: 503 });
    }
    // Revoke only a globe that is currently paid; a second delivery of
    // the same refund finds no paid row and acks as already revoked.
    const res = await admin
      .from('greeting_globes')
      .update({
        paid_at: null,
        share_token: null,
        stripe_session_id: null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', decision.globeId)
      .not('paid_at', 'is', null)
      .select('id');
    if (res.error) {
      console.error('Greeting Globes webhook refund error:', res.error.message || res.error);
      return new Response('Could not revoke the refunded globe.', { status: 500 });
    }
    if (!res.data || res.data.length === 0) {
      return NextResponse.json({ ok: true, received: true, alreadyRevoked: true });
    }
    console.log(`Greeting Globes webhook: globe ${decision.globeId} refunded — share token revoked.`);
    return NextResponse.json({ ok: true, refunded: true, globeId: decision.globeId });
  }

  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    // Acknowledged, never fulfilled — Stripe stops retrying.
    return NextResponse.json({ ok: true, received: true, ignored: true, reason: billable.reason });
  }
  const session = billable.session;
  const meta = session?.metadata || {};
  if (meta.surface !== 'greeting-globes') {
    // Not ours — acknowledge so Stripe stops retrying.
    return NextResponse.json({ ok: true, received: true, ignored: true });
  }

  const globeId = meta.globe_id;
  if (!globeId) {
    console.error(`Greeting Globes webhook: bad metadata on session ${session.id}.`);
    return NextResponse.json({ ok: true, received: true, ignored: true });
  }

  const admin = await getServiceClient();
  if (!admin) {
    console.error('Greeting Globes webhook: service client unavailable.');
    return new Response('Database unavailable.', { status: 503 });
  }

  // Idempotent: only the first completion marks the globe paid and
  // issues its share token (paid_at is null until then).
  const res = await admin
    .from('greeting_globes')
    .update({
      paid_at: new Date().toISOString(),
      stripe_session_id: session.id,
      share_token: newShareToken(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', globeId)
    .is('paid_at', null)
    .select('id, share_token');
  if (res.error) {
    console.error('Greeting Globes webhook settle error:', res.error.message || res.error);
    return new Response('Could not settle the globe.', { status: 500 });
  }
  if (!res.data || res.data.length === 0) {
    // Already settled by an earlier delivery — acknowledge.
    return NextResponse.json({ ok: true, received: true, alreadySettled: true });
  }
  // Unified ledger: Globes IS Olympus revenue — the whole globe price is
  // platform revenue. Idempotent on the session id.
  let feeCents = 0;
  try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
  const globesGross = typeof session.amount_total === 'number' ? session.amount_total : 0;
  await recordLedgerOrThrow(admin, {
    user_id: null, surface: 'globes', kind: 'payment',
    gross_cents: globesGross, stripe_fee_cents: feeCents,
    platform_fee_cents: globesGross, seller_net_cents: 0,
    currency: (session.currency || 'cad').toLowerCase(),
    processor: 'stripe', processor_reference: session.id, status: 'settled',
  });
  return NextResponse.json({ ok: true, globeId, shareToken: res.data[0].share_token });
});
