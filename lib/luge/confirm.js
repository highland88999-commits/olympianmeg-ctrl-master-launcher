// lib/luge/confirm.js
// Confirm-on-return helpers for the Luge Complete Arsenal: the page
// asks /api/luge/checkout/confirm whether a Stripe session actually
// paid, and this module decides that from the retrieved session and
// grants the arsenal. No framework dependencies — the grant is an
// idempotent upsert, so calling it twice (webhook + confirm, or two
// confirms) can never grant the arsenal twice.

import { LUGE_PREMIUM_COUNT, arsenalGrantRows } from './logic.js';

/**
 * Pure decision for a retrieved Checkout Session and the signed-in
 * caller. Returns { action: 'grant' } only when the money has actually
 * arrived for this rider's arsenal; anything else is
 * { action: 'not_paid', reason } — the page then waits on the webhook
 * instead of granting anything.
 */
export function decideLugeConfirm({ session, userId }) {
  if (!session) return { action: 'not_paid', reason: 'no_session' };
  if (session.payment_status !== 'paid') return { action: 'not_paid', reason: 'unpaid' };
  const meta = session?.metadata || {};
  if (meta.product !== 'luge_arsenal') return { action: 'not_paid', reason: 'wrong_product' };
  if (!userId || meta.user_id !== userId) return { action: 'not_paid', reason: 'wrong_user' };
  return { action: 'grant' };
}

/**
 * Grant the Complete Arsenal to a user. Idempotent upsert on
 * (user_id, sled_id): a second grant of the same sleds writes the same
 * rows and changes nothing. Throws on a database failure so the caller
 * answers 500 and the buyer can retry.
 */
export async function grantArsenal(supabase, userId) {
  const rows = arsenalGrantRows(userId);
  const { error } = await supabase
    .from('luge_inventory')
    .upsert(rows, { onConflict: 'user_id,sled_id', ignoreDuplicates: true });
  if (error) throw error;
  return { granted: LUGE_PREMIUM_COUNT };
}
