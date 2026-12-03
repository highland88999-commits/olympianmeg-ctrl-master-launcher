// app/api/greeting-globes/checkout/confirm/route.js
// POST /api/greeting-globes/checkout/confirm { globeId, sessionId }
//   -> { globe } when the Stripe session is paid, { paid: false } otherwise.
//
// Confirm-on-return: when the buyer comes back from Stripe Checkout,
// the page asks this route whether the money actually arrived —
// without waiting for the webhook. The route reads the session
// straight from Stripe (never trusts a client claim), and if it is
// paid, marks the globe paid and issues its share token (the same
// settle the webhook does, idempotent — paid_at is null until then).
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { newShareToken } from '@/lib/greeting-globes/server';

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
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  const body = await req.json().catch(() => null);
  if (!body || typeof body.globeId !== 'string' || !body.globeId) {
    return NextResponse.json({ error: 'Pick a globe first.' }, { status: 400 });
  }
  if (typeof body.sessionId !== 'string' || !body.sessionId) {
    return NextResponse.json({ error: 'No checkout session to confirm.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  const found = await admin
    .from('greeting_globes')
    .select('id, buyer_id, paid_at, share_token')
    .eq('id', body.globeId)
    .limit(1);
  if (found.error) throw found.error;
  const globe = (found.data || [])[0];
  if (!globe) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (globe.buyer_id !== user.id) {
    return NextResponse.json({ error: 'That globe is not yours.' }, { status: 403 });
  }
  if (globe.paid_at) {
    return NextResponse.json({ paid: true, shareToken: globe.share_token });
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
  if (session?.payment_status !== 'paid' || meta.surface !== 'greeting-globes' || meta.globe_id !== globe.id) {
    return NextResponse.json({ paid: false });
  }
  const res = await admin
    .from('greeting_globes')
    .update({
      paid_at: new Date().toISOString(),
      stripe_session_id: session.id,
      share_token: newShareToken(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', globe.id)
    .is('paid_at', null)
    .select('share_token');
  if (res.error) throw res.error;
  const token = (res.data || [])[0]?.share_token || globe.share_token;
  return NextResponse.json({ paid: true, shareToken: token });
});
