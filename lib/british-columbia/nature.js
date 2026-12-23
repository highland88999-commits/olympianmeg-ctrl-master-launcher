// lib/british-columbia/nature.js — BC Layer 9: parks, farms,
// forests, picnic benches, DATA ONLY (no scene wiring here).
//
// Held research geometry reused: geography.js carries 16 parks,
// 9 farm regions, 9 simplified forest zones and 23 picnic
// sites (12 researched exact table counts + 11 honest labelled
// estimate ranges). Park areas below are researched where a
// figure could be checked; sources disagree on several (legal
// area vs rounded area, marine area in/out), so areaHa is
// labelled approximate and null where unchecked — never a
// fake exact. The held 16 are a labelled sample: BC Parks'
// system is ~1,048 units / ~14.42M ha (June 2025 statistics:
// 628 Class A parks, 169 conservancies, 148 ecological
// reserves, 86 protected areas, 13 Class C, 2 Class B,
// 2 recreation areas), and Parks Canada runs 7 national park
// units in BC. Forest zones simplify BC's 16 BEC zones to the
// held 9; the full BEC list is named so the simplification is
// visible, not hidden.

import {
  BC_PARKS, BC_FARMS, BC_FOREST_ZONES, BC_PICNIC_SITES,
  forestZoneAt, forestZoneById,
} from './geography.js';

const freeze = (o) => Object.freeze(o);

// ---- Parks -------------------------------------------------------
// areaHa: approximate legal/land area. radiusM is derived
// (equal-area circle) for scene discs ONLY — a park is not a
// circle, and the label must say boundary simplified.
const PARK_META = {
  'Garibaldi Provincial Park': { areaHa: 188667, note: '2021 legal area ~188,667 ha; older 194,650 ha and rounded 195,000 ha figures still circulate' },
  'Strathcona Provincial Park': { areaHa: 245807, note: 'BC oldest provincial park (1911); rounded figures up to ~251,000 ha circulate' },
  'Wells Gray Provincial Park': { areaHa: 541500, note: 'Helmcken Falls park; ~538,500-541,500 ha depending on source vintage' },
  'Pacific Rim National Park Reserve': { areaHa: 51100, note: 'Long Beach / Broken Group / West Coast Trail units' },
  'Gwaii Haanas National Park Reserve': { areaHa: 147440, note: 'land area ~147,440 ha; marine conservation area adds ~3,500 km2 and is not in this figure' },
  'Gulf Islands National Park Reserve': { areaHa: 3600, note: 'scattered island parcels; approximate land area only' },
  'Yoho National Park': { areaHa: 131300, note: 'Takakkaw Falls, Emerald Lake, Spiral Tunnels' },
  'Kootenay National Park': { areaHa: 140600, note: 'Radium Hot Springs to Vermilion Pass' },
  'Glacier National Park (Rogers Pass)': { areaHa: 134900, note: 'Rogers Pass, Illecillewaet Glacier' },
  'Mount Revelstoke National Park': { areaHa: 26000, note: 'Meadows in the Sky summit road' },
  'Tweedsmuir Provincial Park': { areaHa: 989616, note: 'Tweedsmuir South is BC largest park unit at 989,616 ha; North unit adds more' },
  'Tatshenshini-Alsek Provincial Park': { areaHa: 958000, note: 'UNESCO Kluane/Wrangell-St Elias/Tatshenshini complex' },
  'Mount Robson Provincial Park': { areaHa: 224900, note: 'Mount Robson 3,954 m, Berg Lake' },
  'Kokanee Glacier Provincial Park': { areaHa: 32000, note: 'Selkirk glacier park above Kootenay Lake' },
  'E.C. Manning Provincial Park': { areaHa: 83700, note: 'Cascade Mountains, Lightning Lake' },
  'Golden Ears Provincial Park': { areaHa: 55500, note: 'Alouette Lake day-use beaches' },
};
export const BC_NATURE_PARKS = freeze(BC_PARKS.map((p) => {
  const meta = PARK_META[p.name] || { areaHa: null, note: '' };
  return freeze({
    name: p.name, lat: p.lat, lon: p.lon, kind: p.kind,
    areaHa: meta.areaHa, areaBasis: meta.areaHa ? 'researched-approximate' : 'unknown',
    radiusM: meta.areaHa ? Math.round(Math.sqrt((meta.areaHa * 10000) / Math.PI)) : null,
    boundaryBasis: 'simplified-disc-not-surveyed-boundary',
    note: meta.note,
  });
}));

// ---- Farms -------------------------------------------------------
// Province context (2021 Census of Agriculture): 15,841 farms,
// 2,285,729 ha total farmland, average farm 144.3 ha;
// Agricultural Land Reserve 4,612,870 ha (~4.9% of BC).
// Held 9 regions are farm-country anchors, not farm parcels.
export const BC_FARM_CONTEXT = freeze({
  censusYear: 2021, farms: 15841, farmlandHa: 2285729,
  averageFarmHa: 144.3, agriculturalLandReserveHa: 4612870,
  source: 'Statistics Canada Census of Agriculture 2021 via BC Agriculture in Brief 2021',
});
const FARM_META = {
  dairy: { palette: ['#7fae4c', '#a8c66c', '#5d8f3e'], fieldM: [220, 420], note: 'pasture + forage blocks, barns + silos' },
  orchard: { palette: ['#6b9e4a', '#8fbf5a', '#c9a86a'], fieldM: [120, 260], note: 'orchard / vineyard rows on valley benches' },
  grain: { palette: ['#d9b95c', '#b7a04a', '#8a9a4e'], fieldM: [600, 1200], note: 'Peace grain + canola, large quarter-section fields' },
  ranch: { palette: ['#a9a05e', '#8f9555', '#c2b280'], fieldM: [500, 1000], note: 'Cariboo / Thompson ranchland, hay meadows + range' },
  potato: { palette: ['#7d9b57', '#9db36a', '#6b8a4a'], fieldM: [180, 360], note: 'Pemberton seed potatoes' },
  mixed: { palette: ['#86a854', '#b0b96a', '#75924a'], fieldM: [240, 480], note: 'Bulkley mixed farms' },
};
export const BC_NATURE_FARMS = freeze(BC_FARMS.map((f) => freeze({
  name: f.name, lat: f.lat, lon: f.lon, crop: f.crop,
  ...(FARM_META[f.crop] || FARM_META.mixed),
  basis: 'farm-country-anchor-modelled-patchwork',
})));

// ---- Forests -----------------------------------------------------
// Held 9 zones, each with a tree spec for the scene. Tree
// heights are representative mature heights, labelled modelled.
const TREE_SPEC = {
  alpine: { species: ['alpine fir krummholz', 'mountain heather'], heightM: [1, 4], density: 'sparse' },
  subalpine: { species: ['Engelmann spruce', 'subalpine fir', 'mountain hemlock'], heightM: [18, 32], density: 'medium' },
  'garry-oak': { species: ['Garry oak', 'Douglas-fir', 'arbutus'], heightM: [10, 28], density: 'open' },
  rainforest: { species: ['western hemlock', 'western redcedar', 'Sitka spruce', 'amabilis fir'], heightM: [45, 75], density: 'dense' },
  'cedar-hemlock': { species: ['western redcedar', 'western hemlock', 'western larch'], heightM: [35, 60], density: 'dense' },
  ponderosa: { species: ['ponderosa pine', 'bunchgrass', 'big sagebrush'], heightM: [18, 35], density: 'open' },
  'interior-douglas-fir': { species: ['Douglas-fir', 'lodgepole pine'], heightM: [25, 45], density: 'medium' },
  'sub-boreal': { species: ['hybrid spruce', 'lodgepole pine', 'trembling aspen'], heightM: [20, 38], density: 'medium' },
  boreal: { species: ['white spruce', 'black spruce', 'lodgepole pine'], heightM: [12, 28], density: 'medium' },
};
export const BC_NATURE_FORESTS = freeze(BC_FOREST_ZONES.map((z) => freeze({
  id: z.id, name: z.name, trees: z.trees, lat: z.lat, lon: z.lon, tint: z.tint,
  ...(TREE_SPEC[z.id] || { species: [], heightM: [15, 30], density: 'medium' }),
  heightBasis: 'representative-mature-height-modelled',
})));
// BC has 16 BEC zones; held 9 simplify them. Named so the gap
// is honest: Bunchgrass, Coastal Douglas-fir (split out),
// Coastal Mountain-heather Alpine, Boreal Altai Fescue Alpine,
// Engelmann Spruce-Subalpine Fir, Interior Mountain-heather
// Alpine, Montane Spruce, Spruce-Willow-Birch and Ponderosa
// Pine / Bunchgrass splits are folded into the held zones.
export const BC_BEC_ZONE_COUNT = 16;

// ---- Picnic tables + benches ------------------------------------
// Researched table counts stay exact-or-range exactly as held.
// Benches: only Christina Lake carries a researched bench
// count (6). Everywhere else bench placement is a modelled
// scene spec (sittable benches by the tables), labelled
// modelled — the sign must never present it as a count of
// real benches. Bench dimensions are true metres.
export const BC_BENCH_SPEC = freeze({
  lengthM: 1.8, seatHeightM: 0.45, seatDepthM: 0.45, backHeightM: 0.85,
  picnicTable: freeze({ lengthM: 1.8, widthM: 1.5, heightM: 0.75, seats: 6 }),
  sittable: true,
  modelledBenchesPerTable: 0.5,
  basis: 'modelled-placement-except-researched-counts',
});
export const BC_NATURE_PICNIC = freeze(BC_PICNIC_SITES.map((s) => freeze({
  name: s.name, lat: s.lat, lon: s.lon,
  tables: s.tables, tablesMin: s.tablesMin, tablesMax: s.tablesMax,
  exact: s.exact, source: s.source, basis: s.basis, label: s.label,
  researchedBenches: s.benches > 0 ? s.benches : null,
  modelledBenches: Math.round(((s.tablesMin + s.tablesMax) / 2) * BC_BENCH_SPEC.modelledBenchesPerTable),
})));

const tablesMin = BC_NATURE_PICNIC.reduce((n, s) => n + s.tablesMin, 0);
const tablesMax = BC_NATURE_PICNIC.reduce((n, s) => n + s.tablesMax, 0);

export const BC_NATURE = freeze({
  layer: 9,
  parks: BC_NATURE_PARKS,
  farms: BC_NATURE_FARMS,
  farmContext: BC_FARM_CONTEXT,
  forests: BC_NATURE_FORESTS,
  forestZoneAt, forestZoneById,
  becZoneCount: BC_BEC_ZONE_COUNT,
  picnicSites: BC_NATURE_PICNIC,
  benchSpec: BC_BENCH_SPEC,
  summary: freeze({
    parks: BC_NATURE_PARKS.length,
    nationalParks: BC_NATURE_PARKS.filter((p) => p.kind === 'national').length,
    provincialParks: BC_NATURE_PARKS.filter((p) => p.kind === 'provincial').length,
    parksWithArea: BC_NATURE_PARKS.filter((p) => p.areaHa).length,
    heldParkAreaHa: BC_NATURE_PARKS.reduce((n, p) => n + (p.areaHa || 0), 0),
    bcParksSystemUnits: 1048,
    bcParksSystemHa: 14419474,
    farms: BC_NATURE_FARMS.length,
    forestZonesHeld: BC_NATURE_FORESTS.length,
    becZonesReal: BC_BEC_ZONE_COUNT,
    picnicSites: BC_NATURE_PICNIC.length,
    picnicExact: BC_NATURE_PICNIC.filter((s) => s.exact).length,
    picnicEstimate: BC_NATURE_PICNIC.filter((s) => !s.exact).length,
    tablesMin, tablesMax,
    researchedBenches: BC_NATURE_PICNIC.reduce((n, s) => n + (s.researchedBenches || 0), 0),
    modelledBenches: BC_NATURE_PICNIC.reduce((n, s) => n + s.modelledBenches, 0),
    basis: 'held parks/farms/zones/picnic counts + researched approximate park areas; boundaries simplified discs, bench placement modelled except Christina Lake 6',
  }),
});
