// lib/wallet/payout-guards.js — Ownership + transfer-verification guards
// for wallet payouts (Fix 17). Server-only: the async verifier talks to
// Stripe and Supabase; the matchers are pure and headless-testable.

import { getConnectState } from '@/lib/connect/server';

/** Stripe Connect account ids look like acct_ + alphanumerics. */
export function isConnectAccountId(value) {
  return /^acct_[A-Za-z0-9]+$/.test(String(value || '').trim());
}

/**
 * Validate a payout_destination against the user's own Connect account
 * (the ownership signal in connect_accounts, written at onboarding).
 * Returns { ok: true } / { ok: true, clear: true } for an empty value
 * (clearing the destination), or { ok: false, status, error }.
 * An unvalidated free-text value is never accepted.
 */
export function validatePayoutDestination(destination, connectState) {
  const dest = String(destination || '').trim();
  if (!dest) return { ok: true, clear: true };
  if (!isConnectAccountId(dest)) {
    return { ok: false, status: 400, error: 'That does not look like a Stripe account id — it should start with acct_.' };
  }
  if (!connectState || connectState.tables === false) {
    return { ok: false, status: 503, error: 'The Connect service is not configured yet.' };
  }
  if (!connectState.stripe_account_id) {
    return { ok: false, status: 409, error: 'Connect your Stripe account first — only your own connected account can be a payout destination.' };
  }
  if (dest !== connectState.stripe_account_id) {
    return { ok: false, status: 403, error: 'That Stripe account is not the one connected to your account.' };
  }
  return { ok: true };
}

/**
 * Pure: does a Stripe transfer match this withdrawal? Amount must match
 * exactly; currency must match when known; the destination must match
 * the user's payout destination when known; and a transfer whose
 * metadata names a withdrawal must name THIS one (transfers the payout
 * queue created carry metadata.withdrawal_id).
 */
export function checkTransferMatches(transfer, withdrawal, { currency, expectedDestination } = {}) {
  if (!transfer || typeof transfer !== 'object') return { ok: false, error: 'No transfer found.' };
  const amount = Math.round(Number(transfer.amount) || 0);
  if (amount !== Math.round(Number(withdrawal?.amount_cents) || 0)) {
    return { ok: false, error: `Transfer amount (${amount}) does not match the withdrawal (${withdrawal?.amount_cents}).` };
  }
  if (currency && String(transfer.currency || '').toLowerCase() !== String(currency).toLowerCase()) {
    return { ok: false, error: `Transfer currency (${transfer.currency}) does not match the withdrawal currency (${currency}).` };
  }
  if (expectedDestination && transfer.destination && String(transfer.destination) !== String(expectedDestination)) {
    return { ok: false, error: 'Transfer destination is not this user’s payout destination.' };
  }
  const metaWid = transfer.metadata && transfer.metadata.withdrawal_id;
  if (metaWid && String(metaWid) !== String(withdrawal?.id)) {
    return { ok: false, error: 'That transfer belongs to a different withdrawal.' };
  }
  return { ok: true };
}

/**
 * Verify a stripe_transfer_id on mark_completed against Stripe.
 * Returns { ok: true, verified: true, transfer_id, destination_checked }
 * or { ok: false, status, error }.
 *
 * What is verified live: the transfer exists, its amount and currency
 * match the withdrawal, its destination matches the user's saved payout
 * destination (or their Connect account when no destination is saved),
 * its metadata — when it names a withdrawal — names this one, and no
 * other withdrawal already completed with the same transfer id.
 * What is NOT verified: whether the money actually arrived in the
 * destination account (Stripe reports the transfer, not the payout to
 * the connected account's bank) — a transfer id alone never proves
 * receipt.
 */
export async function verifyTransferForWithdrawal({ stripe, admin, withdrawal, transferId }) {
  if (!transferId) return { ok: false, status: 400, error: 'stripe_transfer_id is required.' };
  if (!stripe) return { ok: false, status: 503, error: 'Stripe is not configured — the transfer id cannot be verified.' };
  let transfer;
  try {
    transfer = await stripe.transfers.retrieve(transferId);
  } catch {
    return { ok: false, status: 400, error: 'Stripe has no transfer with that id.' };
  }
  // Expected destination: the user's saved payout destination, else their Connect account.
  let currency = 'usd';
  let expectedDestination = '';
  try {
    const { data: wallet } = await admin
      .from('wallets')
      .select('currency, payout_destination')
      .eq('user_id', withdrawal.user_id)
      .maybeSingle();
    if (wallet?.currency) currency = String(wallet.currency);
    if (wallet?.payout_destination) expectedDestination = String(wallet.payout_destination).trim();
  } catch {
    /* destination check degrades to the Connect state below */
  }
  if (!expectedDestination) {
    try {
      const state = await getConnectState(admin, withdrawal.user_id);
      if (state?.stripe_account_id) expectedDestination = state.stripe_account_id;
    } catch {
      /* no destination signal — amount/currency/metadata only */
    }
  }
  const match = checkTransferMatches(transfer, withdrawal, {
    currency,
    expectedDestination: expectedDestination || undefined,
  });
  if (!match.ok) return { ok: false, status: 400, error: match.error };
  // One transfer id must never complete two withdrawals.
  const { data: other } = await admin
    .from('wallet_withdrawals')
    .select('id')
    .eq('stripe_transfer_id', transferId)
    .neq('id', withdrawal.id)
    .maybeSingle();
  if (other) return { ok: false, status: 409, error: 'That transfer already completed another withdrawal.' };
  return { ok: true, verified: true, transfer_id: transfer.id, destination_checked: !!expectedDestination };
}
