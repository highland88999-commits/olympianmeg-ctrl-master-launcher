// app/iq-test/wraps.js — piece wrap registry for the IQ tile puzzle
// (magenta = wrap me). Each piece wears its role: corner pieces a
// corner motif, edge pieces a straight-edge motif, centre pieces a
// diamond motif. The wrap hints the role only — never which exact
// slot — so it helps without spoiling the one solution.
// Procedural canvas motifs render today (scene.js); returned art
// from the iq-test-graphics package swaps in per role.

export const IQ_WRAPS = Object.freeze([
  { id: 'piece-corner', surface: 'Corner piece back wrap', role: 'corner', planned_path: 'public/textures/iq-test/piece-corner.jpg', fallback_base: '#0d0d1f', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Dark tile back with a glowing gold corner bracket motif in one corner, neon edge glow hints, centred composition, no text' },
  { id: 'piece-edge', surface: 'Edge piece back wrap', role: 'edge', planned_path: 'public/textures/iq-test/piece-edge.jpg', fallback_base: '#0d0d1f', fallback_accent: '#00f0ff', fallback_pattern: 'stripes', size: '512x512', prompt: 'Dark tile back with one glowing cyan straight edge bar motif along one side, neon hints, centred composition, no text' },
  { id: 'piece-centre', surface: 'Centre piece back wrap', role: 'centre', planned_path: 'public/textures/iq-test/piece-centre.jpg', fallback_base: '#0d0d1f', fallback_accent: '#8a2be2', fallback_pattern: 'panels', size: '512x512', prompt: 'Dark tile back with a glowing violet diamond motif at the centre, neon hints, centred composition, no text' },
  { id: 'board-backdrop', surface: 'Board backdrop veil', role: null, planned_path: 'public/textures/iq-test/board-backdrop.jpg', fallback_base: '#05010a', fallback_accent: '#8a2be2', fallback_pattern: 'panels', size: '1600x900', prompt: 'Very dark astrolabe ring and starfield over deep violet-black, quiet behind glowing tiles, no text' },
  { id: 'slot-outline', surface: 'Empty slot outline tile', role: null, planned_path: 'public/textures/iq-test/slot-outline.jpg', fallback_base: '#0a0f1e', fallback_accent: '#2a3a55', fallback_pattern: 'plain', size: '512x512', prompt: 'Dark empty square slot with a faint blue outline and soft inner shadow, flat top-down, no text' },
  { id: 'win-panel', surface: 'Solved win panel backdrop', role: null, planned_path: 'public/textures/iq-test/win-panel.jpg', fallback_base: '#0d1f1a', fallback_accent: '#00ff7f', fallback_pattern: 'stripes', size: '1600x900', prompt: 'Dark green-black panel with faint glowing matched-edge threads converging to a bright centre, quiet behind white text, no text' },
  { id: 'difficulty-orb', surface: 'Difficulty orb face', role: null, planned_path: 'public/textures/iq-test/difficulty-orb.jpg', fallback_base: '#0d0d1f', fallback_accent: '#ffd700', fallback_pattern: 'plain', size: '512x512', prompt: 'Round dark orb face with three glowing tile squares rising in size, centred, bold simple composition, no text' },
  { id: 'rotate-orb', surface: 'Rotate hint orb face', role: null, planned_path: 'public/textures/iq-test/rotate-orb.jpg', fallback_base: '#0d0d1f', fallback_accent: '#00f0ff', fallback_pattern: 'plain', size: '512x512', prompt: 'Round dark orb face with a cyan circular arrow around a small tile, centred, bold simple composition, no text' },
]);

export function iqWrap(id) {
  return IQ_WRAPS.find((w) => w.id === id) || null;
}

export function wrapForRole(role) {
  return IQ_WRAPS.find((w) => w.role === role) || null;
}
