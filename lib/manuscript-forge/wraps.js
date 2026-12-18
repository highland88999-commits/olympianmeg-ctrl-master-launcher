// lib/manuscript-forge/wraps.js — wrap registry for Manuscript Forge
// (Alexandria's writing room). Procedural fallback renders today;
// returned art from manuscript-forge-graphics swaps in per surface.
export const MANUSCRIPT_WRAPS = Object.freeze([
  { id: 'header-plate', surface: 'Forge header plate backdrop', planned_path: 'public/textures/manuscript-forge/header-plate.jpg', fallback_base: '#140b04', fallback_accent: '#f59e0b', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark forge-timber header plate with a thin gold quill line and ember sparks, quiet behind gold text, seamless tile, no text' },
  { id: 'chapter-panel', surface: 'Chapters sidebar panel backdrop', planned_path: 'public/textures/manuscript-forge/chapter-panel.jpg', fallback_base: '#100a05', fallback_accent: '#d97706', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Dark stacked manuscript pages and leather bindings in warm shadow, quiet behind white text, seamless tile, no text' },
  { id: 'editor-page', surface: 'Editor writing page backdrop', planned_path: 'public/textures/manuscript-forge/editor-page.jpg', fallback_base: '#171008', fallback_accent: '#fbbf24', fallback_pattern: 'plain', size: '1600x1200', prompt: 'Very dark warm parchment with faint ruled lines and a soft candle glow at one corner, calm behind body text, seamless tile, no text' },
  { id: 'publish-panel', surface: 'Publish to Alexandria panel backdrop', planned_path: 'public/textures/manuscript-forge/publish-panel.jpg', fallback_base: '#0a1018', fallback_accent: '#00f2ff', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark Alexandria library shelves with cyan light between towering books, quiet behind white text, seamless tile, no text' },
  { id: 'cover-picker', surface: 'Cover picker panel backdrop', planned_path: 'public/textures/manuscript-forge/cover-picker.jpg', fallback_base: '#120a14', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '1600x900', prompt: 'Dark gallery wall of blank glowing book covers in violet and gold light, quiet behind thumbnails, seamless tile, no text' },
  { id: 'goal-panel', surface: 'Word goal panel backdrop', planned_path: 'public/textures/manuscript-forge/goal-panel.jpg', fallback_base: '#0a140f', fallback_accent: '#34d399', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark path of glowing green milestones receding toward dawn light, quiet behind white text, seamless tile, no text' },
  { id: 'publish-orb', surface: 'Publish orb medallion', planned_path: 'public/textures/manuscript-forge/publish-orb.jpg', fallback_base: '#0a1018', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with an open glowing book and rising cyan light on dark metal, centred, bold simple composition, no text' },
  { id: 'chapter-orb', surface: 'Add chapter orb medallion', planned_path: 'public/textures/manuscript-forge/chapter-orb.jpg', fallback_base: '#140b04', fallback_accent: '#f59e0b', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a gold plus over stacked pages on dark metal, centred, bold simple composition, no text' },
  { id: 'export-orb', surface: 'Import and export orb medallion', planned_path: 'public/textures/manuscript-forge/export-orb.jpg', fallback_base: '#0d1210', fallback_accent: '#9fb8a8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a scroll and a gold downward arrow on dark metal, centred, bold simple composition, no text' },
  { id: 'cover-orb', surface: 'Cover orb medallion', planned_path: 'public/textures/manuscript-forge/cover-orb.jpg', fallback_base: '#120a14', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a violet book cover and gold frame on dark metal, centred, bold simple composition, no text' },
  { id: 'letter-wrap', surface: 'Manuscript Forge title letter wrap', planned_path: 'public/textures/manuscript-forge/letter-wrap.jpg', fallback_base: '#1a0f04', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Molten gold and ember-orange flowing metal texture for filling title letters, bright and even, seamless tile, no text' },
  { id: 'alexandria-orb', surface: 'Open Alexandria orb medallion', planned_path: 'public/textures/manuscript-forge/alexandria-orb.jpg', fallback_base: '#081018', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a gold lighthouse beam over dark library shelves, centred, bold simple composition, no text' },
]);
export function manuscriptWrap(id) { return MANUSCRIPT_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — panels never let the backdrop bleed through text (ghost double-text fix). */
export function wrapBackground(id, veil = 0.92) {
  const w = manuscriptWrap(id);
  if (!w) return {};
  const v = Math.min(0.97, Math.max(0.85, Number(veil) || 0.92));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(10,6,3,${v}), rgba(10,6,3,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
