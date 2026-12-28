// app/api/trifold/checkout/route.js
// POST /api/trifold/checkout  (Authorization: Bearer <supabase token>)
//   -> { ok, url } Stripe Checkout for the 3-month trial -> $5.99/mo
//   -> { ok, entitled:true, url } when the account is already subscribed
//
// Merlin (2026-12-27): signup is connected to the user account. The
// account must be signed in; the subscription email is the ACCOUNT
// email (never a client-supplied string). Wallet balance checked
// server-side: if it covers the first month ($5.99) there is no card
// prompt (Stripe payment_method_collection 'if_required' — trial
// starts card-free); if not, Stripe Checkout prompts to add a card
// through their wallet — card data is stored on Stripe only, never
// in Olympus. Server-priced, webhook-verified, idempotent per account.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { TRIFOLD_TRIAL_DAYS } from '@/lib/trifold/constants';
import { getServiceClient } from '@/lib/trifold/server';
import { entitlementForUser } from '@/lib/trifold/entitlement';

function priceId() {
  const id = process.env.STRIPE_TRIFOLD_PRICE_ID;
  if (!id) throw new Error('Newsletter checkout is not configured yet (STRIPE_TRIFOLD_PRICE_ID).');
  return id;
}

async function loadStripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error('Card payments are not configured yet.');
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

function siteUrl(req) {
  const env = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_URL;
  if (env) return env.startsWith('http') ? env : `https://${env}`;
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  return host ? `https://${host}` : 'https://olympusverse.com';
}

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The newsletter service is not connected yet.');

  // Account-tied signup: a verified Olympus session is required.
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return Response.json(
      { ok: false, code: 'sign_in_required', error: 'Sign in to your Olympus account first — your subscription connects to your account.' },
      { status: 401 },
    );
  }
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data?.user?.email) {
    return Response.json(
      { ok: false, code: 'sign_in_required', error: 'Your session has expired. Sign in again to continue.' },
      { status: 401 },
    );
  }
  const user = data.user;
  const email = String(user.email).trim().toLowerCase();

  const ent = await entitlementForUser(admin, user);
  const base = siteUrl(req);
  if (ent.entitled) {
    // Already subscribed on this account — no second subscription.
    return Response.json({ ok: true, entitled: true, url: `${base}/trifold/welcome` });
  }

  const stripe = await loadStripe();
  const walletCovers = ent.walletCoversFirstMonth;
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: email,
    client_reference_id: user.id,
    line_items: [{ price: priceId(), quantity: 1 }],
    // Balance covers the first month -> no card prompt. Otherwise
    // Stripe collects the card (stored on Stripe, never Olympus).
    ...(walletCovers ? { payment_method_collection: 'if_required' } : {}),
    subscription_data: {
      trial_period_days: TRIFOLD_TRIAL_DAYS,
      description: `TRIFOLD newsletter — ${TRIFOLD_TRIAL_DAYS} days free, then $5.99/month. Cancel anytime.`,
      metadata: { product: 'trifold', user_id: user.id, wallet_covers_first_month: walletCovers ? 'true' : 'false' },
    },
    metadata: { product: 'trifold', user_id: user.id, wallet_covers_first_month: walletCovers ? 'true' : 'false' },
    success_url: `${base}/trifold/welcome?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/trifold#pricing`,
  }, {
    // One open checkout per account per day-bucket: retries reuse it.
    idempotencyKey: `trifold-checkout-${user.id}-${Math.floor(Date.now() / 86400000)}`,
  });
  return Response.json({ ok: true, url: session.url, walletCoversFirstMonth: walletCovers });
});
