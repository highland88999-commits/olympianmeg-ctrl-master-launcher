// Playbook / Alexandria listing graphic wraps — art drops in at planned paths, procedural fallback until then. Original art only, no text/logos, no magenta.
export const PLAYBOOK_WRAPS = [
  { id: 'cover-plate', surface: 'Playbook cover plate in Alexandria reader', planned_path: 'public/textures/playbook/cover-plate.jpg', fallback_base: '#0a0f14', fallback_accent: '#ffd700', fallback_pattern: 'panels', size: '1600x1200', prompt: 'Weathered survival field manual cover of dark leather and gold foil compass rose, ember light, calm opaque centre for a title, no text' },
  { id: 'letter-wrap', surface: 'Survivors Playbook title letter wrap', planned_path: 'public/textures/playbook/letter-wrap.jpg', fallback_base: '#0a0f14', fallback_accent: '#ffb347', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and ember light over deep charcoal, bright even fill for title letters, seamless tile, no text' },
  { id: 'reader-plate', surface: 'Alexandria reader page plate for Playbook', planned_path: 'public/textures/playbook/reader-plate.jpg', fallback_base: '#101216', fallback_accent: '#00f2ff', fallback_pattern: 'panels', size: '1200x1600', prompt: 'Dark parchment-and-obsidian reading page with faint cyan grid and gold edge light, opaque quiet centre for book text, no text' },
  { id: 'selector-plate', surface: 'Chapter selector overlay plate', planned_path: 'public/textures/playbook/selector-plate.jpg', fallback_base: '#0a0f14', fallback_accent: '#ffd700', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Dark field-map table with gold chapter markers and compass lines, opaque quiet centre for a chapter grid, no text' },
  { id: 'shelf-card', surface: 'Alexandria shelf card for free house book', planned_path: 'public/textures/playbook/shelf-card.jpg', fallback_base: '#0d0a06', fallback_accent: '#ffd700', fallback_pattern: 'panels', size: '1200x800', prompt: 'Dark bronze library shelf card with gold foil corners and a small compass motif, opaque quiet centre, no text' },
  { id: 'free-badge', surface: 'Free badge medallion', planned_path: 'public/textures/playbook/free-badge.jpg', fallback_base: '#06120c', fallback_accent: '#34d399', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing green open book of light inside a gold ring on dark glass, centred bold simple, no text' },
  { id: 'prev-orb', surface: 'Previous page orb medallion', planned_path: 'public/textures/playbook/prev-orb.jpg', fallback_base: '#081018', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing cyan left chevron of light inside a gold ring on dark glass, centred bold simple, no text' },
  { id: 'next-orb', surface: 'Next page orb medallion', planned_path: 'public/textures/playbook/next-orb.jpg', fallback_base: '#081018', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with a glowing gold right chevron of light inside a ring on dark glass, centred bold simple, no text' },
  { id: 'pages-orb', surface: 'Pages chapter selector orb medallion', planned_path: 'public/textures/playbook/pages-orb.jpg', fallback_base: '#0a0f14', fallback_accent: '#a78bfa', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with glowing violet stacked pages of light inside a gold ring on dark glass, centred bold simple, no text' },
  { id: 'text-orb', surface: 'Text size orb medallion', planned_path: 'public/textures/playbook/text-orb.jpg', fallback_base: '#081018', fallback_accent: '#7dd3fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Round medallion with glowing sky-blue letterform strokes of light inside a gold ring on dark glass, centred bold simple, no text' },
];
export function playbookWrapStyle(id) {
  const w = PLAYBOOK_WRAPS.find((x) => x.id === id) || PLAYBOOK_WRAPS[0];
  return { background: `linear-gradient(160deg, ${w.fallback_accent}2e, transparent 55%), ${w.fallback_base}` };
}
export function playbookWrapAccent(id) {
  const w = PLAYBOOK_WRAPS.find((x) => x.id === id) || PLAYBOOK_WRAPS[0];
  return w.fallback_accent;
}
