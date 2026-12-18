// lib/journal/wraps.js — wrap registry for the parchment chronicle
// Journal surfaces (magenta = wrap me). Procedural fallback renders
// today; returned art from the journal-graphics package swaps in
// per surface with no layout change. Verify returned files against
// journal-graphics-map.csv before wiring.

export const JOURNAL_WRAPS = Object.freeze([
  { id: 'cover-omega-gold', surface: 'Omega Gold journal cover', planned_path: 'public/textures/journal/cover-omega-gold.jpg', fallback_base: '#241a08', fallback_accent: '#e8c15a', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Dark gold-tooled leather journal cover with an embossed omega emblem and corner flourishes, rich and quiet, no text' },
  { id: 'cover-midnight', surface: 'Midnight journal cover', planned_path: 'public/textures/journal/cover-midnight.jpg', fallback_base: '#0d1226', fallback_accent: '#8ab4ff', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Deep midnight-blue cloth journal cover with silver stars and a crescent moon tooling, calm, no text' },
  { id: 'cover-forest', surface: 'Forest journal cover', planned_path: 'public/textures/journal/cover-forest.jpg', fallback_base: '#0d1f16', fallback_accent: '#34d399', fallback_pattern: 'stripes', size: '1200x1600', prompt: 'Dark forest-green journal cover with gold fern and leaf tooling, woodland quiet, no text' },
  { id: 'cover-ember', surface: 'Ember journal cover', planned_path: 'public/textures/journal/cover-ember.jpg', fallback_base: '#221008', fallback_accent: '#ff8a5c', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Dark ember-brown journal cover with glowing copper flame tooling, warm hearth mood, no text' },
  { id: 'cover-violet', surface: 'Violet journal cover', planned_path: 'public/textures/journal/cover-violet.jpg', fallback_base: '#1a0f2e', fallback_accent: '#c4a6ff', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Deep violet journal cover with pale gold constellation tooling, dreamlike, no text' },
  { id: 'cover-rose', surface: 'Rose journal cover', planned_path: 'public/textures/journal/cover-rose.jpg', fallback_base: '#260f1c', fallback_accent: '#ff9ec4', fallback_pattern: 'stripes', size: '1200x1600', prompt: 'Dark rose journal cover with soft pink pressed-flower tooling, gentle, no text' },
  { id: 'parchment-classic', surface: 'Classic parchment page', planned_path: 'public/textures/journal/parchment-classic.jpg', fallback_base: '#f3e5c3', fallback_accent: '#d9c08a', fallback_pattern: 'plain', size: '1600x1200', prompt: 'Warm classic parchment paper texture, soft fibres and gentle edge darkening, blank and quiet behind dark ink, seamless tile, no text' },
  { id: 'parchment-aged', surface: 'Aged parchment page', planned_path: 'public/textures/journal/parchment-aged.jpg', fallback_base: '#e8d5a8', fallback_accent: '#c9a86a', fallback_pattern: 'plain', size: '1600x1200', prompt: 'Aged parchment with deeper amber stains and worn edges, blank and quiet behind dark ink, seamless tile, no text' },
  { id: 'chronicle-header', surface: 'Chronicle header band', planned_path: 'public/textures/journal/chronicle-header.jpg', fallback_base: '#241a08', fallback_accent: '#e8c15a', fallback_pattern: 'panels', size: '1600x600', prompt: 'Dark chronicle header band with gold illuminated-manuscript vine borders top and bottom, quiet centre, no text' },
  { id: 'streak-calendar', surface: 'Streak calendar panel', planned_path: 'public/textures/journal/streak-calendar.jpg', fallback_base: '#171207', fallback_accent: '#f5c542', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark almanac page with faint gold moon phases and calendar grid lines, quiet behind text, seamless tile, no text' },
  { id: 'prompt-card', surface: 'Daily prompt card', planned_path: 'public/textures/journal/prompt-card.jpg', fallback_base: '#1a1408', fallback_accent: '#ffb020', fallback_pattern: 'plain', size: '1600x900', prompt: 'Dark desk with a single blank golden-edged prompt card and a quill, warm lamp light, no text' },
  { id: 'sticker-sheet', surface: 'Sticker sheet panel', planned_path: 'public/textures/journal/sticker-sheet.jpg', fallback_base: '#12121c', fallback_accent: '#c4a6ff', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark sticker sheet with glossy blank gold and violet seal shapes, playful but quiet behind text, seamless tile, no text' },
]);

export function journalWrap(id) {
  return JOURNAL_WRAPS.find((w) => w.id === id) || null;
}

export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') {
    return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  }
  if (wrap.fallback_pattern === 'stripes') {
    return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  }
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}

/** CSS background: veil, returned art if present, pattern, colour. */
export function wrapBackground(id, veil = 'rgba(11,11,18,0.78)') {
  const w = journalWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(${veil}, ${veil}), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
