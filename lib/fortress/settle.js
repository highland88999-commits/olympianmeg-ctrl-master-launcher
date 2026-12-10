// lib/fortress/settle.js
// Shared Fortress purchase settlement: one place where a paid Stripe
// Checkout session becomes quota, used by both the webhook
// (app/api/fortress/webhook/route.js) and the confirm-on-return route
// (app/api/fortress/checkout/confirm/route.js) so the two paths can
// never drift apart.
//
// Guarantees (AUDIT R2):
//   - Only a session with payment_status === 'paid' settles.
//   - A fixed-tier purchase never double-bills: when the buyer already
//     has a different subscription stored, the old one is cancelled
//     (via Stripe) only AFTER the new payment has settled.
//   - A purchase of a smaller tier while a bigger tier is active is
//     refused, never applied — no downgrade-by-purchase.
//   - Custom-tier stacking is idempotent on the subscription/session id
//     stored on the quota row (see applyStackPurchase).
//   - Affiliate commission accrues on the initial fixed-tier purchase
//     only, and is non-fatal (a failure there never fails settlement).
//
// The custom-subscription id list lives in the
// fortress_quotas.custom_subscription_ids column (text[], default '{}').
// Until that column exists, custom purchases fail loudly (the store
// throws, the caller answers 500 so Stripe retries) instead of
// silently granting the same GB twice.

import { getTier, isPurchasableTier, customTierBytes, isValidCustomGb } from './tiers.js';
import {
  getQuotaRow,
  applyPurchase,
  applyStackPurchase,
} from './quota-store.js';
import { accrueAffiliateCommission, stripeFeeCents } from '../affiliates/server.js';

/**
 * The Stripe subscription id behind a Checkout session: the
 * subscription string/id when present, else the session id. A
 * subscription-mode session always carries the former; the session id
 * is the fallback key for dedup, never a guess at a subscription.
 */
export function customStackKey(session) {
  if (!session) return null;
  if (typeof session.subscription === 'string' && session.subscription) {
    return session.subscription;
  }
  if (session.subscription && typeof session.subscription.id === 'string' && session.subscription.id) {
    return session.subscription.id;
  }
  return typeof session.id === 'string' && session.id ? session.id : null;
}

/** True when the deleted subscription is NOT the one stored on the quota row. */
export function isStaleCancellation({ storedSubId, deletedSubId }) {
  if (!storedSubId || !deletedSubId) return true;
  return storedSubId !== deletedSubId;
}

/**
 * Pure tier-change decision for a paid fixed-tier purchase.
 * Returns { action, cancelSubId, reason } where action is:
 *   - 'apply'   — no live subscription to replace (first purchase, or
 *                  the same subscription redelivered).
 *   - 'replace' — apply the new tier, then cancel cancelSubId.
 *   - 'refuse'  — do not apply anything (downgrade, or the new purchase
 *                  carries no subscription id to replace the stored one).
 */
export function decideTierChange({ currentTierId, currentSubId, newTierId, newSubId }) {
  const currentTier = getTier(currentTierId);
  const newTier = getTier(newTierId);
  if (!newTier || !isPurchasableTier(newTier.id)) {
    return { action: 'refuse', cancelSubId: null, reason: 'bad_tier' };
  }
  if (!currentSubId || currentSubId === newSubId) {
    return { action: 'apply', cancelSubId: null, reason: null };
  }
  if (!newSubId) {
    return { action: 'refuse', cancelSubId: null, reason: 'missing_subscription_id' };
  }
  if (!currentTier) {
    // Unknown stored tier: the byte comparison is impossible, so refuse
    // nothing — replace (cancel the old subscription, apply the new
    // tier) rather than risk a double-billing.
    return { action: 'replace', cancelSubId: currentSubId, reason: null };
  }
  if (Number(newTier.bytes) < Number(currentTier.bytes)) {
    return { action: 'refuse', cancelSubId: null, reason: 'downgrade_refused' };
  }
  return { action: 'replace', cancelSubId: currentSubId, reason: null };
}

/**
 * Settle one paid Checkout session. Returns an outcome object:
 *   { outcome: 'settled' | 'settled_replaced' | 'duplicate' | 'ignored', ... }
 * Throws on a database failure (the caller answers 500 so Stripe
 * retries); 'ignored' is a deliberate no-op (foreign surface, unpaid,
 * bad metadata, refused downgrade) that the caller acks with 200.
 */
export async function settleFortressSession({ admin, stripe, session }) {
  const meta = session?.metadata || {};
  if (meta.surface !== 'fortress') {
    return { outcome: 'ignored', reason: 'foreign_surface' };
  }
  const userId = meta.user_id || session.client_reference_id;
  if (!userId) {
    return { outcome: 'ignored', reason: 'missing_user' };
  }
  if (session.payment_status !== 'paid') {
    return { outcome: 'ignored', reason: 'unpaid' };
  }

  // CUSTOM-TIER purchase (stacking): ADD the purchased bytes to the
  // existing allowance. Idempotent on the subscription/session id.
  if (meta.kind === 'custom') {
    const gb = Number(meta.custom_gb);
    if (!isValidCustomGb(gb)) {
      return { outcome: 'ignored', reason: 'bad_custom_gb' };
    }
    const stacked = await applyStackPurchase(admin, {
      userId,
      addedBytes: customTierBytes(gb),
      subscriptionId: customStackKey(session),
      sessionId: session.id,
    });
    if (stacked.duplicate) {
      return { outcome: 'duplicate', row: stacked.row, customGb: gb };
    }
    return { outcome: 'settled', row: stacked.row, customGb: gb };
  }

  const tier = getTier(meta.tier);
  if (!tier || !isPurchasableTier(tier.id)) {
    return { outcome: 'ignored', reason: 'bad_tier' };
  }
  const subId =
    typeof session.subscription === 'string'
      ? session.subscription
      : session.subscription?.id || null;
  const customerId =
    typeof session.customer === 'string' ? session.customer : session.customer?.id || null;

  const currentRow = await getQuotaRow(admin, userId);
  const decision = decideTierChange({
    currentTierId: currentRow?.tier,
    currentSubId: currentRow?.stripe_subscription_id || null,
    newTierId: tier.id,
    newSubId: subId,
  });
  if (decision.action === 'refuse') {
    console.error(
      `Fortress settle: refusing ${tier.id} purchase for ${userId} (reason: ${decision.reason}). ` +
        `Current tier ${currentRow?.tier || 'none'}, stored subscription ${currentRow?.stripe_subscription_id || 'none'}, ` +
        `session ${session.id}. The payment was taken — this needs a human look, not a retry.`,
    );
    return { outcome: 'ignored', reason: decision.reason, tierId: tier.id };
  }

  const row = await applyPurchase(admin, {
    userId,
    tierId: tier.id,
    quotaBytes: tier.bytes,
    stripeCustomerId: customerId,
    stripeSubscriptionId: subId,
  });

  // The new payment has landed: cancel the subscription it replaces so
  // the buyer is never billed twice. A delete event for the old
  // subscription will follow — the cancellation handler ignores it,
  // because the stored subscription id is now the new one.
  if (decision.action === 'replace' && decision.cancelSubId) {
    try {
      await stripe.subscriptions.cancel(decision.cancelSubId);
      console.log(
        `Fortress settle: cancelled replaced subscription ${decision.cancelSubId} for ${userId} (now on ${tier.id}).`,
      );
    } catch (err) {
      const gone =
        err?.code === 'resource_missing' || /No such subscription/i.test(err?.message || '');
      if (gone) {
        console.log(`Fortress settle: old subscription ${decision.cancelSubId} was already gone.`);
      } else {
        // The new tier is already stored; throw so the caller answers
        // 500 and Stripe retries the cancel (re-settling is idempotent).
        throw err;
      }
    }
  }

  // In-house affiliate hook: 10% of the house's net (revenue - fees).
  // Initial purchase only — subscription renewals don't emit
  // checkout.session.completed, so they don't accrue. Non-fatal.
  try {
    await accrueAffiliateCommission(admin, {
      source: 'fortress',
      source_id: session.id,
      buyer_user_id: userId,
      buyer_email: session.customer_details?.email || '',
      gross_cents: typeof session.amount_total === 'number' ? session.amount_total : 0,
      stripe_fee_cents: await stripeFeeCents(stripe, session),
    });
  } catch (affErr) {
    console.error('Fortress settle: affiliate accrual failed (non-fatal):', affErr?.message || affErr);
  }

  return {
    outcome: decision.action === 'replace' ? 'settled_replaced' : 'settled',
    row,
    tierId: tier.id,
    replacedSubId: decision.cancelSubId || null,
  };
}
