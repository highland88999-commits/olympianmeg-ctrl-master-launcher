// lib/photocopier/library.js — photocopier library law (Merlin,
// Dec 25 2026: "library, shareable to friends/Agora/Alexandria...
// simplify distribution of digital products and possibly even
// physical products if a sku were applied to each copy... Using
// sql, maybe a user says I have this many available. Each
// transaction takes one away (or rather the black hole spits it
// out) when the black hole has spit that out, it notifies the
// user... say I have 8 tomato's. I want to sell them. The black
// hole spits out 8 tomato's and they get sent to the agora
// marketplace for purchase?").
//
// The model: a seller stocks an item in their photocopier library
// with a quantity ("I have 8 tomatoes"). Stocking prints that many
// copies into the hole, each copy carrying its own SKU
// (base SKU + serial). The listing is shared to the destinations
// the seller picks: friends, Agora, Alexandria. Every transaction
// makes the black hole spit out exactly one copy — inventory goes
// down by one, that copy's SKU now belongs to the buyer, and the
// seller is notified. When the hole has spit out the last copy,
// the listing is sold out; it never spits a copy it does not hold.
//
// Pure logic: no DOM, no network. Persistence lives in
// supabase/photocopier-library.sql (staged, NOT run — SQL gate) and
// app/api/hitchhikers-guide/library/route.js. Prices are the
// seller's own (artist picks the price law); caps here are derived
// builder numbers for Merlin to ratify, never prices.

export const DESTINATIONS = ['friends', 'agora', 'alexandria'];
export const ITEM_KINDS = ['digital', 'physical'];
export const MAX_QUANTITY = 999; // derived cap, Merlin to ratify
export const MAX_PRICE_GOLD = 1000000;

const TITLE_MAX = 80;
const DESC_MAX = 500;

// Base SKU from the title + a short fingerprint of the original (or
// the seller's stocking stamp for physical goods with no file).
// OLY-TOMATO-8F3K — readable on a shelf, unique per stocked item
// because the fingerprint differs; the SQL unique constraint is
// the final word.
export function baseSku(title, fingerprint) {
  const slug = String(title || 'item')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24) || 'ITEM';
  const fp = String(fingerprint || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 6)
    .toUpperCase() || '000000';
  return `OLY-${slug}-${fp}`;
}

// Every copy carries its own SKU: base + serial. 8 tomatoes stock
// OLY-TOMATO-…-001 through -008; the hole spits them out in order.
export function copySku(base, serial, quantity) {
  const width = Math.max(3, String(Math.max(quantity || 1, 1)).length);
  return `${base}-${String(serial).padStart(width, '0')}`;
}

export function copySkus(base, quantity) {
  return Array.from({ length: quantity }, (_, i) => copySku(base, i + 1, quantity));
}

export function validateDestinations(raw) {
  const list = Array.isArray(raw) ? raw : [];
  const picked = DESTINATIONS.filter((d) => list.includes(d));
  return picked; // empty = private library only, a real choice
}

// Validate a stocking request. Returns { ok, value } or
// { ok:false, error } in plain English for the readout.
export function validateStock(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Tell the hole what you are stocking.' };
  const title = String(body.title || '').trim().slice(0, TITLE_MAX);
  if (!title) return { ok: false, error: 'Give it a name — "Tomatoes", say.' };
  const kind = ITEM_KINDS.includes(body.kind) ? body.kind : 'digital';
  const quantity = Math.floor(Number(body.quantity));
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    return { ok: false, error: `How many do you have? 1 to ${MAX_QUANTITY}.` };
  }
  const priceGold = body.price_gold === '' || body.price_gold == null
    ? 0
    : Math.floor(Number(body.price_gold));
  if (!Number.isFinite(priceGold) || priceGold < 0 || priceGold > MAX_PRICE_GOLD) {
    return { ok: false, error: 'Price is a whole number of gold, 0 for free.' };
  }
  const assetKind = ['model', 'image', 'video', 'book', 'other'].includes(body.asset_kind)
    ? body.asset_kind
    : 'other';
  return {
    ok: true,
    value: {
      title,
      description: String(body.description || '').trim().slice(0, DESC_MAX),
      kind,
      asset_kind: assetKind,
      quantity,
      price_gold: priceGold,
      destinations: validateDestinations(body.destinations),
      sha256: typeof body.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(body.sha256)
        ? body.sha256.toLowerCase()
        : null,
      original_name: String(body.original_name || '').trim().slice(0, 120) || null,
    },
  };
}

// Inventory truth, one place: available is what the hole still
// holds; spitOut is what transactions have taken. The hole never
// spits past zero — sold out is a state, not an error to hide.
export function inventoryState(item) {
  const total = Math.max(0, Math.floor(Number(item?.quantity_total) || 0));
  const available = Math.min(total, Math.max(0, Math.floor(Number(item?.quantity_available) || 0)));
  return {
    total,
    available,
    spitOut: total - available,
    soldOut: available === 0,
    label: available === 0
      ? `Sold out — the hole spit out all ${total}`
      : `${available} of ${total} still in the hole`,
  };
}

// The Agora announcement for a listing shared there. Agora is the
// town square; the marketplace shelf is the library listing itself
// (category matrix dropped MARKETPLACE — the store owns commerce),
// so the post points buyers at the Guide where the hole spits the
// copy out. Plain words, SKU named, count honest.
export function agoraPostFor(item) {
  const inv = inventoryState(item);
  const price = item.price_gold > 0 ? `${item.price_gold} gold each` : 'free';
  return {
    title: `${item.title} — ${inv.available} available (${price})`.slice(0, 120),
    body: [
      item.description || '',
      `Stocked in the photocopier library at the Hitchhiker's Guide. SKU ${item.sku}.`,
      `The black hole holds ${inv.available} of ${inv.total} copies; each purchase spits one out with its own SKU.`,
      'Get yours: olympusverse.com/hitchhikers-guide (Pack → Library).',
    ].filter(Boolean).join('\n\n').slice(0, 2000),
    category: 'craft',
  };
}

// Seller notification when the hole spits a copy out, and the
// buyer's receipt. The seller hears about every single spit.
export function spitOutNotice({ item, copy, remaining, buyerName }) {
  const who = buyerName || 'A buyer';
  return {
    seller: {
      title: `The black hole spit out a ${item.title}`,
      body: `${who} took copy ${copy.sku}. ${remaining} left in the hole${remaining === 0 ? ' — sold out!' : ''}.`,
    },
    buyer: {
      title: `Your ${item.title} is yours`,
      body: `The black hole spit out copy ${copy.sku} for you. It is stamped with your name in the library ledger.`,
    },
  };
}

// Who may see a listing: the owner always; friends when shared to
// friends (friendship checked server-side); anyone signed in when
// shared to Agora or Alexandria (public shelves).
export function listingVisibleTo(item, { viewerId, isFriend } = {}) {
  if (!item) return false;
  if (viewerId && item.owner_id === viewerId) return true;
  const dest = Array.isArray(item.destinations) ? item.destinations : [];
  if (dest.includes('agora') || dest.includes('alexandria')) return true;
  if (dest.includes('friends') && isFriend) return true;
  return false;
}

export function publicListing(item) {
  const inv = inventoryState(item);
  return {
    id: item.id,
    owner_id: item.owner_id,
    sku: item.sku,
    title: item.title,
    description: item.description || '',
    kind: item.kind,
    asset_kind: item.asset_kind,
    price_gold: item.price_gold,
    destinations: item.destinations || [],
    quantity_total: inv.total,
    quantity_available: inv.available,
    sold_out: inv.soldOut,
    inventory_label: inv.label,
    agora_post_id: item.agora_post_id || null,
    created_at: item.created_at || null,
  };
}
