// lib/british-columbia/airports.js — BC airports + runways +
// routes + planes, DATA ONLY (no scene wiring here).
//
// Sources and honesty, in order:
// - OurAirports (public domain, daily CSV dumps: airports.csv,
//   runways.csv) is the lawful open spine for codes, positions,
//   elevations and runway dimensions. This module is a curated
//   scheduled-service + notable subset, NOT the full BC dump:
//   open-data counts put BC at ~420 open airfields (3 large,
//   40 regional, 119 small airfields, 152 heliports, 106
//   seaplane bases in one OurAirports-derived count) and the
//   province's own BC Airports layer (OGL-BC) at 451 sites.
//   Neither full set is imported here; both are named as the
//   upgrade path. Coordinates are airport anchors, not survey.
// - NAV CANADA Canada Flight Supplement (CFS) is the official
//   aerodrome source and is NOT open data — nothing is copied
//   from it. Where secondary sources citing CFS disagree with
//   OurAirports-derived figures, the disagreement is flagged
//   (YVR 08R/26L: 3,505 m in OurAirports-derived data vs
//   3,715 m / 12,188 ft in a 2025-26 CFS-citing listing; this
//   module keeps 3,505 m and says so). NOT FOR NAVIGATION.
// - Statistics Canada Table 23-10-0253-01 (passengers enplaned
//   + deplaned) for traffic where published; airport-reported
//   totals differ slightly and are flagged, never blended.
// - Routes are modelled scheduled-pattern pairs at true cruise
//   speeds, not live flights, not timetables. Distances are
//   great-circle computed here; durations add a labelled
//   climb/taxi allowance.

const freeze = (o) => Object.freeze(o);

// type: large | regional | small | seaplane | heliport-anchor
// runways: [designator, lengthM, widthM, surface] — width 45 m
// is the common regional standard where unchecked, labelled
// representative in the summary basis.
const A = (iata, icao, name, city, lat, lon, elevM, type, runways, extra = {}) => freeze({
  iata, icao, name, city, lat, lon, elevM, type,
  runways: freeze(runways.map(([id, lengthM, widthM, surface]) => freeze({
    id, lengthM, widthM, surface,
    headingDeg: (parseInt(id.slice(0, 2), 10) * 10) % 360,
  }))),
  longestRunwayM: runways.length ? Math.max(...runways.map((r) => r[1])) : 0,
  passengers2024: extra.passengers2024 ?? null,
  note: extra.note || '',
});

export const BC_AIRPORTS = freeze([
  A('YVR', 'CYVR', 'Vancouver International Airport', 'Vancouver (Richmond)', 49.1939, -123.1844, 4, 'large',
    [['08L/26R', 3030, 61, 'concrete'], ['08R/26L', 3505, 61, 'asphalt'], ['13/31', 2225, 61, 'concrete']],
    { passengers2024: 25294940, note: 'StatsCan 2024 enplaned+deplaned; 08R/26L length disputed (see header), closed 26A strip excluded' }),
  A('YLW', 'CYLW', 'Kelowna International Airport', 'Kelowna', 49.9561, -119.3778, 433, 'large',
    [['16/34', 2713, 61, 'asphalt']],
    { passengers2024: 2075690, note: 'StatsCan table figure; airport-reported 2024 total 2,133,582 differs; runway 2,713 m (8,900 ft) vs 2,754 m (9,037 ft) in some listings' }),
  A('YYJ', 'CYYJ', 'Victoria International Airport', 'Victoria (Sidney)', 48.6469, -123.4267, 19, 'large',
    [['09/27', 2134, 61, 'asphalt'], ['14/32', 1524, 45, 'asphalt'], ['03/21', 1524, 45, 'asphalt']],
    { passengers2024: 1872033, note: 'airport-reported 2024; StatsCan series close but not identical' }),
  A('YXX', 'CYXX', 'Abbotsford International Airport', 'Abbotsford', 49.0253, -122.361, 59, 'regional',
    [['07/25', 2926, 61, 'asphalt'], ['01/19', 1372, 45, 'asphalt']],
    { note: 'StatsCan 2024 passenger figure not published (confidentiality)' }),
  A('YQQ', 'CYQQ', 'Comox Valley Airport / CFB Comox', 'Comox', 49.7108, -124.8867, 26, 'regional',
    [['12/30', 3048, 61, 'asphalt'], ['18/36', 1524, 45, 'asphalt']]),
  A('YXS', 'CYXS', 'Prince George Airport', 'Prince George', 53.8844, -122.6778, 691, 'regional',
    [['15/33', 3490, 61, 'asphalt'], ['06/24', 2134, 45, 'asphalt']],
    { note: 'second-longest runway in BC after YVR south runway on OurAirports figures' }),
  A('YCD', 'CYCD', 'Nanaimo Airport', 'Nanaimo', 49.0522, -123.87, 28, 'regional',
    [['13/31', 2012, 45, 'asphalt']]),
  A('YKA', 'CYKA', 'Kamloops Airport', 'Kamloops', 50.7022, -120.4444, 345, 'regional',
    [['08/26', 2438, 61, 'asphalt'], ['13/31', 914, 45, 'asphalt']]),
  A('YXC', 'CYXC', 'Canadian Rockies International Airport', 'Cranbrook', 49.6122, -115.7817, 939, 'regional',
    [['16/34', 1829, 61, 'asphalt']]),
  A('YXJ', 'CYXJ', 'North Peace Regional Airport', 'Fort St John', 56.2381, -120.7403, 695, 'regional',
    [['12/30', 2106, 61, 'asphalt'], ['03/21', 1067, 45, 'asphalt']]),
  A('YXT', 'CYXT', 'Northwest Regional Airport', 'Terrace', 54.4685, -128.5762, 217, 'regional',
    [['15/33', 2285, 61, 'asphalt'], ['03/21', 1067, 45, 'asphalt']]),
  A('YPR', 'CYPR', 'Prince Rupert Airport', 'Prince Rupert', 54.2861, -130.4447, 35, 'regional',
    [['13/31', 1829, 61, 'asphalt']],
    { note: 'on Digby Island; bus + ferry link to the city' }),
  A('YYD', 'CYYD', 'Smithers Airport', 'Smithers', 54.8247, -127.1828, 522, 'regional',
    [['15/33', 1524, 45, 'asphalt']]),
  A('YWL', 'CYWL', 'Williams Lake Airport', 'Williams Lake', 52.1831, -122.0542, 940, 'regional',
    [['12/30', 2134, 45, 'asphalt']]),
  A('YQZ', 'CYQZ', 'Quesnel Airport', 'Quesnel', 53.0261, -122.5103, 545, 'regional',
    [['09/27', 1676, 45, 'asphalt']]),
  A('YCG', 'CYCG', 'West Kootenay Regional Airport', 'Castlegar', 49.2964, -117.6325, 495, 'regional',
    [['15/33', 1615, 61, 'asphalt']],
    { note: 'mountain valley approach; weather diversions to Kelowna are a known pattern' }),
  A('YYF', 'CYYF', 'Penticton Airport', 'Penticton', 49.4631, -119.6022, 344, 'regional',
    [['16/34', 1829, 45, 'asphalt']]),
  A('YZT', 'CYZT', 'Port Hardy Airport', 'Port Hardy', 50.6806, -127.3667, 22, 'regional',
    [['11/29', 1524, 45, 'asphalt']]),
  A('YZP', 'CYZP', 'Sandspit Airport', 'Sandspit (Haida Gwaii)', 53.2543, -131.8138, 6, 'regional',
    [['13/31', 1567, 45, 'asphalt']]),
  A('YYE', 'CYYE', 'Fort Nelson Airport', 'Fort Nelson', 58.8364, -122.5961, 382, 'regional',
    [['04/22', 1829, 45, 'asphalt']]),
  A('YDQ', 'CYDQ', 'Dawson Creek Airport', 'Dawson Creek', 55.7422, -120.1833, 655, 'small',
    [['06/24', 1524, 45, 'asphalt'], ['13/31', 1067, 45, 'asphalt']]),
  A('YAZ', 'CYAZ', 'Tofino-Long Beach Airport', 'Tofino', 49.0822, -125.7725, 24, 'small',
    [['16/34', 1524, 45, 'asphalt'], ['11/29', 1372, 45, 'asphalt']]),
  A('YBL', 'CYBL', 'Campbell River Airport', 'Campbell River', 49.9508, -125.2708, 107, 'small',
    [['12/30', 1524, 45, 'asphalt']]),
  A('YPW', 'CYPW', 'Powell River Airport', 'Powell River', 49.8342, -124.5003, 129, 'small',
    [['09/27', 1116, 45, 'asphalt']]),
  A('YRV', 'CYRV', 'Revelstoke Airport', 'Revelstoke', 50.9661, -118.1836, 445, 'small',
    [['12/30', 1463, 45, 'asphalt']]),
  A('YZZ', 'CYZZ', 'Trail Airport', 'Trail', 49.0556, -117.6094, 427, 'small',
    [['16/34', 1204, 45, 'asphalt']]),
  A('QBC', 'CYBD', 'Bella Coola Airport', 'Bella Coola', 52.3875, -126.5964, 35, 'small',
    [['05/23', 1280, 45, 'asphalt']], { note: 'mountain valley approach up the Bella Coola valley' }),
  A('YAA', 'CYAA', 'Anahim Lake Airport', 'Anahim Lake', 52.4525, -125.3033, 1108, 'small',
    [['13/31', 1524, 45, 'asphalt']], { note: 'among the highest airports in BC (~1,108 m)' }),
  A('CZBB', 'CZBB', 'Boundary Bay Airport', 'Delta', 49.0711, -123.0075, 2, 'small',
    [['07/25', 1097, 45, 'asphalt'], ['13/31', 853, 45, 'asphalt']],
    { note: 'flight-training field; local movements dominate' }),
  A('CYNJ', 'CYNJ', 'Langley Regional Airport', 'Langley', 49.1008, -122.6308, 10, 'small',
    [['01/19', 850, 45, 'asphalt'], ['07/25', 792, 45, 'asphalt']]),
  A('CYPK', 'CYPK', 'Pitt Meadows Regional Airport', 'Pitt Meadows', 49.2161, -122.7097, 11, 'small',
    [['08L/26R', 1097, 45, 'asphalt'], ['08R/26L', 762, 45, 'asphalt']]),
  A('CXH', 'CYHC', 'Vancouver Harbour Flight Centre', 'Vancouver', 49.2897, -123.1158, 0, 'seaplane',
    [], { note: 'water aerodrome, Coal Harbour; Harbour Air downtown terminal 1055 Canada Place' }),
  A('YWH', 'CYWH', 'Victoria Harbour Airport', 'Victoria', 48.4228, -123.3875, 0, 'seaplane',
    [], { note: 'water aerodrome, Inner Harbour; terminal 950 Wharf Street' }),
  A('ZNA', null, 'Nanaimo Harbour Water Aerodrome', 'Nanaimo', 49.16, -123.955, 0, 'seaplane',
    [], { note: 'water aerodrome anchor approximate' }),
  A('YVR-S', null, 'YVR South Seaplane Terminal', 'Richmond', 49.176, -123.19, 0, 'seaplane',
    [], { note: 'Fraser River floatplane dock beside YVR; 30 min to Victoria Harbour' }),
]);

export const airportByCode = (code) => BC_AIRPORTS.find((a) => a.iata === code || a.icao === code) || null;

// ---- Planes (modelled cruise speeds, true km/h) ------------------
// Jet cruise Mach 0.78-0.79 is ~833-838 km/h true airspeed at
// altitude; Q400 high-speed cruise is quoted up to 667 km/h
// but typical regional cruise ~556 km/h is used and labelled.
export const BC_PLANES = freeze([
  freeze({ id: 'b737-max8', name: 'Boeing 737 MAX 8', kind: 'jet', seats: 174, lengthM: 39.5, wingspanM: 35.9, cruiseKmh: 838, cruiseAltM: 11300, approachKmh: 260 }),
  freeze({ id: 'a320neo', name: 'Airbus A320neo', kind: 'jet', seats: 180, lengthM: 37.6, wingspanM: 35.8, cruiseKmh: 833, cruiseAltM: 11300, approachKmh: 260 }),
  freeze({ id: 'b787', name: 'Boeing 787-9', kind: 'widebody', seats: 290, lengthM: 63, wingspanM: 60.1, cruiseKmh: 907, cruiseAltM: 12500, approachKmh: 270 }),
  freeze({ id: 'dash8-q400', name: 'De Havilland Dash 8 Q400', kind: 'turboprop', seats: 78, lengthM: 32.8, wingspanM: 28.4, cruiseKmh: 556, cruiseAltM: 7600, approachKmh: 200, note: 'high-speed cruise quoted to 667 km/h; 556 is the modelled regional cruise' }),
  freeze({ id: 'atr72', name: 'ATR 72-600', kind: 'turboprop', seats: 70, lengthM: 27.2, wingspanM: 27.1, cruiseKmh: 510, cruiseAltM: 6100, approachKmh: 190 }),
  freeze({ id: 'beech1900', name: 'Beechcraft 1900D', kind: 'turboprop', seats: 19, lengthM: 17.6, wingspanM: 17.6, cruiseKmh: 460, cruiseAltM: 5500, approachKmh: 170 }),
  freeze({ id: 'twin-otter', name: 'DHC-6 Twin Otter (floats)', kind: 'floatplane', seats: 19, lengthM: 15.8, wingspanM: 19.8, cruiseKmh: 270, cruiseAltM: 1500, approachKmh: 130, note: 'landplane cruise ~337 km/h; float cruise modelled lower' }),
  freeze({ id: 'single-otter', name: 'DHC-3 Otter (floats)', kind: 'floatplane', seats: 14, lengthM: 12.8, wingspanM: 17.7, cruiseKmh: 240, cruiseAltM: 1200, approachKmh: 120 }),
  freeze({ id: 'beaver', name: 'DHC-2 Beaver (floats)', kind: 'floatplane', seats: 6, lengthM: 9.2, wingspanM: 14.6, cruiseKmh: 210, cruiseAltM: 1000, approachKmh: 110, note: 'charter workhorse; not on Harbour Air scheduled Vancouver-Victoria' }),
  freeze({ id: 'cessna172', name: 'Cessna 172', kind: 'piston', seats: 4, lengthM: 8.3, wingspanM: 11, cruiseKmh: 220, cruiseAltM: 2400, approachKmh: 110 }),
]);
export const planeById = (id) => BC_PLANES.find((p) => p.id === id) || null;

// Flight-phase speed spec for the scene (modelled, true km/h).
export const BC_FLIGHT_PHASES = freeze({
  taxiKmh: 30, takeoffRollKmh: 280, climbKmh: 450,
  descentKmh: 500, finalApproachJetKmh: 260,
  finalApproachTurbopropKmh: 190, finalApproachFloatKmh: 120,
  basis: 'modelled-phase-speeds-not-atc-instructions',
});

// ---- Routes (modelled scheduled pattern) -------------------------
const R_EARTH_KM = 6371;
export function greatCircleKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat); const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R_EARTH_KM * Math.asin(Math.sqrt(h)));
}
// External gateways are destination anchors only (outside BC),
// so YVR long-haul pattern reads true without claiming them.
export const BC_EXTERNAL_GATEWAYS = freeze([
  freeze({ iata: 'YYC', name: 'Calgary International', lat: 51.1315, lon: -114.0103, outsideBc: true }),
  freeze({ iata: 'YEG', name: 'Edmonton International', lat: 53.3097, lon: -113.5797, outsideBc: true }),
  freeze({ iata: 'YYZ', name: 'Toronto Pearson', lat: 43.6777, lon: -79.6248, outsideBc: true }),
  freeze({ iata: 'SEA', name: 'Seattle-Tacoma', lat: 47.4502, lon: -122.3088, outsideBc: true }),
  freeze({ iata: 'HKG', name: 'Hong Kong International', lat: 22.308, lon: 113.9185, outsideBc: true }),
  freeze({ iata: 'SYD', name: 'Sydney Kingsford Smith', lat: -33.9399, lon: 151.1753, outsideBc: true }),
]);
const endpoint = (code) => airportByCode(code)
  || BC_EXTERNAL_GATEWAYS.find((g) => g.iata === code) || null;

const ROUTE_PAIRS = [
  ['YVR', 'YYJ', 'dash8-q400'], ['YVR', 'YLW', 'dash8-q400'],
  ['YVR', 'YCD', 'dash8-q400'], ['YVR', 'YQQ', 'dash8-q400'],
  ['YVR', 'YKA', 'dash8-q400'], ['YVR', 'YXS', 'b737-max8'],
  ['YVR', 'YXC', 'dash8-q400'], ['YVR', 'YXT', 'dash8-q400'],
  ['YVR', 'YPR', 'dash8-q400'], ['YVR', 'YYD', 'dash8-q400'],
  ['YVR', 'YWL', 'dash8-q400'], ['YVR', 'YZT', 'beech1900'],
  ['YVR', 'YZP', 'dash8-q400'], ['YVR', 'YXJ', 'dash8-q400'],
  ['YVR', 'YCG', 'dash8-q400'], ['YVR', 'YQZ', 'beech1900'],
  ['YLW', 'YYJ', 'dash8-q400'], ['YLW', 'YXS', 'beech1900'],
  ['YYJ', 'YXS', 'dash8-q400'], ['YXX', 'YLW', 'b737-max8'],
  ['YXS', 'YXT', 'beech1900'], ['YXS', 'YYE', 'beech1900'],
  ['CXH', 'YWH', 'twin-otter'], ['YVR-S', 'YWH', 'single-otter'],
  ['CXH', 'ZNA', 'single-otter'],
  ['YVR', 'YYC', 'b737-max8'], ['YVR', 'YEG', 'b737-max8'],
  ['YVR', 'YYZ', 'b737-max8'], ['YVR', 'SEA', 'dash8-q400'],
  ['YVR', 'HKG', 'b787'], ['YVR', 'SYD', 'b787'],
  ['YLW', 'YYC', 'dash8-q400'], ['YYJ', 'YYC', 'b737-max8'],
];
export const BC_AIR_ROUTES = freeze(ROUTE_PAIRS.map(([from, to, planeId]) => {
  const a = endpoint(from); const b = endpoint(to); const plane = planeById(planeId);
  const km = greatCircleKm(a, b);
  // Modelled block time: cruise + 25 min taxi/climb/descent
  // allowance (12 min for floatplanes). Labelled modelled.
  const allowanceMin = plane.kind === 'floatplane' ? 12 : 25;
  return freeze({
    from, to, planeId, planeName: plane.name, km,
    cruiseKmh: plane.cruiseKmh, cruiseAltM: plane.cruiseAltM,
    modelledMinutes: Math.round((km / plane.cruiseKmh) * 60) + allowanceMin,
    outsideBc: Boolean(b.outsideBc),
    basis: 'modelled-scheduled-pattern-not-live-not-timetable',
  });
}));

const M_PER_DEG_LAT = 111190;
const mPerDegLon = (lat) => 111320 * Math.cos((lat * Math.PI) / 180);
export function bcNearestAirport(lat, lon) {
  let best = null;
  for (const a of BC_AIRPORTS) {
    const d = Math.hypot((a.lat - lat) * M_PER_DEG_LAT, (a.lon - lon) * mPerDegLon(lat));
    if (!best || d < best.distM) best = { ...a, distM: Math.round(d) };
  }
  return best;
}

export const BC_AIRPORT_LAYER = freeze({
  airports: BC_AIRPORTS,
  planes: BC_PLANES,
  routes: BC_AIR_ROUTES,
  externalGateways: BC_EXTERNAL_GATEWAYS,
  flightPhases: BC_FLIGHT_PHASES,
  airportByCode, planeById, greatCircleKm, nearestAirport: bcNearestAirport,
  summary: freeze({
    airports: BC_AIRPORTS.length,
    large: BC_AIRPORTS.filter((a) => a.type === 'large').length,
    regional: BC_AIRPORTS.filter((a) => a.type === 'regional').length,
    small: BC_AIRPORTS.filter((a) => a.type === 'small').length,
    seaplane: BC_AIRPORTS.filter((a) => a.type === 'seaplane').length,
    runways: BC_AIRPORTS.reduce((n, a) => n + a.runways.length, 0),
    longestRunwayM: Math.max(...BC_AIRPORTS.map((a) => a.longestRunwayM)),
    planes: BC_PLANES.length,
    routes: BC_AIR_ROUTES.length,
    bcInternalRoutes: BC_AIR_ROUTES.filter((r) => !r.outsideBc).length,
    openDataBcAirfieldsApprox: 420,
    bcAirportsLayerSites: 451,
    basis: 'curated OurAirports-pattern subset + StatsCan traffic where published; NAV CANADA CFS not copied, disagreements flagged; not for navigation',
  }),
});
