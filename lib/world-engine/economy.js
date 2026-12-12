// World Engine — credit economy (pure logic, no I/O).
//
// Aether is the module's credit currency. Merlin's rule (Dec 11, 2026):
// 20 free creations per user per 6 months; after that, $2 per 10
// creations (20 cents each).
//
// ⚠️ PRICE READING — FLAGGED, NOT SETTLED: "$2/10" is implemented here
// as $2 per 10 creations, i.e. 20 cents per creation. The alternative
// reading is $2 PER creation. Merlin can correct it with one word; if
// he does, only CREATION_PRICE_CENTS changes (and CREATION_PRICE_AETHER
// below, which is derived from it).
//
// The paid path still runs on the existing Aether rail: the ledger holds
// Aether tokens and Stripe sells Aether in packs, so the dollar price is
// converted at the module's own sale rate — 100 Aether = $4.99, so one
// Aether ≈ 4.99¢ and 20¢ ≈ 4.008 Aether → 4 Aether per creation. Ten
// creations therefore cost 40 Aether ≈ $1.996 at the tier rate: $2 per
// 10 within half a cent, rounded in the user's favour.
//
// The 6-month window is per user and server-side: the ledger row carries
// free_window_start (the timestamp of the first free creation in the
// window) and free_used. The window ends 6 months after it starts; the
// client never supplies the count or the window.

// 20 free creations per user per 6-month window.
export const FREE_CREATIONS_PER_WINDOW = 20;

// Length of one free-allowance window, in calendar months.
export const WINDOW_MONTHS = 6;

// $2 per 10 creations = 20 cents per creation (see the flagged reading above).
export const CREATION_PRICE_CENTS = 20;
export const CREATIONS_PER_PRICE_BLOCK = 10;

// The same price on the Aether rail: 20¢ at the tier rate ($4.99 per 100
// Aether) is 4.008 Aether, rounded to 4 — 10 creations = 40 Aether.
export const CREATION_PRICE_AETHER = 4;

// Server-priced credit tiers. Prices are defined here, on the server, and
// the client never sends a price — only a tier id. Amounts are in cents.
export const CREDIT_TIERS = [
  { id: 'aether-100', tokens: 100, cents: 499, label: '100 Aether', price: '$4.99' },
  { id: 'aether-1000', tokens: 1000, cents: 1999, label: '1,000 Aether', price: '$19.99' },
];

/** Look up a tier by id. Returns undefined for unknown ids. */
export function tierById(tierId) {
  return CREDIT_TIERS.find((t) => t.id === tierId);
}

/**
 * Add calendar months to a date, clamping the day to the end of the
 * target month (Jan 31 + 1 month = Feb 28/29, not Mar 3).
 */
export function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return d;
}

/** The instant a window that started at `windowStart` ends. */
export function windowEndsAt(windowStart) {
  return addMonths(new Date(windowStart), WINDOW_MONTHS);
}

/**
 * True when there is no usable window: no start recorded, an
 * unparseable start, or `now` is at/past the window's end.
 */
export function windowExpired(windowStart, now = new Date()) {
  if (!windowStart) return true;
  const start = new Date(windowStart);
  if (Number.isNaN(start.getTime())) return true;
  return new Date(now).getTime() >= windowEndsAt(start).getTime();
}

/**
 * The price of one creation, in Aether. Flat since Dec 11, 2026:
 * every category costs the same $2-per-10 price (20¢ each, 4 Aether).
 * The category argument is kept so callers do not change shape; it no
 * longer changes the price. The old per-category cost map (world 500,
 * weather 300, character/creature/vehicle 200, object/weapon 100,
 * asset_link 50) is struck by Merlin's rule.
 */
export function costFor(category) {
  void category;
  return CREATION_PRICE_AETHER;
}

/**
 * Decide how a synthesis is paid for given the user's ledger row.
 *
 * ledger: { tokens, free_used, free_window_start } | null (new user)
 * Returns one of:
 *   { ok: true, isFree, updates, cost, freeRemaining, tokensRemaining, windowEndsAt }
 *   { ok: false, required, available }              // 402 insufficient funds
 *
 * `updates` is the exact patch to write back to the ledger row. The
 * window is anchored at the user's first free creation in the window
 * and resets 6 months after that start — never by calendar month, and
 * never from anything the client sends.
 */
export function computeBilling(ledger, cost, now = new Date()) {
  const at = new Date(now);
  const tokens = ledger?.tokens ?? 0;
  const freeUsed = ledger?.free_used ?? 0;
  const windowStart = ledger?.free_window_start ?? null;
  const price = Number.isFinite(cost) ? cost : CREATION_PRICE_AETHER;

  // No live window (new user, or the old window ended): a free
  // creation that opens a fresh 6-month window starting now.
  if (windowExpired(windowStart, at)) {
    return {
      ok: true,
      isFree: true,
      updates: { free_used: 1, free_window_start: at.toISOString() },
      cost: 0,
      freeRemaining: FREE_CREATIONS_PER_WINDOW - 1,
      tokensRemaining: tokens,
      windowEndsAt: windowEndsAt(at).toISOString(),
    };
  }

  // Free creations left in this window.
  if (freeUsed < FREE_CREATIONS_PER_WINDOW) {
    return {
      ok: true,
      isFree: true,
      updates: { free_used: freeUsed + 1 },
      cost: 0,
      freeRemaining: FREE_CREATIONS_PER_WINDOW - freeUsed - 1,
      tokensRemaining: tokens,
      windowEndsAt: windowEndsAt(windowStart).toISOString(),
    };
  }

  // Paid path: $2 per 10 creations, charged on the Aether rail.
  if (tokens < price) {
    return { ok: false, required: price, available: tokens };
  }
  return {
    ok: true,
    isFree: false,
    updates: { tokens: tokens - price },
    cost: price,
    freeRemaining: 0,
    tokensRemaining: tokens - price,
    windowEndsAt: windowEndsAt(windowStart).toISOString(),
  };
}

/** Human-readable balance line for the UI. */
export function formatBalance(tokens) {
  const n = Number.isFinite(tokens) ? tokens : 0;
  return `${n.toLocaleString()} Aether`;
}
