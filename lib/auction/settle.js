// lib/auction/settle.js
// Server-only: settles a completed auction or buy-now sale.
//
// The winner gets the FULL WORKING ITEM: the world_engine_assets row is
// transferred to them (user_id changes, generation_params intact, listed
// flags cleared — backpack-ready) AND a permanent trophy/provenance record
// is written to auction_sales with an item_snapshot.
//
// Retry safety: every wallet leg is idempotent on its reference (the
// wallet_transactions unique constraint is the double-spend guard), the
// asset transfer is a plain idempotent update, and the sales-row insert is
// skipped when a row already exists for the listing. If ANY step throws
// after money has moved, re-running settleSale with the same listing is
// safe — nothing pays twice.
//
// Concurrency (2026-12-10 webhook-fixes round): simultaneous bids, buys,
// and settles are serialized with conditional claims on rows that already
// exist — no new tables, no new columns, no SQL:
//   * settleSale claims the listing row first (sold_at = claim timestamp,
//     conditional on status 'live' and no live claim). A second settle or
//     buy for the same listing loses the claim and gets a 409 instead of
//     charging twice. A claim older than SETTLE_CLAIM_STALE_MS may be taken
//     over, so a crashed run never strands the listing forever; the claim
//     is released on failure (only when it still holds our timestamp).
//   * settleAuctionListing claims the winning bid (active -> won) before
//     the money moves, so a concurrent bid cannot outbid-and-release the
//     winner's hold after it was already debited. The flip is reverted
//     if the settle fails.
//   * releaseActiveBidHold flips a bid active -> <release status> first
//     and only releases its hold when the flip won, so two releasers can
//     never release the same hold twice.
// Card buy-now charges through a PaymentIntent created WITH the buyer's
// payment method attached (confirm: true) and a deterministic idempotency
// key, so a retried buy returns the original intent instead of charging
// twice. An auction card win re-uses the winning bid's authorization and
// skips the capture when the intent already succeeded (crash-safe).

import { creditWallet, debitWallet, releaseHold } from '@/lib/wallet/ledger.js';
import { chargeOracleFee } from '@/lib/oracle/server.js';
import { saleBuyerRef, saleSellerRef } from './helpers.js';

/**
 * How long a settle claim on a listing lives before another run may take
 * it over (a crashed settle must never strand the listing forever).
 * Five minutes comfortably covers a settle; the money legs inside are
 * idempotent, so a takeover re-running them cannot double-pay.
 */
export const SETTLE_CLAIM_STALE_MS = 5 * 60 * 1000;

/**
 * Pure: is a settle claim (sold_at timestamp) stale enough to take over?
 * `nowMs` is injectable for tests.
 */
export function isStaleSettleClaim(soldAtIso, nowMs = Date.now(), staleMs = SETTLE_CLAIM_STALE_MS) {
  if (!soldAtIso) return true;
  const t = Date.parse(String(soldAtIso));
  if (!Number.isFinite(t)) return true;
  return nowMs - t > staleMs;
}

/**
 * Deterministic idempotency key for a card buy-now charge. The payment
 * method is part of the key: a retry with the SAME card returns the
 * original intent (no double charge), while a retry with a DIFFERENT card
 * after the first attempt failed (e.g. 3-D Secure) gets a fresh charge
 * attempt instead of being stuck on the failed intent for 24 hours.
 */
export function buyNowIdempotencyKey(listingId, buyerId, paymentMethodId) {
  return `auction:buy-now:${String(listingId)}:${String(buyerId)}:${String(paymentMethodId || '')}`;
}

/**
 * Pure: how much NEW hold a raised wallet bid needs. Funds already held
 * for this auction count toward the new amount, so raising $100 -> $110
 * with exactly $110 holds only the $10 difference — never the full $110
 * (the old code re-held the full amount and failed when funds were
 * exactly the new amount).
 */
export function bidHoldDelta(amountCents, alreadyHeldCents) {
  const amount = Math.max(0, Math.round(Number(amountCents) || 0));
  const held = Math.max(0, Math.round(Number(alreadyHeldCents) || 0));
  return Math.max(0, amount - held);
}

/** Error for a lost settle claim — routes map its .status to the response. */
export function settleClaimConflictError() {
  const err = new Error('This listing is already being settled — try again in a moment.');
  err.status = 409;
  return err;
}

/**
 * Claim a live listing for settling: stamp sold_at with this run's
 * timestamp, conditional on status 'live' and (no claim OR a stale one).
 * Returns { claimed, claimAt }. The stamp doubles as the claim token:
 * only the run holding this exact timestamp may release it.
 */
async function claimListingForSettle(admin, listingId, nowMs = Date.now()) {
  const claimAt = new Date(nowMs).toISOString();
  const staleBefore = new Date(nowMs - SETTLE_CLAIM_STALE_MS).toISOString();
  const { data, error } = await admin
    .from('auction_listings')
    .update({ sold_at: claimAt })
    .eq('id', listingId)
    .eq('status', 'live')
    .or(`sold_at.is.null,sold_at.lt.${staleBefore}`)
    .select('id');
  if (error) throw new Error(`Could not claim the listing: ${error.message}`);
  if (!data || !data.length) return { claimed: false, claimAt: null };
  return { claimed: true, claimAt };
}

/**
 * Release a settle claim — only when the listing is still live AND still
 * carries our timestamp, so we never clear a newer run's claim.
 * Best-effort: failures are swallowed, the settle error still propagates.
 */
async function releaseSettleClaim(admin, listingId, claimAt) {
  try {
    let query = admin
      .from('auction_listings')
      .update({ sold_at: null })
      .eq('id', listingId)
      .eq('status', 'live');
    if (claimAt) query = query.eq('sold_at', claimAt);
    await query;
  } catch {
    /* best effort — the claim goes stale on its own */
  }
}

/**
 * Read the real Stripe fee (integer cents) off a PaymentIntent's charge.
 * Stripe reports balance_transaction.fee in cents already — it is used
 * directly, never estimated.
 */
export async function readStripeFeeCents(stripe, paymentIntent, intentId) {
  try {
    let pi = paymentIntent;
    if (!pi || !pi.charges) {
      pi = await stripe.paymentIntents.retrieve(String(intentId), {
        expand: ['charges.data.balance_transaction'],
      });
    }
    const charges = pi?.charges?.data || [];
    for (const ch of charges) {
      let bt = ch?.balance_transaction;
      if (!bt) continue;
      if (typeof bt === 'string') bt = await stripe.balanceTransactions.retrieve(bt);
      const fee = Math.round(Number(bt?.fee) || 0);
      if (fee > 0) return fee;
    }
  } catch (err) {
    console.error('Could not read the Stripe fee:', err?.message || err);
  }
  return 0;
}

/**
 * Release one bid's hold: wallet hold back to spendable, or cancel the
 * manual-capture PaymentIntent. Best-effort — a failure is logged, never
 * thrown, so one stuck bid cannot block a settlement.
 *
 * NOTE: for a wallet bid this releases bid.amount_cents in full. That is
 * correct for every bid whose hold equals its amount — which is every bid
 * once its own raise has settled. The one exception is a bid placed in
 * this same request that has only held the raise delta so far; callers
 * in that position must pass amount_cents = the delta actually held
 * (see bidHoldDelta), not the bid's full amount. A zero amount releases
 * nothing (a raise whose already-held funds already covered it).
 */
export async function releaseBidHold(admin, stripe, bid) {
  if (!bid) return;
  try {
    if (bid.pay_method === 'wallet') {
      const amount = Math.round(Number(bid.amount_cents) || 0);
      if (amount > 0) await releaseHold(admin, bid.bidder_id, amount);
    } else if (bid.pay_method === 'stripe' && bid.stripe_payment_intent_id && stripe) {
      await stripe.paymentIntents.cancel(String(bid.stripe_payment_intent_id));
    }
  } catch (err) {
    console.error('releaseBidHold failed:', err?.message || err);
  }
}

/**
 * Claim-then-release: flip a bid from 'active' to releaseStatus FIRST
 * (conditional — only the caller whose flip wins proceeds), then release
 * its hold. Returns true when this call owned the release, false when
 * another caller already claimed the bid (its hold is theirs to release,
 * or already released). This is what stops two concurrent releasers —
 * a bid pass and a settle pass, or two settles — from releasing the same
 * wallet hold twice.
 */
export async function releaseActiveBidHold(admin, stripe, bid, releaseStatus) {
  if (!bid?.id) return false;
  const { data, error } = await admin
    .from('auction_bids')
    .update({ status: releaseStatus })
    .eq('id', bid.id)
    .eq('status', 'active')
    .select('id');
  if (error || !data || !data.length) return false;
  await releaseBidHold(admin, stripe, bid);
  return true;
}

/**
 * Settle a sale. Inputs:
 *   admin, stripe, listing (auction_listings row), winnerId,
 *   salePriceCents, saleType ('auction'|'buy_now'), payMethod ('wallet'|'stripe')
 *   paymentMethodId (card buy-now only: the buyer's Stripe PaymentMethod
 *     id, attached to the PaymentIntent before confirming)
 *   winningBid (auction only: the winning auction_bids row, when the
 *     caller already claimed it — its authorization is captured)
 *
 * Money (Merlin's fee rule): the seller is credited NET of the real Stripe
 * fee and the $1.00 platform fee; Merlin's fee is charged via
 * chargeOracleFee (same as Program Requests — whole, and capped at the
 * sale price on sub-$1 sales so the fee can never exceed the transaction).
 *
 * Returns { sale, duplicate } — duplicate:true when the listing was already
 * settled by an earlier run. Throws settleClaimConflictError() (status 409)
 * when another run holds the settle claim on this listing.
 */
export async function settleSale({ admin, stripe, listing, winnerId, salePriceCents, saleType, payMethod, paymentMethodId, winningBid }) {
  if (!admin) throw new Error('The auction service is not connected yet.');
  const salePrice = Math.round(Number(salePriceCents) || 0);
  if (salePrice <= 0) throw new Error('The sale price must be positive.');
  if (saleType !== 'auction' && saleType !== 'buy_now') throw new Error('Unknown sale type.');
  if (payMethod !== 'wallet' && payMethod !== 'stripe') throw new Error('Unknown payment method.');
  if (!winnerId) throw new Error('A winner is required to settle a sale.');
  if (payMethod === 'stripe' && saleType === 'buy_now' && !paymentMethodId) {
    throw new Error('Add your card first, then buy.');
  }

  // Re-read the listing: a retried settle must be safe.
  const { data: live, error: liveErr } = await admin
    .from('auction_listings')
    .select('*')
    .eq('id', listing.id)
    .maybeSingle();
  if (liveErr) throw new Error(`Could not load the listing: ${liveErr.message}`);
  if (!live) throw new Error('Listing not found.');
  if (live.status === 'sold') {
    const { data: existing } = await admin
      .from('auction_sales')
      .select('*')
      .eq('listing_id', live.id)
      .maybeSingle();
    return { sale: existing || null, duplicate: true };
  }
  if (live.status !== 'live') throw new Error('This listing is no longer live.');

  // Claim the listing BEFORE any money moves. A simultaneous buy/settle
  // loses the claim and gets a 409 instead of charging twice.
  const { claimed, claimAt } = await claimListingForSettle(admin, live.id);
  if (!claimed) throw settleClaimConflictError();

  try {
    return await settleSaleClaimed({
      admin, stripe, live, winnerId, salePrice, saleType, payMethod, paymentMethodId, winningBid,
    });
  } catch (err) {
    // Give the claim back so the next run can proceed (unless the listing
    // sold in the meantime — the release is conditional on still-live).
    await releaseSettleClaim(admin, live.id, claimAt);
    throw err;
  }
}

/**
 * The money + transfer + record steps of settleSale, run while this
 * caller holds the listing claim. Split out so the claim release above
 * stays in exactly one place.
 */
async function settleSaleClaimed({ admin, stripe, live, winnerId, salePrice, saleType, payMethod, paymentMethodId, winningBid }) {
  const sellerId = live.seller_id;
  const assetId = live.asset_id;
  const now = new Date().toISOString();

  // Load the asset BEFORE the transfer for the provenance snapshot.
  const { data: asset, error: assetErr } = await admin
    .from('world_engine_assets')
    .select('id, display_name, category, asset_url, generation_params')
    .eq('id', assetId)
    .maybeSingle();
  if (assetErr || !asset) throw new Error('The listed item could not be found.');

  // (a) Money movement — every leg idempotent on its reference.
  let stripeFeeCents = 0;
  if (payMethod === 'wallet') {
    // Auction winners already hold their bid amount: convert the hold into
    // a real debit. Buy-now has no hold, so debit available balance.
    await debitWallet(admin, winnerId, {
      program: 'auction',
      amountCents: salePrice,
      reason: `Auction purchase — ${live.title || asset.display_name || 'item'}`,
      reference: saleBuyerRef(live.id),
      fromHeld: saleType === 'auction',
    });
  } else {
    if (!stripe) throw new Error('Card payments are not connected yet.');
    if (saleType === 'auction') {
      // The winning bid authorized a manual-capture intent at bid time.
      // Prefer the caller's already-claimed winning bid; fall back to a
      // lookup that also accepts 'won' (claimed just before this call).
      let intentId = winningBid?.stripe_payment_intent_id || null;
      if (!intentId) {
        const { data: winBid } = await admin
          .from('auction_bids')
          .select('stripe_payment_intent_id')
          .eq('listing_id', live.id)
          .eq('bidder_id', winnerId)
          .in('status', ['active', 'won'])
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        intentId = winBid?.stripe_payment_intent_id;
      }
      if (!intentId) throw new Error('The winning card authorization is missing.');
      // Crash-safe capture: an earlier run may already have captured this
      // intent before dying — a succeeded intent is the capture, not an
      // error, so never capture twice.
      const existing = await stripe.paymentIntents.retrieve(intentId);
      let captured;
      if (existing.status === 'succeeded') {
        captured = existing;
      } else if (existing.status === 'requires_capture') {
        captured = await stripe.paymentIntents.capture(intentId);
      } else {
        throw new Error('The winning card authorization is no longer valid.');
      }
      stripeFeeCents = await readStripeFeeCents(stripe, captured, intentId);
    } else {
      // Buy-now: charge the card immediately (automatic capture) with the
      // buyer's payment method attached BEFORE confirming. The
      // deterministic idempotency key means a retried buy returns the
      // original intent instead of charging the card a second time.
      const intent = await stripe.paymentIntents.create(
        {
          amount: salePrice,
          currency: 'usd',
          payment_method: String(paymentMethodId),
          confirm: true,
          description: `Auction buy-now — ${live.title || asset.display_name || 'item'}`,
          metadata: {
            listing_id: String(live.id),
            buyer_id: String(winnerId),
            sale_type: 'buy_now',
          },
        },
        { idempotencyKey: buyNowIdempotencyKey(live.id, winnerId, paymentMethodId) }
      );
      if (intent.status === 'succeeded') {
        stripeFeeCents = await readStripeFeeCents(stripe, intent, intent.id);
      } else {
        try { await stripe.paymentIntents.cancel(intent.id); } catch { /* best effort */ }
        throw new Error('The card needs extra verification to complete this purchase.');
      }
    }
  }

  // Merlin's $1.00 platform fee — same as Program Requests.
  const { feeCents: platformFeeCents } = await chargeOracleFee(admin, {
    program: 'auction',
    transactionRef: String(live.id),
    transactionCents: salePrice,
  });

  // The seller is credited net of the real Stripe fee and the platform fee.
  // (Skipped when the net is 0 — e.g. a sub-$1 sale — never a negative.)
  const sellerNet = Math.max(0, salePrice - stripeFeeCents - platformFeeCents);
  if (sellerNet > 0) {
    await creditWallet(admin, sellerId, {
      program: 'auction',
      grossCents: salePrice,
      stripeFeeCents,
      platformFeeCents,
      reason: `Auction sale — ${live.title || asset.display_name || 'item'}`,
      reference: saleSellerRef(live.id),
    });
  }

  // (b) Transfer the full working item to the winner: generation_params
  // intact, listed flags cleared, backpack-ready.
  const { error: transferErr } = await admin
    .from('world_engine_assets')
    .update({ user_id: winnerId, is_listed: false, listing_type: 'none' })
    .eq('id', assetId);
  if (transferErr) throw new Error(`Could not transfer the item: ${transferErr.message}`);

  // (c) Trophy / provenance record.
  let sale = null;
  const { data: existingSale } = await admin
    .from('auction_sales')
    .select('*')
    .eq('listing_id', live.id)
    .maybeSingle();
  if (existingSale) {
    sale = existingSale;
  } else {
    const { data: inserted, error: saleErr } = await admin
      .from('auction_sales')
      .insert({
        listing_id: live.id,
        asset_id: assetId,
        seller_id: sellerId,
        buyer_id: winnerId,
        sale_price_cents: salePrice,
        sale_type: saleType,
        pay_method: payMethod,
        platform_fee_cents: platformFeeCents,
        item_snapshot: {
          display_name: asset.display_name,
          category: asset.category,
          asset_url: asset.asset_url,
          generation_params: asset.generation_params,
          sold_at: now,
        },
      })
      .select('*')
      .single();
    if (saleErr) {
      if (String(saleErr.code) === '23505') {
        const { data: raced } = await admin
          .from('auction_sales')
          .select('*')
          .eq('listing_id', live.id)
          .maybeSingle();
        sale = raced;
      } else {
        throw new Error(`Could not record the sale: ${saleErr.message}`);
      }
    } else {
      sale = inserted;
    }
  }

  // (d) Close the listing.
  await admin.from('auction_listings').update({ status: 'sold', sold_at: now }).eq('id', live.id);

  return { sale, duplicate: false };
}

/**
 * Settle one live auction listing — the shared flow behind both the manual
 * POST /api/auction/settle and the GET /api/auction/settle-cron.
 *
 *   - No bids: claim the listing, re-read it (a bid may have landed after
 *     the caller read the row), close unsold and unlist the item.
 *   - With bids: claim the winning bid (active -> won) first so no
 *     concurrent bid can outbid-and-release its hold mid-settle, then
 *     settleSale (which claims the listing and moves the money), release
 *     the losing holds, and leave the winner 'won'.
 *
 * Returns { sold, sale } on a sale, { sold: false, closed: true } on an
 * unsold close, or { sold: false, raced: true } when another run owns the
 * listing/bid right now — the caller should answer 409 / try the listing
 * again on the next run, NOT treat it as an error. Throws (with .status
 * where the caller should answer that code) when the listing is gone,
 * not live, the winning bid cannot be found, or the money steps fail;
 * a failed money step gives the winning bid back to 'active' first.
 */
export async function settleAuctionListing({ admin, stripe, listing }) {
  if (!admin) throw new Error('The auction service is not connected yet.');
  if (!listing?.id) throw new Error('A listing is required to settle.');

  // Fresh read: the caller's row may predate a bid or a sale.
  const { data: fresh, error: freshErr } = await admin
    .from('auction_listings')
    .select('*')
    .eq('id', listing.id)
    .maybeSingle();
  if (freshErr) throw new Error(`Could not load the listing: ${freshErr.message}`);
  if (!fresh) throw new Error('Listing not found.');
  if (fresh.status !== 'live') {
    const err = new Error('This listing is no longer live.');
    err.status = 409;
    throw err;
  }
  const live = fresh;

  // No bids: close unsold, unlist the item.
  if (!live.current_bidder_id) {
    const { claimed, claimAt } = await claimListingForSettle(admin, live.id);
    if (!claimed) return { sold: false, raced: true };
    // Re-read under the claim: a bid may have landed after the fresh read.
    const { data: rechecked } = await admin
      .from('auction_listings')
      .select('*')
      .eq('id', live.id)
      .maybeSingle();
    if (rechecked?.current_bidder_id) {
      await releaseSettleClaim(admin, live.id, claimAt);
      return { sold: false, raced: true };
    }
    await admin.from('auction_listings').update({ status: 'closed', sold_at: null }).eq('id', live.id);
    await admin.from('world_engine_assets').update({ is_listed: false }).eq('id', live.asset_id);
    return { sold: false, closed: true };
  }

  // The winning bid decides the payment method.
  const { data: winBids } = await admin
    .from('auction_bids')
    .select('*')
    .eq('listing_id', live.id)
    .eq('bidder_id', live.current_bidder_id)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1);
  const winBid = (winBids || [])[0];
  if (!winBid) {
    const err = new Error('The winning bid could not be found.');
    err.status = 409;
    throw err;
  }
  if (winBid.pay_method === 'stripe' && !stripe) {
    throw new Error('Card payments are not connected yet.');
  }

  // Claim the winning bid BEFORE the money moves: flip active -> won, and
  // only proceed when the flip won. A concurrent bid pass can no longer
  // outbid-and-release this hold after it was debited.
  const { data: flipped } = await admin
    .from('auction_bids')
    .update({ status: 'won' })
    .eq('id', winBid.id)
    .eq('status', 'active')
    .select('id');
  if (!flipped || !flipped.length) return { sold: false, raced: true };

  let sale;
  try {
    ({ sale } = await settleSale({
      admin,
      stripe,
      listing: live,
      winnerId: live.current_bidder_id,
      salePriceCents: live.current_bid_cents,
      saleType: 'auction',
      payMethod: winBid.pay_method,
      winningBid: winBid,
    }));
  } catch (err) {
    // Give the bid back so a later settle can retry it.
    try {
      await admin
        .from('auction_bids')
        .update({ status: 'active' })
        .eq('id', winBid.id)
        .eq('status', 'won');
    } catch { /* best effort */ }
    throw err;
  }

  // Losing bids: claim-then-release each (a concurrent bid may own one).
  const { data: losers } = await admin
    .from('auction_bids')
    .select('*')
    .eq('listing_id', live.id)
    .eq('status', 'active')
    .neq('id', winBid.id);
  for (const bid of losers || []) {
    await releaseActiveBidHold(admin, stripe, bid, 'refunded');
  }

  return { sold: true, sale };
}
