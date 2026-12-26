// lib/creator/dashboard.js
// Pure helpers for the Creator Studio section of the ONE
// profile (components/profile/CreatorStudio.jsx; /creator
// folded in Dec 26 2026).
// No I/O, no DOM — safe to unit-test in plain Node
// (tests/creator-dashboard.test.mjs).
//
// Honest-data rule: every number the studio shows is derived here from
// rows the APIs actually returned, and each summary carries its scope
// (e.g. creations are the latest page fetched, not a lifetime total
// unless the page came back short). Nothing is estimated or padded.

/** Format whole CAD cents as $d.cc (sign before the dollars). */
export function fmtCents(cents) {
  const c = Math.round(Number(cents) || 0);
  const sign = c < 0 ? '-' : '';
  const a = Math.abs(c);
  return `$${sign}${Math.floor(a / 100)}.${String(a % 100).padStart(2, '0')}`;
}

/**
 * Parse a price typed into the studio into whole cents.
 * Returns { ok, cents, error }. Empty input is not ok (nothing to save);
 * unlisting is its own explicit action, never a magic 0 typed here.
 */
export function parsePriceInput(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return { ok: false, cents: 0, error: 'Enter a price first.' };
  const dollars = Number(text);
  if (!Number.isFinite(dollars)) return { ok: false, cents: 0, error: 'That price is not a number.' };
  const cents = Math.round(dollars * 100);
  if (cents < 100) return { ok: false, cents: 0, error: 'Price must be at least $1.00. Use Unlist to remove a listing.' };
  if (cents > 100000000) return { ok: false, cents: 0, error: 'Price cannot exceed $1,000,000.' };
  return { ok: true, cents, error: null };
}

/**
 * Summarize the creations page returned by
 * GET /api/profiles/:id/creations?limit=N. That endpoint reads
 * creations as one combined list, so linked accounts' creations arrive
 * together here exactly as they do on Profile and in the Auction House
 * sell picker. `capped` is true when the page filled the limit, meaning
 * older creations exist beyond what is shown — the UI must say so.
 */
export function summarizeCreations(creations, limit) {
  const rows = Array.isArray(creations) ? creations : [];
  const byCategory = {};
  let inAuction = 0;
  let worlds = 0;
  for (const c of rows) {
    const cat = String((c && c.category) || 'other');
    byCategory[cat] = (byCategory[cat] || 0) + 1;
    if (c && c.is_listed) inAuction += 1;
    if (cat === 'world') worlds += 1;
  }
  const categories = Object.entries(byCategory)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
  const lim = Math.max(0, Math.round(Number(limit) || 0));
  return {
    shown: rows.length,
    limit: lim,
    capped: lim > 0 && rows.length >= lim,
    inAuction,
    worlds,
    categories,
  };
}

/** The four creator steps, in order, with their real destinations. */
export const CREATOR_STEPS = Object.freeze([
  {
    n: 1,
    title: 'Forge something',
    body: 'Build a world or another creation in the World Engine forge.',
    href: '/world-engine',
    linkLabel: 'Open the forge',
    wrap: 'forge-card',
  },
  {
    n: 2,
    title: 'See it on your profile',
    body: 'Your creations live on your profile. This profile and the Auction House sell picker read the same combined creations list — for linked accounts, creations from both accounts appear together, so nothing looks missing just because you signed in with the other account.',
    href: '/profile',
    linkLabel: 'View profile creations',
    wrap: 'creations-panel',
  },
  {
    n: 3,
    title: 'Put a price on it',
    body: 'Price a world right here in Creator Studio, or list any creation in the Auction House sell picker (tap “Sell an item” there). Pricing and earnings here act on the account you are signed in with now.',
    href: '/auction-house',
    linkLabel: 'Open the auction sell picker',
    wrap: 'auction-card',
  },
  {
    n: 4,
    title: 'Earnings land in your wallet',
    body: 'When a creation sells, you are credited in CAD in your wallet, net of the Stripe fee and a $1.00 platform fee. Wallet credit unlocks for withdrawal on Dec 11, 2027.',
    href: '/wallet',
    linkLabel: 'View wallet',
    wrap: 'wallet-card',
  },
]);
