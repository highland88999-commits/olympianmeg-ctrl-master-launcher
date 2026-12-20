// lib/terminal/wraps.js — Neon Shell terminal graphic wraps
// (Merlin, Dec 19 2026). Registry + plain fallback: every surface
// keeps its opaque procedural plate first and the art drops in at
// public/textures/terminal/ from mass-update round 2 — a missing
// or failed load never leaves a hole or ghost text. Mirrored in
// every edge (the wrap rule); no magenta (magenta means "wrap
// me"), no text in the art — labels stay real DOM text.

const ROWS = [
  { id: 'term-letter-wrap', surface: 'Neon Shell title letter wrap', file: 'letter-wrap.jpg', width: 1024, height: 1024, note: 'Flowing neon green and cyan light ribbons on near-black, bright even fill for title letters, seamless tile, no text' },
  { id: 'term-backdrop', surface: 'Terminal page backdrop', file: 'backdrop.jpg', width: 1200, height: 1200, note: 'Dark pocket-console desk at night, soft green terminal glow and faint circuit traces, quiet opaque centre, no text' },
  { id: 'term-frame-plate', surface: 'Terminal frame plate', file: 'frame-plate.jpg', width: 1200, height: 1200, note: 'Near-black brushed metal panel with thin neon green edge light, seamless mirrored tile, calm behind terminal text, no text' },
  { id: 'term-help-plate', surface: 'Plain-English help plate', file: 'help-plate.jpg', width: 1200, height: 1200, note: 'Deep green-black panel with a soft glowing question-mark-shaped light swirl, quiet opaque centre, no text' },
  { id: 'term-import-orb', surface: 'Import project orb face', file: 'import-orb.jpg', width: 1024, height: 1024, note: 'A glowing folder of green light opening toward the viewer with files of light rising in, centred, near-black, no text' },
  { id: 'term-export-orb', surface: 'Export project orb face', file: 'export-orb.jpg', width: 1024, height: 1024, note: 'A sealed parcel of cyan light with a rising arrow of light leaving a dark console, centred, near-black, no text' },
  { id: 'term-run-orb', surface: 'Run in sandbox orb face', file: 'run-orb.jpg', width: 1024, height: 1024, note: 'A bright green play triangle of light inside a dark glass dome, centred, near-black, no text' },
  { id: 'term-clear-orb', surface: 'Clear screen orb face', file: 'clear-orb.jpg', width: 1024, height: 1024, note: 'A soft broom of pale light sweeping green sparks off a dark screen, centred, near-black, no text' },
  { id: 'term-full-orb', surface: 'Fullscreen orb face', file: 'full-orb.jpg', width: 1024, height: 1024, note: 'Four corner brackets of cyan light opening outward over a dark screen, centred, near-black, no text' },
  { id: 'term-editor-plate', surface: 'Nano editor plate', file: 'editor-plate.jpg', width: 1200, height: 1200, note: 'Very dark green-black writing slate with faint ruled light lines and amber edge wear, seamless tile, no text' },
  { id: 'term-preview-plate', surface: 'Sandbox preview frame plate', file: 'preview-plate.jpg', width: 1200, height: 1200, note: 'Dark glass dome frame with green rim light over a calm night city, empty centre for the preview, no text' },
  { id: 'term-project-plate', surface: 'Project summary plate', file: 'project-plate.jpg', width: 1200, height: 1200, note: 'Dark panel with a small glowing folder tree of light branches, quiet opaque centre, no text' },
];

export const TERMINAL_WRAPS = Object.freeze(ROWS.map((w) => Object.freeze({
  ...w, path: `/textures/terminal/${w.file}`,
})));
const BY_ID = new Map(TERMINAL_WRAPS.map((w) => [w.id, w]));
export function terminalWrap(id) { return BY_ID.get(id) || null; }

export function terminalWrapStyle(id, scrim) {
  const row = terminalWrap(id);
  if (!row) return {};
  const veil = scrim || 'linear-gradient(180deg, rgba(3,10,5,0.88) 0%, rgba(3,10,5,0.78) 50%, rgba(3,10,5,0.92) 100%)';
  return {
    backgroundImage: `${veil}, url(${row.path})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
