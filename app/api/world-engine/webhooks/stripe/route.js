// World Engine — Stripe webhook: credits purchased Aether (server-side only).
//
// POST /api/world-engine/webhooks/stripe
//
// Fixes vs the original:
// - The original accepted UNSIGNED payloads whenever STRIPE_WEBHOOK_SECRET
//   was unset, letting anyone credit themselves. The secret is now required;
//   unsigned or mis-signed events are rejected outright. (Do not regress.)
// - Idempotency: Stripe retries events. Processed event ids are recorded in
//   `world_engine_events` first, so a retried event can never double-credit.
// - Exact tier mapping: the token amount comes from the tier id stored in the
//   Checkout metadata (set server-side at checkout time), not from an
//   amount_total threshold guess.
// - Affiliate commission is computed on session.amount_total — the money
//   actually charged, after any gold discount — not on the full tier price.
//   The referrer is never credited on money the buyer never paid.
// - The Aether credit is an atomic increment (compare-and-swap loop), not
//   a read-modify-write: concurrent purchases for the same user can no
//   longer lose a credit. No RPC is used (that would need SQL); the
//   conditional update below is the code-only guard.
// - REVERSE ON REFUND (Merlin's decision, Dec 10): charge.refunded /
//   refund.created reverses the affiliate commission for that purchase via
//   the shared reverseAffiliateCommission helper
//   (lib/affiliates/server.js), so the Connect payout run never pays a
//   referrer for refunded money. The Aether credit itself is NOT revoked
//   here — that is a separate decision Merlin has not made.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { tierById } from '@/lib/world-engine/economy';
import { getAdminClient } from '@/lib/world-engine/server';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import { accrueAffiliateCommission, reverseAffiliateCommission, stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

// Retries for the compare-and-swap Aether credit loop. Each attempt re-reads
// the fresh balance, so contention resolves in a round or two; after this
// many lost races the credit fails loudly (500 -> Stripe retries) instead
// of writing a stale balance.
const CREDIT_ATTEMPTS = 8;

/**
 * Credit `tokens` Aether to a user as one atomic increment. A first
 * purchase inserts the row; every later purchase updates it ONLY when the
 * row still holds the balance just read (compare-and-swap). Two concurrent
 * purchases serialize through the loop instead of one overwriting the
 * other's credit with a stale balance. Throws on DB failure or repeated
 * contention — the caller releases the event claim so Stripe retries.
 */
async function creditAetherAtomic(admin, userId, tokens) {
  const now = new Date().toISOString();
  // Fast path for a first purchase: insert the row. A 23505 means a
  // concurrent purchase created it first — fall through to the CAS update.
  const { data: ledger, error: readError } = await admin
    .from('world_engine_credits')
    .select('tokens')
    .eq('user_id', userId)
    .single();
  if (readError && readError.code !== 'PGRST116') throw readError;
  if (!ledger) {
    const { error: insErr } = await admin
      .from('world_engine_credits')
      .insert({ user_id: userId, tokens, updated_at: now });
    if (!insErr) return { ok: true };
    if (insErr.code !== '23505') throw insErr;
  }
  for (let attempt = 0; attempt < CREDIT_ATTEMPTS; attempt++) {
    const { data: row, error: rErr } = await admin
      .from('world_engine_credits')
      .select('tokens')
      .eq('user_id', userId)
      .single();
    if (rErr) throw rErr;
    if (!row) throw new Error('World Engine: Aether balance row vanished mid-credit.');
    const current = Math.max(0, Number(row.tokens) || 0);
    const { data: updated, error: uErr } = await admin
      .from('world_engine_credits')
      .update({ tokens: current + tokens, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('tokens', current)
      .select('user_id');
    if (uErr) throw uErr;
    if (updated && updated.length > 0) return { ok: true };
    // Lost the race — re-read the fresh balance and retry.
  }
  throw new Error('World Engine: could not credit Aether after repeated contention.');
}

/**
 * Handle a refund event: find the World Engine checkout session behind the
 * refunded charge and reverse the affiliate commission accrued for it
 * (shared reverseAffiliateCommission — zeroes the payable amount and
 * records a compensating marker row the payout run never pays), so the
 * Connect payout run never pays a referrer for refunded money.
 * Returns { ok, handled } — handled=false means "not ours".
 *
 * The Aether credit is deliberately NOT revoked here — Merlin has not
 * decided that a refunded purchase loses its Aether. A commission that
 * was ALREADY PAID before the refund is flagged loudly (it cannot be
 * clawed back here) but does not fail the refund handling.
 * A failed Stripe lookup throws (500 -> Stripe retries) instead of
 * 200-acking a refund whose commission would stay payable.
 */
async function handleRefund(stripe, admin, event) {
  let chargeId = null;
  if (event.type === 'charge.refunded') {
    chargeId = event?.data?.object?.id || null;
  } else if (event.type === 'refund.created') {
    chargeId = event?.data?.object?.charge || null;
  }
  if (!chargeId) return { ok: true, handled: false };

  let charge;
  try {
    charge = await stripe.charges.retrieve(chargeId);
  } catch (err) {
    throw new Error(`World Engine webhook: could not read refunded charge ${chargeId}: ${err?.message || err}`);
  }
  const paymentIntentId =
    typeof charge?.payment_intent === 'string'
      ? charge.payment_intent
      : charge?.payment_intent?.id || null;
  if (!paymentIntentId) return { ok: true, handled: false };

  let session = null;
  try {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 5 });
    session = (sessions?.data || []).find((s) => s?.metadata?.world_engine_tier) || null;
  } catch (err) {
    throw new Error(`World Engine webhook: could not map refund to session: ${err?.message || err}`);
  }
  if (!session) return { ok: true, handled: false };

  // REVERSE ON REFUND: the referrer is not paid for refunded money.
  const rev = await reverseAffiliateCommission(admin, { source: 'world-engine', source_id: session.id });
  const commissionsAlreadyPaid = rev.reason === 'already_paid' ? 1 : 0;
  if (commissionsAlreadyPaid) {
    console.error(
      `World Engine webhook: commission for session ${session.id} was ALREADY PAID (${rev.commission_cents}c) ` +
        `before the refund — flagging for manual review.`
    );
  }
  console.log(
    `World Engine webhook: refund for session ${session.id} — reversed ${rev.reversed ? 1 : 0} commission(s).`
  );
  return { ok: true, handled: true, commissionsReversed: rev.reversed ? 1 : 0, commissionsAlreadyPaid };
}

async function loadStripe() {
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export const POST = apiGuard(async function POST(request) {
  const webhookSecret = process.env.STRIPE_WE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error('World Engine webhook: STRIPE_WE_WEBHOOK_SECRET / STRIPE_WEBHOOK_SECRET is not set; rejecting event.');
    return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Card payments are not connected yet.' }, { status: 503 });
  }

  const signature = request.headers.get('stripe-signature');
  const bodyText = await request.text();
  const stripe = await loadStripe();

  let event;
  try {
    event = stripe.webhooks.constructEvent(bodyText, signature, webhookSecret);
  } catch (err) {
    console.error(`World Engine webhook signature verification failed: ${err.message}`);
    return NextResponse.json({ error: 'Invalid signature.' }, { status: 400 });
  }

  const admin = await getAdminClient();
  if (!admin) return NextResponse.json({ error: 'Service not configured.' }, { status: 503 });

  // Refunds reverse the affiliate commission — handled before the billable
  // gate (a refund is not a billable checkout event). The dashboard
  // endpoint must be subscribed to charge.refunded / refund.created for
  // this to fire; without that subscription a refunded purchase keeps its
  // commission. A failed reversal throws (500 -> Stripe retries).
  if (event.type === 'charge.refunded' || event.type === 'refund.created') {
    const res = await handleRefund(stripe, admin, event);
    return NextResponse.json({ received: true, refund: res }, { status: 200 });
  }

  // Only act when the money has actually arrived (shared webhook gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return NextResponse.json(
      { received: true, ...(billable.reason === 'unpaid' ? { pending_payment: true } : {}) },
      { status: 200 }
    );
  }
  const session = billable.session;

  const userId = session.metadata?.supabase_user_id || session.client_reference_id;
  const tier = tierById(session.metadata?.world_engine_tier);

  if (!userId || !tier) {
    console.error('World Engine webhook: session missing user id or tier.', session.id);
    return NextResponse.json({ error: 'Missing purchase details.' }, { status: 400 });
  }

  // Idempotency: claim the event id first. If it is already there, this is a
  // retry and the user was already credited.
  const { error: claimError } = await admin
    .from('world_engine_events')
    .insert({ id: event.id, type: event.type, user_id: userId, tier_id: tier.id });
  if (claimError) {
    if (claimError.code === '23505') {
      return NextResponse.json({ received: true, duplicate: true }, { status: 200 });
    }
    console.error('World Engine webhook: could not record event:', claimError.message);
    return NextResponse.json({ error: 'Fulfillment error.' }, { status: 500 });
  }

  // If the credit fails after the claim, release the claim so a Stripe retry
  // re-attempts the grant instead of being mistaken for a duplicate.
  async function releaseClaim() {
    try {
      await admin.from('world_engine_events').delete().eq('id', event.id);
    } catch { /* best-effort; the claim row is evidence for support */ }
  }

  // Credit the exact tier amount — atomic increment (compare-and-swap),
  // never a stale-balance overwrite.
  try {
    await creditAetherAtomic(admin, userId, tier.tokens);
  } catch (err) {
    console.error('World Engine webhook: credit failed:', err.message);
    await releaseClaim();
    return NextResponse.json({ error: 'Fulfillment error.' }, { status: 500 });
  }

  console.log(`World Engine: credited ${tier.tokens} Aether to ${userId} (event ${event.id}).`);

  // Real Stripe fee, read once — the affiliate hook and the ledger
  // row share it (never estimated).
  let feeCents = 0;
  try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
  // In-house affiliate hook: 10% of the house's net (revenue - fees).
  // Commission is on the money actually charged — session.amount_total,
  // after any gold discount — never the full tier price. source_id is the
  // Checkout session id (not the event id) so a later refund can find and
  // reverse this commission, and so completed + async_payment_succeeded
  // for the same session cannot accrue twice.
  try {
    await accrueAffiliateCommission(admin, {
      source: 'world-engine',
      source_id: session.id,
      buyer_user_id: userId,
      buyer_email: session.customer_details?.email || '',
      gross_cents: typeof session.amount_total === 'number' ? session.amount_total : 0,
      stripe_fee_cents: feeCents,
    });
  } catch (affErr) {
    console.error('World Engine webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
  }
  // Unified ledger: Merlin takes 10% of net (gross − fee, after any gold
  // discount); the rest is the aether sale's value. Idempotent on the
  // session id.
  const weGross = typeof session.amount_total === 'number' ? session.amount_total : 0;
  const weNet = Math.max(0, weGross - feeCents);
  const weFee = Math.round(weNet * 0.10);
  await recordLedgerOrThrow(admin, {
    user_id: userId, surface: 'world-engine', kind: 'payment',
    gross_cents: weGross, stripe_fee_cents: feeCents,
    platform_fee_cents: weFee, seller_net_cents: weNet - weFee,
    currency: (session.currency || 'cad').toLowerCase(),
    processor: 'stripe', processor_reference: session.id, status: 'settled',
  });
  return NextResponse.json({ received: true }, { status: 200 });
});
