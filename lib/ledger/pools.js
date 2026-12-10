// lib/ledger/pools.js
// Pure pool math for the unified ledger — no I/O, no DOM. Server-only;
// never import from client components.
//
// Merlin's profit rule (Dec 10, 2026): 50% of the company's profit goes
// into a "user pot", 50% goes to "Olympus and its interests" (its own
// pool, so a salary / real-world establishments can be drawn from it
// later — no payroll mechanism exists now).
//
// Profit, from unified-ledger rows:
//   revenue = sum(platform_fee_cents) over all rows
//           + sum(gross_cents) of kind='fee' rows (standalone platform
//             income, e.g. a fee with no underlying sale)
//           - sum(platform_fee_cents) of kind='refund' rows (refunds give
//             the platform fee back)
//   costs   = sum(olympus_cost_cents) over all rows (real costs Olympus
//             itself bears on a movement — 0 until Merlin rules otherwise;
//             the Stripe-fee treatment is OPEN, so webhooks leave this 0
//             and the fee stays on the seller's share, as the code does
//             today)
//           + sum(gross_cents) of kind='cost' rows (standalone real costs,
//             e.g. storage)
//   profit  = revenue - costs (may be negative; the pot never goes below 0)
//   user_pot     = profit > 0 ? floor(profit / 2) : 0
//   olympus_pool = profit - user_pot (negative when profit is negative,
//                  so an over-spend is visible instead of hidden)
//
// HOW the user pot is divided among users, when it pays out, and in what
// form is OPEN (awaiting Merlin's word). This module only computes the
// pools; it never moves money and never credits a wallet.

// Aether valuation (Merlin, Dec 10, 2026, 14:22 CST): each aether is $1
// USD (1:1 peg). The chain: presence earns gold (daily capped) -> gold
// converts to aether in-world at 25 gold-value per aether (refinery,
// lib/economy/refinery.js) -> each aether is worth $1. Gold never
// converts to real money directly; only aether ever crosses (after the
// FINTRAC/RPAA flip). Use this whenever the ledger reports an aether
// amount in USD terms; the ledger stores aether in its own units and
// converts only for reporting.
/** USD value of one aether, in whole cents. */
export const AETHER_USD_CENTS = 100;

/** USD value (whole cents) of an aether amount. Non-finite/negative -> 0. */
export function aetherToUsdCents(aether) {
  const n = Number(aether);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * AETHER_USD_CENTS);
}

export function computePools(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const c = (v) => {
    const n = Math.round(Number(v) || 0);
    return Number.isFinite(n) ? n : 0;
  };
  let revenue = 0;
  let costs = 0;
  for (const r of list) {
    const kind = String(r?.kind || '').trim().toLowerCase();
    const platformFee = c(r?.platform_fee_cents);
    const gross = c(r?.gross_cents);
    const olympusCost = c(r?.olympus_cost_cents);
    if (kind === 'refund') {
      revenue -= platformFee;
    } else {
      revenue += platformFee;
      if (kind === 'fee') revenue += gross;
    }
    costs += olympusCost;
    if (kind === 'cost') costs += gross;
  }
  const profit = revenue - costs;
  const userPot = profit > 0 ? Math.floor(profit / 2) : 0;
  const olympusPool = profit - userPot;
  return {
    revenue_cents: revenue,
    costs_cents: costs,
    profit_cents: profit,
    user_pot_cents: userPot,
    olympus_pool_cents: olympusPool,
  };
}
