// British Columbia exact mirror (Merlin, Dec 22 2026): projection
// ordering at true relative positions, researched layer counts
// (geography, rail/trains, forest zones, bridges, dams, ports,
// parks, farms, tunnels, water/sewer, caves, ferry terminals,
// train stations, picnic-table counts), labels present, honest
// researched-vs-estimate picnic signs, scene/page wiring guards.
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BC_PLACES, BC_ROADS, BC_RAILWAYS, BC_RIVERS, BC_LAKES, BC_MOUNTAINS,
  BC_RANGES, BC_REGIONS, BC_FOREST_ZONES, BC_BRIDGES, BC_DAMS, BC_PORTS,
  BC_PARKS, BC_FARMS, BC_LANDMARKS, BC_FERRIES, BC_TUNNELS,
  BC_WATER_SYSTEMS, BC_CAVES, BC_FERRY_TERMINALS, BC_TRAIN_STATIONS,
  BC_PICNIC_SITES, BC_STREETS, BC_STREET_TYPES, BC_STREET_CITIES,
  BC_ADDRESS_PLAQUES, streetsForCity, streetPoints, streetAddressAt,
  BC_COMPASS_SIGHTS, BC_PORTALS,
  placeByName, project, unproject, isBcLandLatLon, isWaterLatLon,
  elevationLatLon, forestZoneAt, bcSummary,
} from '../lib/british-columbia/geography.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

// ---- Projection ordering (north = -z, east = +x) ----
const van = placeByName('Vancouver');
const vic = placeByName('Victoria');
assert.ok(vic.z > van.z && vic.x < van.x, 'Victoria is SW of Vancouver');
assert.ok(placeByName('Prince George').z < placeByName('Kamloops').z,
  'Prince George is north of Kamloops');
assert.ok(placeByName('Cranbrook').x > placeByName('Kelowna').x,
  'Cranbrook is east of Kelowna');
const haidaGwaii = BC_REGIONS.find((r) => r.name === 'Haida Gwaii');
assert.ok(haidaGwaii.x < van.x && haidaGwaii.z < van.z, 'Haida Gwaii is NW of Vancouver');
assert.ok(placeByName('Fraser Lake').x < placeByName('Prince George').x,
  'Fraser Lake is west of Prince George');
assert.ok(placeByName('Fort St John').z < placeByName('Prince George').z,
  'Fort St John is north of Prince George');
assert.ok(placeByName('Tofino').x < placeByName('Nanaimo').x, 'Tofino is west of Nanaimo');
const roundTrip = unproject(...Object.values(project(54.0569, -124.8519)));
assert.ok(Math.abs(roundTrip.lat - 54.0569) < 1e-9, 'project/unproject round-trip lat');
assert.ok(Math.abs(roundTrip.lon - -124.8519) < 1e-9, 'project/unproject round-trip lon');

// ---- Counts per researched layer ----
const s = bcSummary();
assert.equal(s.places, 31, '31 cities/towns');
assert.equal(s.roads, 10, '10 highways');
assert.equal(s.railways, 9, '9 rail lines');
assert.equal(s.rivers, 11, '11 rivers');
assert.ok(s.lakes >= 15, 'at least 15 lakes');
assert.equal(s.mountains, 8, '8 labelled peaks');
assert.equal(s.ranges, 11, '11 labelled ranges');
assert.equal(s.forestZones, 9, '9 forest zones');
assert.equal(s.bridges, 12, '12 bridges/tunnel crossings');
assert.equal(s.dams, 10, '10 dams');
assert.equal(s.powerLines, 5, '5 transmission lines');
assert.equal(s.ports, 8, '8 ports');
assert.equal(s.parks, 16, '16 parks');
assert.equal(s.farms, 9, '9 farm regions');
assert.equal(s.landmarks, 10, '10 landmarks');
assert.equal(s.ferries, 14, '14 ferry routes');
assert.equal(s.tunnels, 19, '19 tunnels');
assert.equal(s.waterSystems, 14, '14 water/sewer systems');
assert.equal(s.caves, 9, '9 caves/natural bridges');
assert.equal(s.ferryTerminals, 28, '28 ferry terminals');
assert.equal(s.trainStations, 36, '36 train stations');
assert.equal(s.picnicSites, 23, '23 picnic sites');
assert.equal(s.portals, 3, '3 portals');
assert.equal(s.compassSights, 16, '16 compass sights');

// ---- Required labels present ----
const requiredPlaces = [
  'Vancouver', 'Victoria', 'Surrey', 'Burnaby', 'Richmond', 'Kelowna',
  'Kamloops', 'Prince George', 'Nanaimo', 'Abbotsford', 'Chilliwack',
  'Whistler', 'Squamish', 'Prince Rupert', 'Terrace', 'Smithers', 'Quesnel',
  'Williams Lake', 'Vernon', 'Penticton', 'Cranbrook', 'Nelson',
  'Revelstoke', 'Fort St John', 'Dawson Creek', 'Campbell River',
  'Port Hardy', 'Tofino', 'Fraser Lake', 'Burns Lake', 'Vanderhoof',
];
for (const name of requiredPlaces) assert.ok(placeByName(name), `place ${name}`);
const roadText = BC_ROADS.map((r) => r.name).join(' | ');
for (const hwy of ['Hwy 1', 'Trans-Canada', 'Hwy 5', 'Coquihalla', 'Hwy 97',
  'Hwy 16', 'Yellowhead', 'Hwy 99', 'Sea-to-Sky', 'Hwy 3', 'Crowsnest',
  'Hwy 101', 'Sunshine Coast', 'Hwy 19', 'Hwy 37', 'Hwy 95']) {
  assert.ok(roadText.includes(hwy), `road label ${hwy}`);
}
const railText = BC_RAILWAYS.map((r) => `${r.name} ${r.train}`).join(' | ');
for (const t of ['CN', 'CPKC', 'BC Rail', 'SkyTrain Expo', 'SkyTrain Millennium',
  'SkyTrain Canada', 'West Coast Express', 'Rocky Mountaineer', 'VIA The Canadian',
  'VIA Jasper–Prince Rupert', 'former route']) {
  assert.ok(railText.includes(t), `rail label ${t}`);
}
const mountainText = BC_MOUNTAINS.map((m) => m.name).join(' | ');
for (const m of ['Mount Waddington', 'Mount Robson', 'Whistler Mountain',
  'Blackcomb Peak', 'Mount Garibaldi', 'Mount Baker (USA)']) {
  assert.ok(mountainText.includes(m), `mountain label ${m}`);
}
const zoneText = BC_FOREST_ZONES.map((z) => z.name).join(' | ');
for (const z of ['Coastal Temperate Rainforest', 'Interior Douglas-fir',
  'Boreal', 'Subalpine', 'Garry Oak', 'Ponderosa', 'Cedar–Hemlock']) {
  assert.ok(zoneText.includes(z), `forest zone ${z}`);
}
const infraText = [
  ...BC_BRIDGES, ...BC_DAMS, ...BC_PORTS, ...BC_PARKS, ...BC_FARMS,
  ...BC_LANDMARKS, ...BC_TUNNELS, ...BC_WATER_SYSTEMS, ...BC_CAVES,
  ...BC_FERRY_TERMINALS, ...BC_TRAIN_STATIONS,
].map((i) => i.name).join(' | ');
for (const name of ['Lions Gate Bridge', 'Ironworkers Memorial Bridge',
  'Alex Fraser Bridge', 'Port Mann Bridge', 'stal̕əw̓asəm Bridge',
  'Golden Ears Bridge', 'George Massey Tunnel', 'W.R. Bennett Bridge',
  'W.A.C. Bennett Dam', 'Peace Canyon Dam', 'John Horgan Dam (Site C)',
  'Mica Dam', 'Revelstoke Dam', 'Kemano', 'Port of Vancouver',
  'Port of Prince Rupert', 'Kitimat', 'Port of Stewart', 'BC Place',
  'Canada Place Sails', 'BC Parliament Buildings', 'Empress Hotel',
  'Garibaldi Provincial Park', 'Strathcona Provincial Park',
  'Wells Gray Provincial Park', 'Pacific Rim', 'Yoho National Park',
  'Tweedsmuir', 'Tatshenshini', 'Fraser Valley Dairy',
  'Okanagan Orchards', 'Peace River Grain', 'Pemberton Seed Potatoes',
  'Cassiar Tunnel', 'Spiral Tunnels', 'Connaught Tunnel',
  'Quintette / Othello Tunnels', 'Fraser Canyon Tunnels',
  'Dunsmuir Tunnel', 'Kemano Tunnels', 'Site C Diversion Tunnels',
  'Capilano Reservoir', 'Seymour Reservoir', 'Coquitlam Reservoir',
  'Annacis Island Wastewater', 'Iona Island Wastewater',
  'McLoughlin Point', 'Iona Outfall', 'Horne Lake Caves', 'Cody Caves',
  'Nakimu Caves', 'Upana Caves', 'Tsawwassen Ferry Terminal',
  'Swartz Bay Ferry Terminal', 'Horseshoe Bay Ferry Terminal',
  'Departure Bay Ferry Terminal', 'Duke Point Ferry Terminal',
  'Langdale Ferry Terminal', 'Earls Cove Ferry Terminal',
  'Saltery Bay Ferry Terminal', 'Skidegate Ferry Terminal',
  'Bella Coola Ferry Terminal', 'Crofton Ferry Terminal',
  'Vesuvius Bay Ferry Terminal', 'Brentwood Bay Ferry Terminal',
  'Mill Bay Ferry Terminal', 'Balfour Ferry Terminal',
  'Kootenay Bay Ferry Terminal', 'Francois Lake Ferry Terminal',
  'Pacific Central Station', 'Waterfront Station', 'Mission City Station',
  'Kamloops North Station', 'Prince George Station',
  'Prince Rupert Station', 'Quesnel Station', 'Williams Lake Station',
  'Squamish Station', 'Whistler Station', 'Nelson Station',
  'Cranbrook Station', 'Golden Station', 'Revelstoke Station',
  'Salmon Arm Station']) {
  assert.ok(infraText.includes(name), `infra label ${name}`);
}
const riverText = BC_RIVERS.map((r) => r.name).join(' | ');
for (const r of ['Fraser River', 'Thompson River', 'Columbia River',
  'Skeena River', 'Peace River', 'Nechako River', 'Nass River',
  'Stikine River', 'Kootenay River', 'Quesnel River', 'Chilcotin River']) {
  assert.ok(riverText.includes(r), `river ${r}`);
}
const lakeText = BC_LAKES.map((l) => l.name).join(' | ');
for (const l of ['Okanagan Lake', 'Shuswap Lake', 'Kootenay Lake',
  'Arrow Lakes', 'Williston Lake', 'Babine Lake', 'Stuart Lake',
  'Francois Lake', 'Atlin Lake', 'Harrison Lake', 'Cowichan Lake']) {
  assert.ok(lakeText.includes(l), `lake ${l}`);
}
assert.deepEqual(BC_PORTALS.map((p) => p.route),
  ['/skyscraper', '/renewal', '/atlantis'], 'portal routes');
const sightLabels = BC_COMPASS_SIGHTS.map((c) => c.label).join(' | ');
for (const label of ['Fraser Lake', 'Lions Gate Bridge', 'W.A.C. Bennett Dam',
  'Port of Vancouver', 'Garibaldi Park', 'Mount Robson', 'Haida Gwaii']) {
  assert.ok(sightLabels.includes(label), `compass sight ${label}`);
}

// ---- Land / water / elevation / forest classification ----
for (const p of BC_PLACES) {
  assert.ok(isBcLandLatLon(p.lat, p.lon), `${p.name} sits on BC land`);
}
assert.ok(isWaterLatLon(49.45, -124.15), 'Strait of Georgia is water');
assert.ok(isWaterLatLon(49.6, -129.5), 'Pacific Ocean is water');
assert.ok(isWaterLatLon(53.3, -130.9), 'Hecate Strait is water');
assert.ok(isBcLandLatLon(53.65, -132.45), 'Haida Gwaii is land');
assert.ok(isBcLandLatLon(49.65, -125.6), 'Vancouver Island is land');
assert.ok(elevationLatLon(51.383, -125.263) > 3000, 'Waddington stands high');
assert.ok(elevationLatLon(53.11, -119.156) > 3000, 'Robson stands high');
assert.ok(elevationLatLon(49.2827, -123.1207) < 300, 'Vancouver sits low');
for (const zone of BC_FOREST_ZONES) {
  const elev = elevationLatLon(zone.lat, zone.lon);
  assert.equal(forestZoneAt(zone.lat, zone.lon, elev), zone.id,
    `forest sign anchor ${zone.name} classifies as itself`);
}

// ---- Picnic counts: researched exact vs honest estimate ----
const exactSites = BC_PICNIC_SITES.filter((p) => p.exact);
const estimateSites = BC_PICNIC_SITES.filter((p) => !p.exact);
assert.ok(exactSites.length >= 10, 'at least 10 researched exact picnic counts');
assert.ok(estimateSites.length >= 8, 'estimate ranges where unpublished');
for (const p of exactSites) {
  assert.ok(Number.isInteger(p.tables) && p.tables > 0, `${p.name} exact count`);
  assert.ok(p.source && p.source.length > 12, `${p.name} carries its source`);
  assert.ok(p.label.includes(`${p.tables} picnic tables (researched)`),
    `${p.name} sign says researched with the count`);
}
for (const p of estimateSites) {
  assert.ok(p.tablesMin > 0 && p.tablesMax > p.tablesMin,
    `${p.name} is an honest range, never fake exact`);
  assert.ok((p.basis && p.basis.length > 12) || (p.source && p.source.length > 12),
    `${p.name} carries its basis/source`);
  assert.ok(p.label.includes('(estimate)'), `${p.name} sign says estimate`);
}
const cultus = BC_PICNIC_SITES.find((p) => p.name.includes('Cultus Lake'));
assert.equal(cultus.tables, 25, 'Cultus Lake Maple Bay day-use: 25 researched tables');
const christina = BC_PICNIC_SITES.find((p) => p.name.includes('Christina Lake'));
assert.equal(christina.benches, 6, 'Christina Lake: six researched benches');
assert.equal(christina.exact, false, 'Christina "over 30" stays a range, not fake exact');


// ---- City streets + address numbers ----
assert.deepEqual([...new Set(BC_STREETS.map((x) => x.type))].sort(),
  [...BC_STREET_TYPES].sort(), 'all six street types present');
assert.deepEqual([...BC_STREET_CITIES].sort(), [
  'Abbotsford', 'Burnaby', 'Chilliwack', 'Fraser Lake', 'Kamloops',
  'Kelowna', 'Nanaimo', 'Prince George', 'Richmond', 'Surrey',
  'Vancouver', 'Victoria',
], 'street grid cities');
const requiredStreets = {
  Vancouver: ['Granville St', 'Robson St', 'Hastings St', 'West Broadway',
    'East Broadway', 'Burrard St', 'West Georgia St', 'Davie St',
    'Denman St', 'Commercial Dr', 'Main St', 'Kingsway', 'Marine Dr',
    '41st Ave', '49th Ave', 'Oak St', 'Cambie St', 'Arbutus St'],
  Victoria: ['Douglas St', 'Government St', 'Wharf St', 'Belleville St',
    'Yates St', 'Fort St', 'Cook St', 'Quadra St', 'Blanshard St'],
  Kelowna: ['Harvey Ave', 'Bernard Ave', 'Gordon Dr', 'Lakeshore Rd'],
  Kamloops: ['Victoria St', 'Tranquille Rd', 'Columbia St'],
  'Prince George': ['Victoria St', 'George St', '15th Ave',
    'Ospika Blvd', 'Foothills Blvd'],
  Nanaimo: ['Terminal Ave', 'Bowen Rd', 'Rutherford Rd'],
  'Fraser Lake': ['Chowsunket St', 'Carrier Cres', 'Endako Ave',
    'Taluk Ave', 'Nadina Cres', 'Tunasa Cres', 'Francois Dr',
    'Francois Lake Rd'],
};
for (const [city, labels] of Object.entries(requiredStreets)) {
  const have = streetsForCity(city).map((x) => x.label);
  for (const label of labels) {
    assert.ok(have.includes(label), `${city} street ${label}`);
  }
}
assert.ok(!streetsForCity('Fraser Lake').some((x) => x.label === 'Francois Lake Dr'),
  'research correction: Francois Lake Road, not Drive');
for (const street of BC_STREETS) {
  assert.ok(placeByName(street.city), `${street.label} city exists`);
  assert.ok(BC_STREET_TYPES.includes(street.type), `${street.label} type`);
  assert.ok(['NS', 'EW', 'diag', 'curve'].includes(street.orientation),
    `${street.label} orientation`);
  assert.ok(street.from >= 1 && street.to > street.from,
    `${street.city} ${street.label} number range monotonic`);
  assert.equal(street.blocks.length, 3, `${street.label} three block signs`);
  assert.ok(street.blocks[0] < street.blocks[1]
    && street.blocks[1] < street.blocks[2],
  `${street.city} ${street.label} block numbers strictly increasing`);
  assert.ok(street.blocks[0] >= street.from - 99
    && street.blocks[2] <= street.to + 99,
  `${street.label} blocks inside its range`);
  assert.ok(streetAddressAt(street, 0) < streetAddressAt(street, 0.5)
    && streetAddressAt(street, 0.5) < streetAddressAt(street, 1),
  `${street.label} addresses rise along the street`);
  assert.ok(street.rangeLabel.includes(street.label)
    && street.rangeLabel.includes(String(street.from)),
  `${street.label} range label`);
  const pts = streetPoints(street);
  assert.ok(pts.length >= 2, `${street.label} ribbon points`);
  const city = placeByName(street.city);
  for (const pt of pts) {
    assert.ok(Math.hypot(pt.x - city.x, pt.z - city.z) < 32,
      `${street.city} ${street.label} grid stays on its cluster`);
  }
}
// Plaques: six per street, numbers rising, odd west/north (-1),
// even east/south (+1).
for (const street of BC_STREETS) {
  const plaques = BC_ADDRESS_PLAQUES.filter(
    (x) => x.city === street.city && x.street === street.label);
  assert.equal(plaques.length, 6, `${street.city} ${street.label} six plaques`);
  for (let i = 1; i < plaques.length; i++) {
    assert.ok(plaques[i].number > plaques[i - 1].number,
      `${street.label} plaque numbers monotonic`);
  }
  for (const plaque of plaques) {
    assert.equal(plaque.number % 2 === 1, plaque.side < 0,
      `${plaque.address} odd/even side parity`);
    assert.equal(plaque.address, `${plaque.number} ${street.label}`,
      'plaque address format');
  }
}
const granville = BC_STREETS.find(
  (x) => x.city === 'Vancouver' && x.label === 'Granville St');
assert.ok(granville.blocks.some((b) => b >= 1000 && b <= 8000),
  'Granville St carries four-digit block numbers like 1200 Granville St');

// ---- Scene / page wiring guards ----
const scene = read('components/provinces/ProvinceScene.jsx')
  + read('components/british-columbia/BritishColumbiaScene.jsx');
const page = read('app/british-columbia/page.jsx');
for (const needle of ['MirroredRepeatWrapping', 'guardCanvasContext',
  'createGrappleHost', 'D.picnicSites', 'pentagon-benches',
  'D.ferryTerminals', 'D.trainStations', 'D.tunnels',
  'D.waterSystems', 'D.caves', 'D.streets', 'D.addressPlaques',
  'plaqueSprite', 'numbers rise', 'backpack', '__province',
  'AmbientLight']) {
  assert.ok(scene.includes(needle), `scene contains ${needle}`);
}
for (const needle of ['TrueSizeProvincePage', 'BC_TRUE_SIZE',
  'overwrites the compressed/cluttered BC route']) {
  assert.ok(page.includes(needle), `page contains ${needle}`);
}
assert.ok(!page.includes('BritishColumbiaScene'),
  'cluttered compressed BC scene no longer owns main route');
assert.ok(!/magenta|#ff00ff|#f0f\b/i.test(scene), 'scene: zero bare magenta');
assert.ok(!/magenta|#ff00ff|#f0f\b/i.test(page), 'page: zero bare magenta');
const research = fs.readFileSync(
  path.join(root, '..', 'BC-RESEARCH.md'), 'utf8');
for (const needle of ['picnic', 'Cultus Lake', 'Chowsunket',
  'Francois Lake Road', 'Granville', 'Spiral Tunnels',
  'Tsawwassen', 'Pacific Central', 'https://']) {
  assert.ok(research.includes(needle), `research notes contain ${needle}`);
}

console.log('PASS british-columbia', JSON.stringify({
  places: s.places, roads: s.roads, railways: s.railways,
  tunnels: s.tunnels, terminals: s.ferryTerminals,
  stations: s.trainStations, picnicExact: exactSites.length,
  picnicEstimate: estimateSites.length, streets: s.streets,
  streetCities: s.streetCities, addressPlaques: s.addressPlaques,
}));
