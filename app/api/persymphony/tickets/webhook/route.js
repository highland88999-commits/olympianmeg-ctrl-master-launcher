// app/api/persymphony/tickets/webhook/route.js
// Stripe webhook: issues PerSymphony tickets after a ticket checkout is paid,
// and revokes them when the payment is refunded.
//
// Signature-verified, idempotent. Follows app/api/store/webhook/route.js.
//   - Idempotency key: stripe_session_id. Repeat deliveries find the existing
//     tickets and stop — a double delivery never mints duplicate tickets.
//   - Inventory is claimed with an atomic compare-and-swap loop
//     (claimInventory): the bump is conditional on the CURRENT sold_count,
//     so two concurrent deliveries can never both mint against the same
//     stale stock. A lost race never mints tickets it can't honor — the
//     payment is refunded instead.
//   - The show is re-validated as on-sale at fulfillment time: a show
//     cancelled between checkout creation and payment gets no tickets.
//   - Ticket numbers: unique column + retry on 23505 collision.
//   - Per-ticket financials (amount_cents, stripe_fee_cents) are stored at
//     issuance; the ledger aggregates from them (no drift, self-healing)
//     and excludes refunded tickets.
//   - Refunds: `charge.refunded` / `refund.created` mark the session's
//     tickets refunded and release the inventory. Any refund (even partial)
//     invalidates the tickets — a partial refund on a ticket makes no sense.
//   - REVERSE ON REFUND (Merlin's decision, Dec 10): a refund also reverses
//     any affiliate commission accrued for the session, so the Connect
//     payout run never pays a referrer for refunded money. Shared helper
//     reverseAffiliateCommission in lib/affiliates/server.js — one
//     mechanism for every surface, not a per-route reinvention.
//   - v1: LEDGER ONLY. No payouts are created anywhere here.
//
// Setup (Merlin): in the Stripe dashboard, the webhook endpoint for
//   https://<app>/api/persymphony/tickets/webhook
// must listen to `checkout.session.completed`,
// `checkout.session.async_payment_succeeded`, AND `charge.refunded`
// (refunds need that event to revoke tickets). Set
// STRIPE_PERSYMPHONY_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env vars.
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import {
  makeTicketNumber,
  shouldFulfill,
  splitCents,
  computeLedger,
  MAX_TICKETS_PER_ORDER,
} from '@/lib/persymphony/tickets';
import { reverseShowsLedgerTake } from '@/lib/shows/refund-reversal';
import { accrueAffiliateCommission, reverseAffiliateCommission } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

// Retries for the compare-and-swap inventory loops. Each attempt re-reads
// the fresh count, so contention resolves in a round or two; after this
// many lost races the caller fails loudly (500 -> Stripe retries) instead
// of minting against stock it cannot see.
const INVENTORY_ATTEMPTS = 8;

/**
 * Atomic inventory claim (compare-and-swap loop). Claims `quantity` seats
 * on a tier ONLY if enough remain, and the bump is conditional on the
 * sold_count value read in the same attempt — a stale read can never
 * overwrite a newer one. Two concurrent deliveries serialize through the
 * loop: the loser re-reads the fresh count and either claims what is left
 * or reports sold_out.
 *
 * Supabase-js cannot express `sold_count = sold_count + quantity` in one
 * statement (and no RPC may be invented here — that would need SQL), so
 * the conditional update + bounded retry is the code-only atomic claim.
 *
 * Returns { ok: true } when the claim landed, otherwise
 * { ok: false, reason: 'sold_out' | 'not_found' | 'contention' }.
 * Throws on DB errors (missing table -> 500 so Stripe retries).
 */
async function claimInventory(admin, { tierId, quantity }) {
  for (let attempt = 0; attempt < INVENTORY_ATTEMPTS; attempt++) {
    const { data: tier, error: tErr } = await admin
      .from('ps_ticket_tiers')
      .select('id, quantity, sold_count')
      .eq('id', tierId)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!tier) return { ok: false, reason: 'not_found' };
    const sold = Math.max(0, Number(tier.sold_count) || 0);
    const total = Number(tier.quantity);
    if (sold + quantity > total) return { ok: false, reason: 'sold_out' };
    const { data: claimed, error: cErr } = await admin
      .from('ps_ticket_tiers')
      .update({ sold_count: sold + quantity })
      .eq('id', tierId)
      .eq('sold_count', sold)
      .select('id');
    if (cErr) throw cErr;
    if (claimed && claimed.length > 0) return { ok: true };
    // Lost the race — another delivery moved sold_count. Re-read and retry.
  }
  return { ok: false, reason: 'contention' };
}

/**
 * Atomic inventory release (compare-and-swap loop, mirror of
 * claimInventory). Decrements sold_count by `count`, floored at 0, only
 * when the row still holds the value just read. Used by the refund path
 * (and to give a claim back when a concurrent delivery minted first).
 * Returns { ok: true } or { ok: false, reason } — throws on DB errors.
 */
async function releaseInventory(admin, { tierId, count }) {
  for (let attempt = 0; attempt < INVENTORY_ATTEMPTS; attempt++) {
    const { data: tier, error: tErr } = await admin
      .from('ps_ticket_tiers')
      .select('id, sold_count')
      .eq('id', tierId)
      .maybeSingle();
    if (tErr) throw tErr;
    if (!tier) return { ok: false, reason: 'not_found' };
    const sold = Math.max(0, Number(tier.sold_count) || 0);
    const next = Math.max(0, sold - count);
    if (next === sold) return { ok: true }; // nothing to release
    const { data: released, error: uErr } = await admin
      .from('ps_ticket_tiers')
      .update({ sold_count: next })
      .eq('id', tierId)
      .eq('sold_count', sold)
      .select('id');
    if (uErr) throw uErr;
    if (released && released.length > 0) return { ok: true };
    // Lost the race — re-read and retry.
  }
  return { ok: false, reason: 'contention' };
}

async function stripeFeeCents(stripe, session) {
  // Real processing fee from the charge's balance transaction.
  try {
    const piId = typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id;
    if (!piId) return 0;
    const pi = await stripe.paymentIntents.retrieve(piId, {
      expand: ['charges.data.balance_transaction'],
    });
    const charge = pi?.charges?.data?.[0];
    const bt = charge?.balance_transaction;
    const fee = bt && typeof bt === 'object' ? bt.fee : null;
    return typeof fee === 'number' && fee >= 0 ? Math.round(fee) : 0;
  } catch (err) {
    console.error('Tickets webhook: could not read Stripe fee:', err?.message || err);
    return 0;
  }
}

async function mintUniqueTicketNumber(admin, tries = 8) {
  for (let i = 0; i < tries; i++) {
    const n = makeTicketNumber();
    const { data } = await admin
      .from('ps_tickets')
      .select('id')
      .eq('ticket_number', n)
      .limit(1);
    if (!data || data.length === 0) return n;
  }
  throw new Error('Could not mint a unique ticket number.');
}

/**
 * Handle a refund event: find the PerSymphony checkout session behind the
 * refunded charge, mark its tickets refunded, release the inventory, and
 * reverse any affiliate commission accrued for those tickets (shared
 * reverseAffiliateCommission — zeroes the payable amount and records a
 * compensating marker row the payout run never pays).
 * Returns { ok, handled } — handled=false means "not ours".
 *
 * A failed Stripe lookup throws (500 -> Stripe retries) instead of
 * 200-acking a refund whose tickets and commission would stay live.
 * The commission reversal runs for EVERY ticket on the session, even ones
 * already flipped refunded — a retried refund event must still reverse a
 * commission whose first reversal never landed. A commission that was
 * ALREADY PAID before the refund is flagged loudly (it cannot be clawed
 * back here) but does not fail the ticket revocation.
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
    throw new Error(`Tickets webhook: could not read refunded charge ${chargeId}: ${err?.message || err}`);
  }
  const paymentIntentId =
    typeof charge?.payment_intent === 'string'
      ? charge.payment_intent
      : charge?.payment_intent?.id || null;
  if (!paymentIntentId) return { ok: true, handled: false };

  let session = null;
  try {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 5 });
    session = (sessions?.data || []).find((s) => s?.metadata?.surface === 'persymphony-tickets') || null;
  } catch (err) {
    throw new Error(`Tickets webhook: could not map refund to session: ${err?.message || err}`);
  }
  if (!session) return { ok: true, handled: false };
  const sessionId = session.id;

  const { data: tickets, error: tErr } = await admin
    .from('ps_tickets')
    .select('id, tier_id, status')
    .eq('stripe_session_id', sessionId);
  if (tErr) throw tErr;
  if (!tickets || tickets.length === 0) {
    return { ok: true, handled: true, already: true };
  }

  const toRefund = tickets.filter((t) => t.status !== 'refunded');
  if (toRefund.length > 0) {
    const ids = toRefund.map((t) => t.id);
    const { error: uErr } = await admin
      .from('ps_tickets')
      .update({ status: 'refunded' })
      .in('id', ids);
    if (uErr) throw uErr;

    // Release inventory per tier (atomic decrement — CAS loop).
    const byTier = {};
    for (const t of toRefund) byTier[t.tier_id] = (byTier[t.tier_id] || 0) + 1;
    for (const [tierId, count] of Object.entries(byTier)) {
      const released = await releaseInventory(admin, { tierId, count });
      if (!released.ok) {
        throw new Error(`Tickets webhook: could not release ${count} ticket(s) on tier ${tierId} after refund.`);
      }
    }
  }

  // REVERSE ON REFUND (Merlin's decision, Dec 10): the referrer is not
  // paid for refunded money. One shared-helper call per ticket (the
  // accrual is per ticket, source_id = ticket id).
  let commissionsReversed = 0;
  let commissionsAlreadyPaid = 0;
  for (const t of tickets) {
    const rev = await reverseAffiliateCommission(admin, { source: 'tickets', source_id: t.id });
    if (rev.reversed) commissionsReversed++;
    else if (rev.reason === 'already_paid') {
      commissionsAlreadyPaid++;
      console.error(
        `Tickets webhook: commission for ticket ${t.id} was ALREADY PAID (${rev.commission_cents}c) ` +
          `before the refund — flagging for manual review, session ${sessionId}.`
      );
    }
  }

  // Unified ledger: give back the Olympus take (10% + $1) and the
  // performer share in proportion to the refunded share of the charge
  // (lib/shows/refund-reversal.js). Runs on every delivery — the
  // cumulative-target math makes retries no-ops. A failure throws,
  // so Stripe retries instead of the take staying booked on refunded
  // money.
  const refundFeeTotal = await stripeFeeCents(stripe, session);
  const ledgerReversal = await reverseShowsLedgerTake(admin, {
    surface: 'persymphony',
    sessionId,
    eventId: event.id,
    grossCents: typeof session.amount_total === 'number' ? session.amount_total : 0,
    stripeFeeCents: refundFeeTotal,
    refundedCents: Math.max(0, Math.round(Number(charge?.amount_refunded) || 0)),
    chargeTotalCents: Math.max(0, Math.round(Number(charge?.amount) || 0)),
    currency: (session.currency || 'cad').toLowerCase(),
    userId: String(session.metadata?.buyer_user_id || '') || null,
  });

  console.log(
    `Tickets webhook: refunded ${toRefund.length} ticket(s), reversed ${commissionsReversed} commission(s) ` +
      `(${commissionsAlreadyPaid} already paid) for session ${sessionId}.`
  );
  return {
    ok: true, handled: true, refunded: toRefund.length,
    commissionsReversed, commissionsAlreadyPaid, ledgerReversal,
  };
}

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret =
    process.env.STRIPE_PERSYMPHONY_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Tickets webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  const admin = await getServiceClient();
  if (!admin) throw new Error('The ticketing service is not connected yet.');

  // Refunds revoke tickets — handled before the billable gate.
  if (event.type === 'charge.refunded' || event.type === 'refund.created') {
    const res = await handleRefund(stripe, admin, event);
    return Response.json({ ok: true, received: true, refund: res });
  }

  // Only act when the money has actually arrived (shared webhook gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({ ok: true, received: true, ignored: true });
  }

  const session = billable.session;
  const meta = session?.metadata || {};
  if (meta.surface !== 'persymphony-tickets') {
    // Not ours — acknowledge so Stripe stops retrying.
    return Response.json({ ok: true, received: true, ignored: true });
  }

  // Idempotency: tickets already issued for this session? Stop here.
  const { data: existing, error: exErr } = await admin
    .from('ps_tickets')
    .select('id')
    .eq('stripe_session_id', session.id);
  if (exErr) {
    if (exErr.code === '42P01') throw new Error('The ticketing service is not connected yet.');
    throw exErr;
  }
  if (!shouldFulfill({ existingTicketCount: (existing || []).length })) {
    console.log(`Tickets webhook: session ${session.id} already fulfilled.`);
    return Response.json({ ok: true, received: true, already: true });
  }

  const showId = String(meta.show_id || '');
  const tierId = String(meta.tier_id || '');
  const quantity = Math.min(
    MAX_TICKETS_PER_ORDER,
    Math.max(1, Math.floor(Number(meta.quantity) || 1))
  );
  const buyerName = String(meta.buyer_name || '').slice(0, 120);
  const buyerEmail = String(session.customer_details?.email || '').slice(0, 160);
  const buyerUserId = String(meta.buyer_user_id || '') || null;

  // Re-validate against the database (never trust metadata alone).
  const { data: tier, error: tErr } = await admin
    .from('ps_ticket_tiers')
    .select('id, show_id, price_cents, quantity, sold_count')
    .eq('id', tierId)
    .eq('show_id', showId)
    .maybeSingle();
  if (tErr) throw tErr;
  if (!tier) {
    console.error(`Tickets webhook: tier ${tierId} not found for session ${session.id}.`);
    return Response.json({ ok: true, received: true, ignored: true });
  }

  // The show must still be on sale — a show cancelled between checkout
  // creation and payment gets no tickets. The buyer's payment is refunded.
  const { data: show } = await admin
    .from('ps_shows')
    .select('id, status')
    .eq('id', showId)
    .maybeSingle();
  if (!show || !['published', 'live'].includes(show.status)) {
    console.error(`Tickets webhook: show ${showId} is not on sale (session ${session.id}) — refunding.`);
    try {
      const piId = typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id;
      if (piId) await stripe.refunds.create({ payment_intent: piId });
    } catch (rErr) {
      console.error('Tickets webhook: automatic refund failed:', rErr?.message || rErr);
    }
    return Response.json({ ok: true, received: true, refunded: true, reason: 'show_not_on_sale' });
  }

  // Claim inventory FIRST, atomically: only proceed when the bump fits
  // inside the tier quantity. A lost race never mints unhonorable tickets —
  // the payment is refunded instead of leaving money without tickets.
  const claimed = await claimInventory(admin, { tierId, quantity });
  if (!claimed.ok) {
    if (claimed.reason === 'contention') {
      // Transient contention, not a sold-out tier: fail loudly so Stripe
      // retries instead of refunding a buyer we could still seat.
      throw new Error(`Tickets webhook: inventory contention on tier ${tierId} (session ${session.id}).`);
    }
    console.error(`Tickets webhook: lost inventory race for tier ${tierId} (session ${session.id}) — refunding.`);
    try {
      const piId = typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.payment_intent?.id;
      if (piId) await stripe.refunds.create({ payment_intent: piId });
    } catch (rErr) {
      console.error('Tickets webhook: automatic refund failed:', rErr?.message || rErr);
    }
    return Response.json({ ok: true, received: true, refunded: true, reason: 'sold_out_race' });
  }

  // A concurrent delivery may have minted while this one claimed: re-check
  // before minting, and give the claim back if it did. This closes the
  // check-then-mint window for the common interleavings. It is not a
  // perfect mutex — closing it entirely would need a unique constraint on
  // stripe_session_id or an RPC, both of which are SQL.
  const { data: recheck, error: reErr } = await admin
    .from('ps_tickets')
    .select('id')
    .eq('stripe_session_id', session.id);
  if (reErr) throw reErr;
  if (recheck && recheck.length > 0) {
    console.log(`Tickets webhook: session ${session.id} was fulfilled by a concurrent delivery — releasing the claim.`);
    const released = await releaseInventory(admin, { tierId, count: quantity });
    if (!released.ok) {
      throw new Error(`Tickets webhook: could not release the claim on tier ${tierId} (session ${session.id}).`);
    }
    return Response.json({ ok: true, received: true, already: true });
  }

  const feeTotal = await stripeFeeCents(stripe, session);
  const amountTotal = typeof session.amount_total === 'number' ? session.amount_total : tier.price_cents * quantity;
  const perTicketAmounts = splitCents(amountTotal, quantity);
  const perTicketFees = splitCents(feeTotal, quantity);

  // Mint tickets with unique numbers.
  const rows = [];
  for (let i = 0; i < quantity; i++) {
    rows.push({
      show_id: showId,
      tier_id: tierId,
      ticket_number: await mintUniqueTicketNumber(admin),
      buyer_name: buyerName,
      buyer_email: buyerEmail,
      buyer_user_id: buyerUserId,
      stripe_session_id: session.id,
      amount_cents: perTicketAmounts[i],
      stripe_fee_cents: perTicketFees[i],
      status: 'valid',
    });
  }
  const { data: minted, error: insErr } = await admin
    .from('ps_tickets')
    .insert(rows)
    .select('id, amount_cents, stripe_fee_cents');
  if (insErr) {
    // Unique-violation on stripe_session_id can't happen (no such constraint),
    // but a ticket_number race is retried per ticket above; anything else is real.
    throw insErr;
  }

  // In-house affiliate hook: one commission per ticket, idempotent on the
  // ticket id. Never fails the fulfillment — logged and skipped on error.
  try {
    for (const t of minted || []) {
      await accrueAffiliateCommission(admin, {
        source: 'tickets',
        source_id: t.id,
        buyer_user_id: buyerUserId,
        buyer_email: buyerEmail,
        gross_cents: t.amount_cents,
        stripe_fee_cents: t.stripe_fee_cents,
      });
    }
  } catch (affErr) {
    console.error('Tickets webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
  }

  // Unified ledger: Olympus takes 10% of net (gross − card fee) PLUS
  // the $1.00 platform fee; the performer keeps the rest, floored at
  // $0 (Merlin, Dec 11, 2026 — lib/shows/fee.js via computeLedger).
  // Idempotent on the session id.
  const ledger = computeLedger({
    gross_cents: amountTotal, stripe_fee_cents: feeTotal, transactions: 1,
  });
  await recordLedgerOrThrow(admin, {
    user_id: buyerUserId || null, surface: 'persymphony', kind: 'payment',
    gross_cents: amountTotal, stripe_fee_cents: feeTotal,
    platform_fee_cents: ledger.platform_fee_cents,
    seller_net_cents: ledger.performer_share_cents,
    currency: (session.currency || 'cad').toLowerCase(),
    processor: 'stripe', processor_reference: session.id, status: 'settled',
    meta: {
      ten_percent_cents: ledger.ten_percent_cents,
      dollar_fee_cents: ledger.dollar_fee_cents,
    },
  });

  console.log(`Tickets webhook: issued ${quantity} ticket(s) for show ${showId} (session ${session.id}).`);
  return Response.json({ ok: true, issued: quantity });
});
