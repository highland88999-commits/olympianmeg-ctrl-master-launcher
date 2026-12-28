// lib/social-media-cheat-code/international.js
// INTERNATIONAL mode (Merlin, Dec 27 2026): "Use the data you
// collected for the mapping to bump this up a bit (add country
// selection) divy it up smartly and make it international mode,
// so two modes, one how it is, one for the rest of the world?"
// Canada mode is how it was, untouched; this is the secondary
// mode for the rest of the world. Canada is skipped in the
// data — it is already complete in Canada mode.
//
// Data: generated from the Master World register (GeoNames
// CC BY 4.0) — see international-index.js. Tag lists live in
// per-continent chunks and load lazily, only when a country
// from that continent is picked, so Canada mode never pays
// for the rest of the world.

import { getInternationalCountry } from './international-index.js';

const LOADERS = {
  africa: () => import('./international-data-africa.js'),
  asia: () => import('./international-data-asia.js'),
  europe: () => import('./international-data-europe.js'),
  'north-america': () => import('./international-data-north-america.js'),
  'south-america': () => import('./international-data-south-america.js'),
  oceania: () => import('./international-data-oceania.js'),
  other: () => import('./international-data-other.js'),
};

const chunkCache = new Map();

// The picked country's tag list, or [] for an unknown country.
// A failed chunk load returns [] — the room says so honestly
// instead of showing another country's tags.
export async function loadInternationalTags(iso2) {
  const country = getInternationalCountry(iso2);
  if (!country || !LOADERS[country.chunk]) return [];
  if (!chunkCache.has(country.chunk)) {
    try {
      const mod = await LOADERS[country.chunk]();
      chunkCache.set(country.chunk, mod.INTERNATIONAL_TAGS || {});
    } catch {
      return [];
    }
  }
  return chunkCache.get(country.chunk)[iso2] || [];
}

function fold(s) {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Accent-insensitive country search over name + continent + code.
export function searchInternationalCountries(countries, query) {
  const q = fold(query).trim();
  if (!q) return countries;
  return countries.filter(
    (c) => fold(c.name).includes(q) || fold(c.continent).includes(q) || c.iso2.toLowerCase() === q,
  );
}
