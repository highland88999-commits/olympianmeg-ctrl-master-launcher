// /home/hatch/workspace/education-round/repo/lib/greeting-globes/wraps.js — wrap registry (magenta = wrap me). Procedural fallback
// renders today; returned art swaps in per surface, no layout change.
// Verify returned files against the package map before wiring.

export const GREETING_WRAPS = Object.freeze([
  { id: 'preview-panel', surface: 'Preview viewer panel backdrop', planned_path: 'public/textures/greeting-globes/preview-panel.jpg', fallback_base: '#0d1526', fallback_accent: '#ffd97a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Warm dark blue room with soft gold bokeh snow light, quiet behind a snow globe preview, seamless tile, no text' },
  { id: 'preview-orb', surface: 'Preview orb face', planned_path: 'public/textures/greeting-globes/preview-orb.jpg', fallback_base: '#0d1526', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold snow globe with a tiny scene inside emblem on dark blue, centred, bold simple composition, no text' },
  { id: 'shake-orb', surface: 'Shake orb face', planned_path: 'public/textures/greeting-globes/shake-orb.jpg', fallback_base: '#0d1526', fallback_accent: '#7dd3fc', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round sky-blue snowflake swirl emblem on dark blue, centred, bold simple composition, no text' },
  { id: 'note-orb', surface: 'Note orb face', planned_path: 'public/textures/greeting-globes/note-orb.jpg', fallback_base: '#171007', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold parchment scroll emblem on dark wood, centred, bold simple composition, no text' },
  { id: 'world-backdrop', surface: 'Greeting Globes world menu backdrop', planned_path: 'public/textures/greeting-globes/world-backdrop.jpg', fallback_base: '#0d1526', fallback_accent: '#ffd97a', fallback_pattern: 'dots', size: '1600x900', prompt: 'Bright hall of glowing snow globes on pedestals seen from far, warm gold and blue, quiet behind menus, seamless, no text' },
  { id: 'title-letters', surface: 'Greeting Globes title letter wrap', planned_path: 'public/textures/greeting-globes/title-letters.jpg', fallback_base: '#0d1526', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '1600x512', prompt: 'Gold snow sparkle and tiny globe silhouettes on deep blue, bold texture for large title letters, seamless, no text' },
  { id: 'customizer-panel', surface: 'Customizer panel backdrop', planned_path: 'public/textures/greeting-globes/customizer-panel.jpg', fallback_base: '#10182e', fallback_accent: '#ffd97a', fallback_pattern: 'panels', size: '1600x900', prompt: 'Deep blue workshop wall with faint gold snowflake pattern, quiet behind controls, seamless tile, no text' },
  { id: 'parchment-frame', surface: 'Parchment note frame', planned_path: 'public/textures/greeting-globes/parchment-frame.jpg', fallback_base: '#f7ecd2', fallback_accent: '#b8860b', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Warm cream parchment with a thin gold vine border, blank centre ready for words, no text' },
  { id: 'shelf-panel', surface: 'My shelf panel backdrop', planned_path: 'public/textures/greeting-globes/shelf-panel.jpg', fallback_base: '#0d1526', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark wooden shelf holding glowing snow globes in a row, warm and quiet behind a list, seamless tile, no text' },
  { id: 'share-orb', surface: 'Share orb face', planned_path: 'public/textures/greeting-globes/share-orb.jpg', fallback_base: '#120a18', fallback_accent: '#fe53bb', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round magenta gift globe with a ribbon emblem on dark metal, centred, bold simple composition, no text' },
  { id: 'save-orb', surface: 'Save orb face', planned_path: 'public/textures/greeting-globes/save-orb.jpg', fallback_base: '#140c06', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold downward arrow into a globe emblem on dark iron, centred, bold simple composition, no text' },
  { id: 'empty-shelf', surface: 'Empty shelf state', planned_path: 'public/textures/greeting-globes/empty-shelf.jpg', fallback_base: '#0d1526', fallback_accent: '#ffd97a', fallback_pattern: 'plain', size: '1024x1024', prompt: 'One small empty wooden shelf with a single snowflake resting on it under warm light, patient quiet mood, no text' },
]);

export function greetingWrap(id) { return GREETING_WRAPS.find((w) => w.id === id) || null; }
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
  const w = greetingWrap(id);
  if (!w) return {};
  const size = w.fallback_pattern === 'dots' ? '22px 22px' : undefined;
  return { backgroundColor: w.fallback_base, backgroundImage: proceduralPattern(w), backgroundSize: size };
}

