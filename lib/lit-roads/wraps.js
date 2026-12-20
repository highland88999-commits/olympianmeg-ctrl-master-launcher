// lib/lit-roads/wraps.js — wrap registry for the Lit Roads program
// (magenta = wrap me). Surfaces render procedural fallbacks today;
// returned art swaps in per surface with no layout change.
// ROUND 4 NOTE: these 10 rows are the first entries for mass-update
// round 4 if Merlin calls one — package from this registry.

export const LIT_ROADS_WRAPS = Object.freeze([
  { id: 'hero', surface: 'Program hero backdrop — night highway, lines waking ahead', planned_path: 'public/textures/lit-roads/hero.jpg', fallback_base: '#070b14', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Night Alberta highway from driver height, lane lines themselves glowing gold out of the road surface waking ahead of a truck, snow shoulders, barrier light lines, photoreal, no text' },
  { id: 'header-plate', surface: 'Title header plate', planned_path: 'public/textures/lit-roads/header-plate.jpg', fallback_base: '#080a14', fallback_accent: '#f3d98b', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Near-black asphalt plate with one glowing gold road line running through it and faint sealed-coating sheen, quiet behind gold text, seamless, no text' },
  { id: 'info-panel', surface: 'INFO panel backdrop', planned_path: 'public/textures/lit-roads/info-panel.jpg', fallback_base: '#0a0d18', fallback_accent: '#ffd97a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark sealed concrete panel with thin glowing lane-line veins and soft snow glow at the edges, quiet behind white text, seamless tile, no text' },
  { id: 'snow-orb', surface: 'Snow toggle orb medallion', planned_path: 'public/textures/lit-roads/snow-orb.jpg', fallback_base: '#0d1420', fallback_accent: '#cfeaff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion, gold road line glowing up through a layer of snow, dark metal rim, centred bold simple composition, no text' },
  { id: 'hazard-orb', surface: 'Hazard toggle orb medallion', planned_path: 'public/textures/lit-roads/hazard-orb.jpg', fallback_base: '#180a0a', fallback_accent: '#ff5c5c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion, red pulsing hazard light line across dark asphalt with gold edge lines, dark metal rim, centred bold simple composition, no text' },
  { id: 'speed-orb', surface: 'Speed orb medallion', planned_path: 'public/textures/lit-roads/speed-orb.jpg', fallback_base: '#0a0d18', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion, glowing road lines converging to a vanishing point with motion light trails, dark metal rim, centred bold simple composition, no text' },
  { id: 'steer-orb', surface: 'Steer orb medallion', planned_path: 'public/textures/lit-roads/steer-orb.jpg', fallback_base: '#0a0d18', fallback_accent: '#9fd8ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion, curved glowing lane lines bending left and right over dark road, dark metal rim, centred bold simple composition, no text' },
  { id: 'barrier-strip', surface: 'Barrier light-line strip texture', planned_path: 'public/textures/lit-roads/barrier-strip.jpg', fallback_base: '#10131c', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1600x400', prompt: 'Guardrail barrier at night with a continuous glowing gold light line along its rail, snow on top, seamless horizontal tile, no text' },
  { id: 'coating-strip', surface: 'Sealed coating surface strip', planned_path: 'public/textures/lit-roads/coating-strip.jpg', fallback_base: '#141821', fallback_accent: '#b8c8e0', fallback_pattern: 'panels', size: '1600x400', prompt: 'Close-up clear thick coating over concrete, sealed glossy sheen, embedded glowing line beneath the surface, no cracks no potholes, seamless tile, no text' },
  { id: 'letter-wrap', surface: 'LIT ROADS title letter wrap', planned_path: 'public/textures/lit-roads/letter-wrap.jpg', fallback_base: '#0a0d18', fallback_accent: '#ffd97a', fallback_pattern: 'stripes', size: '1600x400', prompt: 'Molten gold light-line texture on near-black asphalt for filling title letters, glowing lane dashes running through, seamless, no text' },
]);

export function litRoadsWrap(id) {
  return LIT_ROADS_WRAPS.find((w) => w.id === id) || null;
}

export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') {
    return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  }
  if (wrap.fallback_pattern === 'stripes') {
    return `repeating-linear-gradient(115deg, ${a}12 0 10px, transparent 10px 28px)`;
  }
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}

export function wrapBackground(id, veil = 0.88) {
  const w = litRoadsWrap(id);
  if (!w) return {};
  const v = Math.min(0.95, Math.max(0, Number(veil) || 0));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,10,20,${v}), rgba(8,10,20,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
