// tests/usa-true-size-batch1.test.mjs — Master World USA batch 1
// (Dec 26 2026): Washington/Oregon/California true-size worlds,
// Layers 0-10 + Airports + register, same stack as Canada
// provinces; ENTER from Master World; Canada unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { WA_TRUE_SIZE } from '../lib/washington/true-size.js';
import { OR_TRUE_SIZE } from '../lib/oregon/true-size.js';
import { CA_TRUE_SIZE } from '../lib/california/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  USA_STATES, BUILT_STATE_WORLDS, stateAt, searchMasterWorld,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: WA_TRUE_SIZE, slug: 'washington', spawn: 'Seattle',
    plotted: 616, registered: 3311, peak: [46.8523, -121.7603, 4300],
    lake: [47.62, -122.26, 'Lake Washington'], airport: 'SEA', runway: 3627 },
  { D: OR_TRUE_SIZE, slug: 'oregon', spawn: 'Portland',
    plotted: 362, registered: 1602, peak: [45.3735, -121.6959, 3350],
    lake: [42.9446, -122.109, 'Crater Lake'], airport: 'PDX', runway: 3353 },
  { D: CA_TRUE_SIZE, slug: 'california', spawn: 'Los Angeles',
    plotted: 1488, registered: 7564, peak: [36.5785, -118.292, 4350],
    lake: [39.09, -120.03, 'Lake Tahoe'], airport: 'LAX', runway: 3930 },
];

for (const { D, slug, spawn, plotted, registered, peak, lake, airport, runway } of STATES) {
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
  ok(D.register.filter((e) => e.type === 'County seat').length >= 20,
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
  ok(D.water.summary.lakes >= 11 && D.water.summary.rivers >= 11, `${slug} water counts`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  // Layer 4 roads (real TIGER centrelines).
  ok(D.roads.summary.routes >= 100, `${slug} numbered routes`);
  ok(D.roads.summary.highwayKm > 10000, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched >= 25, `${slug} curated streets matched`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, `${slug} modelled streetlights`);
  // Layer 5 rail (real TIGER track, curated passenger stations).
  ok(D.rail.summary.trackKm > 4000, `${slug} track km`);
  ok(D.rail.summary.stations >= 14, `${slug} passenger stations`);
  ok(D.rail.summary.freightStations === 0, `${slug} freight stations honest none`);
  ok(D.rail.trainRuns().length >= 5, `${slug} modelled trains on real paths`);
  ok(D.rail.nearestStation(spawnPlace.lat, spawnPlace.lon), `${slug} nearest station spawn`);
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
ok(stateAt(47.6062, -122.3321)?.slug === 'washington', 'stateAt Seattle');
ok(stateAt(45.5152, -122.6784)?.slug === 'oregon', 'stateAt Portland');
ok(stateAt(34.0522, -118.2437)?.slug === 'california', 'stateAt Los Angeles');
ok(stateAt(43.2081, -71.5376)?.slug === 'new-hampshire'
  && stateAt(43.2081, -71.5376).route === '/new-hampshire', 'New Hampshire built in batch 12 — USA complete');
for (const [q, slug] of [['Washington', 'washington'], ['Oregon', 'oregon'],
  ['California', 'california'], ['Seattle', 'washington'],
  ['Los Angeles', 'california']]) {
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

console.log(`usa-true-size-batch1: ${checks} checks passed`);
