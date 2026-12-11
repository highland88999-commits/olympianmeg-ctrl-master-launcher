// app/api/art/webhook/route.js
// Stripe webhook: records a completed art sale in public.art_orders and
// marks the piece sold (for_sale=false) so the same original can never
// sell twice. Signature-verified, idempotent (stripe_session_id is
// unique — retries can never double-record a sale; the sold flip is
// conditional on the piece still being for sale). Follows
// app/api/gallery/webhook/route.js.
//
// Setup (Merlin): in the Stripe dashboard, add a webhook endpoint for
//   https://olympusverse.com/api/art/webhook
// listening to `checkout.session.completed` + `checkout.session.async_payment_succeeded`,
// and set STRIPE_ART_WEBHOOK_SECRET (or the shared STRIPE_WEBHOOK_SECRET)
// in Vercel env vars.
import Stripe from 'stripe';
import { getServiceClient } from '@/lib/economy/supabase';
import { billableSessionOrNull } from '@/lib/stripe-webhook';
import { apiGuard } from '@/lib/api-guard';
import { accrueAffiliateCommission, stripeFeeCents } from '@/lib/affiliates/server';
import { recordLedgerOrThrow } from '@/lib/ledger/write';

// Flat platform fee per art sale, in cents — $1.00, Merlin's, whole.
// The per-transaction fee (Merlin, Dec 10, 2026): every transaction where
// a user makes money carries $1.00; the card fee comes out of the seller's
// share and Olympus's $1 stays whole. Same pattern as Creator
// (lib/creator/ledger.js CREATOR_PLATFORM_FEE_CENTS) and Store
// (lib/store/creator-payouts.js). The seller is paid manually (as today);
// the ledger row below is the record, and the manual payout is the net.
const ART_PLATFORM_FEE_CENTS = 100; // Unexported on purpose: Next.js route modules may only export handlers/config.

export const POST = apiGuard(async function POST(req) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_ART_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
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
    console.error('Art webhook signature error:', err?.message || err);
    return new Response('Invalid signature.', { status: 400 });
  }

  // Only act when the money has actually arrived (shared webhook gate).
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
  if (meta.surface !== 'art') {
    // Not ours — acknowledge so Stripe stops retrying.
    return Response.json({ ok: true, received: true, ignored: true });
  }

  const artPieceId = typeof meta.art_piece_id === 'string' ? meta.art_piece_id : '';
  const sellerUserId = typeof meta.seller_user_id === 'string' ? meta.seller_user_id : '';
  if (!artPieceId || !sellerUserId) {
    console.error(`Art webhook: session ${session.id} missing art attribution metadata.`);
    return Response.json({ ok: true, received: true, ignored: true });
  }

  try {
    const admin = await getServiceClient();
    if (!admin) throw new Error('service client unavailable');

    const amountCents = Number(session.amount_total) || 0;
    const buyerUserId = typeof meta.buyer_user_id === 'string' && meta.buyer_user_id ? meta.buyer_user_id : null;

    // Idempotent ledger insert: the Stripe session id is unique, so a
    // retried webhook can never record the same sale twice.
    const { error: orderErr } = await admin.from('art_orders').upsert(
      {
        stripe_session_id: session.id,
        art_piece_id: artPieceId,
        seller_user_id: sellerUserId,
        buyer_user_id: buyerUserId,
        amount_cents: amountCents,
        currency: (session.currency || 'cad').toLowerCase(),
        status: 'paid',
      },
      { onConflict: 'stripe_session_id', ignoreDuplicates: true }
    );
    if (orderErr) throw orderErr;

    // Mark the original sold so it can never sell twice. The checkout
    // route refuses any piece with for_sale=false, so this flip is the
    // delivery gate — and it is conditional on the piece still being
    // for sale, so a redelivered webhook can never double-count the
    // sale. The flip is part of the fulfilment: if it fails, the
    // webhook 500s and Stripe retries rather than leaving the piece
    // buyable.
    //
    // Delivery decision (Dec 10): mark-sold + ledger is the whole
    // delivery in this batch. The piece's media_url is already public
    // on the seller's profile, so there is no file to gate or hand
    // over; ownership transfer would mean re-parenting the piece to a
    // buyer profile that may not exist, with no buyer-side gallery to
    // receive it — a product/UI decision for Merlin, not a webhook
    // fix. The ledger row (buyer_user_id + amount) is the ownership
    // proof, and seller payout stays manual, as today.
    const { data: piece, error: pieceErr } = await admin
      .from('art_pieces')
      .select('sold_count, for_sale')
      .eq('id', artPieceId)
      .maybeSingle();
    if (pieceErr) throw pieceErr;
    if (!piece) {
      console.error(`Art webhook: sale ${session.id} recorded but art piece ${artPieceId} was not found — listing could not be marked sold.`);
    } else if (piece.for_sale === false) {
      // Already sold (redelivery, or sold another way): the ledger row
      // above is the record, but a second paid sale for one original
      // needs Merlin's eyes — do not silently ack it as routine.
      console.error(`Art webhook: sale ${session.id} recorded for piece ${artPieceId}, which was already marked sold — possible double sale, flagged for Merlin.`);
    } else {
      const { error: soldErr } = await admin
        .from('art_pieces')
        .update({ for_sale: false, sold_count: (Number(piece.sold_count) || 0) + 1 })
        .eq('id', artPieceId)
        .eq('for_sale', true);
      if (soldErr) throw soldErr;
    }

    console.log(`Art webhook: recorded sale ${session.id} — ${amountCents}c to seller ${sellerUserId}.`);

    // Real Stripe fee, read once — the affiliate hook and the ledger
    // row share it (never estimated).
    let feeCents = 0;
    try { feeCents = await stripeFeeCents(stripe, session); } catch { feeCents = 0; }
    // In-house affiliate hook. The full sale goes to the seller today —
    // the house takes no cut, so no commission accrues (the helper
    // computes 0 and skips). If Merlin ever adds a house commission on
    // art sales, this hook starts accruing with no code change.
    try {
      await accrueAffiliateCommission(admin, {
        source: 'art',
        source_id: session.id,
        buyer_user_id: buyerUserId,
        buyer_email: session.customer_details?.email || '',
        gross_cents: amountCents,
        stripe_fee_cents: feeCents,
      });
    } catch (affErr) {
      console.error('Art webhook: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
    }
    // Unified ledger: the seller net is the gross minus the real card
    // fee AND the $1.00 platform fee (Merlin's, whole — the
    // per-transaction fee, same as Creator/Store). The fee is carved
    // from the seller's share; Olympus's $1 stays whole. A $1.00 sale
    // nets $0, so no credit is written — the ledger row is the record
    // and the manual payout is the net. Idempotent on the session id.
    const sellerNetCents = Math.max(0, amountCents - feeCents - ART_PLATFORM_FEE_CENTS);
    await recordLedgerOrThrow(admin, {
      user_id: sellerUserId, surface: 'art', kind: 'payment',
      gross_cents: amountCents, stripe_fee_cents: feeCents,
      platform_fee_cents: ART_PLATFORM_FEE_CENTS,
      seller_net_cents: sellerNetCents,
      currency: (session.currency || 'cad').toLowerCase(),
      processor: 'stripe', processor_reference: session.id, status: 'settled',
    });
    return Response.json({ ok: true, recorded: true });
  } catch (err) {
    // A DB failure must NOT be acknowledged: a 200 tells Stripe to stop
    // retrying and the paid sale would never reach the ledger.
    const msg = String(err?.message || '');
    const code = err?.code || '';
    if (code === 'PGRST205' || /art_(orders|pieces)/i.test(msg)) {
      console.error('Art webhook: art tables not provisioned yet; will retry.', msg);
    } else {
      console.error('Art webhook DB error:', msg);
    }
    return Response.json({ ok: false, error: 'Database update failed.' }, { status: 500 });
  }
});
