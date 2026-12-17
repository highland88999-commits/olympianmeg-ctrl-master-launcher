// lib/business-services/wraps.js — wrap registry for the interactive
// Business Services surfaces (magenta = wrap me). Every surface renders
// its procedural fallback today (gradient pattern over fallback colour);
// returned art from the business-services-graphics package swaps in per
// surface with no layout change. Verify returned files against
// business-services-graphics-map.csv before wiring.
// Existing category thumbs + page background keep their own art in
// public/images/business-services/ and are not part of this registry.

export const BUSINESS_WRAPS = Object.freeze([
  { id: 'finder-hero', surface: 'Guided finder card backdrop', planned_path: 'public/textures/business-services/finder-hero.jpg', fallback_base: '#171730', fallback_accent: '#f5c542', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark indigo hall of glowing golden signposts pointing to doorways for grants, loans and mentors, hopeful, no text' },
  { id: 'finder-step', surface: 'Finder step orb medallion', planned_path: 'public/textures/business-services/finder-step.jpg', fallback_base: '#0d0d1f', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold compass medallion on dark indigo metal, centred, bold simple icon-like composition, no text' },
  { id: 'shortlist-panel', surface: 'Saved shortlist panel backdrop', planned_path: 'public/textures/business-services/shortlist-panel.jpg', fallback_base: '#12122a', fallback_accent: '#d4a017', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Very dark indigo ledger page with faint gold bookmark ribbons, quiet behind white text, seamless tile, no text' },
  { id: 'compare-panel', surface: 'Compare side-by-side panel backdrop', planned_path: 'public/textures/business-services/compare-panel.jpg', fallback_base: '#101028', fallback_accent: '#8ab4ff', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark indigo twin pillars with a balanced golden scale between them, calm and orderly, seamless tile, no text' },
  { id: 'deadline-panel', surface: 'Deadlines panel backdrop', planned_path: 'public/textures/business-services/deadline-panel.jpg', fallback_base: '#1a1408', fallback_accent: '#f5c542', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark amber calendar wall with softly glowing gold date squares, quiet behind text, seamless tile, no text' },
  { id: 'deadline-soon', surface: 'Upcoming deadline badge medallion', planned_path: 'public/textures/business-services/deadline-soon.jpg', fallback_base: '#1a1408', fallback_accent: '#ffb020', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round amber hourglass emblem glowing on dark metal, centred, bold simple composition, no text' },
  { id: 'deadline-passed', surface: 'Passed date badge medallion', planned_path: 'public/textures/business-services/deadline-passed.jpg', fallback_base: '#14141f', fallback_accent: '#8a86a8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round slate-grey hourglass emblem, dim and resting on dark metal, centred, bold simple composition, no text' },
  { id: 'checklist-panel', surface: 'Eligibility checklist backdrop', planned_path: 'public/textures/business-services/checklist-panel.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1600x900', prompt: 'Deep green-black parchment panel with faint gold checkmark threads, quiet behind white text, seamless tile, no text' },
  { id: 'checklist-done', surface: 'Checklist complete medallion', planned_path: 'public/textures/business-services/checklist-done.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round emerald seal with a gold checkmark glow on dark metal, centred, bold simple composition, no text' },
  { id: 'empty-shortlist', surface: 'No saved resources empty state', planned_path: 'public/textures/business-services/empty-shortlist.jpg', fallback_base: '#12122a', fallback_accent: '#d4a017', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Peaceful dark indigo shelf with one empty golden bookmark waiting, patient hopeful mood, no text' },
  { id: 'empty-results', surface: 'No matches empty state', planned_path: 'public/textures/business-services/empty-results.jpg', fallback_base: '#0d0d1f', fallback_accent: '#8ab4ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Quiet dark indigo crossroads at night with unlit signposts and one distant gold light, no text' },
  { id: 'official-source', surface: 'Official source seal medallion', planned_path: 'public/textures/business-services/official-source.jpg', fallback_base: '#171730', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold wax-seal emblem with an omega-like stamp on dark indigo metal, centred, bold simple composition, no text' },
]);

export function businessWrap(id) {
  return BUSINESS_WRAPS.find((w) => w.id === id) || null;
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
  const w = businessWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(13,13,31,0.82), rgba(13,13,31,0.82)), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
