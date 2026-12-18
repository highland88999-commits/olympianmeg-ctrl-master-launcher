// lib/keepsake/upgrade.js — seasonal particles, globe bases and
// honest share/save wording for Keepsake. Pure, node-tested.
// Season/base choices persist on this device; the saved keepsake
// record itself is unchanged (title + plaque/message on the server).

export const SEASONS = Object.freeze([
  { id: 'snow', label: 'Winter snow', glyph: '❄', particle: 0xffffff, sizeMul: 1, fallMul: 1, swayMul: 1 },
  { id: 'petals', label: 'Spring petals', glyph: '❀', particle: 0xffc7dd, sizeMul: 1.5, fallMul: 0.7, swayMul: 1.8 },
  { id: 'leaves', label: 'Autumn leaves', glyph: '🍂', particle: 0xe08a3c, sizeMul: 1.7, fallMul: 0.85, swayMul: 2.2 },
  { id: 'stars', label: 'Starlight', glyph: '★', particle: 0xffe9a8, sizeMul: 0.8, fallMul: 0.35, swayMul: 0.5 },
  { id: 'sparks', label: 'Ember sparks', glyph: '♨', particle: 0xff9a5c, sizeMul: 0.7, fallMul: 0.5, swayMul: 1.2 },
]);

export const BASES = Object.freeze([
  { id: 'wood', label: 'Walnut wood', glyph: '🪵', color: 0x5a3a22, roughness: 0.8, metalness: 0 },
  { id: 'brass', label: 'Brass', glyph: 'Ω', color: 0xc9a24d, roughness: 0.35, metalness: 0.85 },
  { id: 'marble', label: 'Marble', glyph: '○', color: 0xe8e2d4, roughness: 0.25, metalness: 0.05 },
  { id: 'obsidian', label: 'Obsidian', glyph: '●', color: 0x17141f, roughness: 0.2, metalness: 0.3 },
  { id: 'rose', label: 'Rosewood', glyph: '❀', color: 0x6e2f3c, roughness: 0.6, metalness: 0.05 },
]);

export function seasonOf(id) { return SEASONS.find((s) => s.id === id) || SEASONS[0]; }
export function baseOf(id) { return BASES.find((b) => b.id === id) || BASES[0]; }

export function normalizeKeepsakePrefs(raw = {}) {
  return {
    season: SEASONS.some((s) => s.id === raw.season) ? raw.season : 'snow',
    base: BASES.some((b) => b.id === raw.base) ? raw.base : 'wood',
  };
}

/**
 * Honest share/save state in plain English. Saving needs sign-in;
 * a share link exists only after the server confirms the save;
 * a PNG snapshot is always local and needs no account.
 */
export function shareState({ isView = false, signedIn = null, saving = false, shareUrl = '' } = {}) {
  if (shareUrl) return { canShare: true, label: 'Saved — anyone with this link can view it.' };
  if (saving) return { canShare: false, label: 'Saving… the share link appears only once the save is confirmed.' };
  if (isView) return { canShare: false, label: 'You are viewing a shared keepsake. Make your own to save and share one.' };
  if (signedIn === false) return { canShare: false, label: 'Sign in to save and get a share link. A PNG snapshot saves on this device either way.' };
  return { canShare: false, label: 'Not saved yet — Save & share uploads it and makes your link. A PNG snapshot stays on this device.' };
}
