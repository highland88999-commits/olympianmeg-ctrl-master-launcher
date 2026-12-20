// lib/social-assistance/locations.js — Country → Province/State →
// City/Town cascade for Omega Social Assistance (Merlin, Dec 19 2026).
//
// One selectable country list for the whole world we could verify:
// Canada (federal + every province/territory), United States (federal
// + every state + DC), UK nations, Ireland, Australia states, New
// Zealand, 14 European countries with flagship programs, and 62 more
// countries with a verified official starting point. A country with no
// programs listed yet still shows its official starting point plainly —
// never an invented program, amount, or rule.
//
// Pure data + pure helpers, node-testable like data.js.
import { JURISDICTIONS, PROGRAMS } from './data.js';
import {
  CANADA_REGIONS,
  USA_REGIONS,
  OTHER_COUNTRIES,
  GLOBAL_STARTING_POINTS,
} from './world.js';

function jurisdiction(id) {
  return JURISDICTIONS.find((j) => j.id === id) || null;
}
function federalPrograms(id) {
  return PROGRAMS.filter((p) => p.jurisdiction === id)
    .map((p) => ({ ...p, level: 'country' }));
}
function regionPrograms(region) {
  return (region.programs || []).map((p) => ({ ...p, level: 'region', regionId: region.id }));
}

// Alberta was researched first and lives in data.js; fold it into the
// Canada region list in geographic order with the other provinces.
const alberta = jurisdiction('alberta');
const ALBERTA_REGION = {
  id: 'alberta', name: 'Alberta', code: 'AB', kind: 'province',
  startHere: alberta.startHere, startHereUrl: alberta.startHereUrl,
  programs: PROGRAMS.filter((p) => p.jurisdiction === 'alberta'),
};
const CANADA_REGION_ORDER = [
  'british-columbia', 'alberta', 'saskatchewan', 'manitoba', 'ontario',
  'quebec', 'new-brunswick', 'nova-scotia', 'prince-edward-island',
  'newfoundland-and-labrador', 'yukon', 'northwest-territories', 'nunavut',
];
const canadaRegions = CANADA_REGION_ORDER
  .map((id) => (id === 'alberta' ? ALBERTA_REGION : CANADA_REGIONS.find((r) => r.id === id)))
  .filter(Boolean);

const canadaFederal = jurisdiction('canada');
const usFederal = jurisdiction('united-states');

export const COUNTRIES = Object.freeze([
  {
    id: 'canada', name: 'Canada', code: 'CA',
    regionLabel: 'Province or territory',
    startHere: canadaFederal.startHere, startHereUrl: canadaFederal.startHereUrl,
    programs: federalPrograms('canada'), regions: canadaRegions,
  },
  {
    id: 'united-states', name: 'United States', code: 'US',
    regionLabel: 'State',
    startHere: usFederal.startHere, startHereUrl: usFederal.startHereUrl,
    programs: federalPrograms('united-states'), regions: USA_REGIONS,
  },
  ...OTHER_COUNTRIES.map((c) => ({
    ...c,
    regionLabel: c.id === 'united-kingdom' ? 'Nation'
      : c.id === 'australia' ? 'State or territory' : 'Region',
    programs: (c.programs || []).map((p) => ({ ...p, level: 'country' })),
  })),
  ...GLOBAL_STARTING_POINTS.map((g) => ({
    id: g.id, name: g.name, code: g.code, regionLabel: 'Region',
    startHere: `Official starting point: ${g.body}. Programs for ${g.name} are not listed here yet — start at the official page.`,
    startHereUrl: g.url, programs: [], regions: [], startingPointOnly: true,
  })),
].sort((a, b) => {
  // Canada and the United States first (researched deepest), then A–Z.
  const rank = (c) => (c.id === 'canada' ? 0 : c.id === 'united-states' ? 1 : 2);
  return rank(a) - rank(b) || a.name.localeCompare(b.name);
}));

// Curated city/town suggestions per region (capitals + major places).
// Free text is always accepted — this list only helps people pick.
// City-level programs join the same way regions did: a program entry
// with `city` set; until then the page says so plainly.
export const CITIES = Object.freeze({
  'british-columbia': ['Vancouver', 'Victoria', 'Surrey', 'Kelowna', 'Prince George'],
  alberta: ['Edmonton', 'Calgary', 'Red Deer', 'Lethbridge', 'Fort McMurray', 'Redwater'],
  saskatchewan: ['Regina', 'Saskatoon', 'Prince Albert', 'Moose Jaw'],
  manitoba: ['Winnipeg', 'Brandon', 'Steinbach', 'Thompson'],
  ontario: ['Toronto', 'Ottawa', 'Hamilton', 'London', 'Kingston', 'Thunder Bay'],
  quebec: ['Montreal', 'Quebec City', 'Laval', 'Gatineau', 'Sherbrooke'],
  'new-brunswick': ['Fredericton', 'Moncton', 'Saint John', 'Dieppe'],
  'nova-scotia': ['Halifax', 'Sydney', 'Truro', 'New Glasgow'],
  'prince-edward-island': ['Charlottetown', 'Summerside', 'Stratford'],
  'newfoundland-and-labrador': ["St. John's", 'Mount Pearl', 'Corner Brook', 'Happy Valley-Goose Bay'],
  yukon: ['Whitehorse', 'Dawson City', 'Watson Lake'],
  'northwest-territories': ['Yellowknife', 'Hay River', 'Inuvik'],
  nunavut: ['Iqaluit', 'Rankin Inlet', 'Arviat'],
  california: ['Los Angeles', 'San Francisco', 'San Diego', 'Sacramento', 'Fresno'],
  texas: ['Houston', 'Dallas', 'Austin', 'San Antonio', 'El Paso'],
  florida: ['Miami', 'Orlando', 'Tampa', 'Jacksonville', 'Tallahassee'],
  'new-york': ['New York City', 'Buffalo', 'Rochester', 'Albany', 'Syracuse'],
  england: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Liverpool'],
  scotland: ['Edinburgh', 'Glasgow', 'Aberdeen', 'Dundee', 'Inverness'],
  wales: ['Cardiff', 'Swansea', 'Newport', 'Wrexham'],
  'northern-ireland': ['Belfast', 'Derry', 'Lisburn', 'Newry'],
  'new-south-wales': ['Sydney', 'Newcastle', 'Wollongong', 'Central Coast'],
  victoria: ['Melbourne', 'Geelong', 'Ballarat', 'Bendigo'],
  queensland: ['Brisbane', 'Gold Coast', 'Cairns', 'Townsville', 'Toowoomba'],
  'western-australia': ['Perth', 'Fremantle', 'Bunbury', 'Broome'],
  'south-australia': ['Adelaide', 'Mount Gambier', 'Whyalla'],
  tasmania: ['Hobart', 'Launceston', 'Devonport'],
});

export function countryById(id) {
  return COUNTRIES.find((c) => c.id === id) || null;
}
export function regionsFor(countryId) {
  return countryById(countryId)?.regions || [];
}
export function regionById(countryId, regionId) {
  return regionsFor(countryId).find((r) => r.id === regionId) || null;
}
export function citiesFor(regionId) {
  return CITIES[regionId] || [];
}

// Every program that applies at a place: country-wide first, then the
// province/state/nation, then city programs if any are ever listed.
// `city` is free text; it only filters programs that name that city.
export function programsForLocation(countryId, regionId = null, city = '', categoryId = null) {
  const country = countryById(countryId);
  if (!country) return [];
  const region = regionId ? regionById(countryId, regionId) : null;
  const wantedCity = String(city || '').trim().toLowerCase();
  let all = [...country.programs, ...(region ? regionPrograms(region) : [])];
  all = all.filter((p) => !p.city || (wantedCity && p.city.toLowerCase() === wantedCity));
  if (categoryId) all = all.filter((p) => p.category === categoryId);
  return all;
}

export function locationCounts(countryId, regionId = null, city = '') {
  const all = programsForLocation(countryId, regionId, city);
  const byCategory = {};
  for (const p of all) byCategory[p.category] = (byCategory[p.category] || 0) + 1;
  return { total: all.length, byCategory };
}

export function searchPrograms(list, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return list;
  return list.filter((p) => [p.name, p.what, p.who, p.source]
    .some((s) => String(s || '').toLowerCase().includes(q)));
}

export const TOTAL_PROGRAMS = COUNTRIES.reduce(
  (n, c) => n + c.programs.length
    + c.regions.reduce((m, r) => m + (r.programs || []).length, 0),
  0,
);
export const TOTAL_COUNTRIES = COUNTRIES.length;
export const TOTAL_REGIONS = COUNTRIES.reduce((n, c) => n + c.regions.length, 0);
