// lib/world-engine/wraps.js — wrap registry (Merlin Dec 19, 2026).
// Procedural fallback renders today; returned art swaps in per
// surface at planned_path, no code change.
export const WORLD_ENGINE_WRAPS = Object.freeze([
  { id: 'dashboard-hero', surface: 'World Engine dashboard hero plate', planned_path: 'public/textures/world-engine/dashboard-hero.jpg', fallback_base: '#05090f', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '1600x900', prompt: 'A forge of worlds: glowing planet spheres, star charts and golden builder tools over deep space, dark calm centre, seamless tile, no text' },
  { id: 'letter-wrap', surface: 'World Engine title letter wrap', planned_path: 'public/textures/world-engine/letter-wrap.jpg', fallback_base: '#05090f', fallback_accent: '#00ffcc', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing teal and gold nebula light on near-black, bright even fill for title letters, seamless tile, no text' },
  { id: 'builder-tile', surface: 'Builder tile plate', planned_path: 'public/textures/world-engine/builder-tile.jpg', fallback_base: '#05090f', fallback_accent: '#00f0ff', fallback_pattern: 'stripes', size: '1200x600', prompt: 'Dark teal workshop plate with faint blueprint grid and a glowing planet outline, opaque behind builder names, seamless tile, no text' },
  { id: 'engine-hud-plate', surface: '3D engine HUD plate', planned_path: 'public/textures/world-engine/engine-hud-plate.jpg', fallback_base: '#05090f', fallback_accent: '#00ffcc', fallback_pattern: 'panels', size: '1200x600', prompt: 'Near-black glass plate with thin teal circuit traces at the edges, fully opaque behind HUD words, seamless tile, no text' },
  { id: 'library-plate', surface: 'Creations library plate', planned_path: 'public/textures/world-engine/library-plate.jpg', fallback_base: '#05090f', fallback_accent: '#a78bfa', fallback_pattern: 'panels', size: '1200x900', prompt: 'Dark violet archive shelves of glowing world orbs and scrolls, quiet behind creation cards, seamless tile, no text' },
  { id: 'library-card', surface: 'Creation card plate', planned_path: 'public/textures/world-engine/library-card.jpg', fallback_base: '#05090f', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '1200x600', prompt: 'Dark card plate with a small golden planet ring motif in one corner, opaque behind creation names, seamless tile, no text' },
  { id: 'credits-plate', surface: 'Account and aether plate', planned_path: 'public/textures/world-engine/credits-plate.jpg', fallback_base: '#05090f', fallback_accent: '#00ffcc', fallback_pattern: 'panels', size: '1200x600', prompt: 'Dark teal ledger plate with faint coin circles and star specks, opaque behind balance words, seamless tile, no text' },
  { id: 'solar-placement-plate', surface: 'Add to Solar System panel plate', planned_path: 'public/textures/world-engine/solar-placement-plate.jpg', fallback_base: '#05090f', fallback_accent: '#ffd76a', fallback_pattern: 'panels', size: '1200x900', prompt: 'A small glowing world being placed onto a ringed planet orbit around a golden star, deep space, dark calm centre, no text' },
  { id: 'planet-slot-plate', surface: 'Planet slot plate', planned_path: 'public/textures/world-engine/planet-slot-plate.jpg', fallback_base: '#05090f', fallback_accent: '#67e8f9', fallback_pattern: 'panels', size: '1200x600', prompt: 'Dark blue orbit plate with one empty glowing planet slot on a ring path, opaque behind planet names, seamless tile, no text' },
  { id: 'placed-badge', surface: 'Placed on planet badge plate', planned_path: 'public/textures/world-engine/placed-badge.jpg', fallback_base: '#05090f', fallback_accent: '#7ee787', fallback_pattern: 'stripes', size: '1200x600', prompt: 'Dark green-gold plate with a tiny flag planted on a glowing planet, opaque behind placed words, seamless tile, no text' },
  { id: 'create-system-plate', surface: 'Create your solar system step plate', planned_path: 'public/textures/world-engine/create-system-plate.jpg', fallback_base: '#05090f', fallback_accent: '#ffd76a', fallback_pattern: 'panels', size: '1600x900', prompt: 'A newborn golden star with three young planets forming in dark space, hopeful light, dark calm centre for steps, no text' },
  { id: 'dashboard-orb', surface: 'Dashboard orb medallion', planned_path: 'public/textures/world-engine/dashboard-orb.jpg', fallback_base: '#05090f', fallback_accent: '#00f0ff', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with a glowing builder dashboard grid and planet on dark glass, centred, bold simple, no text' },
  { id: 'hub-orb', surface: 'Hub orb medallion', planned_path: 'public/textures/world-engine/hub-orb.jpg', fallback_base: '#05090f', fallback_accent: '#ffd700', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with a golden hub ring and orbiting worlds on dark glass, centred, bold simple, no text' },
  { id: 'walk-orb', surface: 'Walk orb medallion', planned_path: 'public/textures/world-engine/walk-orb.jpg', fallback_base: '#05090f', fallback_accent: '#7ee787', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with glowing footprints crossing a small planet surface on dark glass, centred, bold simple, no text' },
  { id: 'library-orb', surface: 'Library orb medallion', planned_path: 'public/textures/world-engine/library-orb.jpg', fallback_base: '#05090f', fallback_accent: '#a78bfa', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with stacked glowing world orbs like books on dark glass, centred, bold simple, no text' },
  { id: 'generate-orb', surface: 'Generate orb medallion', planned_path: 'public/textures/world-engine/generate-orb.jpg', fallback_base: '#05090f', fallback_accent: '#ff9a3c', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with a spark of creation forming a planet from light on dark glass, centred, bold simple, no text' },
  { id: 'solar-orb', surface: 'Add to Solar System orb medallion', planned_path: 'public/textures/world-engine/solar-orb.jpg', fallback_base: '#05090f', fallback_accent: '#ffd76a', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with a golden star and a small world joining its orbit ring on dark glass, centred, bold simple, no text' },
  { id: 'remove-orb', surface: 'Remove placement orb medallion', planned_path: 'public/textures/world-engine/remove-orb.jpg', fallback_base: '#05090f', fallback_accent: '#ff7a5a', fallback_pattern: 'stripes', size: '512x512', prompt: 'Round medallion with a small world lifting off a planet ring into space on dark glass, centred, bold simple, no text' },
]);
export function worldEngineWrap(id) { return WORLD_ENGINE_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = worldEngineWrap(id);
  if (!w) return {};
  const v = Math.min(0.98, Math.max(0.9, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(3,6,10,${v}), rgba(3,6,10,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
/** Orb face: planned medallion art over a procedural glow, label beneath. */
export function orbFace(id) {
  const w = worldEngineWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
