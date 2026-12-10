// app/api/luge/checkout/confirm/route.js
// POST /api/luge/checkout/confirm { sessionId }
//   -> { ok: true, paid: true, granted } when the Stripe session is paid,
//      { ok: true, paid: false } otherwise.
//
// Confirm-on-return (Globes pattern): when the rider comes back from
// Stripe Checkout, the Luge page asks this route whether the money
// actually arrived — without waiting for the webhook. The route reads
// the session straight from Stripe (never trusts a client claim) and,
// if it is paid for this rider's arsenal, grants it with the same
// idempotent upsert the webhook uses, so a confirm and a webhook
// delivery can never grant the arsenal twice. The webhook remains the
// primary path; this is the fallback when it is late or unconfigured
// (the webhook secret is missing live, so today this is the only path
// that can grant on return).
//
// Affiliate commission stays with the webhook only: the webhook
// accrues it keyed by event id, and accruing here too (keyed by
// session id) could pay the referrer twice for one purchase.
import Stripe from 'stripe';
import { getAdminClient, getUserFromRequest, jsonError } from '../../_server.js';
import { decideLugeConfirm, grantArsenal } from '@/lib/luge/confirm';
import { apiGuard } from '@/lib/api-guard';

export const POST = apiGuard(async function POST(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return jsonError(auth.error, auth.status);
  const { user } = auth;

  let body = {};
  try {
    body = await req.json();
  } catch {
    // Empty body: no session to confirm.
  }
  if (typeof body?.sessionId !== 'string' || !body.sessionId) {
    return jsonError('No checkout session to confirm.', 400);
  }

  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return jsonError('Card payments are not connected yet. Try again later.', 503);
  }
  const stripe = new Stripe(stripeKey);

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(body.sessionId);
  } catch {
    return Response.json({ ok: true, paid: false });
  }

  const decision = decideLugeConfirm({ session, userId: user.id });
  if (decision.action !== 'grant') {
    return Response.json({ ok: true, paid: false, reason: decision.reason });
  }

  let supabase;
  try {
    supabase = getAdminClient();
  } catch {
    return jsonError('The store is not available right now. Try again later.', 503);
  }

  try {
    const granted = await grantArsenal(supabase, user.id);
    return Response.json({ ok: true, paid: true, granted: granted.granted });
  } catch (err) {
    console.error('Luge confirm grant error:', err?.message || err);
    return jsonError('Could not unlock the arsenal. Please try again.', 500);
  }
});
