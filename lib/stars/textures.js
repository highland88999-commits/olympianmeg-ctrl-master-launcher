// lib/stars/textures.js — star surface textures by spectral type
// (Merlin, Dec 19 2026: star-type-textures.zip, 9 JPG 1170x585
// equirectangular wraps, seamless edges verified, MD5 in catalog).
// One registry: Solar Suite creation picker + created-star render,
// hub blue giant + tree topper (B), hub sun (G), geometry catalog.
// Legacy solar ids keep working: red-dwarf=M, orange-dwarf=K,
// yellow=G, blue-giant=B. MirroredRepeat on both axes when loaded
// (wrap rule); colour fallback if a texture ever fails to load.
export const STAR_TEXTURES = Object.freeze([
  Object.freeze({ solarId: 'o-blue-white', spectral: 'O', title: 'O — Blue-White', name: 'Blue-White', file: '/textures/stars/o-blue-white.jpg', catalogId: 'star-o-blue-white', color: '#a8c8ff' }),
  Object.freeze({ solarId: 'blue-giant', spectral: 'B', title: 'B — Blue Giant', name: 'Blue Giant', file: '/textures/stars/b-blue-giant.jpg', catalogId: 'star-b-blue-giant', color: '#5aa8ff' }),
  Object.freeze({ solarId: 'a-white', spectral: 'A', title: 'A — White', name: 'White', file: '/textures/stars/a-white.jpg', catalogId: 'star-a-white', color: '#eef2ff' }),
  Object.freeze({ solarId: 'f-yellow-white', spectral: 'F', title: 'F — Yellow-White', name: 'Yellow-White', file: '/textures/stars/f-yellow-white.jpg', catalogId: 'star-f-yellow-white', color: '#ffe9b8' }),
  Object.freeze({ solarId: 'yellow', spectral: 'G', title: 'G — Yellow Sun', name: 'Yellow (like our sun)', file: '/textures/stars/g-yellow-sun.jpg', catalogId: 'star-g-yellow-sun', color: '#ffd76a' }),
  Object.freeze({ solarId: 'orange-dwarf', spectral: 'K', title: 'K — Orange', name: 'Orange Dwarf', file: '/textures/stars/k-orange.jpg', catalogId: 'star-k-orange', color: '#ff9a3c' }),
  Object.freeze({ solarId: 'red-dwarf', spectral: 'M', title: 'M — Red Dwarf', name: 'Red Dwarf', file: '/textures/stars/m-red-dwarf.jpg', catalogId: 'star-m-red-dwarf', color: '#ff5a3c' }),
  Object.freeze({ solarId: 'red-giant', spectral: 'RG', title: 'Red Giant', name: 'Red Giant', file: '/textures/stars/red-giant.jpg', catalogId: 'star-red-giant', color: '#ff4a2e' }),
  Object.freeze({ solarId: 'white-dwarf', spectral: 'WD', title: 'White Dwarf', name: 'White Dwarf', file: '/textures/stars/white-dwarf.jpg', catalogId: 'star-white-dwarf', color: '#f4f8ff' }),
]);

const BY_SOLAR_ID = new Map(STAR_TEXTURES.map((s) => [s.solarId, s]));

/** Texture entry for a solar star-type id, or null. */
export function starTextureFor(solarId) {
  return BY_SOLAR_ID.get(solarId) || null;
}

/** Texture file path for a solar star-type id, or null (fallback colour). */
export function starTexturePath(solarId) {
  const entry = starTextureFor(solarId);
  return entry ? entry.file : null;
}

export const BLUE_GIANT_TEXTURE = '/textures/stars/b-blue-giant.jpg';
export const HUB_SUN_TEXTURE = '/textures/stars/g-yellow-sun.jpg';
