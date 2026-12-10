// app/api/fortress/checkout/confirm/route.js
// POST /api/fortress/checkout/confirm { sessionId }
//   -> { paid: true, settled: true, tier } when the Stripe session is paid,
//      { paid: false } otherwise.
//
// Confirm-on-return (Globes pattern): when the buyer comes back from
// Stripe Checkout, the Fortress page asks this route whether the money
// actually arrived — without waiting for the webhook. The route reads
// the session straight from Stripe (never trusts a client claim) and
// settles it through the same shared helper the webhook uses
// (lib/fortress/settle.js), so a confirm and a webhook delivery can
// never settle the same purchase differently. The webhook remains the
// primary path; this is the fallback when it is late or unconfigured.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getFortressUser, getFortressAdmin } from '@/lib/fortress/server';
import { settleFortressSession } from '@/lib/fortress/settle';

async function loadStripe() {
  try {
    const mod = await import('stripe');
    const Stripe = mod.default || mod.Stripe || mod;
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  } catch {
    return null;
  }
}

export async function POST(req) {
  const auth = await getFortressUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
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
  const sessionUserId = meta.user_id || session.client_reference_id;
  if (session?.payment_status !== 'paid' || meta.surface !== 'fortress' || sessionUserId !== user.id) {
    return NextResponse.json({ paid: false });
  }

  const admin = await getFortressAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Fortress storage is not connected yet.' }, { status: 503 });
  }

  let outcome;
  try {
    outcome = await settleFortressSession({ admin, stripe, session });
  } catch (err) {
    console.error('Fortress confirm settle error:', err?.message || err);
    return NextResponse.json({ error: 'Could not settle the purchase. Please try again.' }, { status: 500 });
  }
  if (outcome.outcome === 'ignored') {
    return NextResponse.json({ paid: true, settled: false, reason: outcome.reason });
  }
  if (outcome.outcome === 'duplicate') {
    return NextResponse.json({ paid: true, settled: true, duplicate: true });
  }
  return NextResponse.json({ paid: true, settled: true, tier: outcome.row?.tier || outcome.tierId || null });
}
