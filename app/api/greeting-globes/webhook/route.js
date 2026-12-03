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
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/greeting-globes/webhook
// listening to `checkout.session.completed` (and
// `checkout.session.async_payment_succeeded` for delayed payments),
// and set STRIPE_GREETING_GLOBES_WEBHOOK_SECRET (or the shared
// STRIPE_WEBHOOK_SECRET) in Vercel env vars.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { newShareToken } from '@/lib/greeting-globes/server';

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
  return NextResponse.json({ ok: true, globeId, shareToken: res.data[0].share_token });
});
