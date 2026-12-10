// app/api/greeting-globes/checkout/route.js
// Greeting Globes — $1.00 one-time checkout (Stripe, payment mode).
//
// POST /api/greeting-globes/checkout { globeId }
//   -> { url }  (redirect the browser to the Stripe Checkout session)
//
// One globe is $1.00 flat (100 cents, CAD) in every category —
// including sympathy. The Stripe price is created at checkout time
// (the Fortress custom-tier pattern) because the globe is a
// one-off, not a catalog price. A single catalog Price would need a
// Price object created in the Stripe dashboard (or an env-provided
// price id) — no such object exists — so per-checkout Price creation
// stays as-is; the reuse guard below means a repeat click no longer
// mints a second Price and session for the same globe. The webhook
// settles the globe — the UI never trusts client claims. A
// confirm-on-return route (/api/greeting-globes/checkout/confirm)
// covers the webhook-delay case when the buyer comes back from Stripe.
//
// The buyer must be signed in, and the globe must be theirs and
// unpaid. One purchase, one globe, one share link — one idempotency
// key per globe (stable, derived from the globe id), so two Checkout
// sessions cannot double-charge one globe.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { GREETING_PRICE_CENTS, GREETING_PRICE_LABEL, newShareToken } from '@/lib/greeting-globes/server';
import { categoryByKey } from '@/lib/greeting-globes/categories';
import { globeIdempotencyKey, decideGlobeCheckoutReuse } from '@/lib/greeting-globes/stripe-helpers';

function stripeConfigured() {
  return !!process.env.STRIPE_SECRET_KEY;
}

async function loadStripe() {
  try {
    const mod = await import('stripe');
    const Stripe = mod.default || mod.Stripe || mod;
    return new Stripe(process.env.STRIPE_SECRET_KEY);
  } catch {
    return null;
  }
}

export const GET = apiGuard(async function GET() {
  return NextResponse.json({
    cardPayments: stripeConfigured(),
    priceCents: GREETING_PRICE_CENTS,
    priceLabel: GREETING_PRICE_LABEL,
  });
});

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const user = auth.user;

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  if (!body || typeof body.globeId !== 'string' || !body.globeId) {
    return NextResponse.json({ error: 'Pick a globe first.' }, { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) return NextResponse.json({ error: 'Greeting Globes storage is not connected yet.' }, { status: 503 });
  const found = await admin
    .from('greeting_globes')
    .select('id, buyer_id, recipient_name, category, paid_at, stripe_session_id')
    .eq('id', body.globeId)
    .limit(1);
  if (found.error) {
    const msg = String(found.error.message || found.error);
    if (/does not exist|relation/i.test(msg)) {
      return NextResponse.json(
        { error: 'Greeting Globes are not set up yet (run supabase/greeting-globes.sql).' },
        { status: 503 },
      );
    }
    throw found.error;
  }
  const globe = (found.data || [])[0];
  if (!globe) return NextResponse.json({ error: 'That globe could not be found.' }, { status: 404 });
  if (globe.buyer_id !== user.id) {
    return NextResponse.json({ error: 'That globe is not yours.' }, { status: 403 });
  }
  if (globe.paid_at) {
    return NextResponse.json({ error: 'That globe is already paid for.' }, { status: 400 });
  }

  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: 'Card payments are not connected yet. This globe will be available once Merlin connects the card reader.' },
      { status: 503 },
    );
  }
  const stripe = await loadStripe();
  if (!stripe) {
    return NextResponse.json({ error: 'Card payments are unavailable right now. Please try again.' }, { status: 503 });
  }

  // One payable session per globe: if a session already exists for this
  // globe, reuse it (or settle it if Stripe says it is paid) instead of
  // minting a second charge for the same globe.
  if (globe.stripe_session_id) {
    let existing = null;
    try {
      existing = await stripe.checkout.sessions.retrieve(globe.stripe_session_id);
    } catch {
      existing = null;
    }
    const reuse = decideGlobeCheckoutReuse(existing);
    if (reuse.action === 'reuse') {
      return NextResponse.json({ url: reuse.url, globeId: globe.id, priceCents: GREETING_PRICE_CENTS, reused: true });
    }
    if (reuse.action === 'settle_paid') {
      // The money arrived but the globe was never marked paid (the
      // webhook never settled it). Settle inline, idempotently — the
      // conditional update means a racing webhook settles it once.
      const settled = await admin
        .from('greeting_globes')
        .update({
          paid_at: new Date().toISOString(),
          stripe_session_id: globe.stripe_session_id,
          share_token: newShareToken(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', globe.id)
        .is('paid_at', null)
        .select('id');
      if (settled.error) throw settled.error;
      return NextResponse.json({ error: 'That globe is already paid for.' }, { status: 400 });
    }
    // 'create' — the old session expired, failed, or is unreachable.
  }

  const category = categoryByKey(globe.category);
  const label = category ? category.label : globe.category;
  const who = globe.recipient_name ? ` for ${globe.recipient_name}` : '';
  try {
    const origin = req.nextUrl.origin;
    const price = await stripe.prices.create({
      currency: 'cad',
      unit_amount: GREETING_PRICE_CENTS,
      product_data: { name: `Greeting Globe — ${label}${who}` },
    });
    const session = await stripe.checkout.sessions.create(
      {
        mode: 'payment',
        client_reference_id: user.id,
        line_items: [{ price: price.id, quantity: 1 }],
        metadata: {
          surface: 'greeting-globes',
          globe_id: globe.id,
          user_id: user.id,
        },
        success_url: `${origin}/greeting-globes?checkout=success&globe=${globe.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/greeting-globes?checkout=cancelled&globe=${globe.id}`,
      },
      { idempotencyKey: globeIdempotencyKey(globe.id) },
    );
    // Record the session on the globe so a repeat click reuses it
    // instead of minting a second charge. Best-effort: the webhook
    // settles from session metadata, so a missed store only loses the
    // reuse shortcut, never the purchase.
    try {
      const stored = await admin
        .from('greeting_globes')
        .update({ stripe_session_id: session.id, updated_at: new Date().toISOString() })
        .eq('id', globe.id)
        .is('paid_at', null);
      if (stored.error) {
        console.error('Greeting Globes checkout: could not store session id:', stored.error.message || stored.error);
      }
    } catch (storeErr) {
      console.error('Greeting Globes checkout: could not store session id:', storeErr?.message || storeErr);
    }
    return NextResponse.json({ url: session.url, globeId: globe.id, priceCents: GREETING_PRICE_CENTS });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Could not start checkout. Please try again.' },
      { status: 502 },
    );
  }
});
