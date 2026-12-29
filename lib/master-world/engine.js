// lib/master-world/engine.js — data-driven country layer engine
// (Merlin Dec 26 2026, "keep going until done": Americas batch 1).
// A continent layer is DATA, not code: public/master-world/
// <layer>.json (generated from Natural Earth admin-0/admin-1
// public-domain outlines + GeoNames register counts + Wikimedia
// Commons flags licence-checked per file) is lazy-fetched by the
// view and handed to these pure functions. Later continents ship
// a new JSON + flags; this engine does not change.
//
// Country record: { iso2, name, slug, continent, subregion,
//   capital, lat, lon, bounds, accent, wrap{outer,inner,...},
//   registerCount, flag|null, flagStatus, outlines, admin1[] }
// Admin1 record: { name, slug, code, type, lat, lon, bounds,
//   registerCount|null, flag|null, flagStatus, outlines,
//   route?, spawn? } — route/spawn only on built true-size
// region worlds (Mexico batch 1, Dec 27 2026: Baja California,
// Baja California Sur, Sonora); ENTER never opens a dead world.
// flag=null is an honest gap: the region wears its country's tint
// + label in-world, never a faked flag. Antarctica is not a
// country and has NO admin1: its record carries stations[]
// (real GeoNames research stations/bases) instead — never fake
// regions. Dec 28 2026 Antarctica finish: the AQ continent unit
// itself is built true-size, so its country record carries
// route/spawn (ENTER, spawn McMurdo Station) with claims frozen
// under the Antarctic Treaty named, never drawn as sovereignty.

export const normalizeSearch = (s) => String(s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function pointInOutline(lat, lon, outline) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [lati, loni] = outline[i];
    const [latj, lonj] = outline[j];
    if ((loni > lon) !== (lonj > lon)
      && lat < ((latj - lati) * (lon - loni)) / (lonj - loni) + lati) inside = !inside;
  }
  return inside;
}

const inBounds = (b, lat, lon) => b
  && lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax;

/** Smallest-area country whose outline holds the point (island
 *  territories inside a neighbour's bounds still win their tap). */
export function countryAt(countries, lat, lon) {
  let best = null; let bestArea = Infinity;
  for (const c of countries || []) {
    if (!inBounds(c.bounds, lat, lon)) continue;
    if (!c.outlines.some((o) => pointInOutline(lat, lon, o))) continue;
    const area = (c.bounds.latMax - c.bounds.latMin)
      * (c.bounds.lonMax - c.bounds.lonMin);
    if (area < bestArea) { best = c; bestArea = area; }
  }
  return best;
}

export function admin1At(country, lat, lon) {
  if (!country) return null;
  let best = null; let bestArea = Infinity;
  for (const a of country.admin1 || []) {
    if (!inBounds(a.bounds, lat, lon)) continue;
    if (!a.outlines.some((o) => pointInOutline(lat, lon, o))) continue;
    const area = (a.bounds.latMax - a.bounds.latMin)
      * (a.bounds.lonMax - a.bounds.lonMin);
    if (area < bestArea) { best = a; bestArea = area; }
  }
  return best;
}

/** Framing span (degrees of longitude) that fits a bounds box. */
export function spanForBounds(bounds, min = 2.5, max = 150) {
  if (!bounds) return 60;
  const w = bounds.lonMax - bounds.lonMin;
  const h = bounds.latMax - bounds.latMin;
  return Math.max(min, Math.min(max, Math.max(w * 1.3, h * 1.05)));
}

export const centreOfBounds = (bounds) => ({
  lat: (bounds.latMin + bounds.latMax) / 2,
  lon: (bounds.lonMin + bounds.lonMax) / 2,
});

/** Search entries for one data layer: every country + admin1,
 *  accent-insensitive, honest empty on no match. */
export function layerSearchEntries(countries) {
  const entries = [];
  for (const c of countries || []) {
    entries.push({
      kind: 'country', name: c.name, slug: c.slug, iso2: c.iso2,
      flag: c.flag, lat: c.lat, lon: c.lon,
      spanLon: spanForBounds(c.bounds),
      detail: c.route
        ? `True-size world built · ENTER · spawn ${c.spawn} · ${c.registerCount.toLocaleString()} registered places${c.stations && c.stations.length ? ` · ${c.stations.length} research stations named, not a country` : ''}`
        : c.stations && c.stations.length
          ? `Not a country — open for ${c.stations.length} research stations`
          : c.admin1 && c.admin1.length
            ? `One flag per country — open for ${c.admin1.length} region flags`
            : 'One flag per country',
      route: c.route || null,
      terms: `${c.name} ${c.aliases || ''} ${c.iso2} ${c.capital || ''} ${c.spawn || ''} ${c.subregion || ''} country`,
    });
    for (const a of c.admin1 || []) {
      entries.push({
        kind: 'admin1', name: a.name, slug: `${c.iso2.toLowerCase()}-${a.slug}`,
        iso2: c.iso2, adminSlug: a.slug, countryName: c.name,
        flag: a.flag || c.flag, lat: a.lat, lon: a.lon,
        spanLon: Math.max(spanForBounds(a.bounds, 4, 60),
          Math.min(40, spanForBounds(c.bounds) * 0.8)),
        detail: a.route
          ? `True-size world built · ENTER · spawn ${a.spawn} · ${a.registerCount.toLocaleString()} registered places`
          : `${a.type} of ${c.name}${a.flag
            ? ' · wearing its actual flag'
            : ' · no verified flag yet — country tint + label'}${
            a.registerCount != null
              ? ` · ${a.registerCount.toLocaleString()} registered places` : ''}`,
        route: a.route || null,
        terms: `${a.name} ${a.aliases || ''} ${a.code || ''} ${c.name} ${a.type} ${a.spawn || ''}`,
      });
    }
    for (const s of c.stations || []) {
      entries.push({
        kind: 'station', name: s.name, slug: `${c.iso2.toLowerCase()}-${s.slug}`,
        iso2: c.iso2, stationSlug: s.slug, countryName: c.name,
        flag: c.flag, lat: s.lat, lon: s.lon, spanLon: 120,
        detail: `Research station/base in ${c.name} (not a country) at its true place${c.route ? ` · ENTER ${c.name} world · spawn ${c.spawn}` : ''}`,
        route: c.route || null,
        terms: `${s.name} ${c.name} research station base antarctica`,
      });
    }
  }
  return entries;
}

export function scoreEntry(entry, q) {
  const name = normalizeSearch(entry.name);
  const terms = normalizeSearch(entry.terms);
  return name === q ? 0
    : name.startsWith(q) ? 1
    : name.includes(q) ? 2
    : terms.split(' ').some((w) => w.startsWith(q)) ? 3
    : terms.includes(q) ? 4 : -1;
}

export function searchEntries(entries, query, limit = 8) {
  const q = normalizeSearch(query);
  if (!q) return [];
  return entries
    .map((e) => ({ e, score: scoreEntry(e, q) }))
    .filter((r) => r.score >= 0)
    .sort((a, b) => a.score - b.score || a.e.name.localeCompare(b.e.name))
    .slice(0, limit)
    .map((r) => r.e);
}

/** Honest flag-gap summary for a layer (named, never hidden). */
export function flagGaps(countries) {
  const gaps = [];
  for (const c of countries || []) {
    if (!c.flag) gaps.push({ country: c.name, name: c.name, status: c.flagStatus });
    for (const a of c.admin1 || []) {
      if (!a.flag) gaps.push({ country: c.name, name: a.name, status: a.flagStatus });
    }
  }
  return gaps;
}
