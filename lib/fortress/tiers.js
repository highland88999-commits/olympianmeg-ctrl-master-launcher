// Fortress of Solitude — storage tier catalog + quota math.
//
// REAL Stripe products (collected read-only from the Stripe dashboard,
// all Active, created May 2026 — recurring MONTHLY subscriptions in CAD).
// Price IDs are read from env vars at runtime (FORTRESS_PRICE_*); the
// dashboard IDs below are the fallback ONLY when an env var is unset.
// Exception: the 5 TB tier has NO dashboard fallback — its old $25 Price
// ID was removed Dec 10, 2026 (the tier is $35 now) and checkout charges
// it via dynamic pricing until a $35 catalog Price exists.
// Display prices are the real dashboard amounts — never invented.
//
// The fifth card, "Secure Pipeline", is not storage at all: it describes the
// real encrypted upload pipeline (client-side AES-GCM-256 via
// lib/fortress/vault-crypto.js). Its button shows pipeline status, never a
// purchase.

export const FREE_TIER_ID = 'free';

// Merlin's call: everyone starts with a 1 GB free allowance, applied when
// their fortress_quotas row is first created.
export const FREE_QUOTA_BYTES = 1_000_000_000;

// Per-file cap for a user's private vault bucket, set at bucket creation
// (lib/fortress/vault-storage.js) and shown up front in the Fortress UI so
// a save never fails mid-save on a bare size error. This is the STORED
// object size (the encrypted blob), not the original file size. Decimal
// bytes, matching this file's GB/MB units and formatBytes — so the UI
// honestly reads "500 MB".
export const VAULT_PER_FILE_LIMIT_BYTES = 500 * 1_000_000;

const GB = 1_000_000_000;
const TB = 1_000_000_000_000;

export const FORTRESS_TIERS = {
  [FREE_TIER_ID]: {
    id: FREE_TIER_ID,
    label: 'Free Vault',
    bytes: FREE_QUOTA_BYTES,
    priceEnv: null, // included — nothing to buy
    priceId: null,
    priceLabel: null,
    productName: null,
    blurb: 'Every vault starts here. 1 GB of encrypted crystal storage, free.',
  },
  '50gb': {
    id: '50gb',
    label: '50 GB',
    bytes: 50 * GB,
    productName: 'Fortress Acolyte',
    priceEnv: 'FORTRESS_PRICE_50GB',
    priceId: 'price_1TbAUzC6BMYhx5j9ZzBPyCyX',
    priceLabel: '$2.00 CAD/month',
    blurb: 'Room for a lifetime of photos, documents, and keepsakes.',
  },
  '250gb': {
    id: '250gb',
    label: '250 GB',
    bytes: 250 * GB,
    productName: 'Fortress Kryptonian',
    priceEnv: 'FORTRESS_PRICE_250GB',
    priceId: 'price_1TbAWHC6BMYhx5j9ZzBPyCyX',
    priceLabel: '$5.00 CAD/month',
    blurb: 'A serious archive — years of video and raw media.',
  },
  '1tb': {
    id: '1tb',
    label: '1 TB',
    bytes: 1 * TB,
    productName: 'Fortress Elder',
    priceEnv: 'FORTRESS_PRICE_1TB',
    priceId: 'price_1TbAXJC6BMYhx5j997KqUX4F',
    priceLabel: '$10.00 CAD/month',
    blurb: 'A full terabyte of encrypted vault space.',
  },
  '5tb': {
    id: '5tb',
    label: '5 TB',
    bytes: 5 * TB,
    productName: 'Fortress God',
    priceEnv: 'FORTRESS_PRICE_5TB',
    // NO dashboard fallback Price ID: the old $25 Price ID
    // must never be used again — the tier is $35 now. Until a $35 catalog
    // Price exists (FORTRESS_PRICE_5TB env), checkout charges $35 via
    // dynamic pricing (see checkout route).
    priceId: null,
    priceLabel: '$35.00 CAD/month',
    blurb: 'The deep archive — everything, kept forever.',
  },
};

/**
 * CUSTOM TIERS (Merlin, 2026-10-26 — approved: "custom tiers plus the
 * temporary lane"). The user picks ANY storage amount and pays
 * proportionally; every custom purchase ADDS to their allowance
 * (stacking — see applyStackPurchase in quota-store.js). The free tier
 * stays the default for everyone; the fixed tiers below stay exactly
 * as-is alongside the custom option.
 *
 * RATE — SET BY MERLIN Dec 10, 2026: $0.10 CAD per GB/month. Deliberately
 * above the dearest fixed plan (50 GB at $0.04/GB) so the fixed plans
 * are always the better deal per gig — custom pays for flexibility, plans
 * pay for value. The old $0.04 default was rejected by Merlin the same
 * day ("not good pricing... Mine carry a profit margin").
 *
 * MINIMUM — 5 GB: at $0.10/GB that is $0.50, exactly Stripe's minimum
 * charge for CAD (verified Dec 10, 2026 on Stripe docs). A smaller buy
 * could not be charged at all.
 */
export const CUSTOM_TIER_RATE_CENTS_PER_GB = 10; // $0.10 CAD per GB/month
export const CUSTOM_TIER_MIN_GB = 5;
export const CUSTOM_TIER_MAX_GB = 5000; // 5 TB — matches the largest fixed tier

/** Monthly price in cents for a custom amount (exact — $0.10/GB is integral). */
export function customTierPriceCents(gb) {
  const n = Math.floor(Number(gb) || 0);
  if (!Number.isFinite(n)) return 0;
  return n * CUSTOM_TIER_RATE_CENTS_PER_GB;
}

/** Allowance bytes for a custom amount (GB = 1,000,000,000, as in the tiers above). */
export function customTierBytes(gb) {
  const n = Math.floor(Number(gb) || 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return n * GB;
}

/** True when a custom amount is in the purchasable range (a real number, not a coerced string). */
export function isValidCustomGb(gb) {
  return typeof gb === 'number' && Number.isInteger(gb) && gb >= CUSTOM_TIER_MIN_GB && gb <= CUSTOM_TIER_MAX_GB;
}

/** The 5 TB tier's charge: $35 CAD/month, in cents. */
export const FIVE_TB_PRICE_CENTS = 3500;

/**
 * Resolve the Price ID to charge for the 5 TB tier — NEVER trust a stored
 * Price ID at face value. The old $25 Price ID lived in
 * FORTRESS_PRICE_5TB until Dec 10, 2026, and using it as-is would charge
 * $25 for a $35 tier.
 * An env Price ID is used only after Stripe itself confirms it charges
 * $35 CAD/month; anything else — wrong amount, wrong currency, wrong
 * interval, or a retrieve failure — falls back to dynamic pricing
 * ($35 via price_data), exactly like the custom tier. A prices.create
 * failure throws (the caller answers 502).
 * Returns { priceId, dynamic }.
 */
export async function resolveFiveTbPriceId(stripe, env = process.env) {
  const candidate = env?.FORTRESS_PRICE_5TB || null;
  if (candidate) {
    try {
      const price = await stripe.prices.retrieve(candidate);
      if (
        price?.unit_amount === FIVE_TB_PRICE_CENTS &&
        price?.currency === 'cad' &&
        price?.recurring?.interval === 'month'
      ) {
        return { priceId: candidate, dynamic: false };
      }
    } catch {
      // Retrieve failed — fall through to dynamic pricing, never fatal.
    }
  }
  const created = await stripe.prices.create({
    currency: 'cad',
    recurring: { interval: 'month' },
    unit_amount: FIVE_TB_PRICE_CENTS,
    product_data: { name: 'Fortress God' },
  });
  return { priceId: created.id, dynamic: true };
}

/** Display label for a custom amount. */
export function customTierLabel(gb) {
  return `${gb} GB custom`;
}

/** Stacked room: allowance above the user's base tier (0 when none). */
export function stackedBytesForRow(row, tier) {
  const quota = Number(row?.quota_bytes) || 0;
  const base = Number(tier?.bytes) || 0;
  return Math.max(0, quota - base);
}

// Ordered card list for the UI (paid tiers ascending).
export const PAID_TIER_IDS = ['50gb', '250gb', '1tb', '5tb'];

/** Look up a tier by id; null for anything unknown (never throw on bad input). */
export function getTier(tierId) {
  return FORTRESS_TIERS[tierId] || null;
}

/** True only for tiers that can actually be purchased. */
export function isPurchasableTier(tierId) {
  const t = getTier(tierId);
  return !!t && t.id !== FREE_TIER_ID;
}

/**
 * Resolve the Stripe Price ID for a tier: env var first, dashboard fallback.
 * Returns null when neither exists (checkout then answers honestly).
 */
export function resolvePriceId(tierId, env = process.env) {
  const t = getTier(tierId);
  if (!t || !isPurchasableTier(tierId)) return null;
  return env[t.priceEnv] || t.priceId || null;
}

/** Human-readable size: 1 GB, 4.2 GB, 50 GB, 1 TB. */
export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return '0 B';
  if (n >= TB) return `${trimNum(n / TB)} TB`;
  if (n >= GB) return `${trimNum(n / GB)} GB`;
  if (n >= 1_000_000) return `${trimNum(n / 1_000_000)} MB`;
  if (n >= 1_000) return `${trimNum(n / 1_000)} KB`;
  return `${n} B`;
}

function trimNum(x) {
  return Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/\.?0+$/, '');
}

/**
 * Hard quota gate for the upload path.
 * `usedBytes` = bytes already stored; `incomingBytes` = the new file.
 * Returns { ok, message } — the message is honest UI copy, human-readable.
 */
export function checkQuota({ usedBytes, quotaBytes, incomingBytes }) {
  const used = Math.max(0, Number(usedBytes) || 0);
  const quota = Math.max(0, Number(quotaBytes) || 0);
  const incoming = Math.max(0, Number(incomingBytes) || 0);
  if (used + incoming <= quota) return { ok: true, message: '' };
  return {
    ok: false,
    message: `You've used ${formatBytes(used)} of ${formatBytes(quota)} — upgrade to store more.`,
  };
}

/** Sum of rawSize across a crystal matrix (used to seed used_bytes for legacy files). */
export function sumMatrixBytes(matrix) {
  if (!Array.isArray(matrix)) return 0;
  return matrix.reduce((acc, node) => acc + (Number(node?.rawSize) || 0), 0);
}
