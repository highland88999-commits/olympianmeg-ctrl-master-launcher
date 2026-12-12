// lib/shows/fee.js
// Shared shows fee math for PERSEPHONE and PerSymphony ticket sales.
//
// Merlin's ruling (Dec 11, 2026 ~22:41 CST, sweep finding C3):
// "10 % to Olympus plus the dollar fee plus the transaction fee."
//
// Per transaction (one checkout session):
//   net            = gross - transaction (card) fee
//   ten percent    = round(net * 10%)   — the existing base on both
//                    surfaces (PERSEPHONE webhook and PerSymphony
//                    computeLedger both split gross minus the real
//                    Stripe fee; event costs never enter either path)
//   dollar fee     = $1.00 flat per transaction, Olympus's, whole
//   Olympus take   = ten percent + dollar fee
//   performer net  = net - Olympus take, floored at $0 (the card fee
//                    comes out of the performer's share, never out of
//                    Olympus's $1 — same pattern as Creator/Store/Art)
//
// Pure math only — no I/O, no server imports — safe for client
// components (PerSymphony pages import lib/persymphony/tickets.js,
// which builds on this). The ledger reversal that uses this math
// lives in lib/shows/refund-reversal.js (server-only).

/** Olympus's percentage of net on shows. */
export const SHOWS_TEN_PERCENT_RATE = 0.10;

/** Flat platform fee per show transaction, in cents — $1.00, whole. */
export const SHOWS_PLATFORM_FEE_CENTS = 100;

function cents(v) {
  const n = Math.round(Number(v) || 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Split one show transaction (or an aggregate of `transactions`
 * transactions) per Merlin's ruling. All values whole cents.
 *
 * The $1 fee is per transaction, so an aggregate must say how many
 * transactions it covers. A zero-gross aggregate (free tickets, no
 * sale) carries no dollar fee — there was no transaction to fee.
 */
export function showsSplit({ grossCents, stripeFeeCents, transactions = 1 } = {}) {
  const gross = cents(grossCents);
  const stripeFee = cents(stripeFeeCents);
  const txns = gross > 0 ? Math.max(0, Math.floor(Number(transactions) || 0)) : 0;
  const net = Math.max(0, gross - stripeFee);
  const tenPercentCents = Math.round(net * SHOWS_TEN_PERCENT_RATE);
  const dollarFeeCents = txns * SHOWS_PLATFORM_FEE_CENTS;
  const olympusTakeCents = tenPercentCents + dollarFeeCents;
  const performerNetCents = Math.max(0, net - olympusTakeCents);
  return {
    grossCents: gross,
    stripeFeeCents: stripeFee,
    netCents: net,
    transactions: txns,
    tenPercentCents,
    dollarFeeCents,
    olympusTakeCents,
    performerNetCents,
  };
}

/**
 * Proportional reversal target: `amountCents` scaled by the share of
 * the charge that came back. Full refund -> the whole amount; partial
 * -> the matching share; no refund -> 0. (Creator clawback pattern.)
 */
export function proportionalReversalCents({ amountCents, refundedCents, chargeTotalCents } = {}) {
  const amount = cents(amountCents);
  const refunded = cents(refundedCents);
  const total = Math.round(Number(chargeTotalCents) || 0);
  if (amount <= 0 || refunded <= 0) return 0;
  if (total <= 0) return amount;
  return Math.min(amount, Math.round((amount * Math.min(refunded, total)) / total));
}
