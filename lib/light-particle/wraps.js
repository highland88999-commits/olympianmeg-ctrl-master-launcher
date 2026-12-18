// lib/light-particle/wraps.js — wrap registry for the Light Particle
// Engine surfaces (magenta = wrap me). Every surface renders its
// procedural fallback today (gradient pattern over fallback colour);
// returned art from the light-particle-graphics package swaps in per
// surface with no layout change. Verify returned files against
// light-particle-graphics-map.csv before wiring.
// The page background keeps its own art in
// public/images/light-particle-engine/ and is not part of this registry.

export const LIGHT_PARTICLE_WRAPS = Object.freeze([
  { id: 'control-panel', surface: 'Bottom control panel backdrop', planned_path: 'public/textures/light-particle/control-panel.jpg', fallback_base: '#0a0d18', fallback_accent: '#e8b93c', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark obsidian laboratory bench with faint gold circuit veins and drifting blue light motes, quiet behind white text, seamless tile, no text' },
  { id: 'panel-orb', surface: 'Minimize/maximize controls orb medallion', planned_path: 'public/textures/light-particle/panel-orb.jpg', fallback_base: '#0a0d18', fallback_accent: '#e8b93c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold medallion with a glowing particle swirl and two chevrons on dark metal, centred, bold simple icon-like composition, no text' },
  { id: 'header-plate', surface: 'Title header plate backdrop', planned_path: 'public/textures/light-particle/header-plate.jpg', fallback_base: '#080a14', fallback_accent: '#f3d98b', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Near-black marble plate with a thin gold horizon line and sparse star-like light particles, quiet behind gold text, seamless tile, no text' },
  { id: 'record-panel', surface: 'Record a clip section backdrop', planned_path: 'public/textures/light-particle/record-panel.jpg', fallback_base: '#140a10', fallback_accent: '#ff5c7a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark cinema-darkroom panel with a soft red recording glow and faint film-frame lines, quiet behind white text, seamless tile, no text' },
  { id: 'record-orb', surface: 'Record orb medallion', planned_path: 'public/textures/light-particle/record-orb.jpg', fallback_base: '#140a10', fallback_accent: '#ff5c7a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round dark medallion with one glowing red recording dot ringed by gold on dark metal, centred, bold simple composition, no text' },
  { id: 'save-orb', surface: 'Save to phone orb medallion', planned_path: 'public/textures/light-particle/save-orb.jpg', fallback_base: '#0a140f', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round emerald medallion with a gold downward arrow into a tray of light particles on dark metal, centred, bold simple composition, no text' },
  { id: 'emitter-orb', surface: 'Emitter picker medallion', planned_path: 'public/textures/light-particle/emitter-orb.jpg', fallback_base: '#0a1018', fallback_accent: '#5cc8ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a fountain of blue light particles spraying upward on dark metal, centred, bold simple composition, no text' },
  { id: 'field-orb', surface: 'Force field picker medallion', planned_path: 'public/textures/light-particle/field-orb.jpg', fallback_base: '#100a18', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with violet gravity-well rings spiralling into a bright centre on dark metal, centred, bold simple composition, no text' },
  { id: 'color-orb', surface: 'Colour mode picker medallion', planned_path: 'public/textures/light-particle/color-orb.jpg', fallback_base: '#12100a', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a prism splitting one beam into a rainbow fan of particles on dark metal, centred, bold simple composition, no text' },
  { id: 'burst-orb', surface: 'Burst orb medallion', planned_path: 'public/textures/light-particle/burst-orb.jpg', fallback_base: '#14100a', fallback_accent: '#ffb020', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a golden starburst explosion of light particles on dark metal, centred, bold simple composition, no text' },
  { id: 'pause-orb', surface: 'Pause and step orb medallion', planned_path: 'public/textures/light-particle/pause-orb.jpg', fallback_base: '#0d0d14', fallback_accent: '#cfeaff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with frozen ice-blue light particles held still in a ring on dark metal, centred, bold simple composition, no text' },
  { id: 'clear-orb', surface: 'Clear orb medallion', planned_path: 'public/textures/light-particle/clear-orb.jpg', fallback_base: '#0d1210', fallback_accent: '#9fb8a8', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with light particles dissolving into calm empty darkness on dark metal, centred, bold simple composition, no text' },
]);

export function lightParticleWrap(id) {
  return LIGHT_PARTICLE_WRAPS.find((w) => w.id === id) || null;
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
 * `veil` is how dark the dimming layer is: 0.86 nearly opaque, lower
 * values let the light show shine through the panel (Merlin: control
 * menu semi-transparent, text still readable — the page pairs a
 * lighter veil with text shadow and brighter labels).
 */
export function wrapBackground(id, veil = 0.86) {
  const w = lightParticleWrap(id);
  if (!w) return {};
  const v = Math.min(0.95, Math.max(0, Number(veil) || 0));
  return {
    // fallback colour at the same translucency as the veil, so the
    // surface is genuinely semi-transparent, not just dimmed art
    backgroundColor: hexWithAlpha(w.fallback_base, v),
    backgroundImage: `linear-gradient(rgba(8,10,20,${v}), rgba(8,10,20,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}

function hexWithAlpha(hex, alpha) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
