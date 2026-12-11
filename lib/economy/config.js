// lib/economy/config.js
// GOLD — the in-house credit economy. ALL tunables live here; nothing else
// in the codebase hard-codes a gold rate, cap, or conversion.
//
// Merlin's rules (locked):
// - Gold is in-house store credit ("gold" is Merlin's own name — use it in UI).
// - Gold can NEVER be bought, cashed out, transferred, or converted to crypto.
// - Gold is dollars-off at checkout only, up to 100% of a bill, never more.
// - Earned gold is server-validated, append-only, idempotent, rate-limited.

export const ECONOMY = {
  // Conversion: 100 gold = $1.00 — Design A, the governing design
  // (Merlin's order, Dec 11, 2026: "Make the code match the plan";
  // the video's daily presence gold, 60/day worth $0.60, only fits
  // this rate). Design B ($1 = 100,000 liquid gold, margin-aware
  // redemption cap) is SUPERSEDED as the governing design — its
  // records and docs remain for reference, but nothing in code
  // prices off it.
  // Redemption is whole cents only; any fractional remainder stays as gold
  // on the balance.
  GOLD_PER_DOLLAR: 100,

  // Engagement: gold earned per active minute in the app (heartbeat).
  ENGAGEMENT_GOLD_PER_MINUTE: 1,
  // Engagement: max gold per user per UTC day from heartbeats.
  // Design A cap, confirmed by the Dec 11, 2026 video ruling:
  // 60 gold/day = $0.60.
  ENGAGEMENT_DAILY_CAP: 60,

  // Mining: gold earned per Liquid Gold bar sold (server-verified via replay).
  // Unchanged by the rate move: a bar is still 25 gold — now worth $0.25
  // at checkout (was $0.025) — and the $1/day cap below allows 4 bars a day.
  MINE_GOLD_PER_BAR: 25,
  // Mining: max gold per user per UTC day from mining claims.
  // $1.00/day at 100 gold = $1 (was 1000 gold/day at the old rate).
  MINING_DAILY_CAP: 100,
  // Mining: a single claim may cover at most this many game ticks (1 hour).
  MINE_MAX_TICKS_PER_CLAIM: 36000,
  // Mining: a single claim may carry at most this many logged actions.
  MINE_MAX_ACTIONS_PER_CLAIM: 5000,

  // Refinery conversions (Merlin's corrected model, 2026-10-22): the
  // refinery's molten gold converts to GOLD BARS (its upgrade currency —
  // an internal loop, uncapped) or to AETHER, the platform's true
  // currency (server balance, lib/economy/aether.js). The AETHER leg is
  // capped at 4000 gold-value converted per user per UTC day (40 aether
  // at 100 gold-value per aether — see below), enforced server-side
  // from the refinery conversion diary. The cap is the aether leg's
  // alone: the bars path, the gold scattered through the universe,
  // mining, engagement and the forge all keep their own rules.
  REFINERY_DAILY_CAP: 4000,
  // Gold value of one refinery batch (bar-equivalent), in gold-value
  // units. A batch refines to AETHER_PER_BAR aether, so the refinery
  // rate is 100 gold-value per aether: 1 aether = $1 = 100 gold.
  // Was 25: the batch used to mirror mining's bar price
  // (MINE_GOLD_PER_BAR), which priced an aether at $0.25 under the new
  // rate. A batch's gold-value is the refinery's own conversion
  // accounting, not spendable gold — the player-visible yield is
  // unchanged, 1 aether per finished batch, 40 aether/day.
  REFINERY_GOLD_VALUE_PER_BAR: 100,
  // Aether yield per converted bar-equivalent batch. Deliberately 1:
  // every other aether surface uses small integers (Earth interior
  // pickups, Dracula's +1/+3 gifts, the +10 jackpot), so aether stays
  // scarce. Merlin-ratifiable; the daily cap above is denominated in
  // gold value, so changing this changes yield, never the cap's worth.
  AETHER_PER_BAR: 1,
  // The aether ledger's own backstop cap for the 'refinery' reason
  // group, in AETHER units — derived from the two values above:
  // (4000 gold-value / 100 gold-value per bar) * 1 aether per bar = 40.
  REFINERY_AETHER_DAILY_CAP: 40,
  // Refinery claims replay from a server checkpoint, so a claim segment
  // only spans play since the last seal: at most 10 hours of game ticks
  // and 5000 actions per segment.
  REFINERY_MAX_SEGMENT_TICKS: 360000,
  REFINERY_MAX_ACTIONS_PER_CLAIM: 5000,

  // Seasonal pumpkin harvest (Halloween, Merlin's call 2026-10-09):
  // one gold piece per pumpkin = 100 gold. At 100 gold = $1 that is
  // $1.00 a pumpkin — the whole $1/day engagement budget in one piece.
  // FLAGGED Dec 11, 2026: Merlin has not ruled on re-pricing it; the
  // $0.10 value it used to carry would be 10 gold.
  PUMPKIN_GOLD_PER_PIECE: 100,
  // Engagement: hard daily ceiling for ALL engagement-sourced gold per user
  // (Design A, Merlin's order Dec 11, 2026): $1/day = 100 gold units.
  // (The v2/Design B figure was 1000 gold units — superseded.)
  // Pumpkin harvests credit with reason 'engagement:pumpkin-harvest' under
  // capGroup 'engagement', so the SQL sums them together with heartbeats —
  // harvests eat into the same $1/day budget, never on top of it.
  // (Heartbeats keep their own tighter 60/day sub-cap via the same group.)
  ENGAGEMENT_DAILY_CAP_USD1: 100,

  // Stripe will not charge less than this (US cents). If gold would leave a
  // remainder below the minimum, we apply slightly less gold so the card
  // charge lands exactly on the minimum instead of failing.
  STRIPE_MIN_CHARGE_CENTS: 50,

  // Heartbeat: client posts at most this often; the server additionally
  // enforces one accrual per 60-second window per user.
  HEARTBEAT_INTERVAL_MS: 60000,
  // Heartbeat: only count the user as active if input happened within this window.
  HEARTBEAT_ACTIVE_WINDOW_MS: 5 * 60000,
};

// --- Derived helpers (pure; unit-tested) ---------------------------------

/** Whole gold units needed to cover `cents` at the current rate. */
export function goldForCents(cents) {
  return Math.ceil(cents * ECONOMY.GOLD_PER_DOLLAR / 100);
}

/** Whole-cent value of `gold` units (fractional remainder is dropped — it stays as gold). */
export function centsForGold(gold) {
  return Math.floor(gold * 100 / ECONOMY.GOLD_PER_DOLLAR);
}

/**
 * Work out a gold discount for a bill. Pure math, no I/O.
 * Returns { discountCents, goldToSpend, chargeCents, paidByGold }.
 *
 * opts.maxDiscountCents (optional): a server-derived ceiling on the gold
 * discount for this order (used by the store's $15-per-hoodie-line rule).
 * The discount is min(what the balance allows, the bill, the cap).
 * Non-positive or missing cap = uncapped (existing behavior, unchanged).
 */
export function computeGoldDiscount(balanceGold, totalCents, opts = {}) {
  const balance = Math.max(0, Math.floor(balanceGold || 0));
  const total = Math.max(0, Math.floor(totalCents || 0));
  const rawCap = Number.isFinite(opts?.maxDiscountCents) ? Math.floor(opts.maxDiscountCents) : Infinity;
  const cap = rawCap > 0 ? rawCap : Infinity;
  if (total === 0 || balance === 0) {
    return { discountCents: 0, goldToSpend: 0, chargeCents: total, paidByGold: false };
  }
  let discountCents = Math.min(centsForGold(balance), total, cap);
  let goldToSpend = discountCents * ECONOMY.GOLD_PER_DOLLAR / 100;
  // Keep goldToSpend an integer number of gold units (whole cents only).
  goldToSpend = Math.floor(goldToSpend);
  discountCents = centsForGold(goldToSpend);
  let chargeCents = total - discountCents;
  if (chargeCents === 0) {
    return { discountCents, goldToSpend, chargeCents: 0, paidByGold: true };
  }
  // Never leave a card remainder below Stripe's minimum: apply a little less
  // gold so the card charge lands exactly on the minimum. (Catalog prices are
  // all >= $2.00, so a total at/below the minimum only arises in theory —
  // guard it so the discount can never go negative.)
  if (chargeCents < ECONOMY.STRIPE_MIN_CHARGE_CENTS) {
    if (total <= ECONOMY.STRIPE_MIN_CHARGE_CENTS) {
      return { discountCents: 0, goldToSpend: 0, chargeCents: total, paidByGold: false };
    }
    discountCents = total - ECONOMY.STRIPE_MIN_CHARGE_CENTS;
    goldToSpend = Math.floor(discountCents * ECONOMY.GOLD_PER_DOLLAR / 100);
    discountCents = centsForGold(goldToSpend);
    chargeCents = total - discountCents;
  }
  return { discountCents, goldToSpend, chargeCents, paidByGold: false };
}

/** Plain-English "X gold (≈ $Y.YY)". */
export function formatGold(gold) {
  const g = Math.max(0, Math.floor(gold || 0));
  const dollars = (centsForGold(g) / 100).toFixed(2);
  return `${g.toLocaleString('en-US')} gold (≈ $${dollars})`;
}
