// tests/usa-true-size-batch2.test.mjs — Master World USA batch 3
// (Dec 26 2026): Utah/Montana/Wyoming/Colorado true-size worlds,
// Layers 0-10 + Airports + register, same stack as Canada
// provinces; ENTER from Master World; Canada unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { UT_TRUE_SIZE } from '../lib/utah/true-size.js';
import { MT_TRUE_SIZE } from '../lib/montana/true-size.js';
import { WY_TRUE_SIZE } from '../lib/wyoming/true-size.js';
import { CO_TRUE_SIZE } from '../lib/colorado/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  USA_STATES, BUILT_STATE_WORLDS, stateAt, searchMasterWorld,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: UT_TRUE_SIZE, slug: 'utah', spawn: 'Salt Lake City',
    plotted: 327, registered: 4258, peak: [40.776, -110.372, 4050],
    lake: [41.15, -112.6, 'Great Salt Lake'], airport: 'SLC', runway: 3658,
    stations: 7, seats: 20 },
  { D: MT_TRUE_SIZE, slug: 'montana', spawn: 'Billings',
    plotted: 304, registered: 2074, peak: [45.163, -109.808, 3850],
    lake: [47.87, -114.1, 'Flathead Lake'], airport: 'BIL', runway: 3206,
    stations: 11, seats: 30 },
  { D: WY_TRUE_SIZE, slug: 'wyoming', spawn: 'Cheyenne',
    plotted: 158, registered: 609, peak: [43.184, -109.654, 4150],
    lake: [44.55, -110.4, 'Yellowstone Lake'], airport: 'CPR', runway: 3098,
    stations: 7, seats: 15 },
  { D: CO_TRUE_SIZE, slug: 'colorado', spawn: 'Denver',
    plotted: 413, registered: 1933, peak: [39.118, -106.445, 4350],
    lake: [38.47, -107.33, 'Blue Mesa Reservoir'], airport: 'DEN', runway: 4877,
    stations: 13, seats: 40 },
];

for (const { D, slug, spawn, plotted, registered, peak, lake, airport, runway, stations, seats } of STATES) {
  // Generic region-world identity.
  ok(D.slug === slug && D.country === 'United States', `${slug} identity`);
  ok(D.regionKind === 'state' && D.registerNoun === 'places', `${slug} generic fields`);
  ok(D.flag === `/flags/us-${slug}.png`, `${slug} actual flag`);
  ok(fs.existsSync(`public/flags/us-${slug}.png`), `${slug} flag file exists`);
  ok(D.spawnPlace === spawn && D.placeByName(spawn), `${slug} spawn ${spawn}`);
  // Layer 0 register: plotted subset of full register, honest counts.
  ok(D.register.length === plotted, `${slug} register plotted ${plotted}`);
  ok(D.registerMeta.registerTotal === registered, `${slug} register total ${registered}`);
  ok(D.registerMeta.total === plotted && plotted < registered,
    `${slug} plotted subset named, remainder registered`);
  for (const e of D.register) {
    ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `${slug} coords ${e.name}`);
    ok(e.lat >= D.bounds.latMin - 0.6 && e.lat <= D.bounds.latMax + 0.6
      && e.lon >= D.bounds.lonMin - 0.6 && e.lon <= D.bounds.lonMax + 0.6,
    `${slug} in bounds ${e.name}`);
    ok(e.placement && e.placement.footprintRadiusM > 0, `${slug} placement ${e.name}`);
  }
  ok(D.register.some((e) => e.type === 'State capital'), `${slug} capital plotted`);
  ok(D.register.filter((e) => e.type === 'County seat').length >= seats,
    `${slug} county seats plotted`);
  // Layer 3 placement accounting.
  ok(D.placementSummary.inside + D.placementSummary.outsideOutline === plotted,
    `${slug} placement accounting`);
  ok(D.placementSummary.inside > plotted * 0.85, `${slug} most points inside outline`);
  ok(D.placementSummary.corrected === 0, `${slug} nothing silently moved`);
  // Layer 1 terrain true size.
  const spawnPlace = D.placeByName(spawn);
  ok(D.isProvinceLand(spawnPlace.lat, spawnPlace.lon), `${slug} spawn on land`);
  ok(D.elevationLatLon(peak[0], peak[1]) > peak[2], `${slug} highest peak true height`);
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnPlace.elevM) < 1,
    `${slug} spawn flattened to true elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  // Layer 2 water.
  ok(D.water.summary.lakes >= 12 && D.water.summary.rivers >= 12, `${slug} water counts`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  // Layer 4 roads (real TIGER centrelines).
  ok(D.roads.summary.routes >= 80, `${slug} numbered routes`);
  ok(D.roads.summary.highwayKm > 10000, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched >= 30, `${slug} curated streets matched`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, `${slug} modelled streetlights`);
  // Layer 5 rail (real TIGER track, curated passenger stations).
  ok(D.rail.summary.trackKm > 2400, `${slug} track km`);
  ok(D.rail.summary.stations === stations, `${slug} passenger stations`);
  ok(D.rail.summary.freightStations === 0, `${slug} freight stations honest none`);
  ok(D.rail.trainRuns().length >= 3, `${slug} modelled trains on real paths`);
  const st0 = D.rail.stations[0];
  ok(st0 && D.rail.nearestStation(st0.lat, st0.lon), `${slug} nearest station lookup`);
  // Layers 6-10 + airports, wraps on every marker/mover.
  const ids = D.extraLayers.map((l) => l.id);
  assert.deepStrictEqual(ids,
    ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']);
  checks++;
  ok(D.wraps.length === 60, `${slug} 60 wrap surfaces`);
  const wrapIds = new Set(D.wraps.map((w) => w.id));
  for (const layer of D.extraLayers) {
    ok(layer.markers.length > 0 && layer.labels.length > 0,
      `${slug} ${layer.id} markers+labels`);
    for (const m of [...layer.markers, ...layer.movers])
      ok(m.wrap && wrapIds.has(m.wrap), `${slug} ${layer.id} marker wrap ${m.wrap}`);
  }
  const airports = D.extraLayers.find((l) => l.id === 'airports');
  ok(airports.labels.some((l) => l.text.startsWith(`${airport} ·`)
    && l.sub.includes(runway.toLocaleString())), `${slug} ${airport} true runway`);
  ok(airports.movers.length >= 9, `${slug} modelled air routes`);
  const life = D.extraLayers.find((l) => l.id === 'life');
  ok(life.movers.length > 100, `${slug} population traffic/pedestrians modelled`);
  // INFO honesty: every layer named, modelled labelled.
  ok(D.infoLines.length === 13, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'TIGER', 'GeoNames'])
    ok(info.includes(word), `${slug} info names ${word}`);
  // Portals: Master World + neighbour + elevator, no dead routes.
  ok(D.portals.some((p) => p.route === '/rem/master-world'), `${slug} Master World portal`);
  for (const p of D.portals)
    ok(fs.existsSync(`app${p.route}/page.jsx`), `${slug} portal route exists ${p.route}`);
  // Route page exists and renders the shared true-size page
  // (joystick/free roam, search, plain circle orbs, STATS via
  // ControlsCore — identical handling to Canada provinces).
  const page = fs.readFileSync(`app/${slug}/page.jsx`, 'utf8');
  ok(page.includes('TrueSizeProvincePage'), `${slug} shared page`);
  ok(UNIVERSAL_REALM_ROUTES.includes(`/${slug}`), `${slug} universal realm route`);
  ok(searchDirectory(D.name).some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada provinces`);
}

// Master World ENTER: only built states carry a route.
assert.deepStrictEqual(Object.keys(BUILT_STATE_WORLDS).sort(),
  ['alabama', 'alaska', 'arizona', 'arkansas', 'california', 'colorado',
   'connecticut', 'delaware', 'district-of-columbia', 'florida', 'georgia',
   'hawaii', 'idaho', 'illinois', 'indiana', 'iowa', 'kansas', 'kentucky',
   'louisiana', 'maine', 'maryland', 'massachusetts', 'michigan', 'minnesota',
   'mississippi', 'missouri', 'montana', 'nebraska', 'nevada', 'new-hampshire',
   'new-jersey', 'new-mexico', 'new-york', 'north-carolina', 'north-dakota',
   'ohio', 'oklahoma', 'oregon', 'pennsylvania', 'rhode-island',
   'south-carolina', 'south-dakota', 'tennessee', 'texas', 'utah', 'vermont',
   'virginia', 'washington', 'west-virginia', 'wisconsin', 'wyoming']);
checks++;
for (const st of USA_STATES) {
  if (BUILT_STATE_WORLDS[st.slug]) {
    ok(st.route === `/${st.slug}` && st.spawn, `${st.slug} ENTER route + spawn`);
  } else {
    ok(!st.route, `${st.slug} unbuilt: no dead ENTER`);
  }
}
ok(stateAt(40.7608, -111.891)?.slug === 'utah', 'stateAt Salt Lake City');
ok(stateAt(45.7833, -108.5007)?.slug === 'montana', 'stateAt Billings');
ok(stateAt(41.14, -104.8202)?.slug === 'wyoming', 'stateAt Cheyenne');
ok(stateAt(39.7392, -104.9903)?.slug === 'colorado', 'stateAt Denver');
ok(stateAt(43.2081, -71.5376)?.slug === 'new-hampshire'
  && stateAt(43.2081, -71.5376).route === '/new-hampshire', 'New Hampshire built in batch 12 — USA complete');
for (const [q, slug] of [['Utah', 'utah'], ['Montana', 'montana'],
  ['Wyoming', 'wyoming'], ['Colorado', 'colorado'],
  ['Salt Lake City', 'utah'], ['Billings', 'montana'],
  ['Cheyenne', 'wyoming'], ['Denver', 'colorado']]) {
  const hit = searchMasterWorld(q).find((r) => r.slug === slug);
  ok(hit && hit.route === `/${slug}`, `Master World search ${q} -> ENTER`);
}

// Canada unbroken by the generic extraction.
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(ON_TRUE_SIZE.register.length === 444 && ON_TRUE_SIZE.infoLines.length === 13,
  'Ontario register/info intact');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

console.log(`usa-true-size-batch3: ${checks} checks passed`);
