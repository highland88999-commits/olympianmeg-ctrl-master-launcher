// lib/affiliates/wraps.js
// Wrap registry for the affiliates surfaces (magenta = wrap me). Every
// surface renders its fallback colour today; returned art from the
// affiliates-graphics package swaps in per surface with no layout change.
// Verify returned files against affiliates-graphics-map.csv before wiring.
export const AFFILIATE_WRAPS = Object.freeze([
  { id: 'become-hero', surface: 'Become-an-affiliate card backdrop', planned_path: 'public/textures/affiliates/become-hero.jpg', fallback_base: '#0a1626', fallback_accent: '#fbbf24', fallback_pattern: 'panels', size: '1024x1024', prompt: 'Deep navy Olympus plaza at dusk, a golden referral beacon sending light threads to distant doorways, hopeful and calm, no text' },
  { id: 'wallet-panel', surface: 'Wallet balance hero panel texture', planned_path: 'public/textures/affiliates/wallet-panel.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1024x1024', prompt: 'Very dark emerald obsidian panel with faint gold veins, quiet enough to sit behind large white numbers, seamless tile, no text' },
  { id: 'share-card', surface: 'Referral link / share card backdrop', planned_path: 'public/textures/affiliates/share-card.jpg', fallback_base: '#0d1226', fallback_accent: '#3a86ff', fallback_pattern: 'panels', size: '1024x1024', prompt: 'Dark navy panel, one bright blue chain-link motif of light joining two glowing orbs, subtle, seamless tile, no text' },
  { id: 'empty-commissions', surface: 'No commissions yet empty state', planned_path: 'public/textures/affiliates/empty-commissions.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Peaceful deep-green night garden, a single sprouting golden seedling under starlight, patient hopeful mood, no text' },
  { id: 'pending-cost', surface: 'Commission awaiting cost finalization chip', planned_path: 'public/textures/affiliates/pending-cost.jpg', fallback_base: '#1a1608', fallback_accent: '#fbbf24', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Small round amber hourglass emblem glowing on dark metal, centred, bold simple icon-like composition, no text' },
  { id: 'payout-ready', surface: 'Payout account ready state', planned_path: 'public/textures/affiliates/payout-ready.jpg', fallback_base: '#071a12', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Small round emerald bank-temple emblem with a gold checkmark glow on dark metal, centred, bold simple composition, no text' },
  { id: 'setup-pending', surface: 'Program not connected yet / honest error state', planned_path: 'public/textures/affiliates/setup-pending.jpg', fallback_base: '#1a1608', fallback_accent: '#fbbf24', fallback_pattern: 'panels', size: '1024x1024', prompt: 'Warm amber workshop bench with an unopened toolbox and a blank blueprint, waiting-to-be-built mood, soft light, no text' },
  { id: 'liability-banner', surface: 'Owner liability dashboard header banner', planned_path: 'public/textures/affiliates/liability-banner.jpg', fallback_base: '#160d12', fallback_accent: '#f87171', fallback_pattern: 'panels', size: '1024x1024', prompt: 'Deep navy ledger hall, rows of small glowing red and emerald balance orbs on dark shelves, calm and orderly, seamless tile, no text' },
  { id: 'referred-people', surface: 'Referred people stat backdrop', planned_path: 'public/textures/affiliates/referred-people.jpg', fallback_base: '#0d1226', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Small constellation of violet and gold orbs connected by thin light threads on deep navy, centred, simple composition, no text' },
]);

export function affiliateWrap(id) {
  return AFFILIATE_WRAPS.find((w) => w.id === id) || null;
}

/** CSS background for a wrap surface: art over its fallback colour. */
export function wrapBackground(id) {
  const w = affiliateWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(7,13,29,0.72), rgba(7,13,29,0.72)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
