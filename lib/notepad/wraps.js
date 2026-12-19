// lib/notepad/wraps.js — wrap registry. Procedural fallback renders today;
// returned art swaps in per surface, no code change.
export const NOTEPAD_WRAPS = Object.freeze([
  { id: 'hero-plate', surface: 'Notepad hero backdrop plate', planned_path: 'public/textures/notepad/hero-plate.jpg', fallback_base: '#0a1220', fallback_accent: '#7dd7ff', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Deep blue night desk with a glowing open notebook, gold pen light trails and soft stars, dark calm centre for title text, seamless tile, no text' },
  { id: 'letter-wrap', surface: 'Notepad title letter wrap', planned_path: 'public/textures/notepad/letter-wrap.jpg', fallback_base: '#0a1428', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold ink and pale blue paper light on deep navy, bright and even for filling title letters, seamless tile, no text' },
  { id: 'list-card', surface: 'Note list card plate', planned_path: 'public/textures/notepad/list-card.jpg', fallback_base: '#0b1526', fallback_accent: '#7dd7ff', fallback_pattern: 'panels', size: '1200x600', prompt: 'Dark navy card plate with faint ruled notebook lines and a gold margin thread, opaque and quiet behind note titles, seamless tile, no text' },
  { id: 'editor-parchment', surface: 'Editor writing plate', planned_path: 'public/textures/notepad/editor-parchment.jpg', fallback_base: '#0a101d', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Very dark parchment with faint ruled lines and a warm gold glow at one corner, fully opaque and calm behind white writing, seamless tile, no text' },
  { id: 'search-plate', surface: 'Search field plate', planned_path: 'public/textures/notepad/search-plate.jpg', fallback_base: '#081020', fallback_accent: '#7dd7ff', fallback_pattern: 'stripes', size: '1200x600', prompt: 'Near-black navy plate with faint cyan ruled lines and a soft magnifier glow, opaque behind search text, seamless tile, no text' },
  { id: 'empty-state', surface: 'Empty notepad plate', planned_path: 'public/textures/notepad/empty-state.jpg', fallback_base: '#0a1220', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '1200x900', prompt: 'A single blank glowing page floating over a dark blue desk with a resting gold pen, quiet and hopeful, no text' },
  { id: 'new-orb', surface: 'New note orb medallion', planned_path: 'public/textures/notepad/new-orb.jpg', fallback_base: '#0a1a12', fallback_accent: '#7ee787', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a fresh blank page and a green-gold plus of light on dark glass, centred, bold simple, no text' },
  { id: 'share-orb', surface: 'Share note orb medallion', planned_path: 'public/textures/notepad/share-orb.jpg', fallback_base: '#140f02', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a golden paper plane carrying a small note into violet stars on dark glass, centred, bold simple, no text' },
  { id: 'copy-orb', surface: 'Copy orb medallion', planned_path: 'public/textures/notepad/copy-orb.jpg', fallback_base: '#081018', fallback_accent: '#7dd7ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with two overlapping glowing pages, cyan and gold, on dark glass, centred, bold simple, no text' },
  { id: 'download-orb', surface: 'Download orb medallion', planned_path: 'public/textures/notepad/download-orb.jpg', fallback_base: '#100c04', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a gold downward arrow landing on a folded page on dark glass, centred, bold simple, no text' },
  { id: 'shared-note-plate', surface: 'Shared note view plate', planned_path: 'public/textures/notepad/shared-note-plate.jpg', fallback_base: '#0d0a18', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Dark violet parchment with faint ruled lines and a sealed gold wax glow at the top, fully opaque and calm behind a shared note, seamless tile, no text' },
  { id: 'info-orb', surface: 'Info orb medallion', planned_path: 'public/textures/notepad/info-orb.jpg', fallback_base: '#0a1024', fallback_accent: '#7dd7ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing open book and a soft blue question light above it on dark glass, centred, bold simple, no text' },
]);
export function notepadWrap(id) { return NOTEPAD_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = notepadWrap(id);
  if (!w) return {};
  const v = Math.min(0.98, Math.max(0.9, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(4,8,16,${v}), rgba(4,8,16,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
/** Orb face: planned medallion art over a procedural glow, label stays beneath. */
export function orbFace(id) {
  const w = notepadWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
