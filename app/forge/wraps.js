// app/forge/wraps.js — wrap registry for the Forge editor surfaces
// (magenta = wrap me). Every surface renders its procedural fallback
// today; returned art from the forge-graphics package swaps in per
// surface with no layout change. Verify returned files against
// forge-graphics-map.csv before wiring. The existing ambience
// background (public/images/forge/) keeps its own art and is not
// part of this registry.

export const FORGE_WRAPS = Object.freeze([
  { id: 'toolbar-panel', surface: 'Toolbar panel backdrop', planned_path: 'public/textures/forge/toolbar-panel.jpg', fallback_base: '#171007', fallback_accent: '#fb923c', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark forge workbench wall with glowing orange tool silhouettes and ember light, quiet behind controls, seamless tile, no text' },
  { id: 'tab-active', surface: 'Active tab medallion', planned_path: 'public/textures/forge/tab-active.jpg', fallback_base: '#1a0f05', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold anvil medallion glowing on dark iron, centred, bold simple icon-like composition, no text' },
  { id: 'run-orb', surface: 'Run orb face', planned_path: 'public/textures/forge/run-orb.jpg', fallback_base: '#1a0f05', fallback_accent: '#fb923c', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round ember-orange play flame emblem on dark iron, centred, bold simple composition, no text' },
  { id: 'preview-panel', surface: 'Preview panel backdrop', planned_path: 'public/textures/forge/preview-panel.jpg', fallback_base: '#0d0d1f', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark indigo window frame opening onto a glowing miniature world, quiet behind a preview, seamless tile, no text' },
  { id: 'console-panel', surface: 'Console panel backdrop', planned_path: 'public/textures/forge/console-panel.jpg', fallback_base: '#0a0f0a', fallback_accent: '#34d399', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Very dark green-black terminal wall with faint emerald ember dots, quiet behind white text, seamless tile, no text' },
  { id: 'templates-panel', surface: 'Templates panel backdrop', planned_path: 'public/textures/forge/templates-panel.jpg', fallback_base: '#171007', fallback_accent: '#f5c542', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark forge shelf of glowing golden moulds and starter ingots, hopeful, quiet behind text, seamless tile, no text' },
  { id: 'find-panel', surface: 'Find and replace panel backdrop', planned_path: 'public/textures/forge/find-panel.jpg', fallback_base: '#120d1f', fallback_accent: '#bb9af7', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark violet workshop wall with a faint glowing magnifier ring, quiet behind controls, seamless tile, no text' },
  { id: 'status-bar', surface: 'Status bar backdrop', planned_path: 'public/textures/forge/status-bar.jpg', fallback_base: '#140c06', fallback_accent: '#d4a017', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark iron beam with a thin line of gold ember light along its edge, quiet behind small text, seamless tile, no text' },
  { id: 'gutter', surface: 'Line-number gutter backdrop', planned_path: 'public/textures/forge/gutter.jpg', fallback_base: '#0a0a10', fallback_accent: '#fb923c', fallback_pattern: 'stripes', size: '512x1024', prompt: 'Narrow dark iron ruler strip with faint orange tick marks, quiet behind numbers, seamless vertical tile, no text' },
  { id: 'empty-console', surface: 'No console output empty state', planned_path: 'public/textures/forge/empty-console.jpg', fallback_base: '#0a0f0a', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Peaceful dark forge corner with one sleeping ember, patient quiet mood, no text' },
  { id: 'import-orb', surface: 'Import orb face', planned_path: 'public/textures/forge/import-orb.jpg', fallback_base: '#0d0d1f', fallback_accent: '#7dd3fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round sky-blue downward arrow into an open book emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'save-orb', surface: 'Save orb face', planned_path: 'public/textures/forge/save-orb.jpg', fallback_base: '#1a1408', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold downward arrow into a tray emblem on dark iron, centred, bold simple composition, no text' },
]);

export function forgeWrap(id) {
  return FORGE_WRAPS.find((w) => w.id === id) || null;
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

export function wrapBackground(id) {
  const w = forgeWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(10,6,3,0.82), rgba(10,6,3,0.82)), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
