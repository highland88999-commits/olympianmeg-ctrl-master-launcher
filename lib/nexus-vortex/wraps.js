// lib/nexus-vortex/wraps.js — wrap registry. Procedural fallback renders today; returned art swaps in, no code change.
export const VORTEX_UI_WRAPS = Object.freeze([
  { id: 'orb-well', surface: 'Destination orb well backdrop', planned_path: 'public/textures/nexus-vortex/orb-well.jpg', fallback_base: '#05060a', fallback_accent: '#ffd700', fallback_pattern: 'panels', size: '1200x900', prompt: 'Dark starfield well with a faint gold spiral vortex at the edges, opaque and quiet behind destination orbs, seamless tile, no text' },
  { id: 'destination-orb', surface: 'Destination orb medallion', planned_path: 'public/textures/nexus-vortex/destination-orb.jpg', fallback_base: '#0a1024', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a gold spiral vortex over deep blue stars on dark glass, centred, bold simple, no text' },
  { id: 'surprise-orb', surface: 'Surprise me orb medallion', planned_path: 'public/textures/nexus-vortex/surprise-orb.jpg', fallback_base: '#140f02', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with golden dice tumbling through a violet vortex on dark glass, centred, no text' },
  { id: 'arrival-plate', surface: 'Arrival card plate', planned_path: 'public/textures/nexus-vortex/arrival-plate.jpg', fallback_base: '#040408', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1200x900', prompt: 'Dark arrival gate plate with a gold ring portal glow at the top, opaque and calm behind white text, seamless tile, no text' },
  { id: 'step-orb', surface: 'Step through orb medallion', planned_path: 'public/textures/nexus-vortex/step-orb.jpg', fallback_base: '#0a1408', fallback_accent: '#7ee787', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a green-gold portal ring and a stepping stone path of light, centred, no text' },
  { id: 'search-plate', surface: 'Search field plate', planned_path: 'public/textures/nexus-vortex/search-plate.jpg', fallback_base: '#05060a', fallback_accent: '#7dd7ff', fallback_pattern: 'stripes', size: '1200x600', prompt: 'Near-black plate with faint cyan star trails, opaque behind search text, seamless tile, no text' },
  { id: 'header-plate', surface: 'Vortex header plate', planned_path: 'public/textures/nexus-vortex/header-plate.jpg', fallback_base: '#03040a', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Deep space with a great gold and violet spiral vortex, dark centre for title text, no text' },
  { id: 'letter-wrap', surface: 'Vortex title letter wrap', planned_path: 'public/textures/nexus-vortex/letter-wrap.jpg', fallback_base: '#0a0618', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and violet spiral energy on black, bright and even for filling title letters, seamless tile, no text' },
]);
export function vortexUiWrap(id) { return VORTEX_UI_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) { if (!wrap) return 'none'; const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`; }
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.95) { const w = vortexUiWrap(id); if (!w) return {};
  const v = Math.min(0.98, Math.max(0.9, Number(veil) || 0.95));
  return { backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(5,4,3,${v}), rgba(5,4,3,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center' }; }
