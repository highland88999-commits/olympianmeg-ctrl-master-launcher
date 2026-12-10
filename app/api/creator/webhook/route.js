// app/api/creator/webhook/route.js
// Stripe webhook for creator sales: on a PAID checkout session with
// creator_sale metadata, credit the seller's wallet net of fees
// (lib/creator/ledger.js creditCreatorSale) and mark the listing sold.
//
// Set STRIPE_CREATOR_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env and register this endpoint in the Stripe dashboard with
// `checkout.session.completed`, `checkout.session.async_payment_succeeded`
// and `charge.refunded`. Idempotent: the wallet ledger's unique
// `reference` on the session id makes redelivery safe; refunds claw the
// credit back proportionally, also idempotent per Stripe event id.
//
// Live-product note (Dec 10): creator sales are fixed here but NOT
// announced as a live product — there is still no buyer UI (no browse /
// buy page reaches POST /api/creator/buy), so nothing new is wired or
// advertised until a UI exists. The webhook is the settlement for the
// route as and when a UI lands.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

import { getServiceClient } from '@/lib/wallet/server';
import {
  parseCreatorSale,
  creditCreatorSale,
  creatorSaleReference,
  CREATOR_SALE_PROGRAM,
} from '@/lib/creator/ledger';
import { stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import { debitWallet, getOrCreateWallet, availableCents } from '@/lib/wallet/ledger';

async function loadStripe() {
  const mod = await import('stripe');
  const Stripe = mod.default || mod.Stripe || mod;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

export const POST = apiGuard(async function POST(req) {
  const webhookSecret =
    process.env.STRIPE_CREATOR_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return new Response('Webhook not configured.', { status: 503 });
  if (!process.env.STRIPE_SECRET_KEY) {
    return new Response('Card payments are not connected yet.', { status: 503 });
  }

  const stripe = await loadStripe();
  const rawBody = await req.text();
  const signature = req.headers.get('stripe-signature');

  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error('Creator webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Refunds are a separate event family: a refunded sale must not keep
  // the seller's wallet credit. Handled before the paid-only gate below
  // (a charge.refunded event is never a billable checkout session).
  if (event.type === 'charge.refunded') {
    try {
      const outcome = await handleCreatorRefund(stripe, event);
      if (!outcome.handled) {
        return Response.json({ ok: true, received: true, ignored: true });
      }
      return Response.json({ ok: true, received: true, creator_refund: outcome.result });
    } catch (err) {
      console.error('Creator webhook: refund handling failed (not acknowledged; Stripe will retry):', err?.message || err);
      return Response.json({ ok: false, error: 'Refund handling failed.' }, { status: 500 });
    }
  }

  // Only act when the money has actually arrived (shared webhook gate):
  // `checkout.session.completed` with payment still pending is acked and
  // fulfilled later via `checkout.session.async_payment_succeeded`.
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({
      ok: true,
      received: true,
      ...(billable.reason === 'unpaid' ? { pending_payment: true } : {}),
    });
  }

  const session = billable.session;
  const meta = session?.metadata || {};
  const sale = parseCreatorSale(meta);
  if (!sale || meta.surface !== 'creator') {
    return Response.json({ ok: true, received: true, ignored: 'not-a-creator-sale' });
  }

  const admin = await getServiceClient();
  if (!admin) {
    console.error('Creator webhook: wallet service not connected; Stripe will retry.');
    return new Response('Wallet service unavailable.', { status: 503 });
  }

  // Fail loudly if the creator_sales table does not exist: the sale row
  // is part of the fulfilment, and a missing table must 500 (Stripe
  // retries) rather than credit the wallet and silently drop the
  // record. Probed BEFORE any money moves, so a missing table leaves
  // nothing half-settled behind.
  const { error: probeErr } = await admin.from('creator_sales').select('id').limit(1);
  if (probeErr) {
    console.error('Creator webhook: creator_sales table not provisioned — failing loudly so Stripe retries:', probeErr.message || probeErr);
    return new Response('Creator sales table is not provisioned yet.', { status: 500 });
  }

  // Real Stripe fee from the charge's balance transaction — never estimated.
  let feeCents = 0;
  try {
    feeCents = await stripeFeeCents(stripe, session);
  } catch (err) {
    console.error('Creator webhook: could not read Stripe fee, using 0:', err?.message || err);
  }

  const buyerUserId = String(meta.buyer_user_id || '').trim() || null;
  const itemLabel = String(meta.creator_item_label || '').slice(0, 200);

  try {
    const outcome = await creditCreatorSale(admin, {
      sessionId: session.id,
      sellerUserId: sale.sellerUserId,
      listingId: sale.listingId,
      grossCents: sale.priceCents,
      stripeFeeCents: feeCents,
      itemLabel,
    });
    // Stamp the buyer on the sale row for the seller's records.
    if (buyerUserId) {
      await admin
        .from('creator_sales')
        .update({ buyer_user_id: buyerUserId })
        .eq('stripe_session_id', session.id);
    }
    // Mark the listing sold (one world, one buyer).
    await admin
      .from('creator_listings')
      .update({ status: 'sold' })
      .eq('id', sale.listingId)
      .eq('status', 'active');

    // Unified ledger: one payment row per sale. Idempotent on the
    // session id, so a redelivery is a no-op duplicate.
    await recordLedgerOrThrow(admin, {
      user_id: sale.sellerUserId, surface: 'creator', kind: 'payment',
      gross_cents: sale.priceCents, stripe_fee_cents: feeCents,
      platform_fee_cents: outcome.breakdown ? outcome.breakdown.platformFeeCents : 100,
      seller_net_cents: outcome.netCents,
      currency: (session.currency || 'cad').toLowerCase(),
      processor: 'stripe', processor_reference: session.id, status: 'settled',
    });

    console.log(
      `Creator webhook: sale ${session.id} — seller ${sale.sellerUserId} credited ` +
        `${outcome.netCents}c net.`
    );
    return Response.json({ ok: true, received: true, credited: outcome.credited, net_cents: outcome.netCents });
  } catch (err) {
    // Idempotent re-credit: the ledger reference guard throws on duplicate.
    // Treat "already credited" as success so Stripe stops retrying.
    const msg = String(err?.message || '');
    if (msg.includes('duplicate') || msg.includes('unique')) {
      console.log(`Creator webhook: sale ${session.id} already credited — ack.`);
      return Response.json({ ok: true, received: true, duplicate: true });
    }
    console.error('Creator webhook: credit failed (not acknowledged; Stripe will retry):', msg);
    return new Response('Credit failed.', { status: 500 });
  }
});

// ===========================================================================
// CREATOR-SALE REFUND CLAWBACK — mirrors lib/store/creator-payouts.js
// reverseCreatorSale, keyed on this surface's own credit reference
// (`creator-sale:credit:<session>` from lib/creator/ledger.js).
//
// A `charge.refunded` event carries the Charge (payment_intent +
// amount_refunded, cumulative) but no checkout metadata, so the session
// is resolved through Stripe by payment intent — the only trustworthy
// link back to the server-stamped creator metadata. The clawback is
// proportional to how much of the charge came back; every step is
// idempotent (reversal rows key on the Stripe event id, and the total
// already reversed is subtracted before debiting), so a retry after a
// partial failure can never double-claw. A shortfall (the seller spent
// the credit first) is logged, not 500-looped — retrying cannot conjure
// spent funds back. No affiliate commission is accrued anywhere on the
// creator path, so there is no commission to reverse on refund.
// ===========================================================================
async function handleCreatorRefund(stripe, event) {
  const charge = event?.data?.object || {};
  const paymentIntentId =
    typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id || null;
  if (!paymentIntentId) return { handled: false };
  const refundedCents = Math.max(0, Math.round(Number(charge.amount_refunded) || 0));
  const chargeTotalCents = Math.max(0, Math.round(Number(charge.amount) || 0));

  const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
  const session = sessions?.data?.[0];
  if (!session) return { handled: false };
  const meta = session.metadata || {};
  if (meta.surface !== 'creator' || !parseCreatorSale(meta)) return { handled: false };

  const admin = await getServiceClient();
  if (!admin) throw new Error('service client unavailable');
  const result = await reverseCreatorSaleCredit(admin, {
    sessionId: session.id,
    eventId: event.id,
    refundedCents,
    chargeTotalCents,
  });
  if (result.reversed) {
    console.log(
      `Creator webhook: sale credit reversed ${result.amountCents}c (refund, session ${session.id}` +
        `${result.shortfallCents ? `, ${result.shortfallCents}c unrecovered — see the ledger note` : ''}).`
    );
  } else if (result.reason === 'insufficient_balance') {
    console.error(
      `Creator webhook: refund for session ${session.id} could not recover ` +
        `${result.shortfallCents}c — the seller's wallet balance was spent or released first. Noted for Merlin.`
    );
  }
  return { handled: true, result };
}

/** Wallet-ledger idempotency reference for one reversal event. */
function creatorReversalReference(sessionId, eventId) {
  return `creator-sale:refund:${String(sessionId || '').trim()}:${String(eventId || '').trim()}`;
}

/** Reference prefix covering every reversal row for one sale. */
function creatorReversalPrefix(sessionId) {
  return `creator-sale:refund:${String(sessionId || '').trim()}:`;
}

/**
 * Proportional clawback target: the credited net, scaled by the share of
 * the charge that came back. Full refund -> the whole net; partial ->
 * the matching share; no refund -> 0.
 */
function creatorClawbackTargetCents({ netCreditedCents, refundedCents, chargeTotalCents } = {}) {
  const net = Math.max(0, Math.round(Number(netCreditedCents) || 0));
  const refunded = Math.max(0, Math.round(Number(refundedCents) || 0));
  const total = Math.round(Number(chargeTotalCents) || 0);
  if (net <= 0 || refunded <= 0) return 0;
  if (total <= 0) return net;
  return Math.min(net, Math.round((net * Math.min(refunded, total)) / total));
}

async function reverseCreatorSaleCredit(admin, { sessionId, eventId, refundedCents, chargeTotalCents }) {
  const { data: creditRow, error: creditErr } = await admin
    .from('wallet_transactions')
    .select('id, user_id, amount_cents')
    .eq('reference', creatorSaleReference(sessionId))
    .maybeSingle();
  if (creditErr) throw new Error(`Creator reversal lookup failed: ${creditErr.message}`);
  if (!creditRow) {
    // Zero-net sale (fees consumed the price) or never a creator sale:
    // nothing was credited, so there is nothing to claw back.
    return { reversed: false, reason: 'no_credit_found' };
  }
  const sellerUserId = creditRow.user_id;
  const netCredited = Math.max(0, Math.round(Number(creditRow.amount_cents) || 0));

  const { data: priorRows, error: priorErr } = await admin
    .from('wallet_transactions')
    .select('amount_cents')
    .eq('user_id', sellerUserId)
    .eq('kind', 'debit')
    .like('reference', `${creatorReversalPrefix(sessionId)}%`);
  if (priorErr) throw new Error(`Creator reversal history lookup failed: ${priorErr.message}`);
  const alreadyReversed = (priorRows || []).reduce(
    (sum, r) => sum + Math.max(0, Math.round(Number(r.amount_cents) || 0)),
    0
  );

  const target = creatorClawbackTargetCents({
    netCreditedCents: netCredited,
    refundedCents,
    chargeTotalCents,
  });
  const delta = target - alreadyReversed;
  if (delta <= 0) {
    return { reversed: false, reason: 'already_reversed', targetCents: target, alreadyReversedCents: alreadyReversed };
  }

  const wallet = await getOrCreateWallet(admin, sellerUserId);
  const available = availableCents(wallet);
  const debitAmount = Math.min(delta, available);
  const shortfall = delta - debitAmount;
  if (debitAmount <= 0) {
    return {
      reversed: false,
      reason: 'insufficient_balance',
      targetCents: target,
      alreadyReversedCents: alreadyReversed,
      shortfallCents: delta,
    };
  }

  const res = await debitWallet(admin, sellerUserId, {
    program: CREATOR_SALE_PROGRAM,
    amountCents: debitAmount,
    reason:
      `Creator sale reversal — refund of session ${sessionId} (clawing back $${(debitAmount / 100).toFixed(2)} of the ` +
      `$${(netCredited / 100).toFixed(2)} credited)` +
      (shortfall > 0
        ? ` — $${(shortfall / 100).toFixed(2)} unrecovered: the wallet balance was spent or released before this reversal landed`
        : ''),
    reference: creatorReversalReference(sessionId, eventId),
  });
  if (res.duplicate) {
    return { reversed: false, reason: 'duplicate', duplicate: true, targetCents: target, alreadyReversedCents: alreadyReversed };
  }
  return {
    reversed: true,
    amountCents: debitAmount,
    targetCents: target,
    alreadyReversedCents: alreadyReversed,
    shortfallCents: shortfall,
    transaction: res.transaction,
  };
}
