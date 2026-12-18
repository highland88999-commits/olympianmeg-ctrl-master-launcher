// lib/housing/wraps.js — wrap registry for the interactive Omega
// Housing surfaces (magenta = wrap me). Every surface renders its
// procedural fallback today (gradient pattern over fallback colour);
// returned art from the housing-graphics package swaps in per surface
// with no layout change. Verify returned files against
// housing-graphics-map.csv before wiring.
// Existing section/type thumbs + page background keep their own art
// in public/images/housing/ and are not part of this registry.

export const HOUSING_WRAPS = Object.freeze([
  { id: 'finder-hero', surface: 'Guided finder card backdrop', planned_path: 'public/textures/housing/finder-hero.jpg', fallback_base: '#14141f', fallback_accent: '#e8c15a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark warm street of glowing golden doorways and house silhouettes at dusk, hopeful, quiet behind white text, no text' },
  { id: 'finder-step', surface: 'Finder step orb medallion', planned_path: 'public/textures/housing/finder-step.jpg', fallback_base: '#0b0b12', fallback_accent: '#e8c15a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold house-key medallion on dark metal, centred, bold simple icon-like composition, no text' },
  { id: 'shortlist-panel', surface: 'Saved shortlist panel backdrop', planned_path: 'public/textures/housing/shortlist-panel.jpg', fallback_base: '#12121c', fallback_accent: '#d4a017', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Very dark hallway wall with faint gold picture frames of tiny houses, quiet behind white text, seamless tile, no text' },
  { id: 'compare-panel', surface: 'Compare side-by-side panel backdrop', planned_path: 'public/textures/housing/compare-panel.jpg', fallback_base: '#10101a', fallback_accent: '#8ab4ff', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark twin doorways with a balanced golden scale between them, calm and orderly, seamless tile, no text' },
  { id: 'alerts-panel', surface: 'Saved searches and alerts panel backdrop', planned_path: 'public/textures/housing/alerts-panel.jpg', fallback_base: '#1a1408', fallback_accent: '#f5c542', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark amber notice board with softly glowing gold pins and blank cards, quiet behind text, seamless tile, no text' },
  { id: 'alert-new', surface: 'New listing badge medallion', planned_path: 'public/textures/housing/alert-new.jpg', fallback_base: '#1a1408', fallback_accent: '#ffb020', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round amber bell emblem glowing on dark metal, centred, bold simple composition, no text' },
  { id: 'checklist-panel', surface: 'Eligibility and affordability checklist backdrop', planned_path: 'public/textures/housing/checklist-panel.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1600x900', prompt: 'Deep green-black parchment panel with faint gold checkmark threads and a small house outline, quiet behind white text, seamless tile, no text' },
  { id: 'checklist-done', surface: 'Checklist complete medallion', planned_path: 'public/textures/housing/checklist-done.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round emerald seal with a gold checkmark glow on dark metal, centred, bold simple composition, no text' },
  { id: 'empty-shortlist', surface: 'No saved homes empty state', planned_path: 'public/textures/housing/empty-shortlist.jpg', fallback_base: '#12121c', fallback_accent: '#d4a017', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Peaceful dark porch with one empty golden key hook waiting, patient hopeful mood, no text' },
  { id: 'empty-results', surface: 'No matches empty state', planned_path: 'public/textures/housing/empty-results.jpg', fallback_base: '#0b0b12', fallback_accent: '#8ab4ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Quiet dark small-town street at night with unlit houses and one distant gold porch lamp, no text' },
  { id: 'sources-panel', surface: 'Sources INFO panel backdrop', planned_path: 'public/textures/housing/sources-panel.jpg', fallback_base: '#14141f', fallback_accent: '#b9b4a3', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark map table with faint gold roads connecting small house markers, quiet behind white text, seamless tile, no text' },
  { id: 'official-source', surface: 'Source seal medallion', planned_path: 'public/textures/housing/official-source.jpg', fallback_base: '#14141f', fallback_accent: '#e8c15a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold wax-seal emblem with an omega-like stamp and roofline on dark metal, centred, bold simple composition, no text' },
]);

export function housingWrap(id) {
  return HOUSING_WRAPS.find((w) => w.id === id) || null;
}

/** Procedural fallback pattern (CSS gradient) for a wrap surface. */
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

/**
 * CSS background for a wrap surface: dimming veil, returned art (if it
 * exists yet), procedural pattern, fallback colour — in that order.
 * A missing art file simply leaves the procedural fallback showing.
 */
export function wrapBackground(id) {
  const w = housingWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(11,11,18,0.84), rgba(11,11,18,0.84)), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
