// lib/museum/art-market.js — Museum art market law (Merlin, Dec 26 2026).
//
// His words: "Add all of our graphics to the museum and make it so any
// ones past what's already there expands down. Swipe page to the right
// (a second page) users can upload their art here and make the portion
// of that dollar per 10 relative to the amount of graphics belonging to
// them in a single download credit (that being 10 per $1) it's an easy
// way to sell their art… add a third for non ai art where users can
// upload and choose their price for that piece… money for sales on this
// third page, Olympus collects 3% and they keep 97%. Every new piece
// they get a link to share it with friends. No minimum here, our fee is
// 3% and we don't collect the $1.00 fee on this one."
//
// Three pages:
//   Page 1 — the Museum: the pieces already hanging, then ALL Olympus
//     graphics (lib/textures/catalog.js) expanding down. Downloads ride
//     the existing gallery credit law ($1 = 10 credits, 1 credit = 1
//     download — lib/gallery.js).
//   Page 2 — Your Art (credit wing): users upload art; buyers spend
//     download credits on it. The artist earns the portion of that
//     dollar relative to how many of the 10 downloads in a credit pack
//     are theirs: 1 of 10 = $0.10, 3 of 10 = $0.30, all 10 = the whole
//     dollar. Per download that is exactly pack price / pack size.
//   Page 3 — Non-AI Art: users upload art they made without AI and pick
//     their own price (artist picks the price law; empty is rejected,
//     0 is free on purpose). Olympus collects 3%, the artist keeps 97%.
//     NO $1.00 platform fee on this page, and NO minimum price set by
//     Olympus. Every piece gets a share link.
//
// Pure logic: no DOM, no network. Persistence lives in
// supabase/museum-art-market.sql (staged, NOT run — SQL gate) and
// app/api/museum/art/*. Until Merlin green-lights that SQL the API
// answers honest offline and the pages say so plainly.
//
// Derived builder numbers (Merlin to ratify, never prices): upload size
// cap, title/description lengths, and the sanity ceiling on a typed
// price. The $1/10 pack, the 97/3 split, no-$1-fee and no-minimum are
// Merlin's own numbers above.

export const WINGS = ['credits', 'nonai'];
export const PAGE_BY_WING = { credits: 2, nonai: 3 };

// Page 2 credit law — same pack the gallery already sells.
export const PACK_PRICE_CENTS = 100; // $1.00
export const DOWNLOADS_PER_PACK = 10;
export const ARTIST_CENTS_PER_DOWNLOAD = PACK_PRICE_CENTS / DOWNLOADS_PER_PACK; // 10

// Page 3 split law.
export const OLYMPUS_CUT_PERCENT = 3;
export const ARTIST_KEEP_PERCENT = 97;
export const PLATFORM_FEE_CENTS = 0; // Merlin: no $1.00 fee on page 3

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // derived cap, Merlin to ratify
export const MAX_PRICE_CENTS = 100000 * 100; // derived sanity ceiling, Merlin to ratify
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const EXT_BY_TYPE = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const TITLE_MAX = 80; // derived
const DESC_MAX = 500; // derived

// The portion of the dollar: an artist whose pieces take n of the 10
// downloads in a credit pack earns n/10 of that dollar. One download of
// their piece is 1/10 — $0.10 — so earnings accrue per download and the
// proportion holds for any mix a buyer picks.
export function artistShareForDownloads(downloads, packDownloads = DOWNLOADS_PER_PACK, packCents = PACK_PRICE_CENTS) {
  const n = Math.max(0, Math.floor(Number(downloads) || 0));
  const pack = Math.max(1, Math.floor(Number(packDownloads) || DOWNLOADS_PER_PACK));
  const cents = Math.max(0, Math.round(Number(packCents) || 0));
  return Math.round((n / pack) * cents);
}

// Page 3 split: Olympus 3%, artist 97%, no $1 fee, no minimum. Rounding
// goes to the artist's side of the ledger: Olympus takes round(3%) and
// the artist keeps every remaining cent, so a 1-cent piece pays the
// artist the whole cent and the two shares always sum to the price.
export function nonAiSplit(priceCents) {
  const price = Math.max(0, Math.round(Number(priceCents) || 0));
  const olympusCents = Math.round((price * OLYMPUS_CUT_PERCENT) / 100);
  return {
    priceCents: price,
    olympusCents,
    artistCents: price - olympusCents,
    platformFeeCents: PLATFORM_FEE_CENTS,
  };
}

// Parse an artist-typed price ("12", "12.50", 0) into cents. Empty is
// rejected — never silently free. 0 typed on purpose is free.
export function parsePriceToCents(raw) {
  if (raw === '' || raw === null || raw === undefined) {
    return { ok: false, error: 'Type your price — 0 if you want it free.' };
  }
  const text = String(raw).trim().replace(/^\$/, '');
  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return { ok: false, error: 'Price is dollars and cents, like 12.50 — 0 for free.' };
  }
  const cents = Math.round(Number(text) * 100);
  if (!Number.isFinite(cents) || cents < 0 || cents > MAX_PRICE_CENTS) {
    return { ok: false, error: 'That price is outside what the till can hold.' };
  }
  return { ok: true, cents };
}

export function formatCents(cents) {
  const c = Math.max(0, Math.round(Number(cents) || 0));
  return `$${(c / 100).toFixed(2)}`;
}

// Share slug: readable title + short suffix so two pieces with the same
// title never collide. The SQL unique constraint is the final word.
export function pieceSlug(title, suffix) {
  const base = String(title || 'art')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'art';
  const tail = String(suffix || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 6);
  return tail ? `${base}-${tail}` : base;
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(slug);
}

// Every new piece gets a link to share with friends. Page 2 pieces open
// on page 2, page 3 pieces on page 3, the piece named in the link.
export function sharePath(piece) {
  const page = PAGE_BY_WING[piece?.wing] || 2;
  return `/museum?page=${page}&piece=${encodeURIComponent(piece?.slug || '')}`;
}

// Validate an upload's listing half (the file itself goes straight to
// storage through the signed upload URL; this checks the words, the
// wing, the price and the storage path the owner claims).
export function validatePiece(body, ownerId) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Tell the museum about the piece.' };
  const wing = WINGS.includes(body.wing) ? body.wing : null;
  if (!wing) return { ok: false, error: 'Pick a page: Your Art (credits) or Non-AI Art.' };
  const title = String(body.title || '').trim().slice(0, TITLE_MAX);
  if (!title) return { ok: false, error: 'Give the piece a title.' };
  const description = String(body.description || '').trim().slice(0, DESC_MAX);
  const storagePath = String(body.storage_path || '').trim();
  // The file must sit in the owner's own folder — nobody lists a file
  // out of someone else's folder.
  if (!ownerId || !storagePath.startsWith(`museum-art/${ownerId}/`)) {
    return { ok: false, error: 'Upload the art first, then hang it.' };
  }
  const contentType = IMAGE_TYPES.includes(body.content_type) ? body.content_type : null;
  if (!contentType) return { ok: false, error: 'Art is a JPEG, PNG, WebP or GIF image.' };

  let priceCents = null;
  if (wing === 'nonai') {
    // Artist picks the price. Empty rejected, 0 free, no minimum.
    const parsed = parsePriceToCents(body.price);
    if (!parsed.ok) return parsed;
    priceCents = parsed.cents;
    if (body.non_ai_attested !== true) {
      return { ok: false, error: 'Page 3 is for art made without AI — confirm this piece is yours, made by hand.' };
    }
  }
  return {
    ok: true,
    value: {
      wing,
      title,
      description,
      storage_path: storagePath,
      content_type: contentType,
      price_cents: priceCents,
      non_ai_attested: wing === 'nonai',
    },
  };
}
