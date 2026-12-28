// lib/trifold/entitlement.js
// Server-only TRIFOLD entitlement: signup is tied to the signed-in
// Olympus account. The subscription row is written ONLY by the Stripe
// webhook (signature-verified); entitlement is the verified session
// email matching that row with a live status. Never client-asserted.
// (A user_id column on trifold_subscriptions is the durable upgrade —
// SQL held for Merlin/Gemini review; email match is exact because the
// checkout route now forces customer_email = account email.)

import { TRIFOLD_PRICE_CENTS } from './constants.js';

export function isEntitledRow(row, now = new Date()) {
  if (!row) return false;
  if (row.status === 'active') return true;
  if (row.status === 'trialing') {
    if (!row.trial_ends_at) return true;
    return new Date(row.trial_ends_at).getTime() > now.getTime();
  }
  return false;
}

export async function getSubscriptionForEmail(admin, email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) return null;
  const { data, error } = await admin
    .from('trifold_subscriptions')
    .select('email, status, trial_ends_at, stripe_customer_id, stripe_subscription_id')
    .eq('email', clean)
    .maybeSingle();
  if (error) throw new Error('Could not check your subscription.');
  return data || null;
}

/** Wallet available balance (cents) for the account; 0 when no wallet. */
export async function walletAvailableCents(admin, userId) {
  try {
    const { data } = await admin
      .from('wallets')
      .select('balance_cents, held_cents')
      .eq('user_id', userId)
      .maybeSingle();
    if (!data) return 0;
    return Math.max(0, (Math.round(Number(data.balance_cents) || 0)) - (Math.round(Number(data.held_cents) || 0)));
  } catch {
    return 0;
  }
}

export async function entitlementForUser(admin, user) {
  const row = await getSubscriptionForEmail(admin, user?.email);
  const available = await walletAvailableCents(admin, user.id);
  return {
    entitled: isEntitledRow(row),
    status: row?.status || null,
    trialEndsAt: row?.trial_ends_at || null,
    walletAvailableCents: available,
    walletCoversFirstMonth: available >= TRIFOLD_PRICE_CENTS,
    firstMonthCents: TRIFOLD_PRICE_CENTS,
  };
}
