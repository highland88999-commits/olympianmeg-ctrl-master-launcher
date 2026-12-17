// Auction House — pure logic: categories, countdowns, bid increments,
// watchlist helpers. No network; house showcase pieces are labelled HOUSE and never biddable. Prices and minimum
// bids mirror the server rules in lib/auction/helpers.js; the server is the
// source of truth and its error messages are shown verbatim.

// --- deterministic hash (stable medallion fallback per listing) ---------------

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// --- categories (the forge's World Engine categories) ------------------------

export const CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'world', label: 'Worlds' },
  { value: 'character', label: 'Characters' },
  { value: 'weapon', label: 'Weapons' },
  { value: 'vehicle', label: 'Vehicles' },
  { value: 'weather', label: 'Weather' },
  { value: 'object', label: 'Objects' },
  // Species databases (lib/auction/species.js). Like Land Tiles, this
  // is a browse category of the house, NOT a forge category: the files
  // are house products sold as repeatable downloads (first 20 free,
  // then $5.00), not unique forge assets, so this tab renders its own
  // panel instead of querying the listings API.
  { value: 'species', label: 'Species' },
  // Earth 2 land resale (lib/earth2/land-sale.js). Land titles are
  // not forge assets, so this tab renders the house's Land Tiles
  // panel instead of querying the listings API.
  { value: 'land_tiles', label: 'Land Tiles' },
];

export function categoryLabel(value) {
  const found = CATEGORIES.find((c) => c.value === String(value || '').toLowerCase());
  return found ? found.label : String(value || 'Item');
}

// --- money -------------------------------------------------------------------

/** Plain-English USD formatting for integer cents: 1250 -> "$12.50". */
export function formatUsdCents(cents) {
  const c = Math.round(Number(cents) || 0);
  return `$${(c / 100).toFixed(2)}`;
}

/** Parse a dollars string from a money input into whole cents. NaN if invalid. */
export function dollarsToCents(input) {
  const n = Number(String(input || '').trim().replace(/[$,]/g, ''));
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100);
}

// --- countdown ----------------------------------------------------------------

export function msUntilClose(listing, nowMs) {
  if (!listing || !listing.ends_at) return null;
  return Math.max(0, new Date(listing.ends_at).getTime() - nowMs);
}

export function formatCountdown(ms) {
  if (ms === null) return 'No end date';
  if (ms <= 0) return 'Closed';
  const totalSec = Math.floor(ms / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`;
  return d > 0 ? `${d}d ${clock}` : clock;
}

export function lotStatus(listing, nowMs) {
  const ms = msUntilClose(listing, nowMs);
  if (ms === null) return 'live';
  if (ms <= 0) return 'closed';
  if (ms <= 60 * 60 * 1000) return 'ending-soon';
  return 'live';
}

// --- bid increments (mirrors the server: max($1, 5% of current)) --------------

export function minBidIncrementCents(currentBidCents) {
  const current = Math.max(0, Math.round(Number(currentBidCents) || 0));
  return Math.max(100, Math.ceil(current * 0.05));
}

/** Honest minimum next bid for a listing: the starting bid if no bids yet. */
export function minNextBidCents(listing) {
  const current = Math.round(Number(listing?.current_bid_cents) || 0);
  if (!current || current <= 0) {
    return Math.round(Number(listing?.starting_bid_cents) || 0);
  }
  return current + minBidIncrementCents(current);
}

export function acceptsBids(listing) {
  const lt = String(listing?.listing_type || '').toLowerCase();
  return lt === 'auction' || lt === 'both';
}

export function hasBuyNow(listing) {
  const lt = String(listing?.listing_type || '').toLowerCase();
  return (lt === 'fixed' || lt === 'both') && Math.round(Number(listing?.buy_now_price_cents) || 0) > 0;
}

export function listingTitle(listing) {
  return (listing?.title || listing?.display_name || 'Untitled creation').trim();
}

// --- watchlist (pure list ops; storage guarded for SSR) --------------------------

export function toggleWatch(watchlist, lotId) {
  const set = new Set(watchlist);
  if (set.has(lotId)) set.delete(lotId);
  else set.add(lotId);
  return [...set];
}

export function isWatched(watchlist, lotId) {
  return watchlist.includes(lotId);
}

const WATCH_KEY = 'auction-house:watchlist:v1';

export function loadWatchlist() {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WATCH_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveWatchlist(list) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(WATCH_KEY, JSON.stringify(list));
  } catch {
    // storage unavailable — watchlist just won't persist
  }
}

// --- procedural medallion palette (fallback when no 3D params or image) ---------

const PALETTES = [
  ['#f59e0b', '#78350f'],
  ['#38bdf8', '#0c4a6e'],
  ['#a78bfa', '#4c1d95'],
  ['#34d399', '#064e3b'],
  ['#fb7185', '#881337'],
  ['#facc15', '#713f12'],
];

export function medallionPalette(lotId) {
  return PALETTES[hashString(String(lotId)) % PALETTES.length];
}

// --- server error translation (plain English, no card-shaming) -----------------

/**
 * Map known server errors to the exact plain-English line the UI should show.
 * Unknown errors pass through verbatim.
 */
export function friendlyAuctionError(message) {
  const msg = String(message || '').trim();
  if (!msg) return 'Something went wrong. Please try again.';
  if (/extra verification/i.test(msg)) {
    return 'Your card needs extra verification — wallet payment works right now.';
  }
  if (/card could not be authorized/i.test(msg)) {
    return 'The card could not be authorized. Check the card or pay with your wallet instead.';
  }
  if (/card payments are not connected/i.test(msg)) {
    return 'Card payments are not connected yet — wallet payment works right now.';
  }
  if (/insufficient available balance/i.test(msg)) {
    return 'Your wallet does not have enough available balance for this.';
  }
  return msg;
}

// --- house showcase (honest floor seeding) ----------------------------------
// When no real listings are live the floor shows these Olympus HOUSE
// pieces so the room is not empty. They are NOT listings: no seller, no
// bids, no price, nothing to buy — the card says so plainly. The moment
// a real listing exists in a category, real listings replace them.
export const HOUSE_SHOWCASE = Object.freeze([
  { id: 'house-gavel', house: true, category: 'object', title: 'The House Gavel', blurb: 'Olympus house piece — the gavel that opens every sale. Showcase only, not for sale.' },
  { id: 'house-world', house: true, category: 'world', title: 'House World — First Forge', blurb: 'Forged by the house to show what a world lot looks like. Showcase only, not for sale.' },
  { id: 'house-weapon', house: true, category: 'weapon', title: 'House Blade', blurb: 'A house-forged weapon on display. Your forged weapons list beside it. Showcase only.' },
  { id: 'house-vehicle', house: true, category: 'vehicle', title: 'House Speeder', blurb: 'House vehicle on the floor for scale. Showcase only, not for sale.' },
  { id: 'house-character', house: true, category: 'character', title: 'The Auctioneer', blurb: 'The house auctioneer, on display. Showcase only, not for sale.' },
  { id: 'house-weather', house: true, category: 'weather', title: 'House Storm', blurb: 'A bottled house weather system. Showcase only, not for sale.' },
]);

export function houseShowcaseFor(category) {
  if (!category || category === 'all') return [...HOUSE_SHOWCASE];
  return HOUSE_SHOWCASE.filter((h) => h.category === category);
}

// --- ambience treatments (visibly different per mode, testable) -------------
// The shared AmbienceBackdrop cycles video -> still -> off; these are the
// auction room's own light/fog treatment per mode so the modes read
// differently even before/without the backdrop art.
export const AMBIENCE_TREATMENTS = Object.freeze({
  video: Object.freeze({ label: 'Video', overlay: 'radial-gradient(ellipse at 50% 0%, rgba(245,158,11,0.20), rgba(10,8,5,0.55) 70%)', fog: 'rgba(245,158,11,0.10)', headerFilter: 'saturate(1.15) brightness(1.05)' }),
  still: Object.freeze({ label: 'Still', overlay: 'radial-gradient(ellipse at 50% 0%, rgba(56,189,248,0.14), rgba(5,8,14,0.62) 72%)', fog: 'rgba(56,189,248,0.08)', headerFilter: 'saturate(0.85) brightness(0.92) hue-rotate(-12deg)' }),
  off: Object.freeze({ label: 'Off', overlay: 'linear-gradient(rgba(10,8,5,0.96), rgba(10,8,5,0.98))', fog: 'rgba(0,0,0,0)', headerFilter: 'grayscale(0.55) brightness(0.72)' }),
});

export function ambienceTreatment(mode) {
  return AMBIENCE_TREATMENTS[mode] || AMBIENCE_TREATMENTS.still;
}

// --- presence (real viewers only; null = unknown, never invented) -----------
export const PRESENCE_FRESH_MS = 90 * 1000;

export function countFreshViewers(rows, nowMs) {
  if (!Array.isArray(rows)) return null;
  const seen = new Set();
  for (const r of rows) {
    const t = new Date(r?.last_seen || r?.updated_at || 0).getTime();
    if (Number.isFinite(t) && nowMs - t <= PRESENCE_FRESH_MS && r?.user_id) seen.add(String(r.user_id));
  }
  return seen.size;
}

export function presenceLabel(watching) {
  if (watching === null || watching === undefined || !Number.isFinite(Number(watching))) return null;
  const n = Math.max(0, Math.round(Number(watching)));
  return n === 1 ? '1 watching now' : `${n} watching now`;
}

// --- sell picker: every forge creation, both owner accounts ------------------
// Root cause of "forge creations don't show": the picker queried only
// /api/profiles/<signed-in-id>/creations (one account, world_engine_assets
// only), so creations forged under Merlin's other account — and saber-forge
// creations, which live in the backpack record, not world_engine_assets —
// never appeared. /api/auction/my-creations now unions the owner accounts;
// saber creations merge in here from the backpack record.
export const PICKER_CATEGORIES = Object.freeze([
  { value: 'all', label: 'All' },
  { value: 'world', label: 'Worlds' },
  { value: 'character', label: 'Characters' },
  { value: 'creature', label: 'Creatures' },
  { value: 'weapon', label: 'Weapons' },
  { value: 'vehicle', label: 'Vehicles' },
  { value: 'weather', label: 'Weather' },
  { value: 'object', label: 'Objects' },
  { value: 'asset_link', label: 'Linked assets' },
]);

/** A backpack saber-forge item as a picker creation (minted to a real
 *  asset row at list time; until then it carries no asset id). */
export function saberToCreation(item) {
  if (!item || item?.meta?.source !== 'saber-forge') return null;
  return {
    id: `saber:${item.uid || item.id}`,
    display_name: item.name || 'Forged saber',
    category: 'weapon',
    asset_url: null,
    generation_params: { source: 'saber-forge', saberForge: item.meta.saberForge || null, backpack_uid: item.uid || item.id },
    is_listed: false,
    source: 'saber-forge',
    backpack_uid: item.uid || item.id,
    saber_design: item.meta.saberForge || null,
  };
}

/** Merge server creations + backpack sabers, dropping sabers already
 *  minted to an asset row (generation_params.backpack_uid) and listed lots. */
export function mergeCreations(serverCreations, backpackItems) {
  const server = (Array.isArray(serverCreations) ? serverCreations : []).filter((c) => c && !c.is_listed);
  const minted = new Set(server.map((c) => c?.generation_params?.backpack_uid).filter(Boolean).map(String));
  const sabers = (Array.isArray(backpackItems) ? backpackItems : [])
    .map(saberToCreation)
    .filter((c) => c && !minted.has(String(c.backpack_uid)));
  const seen = new Set();
  return [...sabers, ...server].filter((c) => {
    const k = String(c.id);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function sellFormEnabled({ loading, creations }) {
  return !loading && Array.isArray(creations) && creations.length > 0;
}

/** datetime-local min value (local time, no seconds) for "now". */
export function endsMinValue(nowMs) {
  const d = new Date(nowMs);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
