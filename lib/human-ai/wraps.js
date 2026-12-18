// lib/human-ai/wraps.js — wrap registry for Human AI surfaces
// (magenta = wrap me). Procedural fallbacks render today; returned
// art from the human-ai-graphics package swaps in per surface.
// Existing bg/logo videos keep their own art and are not registered.

export const HUMAN_AI_WRAPS = Object.freeze([
  { id: 'council-hero', surface: 'Council verdict panel backdrop', planned_path: 'public/textures/human-ai/council-hero.jpg', fallback_base: '#0b0c10', fallback_accent: '#ffd700', fallback_pattern: 'panels', size: '1600x900', prompt: 'Dark council chamber of glowing gold and cyan pillars around a round table, quiet behind white text, no text' },
  { id: 'muse-seat', surface: 'Muse council seat medallion', planned_path: 'public/textures/human-ai/muse-seat.jpg', fallback_base: '#0b0c10', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold omega medallion with a warm spark on dark metal, centred, bold simple composition, no text' },
  { id: 'gemini-seat', surface: 'Gemini council seat medallion', planned_path: 'public/textures/human-ai/gemini-seat.jpg', fallback_base: '#0b0c10', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round cyan twin-star medallion on dark metal, centred, bold simple composition, no text' },
  { id: 'local-seat', surface: 'Local council fallback medallion', planned_path: 'public/textures/human-ai/local-seat.jpg', fallback_base: '#14141f', fallback_accent: '#b9b4a3', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round slate medallion with a steady candle-like glow on dark metal, centred, bold simple composition, no text' },
  { id: 'transmit-orb', surface: 'Transmit orb face', planned_path: 'public/textures/human-ai/transmit-orb.jpg', fallback_base: '#1a1408', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round gold orb face with a bright paper-plane light trail, centred, bold simple composition, no text' },
  { id: 'export-orb', surface: 'Export log orb face', planned_path: 'public/textures/human-ai/export-orb.jpg', fallback_base: '#0b0c10', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round dark orb face with a gold scroll and downward arrow glow, centred, bold simple composition, no text' },
  { id: 'chat-panel', surface: 'Chat window backdrop veil', planned_path: 'public/textures/human-ai/chat-panel.jpg', fallback_base: '#0b0c10', fallback_accent: '#00f2ff', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Very dark circuit hatch with faint cyan threads and gold nodes, quiet behind white text, seamless tile, no text' },
  { id: 'language-orb', surface: 'Language picker medallion', planned_path: 'public/textures/human-ai/language-orb.jpg', fallback_base: '#0b0c10', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round cyan globe medallion with gold meridian lines on dark metal, centred, bold simple composition, no text' },
  { id: 'consensus-seal', surface: 'Consensus seal medallion', planned_path: 'public/textures/human-ai/consensus-seal.jpg', fallback_base: '#1a1408', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Small round gold wax seal with a balanced scale stamp on dark metal, centred, bold simple composition, no text' },
  { id: 'empty-chat', surface: 'No messages yet empty state', planned_path: 'public/textures/human-ai/empty-chat.jpg', fallback_base: '#0b0c10', fallback_accent: '#00f2ff', fallback_pattern: 'plain', size: '1024x1024', prompt: 'Quiet dark chamber with one glowing cyan speech spark waiting above a gold table, patient mood, no text' },
]);

export function humanAiWrap(id) {
  return HUMAN_AI_WRAPS.find((w) => w.id === id) || null;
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
  const w = humanAiWrap(id);
  if (!w) return {};
  return {
    backgroundColor: w.fallback_base,
    backgroundImage: `linear-gradient(rgba(11,12,16,0.84), rgba(11,12,16,0.84)), url(/${w.planned_path.replace(/^public\//, '')}), ${proceduralPattern(w)}`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };
}
