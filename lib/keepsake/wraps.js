// lib/keepsake/wraps.js — wrap registry for Keepsake surfaces
// (magenta = wrap me). Procedural fallback renders today; returned
// art from the keepsake-graphics package swaps in per surface.
// Verify returned files against keepsake-graphics-map.csv.

export const KEEPSAKE_WRAPS = Object.freeze([
  { id: 'panel-backdrop', surface: 'Controls panel backdrop', planned_path: 'public/textures/keepsake/panel-backdrop.jpg', fallback_base: '#0c0a05', fallback_accent: '#c9a24d', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Very dark warm wood and brass panel with faint gold filigree corners, quiet behind white text, seamless tile, no text' },
  { id: 'orb-face', surface: 'Gold control orb face', planned_path: 'public/textures/keepsake/orb-face.jpg', fallback_base: '#241a05', fallback_accent: '#f0d493', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round polished gold medallion with a tiny snow globe emblem centred, bold simple composition, no text' },
  { id: 'season-snow', surface: 'Winter snow season medallion', planned_path: 'public/textures/keepsake/season-snow.jpg', fallback_base: '#0b1026', fallback_accent: '#ffffff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion of falling snowflakes over a tiny cabin on dark blue, centred, no text' },
  { id: 'season-petals', surface: 'Spring petals season medallion', planned_path: 'public/textures/keepsake/season-petals.jpg', fallback_base: '#260f1c', fallback_accent: '#ffc7dd', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion of pink blossom petals drifting on dark plum, centred, no text' },
  { id: 'season-leaves', surface: 'Autumn leaves season medallion', planned_path: 'public/textures/keepsake/season-leaves.jpg', fallback_base: '#221008', fallback_accent: '#e08a3c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion of amber autumn leaves swirling on dark brown, centred, no text' },
  { id: 'season-stars', surface: 'Starlight season medallion', planned_path: 'public/textures/keepsake/season-stars.jpg', fallback_base: '#0d1226', fallback_accent: '#ffe9a8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion of golden stars and a crescent on midnight blue, centred, no text' },
  { id: 'season-sparks', surface: 'Ember sparks season medallion', planned_path: 'public/textures/keepsake/season-sparks.jpg', fallback_base: '#1a0d08', fallback_accent: '#ff9a5c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion of rising ember sparks on near-black, centred, no text' },
  { id: 'base-wood', surface: 'Walnut base wrap', planned_path: 'public/textures/keepsake/base-wood.jpg', fallback_base: '#5a3a22', fallback_accent: '#c9a24d', fallback_pattern: 'stripes', size: '1600x600', prompt: 'Rich walnut wood grain band with a thin brass inlay line, seamless horizontal tile, no text' },
  { id: 'base-brass', surface: 'Brass base wrap', planned_path: 'public/textures/keepsake/base-brass.jpg', fallback_base: '#c9a24d', fallback_accent: '#f0d493', fallback_pattern: 'stripes', size: '1600x600', prompt: 'Polished brushed brass band with engraved omega pattern, seamless horizontal tile, no text' },
  { id: 'base-marble', surface: 'Marble base wrap', planned_path: 'public/textures/keepsake/base-marble.jpg', fallback_base: '#e8e2d4', fallback_accent: '#b9b4a3', fallback_pattern: 'plain', size: '1600x600', prompt: 'Pale marble band with soft grey-gold veining, seamless horizontal tile, no text' },
  { id: 'base-obsidian', surface: 'Obsidian base wrap', planned_path: 'public/textures/keepsake/base-obsidian.jpg', fallback_base: '#17141f', fallback_accent: '#c4a6ff', fallback_pattern: 'plain', size: '1600x600', prompt: 'Glossy black obsidian band with faint violet reflections, seamless horizontal tile, no text' },
  { id: 'plaque-face', surface: 'Plaque face backdrop', planned_path: 'public/textures/keepsake/plaque-face.jpg', fallback_base: '#2a1f0d', fallback_accent: '#f0d493', fallback_pattern: 'panels', size: '1200x400', prompt: 'Dark brass plaque plate with engraved border and blank quiet centre for engraved words, no text' },
]);

export function keepsakeWrap(id) {
  return KEEPSAKE_WRAPS.find((w) => w.id === id) || null;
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

export function wrapBackground(id, veil = 'rgba(12,10,5,0.88)') {
  const w = keepsakeWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(${veil}, ${veil}), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
