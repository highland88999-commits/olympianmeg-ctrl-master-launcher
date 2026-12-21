// lib/backpack/art.js
// THE BACKPACK GRAPHICS (Merlin, Dec 15, 2026): the delivered
// 58-graphic pack (Graphics Muse relay bundle, verified 58/58
// MD5 + dimensions vs the filled map) and where each piece
// wires. One map, both panels (realm HUD + profile section) —
// the same art everywhere the pack lives. Files live at
// public/textures/backpack/ and are registered in
// lib/textures/catalog.js (723 -> 781). Flags shipped as-is
// (RELAY-NOTE.md in the bundle; regen offered on any).

const B = '/textures/backpack';

/** Panel sheet background per pack style id (lib/backpack/backpack.js). */
export const PACK_PANEL_BY_STYLE = {
  'gta-street': `${B}/pack-panel-street.jpg`,
  'gta-tactical': `${B}/pack-panel-tactical.jpg`,
  'gta-vice': `${B}/pack-panel-sunset.jpg`,
  'olympus-aegis': `${B}/pack-panel-aegis.jpg`,
  'olympus-voyager': `${B}/pack-panel-voyager.jpg`,
};

export const PACK_HEADER_BANNER = `${B}/pack-header-banner.jpg`;
export const PACK_FRAME_EDGE = `${B}/pack-frame-edge.jpg`;
export const PACK_DIVIDER = `${B}/pack-divider.jpg`;
export const PACK_CARD_EQUIPPED = `${B}/pack-card-equipped.jpg`;
export const PACK_CARD_SABER = `${B}/pack-card-saber.jpg`;
export const PACK_CARD_PORTAL = `${B}/pack-card-portal.jpg`;

export const PACK_SLOT = {
  empty: `${B}/pack-slot-empty.webp`,
  filled: `${B}/pack-slot-filled.webp`,
  selected: `${B}/pack-slot-selected.webp`,
  locked: `${B}/pack-slot-locked.webp`,
};

/** Weapon-row rarity frame per rarity (lib/backpack/weapons.js). */
export const PACK_RARITY_FRAME = {
  common: `${B}/pack-rarity-common.webp`,
  uncommon: `${B}/pack-rarity-uncommon.webp`,
  rare: `${B}/pack-rarity-rare.webp`,
  epic: `${B}/pack-rarity-epic.webp`,
  legendary: `${B}/pack-rarity-legendary.webp`,
};

/** Kind-group header icon per kind (lib/backpack/groups.js). */
export const PACK_KIND_ICON = {
  weapon: `${B}/pack-kind-weapon.webp`,
  material: `${B}/pack-kind-material.webp`,
  collectible: `${B}/pack-kind-collectible.webp`,
  consumable: `${B}/pack-kind-consumable.webp`,
  dino: `${B}/pack-kind-dino.webp`,
  'medusa-head': `${B}/pack-kind-serpent-head.webp`,
  'flaming-chain': `${B}/pack-kind-flaming-chain.webp`,
  ring: `${B}/pack-kind-ring.webp`,
  tool: `${B}/pack-kind-tool.webp`,
  'memory-orb': `${B}/pack-kind-memory-orb.webp`,
  other: `${B}/pack-kind-other.webp`,
};

export const PACK_ICON = {
  backpack: `${B}/pack-icon-backpack.webp`,
  gold: `${B}/pack-icon-gold.webp`,
  aether: `${B}/pack-icon-aether.webp`,
  soul: `${B}/pack-icon-soul.webp`,
  fossil: `${B}/pack-icon-fossil.webp`,
  bloodSac: `${B}/pack-icon-blood-sac.webp`,
  egg: `${B}/pack-icon-egg.webp`,
  eggCold: `${B}/pack-icon-egg-cold.webp`,
  peach: `${B}/pack-icon-peach.webp`,
  pickaxe: `${B}/pack-icon-pickaxe.webp`,
  portalDevice: `${B}/pack-icon-portal-device.webp`,
  saberHilt: `${B}/pack-icon-saber-hilt.webp`,
  trash: `${B}/pack-icon-trash.webp`,
  close: `${B}/pack-icon-close.webp`,
};

/** Named weapon card art per forge weapon id (13). */
export const PACK_WEAPON_CARD = {
  'flint-shiv': `${B}/pack-weapon-flint-shiv.webp`,
  'driftwood-bow': `${B}/pack-weapon-driftwood-bow.webp`,
  'scrap-spear': `${B}/pack-weapon-scrap-spear.webp`,
  'bronze-gladius': `${B}/pack-weapon-bronze-gladius.webp`,
  'ember-revolver': `${B}/pack-weapon-ember-revolver.webp`,
  'silverfang-dagger': `${B}/pack-weapon-silverfang-dagger.webp`,
  'nightreaver-bow': `${B}/pack-weapon-nightreaver-bow.webp`,
  'bloodmoon-rifle': `${B}/pack-weapon-bloodmoon-rifle.webp`,
  'terrorbone-club': `${B}/pack-weapon-terrorbone-club.webp`,
  'raptorclaw-kris': `${B}/pack-weapon-raptorclaw-kris.webp`,
  'amberfang-spear': `${B}/pack-weapon-amberfang-spear.webp`,
  'fossilplate-maul': `${B}/pack-weapon-fossilplate-maul.webp`,
  'hammonds-amber-cane': `${B}/pack-weapon-amber-cane.webp`,
};

/** Panel art for a style id, falling back to the street pack. */
export function packPanelPath(styleId) {
  return PACK_PANEL_BY_STYLE[styleId] || PACK_PANEL_BY_STYLE['gta-street'];
}

/** Named card art for a weapon entry, or null (class face then). */
export function packWeaponCardPath(entry) {
  if (!entry) return null;
  return PACK_WEAPON_CARD[entry.id] || null;
}

/** Rarity frame for a weapon entry, or null. */
export function packRarityFramePath(entry) {
  const rarity = entry && entry.meta && entry.meta.rarity;
  return PACK_RARITY_FRAME[rarity] || null;
}

/**
 * Item icon for a pack entry, or null when the kind icon is the
 * right face. Egg cold/viable is the caller's call (it owns the
 * clock), so eggs resolve here only by explicit flag.
 */
export function packItemIconPath(entry, { coldEgg = false } = {}) {
  if (!entry) return null;
  if (entry.id === 'fossil' || (entry.meta && entry.meta.fossil)) return PACK_ICON.fossil;
  if (entry.id === 'camelot-knighting-scroll') return '/textures/excalibur/knighting-scroll.svg';
  if (entry.id === 'blood-sac') return PACK_ICON.bloodSac;
  if (typeof entry.id === 'string' && entry.id.includes('pickaxe')) return PACK_ICON.pickaxe;
  if (typeof entry.name === 'string' && /peach/i.test(entry.name)) return PACK_ICON.peach;
  if (coldEgg) return PACK_ICON.eggCold;
  return null;
}
