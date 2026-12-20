// lib/social-assistance/wraps.js
// Wrap registry for Social Assistance (magenta = wrap me). Every surface
// renders its fallback colour today; returned art from the
// social-assistance-graphics package swaps in per surface, no layout change.
export const SOCIAL_ASSISTANCE_WRAPS = Object.freeze([
  { id: 'hero-plate', surface: 'Social Assistance hero plate behind title', planned_path: 'public/textures/social-assistance/hero-plate.jpg', fallback_base: '#0d0d1f', fallback_accent: '#f5c542', fallback_pattern: 'panels', size: '1600x900', prompt: 'A warm golden lighthouse of light over a calm dark indigo harbour at dusk, small friendly homes with lit windows below, hopeful and safe, quiet opaque centre for a title, no text' },
  { id: 'letter-wrap', surface: 'Social Assistance title letter wrap', planned_path: 'public/textures/social-assistance/letter-wrap.jpg', fallback_base: '#141432', fallback_accent: '#f5c542', fallback_pattern: 'stripes', size: '1024x1024', prompt: 'Flowing gold and soft violet light ribbons on deep indigo, bright even fill for title letters, seamless tile, no text' },
  { id: 'where-plate', surface: 'Where do you live location picker plate', planned_path: 'public/textures/social-assistance/where-plate.jpg', fallback_base: '#10102a', fallback_accent: '#7dd3fc', fallback_pattern: 'panels', size: '1200x1200', prompt: 'A gentle glowing map of light with a golden pin of light over a small town, dark indigo background, calm opaque centre, no text, no letters' },
  { id: 'kind-plate', surface: 'What kind of help category plate', planned_path: 'public/textures/social-assistance/kind-plate.jpg', fallback_base: '#12122e', fallback_accent: '#a78bfa', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Eight soft glowing orbs of different gentle colours in a calm row on dark indigo stone, quiet and kind, seamless tile, no text' },
  { id: 'programs-plate', surface: 'Program list plate', planned_path: 'public/textures/social-assistance/programs-plate.jpg', fallback_base: '#0f0f26', fallback_accent: '#f5c542', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Very dark indigo panel with faint gold architectural lines like a friendly public hall, quiet enough behind white text, seamless tile, no text' },
  { id: 'saved-plate', surface: 'Saved programs shortlist plate', planned_path: 'public/textures/social-assistance/saved-plate.jpg', fallback_base: '#0a1a14', fallback_accent: '#34d399', fallback_pattern: 'panels', size: '1200x1200', prompt: 'A small emerald bookmark ribbon of light on dark warm wood, calm and personal, quiet opaque centre, no text' },
  { id: 'compare-plate', surface: 'Compare saved programs plate', planned_path: 'public/textures/social-assistance/compare-plate.jpg', fallback_base: '#141006', fallback_accent: '#fbbf24', fallback_pattern: 'panels', size: '1200x1200', prompt: 'Two equal golden scales of light balanced calmly on dark stone, fair and clear, centred, no text' },
  { id: 'checklist-plate', surface: 'Before you apply checklist plate', planned_path: 'public/textures/social-assistance/checklist-plate.jpg', fallback_base: '#0d1420', fallback_accent: '#7dd3fc', fallback_pattern: 'plain', size: '1024x1024', prompt: 'A friendly paper list with soft golden check marks of light on a dark desk, warm lamp glow, no readable words, no text' },
  { id: 'reminder-plate', surface: 'Reminder date plate', planned_path: 'public/textures/social-assistance/reminder-plate.jpg', fallback_base: '#160f22', fallback_accent: '#f0abfc', fallback_pattern: 'plain', size: '1024x1024', prompt: 'A small glowing calendar page and bell of soft violet light on deep indigo, gentle, centred, no numbers, no text' },
  { id: 'honest-plate', surface: 'Not listed yet honest gaps plate', planned_path: 'public/textures/social-assistance/honest-plate.jpg', fallback_base: '#101426', fallback_accent: '#94a3b8', fallback_pattern: 'plain', size: '1024x1024', prompt: 'An open door of warm light in a dark indigo wall with a clear path leading through, honest and welcoming, no text' },
  { id: 'orb-face', surface: 'Category and action orb face', planned_path: 'public/textures/social-assistance/orb-face.jpg', fallback_base: '#171730', fallback_accent: '#f5c542', fallback_pattern: 'plain', size: '1024x1024', prompt: 'A plain round golden orb medallion with a soft omega glow on dark indigo, bold simple centred composition, no text' },
  { id: 'world-plate', surface: 'World coverage plate', planned_path: 'public/textures/social-assistance/world-plate.jpg', fallback_base: '#081426', fallback_accent: '#38bdf8', fallback_pattern: 'panels', size: '1600x900', prompt: 'A calm glowing globe of light with golden threads connecting friendly towns across dark indigo oceans, hopeful, quiet opaque centre, no text' },
]);

export function socialAssistanceWrap(id) {
  return SOCIAL_ASSISTANCE_WRAPS.find((w) => w.id === id) || null;
}

/** Opaque plate background: returned art over its fallback colour. */
export function wrapPlate(id) {
  const w = socialAssistanceWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(8,8,24,0.9), rgba(8,8,24,0.9)), url(/${w.planned_path.replace(/^public\//, '')})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
