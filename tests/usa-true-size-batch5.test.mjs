// tests/usa-true-size-batch5.test.mjs — Master World USA batch 5
// (Dec 26 2026): North Dakota/South Dakota/Nebraska/Kansas
// true-size worlds,
// Layers 0-10 + Airports + register, same stack as Canada
// provinces; ENTER from Master World; Canada unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { ND_TRUE_SIZE } from '../lib/north-dakota/true-size.js';
import { SD_TRUE_SIZE } from '../lib/south-dakota/true-size.js';
import { NE_TRUE_SIZE } from '../lib/nebraska/true-size.js';
import { KS_TRUE_SIZE } from '../lib/kansas/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  USA_STATES, BUILT_STATE_WORLDS, stateAt, searchMasterWorld,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: ND_TRUE_SIZE, slug: 'north-dakota', spawn: 'Fargo',
    plotted: 242, registered: 919, peak: [46.387, -103.302, 1000],
    lake: [47.5, -101.8, 'Lake Sakakawea'], airport: 'FAR', runway: 2744,
    stations: 9, seats: 50, landAt: [46.8083, -100.7837] },
  { D: SD_TRUE_SIZE, slug: 'south-dakota', spawn: 'Sioux Falls',
    plotted: 286, registered: 1032, peak: [43.866, -103.53, 2100],
    lake: [44.9, -100.4, 'Lake Oahe'], airport: 'FSD', runway: 2743,
    stations: 9, seats: 60 },
  { D: NE_TRUE_SIZE, slug: 'nebraska', spawn: 'Omaha',
    plotted: 450, registered: 1255, peak: [41.007, -104.03, 1550],
    lake: [41.25, -101.7, 'Lake McConaughy'], airport: 'OMA', runway: 2896,
    stations: 8, seats: 90 },
  { D: KS_TRUE_SIZE, slug: 'kansas', spawn: 'Wichita',
    plotted: 556, registered: 2025, peak: [39.022, -102.037, 1150],
    lake: [39.1, -96.9, 'Milford Lake'], airport: 'ICT', runway: 3140,
    stations: 9, seats: 100 },
];

for (const { D, slug, spawn, plotted, registered, peak, lake, airport, runway, stations, seats, landAt } of STATES) {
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
  const landPoint = landAt || [spawnPlace.lat, spawnPlace.lon];
  ok(D.isProvinceLand(landPoint[0], landPoint[1]), `${slug} land point on land`);
  ok(D.elevationLatLon(peak[0], peak[1]) > peak[2], `${slug} highest peak true height`);
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnPlace.elevM) < 1,
    `${slug} spawn flattened to true elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  // Layer 2 water.
  ok(D.water.summary.lakes >= 12 && D.water.summary.rivers >= 12, `${slug} water counts`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  // Layer 4 roads (real TIGER centrelines).
  ok(D.roads.summary.routes >= 70, `${slug} numbered routes`);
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
ok(stateAt(46.8083, -100.7837)?.slug === 'north-dakota', 'stateAt Bismarck');
ok(stateAt(43.546, -96.7313)?.slug === 'south-dakota', 'stateAt Sioux Falls');
ok(stateAt(41.2565, -95.9345)?.slug === 'nebraska', 'stateAt Omaha');
ok(stateAt(37.6872, -97.3301)?.slug === 'kansas'
  && stateAt(37.6872, -97.3301).route === '/kansas', 'Kansas built in batch 5');
ok(stateAt(43.2081, -71.5376)?.slug === 'new-hampshire'
  && stateAt(43.2081, -71.5376).route === '/new-hampshire', 'New Hampshire built in batch 12 — USA complete');
for (const [q, slug] of [['North Dakota', 'north-dakota'],
  ['South Dakota', 'south-dakota'], ['Nebraska', 'nebraska'],
  ['Kansas', 'kansas'], ['Fargo', 'north-dakota'],
  ['Sioux Falls', 'south-dakota'], ['Omaha', 'nebraska'],
  ['Wichita', 'kansas']]) {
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

console.log(`usa-true-size-batch5: ${checks} checks passed`);
