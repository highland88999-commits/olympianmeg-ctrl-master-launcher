// lib/music-wraps/wraps.js — wrap registry. Procedural fallback renders today;
// returned art swaps in per surface, no code change.
export const MUSIC_WRAPS = Object.freeze([
  { id: 'header-plate', surface: 'Music header plate', planned_path: 'public/textures/music/header-plate.jpg', fallback_base: '#0a1030', fallback_accent: '#e94e1b', fallback_pattern: 'plain', size: '1600x900', prompt: 'Deep navy night sky with one warm orange musical note of light, very quiet behind white text, seamless tile, no text' },
  { id: 'nav-strip', surface: 'Category orb strip backdrop', planned_path: 'public/textures/music/nav-strip.jpg', fallback_base: '#0a1030', fallback_accent: '#e94e1b', fallback_pattern: 'panels', size: '1600x600', prompt: 'Dark navy plate with a faint row of glowing circles, calm behind orbs, seamless tile, no text' },
  { id: 'songs-panel', surface: 'Songs list panel backdrop', planned_path: 'public/textures/music/songs-panel.jpg', fallback_base: '#0b1026', fallback_accent: '#f5efe6', fallback_pattern: 'plain', size: '1200x1600', prompt: 'Very dark navy with faint staff lines far apart, quiet behind song rows, seamless tile, no text' },
  { id: 'lists-panel', surface: 'Playlists panel backdrop', planned_path: 'public/textures/music/lists-panel.jpg', fallback_base: '#0d0a24', fallback_accent: '#c084fc', fallback_pattern: 'stripes', size: '1200x1600', prompt: 'Dark violet shelves of blank record sleeves in soft shadow, quiet behind white text, seamless tile, no text' },
  { id: 'player-plate', surface: 'Player plate backdrop', planned_path: 'public/textures/music/player-plate.jpg', fallback_base: '#111110', fallback_accent: '#e94e1b', fallback_pattern: 'plain', size: '1600x900', prompt: 'Near-black warm plate with one thin orange sound wave line, quiet behind player controls, seamless tile, no text' },
  { id: 'search-panel', surface: 'Search panel backdrop', planned_path: 'public/textures/music/search-panel.jpg', fallback_base: '#0a1418', fallback_accent: '#35c4d8', fallback_pattern: 'plain', size: '1200x900', prompt: 'Dark teal-navy with a faint magnifier ring of light, calm behind white text, seamless tile, no text' },
  { id: 'services-panel', surface: 'Connect services sheet backdrop', planned_path: 'public/textures/music/services-panel.jpg', fallback_base: '#0a1030', fallback_accent: '#7ee2a8', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Dark navy wall of soft glowing doorways, quiet behind service rows, seamless tile, no text' },
  { id: 'more-panel', surface: 'More tools panel backdrop', planned_path: 'public/textures/music/more-panel.jpg', fallback_base: '#100a05', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '1200x1200', prompt: 'Dark warm plate with three small gold tool silhouettes, quiet behind white text, seamless tile, no text' },
  { id: 'play-orb', surface: 'Play orb medallion', planned_path: 'public/textures/music/play-orb.jpg', fallback_base: '#140602', fallback_accent: '#e94e1b', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with a bold orange play triangle on dark metal, centred, bold simple composition, no text' },
  { id: 'songs-orb', surface: 'Songs orb medallion', planned_path: 'public/textures/music/songs-orb.jpg', fallback_base: '#0a1030', fallback_accent: '#f5efe6', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with one cream musical note on dark navy metal, centred, bold simple composition, no text' },
  { id: 'lists-orb', surface: 'Playlists orb medallion', planned_path: 'public/textures/music/lists-orb.jpg', fallback_base: '#0d0a24', fallback_accent: '#c084fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round medallion with stacked violet records on dark metal, centred, bold simple composition, no text' },
  { id: 'letter-wrap', surface: 'Music title letter wrap', planned_path: 'public/textures/music/letter-wrap.jpg', fallback_base: '#140602', fallback_accent: '#e94e1b', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Flowing orange and gold sound-wave metal texture for filling title letters, bright and even, seamless tile, no text' },
]);
export function musicWrap(id) { return MUSIC_WRAPS.find((w) => w.id === id) || null; }
export function proceduralPattern(wrap) {
  if (!wrap) return 'none';
  const a = wrap.fallback_accent;
  if (wrap.fallback_pattern === 'panels') return `repeating-linear-gradient(90deg, ${a}14 0 2px, transparent 2px 72px), repeating-linear-gradient(0deg, ${a}0d 0 2px, transparent 2px 72px)`;
  if (wrap.fallback_pattern === 'stripes') return `repeating-linear-gradient(135deg, ${a}12 0 10px, transparent 10px 28px)`;
  return `radial-gradient(circle at 50% 38%, ${a}26, transparent 65%)`;
}
/** Opaque wrap background — text never ghosts over the backdrop. */
export function wrapBackground(id, veil = 0.94) {
  const w = musicWrap(id);
  if (!w) return {};
  const v = Math.min(0.97, Math.max(0.88, Number(veil) || 0.94));
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,6,4,${v}), rgba(8,6,4,${v})), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover', backgroundPosition: 'center',
  };
}
