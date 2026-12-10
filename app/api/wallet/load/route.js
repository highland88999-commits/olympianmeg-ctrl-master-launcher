// app/api/wallet/load/route.js
// Load Wallet: Stripe Checkout (existing merchant pattern, CAD) that
// adds the paid amount to the user's CAD CREDIT balance — the
// separate stored-value balance for services (billboard ads), NOT
// the earnings wallet and NOT gold or aether.
//
// GET (no auth needed): { cardPayments } — plus, when signed in,
// { transactions } from the credit ledger (missing table → []).
// POST (signed in): { amountCents, idempotencyKey? } → { url } (Stripe Checkout).
// Amounts: $5 minimum, $1,000 maximum per load. One-time payment
// mode (a top-up is not a subscription); the Stripe price is created
// at checkout, like Fortress custom tiers. The webhook settles it.
//
// Idempotency: a retried POST must not create a second payable
// session. The route honours a client-supplied idempotencyKey (one
// UUID per Load tap) and otherwise reuses an open session for the
// same user + amount from the last 10 minutes, falling back to a
// key that is stable inside a 5-minute bucket (lib/wallet/load.js).
// The success URL carries the session id
// ({CHECKOUT_SESSION_ID}) so a late or lost webhook has a recovery
// path: the session can be looked up and settled from the return trip.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireUser } from '@/lib/wallet/server';
import { isMissingTable } from '@/lib/billboards/request-server';
import { loadIdempotencyKey, findReusableOpenSession } from '@/lib/wallet/load';

// NOTE: these are deliberately NOT exported. Next.js route modules
// may only export handlers (GET/POST) and route config (dynamic,
// revalidate, …) — an extra exported const fails the build's route
// type check on both Vercel projects.
const LOAD_MIN_CENTS = 500;
const LOAD_MAX_CENTS = 100000;

async function stripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_URL;
  if (env) return env.startsWith('http') ? env : `https://${env}`;
  return 'https://olympusverse.com';
}

export async function GET(req) {
  const base = { ok: true, cardPayments: Boolean(process.env.STRIPE_SECRET_KEY), transactions: [] };
  try {
    const admin = await getServiceClient();
    const user = await requireUser(req, admin);
    const { data, error } = await admin.from('wallet_credit_transactions')
      .select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
    if (!error) base.transactions = data || [];
  } catch {
    // Unauthed or missing table: cardPayments flag still answers.
  }
  return NextResponse.json(base);
}

export async function POST(req) {
  const guard = await apiGuard(req);
  if (!guard.ok) return NextResponse.json({ ok: false, error: guard.message }, { status: guard.status || 403 });
  const admin = await getServiceClient();
  let user;
  try {
    user = await requireUser(req, admin);
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message || 'Sign in to load your wallet.' }, { status: e.status || 401 });
  }
  const stripe = await stripeClient();
  if (!stripe) {
    return NextResponse.json({ ok: false, error: 'Card payments are not connected yet. Ask Merlin to connect Stripe.' }, { status: 503 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }
  const amount = Math.round(Number(body?.amountCents) || 0);
  if (!Number.isInteger(amount) || amount < LOAD_MIN_CENTS || amount > LOAD_MAX_CENTS) {
    return NextResponse.json({ ok: false, error: 'Load between $5 and $1,000 CAD at a time.' }, { status: 400 });
  }
  const origin = siteUrl();
  // A retried POST must not create a second payable session: reuse an
  // open session for the same user + amount when one exists. A list
  // failure must not block a load — the idempotency key below still
  // guards exact retries.
  let session = null;
  try {
    const listed = await stripe.checkout.sessions.list({
      limit: 100,
      created: { gte: Math.floor(Date.now() / 1000) - 600 },
    });
    session = findReusableOpenSession(listed?.data, { userId: user.id, amountCents: amount });
  } catch {
    session = null;
  }
  if (!session) {
    const price = await stripe.prices.create({
      currency: 'cad',
      unit_amount: amount,
      product_data: { name: 'Olympus wallet credit' },
    });
    session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: price.id, quantity: 1 }],
      client_reference_id: user.id,
      metadata: { surface: 'wallet-load', user_id: user.id },
      success_url: `${origin}/wallet?load=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/wallet?load=cancelled`,
    }, {
      idempotencyKey: loadIdempotencyKey({
        userId: user.id,
        amountCents: amount,
        clientKey: body?.idempotencyKey,
      }),
    });
  }
  return NextResponse.json({ ok: true, url: session.url });
}
