// lib/profile-creations.js — the ONE list of creation sections
// My Creations renders, and the count that goes with it.
//
// Merlin, Dec 17, 2026: forge creations did not show on his
// profile. Root cause: the profile only queried six of the
// eight world_engine_assets categories (lib/auction/helpers.js
// AUCTION_CATEGORIES mirrors the DB check). Anything forged as
// 'asset_link' (the Uplink sector) or 'creature' existed on the
// account but had no section, so it never rendered — and no
// count anywhere included it. Every category the forge can
// write now has a section, and the header count is summed from
// the same loaded lists the sections render (single source:
// count can never disagree with what is on screen).
//
// Pure data + helpers — unit-tested in tests/profile-flaws.test.mjs.

export const CREATION_SECTIONS = [
  { category: 'world', title: 'My Worlds', noun: 'worlds', sector: 'architect', builder: 'World Builder' },
  { category: 'character', title: 'My Characters', noun: 'characters', sector: 'characters', builder: 'Character Builder' },
  { category: 'creature', title: 'My Creatures', noun: 'creatures', sector: 'characters', builder: 'Character Builder' },
  { category: 'weapon', title: 'My Weapons', noun: 'weapons', sector: 'weapons', builder: 'Weapon Builder' },
  { category: 'vehicle', title: 'My Vehicles', noun: 'vehicles', sector: 'vehicles', builder: 'Vehicle Builder' },
  { category: 'weather', title: 'My Weather', noun: 'weather', sector: 'weather', builder: 'Weather Builder' },
  { category: 'object', title: 'My Objects', noun: 'objects', sector: 'objects', builder: 'Object Builder' },
  { category: 'asset_link', title: 'My Linked Assets', noun: 'linked assets', sector: 'uplink', builder: 'Asset Uplink' },
];

/** Total creations across the loaded section lists. */
export function totalCreations(itemsByCategory) {
  let total = 0;
  for (const def of CREATION_SECTIONS) {
    const items = itemsByCategory && itemsByCategory[def.category];
    if (Array.isArray(items)) total += items.length;
  }
  return total;
}

/** True when every section has finished loading without error. */
export function creationsSettled(loadingByCategory, errorByCategory) {
  return CREATION_SECTIONS.every(
    (def) => !(loadingByCategory && loadingByCategory[def.category])
      && !(errorByCategory && errorByCategory[def.category])
  );
}
