// app/api/gallery/webhook/route.js
// Stripe webhook: credits a gallery account after a credit-pack checkout,
// and takes the pack back when the charge is refunded. Signature-verified,
// idempotent. Follows app/api/store/webhook/route.js.
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://<app>/api/gallery/webhook
// listening to `checkout.session.completed` +
// `checkout.session.async_payment_succeeded` + `charge.refunded`, and set
// STRIPE_GALLERY_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env vars. Nothing is registered in Stripe by this code —
// scaffold only, per the rollout plan.
//
// Download tokens: app/api/gallery/redeem/route.js and
// app/api/gallery/download/[token]/route.js already read the dedicated
// GALLERY_DOWNLOAD_SECRET for the token HMAC, falling back to
// STRIPE_SECRET_KEY only while it is unset — no change needed here;
// this webhook never signs tokens.
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { CREDITS_PER_PACK } from '@/lib/gallery';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import { accrueAffiliateCommission, stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';
import { settleNonAiSale, reverseNonAiSale, isArtOfflineError } from '@/lib/museum/art-server';

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_GALLERY_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Gallery webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Refunds are a separate event family: a refunded pack must not keep
  // spendable credits. Handled before the paid-only gate below (a
  // charge.refunded event is never a billable checkout session).
  if (event.type === 'charge.refunded') {
    try {
      const outcome = await handleGalleryRefund(stripe, event);
      if (!outcome.handled) {
        return Response.json({ ok: true, received: true, ignored: true });
      }
      return Response.json({ ok: true, received: true, gallery_refund: outcome.result });
    } catch (err) {
      console.error('Gallery webhook: refund handling failed (not acknowledged; Stripe will retry):', err?.message || err);
      return Response.json({ ok: false, error: 'Refund handling failed.' }, { status: 500 });
    }
  }

  // Only act when the money has actually arrived (shared webhook gate).
  const billable = billableSessionOrNull(event);
  if (billable.ignore) {
    return Response.json({
      ok: true, received: true,
      ...(billable.reason === 'unpaid' ? { pending_payment: true } : {}),
    });
  }

  {
    const session = billable.session;
    const meta = session?.metadata || {};
    // Museum page 3 (Merlin, Dec 26 2026): non-AI art at the artist's
    // price — artist 97%, Olympus 3%, no $1 platform fee.
    if (meta.surface === 'museum-nonai') {
      try {
        const admin = await getServiceClient();
        if (!admin) throw new Error('service client unavailable');
        const { data: piece, error: pieceErr } = await admin
          .from('museum_art_pieces')
          .select()
          .eq('id', meta.piece_id || '')
          .maybeSingle();
        if (pieceErr) throw pieceErr;
        if (!piece) {
          console.error(`Museum webhook: session ${session.id} piece ${meta.piece_id} not found.`);
          return Response.json({ ok: true, received: true, ignored: true });
        }
        let feeCents = 0;
        try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
        const out = await settleNonAiSale(admin, {
          piece,
          buyerId: meta.user_id || '',
          sessionId: session.id,
          grossCents: typeof session.amount_total === 'number' ? session.amount_total : piece.price_cents || 0,
          stripeFeeCents: feeCents,
          currency: session.currency || 'cad',
        });
        return Response.json({ ok: true, museum_nonai: { duplicate: out.duplicate, split: out.split } });
      } catch (err) {
        // Tables pending (SQL gate) or DB down: do not acknowledge —
        // Stripe retries until the artist's 97% lands.
        console.error('Museum webhook settle failed (Stripe will retry):', String(err?.message || err));
        return Response.json({ ok: false, error: 'Settlement failed.' }, { status: 500 });
      }
    }
    if (meta.surface !== 'gallery') {
      // Not ours — acknowledge so Stripe stops retrying.
      return Response.json({ ok: true, received: true, ignored: true });
    }
    const userId = typeof meta.user_id === 'string' ? meta.user_id : '';
    if (!userId) {
      console.error(`Gallery webhook: session ${session.id} missing user_id metadata.`);
      return Response.json({ ok: true, received: true, ignored: true });
    }

    try {
      const admin = await getServiceClient();
      if (!admin) throw new Error('service client unavailable');
      // Idempotent: the Stripe session id is the ledger's idempotency key,
      // so webhook retries can never double-credit the account.
      const { data, error } = await admin.rpc('gallery_credit_apply', {
        p_user_id: userId,
        p_delta: CREDITS_PER_PACK,
        p_reason: 'credit_pack',
        p_idempotency_key: `stripe:${session.id}`,
        p_meta: { stripe_session_id: session.id, amount_cents: session.amount_total ?? null },
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : null;
      if (row?.was_duplicate) {
        console.log(`Gallery webhook: session ${session.id} already credited.`);
      } else {
        console.log(`Gallery webhook: credited ${CREDITS_PER_PACK} download credits to ${userId} (session ${session.id}).`);
        // Real Stripe fee, read once — the affiliate hook and the ledger
        // row share it (never estimated).
        let feeCents = 0;
        try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
        // In-house affiliate hook: 10% of the house's net (revenue - fees).
        try {
          await accrueAffiliateCommission(admin, {
            source: 'gallery',
            source_id: session.id,
            buyer_user_id: userId,
            buyer_email: session.customer_details?.email || '',
            gross_cents: typeof session.amount_total === 'number' ? session.amount_total : 0,
            stripe_fee_cents: feeCents,
          });
        } catch (affErr) {
          console.error('Gallery webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
        }
        // Unified ledger: Gallery IS Olympus revenue — the whole pack
        // price is platform revenue. Idempotent on the session id.
        const galleryGross = typeof session.amount_total === 'number' ? session.amount_total : 0;
        await recordLedgerOrThrow(admin, {
          user_id: userId, surface: 'gallery', kind: 'payment',
          gross_cents: galleryGross, stripe_fee_cents: feeCents,
          platform_fee_cents: galleryGross, seller_net_cents: 0,
          currency: (session.currency || 'cad').toLowerCase(),
          processor: 'stripe', processor_reference: session.id, status: 'settled',
        });
      }
      return Response.json({ ok: true, balance_after: row?.balance_after ?? null });
    } catch (err) {
      // Missing gallery tables (or any other DB failure) must NOT be
      // acknowledged: a 200 tells Stripe to stop retrying and the paid
      // credits would be lost forever. Return 500 so Stripe retries until
      // the tables exist and the credit lands.
      const msg = String(err?.message || '');
      const code = err?.code || '';
      if (code === 'PGRST205' || /gallery_(ledger|balances|downloads)/i.test(msg)) {
        console.error('Gallery webhook: gallery tables not provisioned yet; will retry.', msg);
      } else {
        console.error('Gallery webhook DB error:', msg);
      }
      return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
    }
  }
});

// ===========================================================================
// GALLERY REFUND — a refunded pack must not keep spendable credits.
//
// A `charge.refunded` event carries the Charge (payment_intent +
// amount_refunded, cumulative) but no checkout metadata, so the session
// is resolved through Stripe by payment intent — the only trustworthy
// link back to the server-stamped gallery metadata. The revoke runs
// through the same gallery_credit_apply RPC as the credit (row lock,
// idempotency key `stripe:refund:<event.id>`), so a redelivered refund
// event can never revoke twice. A full refund takes the whole pack
// back; a partial refund leaves the balance untouched and is flagged
// in the log for Merlin — credits are fungible and may already be
// spent, so there is no honest pro-rata number to revoke. When the
// buyer already spent the credits, the RPC refuses to drive the
// balance negative: that is logged loudly and acknowledged, not
// 500-looped, because retrying cannot create credits that were spent.
// ===========================================================================
async function handleGalleryRefund(stripe, event) {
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
  if (meta.surface === 'museum-nonai') {
    const admin = await getServiceClient();
    if (!admin) throw new Error('service client unavailable');
    try {
      const out = await reverseNonAiSale(admin, {
        sessionId: session.id,
        eventId: event.id,
        refundedCents,
        chargeTotalCents,
      });
      return { handled: true, result: { museum_nonai_refund: out } };
    } catch (err) {
      if (isArtOfflineError(err)) return { handled: false };
      throw err;
    }
  }
  if (meta.surface !== 'gallery') return { handled: false };
  const userId = typeof meta.user_id === 'string' ? meta.user_id : '';
  if (!userId) return { handled: false };

  const admin = await getServiceClient();
  if (!admin) throw new Error('service client unavailable');

  const result = { user_id: userId, session_id: session.id };
  if (chargeTotalCents > 0 && refundedCents >= chargeTotalCents) {
    const { data, error } = await admin.rpc('gallery_credit_apply', {
      p_user_id: userId,
      p_delta: -CREDITS_PER_PACK,
      p_reason: 'refund',
      p_idempotency_key: `stripe:refund:${event.id}`,
      p_meta: {
        stripe_session_id: session.id,
        charge_id: typeof charge.id === 'string' ? charge.id : null,
        amount_refunded_cents: refundedCents,
      },
    });
    if (error) throw error;
    const row = Array.isArray(data) ? data[0] : null;
    if (row?.was_duplicate) {
      result.revoked = false;
      result.reason = 'already_revoked';
    } else if (row?.insufficient) {
      console.error(
        `Gallery webhook: refund of session ${session.id} could not revoke ${CREDITS_PER_PACK} credits — ` +
          `balance ${row.balance_after} is below the pack size (credits already spent). Noted for Merlin.`
      );
      result.revoked = false;
      result.reason = 'insufficient_balance';
      result.balance_after = row.balance_after ?? null;
    } else {
      console.log(`Gallery webhook: revoked ${CREDITS_PER_PACK} credits from ${userId} (refund, session ${session.id}).`);
      result.revoked = true;
      result.balance_after = row?.balance_after ?? null;
    }
  } else {
    console.log(
      `Gallery webhook: partial refund on session ${session.id} (${refundedCents}c of ${chargeTotalCents}c) — ` +
        `credits left untouched, flagged for Merlin.`
    );
    result.revoked = false;
    result.reason = 'partial_refund';
  }

  // Reverse any affiliate commission accrued for this session, so the
  // Connect payout run never pays a referrer for refunded money.
  try {
    result.commission_reversal = await reverseGalleryCommission(admin, {
      sessionId: session.id,
      refundedCents,
      chargeTotalCents,
    });
  } catch (commErr) {
    console.error('Gallery webhook: commission reversal failed (non-fatal):', commErr?.message || commErr);
  }
  return { handled: true, result };
}

// ===========================================================================
// AFFILIATE COMMISSION REVERSAL (repo-wide rule, Dec 10).
//
// Mechanism — zeroing, not a status flip: aff_commissions.status is
// CHECK-constrained to ('accrued', 'pending_cost', 'paid'), so no
// 'reversed' value exists, and commission_cents is CHECK >= 0, so a
// compensating negative entry is also blocked by the schema. Zeroing
// (proportionally on a partial refund) the still-'accrued' row's
// commission_cents is the only code-only way to keep the Connect payout
// run — which sums status='accrued' rows — from paying it. The row
// itself stays as the audit trail (purchase_net_cents untouched). A row
// already 'paid' is never rewritten: that money is gone, and the
// shortfall is a Merlin matter, not a webhook retry. If a 'reversed'
// status is ever added to the schema, flip status instead of zeroing.
// ===========================================================================
async function reverseGalleryCommission(admin, { sessionId, refundedCents, chargeTotalCents }) {
  const { data: row, error } = await admin
    .from('aff_commissions')
    .select('id, commission_cents, status')
    .eq('source', 'gallery')
    .eq('source_id', String(sessionId))
    .maybeSingle();
  if (error) throw error;
  if (!row) return { reversed: false, reason: 'no_commission' };
  if (row.status !== 'accrued') {
    return { reversed: false, reason: `status_${row.status}` };
  }
  const current = Math.max(0, Math.round(Number(row.commission_cents) || 0));
  const refunded = Math.max(0, Math.round(Number(refundedCents) || 0));
  const total = Math.max(0, Math.round(Number(chargeTotalCents) || 0));
  let remaining = current;
  if (refunded > 0) {
    remaining =
      total > 0
        ? Math.max(0, Math.round((current * Math.max(0, total - refunded)) / total))
        : 0;
  }
  if (remaining === current) return { reversed: false, reason: 'no_change' };
  const { error: updErr } = await admin
    .from('aff_commissions')
    .update({ commission_cents: remaining })
    .eq('source', 'gallery')
    .eq('source_id', String(sessionId))
    .eq('status', 'accrued');
  if (updErr) throw updErr;
  console.log(`Gallery webhook: commission for session ${sessionId} reversed ${current}c -> ${remaining}c (refund).`);
  return { reversed: true, from_cents: current, to_cents: remaining };
}
