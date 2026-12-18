// lib/model-generator/wraps.js — wrap registry. Procedural fallback renders today;
// returned art swaps in per surface, no code change.
export const MODEL_WRAPS = Object.freeze([
  { id: 'header-plate', surface: 'Model Generator header plate', planned_path: 'public/textures/model-generator/header-plate.jpg', fallback_base: '#140b04', fallback_accent: '#f59e0b', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark forge plate with a gold wireframe cube becoming a solid glowing object, ember sparks, quiet behind gold text, seamless tile, no text' },
  { id: 'stage-floor', surface: 'Model stage floor ring', planned_path: 'public/textures/model-generator/stage-floor.jpg', fallback_base: '#0a0d18', fallback_accent: '#35c4d8', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark circular display stage with a thin cyan light ring and soft reflection, quiet, seamless tile, no text' },
  { id: 'prompt-panel', surface: 'Prompt panel backdrop', planned_path: 'public/textures/model-generator/prompt-panel.jpg', fallback_base: '#100a05', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1200x900', prompt: 'Very dark warm metal plate with faint gold blueprint lines of simple shapes, calm behind white text, seamless tile, no text' },
  { id: 'spec-panel', surface: 'Object spec card backdrop', planned_path: 'public/textures/model-generator/spec-panel.jpg', fallback_base: '#0a1018', fallback_accent: '#7dd7ff', fallback_pattern: 'panels', size: '1200x900', prompt: 'Dark blueprint grid with faint measured outlines of a truck, eagle and castle, quiet behind white text, seamless tile, no text' },
  { id: 'muse-panel', surface: 'Ask Muse wrap panel backdrop', planned_path: 'public/textures/model-generator/muse-panel.jpg', fallback_base: '#120a1e', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '1200x900', prompt: 'Dark violet nebula with four soft coloured orbs of light, calm behind white text, seamless tile, no text' },
  { id: 'glow-orb', surface: 'Glow toggle orb medallion', planned_path: 'public/textures/model-generator/glow-orb.jpg', fallback_base: '#140b04', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a glowing gold crystal radiating light on dark metal, centred, bold simple composition, no text' },
  { id: 'light-orb', surface: 'Light source toggle orb medallion', planned_path: 'public/textures/model-generator/light-orb.jpg', fallback_base: '#141002', fallback_accent: '#ffe9a8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a small warm sun and short rays on dark metal, centred, bold simple composition, no text' },
  { id: 'make-orb', surface: 'Make model orb medallion', planned_path: 'public/textures/model-generator/make-orb.jpg', fallback_base: '#0a140f', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a green spark over a forming cube on dark metal, centred, bold simple composition, no text' },
  { id: 'download-orb', surface: 'Download OBJ orb medallion', planned_path: 'public/textures/model-generator/download-orb.jpg', fallback_base: '#0d1014', fallback_accent: '#9fb8c8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a cube and a downward gold arrow on dark metal, centred, bold simple composition, no text' },
  { id: 'upload-orb', surface: 'Upload wrap orb medallion', planned_path: 'public/textures/model-generator/upload-orb.jpg', fallback_base: '#120a14', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a violet paint swatch wrapping a cube on dark metal, centred, bold simple composition, no text' },
  { id: 'letter-wrap', surface: 'Model Generator title letter wrap', planned_path: 'public/textures/model-generator/letter-wrap.jpg', fallback_base: '#1a0f04', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Molten gold and cyan flowing metal texture for filling title letters, bright and even, seamless tile, no text' },
  { id: 'example-strip', surface: 'Example prompts strip backdrop', planned_path: 'public/textures/model-generator/example-strip.jpg', fallback_base: '#0a0d18', fallback_accent: '#f59e0b', fallback_pattern: 'stripes', size: '1600x600', prompt: 'Dark shelf of small glowing model silhouettes, truck, dragon, key and castle, quiet behind white text, seamless tile, no text' },
]);
export function modelWrap(id) { return MODEL_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = modelWrap(id);
  if (!w) return {};
  const v = Math.min(0.97, Math.max(0.88, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,6,4,${v}), rgba(8,6,4,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
