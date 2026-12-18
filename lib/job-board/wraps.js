// lib/job-board/wraps.js — wrap registry for the interactive Omega
// Job Board surfaces (magenta = wrap me). Every surface renders its
// procedural fallback today (gradient pattern over fallback colour);
// returned art from the job-board-graphics package swaps in per
// surface with no layout change. Verify returned files against
// job-board-graphics-map.csv before wiring.
// Existing category thumbs + page background keep their own art in
// public/images/job-board/ and are not part of this registry.

export const JOB_BOARD_WRAPS = Object.freeze([
  { id: 'finder-hero', surface: 'Guided finder card backdrop', planned_path: 'public/textures/job-board/finder-hero.jpg', fallback_base: '#14141f', fallback_accent: '#e8c15a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark small-town main street at dawn with glowing golden shop windows and a notice board, hopeful, quiet behind white text, no text' },
  { id: 'finder-step', surface: 'Finder step orb medallion', planned_path: 'public/textures/job-board/finder-step.jpg', fallback_base: '#0b0b12', fallback_accent: '#e8c15a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold compass medallion on dark metal, centred, bold simple icon-like composition, no text' },
  { id: 'shortlist-panel', surface: 'Saved shortlist panel backdrop', planned_path: 'public/textures/job-board/shortlist-panel.jpg', fallback_base: '#12121c', fallback_accent: '#d4a017', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Very dark cork board wall with faint gold pinned blank cards, quiet behind white text, seamless tile, no text' },
  { id: 'compare-panel', surface: 'Compare side-by-side panel backdrop', planned_path: 'public/textures/job-board/compare-panel.jpg', fallback_base: '#10101a', fallback_accent: '#8ab4ff', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark twin workbenches with a balanced golden scale between them, calm and orderly, seamless tile, no text' },
  { id: 'tracker-panel', surface: 'Application tracker panel backdrop', planned_path: 'public/textures/job-board/tracker-panel.jpg', fallback_base: '#0d1a14', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1600x900', prompt: 'Deep green-black desk with a faint gold path of stepping stones rising left to right, quiet behind white text, seamless tile, no text' },
  { id: 'checklist-panel', surface: 'Application checklist backdrop', planned_path: 'public/textures/job-board/checklist-panel.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1600x900', prompt: 'Deep green-black parchment panel with faint gold checkmark threads and a small briefcase outline, quiet behind white text, seamless tile, no text' },
  { id: 'checklist-done', surface: 'Checklist complete medallion', planned_path: 'public/textures/job-board/checklist-done.jpg', fallback_base: '#0d1f1a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round emerald seal with a gold checkmark glow on dark metal, centred, bold simple composition, no text' },
  { id: 'alerts-panel', surface: 'Saved searches and alerts panel backdrop', planned_path: 'public/textures/job-board/alerts-panel.jpg', fallback_base: '#1a1408', fallback_accent: '#f5c542', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark amber notice board with softly glowing gold pins and blank job cards, quiet behind text, seamless tile, no text' },
  { id: 'alert-new', surface: 'New posting badge medallion', planned_path: 'public/textures/job-board/alert-new.jpg', fallback_base: '#1a1408', fallback_accent: '#ffb020', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round amber bell emblem glowing on dark metal, centred, bold simple composition, no text' },
  { id: 'deadline-soon', surface: 'Deadline soon medallion', planned_path: 'public/textures/job-board/deadline-soon.jpg', fallback_base: '#1a0d08', fallback_accent: '#ff8a5c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round ember-orange hourglass emblem glowing on dark metal, centred, bold simple composition, no text' },
  { id: 'empty-shortlist', surface: 'No saved jobs empty state', planned_path: 'public/textures/job-board/empty-shortlist.jpg', fallback_base: '#12121c', fallback_accent: '#d4a017', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Peaceful dark workshop bench with one empty golden hook waiting, patient hopeful mood, no text' },
  { id: 'sources-panel', surface: 'Sources INFO panel backdrop', planned_path: 'public/textures/job-board/sources-panel.jpg', fallback_base: '#14141f', fallback_accent: '#b9b4a3', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark map table with faint gold roads connecting small town markers, quiet behind white text, seamless tile, no text' },
]);

export function jobBoardWrap(id) {
  return JOB_BOARD_WRAPS.find((w) => w.id === id) || null;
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
  const w = jobBoardWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(11,11,18,0.84), rgba(11,11,18,0.84)), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
