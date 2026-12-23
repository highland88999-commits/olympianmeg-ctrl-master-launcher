// lib/british-columbia/built.js — BC Layer 8: buildings +
// landmarks + addresses, DATA ONLY (no scene wiring here).
//
// Held research geometry is reused, never re-invented:
// geography.js carries 10 landmarks, 83 named streets in 12
// cities and 498 modelled address plaques (6 per street, odd
// west/north, even east/south). Those plaques are an honest
// scaled-mirror address pattern, NOT an AddressBC extract:
// AddressBC is member-contributed civic-address data and its
// bulk licence was not verified open in this pass, so no
// AddressBC point is copied. The lawful upgrade paths are
// named, not claimed: Statistics Canada Open Database of
// Buildings v2.0 (~4.4M footprints, 7 provinces + 1 territory,
// Open Government Licence - Canada) and Microsoft Canadian
// Building Footprints (1,359,628 BC polygons, ~301 MB GeoJSON,
// ODbL share-alike — a licence gate for Merlin, not a silent
// import). Until one is imported, town clusters are
// representative archetypes at true-metre scale, labelled
// modelled, and only the named landmarks/towers below carry
// researched heights.

import {
  BC_LANDMARKS, BC_PLACES, BC_STREETS, BC_STREET_CITIES,
  BC_ADDRESS_PLAQUES, streetsForCity,
} from './geography.js';

const freeze = (o) => Object.freeze(o);

// ---- Landmarks: held 10, enriched with researched heights ------
// heightM null = no trustworthy published height found in this
// pass; the scene must use a representative massing and label
// it modelled, never invent a figure. Disagreements are kept.
const LANDMARK_META = {
  'Canada Place Sails': { heightM: 81.5, address: '999 Canada Place, Vancouver', note: 'building 81.5 m; the five sails themselves rise ~27 m above the roof' },
  'BC Place Stadium': { heightM: null, address: '777 Pacific Boulevard, Vancouver', note: 'cable-supported roof on 36 masts; no single agreed height figure used here' },
  'Science World': { heightM: 47, address: '1455 Quebec Street, Vancouver', note: 'geodesic dome ~47 m high, Expo 86 legacy' },
  'Harbour Centre Lookout': { heightM: 147, address: '555 West Hastings Street, Vancouver', note: 'CTBUH architectural height 147 m; Lookout claims deck 168 m above street, roof listed 139.6 m — sources disagree, 147 m is the architectural figure' },
  'BC Parliament Buildings': { heightM: 50.3, address: '501 Belleville Street, Victoria', note: 'CTBUH 50.3 m; dome interior rises 30.5 m, Captain Vancouver statue ~39.6 m above main floor, facade ~150 m long' },
  'Empress Hotel': { heightM: null, address: '721 Government Street, Victoria', note: 'Fairmont Empress, opened 1908; no agreed height figure used here' },
  'Spirit of Sail (Kelowna)': { heightM: null, address: 'Waterfront Park, Kelowna', note: 'sail sculpture on the Okanagan lakefront' },
  'Mr. PG (Prince George)': { heightM: null, address: 'Highway 97 / Highway 16 junction, Prince George', note: 'mascot statue, rebuilt in stages since 1960' },
  'The Bastion (Nanaimo)': { heightM: null, address: 'Bastion Street, Nanaimo', note: '1853 Hudson\u2019s Bay Company bastion' },
  'Stanley Park': { heightM: null, address: 'Stanley Park, Vancouver', note: '405 ha urban rainforest park — nature layer carries the area, not a building height' },
};
export const BC_BUILT_LANDMARKS = freeze(BC_LANDMARKS.map((l) => {
  const meta = LANDMARK_META[l.name] || {};
  return freeze({
    name: l.name, lat: l.lat, lon: l.lon, kind: l.kind,
    heightM: meta.heightM ?? null,
    address: meta.address || '',
    note: meta.note || '',
    heightBasis: meta.heightM ? 'researched' : 'modelled-massing-only',
  });
}));

// ---- Tallest towers (researched, completed only) ----------------
// Under-construction/proposed towers are excluded on purpose:
// Sky Park Burnaby (230.1 m, under construction) and the
// proposed 315 m West Georgia supertall are named in evidence,
// never plotted as standing buildings.
export const BC_TALLEST_TOWERS = freeze([
  freeze({ name: 'Two Gilmore Place', city: 'Burnaby', lat: 49.265755, lon: -123.013847, heightM: 215.8, floors: 64, year: 2024, note: 'tallest completed building in BC' }),
  freeze({ name: 'Living Shangri-La', city: 'Vancouver', lat: 49.285671, lon: -123.123726, heightM: 200.9, floors: 62, year: 2009, address: '1128 West Georgia Street, Vancouver', note: 'tallest in the City of Vancouver; hotel rebranded Hyatt Vancouver Downtown Alberni in 2025' }),
  freeze({ name: 'Paradox Hotel Vancouver', city: 'Vancouver', lat: 49.286785, lon: -123.124023, heightM: 187.8, floors: 60, year: 2016, address: '1151 West Georgia Street, Vancouver', note: 'tied third tallest in BC' }),
  freeze({ name: 'Solo District - Altus', city: 'Burnaby', lat: 49.266029, lon: -123.003654, heightM: 187.8, floors: 49, year: 2017, note: 'tied third tallest in BC; tallest in Burnaby 2017-2024' }),
  freeze({ name: 'Harbour Centre', city: 'Vancouver', lat: 49.284, lon: -123.11, heightM: 147, floors: 28, year: 1977, address: '555 West Hastings Street, Vancouver', note: 'see landmark height disagreement note' }),
]);

// ---- Representative building archetypes (modelled) --------------
// True-metre footprints/heights for town clusters until a
// footprint extract is licensed and imported. A house is a
// house-sized house; a tier-5 downtown tower is not a house
// stretched. Counts per place are a density SPEC for the
// scene, not a building census.
export const BC_BUILDING_ARCHETYPES = freeze([
  freeze({ id: 'house', label: 'Detached house', widthM: 11, depthM: 13, heightM: 7, floors: 2 }),
  freeze({ id: 'townhouse', label: 'Townhouse row', widthM: 24, depthM: 12, heightM: 10, floors: 3 }),
  freeze({ id: 'lowrise', label: 'Low-rise apartment / main-street block', widthM: 32, depthM: 18, heightM: 14, floors: 4 }),
  freeze({ id: 'midrise', label: 'Mid-rise', widthM: 30, depthM: 30, heightM: 36, floors: 12 }),
  freeze({ id: 'tower', label: 'Residential / office tower', widthM: 34, depthM: 34, heightM: 96, floors: 32 }),
  freeze({ id: 'warehouse', label: 'Warehouse / big-box', widthM: 80, depthM: 55, heightM: 11, floors: 1 }),
  freeze({ id: 'barn', label: 'Farm barn', widthM: 18, depthM: 30, heightM: 10, floors: 1 }),
  freeze({ id: 'silo', label: 'Grain / feed silo', widthM: 7, depthM: 7, heightM: 22, floors: 1 }),
  freeze({ id: 'school', label: 'School', widthM: 70, depthM: 34, heightM: 10, floors: 2 }),
  freeze({ id: 'hospital', label: 'Hospital block', widthM: 90, depthM: 45, heightM: 28, floors: 7 }),
]);

// Cluster spec by held place tier (5 Vancouver ... 1 village).
// radiusM is the built-up disc the scene may fill; mix is the
// archetype share. Modelled density, never a census claim.
export const BC_CLUSTER_SPEC = freeze({
  5: freeze({ radiusM: 5200, buildings: 4200, maxHeightM: 201, mix: freeze({ tower: 0.16, midrise: 0.24, lowrise: 0.26, house: 0.26, warehouse: 0.08 }) }),
  4: freeze({ radiusM: 3800, buildings: 2400, maxHeightM: 120, mix: freeze({ tower: 0.08, midrise: 0.18, lowrise: 0.28, house: 0.38, warehouse: 0.08 }) }),
  3: freeze({ radiusM: 2600, buildings: 1300, maxHeightM: 72, mix: freeze({ midrise: 0.1, lowrise: 0.26, house: 0.54, warehouse: 0.1 }) }),
  2: freeze({ radiusM: 1600, buildings: 620, maxHeightM: 36, mix: freeze({ lowrise: 0.18, house: 0.7, warehouse: 0.12 }) }),
  1: freeze({ radiusM: 850, buildings: 220, maxHeightM: 18, mix: freeze({ lowrise: 0.08, house: 0.8, warehouse: 0.12 }) }),
});

export function bcClusterForPlace(place) {
  const spec = BC_CLUSTER_SPEC[place.tier] || BC_CLUSTER_SPEC[1];
  return freeze({ place: place.name, tier: place.tier, lat: place.lat, lon: place.lon, ...spec, basis: 'modelled-density-spec' });
}
export const BC_BUILDING_CLUSTERS = freeze(BC_PLACES.map(bcClusterForPlace));

// ---- Addresses ---------------------------------------------------
// Held plaques, re-exported with their honest basis. Odd/even
// law and the Ontario St / Carrall St Vancouver divide live in
// geography.js; this layer only summarises and looks up.
export const BC_ADDRESSES = freeze(BC_ADDRESS_PLAQUES.map((p) => freeze({
  city: p.city, street: p.street, number: p.number, side: p.side,
  address: `${p.address}, ${p.city}`,
  sideLabel: p.side < 0 ? 'odd side (west/north)' : 'even side (east/south)',
  basis: 'modelled-address-pattern',
})));
export const bcAddressesForCity = (city) => BC_ADDRESSES.filter((a) => a.city === city);
export function bcAddressLookup(query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  return BC_ADDRESSES.find((a) => a.address.toLowerCase() === q)
    || BC_BUILT_LANDMARKS.find((l) => l.address.toLowerCase() === q)
    || BC_TALLEST_TOWERS.find((t) => (t.address || '').toLowerCase() === q)
    || null;
}

// ---- Footprint upgrade ledger (named, not imported) -------------
export const BC_FOOTPRINT_SOURCES = freeze([
  freeze({ name: 'Statistics Canada Open Database of Buildings v2.0', licence: 'Open Government Licence - Canada', coverage: '~4.4M footprints, 7 provinces + 1 territory', status: 'not-imported', gate: 'check BC coverage share before promising province-wide footprints' }),
  freeze({ name: 'Microsoft Canadian Building Footprints', licence: 'ODbL (share-alike)', coverage: '1,359,628 BC polygons, ~301 MB GeoJSON', status: 'not-imported', gate: 'ODbL share-alike + size: Merlin licence call before import' }),
  freeze({ name: 'AddressBC (ICI Society / GeoBC)', licence: 'member-contributed, bulk terms unverified open', coverage: 'authoritative civic address points', status: 'not-imported', gate: 'verify bulk licence; do not scrape the geocoder' }),
]);

export const BC_BUILT = freeze({
  layer: 8,
  landmarks: BC_BUILT_LANDMARKS,
  tallestTowers: BC_TALLEST_TOWERS,
  archetypes: BC_BUILDING_ARCHETYPES,
  clusters: BC_BUILDING_CLUSTERS,
  clusterSpec: BC_CLUSTER_SPEC,
  streets: BC_STREETS,
  streetCities: BC_STREET_CITIES,
  streetsForCity,
  addresses: BC_ADDRESSES,
  addressesForCity: bcAddressesForCity,
  addressLookup: bcAddressLookup,
  footprintSources: BC_FOOTPRINT_SOURCES,
  summary: freeze({
    landmarks: BC_BUILT_LANDMARKS.length,
    landmarksWithResearchedHeight: BC_BUILT_LANDMARKS.filter((l) => l.heightM).length,
    tallestTowers: BC_TALLEST_TOWERS.length,
    tallestM: Math.max(...BC_TALLEST_TOWERS.map((t) => t.heightM)),
    archetypes: BC_BUILDING_ARCHETYPES.length,
    clusters: BC_BUILDING_CLUSTERS.length,
    modelledBuildings: BC_BUILDING_CLUSTERS.reduce((n, c) => n + c.buildings, 0),
    streets: BC_STREETS.length,
    streetCities: BC_STREET_CITIES.length,
    addressPlaques: BC_ADDRESSES.length,
    basis: 'held landmarks/streets/plaques + researched tower heights + modelled archetype density; no footprint extract imported',
  }),
});
