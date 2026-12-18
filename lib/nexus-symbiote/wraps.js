// lib/nexus-symbiote/wraps.js — wrap registry. Procedural fallback renders today;
// returned art swaps in per surface, no code change.
export const SYMBIOTE_WRAPS = Object.freeze([
  { id: 'handheld-shell', surface: 'Handheld loading frame shell', planned_path: 'public/textures/nexus-symbiote/handheld-shell.jpg', fallback_base: '#060807', fallback_accent: '#00ffcc', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Dark handheld device shell of black glass and brushed gold trim with faint teal point-cloud specks, quiet behind controls, seamless tile, no text' },
  { id: 'screen-frame', surface: 'Point-cloud screen frame', planned_path: 'public/textures/nexus-symbiote/screen-frame.jpg', fallback_base: '#020604', fallback_accent: '#00ffcc', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Near-black screen bezel with a thin glowing teal inner edge and sparse coloured points at the corners, calm centre, no text' },
  { id: 'panel-plate', surface: 'Control panel plate', planned_path: 'public/textures/nexus-symbiote/panel-plate.jpg', fallback_base: '#070605', fallback_accent: '#e8b93c', fallback_pattern: 'panels', size: '1200x900', prompt: 'Dark marble control plate with fine gold seams and faint teal particles, opaque and quiet behind orb labels, seamless tile, no text' },
  { id: 'about-plate', surface: 'About panel plate', planned_path: 'public/textures/nexus-symbiote/about-plate.jpg', fallback_base: '#080604', fallback_accent: '#e8b93c', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Very dark warm marble with a soft gold glow at one corner, fully opaque and calm behind white text, seamless tile, no text' },
  { id: 'landing-plate', surface: 'Landing backdrop plate', planned_path: 'public/textures/nexus-symbiote/landing-plate.jpg', fallback_base: '#010403', fallback_accent: '#00ffcc', fallback_pattern: 'stripes', size: '1600x1200', prompt: 'Black void with falling teal and gold point streams forming a loose organism shape, dark centre for title text, no text' },
  { id: 'full-orb', surface: 'Fullscreen orb medallion', planned_path: 'public/textures/nexus-symbiote/full-orb.jpg', fallback_base: '#061210', fallback_accent: '#00ffcc', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with four teal corner brackets opening outward around a point cloud on dark glass, centred, bold simple, no text' },
  { id: 'small-orb', surface: 'Minimize orb medallion', planned_path: 'public/textures/nexus-symbiote/small-orb.jpg', fallback_base: '#100c04', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with four gold corner brackets closing inward around a small handheld frame on dark glass, centred, bold simple, no text' },
  { id: 'upload-orb', surface: 'Upload orb medallion', planned_path: 'public/textures/nexus-symbiote/upload-orb.jpg', fallback_base: '#061210', fallback_accent: '#00ffcc', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a teal upward arrow rising from a film frame of coloured points on dark glass, centred, no text' },
  { id: 'cam-orb', surface: 'Camera orb medallion', planned_path: 'public/textures/nexus-symbiote/cam-orb.jpg', fallback_base: '#081018', fallback_accent: '#7dd7ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a small camera lens made of blue and teal points on dark glass, centred, bold simple, no text' },
  { id: 'fx-orb', surface: 'Effects orb medallion', planned_path: 'public/textures/nexus-symbiote/fx-orb.jpg', fallback_base: '#12081a', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a violet vortex of coloured points spiralling to a bright centre on dark glass, centred, no text' },
  { id: 'record-orb', surface: 'Record orb medallion', planned_path: 'public/textures/nexus-symbiote/record-orb.jpg', fallback_base: '#140606', fallback_accent: '#ff5f5f', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a red recording dot ringed by gold points on dark glass, centred, bold simple, no text' },
  { id: 'sound-orb', surface: 'Sound on orb medallion', planned_path: 'public/textures/nexus-symbiote/sound-orb.jpg', fallback_base: '#061210', fallback_accent: '#00ffcc', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with teal sound waves radiating from a point-cloud speaker on dark glass, centred, bold simple, no text' },
  { id: 'mute-orb', surface: 'Sound off orb medallion', planned_path: 'public/textures/nexus-symbiote/mute-orb.jpg', fallback_base: '#100c04', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a gold point-cloud speaker and one quiet diagonal slash on dark glass, centred, bold simple, no text' },
  { id: 'letter-wrap', surface: 'Title letter wrap', planned_path: 'public/textures/nexus-symbiote/letter-wrap.jpg', fallback_base: '#02120d', fallback_accent: '#00ffcc', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing teal and gold point streams on black, bright and even for filling title letters, seamless tile, no text' },
]);
export function symbioteWrap(id) { return SYMBIOTE_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = symbioteWrap(id);
  if (!w) return {};
  const v = Math.min(0.98, Math.max(0.9, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(4,6,5,${v}), rgba(4,6,5,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
/** Orb face: planned medallion art over a procedural glow, label stays beneath. */
export function orbFace(id) {
  const w = symbioteWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
