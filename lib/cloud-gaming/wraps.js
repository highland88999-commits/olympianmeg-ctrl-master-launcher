// lib/cloud-gaming/wraps.js — Cloud Gaming graphic-wrap registry.
// 12 surfaces, keyed by surface ID. Art returns through Merlin later
// (package: ~/workspace/your_files/cloud-gaming-graphics/); until then
// each surface wears its procedural fallback gradient/colour — never
// bare white, never magenta (magenta means "wrap me"). Paths are the
// package delivery paths; filenames are fixed by the map CSV.

const T = '/textures/cloud-gaming/';

function wrap(file, fallback, group, label) {
  return { path: `${T}${file}`, fallback, group, label };
}

export const CLOUD_GAMING_WRAPS = {
  'cg-hero-backdrop': wrap('cg-hero-backdrop.jpg', '#1e1065', 'Page', 'hero backdrop — mount above the clouds, game streams rising'),
  'cg-finder-panel': wrap('cg-finder-panel.jpg', '#0c2436', 'Panels', 'finder quiz panel backdrop, calm dark sky'),
  'cg-speed-panel': wrap('cg-speed-panel.jpg', '#082f49', 'Panels', 'connection speed test panel backdrop, signal waves'),
  'cg-controller-panel': wrap('cg-controller-panel.jpg', '#1e1b4b', 'Panels', 'controller pairing guide panel backdrop'),
  'cg-compare-band': wrap('cg-compare-band.jpg', '#0f172a', 'Panels', 'comparison table header band'),
  'cg-xbox-card': wrap('cg-xbox-card.jpg', '#052e05', 'Platform cards', 'Xbox Cloud card art — green cloud arena (no logos/trademarks)'),
  'cg-geforce-card': wrap('cg-geforce-card.jpg', '#1a2e00', 'Platform cards', 'GeForce NOW card art — lime circuit clouds (no logos/trademarks)'),
  'cg-luna-card': wrap('cg-luna-card.jpg', '#131044', 'Platform cards', 'Amazon Luna card art — indigo moonlit clouds (no logos/trademarks)'),
  'cg-psplus-card': wrap('cg-psplus-card.jpg', '#04182e', 'Platform cards', 'PlayStation Plus card art — deep blue shapes in cloud (no logos/trademarks)'),
  'cg-boosteroid-card': wrap('cg-boosteroid-card.jpg', '#2a0505', 'Platform cards', 'Boosteroid card art — red meteor clouds (no logos/trademarks)'),
  'cg-launch-orb-ring': wrap('cg-launch-orb-ring.jpg', '#334155', 'Orbs', 'launch orb face texture — plain ring, no glow, no text'),
  'cg-footer-band': wrap('cg-footer-band.jpg', '#05070f', 'Page', 'footer band — clouds at night under the mount'),
};

export function wrapStyle(id, overlay) {
  const w = CLOUD_GAMING_WRAPS[id];
  if (!w) return {};
  const layers = [];
  if (overlay) layers.push(overlay);
  layers.push(`url(${w.path})`);
  return {
    backgroundColor: w.fallback,
    backgroundImage: layers.join(', '),
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

export function wrapPath(id) {
  const found = CLOUD_GAMING_WRAPS[id];
  return found ? found.path : '';
}
