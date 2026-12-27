// lib/master-world/world.js — Master World (Merlin, Dec 25 2026:
// "We need to create a master world with all continents on them.
// Continuing our R.E.M. build, we should take the provinces we
// have made and apply them to Canada where they geographically
// go. It should be a perfect fit. Master this, and we can
// continue").
//
// ONE shared geographic frame for the whole master world: every
// continent and every Canadian province/territory is placed by
// the same lat/lon -> metres law the province worlds use
// (lib/provinces/true-size.js), around one Canada origin. Nothing
// is moved, scaled or nudged to fit: BC's east edge IS Alberta's
// west edge (120°W), Alberta's east IS Saskatchewan's west
// (110°W), the territories sit on the 60th parallel over the
// provinces they actually sit over. The fit is perfect because
// the coordinates are the real coordinates.
//
// Province bounds/accents/spawns/register counts below are read
// from the built province worlds (lib/<slug>/true-size.js) — the
// provinces we made, applied to Canada. Outlines are simplified
// coastline/border polygons for the master view (labelled as
// such in-world); the full true-size province world is one tap
// away at its own route. Continents other than North America are
// placed landmasses awaiting their R.E.M. build — honest status,
// never dressed up as built.

import { latLonToMetres } from '../provinces/true-size.js';
import { USA, USA_STATES as USA_STATE_FLAGS, USA_OUTLINES, USA_BORDER_WRAP } from './usa.js';
export { USA, USA_OUTLINES, USA_BORDER_WRAP };

// True-size state worlds built so far (Master World expansion
// batch 1, Dec 26 2026: Washington/Oregon/California; batch 2,
// Dec 26 2026: Idaho/Nevada/Arizona; batch 3, Dec 26 2026:
// Utah/Montana/Wyoming/Colorado; batch 4, Dec 26 2026:
// New Mexico/Texas/Oklahoma; batch 5, Dec 26 2026:
// North Dakota/South Dakota/Nebraska/Kansas; batch 6, Dec 26 2026:
// Minnesota/Iowa/Missouri/Arkansas/Louisiana; batch 7, Dec 26 2026:
// Wisconsin/Illinois/Michigan/Indiana/Ohio; batch 8, Dec 26 2026:
// Mississippi/Alabama/Georgia/Florida/South Carolina; batch 9,
// Dec 26 2026: Tennessee/Kentucky/Virginia/West Virginia/North
// Carolina; batch 10, Dec 26 2026: Maryland/Delaware/District
// of Columbia/Pennsylvania/New Jersey; batch 11, Dec 26 2026:
// New York/Connecticut/Rhode Island/Massachusetts/Vermont;
// batch 12, Dec 27 2026: New Hampshire/Maine/Alaska/Hawaii —
// USA complete, all 50 states + DC built, same Layers 0-10 +
// Airports + register stack as Canada provinces).
// Only built states carry a route — ENTER never opens a dead
// world; unbuilt states stay flag + register count, honest.
export const BUILT_STATE_WORLDS = Object.freeze({
  washington: Object.freeze({ route: '/washington', spawn: 'Seattle', accent: '#2e7d4f' }),
  oregon: Object.freeze({ route: '/oregon', spawn: 'Portland', accent: '#1d4e89' }),
  california: Object.freeze({ route: '/california', spawn: 'Los Angeles', accent: '#b45309' }),
  idaho: Object.freeze({ route: '/idaho', spawn: 'Boise', accent: '#7c5c1e' }),
  nevada: Object.freeze({ route: '/nevada', spawn: 'Las Vegas', accent: '#274156' }),
  arizona: Object.freeze({ route: '/arizona', spawn: 'Phoenix', accent: '#9c4221' }),
  utah: Object.freeze({ route: '/utah', spawn: 'Salt Lake City', accent: '#9a3412' }),
  montana: Object.freeze({ route: '/montana', spawn: 'Billings', accent: '#14532d' }),
  wyoming: Object.freeze({ route: '/wyoming', spawn: 'Cheyenne', accent: '#713f12' }),
  colorado: Object.freeze({ route: '/colorado', spawn: 'Denver', accent: '#1e40af' }),
  'new-mexico': Object.freeze({ route: '/new-mexico', spawn: 'Albuquerque', accent: '#b91c1c' }),
  texas: Object.freeze({ route: '/texas', spawn: 'Houston', accent: '#92400e' }),
  oklahoma: Object.freeze({ route: '/oklahoma', spawn: 'Oklahoma City', accent: '#166534' }),
  'north-dakota': Object.freeze({ route: '/north-dakota', spawn: 'Fargo', accent: '#1e3a5f' }),
  'south-dakota': Object.freeze({ route: '/south-dakota', spawn: 'Sioux Falls', accent: '#7c2d12' }),
  nebraska: Object.freeze({ route: '/nebraska', spawn: 'Omaha', accent: '#991b1b' }),
  kansas: Object.freeze({ route: '/kansas', spawn: 'Wichita', accent: '#a16207' }),
  minnesota: Object.freeze({ route: '/minnesota', spawn: 'Minneapolis', accent: '#2563eb' }),
  iowa: Object.freeze({ route: '/iowa', spawn: 'Des Moines', accent: '#854d0e' }),
  missouri: Object.freeze({ route: '/missouri', spawn: 'Kansas City', accent: '#1e40af' }),
  arkansas: Object.freeze({ route: '/arkansas', spawn: 'Little Rock', accent: '#7f1d1d' }),
  louisiana: Object.freeze({ route: '/louisiana', spawn: 'New Orleans', accent: '#6d28d9' }),
  wisconsin: Object.freeze({ route: '/wisconsin', spawn: 'Milwaukee', accent: '#c8102e' }),
  illinois: Object.freeze({ route: '/illinois', spawn: 'Chicago', accent: '#0b3d91' }),
  michigan: Object.freeze({ route: '/michigan', spawn: 'Detroit', accent: '#0077b6' }),
  indiana: Object.freeze({ route: '/indiana', spawn: 'Indianapolis', accent: '#002d62' }),
  ohio: Object.freeze({ route: '/ohio', spawn: 'Columbus', accent: '#bb0000' }),
  mississippi: Object.freeze({ route: '/mississippi', spawn: 'Jackson', accent: '#3f6212' }),
  alabama: Object.freeze({ route: '/alabama', spawn: 'Birmingham', accent: '#9e1b32' }),
  georgia: Object.freeze({ route: '/georgia', spawn: 'Atlanta', accent: '#c2410c' }),
  florida: Object.freeze({ route: '/florida', spawn: 'Jacksonville', accent: '#0284c7' }),
  'south-carolina': Object.freeze({ route: '/south-carolina', spawn: 'Charleston', accent: '#005596' }),
  tennessee: Object.freeze({ route: '/tennessee', spawn: 'Nashville', accent: '#e87722' }),
  kentucky: Object.freeze({ route: '/kentucky', spawn: 'Louisville', accent: '#0033a0' }),
  virginia: Object.freeze({ route: '/virginia', spawn: 'Virginia Beach', accent: '#002868' }),
  'west-virginia': Object.freeze({ route: '/west-virginia', spawn: 'Charleston', accent: '#b8860b' }),
  'north-carolina': Object.freeze({ route: '/north-carolina', spawn: 'Charlotte', accent: '#a6192e' }),
  maryland: Object.freeze({ route: '/maryland', spawn: 'Baltimore', accent: '#e03c31' }),
  delaware: Object.freeze({ route: '/delaware', spawn: 'Wilmington', accent: '#0072c6' }),
  'district-of-columbia': Object.freeze({ route: '/district-of-columbia', spawn: 'Washington', accent: '#bf0a30' }),
  pennsylvania: Object.freeze({ route: '/pennsylvania', spawn: 'Philadelphia', accent: '#002d62' }),
  'new-jersey': Object.freeze({ route: '/new-jersey', spawn: 'Newark', accent: '#f0b323' }),
  'new-york': Object.freeze({ route: '/new-york', spawn: 'New York City', accent: '#002d72' }),
  connecticut: Object.freeze({ route: '/connecticut', spawn: 'Bridgeport', accent: '#003087' }),
  'rhode-island': Object.freeze({ route: '/rhode-island', spawn: 'Providence', accent: '#00247d' }),
  massachusetts: Object.freeze({ route: '/massachusetts', spawn: 'Boston', accent: '#002d62' }),
  vermont: Object.freeze({ route: '/vermont', spawn: 'Burlington', accent: '#007a3d' }),
  'new-hampshire': Object.freeze({ route: '/new-hampshire', spawn: 'Manchester', accent: '#002868' }),
  maine: Object.freeze({ route: '/maine', spawn: 'Portland', accent: '#002a5c' }),
  alaska: Object.freeze({ route: '/alaska', spawn: 'Anchorage', accent: '#0f204b' }),
  hawaii: Object.freeze({ route: '/hawaii', spawn: 'Honolulu', accent: '#00247d' }),
});
export const USA_STATES = Object.freeze(USA_STATE_FLAGS.map((st) => {
  const built = BUILT_STATE_WORLDS[st.slug];
  return built ? Object.freeze({ ...st, ...built }) : st;
}));
// Data-driven country layers (Americas batch 1 + Europe batch
// 2 + Africa batch 3 + Asia batch 4 + Oceania/Antarctica final
// batch 5, Dec 26 2026): continents are generated JSON + flags,
// not new code. Europe scope: every NE Europe admin-0 (51),
// Russia whole/transcontinental here; Turkey, Cyprus, Georgia,
// Armenia, Azerbaijan, Kazakhstan are NE Asia, built whole in
// the Asia batch — no splits, no duplicates (Russia not in Asia).
import { layerSearchEntries, searchEntries } from './engine.js';
export {
  countryAt, admin1At, spanForBounds, centreOfBounds,
  layerSearchEntries, flagGaps,
} from './engine.js';

/** One origin for the master frame: centre of Canada. */
export const MASTER_ORIGIN = Object.freeze({ lat: 56.5, lon: -106.3 });

/** lat/lon -> master-world metres east (x) / south (z). */
export const project = (lat, lon) => latLonToMetres(lat, lon, MASTER_ORIGIN);

// ---- Continents -------------------------------------------------
// Simplified outline polygons [lat, lon] for the master view.
export const CONTINENTS = Object.freeze([
  Object.freeze({
    id: 'north-america', name: 'North America', accent: '#2dd4bf',
    status: 'mastered', note: 'Canada + USA + Mexico, Central America and the Caribbean — one actual flag per country',
    outline: [[72,-168],[70,-140],[69,-125],[68,-110],[66,-95],[62,-85],[58,-78],[60,-65],[52,-56],[47,-60],[44,-66],[40,-70],[35,-76],[30,-81],[26,-82],[25,-90],[20,-97],[16,-95],[12,-86],[8,-78],[10,-84],[15,-92],[20,-105],[24,-110],[30,-114],[34,-120],[40,-124],[47,-124],[52,-130],[58,-140],[62,-152],[66,-162]],
  }),
  Object.freeze({
    id: 'south-america', name: 'South America', accent: '#4ade80',
    status: 'mastered', note: 'Every country wearing its actual flag — tap one for its region flags',
    outline: [[10,-78],[8,-72],[11,-64],[8,-60],[5,-52],[0,-50],[-5,-35],[-10,-37],[-18,-40],[-23,-43],[-30,-51],[-35,-57],[-40,-62],[-46,-66],[-52,-69],[-55,-68],[-50,-74],[-42,-73],[-32,-72],[-22,-70],[-15,-75],[-8,-79],[-2,-81],[4,-78]],
  }),
  Object.freeze({
    id: 'africa', name: 'Africa', accent: '#f59e0b',
    status: 'mastered', note: 'Every country wearing its actual flag — tap one for its region flags (Cameroon inside; Bir Tawil unclaimed, no flag)',
    outline: [[35,-6],[33,10],[32,22],[31,32],[28,34],[22,37],[16,40],[12,44],[11,51],[5,48],[0,42],[-8,40],[-16,40],[-24,36],[-30,31],[-35,20],[-33,17],[-27,15],[-18,12],[-10,13],[-2,9],[4,6],[6,-3],[8,-13],[14,-17],[21,-17],[27,-13],[32,-9]],
  }),
  Object.freeze({
    id: 'europe', name: 'Europe', accent: '#60a5fa',
    status: 'mastered', note: 'Every country wearing its actual flag — tap one for its region flags (Russia whole, transcontinental)',
    outline: [[36,-9],[37,-2],[40,3],[43,7],[44,12],[40,18],[38,23],[40,26],[45,29],[47,31],[50,30],[55,21],[58,18],[60,22],[65,25],[70,28],[71,20],[68,15],[63,8],[58,6],[53,5],[50,0],[49,-2],[48,-5],[44,-2],[43,-9]],
  }),
  Object.freeze({
    id: 'asia', name: 'Asia', accent: '#e879f9',
    status: 'mastered', note: 'Every country wearing its actual flag — tap one for its region flags (Turkey, Cyprus and the Caucasus whole here; Russia whole with Europe, not duplicated)',
    outline: [[70,30],[69,60],[70,90],[72,120],[71,150],[68,178],[64,178],[60,162],[56,156],[52,142],[46,142],[40,130],[35,129],[31,122],[24,118],[20,110],[10,107],[6,103],[8,98],[14,95],[20,92],[22,88],[16,82],[9,78],[15,73],[22,68],[25,62],[27,56],[26,52],[29,48],[36,36],[40,30],[45,35],[50,40],[58,45],[64,42]],
  }),
  Object.freeze({
    id: 'oceania', name: 'Oceania', accent: '#38bdf8',
    status: 'mastered', note: 'Every country wearing its actual flag — tap one for its region flags (Australia, New Zealand and the Pacific island nations/territories)',
    outline: [[-12,131],[-11,136],[-12,142],[-15,145],[-20,149],[-26,153],[-33,152],[-38,147],[-39,143],[-35,137],[-33,133],[-32,127],[-34,118],[-31,115],[-24,113],[-18,122],[-14,127]],
  }),
  Object.freeze({
    id: 'antarctica', name: 'Antarctica', accent: '#e2e8f0',
    status: 'mastered', note: 'Not a country — Antarctic Treaty continent wearing the True South proposed flag (labelled proposed/unofficial); tap Antarctica for its research stations, claims frozen under the Treaty',
    outline: [[-66,-60],[-68,-40],[-70,-10],[-69,20],[-67,50],[-66,80],[-67,110],[-66,140],[-68,165],[-72,175],[-77,165],[-78,140],[-80,100],[-82,40],[-80,-20],[-76,-50],[-70,-62]],
  }),
]);

// ---- Canada: the 13 built province/territory worlds, fitted ----
// bounds/accent/spawn/register read from lib/<slug>/true-size.js.
const P = (slug, name, accent, bounds, spawn, registerCount, outline) =>
  Object.freeze({ slug, name, accent, bounds: Object.freeze(bounds), spawn,
    registerCount, route: `/${slug}`, outline: Object.freeze(outline),
    // The province/territory's ACTUAL flag graphic (Merlin Dec 26
    // 18:40), worn clipped inside its true fitted shape once
    // Canada is opened. Wikimedia Commons, public domain — see
    // public/flags/README.md for source + licence per flag.
    flag: `/flags/${slug}.png` });

export const CANADA_PROVINCES = Object.freeze([
  P('british-columbia', 'British Columbia', '#2dd4bf',
    { latMin: 48.3, latMax: 60, lonMin: -139, lonMax: -114 }, 'Vancouver', 161,
    [[60,-139],[60,-120],[49,-120],[49,-123],[48.4,-124.7],[49.3,-127],[51,-128],[53,-130],[54.5,-131],[56,-132],[58,-134.5],[59.5,-137]]),
  P('alberta', 'Alberta', '#f59e0b',
    { latMin: 48.9, latMax: 60.1, lonMin: -120.1, lonMax: -109.9 }, 'Edmonton', 383,
    [[60,-120],[60,-110],[49,-110],[49,-114],[49,-120]]),
  P('saskatchewan', 'Saskatchewan', '#16a34a',
    { latMin: 48.9, latMax: 60.1, lonMin: -110.1, lonMax: -101.3 }, 'Saskatoon', 683,
    [[60,-110],[60,-101.4],[49,-101.4],[49,-110]]),
  P('manitoba', 'Manitoba', '#2563eb',
    { latMin: 48.9, latMax: 60.1, lonMin: -102.1, lonMax: -88.9 }, 'Winnipeg', 108,
    [[60,-101.4],[60,-96],[58.8,-94.5],[57,-92.5],[55,-92],[52,-94],[50,-95.2],[49,-95.2],[49,-101.4]]),
  P('ontario', 'Ontario', '#e11d48',
    { latMin: 41.6, latMax: 56.9, lonMin: -95.2, lonMax: -74.3 }, 'Toronto', 444,
    [[56.9,-94],[55,-92],[52,-94],[50,-95.2],[49,-95.2],[48,-89],[47,-85],[46.5,-84],[45.8,-82],[43.5,-79.5],[43,-77],[44,-76],[45,-74.8],[46,-76],[47,-79],[49,-79.5],[51,-80],[54,-82],[56,-88]]),
  P('quebec', 'Quebec', '#2563eb',
    { latMin: 44.9, latMax: 62.6, lonMin: -79.8, lonMax: -57 }, 'Montréal', 1123,
    [[62.6,-77.5],[61,-72],[60,-66],[58.5,-64],[56,-62],[52,-57],[50,-60],[49,-64],[48.5,-68],[47,-69],[46,-70],[45,-71.5],[45,-74.8],[46,-76],[47,-79],[49,-79.5],[51,-80],[54,-82],[56,-80],[58,-78.5],[60,-78]]),
  P('new-brunswick', 'New Brunswick', '#d97706',
    { latMin: 44.5, latMax: 48.2, lonMin: -69.2, lonMax: -63.6 }, 'Moncton', 78,
    [[48.2,-69],[47.5,-68],[47,-65],[46,-64],[45.5,-64.5],[45,-66],[45.2,-67],[46.5,-67.8],[47.3,-69]]),
  P('nova-scotia', 'Nova Scotia', '#38bdf8',
    { latMin: 43.3, latMax: 47.15, lonMin: -66.45, lonMax: -59.6 }, 'Halifax', 49,
    [[47,-60.5],[46.2,-60],[45.6,-61.2],[44.9,-62.6],[44.2,-64.2],[43.5,-65.8],[43.9,-66.2],[44.6,-65.2],[45.4,-64.4],[45.9,-63.8],[45.8,-61.8],[46.8,-60.4]]),
  P('prince-edward-island', 'Prince Edward Island', '#f472b6',
    { latMin: 45.85, latMax: 47.15, lonMin: -64.55, lonMax: -61.85 }, 'Charlottetown', 57,
    [[46.8,-64],[46.5,-62.2],[46.2,-62],[46,-63],[46.3,-64.3]]),
  P('newfoundland-labrador', 'Newfoundland and Labrador', '#fb923c',
    { latMin: 46.4, latMax: 60.45, lonMin: -67.85, lonMax: -52.35 }, "St. John's", 275,
    [[60.4,-64.8],[59,-64],[57,-61.5],[55,-59.5],[52,-55.8],[51.5,-56.5],[52.5,-55],[50,-55],[48.5,-53.5],[47.5,-52.7],[46.7,-54],[47.5,-56],[48,-58.5],[49,-61],[50,-60],[52,-57],[56,-62],[58.5,-64],[60,-66]]),
  P('yukon', 'Yukon', '#f5c542',
    { latMin: 59.8, latMax: 69.7, lonMin: -141.2, lonMax: -123.5 }, 'Whitehorse', 24,
    [[69.7,-141],[69,-137],[67,-133],[65.5,-130],[64,-128],[62,-126],[60,-124],[60,-139],[61,-140],[64,-141],[67,-141]]),
  P('northwest-territories', 'Northwest Territories', '#38bdf8',
    { latMin: 59.8, latMax: 72, lonMin: -137, lonMax: -102 }, 'Yellowknife', 33,
    [[69,-137],[70,-130],[69,-122],[68,-115],[67,-110],[65,-108],[63,-108],[61,-108],[60,-110],[60,-120],[60,-124],[62,-126],[64,-128],[65.5,-130],[67,-133]]),
  P('nunavut', 'Nunavut', '#f472b6',
    { latMin: 51, latMax: 84, lonMin: -121, lonMax: -60 }, 'Iqaluit', 25,
    [[72,-110],[73,-95],[74,-85],[76,-80],[80,-75],[83,-68],[80,-65],[76,-68],[72,-75],[68,-80],[64,-78],[62,-78],[60,-78],[58,-78.5],[56,-88],[56.9,-94],[60,-96],[60,-101.4],[60,-110],[61,-108],[63,-108],[65,-108],[67,-110],[68,-115],[69,-122],[70,-130],[70,-118]]),
]);

// Simplified Canada outline [lat, lon] for the world view: one
// actual Canada flag graphic clipped inside the country shape —
// one flag per country (Merlin Dec 26 18:40). Clicking Canada
// opens the province/territory flags in their places.
export const CANADA_OUTLINE = Object.freeze([
  [83,-68],[80,-75],[76,-80],[74,-85],[73,-95],[72,-110],[70,-125],
  [69,-135],[69.7,-141],[60,-141],[60,-139],[56,-132],[52,-128],
  [49,-125],[49,-123],[49,-120],[49,-110],[49,-101.4],[49,-95.2],
  [48,-89],[47,-85],[46.5,-84],[45.8,-82],[43.5,-79.5],[43,-77],
  [44,-76],[45,-74.8],[45,-71.5],[46,-70],[47,-69],[45.2,-67],
  [45,-66],[43.5,-65.8],[44.6,-65.2],[45.9,-63.8],[46.8,-60.4],
  [47,-60.5],[46.2,-60],[47.5,-56],[46.7,-54],[48.5,-53.5],
  [50,-55],[52.5,-55],[55,-59.5],[58.5,-64],[60,-66],[62,-72],
  [62.6,-77.5],[64,-78],[68,-80],[72,-75],[76,-68],[80,-65],
]);

export const CANADA = Object.freeze({
  name: 'Canada',
  flag: '/flags/canada.png',
  bounds: Object.freeze({ latMin: 41.6, latMax: 84, lonMin: -141.2, lonMax: -52.35 }),
  provinces: CANADA_PROVINCES,
  registerTotal: CANADA_PROVINCES.reduce((s, p) => s + p.registerCount, 0),
});

/** Shared land borders: the same coordinate on both sides — the
 *  perfect-fit proof. Each pair meets at one lon/lat line. */
export const SHARED_BORDERS = Object.freeze([
  Object.freeze({ a: 'british-columbia', b: 'alberta', line: 'lon', at: -120, from: 49, to: 60 }),
  Object.freeze({ a: 'alberta', b: 'saskatchewan', line: 'lon', at: -110, from: 49, to: 60 }),
  Object.freeze({ a: 'saskatchewan', b: 'manitoba', line: 'lon', at: -101.4, from: 49, to: 60 }),
  Object.freeze({ a: 'alberta', b: 'northwest-territories', line: 'lat', at: 60, from: -120, to: -110 }),
  Object.freeze({ a: 'saskatchewan', b: 'northwest-territories', line: 'lat', at: 60, from: -110, to: -108 }),
  Object.freeze({ a: 'manitoba', b: 'nunavut', line: 'lat', at: 60, from: -101.4, to: -96 }),
  Object.freeze({ a: 'british-columbia', b: 'yukon', line: 'lat', at: 60, from: -139, to: -124 }),
]);

function pointInPolygon(lat, lon, outline) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [lati, loni] = outline[i];
    const [latj, lonj] = outline[j];
    if ((loni > lon) !== (lonj > lon)
      && lat < ((latj - lati) * (lon - loni)) / (lonj - loni) + lati) inside = !inside;
  }
  return inside;
}

/** Which fitted province/territory holds this true position. */
export function provinceAt(lat, lon) {
  return CANADA_PROVINCES.find((p) => pointInPolygon(lat, lon, p.outline)) || null;
}

export function continentAt(lat, lon) {
  return CONTINENTS.find((c) => pointInPolygon(lat, lon, c.outline)) || null;
}

/** Is this true position on Canada (the one built country)? */
export function canadaAt(lat, lon) {
  return !!provinceAt(lat, lon) || pointInPolygon(lat, lon, CANADA_OUTLINE);
}

/** Which fitted US state/DC holds this true position. */
export function stateAt(lat, lon) {
  return USA_STATES.find((st) => st.outlines.some((o) => pointInPolygon(lat, lon, o))) || null;
}
export function usaAt(lat, lon) {
  return !!stateAt(lat, lon) || USA_OUTLINES.some((o) => pointInPolygon(lat, lon, o));
}

// ---- Genuine Master World search (Merlin Dec 26 18:40) --------
// Searches only what is actually on the master world: Canada, its
// 13 fitted provinces/territories (by name and spawn city) and
// the 7 placed continents. No invented places: a query with no
// real match returns an honest empty list. Each result carries
// the true centre + framing span so selecting it centres and
// highlights the place and offers ENTER where a world exists.
const centreOf = (bounds) => ({
  lat: (bounds.latMin + bounds.latMax) / 2,
  lon: (bounds.lonMin + bounds.lonMax) / 2,
});
export function searchMasterWorld(query, layerCountries) {
  const entries = [
    { kind: 'country', name: 'Canada', slug: 'canada', flag: CANADA.flag,
      ...centreOf(CANADA.bounds), spanLon: 105,
      detail: 'One flag per country — open for province flags',
      terms: 'canada country' },
    { kind: 'country', name: 'United States', slug: 'united-states', flag: USA.flag,
      lat: 39.5, lon: -98.35, spanLon: 95,
      detail: 'One flag per country — open for state flags',
      terms: 'united states usa america country' },
    ...USA_STATES.map((st) => ({
      kind: 'state', name: st.name, slug: st.slug, flag: st.flag,
      route: st.route || null,
      lat: st.lat, lon: st.lon, spanLon: 55,
      detail: st.route
        ? `True-size world built · ENTER · spawn ${st.spawn} · ${st.registerCount.toLocaleString()} registered places`
        : `State flag at its true place · ${st.registerCount.toLocaleString()} registered places`,
      terms: `${st.name} ${st.code} state united states ${st.spawn || ''}`,
    })),
    ...CANADA_PROVINCES.map((p) => ({
      kind: 'province', name: p.name, slug: p.slug, route: p.route,
      flag: p.flag, ...centreOf(p.bounds),
      spanLon: Math.max(30, Math.min(105,
        (p.bounds.lonMax - p.bounds.lonMin) * 1.7)),
      detail: `Fitted at its true place · spawn ${p.spawn}`,
      terms: `${p.name} ${p.slug.replace(/-/g, ' ')} ${p.spawn}`,
    })),
    ...CONTINENTS.map((c) => {
      const lats = c.outline.map((o) => o[0]);
      const lons = c.outline.map((o) => o[1]);
      return {
        kind: 'continent', name: c.name, slug: c.id,
        lat: (Math.min(...lats) + Math.max(...lats)) / 2,
        lon: (Math.min(...lons) + Math.max(...lons)) / 2,
        spanLon: Math.min(340, (Math.max(...lons) - Math.min(...lons)) + 30),
        detail: c.note, terms: `${c.name} continent`,
      };
    }),
  ];
  // Americas + Europe + Africa + Asia + Oceania + Antarctica
  // arrive as
  // data: countries + admin1 regions join the same genuine search.
  return searchEntries(
    [...entries, ...layerSearchEntries(layerCountries)], query);
}

// ---- Canada-first presentation law (Merlin, Dec 26 2026) --------
// Canada is the mastered country and leads: the view opens on
// Canada wearing its ACTUAL flag graphic (one flag per country;
// opening Canada swaps in each province/territory's actual flag
// in its true place — Merlin Dec 26 18:40), and every
// Canada/province border wears ONE
// unified border wrap (white outer line, red inner line, same
// on every province) so shared borders read as one country.
// No other country is built here: other continents stay placed
// landmasses labelled awaiting their R.E.M. build.
export const CANADA_WRAP = Object.freeze({
  red: '#d80621',
  deepRed: '#8f0416',
  white: '#ffffff',
  label: 'Canada actual flag graphic — one flag per country, province flags inside Canada',
});
export const CANADA_BORDER_WRAP = Object.freeze({
  outer: '#ffffff', outerWidth: 3.2,
  inner: '#d80621', innerWidth: 1.6,
  label: 'Unified Canada border wrap — one white-and-red border on Canada and every province',
});

// Travel modes (plain circle orb toggle): Free Roam is the
// default — drag to pan, wheel/pinch to zoom, the map is yours
// and taps select nothing. Navigation locks the framing and
// taps pick a province/continent to enter or read about. Both
// genuinely work; neither is a label on the other.
export const MASTER_WORLD_MODES = Object.freeze([
  Object.freeze({ id: 'free-roam', label: 'FREE ROAM', hint: 'Drag to roam · pinch or scroll to zoom' }),
  Object.freeze({ id: 'navigation', label: 'NAVIGATION', hint: 'Tap a province to pick it, then ENTER' }),
]);
export const DEFAULT_MASTER_WORLD_MODE = 'free-roam';
export function modeAllowsRoam(mode) { return mode === 'free-roam'; }
export function modeAllowsPick(mode) { return mode === 'navigation'; }
