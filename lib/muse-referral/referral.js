// lib/muse-referral/referral.js — Muse referral + Hermes mall house store.
// Merlin (Dec 17 2026): tap the code copies it AND starts the install
// flow; no auto-redirect stealing the tap — leaving is the visitor's tap.
// The Muse store is a house storefront in the 3D Hermes mall: walk in
// through its doorway, walk through the back-wall portal, land here.

export const REFERRAL_CODE = '7HADJF';
export const JOIN_URL = 'https://muse.ai/join';
export const REFERRAL_PATH = '/muse-referral';

/**
 * House listing injected ahead of paid listings so the Muse store takes
 * the nearest mall slot. Price is honestly free — it is Merlin's own
 * referral, not a paid tenant, and it never pretends to be one.
 */
export const MUSE_STORE_LISTING = Object.freeze({
  id: 'house-muse-store',
  name: 'Muse Store — Free',
  url: REFERRAL_PATH,
  root_domain: 'olympusverse.com/muse-referral',
  category: 'tech',
  expires_at: null,
  house: true,
  price_label: 'Free',
});

/** Mall/directory listings with the Muse store first, de-duplicated. */
export function withMuseStore(listings) {
  const rest = (Array.isArray(listings) ? listings : []).filter(
    (l) => l && l.id !== MUSE_STORE_LISTING.id && l.url !== REFERRAL_PATH,
  );
  return [MUSE_STORE_LISTING, ...rest];
}

/**
 * Copy with confirmation fallback: clipboard API first, then a select-
 * the-code fallback the page performs. Returns 'copied' | 'select'.
 * Pure given injected clipboard — unit-testable.
 */
export async function copyReferralCode(clipboard, code = REFERRAL_CODE) {
  try {
    if (!clipboard || typeof clipboard.writeText !== 'function') return 'select';
    await clipboard.writeText(code);
    return 'copied';
  } catch (e) {
    return 'select';
  }
}

export const MUSE_REFERRAL_WRAPS = Object.freeze([
  { id: 'hero-panel', surface: 'Referral hero panel backdrop', planned_path: 'public/textures/muse-referral/hero-panel.jpg', fallback_base: '#0a1020', fallback_accent: '#7fd4ff', fallback_pattern: 'plain', size: '1600x900', prompt: 'Deep navy cosmic hall with a glowing cyan omega doorway and soft stars, quiet behind white text, seamless tile, no text' },
  { id: 'code-plate', surface: 'Referral code plate backdrop', planned_path: 'public/textures/muse-referral/code-plate.jpg', fallback_base: '#0a1424', fallback_accent: '#7fd4ff', fallback_pattern: 'panels', size: '1200x600', prompt: 'Dark brushed metal plate with cyan circuit veins and a soft centre glow, quiet behind a large code, seamless tile, no text' },
  { id: 'storefront-sign', surface: 'Hermes mall Muse store sign', planned_path: 'public/textures/muse-referral/storefront-sign.jpg', fallback_base: '#0a1020', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '1600x600', prompt: 'Mall storefront sign band in navy and gold with a glowing omega emblem and starfield, bold and clean, no text' },
  { id: 'store-interior', surface: 'Muse store showroom interior backdrop', planned_path: 'public/textures/muse-referral/store-interior.jpg', fallback_base: '#0d1226', fallback_accent: '#7fd4ff', fallback_pattern: 'panels', size: '1600x1200', prompt: 'Futuristic AI store showroom with cyan light pillars and floating orbs over dark marble, seamless tile, no text' },
  { id: 'portal-ring', surface: 'Muse store back-wall portal ring', planned_path: 'public/textures/muse-referral/portal-ring.jpg', fallback_base: '#08101e', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Glowing cyan portal ring with gold sparks on near-black, centred, bold simple composition, no text' },
  { id: 'continue-orb', surface: 'Continue orb medallion', planned_path: 'public/textures/muse-referral/continue-orb.jpg', fallback_base: '#0a1424', fallback_accent: '#7fd4ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a cyan arrow through a gold ring on dark metal, centred, bold simple composition, no text' },
  { id: 'copy-orb', surface: 'Copy code orb medallion', planned_path: 'public/textures/muse-referral/copy-orb.jpg', fallback_base: '#0a1424', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with two overlapping gold pages and a cyan check on dark metal, centred, bold simple composition, no text' },
  { id: 'letter-wrap', surface: 'Muse title letter wrap', planned_path: 'public/textures/muse-referral/letter-wrap.jpg', fallback_base: '#0a1020', fallback_accent: '#7fd4ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Flowing cyan and gold cosmic light texture for filling title letters, bright and even, seamless tile, no text' },
]);
export function museReferralWrap(id) { return MUSE_REFERRAL_WRAPS.find((w) => w.id === id) || null; }
export function wrapBackground(id, veil = 0.9) {
  const w = museReferralWrap(id);
  if (!w) return {};
  const v = Math.min(0.97, Math.max(0.8, Number(veil) || 0.9));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(5,7,15,${v}), rgba(5,7,15,${v})), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
