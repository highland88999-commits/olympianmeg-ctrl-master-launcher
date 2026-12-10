// app/api/olympus/checkout/confirm/route.js
// POST /api/olympus/checkout/confirm { sessionId }
//   -> { paid: true } when the Stripe session is paid, { paid: false } otherwise.
//
// Confirm-on-return (Globes pattern): when the buyer comes back from
// Stripe Checkout, the page asks this route whether the money actually
// arrived — without waiting for the webhook. The route reads the session
// straight from Stripe (never trusts a client claim), and if it is paid,
// settles the order with the same idempotent settle the webhook uses.
// Guest-friendly like the checkout itself: no sign-in is required (the
// order has no owner to check against, and the settle only ever marks a
// session paid when Stripe itself says it is paid). A settle failure
// answers 502 with paid:false — the webhook remains the primary path
// and will settle the order on its own retry.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/economy/supabase';
import { settleOlympusOrder } from '@/lib/olympus/settle';
import { apiGuard } from '@/lib/api-guard';

async function loadStripe() {
  try {
    const mod = await import('stripe');
    const Stripe = mod.default || mod.Stripe || mod;
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  } catch {
    return null;
  }
}

export const POST = apiGuard(async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.sessionId !== 'string' || !body.sessionId) {
    return NextResponse.json({ error: 'No checkout session to confirm.' }, { status: 400 });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Card payments are not connected yet.' }, { status: 503 });
  }
  const stripe = await loadStripe();
  if (!stripe) {
    return NextResponse.json({ error: 'Card payments are unavailable right now. Please try again.' }, { status: 503 });
  }
  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(body.sessionId);
  } catch {
    return NextResponse.json({ paid: false });
  }
  const meta = session?.metadata || {};
  if (session?.payment_status !== 'paid' || meta.surface !== 'olympus') {
    return NextResponse.json({ paid: false });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'The store is not connected yet.' }, { status: 503 });
  try {
    await settleOlympusOrder(admin, session);
  } catch (err) {
    console.error('Olympus confirm: settle failed (webhook will retry):', err?.message || err);
    return NextResponse.json(
      { paid: false, error: 'Could not confirm the order yet. The webhook will settle it.' },
      { status: 502 }
    );
  }
  return NextResponse.json({ paid: true });
});
