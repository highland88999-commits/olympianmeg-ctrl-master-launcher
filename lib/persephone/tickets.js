// lib/persephone/tickets.js
// PERSEPHONE ticket pricing — the ARTIST picks the price (Merlin,
// Dec 19 2026). There is no house catalog and no imposed tier price.
//
// How it works: the artist creates their show in PerSymphony and types
// their own ticket price(s) there (free — $0 — is allowed, same as
// PerSymphony has always allowed). That artist-entered price is stored
// server-side on the show's tier row, and PerSymphony checkout charges
// exactly that stored price; a buyer's browser can never name its own
// price. Persephone is the hall/Viewport; it does not set prices.
//
// This module only validates an artist-entered price and remembers the
// old fixed-tier ids so already-paid legacy sessions can still settle
// through the webhook (the amount Stripe actually charged is the truth
// there — no legacy price is stored or charged here).

export const MAX_QTY = 8;

/**
 * Parse an artist-entered dollar price into whole cents.
 * Accepts "0" (free), "12", "12.50", 12.5. Returns null when the field
 * is empty or not a valid non-negative amount — empty is NOT free;
 * free is when the artist types 0 on purpose.
 */
export function parseArtistPriceCents(input) {
  if (input === null || input === undefined) return null;
  const str = String(input).trim().replace(/^\$/, '').replace(/,/g, '');
  if (str === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const cents = Math.round(Number(str) * 100);
  return Number.isSafeInteger(cents) && cents >= 0 ? cents : null;
}

/**
 * Validate one artist-priced ticket tier.
 * priceCents is whatever the artist set — 0 (free) is a real choice.
 * Returns { ok, errors[], name, priceCents, qty, totalCents }.
 */
export function validateArtistTicket({ name, priceCents, qty } = {}) {
  const errors = [];
  const label = String(name || '').trim();
  if (!label) errors.push('Give the ticket a name.');
  const price = Number(priceCents);
  if (!Number.isInteger(price) || price < 0) {
    errors.push('Set your ticket price — 0 means free.');
  }
  const q = Number(qty);
  if (!Number.isInteger(q) || q < 1) errors.push('Pick at least 1 ticket.');
  else if (q > MAX_QTY) errors.push(`At most ${MAX_QTY} tickets per order.`);
  if (errors.length > 0) {
    return { ok: false, errors, name: label, priceCents: 0, qty: 0, totalCents: 0 };
  }
  return { ok: true, errors: [], name: label, priceCents: price, qty: q, totalCents: price * q };
}

// Legacy fixed-tier ids from before artist pricing. Kept ONLY so the
// webhook can settle sessions that were already paid under the old
// catalog; they carry no price and nothing new can be bought with them.
const LEGACY_TICKETS = [
  { id: 'ga', name: 'General Admission' },
  { id: 'front', name: 'Front Row' },
  { id: 'vip', name: 'VIP Booth' },
];

export function getLegacyTicket(id) {
  return LEGACY_TICKETS.find((t) => t.id === id) || null;
}

// Back-compat name for lib/persephone/order-settle.js (legacy settle only).
export const getTicket = getLegacyTicket;
