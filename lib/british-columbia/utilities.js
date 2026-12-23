// lib/british-columbia/utilities.js — BC Layer 7 data module:
// power grid + dams + transmission + substations + drinking
// water / sewer + underground (caves, hydro/water bores, modelled
// pipes). DATA ONLY in this round: scene/page/true-size wiring is
// a later gated step and is NOT done here.
//
// Research-first evidence: LAYER7-BC-UTILITIES-EVIDENCE.md in the
// round folder. Honesty rules baked into every record:
//  - MW are published installed/expected capacity, never live
//    output. BC Hydro Quick Facts 2025/26 governs its 32 hydro
//    facilities (total BC Hydro capacity 13,446.7 MW incl.
//    thermal/diesel); older held geography.js MW (e.g. Shrum
//    2,730, Site C 1,100) are kept as mwHeld so the variance is
//    visible, not silently overwritten. Site C 1,230 MW is
//    BC Hydro's "expected capacity after final commissioning".
//  - Transmission geometry is MODELLED CORRIDOR between named
//    real anchors (dams/substations/towns), never surveyed
//    right-of-way, tower positions, or circuit routing. Voltages
//    and named endpoints are published; bends between anchors
//    are illustrative. BC Hydro: >18,000 km lines/submarine
//    cables, 292 substations, 69–500 kV, 22,000 steel towers +
//    100,000 wood poles; Quick Facts circuit-km 20,282 counts
//    parallel circuits separately, so it exceeds route km.
//  - Substations named in BC Hydro/BCUC/Columbia Power sources
//    plot at town/anchor approximations unless a published
//    coordinate is in the evidence ledger (Arnott, Vancouver
//    Island Terminal, Dunsmuir). placement says which. This is
//    a major-substation subset, NOT all 292 BC Hydro substations
//    and NOT FortisBC's full Southern Interior network.
//  - Water/sewer pipes are MODELLED placement between real
//    facilities/towns, labelled modelled on every record. No
//    municipal pipe inventory is copied here. Lawful future
//    extraction exists (City of Vancouver Open Government
//    Licence – Vancouver: ~39.9k sewer mains, ~68.2k water
//    distribution mains, types sanitary/storm/combined/force)
//    and BC Dams (Open Government Licence – BC, >1,900 regulated
//    dams, custom-download order) — both named as gates in the
//    evidence ledger, neither claimed as extracted.
//  - Outfalls are labelled honestly: treated effluent where
//    treated, primary-treated where primary, storm runoff
//    untreated, combined-sewer overflow risk in older areas.
//  - Caves/tunnels reuse held geography.js anchors verbatim.

import {
  BC_DAMS, BC_POWER_LINES, BC_WATER_SYSTEMS, BC_CAVES, BC_TUNNELS,
  BC_SUBSTATIONS, project,
} from './geography.js';

const freeze = (o) => Object.freeze(o);
const pt = (lat, lon) => freeze({ lat, lon, ...project(lat, lon) });

// Held research, re-exported so a future scene round has one
// import surface and the reconciliation below is testable.
export const BC_HELD_DAMS = BC_DAMS;
export const BC_HELD_POWER_LINES = BC_POWER_LINES;
export const BC_HELD_WATER_SYSTEMS = BC_WATER_SYSTEMS;
export const BC_HELD_CAVES = BC_CAVES;
export const BC_HELD_SUBSTATION_TOWNS = BC_SUBSTATIONS;

export const BC_UTILITY_SOURCES = freeze([
  freeze({ id: 'bc-hydro-transmission', label: 'BC Hydro — Transmission system (>18,000 km, 292 substations, 69–500 kV, interties)', url: 'https://www.bchydro.com/energy-in-bc/operations/transmission/transmission-system.html' }),
  freeze({ id: 'bc-hydro-quick-facts', label: 'BC Hydro Quick Facts 2025/26 (32 hydro facilities, MW by station, 13,446.7 MW total, 20,282 transmission circuit-km)', url: 'https://m.bchydro.com/content/dam/BCHydro/customer-portal/documents/corporate/accountability-reports/financial-reports/annual-reports/2025-2026-bc-hydro-quick-facts.pdf' }),
  freeze({ id: 'bc-dams-ogl', label: 'BC Dams — BC Data Catalogue, Open Government Licence – British Columbia (>1,900 regulated dams; custom download, not extracted here)', url: 'https://catalogue.data.gov.bc.ca/dataset/bc-dams' }),
  freeze({ id: 'bc-generating-list', label: 'List of generating stations in British Columbia (coordinates/dates cross-check; MW governed by operator sources)', url: 'https://en.wikipedia.org/wiki/List_of_generating_stations_in_British_Columbia' }),
  freeze({ id: 'ntl', label: 'BC Hydro — Northwest Transmission Line, 344 km 287 kV Skeena–Bob Quinn', url: 'https://www.bchydro.com/news/press_centre/news_releases/2014/new-transmission-line-ready-to-power-northwest-bc.html' }),
  freeze({ id: 'vi-links', label: 'Power lines connecting Vancouver Island with Canadian Mainland (500 kV Malaspina–Dunsmuir; 230/138 kV Arnott–Vancouver Island Terminal)', url: 'https://en.wikipedia.org/wiki/Power_lines_connecting_Vancouver_Island_with_Canadian_Mainland' }),
  freeze({ id: 'columbia-power', label: 'Columbia Power Corporation FY23-24 (Arrow Lakes 185 MW, Brilliant Expansion 120 MW, Waneta Expansion 340 MW)', url: 'https://www2.gov.bc.ca/assets/gov/british-columbians-our-governments/government-finances/public-accounts/2023-24/sup-e/columbia-power-corporation-fs-2023-24.pdf' }),
  freeze({ id: 'metro-drinking', label: 'Metro Vancouver — Regional Drinking Water System (Capilano/Seymour/Coquitlam, 520+ km mains 0.35–3 m, 1.8 + ~0.38 billion L/day treatment)', url: 'https://metrovancouver.org/services/water/regional-drinking-water-system' }),
  freeze({ id: 'metro-wastewater', label: 'Metro Vancouver — Wastewater Treatment Plants and Processes (5 plants, primary vs secondary, tertiary upgrades)', url: 'https://metrovancouver.org/services/liquid-waste/wastewater-treatment-plants-and-processes' }),
  freeze({ id: 'crd-mcloughlin', label: 'CRD McLoughlin Point WWTP (108 ML/day tertiary, ~2 km marine outfall ~60 m deep)', url: 'https://www.seaterraprogram.ca/' }),
  freeze({ id: 'vancouver-sewer-open-data', label: 'City of Vancouver Open Data — Sewer mains (OGL-Vancouver; future lawful extraction gate, not copied here)', url: 'https://opendata.vancouver.ca/explore/assets/sewer-mains/' }),
]);

export const BC_VOLTAGE_CLASSES_KV = freeze([500, 287, 230, 138, 69, 60]);
// Representative modelled structure spacing by voltage — a
// rendering model only, never a tower inventory. Real spans
// vary widely (NTL spans 95–1,090 m per evidence ledger).
export const BC_PYLON_MODEL = freeze({
  500: freeze({ spacingM: 450, heightM: 55, kind: 'steel tower (modelled)' }),
  287: freeze({ spacingM: 400, heightM: 45, kind: 'steel tower (modelled)' }),
  230: freeze({ spacingM: 350, heightM: 40, kind: 'steel/wood structure (modelled)' }),
  138: freeze({ spacingM: 300, heightM: 30, kind: 'wood/steel pole (modelled)' }),
  69: freeze({ spacingM: 250, heightM: 25, kind: 'wood pole (modelled)' }),
  60: freeze({ spacingM: 250, heightM: 25, kind: 'wood pole (modelled)' }),
});
export const BC_UTILITY_COLORS = freeze({
  power500: '#f59e0b', power287: '#f97316', power230: '#eab308',
  power138: '#a3e635', substation: '#fbbf24', dam: '#38bdf8',
  drinking: '#2563eb', wastewater: '#65a30d', storm: '#94a3b8',
  outfall: '#78716c', cave: '#a78bfa', bore: '#c084fc',
});

// ---- Generating stations ----------------------------------------
// mw = published capacity (operator source in evidence ledger).
// mwHeld = held geography.js figure where it differs/exists.
// placement: 'published-anchor' | 'held-anchor' | 'town-anchor-modelled'
const gen = (id, name, lat, lon, mw, operator, river, extra = {}) => freeze({
  id, name, lat, lon, ...project(lat, lon), mw, operator, river,
  kind: 'hydroelectric', placement: 'published-anchor',
  label: `${name} · ${mw} MW`, ...extra,
});
export const BC_GENERATING_STATIONS = freeze([
  // BC Hydro 32 hydro facilities (Quick Facts 2025/26 MW).
  gen('gm-shrum', 'Gordon M. Shrum (W.A.C. Bennett Dam)', 56.01611, -122.20528, 2857, 'BC Hydro', 'Peace River', { mwHeld: 2730, reservoir: 'Williston Lake', year: 1968, priority: 98 }),
  gen('mica', 'Mica', 52.07639, -118.56667, 2746.5, 'BC Hydro', 'Columbia River', { mwHeld: 2746, reservoir: 'Kinbasket Lake', year: 1976, priority: 98 }),
  gen('revelstoke', 'Revelstoke', 51.05417, -118.19444, 2480, 'BC Hydro', 'Columbia River', { reservoir: 'Revelstoke Reservoir', year: 1984, priority: 96 }),
  gen('site-c', 'John Horgan Dam and Generating Station (Site C)', 56.19472, -120.91417, 1230, 'BC Hydro', 'Peace River', { mwHeld: 1100, capacityNote: '1,230 MW expected after final commissioning (BC Hydro); 1,100 MW nameplate in held/older sources', year: 2025, priority: 96 }),
  gen('seven-mile', 'Seven Mile', 49.02972, -117.50306, 805, 'BC Hydro', "Pend d'Oreille River", { year: 1979, priority: 90 }),
  gen('peace-canyon', 'Peace Canyon', 55.9825, -121.99278, 694, 'BC Hydro', 'Peace River', { reservoir: 'Dinosaur Lake', year: 1980, priority: 92 }),
  gen('kootenay-canal', 'Kootenay Canal', 49.45278, -117.51528, 583, 'BC Hydro', 'Kootenay River', { year: 1975, priority: 88 }),
  gen('bridge-river', 'Bridge River 1 & 2', 50.73167, -122.2425, 490.9, 'BC Hydro', 'Bridge River', { year: 1948, priority: 86 }),
  gen('waneta', 'Waneta', 49.00408, -117.61187, 493.2, 'BC Hydro', "Pend d'Oreille River", { capacityNote: 'BC Hydro Quick Facts lists Waneta (1/3) 164.4 MW share; 493.2 MW is whole-station (3 × share)', year: 1952, priority: 86 }),
  gen('cheakamus', 'Cheakamus', 49.93444, -123.28917, 174, 'BC Hydro', 'Cheakamus River', { year: 1957, priority: 82 }),
  gen('jordan-river', 'Jordan River', 48.47694, -123.9975, 170, 'BC Hydro', 'Jordan River', { year: 1971, priority: 82 }),
  gen('john-hart', 'John Hart', 50.04306, -125.31056, 136, 'BC Hydro', 'Campbell River', { mwHeld: 138, year: 1947, priority: 82 }),
  gen('ruskin', 'Ruskin', 49.19528, -122.40778, 105, 'BC Hydro', 'Stave River', { year: 1930, priority: 78 }),
  gen('stave-falls', 'Stave Falls', 49.22944, -122.35472, 91, 'BC Hydro', 'Stave River', { year: 1912, priority: 78 }),
  gen('lake-buntzen', 'Lake Buntzen', 49.375, -122.86861, 77.8, 'BC Hydro', 'Coquitlam Lake / Buntzen Lake', { year: 1951, priority: 76 }),
  gen('wahleach', 'Wahleach', 49.25028, -121.60556, 65, 'BC Hydro', 'Wahleach Lake', { year: 1952, priority: 74 }),
  gen('strathcona', 'Strathcona', 49.99667, -125.06556, 64, 'BC Hydro', 'Campbell River', { year: 1958, priority: 74 }),
  gen('whatshan', 'Whatshan', 49.91639, -118.11667, 59, 'BC Hydro', 'Whatshan Lake', { year: 1972, priority: 72 }),
  gen('seton', 'Seton', 50.67306, -121.92417, 48, 'BC Hydro', 'Seton Lake', { year: 1956, priority: 72 }),
  gen('ladore', 'Ladore', 50.01472, -125.39083, 47, 'BC Hydro', 'Campbell River', { year: 1958, priority: 72 }),
  gen('clowhom', 'Clowhom', 49.71139, -123.53528, 33, 'BC Hydro', 'Clowhom River', { year: 1957, priority: 70 }),
  gen('ash-river', 'Ash River', 49.375, -125.15333, 28, 'BC Hydro', 'Ash River', { year: 1958, priority: 70 }),
  gen('aberfeldie', 'Aberfeldie', 49.49889, -115.35056, 25, 'BC Hydro', 'Bull River', { year: 1953, priority: 70 }),
  gen('la-joie', 'La Joie', 50.83722, -122.85806, 25, 'BC Hydro', 'Bridge River', { year: 1957, priority: 70 }),
  gen('puntledge', 'Puntledge', 49.6875, -125.03417, 24, 'BC Hydro', 'Puntledge River', { year: 1955, priority: 70 }),
  gen('elko', 'Elko', 49.28944, -115.10417, 12, 'BC Hydro', 'Elk River', { year: 1924, priority: 66 }),
  gen('alouette', 'Alouette', 49.28611, -122.48722, 9, 'BC Hydro', 'Alouette Lake', { year: 1928, priority: 66 }),
  gen('walter-hardman', 'Walter Hardman', 50.81, -118.06472, 8, 'BC Hydro', 'Coursier Creek', { year: 1960, priority: 64 }),
  gen('falls-river', 'Falls River', 53.98306, -129.73417, 7, 'BC Hydro', 'Falls River (Prince Rupert area)', { year: 1930, priority: 66 }),
  gen('shuswap', 'Shuswap', 50.29556, -118.8125, 6, 'BC Hydro', 'Shuswap River', { year: 1929, priority: 64 }),
  gen('spillimacheen', 'Spillimacheen', 50.90306, -116.40917, 4, 'BC Hydro', 'Spillimacheen River', { year: 1955, priority: 64 }),
  gen('clayton-falls', 'Clayton Falls', 52.37, -126.75, 2, 'BC Hydro', 'Clayton Falls (Bella Coola)', { placement: 'town-anchor-modelled', priority: 62 }),
  // Other major operators (published MW, evidence ledger).
  gen('kemano', 'Kemano Generating Station', 53.56328, -127.94217, 896, 'Rio Tinto', 'Nechako Reservoir via 16 km tunnel', { mwHeld: 896, year: 1954, priority: 92, note: 'Underground powerhouse 427 m inside Mt Dubose; two 287 kV lines 82 km to Kitimat smelter' }),
  gen('arrow-lakes-gs', 'Arrow Lakes Generating Station', 49.33944, -117.77194, 185, 'Columbia Power / Columbia Basin Trust', 'Columbia River at Hugh Keenleyside Dam', { year: 2002, priority: 84 }),
  gen('brilliant', 'Brilliant Dam and Generating Station', 49.32469, -117.62004, 145, 'Columbia Power / Columbia Basin Trust', 'Kootenay River', { capacityNote: '140–145 MW in sources; 145 MW used', year: 1944, priority: 82 }),
  gen('brilliant-expansion', 'Brilliant Expansion', 49.32309, -117.61984, 120, 'Columbia Power / Columbia Basin Trust', 'Kootenay River', { year: 2007, priority: 80 }),
  gen('waneta-expansion', 'Waneta Expansion', 49.0, -117.62, 340, 'Waneta Expansion LP (Fortis / Columbia Power / CBT)', "Pend d'Oreille River", { capacityNote: '335 MW project nameplate, 340 MW in Columbia Power FY23-24', placement: 'town-anchor-modelled', year: 2015, priority: 86 }),
  gen('corra-linn', 'Corra Linn', 49.46722, -117.46667, 51, 'FortisBC', 'Kootenay River', { capacityNote: '49–51 MW in sources', year: 1932, priority: 72 }),
  gen('upper-bonnington', 'Upper Bonnington', 49.46, -117.48361, 66, 'FortisBC', 'Kootenay River', { year: 1907, priority: 72 }),
  gen('lower-bonnington', 'Lower Bonnington', 49.46083, -117.49944, 66, 'FortisBC', 'Kootenay River', { year: 1925, priority: 72 }),
  gen('south-slocan', 'South Slocan', 49.45667, -117.51806, 54, 'FortisBC', 'Kootenay River', { year: 1928, priority: 72 }),
  gen('forrest-kerr', 'Forrest Kerr', 56.725, -130.67278, 195, 'Coast Mountain Hydro LP', 'Iskut River', { year: 2014, priority: 84, note: 'Connected at 287 kV Bob Quinn substation area' }),
]);

// Storage / diversion dams with no powerhouse at the dam itself.
// Held MW 0 is honest and preserved.
export const BC_STORAGE_DAMS = freeze([
  freeze({ id: 'hugh-keenleyside', name: 'Hugh Keenleyside Dam', lat: 49.34, lon: -117.77, ...project(49.34, -117.77), mw: 0, reservoir: 'Arrow Lakes', placement: 'held-anchor', label: 'Hugh Keenleyside Dam · storage (Arrow Lakes GS 185 MW adjacent)', priority: 88 }),
  freeze({ id: 'kenney', name: 'Kenney Dam', lat: 53.58, lon: -124.95, ...project(53.58, -124.95), mw: 0, reservoir: 'Nechako Reservoir', placement: 'held-anchor', label: 'Kenney Dam · storage for Kemano 896 MW', priority: 88 }),
  freeze({ id: 'duncan', name: 'Duncan Dam', lat: 50.25, lon: -116.94, ...project(50.25, -116.94), mw: 0, reservoir: 'Duncan Lake', placement: 'town-anchor-modelled', label: 'Duncan Dam · Columbia River Treaty storage, no powerhouse', priority: 80 }),
  freeze({ id: 'cleveland', name: 'Cleveland Dam (Capilano Reservoir)', lat: 49.42, lon: -123.11, ...project(49.42, -123.11), mw: 0, reservoir: 'Capilano Reservoir', placement: 'held-anchor', label: 'Cleveland Dam · Metro Vancouver drinking water', priority: 82 }),
  freeze({ id: 'seymour-falls', name: 'Seymour Falls Dam', lat: 49.45, lon: -122.95, ...project(49.45, -122.95), mw: 0, reservoir: 'Seymour Reservoir', placement: 'held-anchor', label: 'Seymour Falls Dam · Metro Vancouver drinking water', priority: 80 }),
]);

// ---- Major substations (subset, labelled placement) -------------
const sub = (id, name, lat, lon, voltagesKv, serviceArea, extra = {}) => freeze({
  id, name, lat, lon, ...project(lat, lon), voltagesKv: freeze(voltagesKv),
  serviceArea, placement: 'town-anchor-modelled',
  label: `${name} Substation · ${voltagesKv.join('/')} kV`, priority: 76, ...extra,
});
export const BC_MAJOR_SUBSTATIONS = freeze([
  sub('williston', 'Williston', 53.92, -122.72, [500, 230, 138], 'Prince George', { priority: 94, code: 'WSN' }),
  sub('glenannan', 'Glenannan', 54.06, -124.82, [500, 230, 138], 'Fraser Lake', { priority: 90, code: 'GLN', note: 'Near Fraser Lake; 5L61 Williston–Glenannan, 5L62 Glenannan–Telkwa' }),
  sub('telkwa', 'Telkwa', 54.7, -127.05, [500, 230, 138], 'Telkwa / Smithers', { priority: 90, code: 'TKW' }),
  sub('skeena', 'Skeena', 54.52, -128.62, [500, 287, 138], 'Terrace', { priority: 92, code: 'SKA' }),
  sub('bob-quinn', 'Bob Quinn', 56.98, -130.25, [287, 138], 'Bob Quinn Lake / Iskut', { priority: 86, code: 'BQN' }),
  sub('meziadin', 'Meziadin', 55.09, -129.3, [287, 138], 'Meziadin Junction', { priority: 78 }),
  sub('tatogga', 'Tatogga', 57.45, -129.9, [287], 'Tatogga Lake / Red Chris / Iskut', { priority: 80 }),
  sub('kitimat', 'Kitimat', 54.05, -128.65, [287, 138], 'Kitimat', { priority: 84 }),
  sub('prince-rupert', 'Prince Rupert', 54.32, -130.36, [138, 69], 'Prince Rupert', { priority: 80 }),
  sub('southbank', 'Southbank', 55.6, -121.9, [500, 230], 'Peace River / Fort St John', { priority: 84, code: 'SBK' }),
  sub('fort-st-john', 'Fort St John', 56.25, -120.85, [138, 69], 'Fort St John', { priority: 80 }),
  sub('kelly-lake', 'Kelly Lake', 51.05, -121.55, [500, 230], 'Clinton / Interior–Lower Mainland', { priority: 90, code: 'KLY' }),
  sub('nicola', 'Nicola', 50.1, -120.8, [500, 230, 138], 'Merritt / Nicola Valley', { priority: 90, code: 'NIC' }),
  sub('ashton-creek', 'Ashton Creek', 50.55, -119.05, [500, 230], 'Enderby / North Okanagan', { priority: 86, code: 'ACK' }),
  sub('vernon-terminal', 'Vernon Terminal', 50.27, -119.27, [230, 138], 'Vernon', { priority: 80 }),
  sub('kelowna', 'Kelowna', 49.89, -119.5, [230, 138], 'Kelowna', { priority: 82 }),
  sub('vaseux-lake', 'Vaseux Lake', 49.3, -119.55, [500, 230], 'Okanagan Falls / Penticton', { priority: 84, code: 'VAS' }),
  sub('kamloops', 'Kamloops', 50.67, -120.33, [230, 138], 'Kamloops', { priority: 82 }),
  sub('williams-lake', 'Williams Lake', 52.14, -122.14, [230, 138], 'Williams Lake', { priority: 80 }),
  sub('hundred-mile', 'Hundred Mile House', 51.64, -121.29, [230, 138], '100 Mile House', { priority: 76 }),
  sub('cranbrook', 'Cranbrook', 49.51, -115.77, [230, 138, 69], 'Cranbrook', { priority: 84, code: 'CBK' }),
  sub('natal', 'Natal', 49.72, -114.85, [500, 138], 'Sparwood / Alberta intertie', { priority: 84, code: 'NTL' }),
  sub('nelway', 'Nelway', 49.02, -117.18, [230], 'Nelway / US intertie', { priority: 80, code: 'NLY' }),
  sub('selkirk', 'Selkirk', 49.3, -117.55, [500, 230], 'Castlegar / West Kootenay', { priority: 90, code: 'SEL' }),
  sub('brilliant-terminal', 'Brilliant Terminal', 49.33, -117.62, [230], 'Castlegar', { priority: 80 }),
  sub('cheekye', 'Cheekye', 49.85, -123.18, [500, 230], 'Squamish', { priority: 86, code: 'CKY' }),
  sub('malaspina', 'Malaspina', 49.65, -123.85, [500], 'Sechelt / Sunshine Coast', { priority: 88, code: 'MSA' }),
  sub('ingledow', 'Ingledow', 49.15, -122.85, [500, 230], 'Surrey', { priority: 92, code: 'ING' }),
  sub('meridian', 'Meridian', 49.25, -122.75, [500, 230], 'Coquitlam / Lower Mainland', { priority: 88, code: 'MDN' }),
  sub('clayburn', 'Clayburn', 49.05, -122.3, [500, 230], 'Abbotsford', { priority: 84, code: 'CBN' }),
  sub('arnott', 'Arnott', 49.09194, -123.04194, [230, 138], 'Delta', { priority: 88, placement: 'published-anchor' }),
  sub('vancouver', 'Vancouver (city substations)', 49.28, -123.12, [230, 69], 'Vancouver', { priority: 84, note: 'Held town anchor; many city substations, not one site' }),
  sub('dunsmuir', 'Dunsmuir', 49.39344, -124.67088, [500, 230, 138], 'Qualicum Beach / Nanaimo', { priority: 90, code: 'DMR', placement: 'published-anchor' }),
  sub('vancouver-island-terminal', 'Vancouver Island Terminal', 48.8275, -123.71528, [230, 138], 'North Cowichan / Duncan', { priority: 88, placement: 'published-anchor' }),
  sub('nanaimo', 'Nanaimo', 49.17, -123.94, [230, 138], 'Nanaimo', { priority: 82 }),
  sub('victoria', 'Victoria (city substations)', 48.43, -123.37, [230, 138, 69], 'Victoria', { priority: 82, note: 'Held town anchor; many city substations, not one site' }),
  sub('john-hart-sub', 'John Hart', 50.04, -125.31, [230, 138], 'Campbell River', { priority: 82 }),
  sub('gold-river', 'Gold River', 49.78, -126.05, [230, 138], 'Gold River', { priority: 76 }),
  sub('bridge-river-terminal', 'Bridge River Terminal', 50.73, -122.24, [230, 138], 'Bridge River / Lillooet', { priority: 80, code: 'BRT' }),
]);

// ---- Transmission corridors (modelled geometry) -----------------
const corridor = (id, name, voltageKv, points, extra = {}) => freeze({
  id, name, voltageKv, geometry: 'modelled-corridor',
  label: `${voltageKv} kV · ${name} (modelled corridor, not surveyed right-of-way)`,
  points: freeze(points.map(([lat, lon]) => pt(lat, lon))),
  priority: voltageKv >= 500 ? 92 : voltageKv >= 287 ? 88 : 80, ...extra,
});
export const BC_TRANSMISSION_CORRIDORS = freeze([
  corridor('peace-500', 'Peace River dams to Williston (Prince George)', 500,
    [[56.016, -122.205], [55.983, -121.993], [55.6, -121.9], [54.8, -122.3], [53.92, -122.72]],
    { note: 'Three parallel 500 kV lines in reality (5L1/5L2/5L3 segments); one modelled corridor shown', circuits: '3 parallel (published)' }),
  corridor('site-c-tie', 'John Horgan (Site C) to Peace system', 500,
    [[56.195, -120.914], [56.0, -121.5], [55.983, -121.993]], { circuits: 'modelled tie' }),
  corridor('interior-lower-mainland-500', 'Williston–Kelly Lake–Nicola–Ingledow/Meridian (Interior to Lower Mainland)', 500,
    [[53.92, -122.72], [52.6, -122.2], [51.05, -121.55], [50.1, -120.8], [49.6, -121.5], [49.15, -122.85], [49.25, -122.75]],
    { note: 'Fifth 500 kV Interior–Lower Mainland circuit added 2015 era; parallel circuits not drawn separately' }),
  corridor('columbia-500', 'Mica–Revelstoke–Ashton Creek–Nicola–Lower Mainland', 500,
    [[52.076, -118.567], [51.054, -118.194], [50.55, -119.05], [50.1, -120.8], [49.6, -121.5], [49.15, -122.85]]),
  corridor('north-coast-500', 'Williston–Glenannan–Telkwa–Skeena (North Coast radial)', 500,
    [[53.92, -122.72], [54.06, -124.82], [54.7, -127.05], [54.52, -128.62]],
    { note: '5L61/5L62/5L63 in series, ~450 km; radial — single path in reality', circuits: '1 radial path, 3 segments (published)' }),
  corridor('ntl-287', 'Northwest Transmission Line: Skeena–Meziadin–Bob Quinn', 287,
    [[54.52, -128.62], [55.09, -129.3], [56.0, -129.7], [56.98, -130.25]],
    { note: '344 km published, ~1,100 structures; modelled bends follow Hwy 37 corridor only loosely' }),
  corridor('iskut-287', 'Bob Quinn–Tatogga (Iskut extension)', 287,
    [[56.98, -130.25], [57.45, -129.9]], { note: '93 km extension (published); Forrest Kerr/Red Chris area' }),
  corridor('kemano-287', 'Kemano to Kitimat smelter', 287,
    [[53.563, -127.942], [53.85, -128.35], [54.05, -128.65]],
    { note: 'Two 287 kV lines, 82 km published; one modelled corridor shown', circuits: '2 (published)' }),
  corridor('vi-north-500', 'Malaspina–Texada–Dunsmuir (Vancouver Island north, submarine)', 500,
    [[49.65, -123.85], [49.7, -124.4], [49.393, -124.671]],
    { note: 'Two parallel 500 kV AC circuits with submarine sections (published)', circuits: '2 (published)', submarine: true }),
  corridor('vi-south-230', 'Arnott–Vancouver Island Terminal (submarine)', 230,
    [[49.092, -123.042], [49.0, -123.35], [48.9, -123.6], [48.828, -123.715]],
    { note: '230 kV AC plus a 138 kV line on same endpoints (published); former HVDC de-energized, not shown as live', submarine: true }),
  corridor('alberta-intertie-500', 'BC–Alberta intertie (Natal east)', 500,
    [[49.72, -114.85], [49.7, -114.2]],
    { note: 'One 500 kV + two 138 kV lines connect BC to Alberta (BC Hydro); border stub modelled' }),
  corridor('us-intertie-500', 'BC–US intertie (Ingledow/Clayburn south)', 500,
    [[49.15, -122.85], [49.05, -122.3], [49.0, -122.5]],
    { note: 'Two 500 kV + two 230 kV lines connect BC to the US (BC Hydro); border stub modelled' }),
  corridor('kootenay-230', 'Selkirk–Brilliant–Kootenay Canal–Nelway (West Kootenay)', 230,
    [[49.3, -117.55], [49.33, -117.62], [49.453, -117.515], [49.02, -117.18]],
    { note: 'FortisBC/Columbia Power/BC Hydro interconnections; modelled' }),
  corridor('arrow-selkirks-230', 'Arrow Lakes GS to Selkirk', 230,
    [[49.339, -117.772], [49.3, -117.55]], { note: '48 km line published (Columbia Power)' }),
  corridor('okanagan-230', 'Ashton Creek–Vernon–Kelowna–Vaseux Lake (Okanagan)', 230,
    [[50.55, -119.05], [50.27, -119.27], [49.89, -119.5], [49.3, -119.55]], { note: 'Modelled regional corridor' }),
  corridor('vi-regional-230', 'Dunsmuir–Nanaimo–Vancouver Island Terminal–Victoria', 230,
    [[49.393, -124.671], [49.17, -123.94], [48.828, -123.715], [48.43, -123.37]], { note: 'Modelled regional corridor' }),
  corridor('north-vi-138', 'Dunsmuir–John Hart–Gold River (North Vancouver Island)', 138,
    [[49.393, -124.671], [50.04, -125.31], [49.78, -126.05]], { note: '132/138 kV regional system in sources; labelled 138 kV class' }),
  corridor('bridge-cheakamus-230', 'Bridge River–Cheekye–Lower Mainland', 230,
    [[50.732, -122.243], [49.934, -123.289], [49.85, -123.18], [49.28, -123.12]], { note: 'Modelled regional corridor' }),
  corridor('peace-regional-138', 'Southbank–Fort St John–Dawson Creek', 138,
    [[55.6, -121.9], [56.25, -120.85], [55.76, -120.24]], { note: 'Modelled regional corridor' }),
  corridor('skeena-rupert-138', 'Skeena–Terrace–Prince Rupert', 138,
    [[54.52, -128.62], [54.32, -130.36]], { note: 'Modelled regional corridor; Falls River generation near Prince Rupert' }),
  corridor('cariboo-230', 'Kelly Lake–100 Mile House–Williams Lake–Prince George', 230,
    [[51.05, -121.55], [51.64, -121.29], [52.14, -122.14], [53.92, -122.72]], { note: 'Modelled regional corridor' }),
  corridor('east-kootenay-230', 'Cranbrook–Natal (East Kootenay)', 230,
    [[49.51, -115.77], [49.72, -114.85]], { note: 'Modelled regional corridor' }),
]);

// ---- Drinking water + wastewater facilities ---------------------
// Held 14 verbatim first (kind/note preserved), then researched
// additions. capacityMLd null = not published in sources used,
// never invented.
const facility = (id, name, lat, lon, kind, extra = {}) => freeze({
  id, name, lat, lon, ...project(lat, lon), kind,
  capacityMLd: null, placement: 'town-anchor-modelled',
  label: name, priority: 80, ...extra,
});
export const BC_WATER_FACILITIES = freeze([
  ...BC_WATER_SYSTEMS.map((w, i) => freeze({
    id: `held-water-${i}`, name: w.name, lat: w.lat, lon: w.lon,
    x: w.x, z: w.z, kind: w.kind, note: w.note, capacityMLd: null,
    placement: 'held-anchor', label: w.name, priority: 84, held: true,
  })),
  facility('seymour-capilano-plant-capacity', 'Seymour Capilano Filtration Plant (capacity)', 49.42, -123.0, 'treatment',
    { capacityMLd: 1800, placement: 'held-anchor', label: 'Seymour Capilano Filtration Plant · up to 1,800 ML/day', priority: 88 }),
  facility('coquitlam-plant-capacity', 'Coquitlam Water Treatment Plant (capacity)', 49.4, -122.8, 'treatment',
    { capacityMLd: 380, placement: 'held-anchor', label: 'Coquitlam Water Treatment Plant · ~380 ML/day', priority: 86 }),
  facility('lulu-island-wwtp', 'Lulu Island Wastewater Treatment Plant', 49.16, -123.08, 'wastewater',
    { treatment: 'secondary', label: 'Lulu Island WWTP · secondary, treated effluent to Fraser River', priority: 84 }),
  facility('lions-gate-wwtp', 'Lions Gate Wastewater Treatment Plant', 49.32, -123.13, 'wastewater',
    { treatment: 'primary', label: 'Lions Gate WWTP · primary treatment, effluent to Burrard Inlet (North Shore replacement in progress)', priority: 84 }),
  facility('iona-treatment-note', 'Iona Island WWTP treatment level', 49.21, -123.21, 'wastewater',
    { treatment: 'primary', placement: 'held-anchor', label: 'Iona Island WWTP · primary treatment, effluent via outfall to Strait of Georgia', priority: 84 }),
  facility('mcloughlin-capacity', 'McLoughlin Point WWTP (capacity)', 48.43, -123.4, 'wastewater',
    { capacityMLd: 108, treatment: 'tertiary', placement: 'held-anchor', label: 'McLoughlin Point WWTP · tertiary, 108 ML/day', priority: 88 }),
  facility('mcloughlin-outfall', 'McLoughlin Point Marine Outfall', 48.41, -123.41, 'outfall',
    { label: 'McLoughlin Marine Outfall · treated effluent ~2 km offshore, ~60 m deep', priority: 84 }),
  facility('clover-macaulay', 'Clover Point + Macaulay Point (emergency/bypass outfalls)', 48.41, -123.35, 'outfall',
    { label: 'Clover/Macaulay · screened emergency bypass only in high flow, not normal treated discharge', priority: 78 }),
  facility('sooke-lake', 'Sooke Lake Reservoir (Greater Victoria drinking water)', 48.52, -123.65, 'reservoir',
    { label: 'Sooke Lake Reservoir · CRD drinking water source (modelled anchor)', priority: 82 }),
  facility('goldstream', 'Goldstream / Japan Gulch treatment (Greater Victoria)', 48.48, -123.55, 'treatment',
    { label: 'Goldstream water treatment · CRD (modelled anchor, capacity not stated here)', priority: 78 }),
  facility('nanaimo-water', 'Nanaimo drinking water + sewer (modelled city system)', 49.17, -123.94, 'treatment',
    { label: 'Nanaimo water/sewer · modelled city system, not a pipe inventory', priority: 74 }),
  facility('kelowna-water', 'Kelowna drinking water + sewer (modelled city system)', 49.89, -119.5, 'treatment',
    { label: 'Kelowna water/sewer · modelled city system, not a pipe inventory', priority: 74 }),
  facility('kamloops-water', 'Kamloops drinking water + sewer (modelled city system)', 50.67, -120.33, 'treatment',
    { label: 'Kamloops water/sewer · modelled city system, not a pipe inventory', priority: 74 }),
  facility('prince-george-water', 'Prince George drinking water + sewer (modelled city system)', 53.92, -122.75, 'treatment',
    { label: 'Prince George water/sewer · modelled city system, not a pipe inventory', priority: 74 }),
  facility('prince-rupert-water', 'Prince Rupert drinking water + sewer (modelled city system)', 54.32, -130.36, 'treatment',
    { label: 'Prince Rupert water/sewer · modelled city system, not a pipe inventory', priority: 72 }),
  facility('fraser-lake-water', 'Fraser Lake drinking water + sewer (modelled village system)', 54.057, -124.852, 'treatment',
    { label: 'Fraser Lake water/sewer · modelled village system, not a pipe inventory', priority: 72 }),
]);

// ---- Modelled underground pipes ---------------------------------
// Every record: modelled placement. diameterM/depthM are
// representative ranges from published system facts where given,
// otherwise null — never a surveyed pipe.
const pipe = (id, name, kind, points, extra = {}) => freeze({
  id, name, kind, geometry: 'modelled-pipe',
  label: `${name} (modelled pipe, not surveyed)`,
  points: freeze(points.map(([lat, lon]) => pt(lat, lon))),
  diameterM: null, depthM: null, priority: 76, ...extra,
});
export const BC_MODELLED_PIPES = freeze([
  pipe('capilano-seymour-twin', 'Capilano–Seymour twin tunnels (raw + treated water)', 'drinking',
    [[49.42, -123.11], [49.42, -123.0]], { diameterM: null, note: '7.1 km tunnels under Grouse Mountain (held tunnel record); straight modelled link' }),
  pipe('second-narrows-water', 'Second Narrows Water Supply Tunnel', 'drinking',
    [[49.3, -123.02], [49.28, -123.05]], { note: '~1 km, ~30 m below Burrard Inlet (Metro Vancouver via Burnaby)' }),
  pipe('metro-drinking-trunk', 'Metro Vancouver drinking-water transmission mains', 'drinking',
    [[49.42, -123.0], [49.28, -123.12], [49.19, -122.85], [49.05, -122.3]],
    { diameterM: '0.35–3', note: '520+ km regional mains published; this trunk is a modelled spine only' }),
  pipe('coquitlam-trunk', 'Coquitlam supply trunk to Lower Mainland', 'drinking',
    [[49.4, -122.8], [49.25, -122.9], [49.19, -122.85]], { note: 'Modelled spine' }),
  pipe('annacis-trunk', 'Fraser sewerage trunk to Annacis Island WWTP', 'sanitary',
    [[49.28, -123.12], [49.2, -122.95], [49.15, -122.95]], { note: 'Modelled trunk; regional sewers 500+ km published in aggregate' }),
  pipe('iona-trunk', 'Vancouver sewer trunk to Iona Island WWTP', 'sanitary',
    [[49.28, -123.12], [49.21, -123.21]], { note: 'Modelled trunk' }),
  pipe('north-shore-trunk', 'North Shore sewer trunk to North Shore / Lions Gate WWTP', 'sanitary',
    [[49.32, -123.13], [49.31, -123.08]], { note: 'Modelled trunk' }),
  pipe('nw-langley-trunk', 'Northwest Langley sewer trunk', 'sanitary',
    [[49.1, -122.65], [49.17, -122.62]], { note: 'Modelled trunk' }),
  pipe('iona-outfall-pipe', 'Iona outfall (treated effluent, primary)', 'outfall',
    [[49.21, -123.21], [49.2, -123.3]], { note: 'Primary-treated effluent to Strait of Georgia — honest label' }),
  pipe('annacis-outfall-pipe', 'Annacis outfall (treated effluent, secondary)', 'outfall',
    [[49.15, -122.95], [49.145, -122.97]], { note: 'Secondary-treated effluent to Fraser River — honest label' }),
  pipe('mcloughlin-outfall-pipe', 'McLoughlin marine outfall (treated effluent, tertiary)', 'outfall',
    [[48.43, -123.4], [48.41, -123.41]], { diameterM: 2, depthM: 60, note: '~1.92 km outfall published; modelled straight link' }),
  pipe('victoria-harbour-crossing', 'Victoria Harbour Crossing sewer (Clover Point to McLoughlin)', 'sanitary',
    [[48.41, -123.35], [48.43, -123.4]], { note: 'Cross-harbour undersea pipe (CRD); modelled link' }),
  pipe('vancouver-combined', 'Vancouver older-area combined sewers (storm + sanitary)', 'combined',
    [[49.28, -123.12], [49.27, -123.13]],
    { note: 'Combined sewers remain in older Vancouver/Burnaby/New Westminster; heavy rain can overflow diluted sewage — modelled area marker, Vancouver open-data extraction is the lawful upgrade gate' }),
  pipe('storm-drains', 'City storm drains to sea + rivers (rain runoff)', 'storm',
    [[49.27, -123.13], [49.29, -123.1]], { note: 'Storm runoff generally untreated — honest label; modelled marker' }),
  pipe('sooke-victoria-main', 'Sooke Lake to Greater Victoria drinking main', 'drinking',
    [[48.52, -123.65], [48.48, -123.55], [48.43, -123.37]], { note: 'Modelled spine' }),
]);

// ---- Underground: caves + hydro/water bores ---------------------
export const BC_UNDERGROUND = freeze([
  ...BC_CAVES.map((c, i) => freeze({
    id: `cave-${i}`, name: c.name, lat: c.lat, lon: c.lon, x: c.x, z: c.z,
    kind: 'cave', note: c.note, placement: 'held-anchor',
    label: c.name, priority: 78, held: true,
  })),
  ...BC_TUNNELS.filter((t) => t.kind === 'hydro' || t.kind === 'water')
    .map((t, i) => freeze({
      id: `bore-${i}`, name: t.name, lat: t.lat, lon: t.lon, x: t.x, z: t.z,
      kind: t.kind === 'hydro' ? 'hydro-bore' : 'water-bore',
      lengthKm: t.lengthKm, note: t.note, placement: 'held-anchor',
      label: t.lengthKm ? `${t.name} · ${t.lengthKm} km` : t.name,
      priority: 84, held: true,
    })),
  freeze({ id: 'gm-shrum-underground', name: 'G.M. Shrum powerhouse (underground)', lat: 56.016, lon: -122.205, ...project(56.016, -122.205), kind: 'hydro-bore', note: 'Powerhouse ~150 m below ground (published descriptions)', placement: 'held-anchor', label: 'G.M. Shrum underground powerhouse', priority: 86 }),
  freeze({ id: 'kemano-underground', name: 'Kemano powerhouse cavern', lat: 53.563, lon: -127.942, ...project(53.563, -127.942), kind: 'hydro-bore', note: '427 m inside Mt Dubose (published)', placement: 'published-anchor', label: 'Kemano underground powerhouse cavern', priority: 86 }),
]);

// ---- Geometry helpers -------------------------------------------
const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export function bcUtilityPathKm(points) {
  let km = 0;
  for (let i = 0; i < points.length - 1; i++) {
    km += Math.hypot((points[i + 1].lat - points[i].lat) * M_PER_DEG_LAT,
      (points[i + 1].lon - points[i].lon) * mPerDegLon(points[i].lat)) / 1000;
  }
  return Math.round(km * 10) / 10;
}
export function bcModelledPylonCount(corridorRec) {
  const spec = BC_PYLON_MODEL[corridorRec.voltageKv];
  if (!spec) return 0;
  return Math.max(2, Math.round((bcUtilityPathKm(corridorRec.points) * 1000) / spec.spacingM));
}
export function bcNearestUtility(lat, lon, kind = null) {
  const pools = [
    ...BC_GENERATING_STATIONS.map((r) => ({ ...r, pool: 'generating' })),
    ...BC_MAJOR_SUBSTATIONS.map((r) => ({ ...r, pool: 'substation' })),
    ...BC_WATER_FACILITIES.map((r) => ({ ...r, pool: 'water' })),
    ...BC_UNDERGROUND.map((r) => ({ ...r, pool: 'underground' })),
  ].filter((r) => !kind || r.pool === kind || r.kind === kind);
  let best = null;
  for (const r of pools) {
    const d = Math.hypot((r.lat - lat) * M_PER_DEG_LAT,
      (r.lon - lon) * mPerDegLon(lat));
    if (!best || d < best.distM) best = { ...r, distM: Math.round(d) };
  }
  return best;
}

const sumMw = (rows) => Math.round(rows.reduce((s, r) => s + r.mw, 0) * 10) / 10;
export const BC_UTILITIES_SUMMARY = freeze({
  generatingStations: BC_GENERATING_STATIONS.length,
  bcHydroHydroStations: BC_GENERATING_STATIONS.filter((r) => r.operator === 'BC Hydro').length,
  generatingMwModelled: sumMw(BC_GENERATING_STATIONS),
  bcHydroMwModelledWholeStation: sumMw(BC_GENERATING_STATIONS.filter((r) => r.operator === 'BC Hydro')),
  // Whole-station sum minus Waneta non-BC-Hydro share
  // (493.2 whole − 164.4 BC Hydro 1/3) = 13,270.6 MW, the
  // Quick Facts hydro total; + thermal/diesel ≈ 13,446.7 MW.
  bcHydroHydroMwShareBasis: Math.round((sumMw(
    BC_GENERATING_STATIONS.filter((r) => r.operator === 'BC Hydro')) - 328.8) * 10) / 10,
  bcHydroTotalCapacityMwPublished: 13446.7,
  storageDams: BC_STORAGE_DAMS.length,
  heldDams: BC_DAMS.length,
  heldPowerLines: BC_POWER_LINES.length,
  transmissionCorridors: BC_TRANSMISSION_CORRIDORS.length,
  transmissionCorridorKmModelled: Math.round(
    BC_TRANSMISSION_CORRIDORS.reduce((s, c) => s + bcUtilityPathKm(c.points), 0)),
  modelledPylons: BC_TRANSMISSION_CORRIDORS.reduce((s, c) => s + bcModelledPylonCount(c), 0),
  voltageClassesKv: BC_VOLTAGE_CLASSES_KV,
  majorSubstations: BC_MAJOR_SUBSTATIONS.length,
  bcHydroSubstationsPublished: 292,
  bcHydroTransmissionKmPublished: 'over 18,000 km lines/submarine cables; 20,282 circuit-km',
  waterFacilities: BC_WATER_FACILITIES.length,
  heldWaterSystems: BC_WATER_SYSTEMS.length,
  modelledPipes: BC_MODELLED_PIPES.length,
  underground: BC_UNDERGROUND.length,
  heldCaves: BC_CAVES.length,
  regulatedDamsBcPublished: 'over 1,900',
  geometryHonesty: 'modelled corridors/pipes between named real anchors; not surveyed right-of-way or pipe inventory',
});

export const BC_UTILITIES = freeze({
  summary: BC_UTILITIES_SUMMARY,
  sources: BC_UTILITY_SOURCES,
  generating: BC_GENERATING_STATIONS,
  storageDams: BC_STORAGE_DAMS,
  substations: BC_MAJOR_SUBSTATIONS,
  corridors: BC_TRANSMISSION_CORRIDORS,
  waterFacilities: BC_WATER_FACILITIES,
  modelledPipes: BC_MODELLED_PIPES,
  underground: BC_UNDERGROUND,
  held: freeze({
    dams: BC_HELD_DAMS, powerLines: BC_HELD_POWER_LINES,
    waterSystems: BC_HELD_WATER_SYSTEMS, caves: BC_HELD_CAVES,
    substationTowns: BC_HELD_SUBSTATION_TOWNS,
  }),
  voltageClassesKv: BC_VOLTAGE_CLASSES_KV,
  pylonModel: BC_PYLON_MODEL,
  colors: BC_UTILITY_COLORS,
  pathKm: bcUtilityPathKm,
  modelledPylonCount: bcModelledPylonCount,
  nearest: bcNearestUtility,
});
