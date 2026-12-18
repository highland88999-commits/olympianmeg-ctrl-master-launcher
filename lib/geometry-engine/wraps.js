// /home/hatch/workspace/education-round/repo/lib/geometry-engine/wraps.js — wrap registry (magenta = wrap me). Procedural fallback
// renders today; returned art swaps in per surface, no layout change.
// Verify returned files against the package map before wiring.

export const GEOMETRY_WRAPS = Object.freeze([
  { id: 'stage-backdrop', surface: 'Stage backdrop behind the object', planned_path: 'public/textures/geometry-engine/stage-backdrop.jpg', fallback_base: '#050508', fallback_accent: '#00f2ff', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark obsidian studio void with faint cyan wireframe grid and one soft spotlight pool, quiet behind a 3D object, seamless, no text' },
  { id: 'header-panel', surface: 'Header panel backdrop', planned_path: 'public/textures/geometry-engine/header-panel.jpg', fallback_base: '#070a12', fallback_accent: '#00f2ff', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark navy drafting table edge with faint cyan blueprint lines, quiet behind a title, seamless tile, no text' },
  { id: 'library-panel', surface: 'Object library panel backdrop', planned_path: 'public/textures/geometry-engine/library-panel.jpg', fallback_base: '#0a0d18', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark shelf of glowing cyan wireframe shapes sphere torus cone cube, quiet behind a list, seamless tile, no text' },
  { id: 'wrap-panel', surface: 'Graphics wrap picker panel backdrop', planned_path: 'public/textures/geometry-engine/wrap-panel.jpg', fallback_base: '#120a18', fallback_accent: '#fe53bb', fallback_pattern: 'dots', size: '1600x900', prompt: 'Dark violet wall of small glowing picture tiles in a grid, quiet behind thumbnails, seamless tile, no text' },
  { id: 'upload-panel', surface: 'Upload panel backdrop', planned_path: 'public/textures/geometry-engine/upload-panel.jpg', fallback_base: '#08120c', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark green studio with a glowing photo rising and extruding into a 3D silhouette, hopeful, quiet behind text, no text' },
  { id: 'title-letters', surface: 'GEOMETRY ENGINE title letter wrap', planned_path: 'public/textures/geometry-engine/title-letters.jpg', fallback_base: '#050508', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '1600x512', prompt: 'Cyan wireframe mesh with gold nodes on black, bold texture for large title letters, seamless, no text' },
  { id: 'shapes-orb', surface: 'Shapes orb face', planned_path: 'public/textures/geometry-engine/shapes-orb.jpg', fallback_base: '#070a12', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round cyan wireframe sphere emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'objects-orb', surface: 'Olympus objects orb face', planned_path: 'public/textures/geometry-engine/objects-orb.jpg', fallback_base: '#0d0a18', fallback_accent: '#bb9af7', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round violet glowing castle and dragon silhouettes emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'wrap-orb', surface: 'Wrap orb face', planned_path: 'public/textures/geometry-engine/wrap-orb.jpg', fallback_base: '#120a18', fallback_accent: '#fe53bb', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round magenta fabric swirl wrapping a sphere emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'upload-orb', surface: 'Upload orb face', planned_path: 'public/textures/geometry-engine/upload-orb.jpg', fallback_base: '#08120c', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round emerald upward arrow turning a photo into a cube emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'export-orb', surface: 'Export orb face', planned_path: 'public/textures/geometry-engine/export-orb.jpg', fallback_base: '#140c06', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold downward arrow into a picture frame emblem on dark iron, centred, bold simple composition, no text' },
  { id: 'empty-stage', surface: 'Empty stage state', planned_path: 'public/textures/geometry-engine/empty-stage.jpg', fallback_base: '#050508', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'One small glowing cyan wireframe cube waiting on a dark studio floor under a spotlight, patient quiet mood, no text' },
]);

export function geometryWrap(id) { return GEOMETRY_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  switch (wrap.fallback_pattern) {
    case 'stripes': return `repeating-linear-gradient(115deg, transparent 0 26px, ${a}22 26px 28px)`;
    case 'panels': return `radial-gradient(circle at 18% 22%, ${a}30, transparent 42%), radial-gradient(circle at 82% 78%, ${a}24, transparent 46%)`;
    case 'dots': return `radial-gradient(circle, ${a}38 1.5px, transparent 2px)`;
    default: return `radial-gradient(circle at 50% 38%, ${a}2e, transparent 62%)`;
  }
}
export function wrapBackground(id) {
  const w = geometryWrap(id);
  if (!w) return {};
  const size = w.fallback_pattern === 'dots' ? '22px 22px' : undefined;
  return { backgroundColor: w.fallback_base, backgroundImage: proceduralPattern(w), backgroundSize: size };
}

