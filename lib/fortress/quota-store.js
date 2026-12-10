// Fortress of Solitude — server-side quota accounting.
//
// used_bytes lives on the fortress_quotas row and is the source of truth for
// how much vault space a user holds. It moves in exactly two ways:
//   - up on every successful store (the client reports bytes after its GCS PUT lands)
//   - down on every delete (clamped at 0 — a counter never goes negative)
// Purchases only ever change quota_bytes; used_bytes is never reset by the
// webhook (a new tier keeps what you already stored).
//
// Users with no row yet get Merlin's free allowance (1 GB) on first use;
// legacy files already in the crystal matrix seed used_bytes so nothing is
// double-counted or lost.

import { FREE_TIER_ID, FREE_QUOTA_BYTES, sumMatrixBytes, getTier } from './tiers.js';

const QUOTAS = 'fortress_quotas';

/** Read the user's quota row. Null when there is none (not an error). */
export async function getQuotaRow(db, userId) {
  const { data, error } = await db.from(QUOTAS).select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data || null;
}

/**
 * Ensure a quota row exists. First creation grants the free allowance and
 * seeds used_bytes from the crystal matrix (legacy stored files).
 * Never overwrites an existing row.
 */
export async function ensureQuotaRow(db, userId, seedUsedBytes = 0) {
  const existing = await getQuotaRow(db, userId);
  if (existing) return { row: existing, created: false };

  const seed = Math.max(0, Number(seedUsedBytes) || 0);
  const fresh = {
    user_id: userId,
    tier: FREE_TIER_ID,
    quota_bytes: FREE_QUOTA_BYTES,
    used_bytes: seed,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await db.from(QUOTAS).insert([fresh]).select('*').single();
  if (error) throw error;
  return { row: data, created: true };
}

/** Add stored bytes after a successful upload. */
export async function addUsedBytes(db, userId, bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n === 0) return getQuotaRow(db, userId);
  const row = (await ensureQuotaRow(db, userId)).row;
  const next = (Number(row.used_bytes) || 0) + n;
  const { data, error } = await db
    .from(QUOTAS)
    .update({ used_bytes: next, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/** Remove stored bytes after a delete. Clamped at 0. */
export async function removeUsedBytes(db, userId, bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  const row = (await ensureQuotaRow(db, userId)).row;
  const next = Math.max(0, (Number(row.used_bytes) || 0) - n);
  const { data, error } = await db
    .from(QUOTAS)
    .update({ used_bytes: next, updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Apply a completed subscription purchase. Sets tier, quota_bytes, and the
 * Stripe customer/subscription ids for later reconciliation. used_bytes is
 * deliberately untouched — buying a bigger vault keeps what you stored.
 *
 * STACKING PRESERVATION (custom tiers, 2026-10-26): room stacked on top
 * of a base tier via custom purchases survives a fixed-tier change. The
 * stacked excess (quota above the old tier's bytes) carries over, so a
 * stacked user ascending tiers keeps every GB they paid for. Users with
 * no stacked room see exactly the old behaviour (excess 0).
 */
export async function applyPurchase(db, { userId, tierId, quotaBytes, stripeCustomerId, stripeSubscriptionId }) {
  const oldRow = await getQuotaRow(db, userId);
  let excess = 0;
  if (oldRow) {
    const oldTier = getTier(oldRow.tier);
    // Unknown old tier: assume no stacked excess (never inflate on a guess).
    const oldTierBytes = oldTier ? Number(oldTier.bytes) || 0 : Number(oldRow.quota_bytes) || 0;
    excess = Math.max(0, (Number(oldRow.quota_bytes) || 0) - oldTierBytes);
  }
  const patch = {
    user_id: userId,
    tier: tierId,
    quota_bytes: (Number(quotaBytes) || 0) + excess,
    stripe_customer_id: stripeCustomerId || null,
    stripe_subscription_id: stripeSubscriptionId || null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await db
    .from(QUOTAS)
    .upsert([patch], { onConflict: 'user_id' })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

/**
 * Apply a completed CUSTOM-tier purchase (stacking). ADDS the purchased
 * bytes to the existing allowance — it never replaces it, never touches
 * used_bytes, and never changes the tier id.
 *
 * IDEMPOTENT (2026-12-10): the custom subscription (or session) id is
 * recorded in the row's custom_subscription_ids list, and a delivery
 * whose id is already listed adds nothing — a Stripe redelivery can
 * never grant the same GB twice. Returns { row, duplicate }.
 *
 * The list lives in the fortress_quotas.custom_subscription_ids column
 * (text[], default '{}'). When the column does not exist yet, this
 * throws instead of granting — the caller answers 500 so Stripe
 * retries, rather than granting GB that can never be deduped or
 * removed on cancellation.
 */
export async function applyStackPurchase(db, { userId, addedBytes, subscriptionId, sessionId }) {
  const key = subscriptionId || sessionId || null;
  if (!key) {
    throw new Error('Fortress custom purchase has no subscription or session id to dedupe on.');
  }
  const { row } = await ensureQuotaRow(db, userId);
  if (!('custom_subscription_ids' in row)) {
    throw new Error(
      'fortress_quotas.custom_subscription_ids is missing — the Fortress SQL must add it before custom purchases can settle.',
    );
  }
  const applied = Array.isArray(row.custom_subscription_ids) ? row.custom_subscription_ids : [];
  if (applied.includes(key)) {
    return { row, duplicate: true };
  }
  const next = (Number(row.quota_bytes) || 0) + Math.max(0, Number(addedBytes) || 0);
  const { data, error } = await db
    .from(QUOTAS)
    .update({
      quota_bytes: next,
      custom_subscription_ids: [...applied, key],
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return { row: data, duplicate: false };
}

/**
 * A cancelled CUSTOM subscription removes only its own added room.
 * The allowance never drops below the free allowance, and used_bytes is
 * never touched (stored files stay stored; new uploads just block until
 * the vault has room again).
 *
 * The removed subscription must be one recorded on the row: a stale
 * cancellation (an id never applied, or already removed) removes
 * nothing and returns { row, removed: false }. When the column does not
 * exist yet, this throws — the caller answers 500 so Stripe retries,
 * rather than removing room on an unverifiable cancel.
 */
export async function applyStackCancellation(db, { userId, removedBytes, subscriptionId }) {
  const { row } = await ensureQuotaRow(db, userId);
  if (!('custom_subscription_ids' in row)) {
    throw new Error(
      'fortress_quotas.custom_subscription_ids is missing — the Fortress SQL must add it before custom cancellations can settle.',
    );
  }
  const applied = Array.isArray(row.custom_subscription_ids) ? row.custom_subscription_ids : [];
  if (!subscriptionId || !applied.includes(subscriptionId)) {
    return { row, removed: false };
  }
  const next = Math.max(
    FREE_QUOTA_BYTES,
    (Number(row.quota_bytes) || 0) - Math.max(0, Number(removedBytes) || 0),
  );
  const { data, error } = await db
    .from(QUOTAS)
    .update({
      quota_bytes: next,
      custom_subscription_ids: applied.filter((id) => id !== subscriptionId),
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return { row: data, removed: true };
}

/**
 * A cancelled subscription falls back to the free allowance (used_bytes kept).
 *
 * The deleted subscription must be the one stored on the quota row:
 * a stale cancellation — an old subscription deleted after the buyer
 * moved to a newer one — returns { row, ignored: true } and changes
 * nothing, so a live buyer is never dropped to free by someone else's
 * cancel. A row with no stored subscription id is likewise left alone
 * (the cancel cannot be verified against it). Returns
 * { row, ignored: false } when the downgrade actually happened.
 */
export async function applyCancellation(db, userId, subscriptionId) {
  const row = await getQuotaRow(db, userId);
  if (!row || !subscriptionId || row.stripe_subscription_id !== subscriptionId) {
    return { row, ignored: true };
  }
  // Stacked custom room survives a base-tier cancellation: the free
  // allowance plus whatever custom purchases are still standing. With no
  // stacked room this is exactly the old behaviour (free allowance).
  const oldTier = getTier(row.tier);
  const oldTierBytes = oldTier ? Number(oldTier.bytes) || 0 : Number(row.quota_bytes) || 0;
  const excess = Math.max(0, (Number(row.quota_bytes) || 0) - oldTierBytes);
  const { data, error } = await db
    .from(QUOTAS)
    .update({
      tier: FREE_TIER_ID,
      quota_bytes: FREE_QUOTA_BYTES + excess,
      stripe_subscription_id: null,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return { row: data || row, ignored: false };
}

/** Convenience: read a user's crystal matrix and seed their row from it. */
export async function ensureQuotaFromMatrix(db, userId) {
  let seed = 0;
  try {
    const { data } = await db.from('fortresses_').select('crystal_matrix').eq('id', userId).maybeSingle();
    seed = sumMatrixBytes(data?.crystal_matrix);
  } catch {
    seed = 0; // Never fail quota setup over the matrix read.
  }
  return ensureQuotaRow(db, userId, seed);
}
