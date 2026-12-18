// lib/nexus-codex/wraps.js — wrap registry. Procedural fallback renders today;
// returned art swaps in per surface, no code change.
export const CODEX_WRAPS = Object.freeze([
  { id: 'header-plate', surface: 'Codex header plate', planned_path: 'public/textures/nexus-codex/header-plate.jpg', fallback_base: '#140b04', fallback_accent: '#f59e0b', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark library plate with a gold bound book and ember light, quiet behind gold text, seamless tile, no text' },
  { id: 'editor-panel', surface: 'Editor panel backdrop', planned_path: 'public/textures/nexus-codex/editor-panel.jpg', fallback_base: '#100a05', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Very dark warm parchment with faint ruled lines, calm behind body text, seamless tile, no text' },
  { id: 'page-paper', surface: 'Artifact page paper', planned_path: 'public/textures/nexus-codex/page-paper.jpg', fallback_base: '#171008', fallback_accent: '#f5e6c8', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Dark warm aged paper with a soft candle glow at one corner, quiet behind reading text, seamless tile, no text' },
  { id: 'cover-plate', surface: 'Cover page plate', planned_path: 'public/textures/nexus-codex/cover-plate.jpg', fallback_base: '#0a0d18', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Deep navy-black book cover with a thin gold frame and one small gold star, quiet behind title text, seamless tile, no text' },
  { id: 'page-orb', surface: 'Page number orb medallion', planned_path: 'public/textures/nexus-codex/page-orb.jpg', fallback_base: '#140b04', fallback_accent: '#fdba74', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a blank parchment page on dark metal, centred, bold simple composition, no text' },
  { id: 'clear-orb', surface: 'Clear manuscript orb medallion', planned_path: 'public/textures/nexus-codex/clear-orb.jpg', fallback_base: '#140602', fallback_accent: '#f97316', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a fresh blank page and ember spark on dark metal, centred, bold simple composition, no text' },
  { id: 'download-orb', surface: 'Download manuscript orb medallion', planned_path: 'public/textures/nexus-codex/download-orb.jpg', fallback_base: '#0d1014', fallback_accent: '#9fb8c8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a scroll and downward gold arrow on dark metal, centred, bold simple composition, no text' },
  { id: 'forge-orb', surface: 'Manuscript Forge orb medallion', planned_path: 'public/textures/nexus-codex/forge-orb.jpg', fallback_base: '#0a1018', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a cyan quill over an open book on dark metal, centred, bold simple composition, no text' },
  { id: 'letter-wrap', surface: 'Codex title letter wrap', planned_path: 'public/textures/nexus-codex/letter-wrap.jpg', fallback_base: '#1a0f04', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Molten gold and parchment-cream flowing texture for filling title letters, bright and even, seamless tile, no text' },
  { id: 'shelf-strip', surface: 'Bookshelf strip backdrop', planned_path: 'public/textures/nexus-codex/shelf-strip.jpg', fallback_base: '#0d0805', fallback_accent: '#f59e0b', fallback_pattern: 'panels', size: '1600x600', prompt: 'Dark bookshelf of blank leather spines in warm shadow, quiet behind white text, seamless tile, no text' },
]);
export function codexWrap(id) { return CODEX_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = codexWrap(id);
  if (!w) return {};
  const v = Math.min(0.97, Math.max(0.88, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,6,4,${v}), rgba(8,6,4,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
