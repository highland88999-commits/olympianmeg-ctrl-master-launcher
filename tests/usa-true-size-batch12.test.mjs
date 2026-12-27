// tests/usa-true-size-batch12.test.mjs — Master World USA batch 12
// (Dec 27 2026): New Hampshire/Maine/Alaska/Hawaii true-size
// worlds, completing all 50 states + DC,
// Layers 0-10 + Airports + register, same stack as Canada
// provinces; ENTER from Master World; Canada unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { NH_TRUE_SIZE } from '../lib/new-hampshire/true-size.js';
import { ME_TRUE_SIZE } from '../lib/maine/true-size.js';
import { AK_TRUE_SIZE } from '../lib/alaska/true-size.js';
import { HI_TRUE_SIZE } from '../lib/hawaii/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  USA_STATES, BUILT_STATE_WORLDS, stateAt, searchMasterWorld,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: NH_TRUE_SIZE, slug: 'new-hampshire', spawn: 'Manchester',
    plotted: 249, registered: 1010, peak: [44.27, -71.3, 1900],
    lake: [43.6, -71.4, 'Lake Winnipesaukee'], airport: 'MHT', runway: 2819,
    stations: 12, seats: 8, minRoutes: 70, minRoadKm: 5000, minRailKm: 600 },
  { D: ME_TRUE_SIZE, slug: 'maine', spawn: 'Portland',
    plotted: 430, registered: 2162, peak: [45.9, -68.92, 1600],
    lake: [45.6, -69.7, 'Moosehead Lake'], airport: 'BGR', runway: 3487,
    stations: 12, seats: 14, minRoutes: 100, minRoadKm: 10000, minRailKm: 1800,
    landAt: [44.1004, -70.2148], flatAt: [44.1004, -70.2148, 80] },
  { D: AK_TRUE_SIZE, slug: 'alaska', spawn: 'Anchorage',
    plotted: 250, registered: 1211, peak: [63.07, -151.01, 6000],
    lake: [59.55, -155.0, 'Lake Iliamna'], airport: 'ANC', runway: 3780,
    stations: 12, seats: 9, minRoutes: 10, minRoadKm: 2500, minRailKm: 800,
    insideMin: 0.65 },
  { D: HI_TRUE_SIZE, slug: 'hawaii', spawn: 'Honolulu',
    plotted: 277, registered: 660, peak: [19.82, -155.47, 4100],
    lake: [19.8, -155.46, 'Lake Waiau'], airport: 'HNL', runway: 3767,
    stations: 12, seats: 3, minRoutes: 70, minRoadKm: 2000, minRailKm: 10,
    flatAt: [21.5022, -158.0236, 290] }
];

for (const { D, slug, spawn, plotted, registered, peak, lake, airport, runway, stations, seats, landAt, minRoutes, minRoadKm, minRailKm, regionKind, capitalType, flatAt, flatTol, insideMin } of STATES) {
  // Generic region-world identity.
  ok(D.slug === slug && D.country === 'United States', `${slug} identity`);
  ok(D.regionKind === (regionKind || 'state') && D.registerNoun === 'places', `${slug} generic fields`);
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
  ok(D.register.some((e) => e.type === (capitalType || 'State capital')), `${slug} capital plotted`);
  ok(D.register.filter((e) => e.type === 'County seat').length >= seats,
    `${slug} county seats plotted`);
  // Layer 3 placement accounting.
  ok(D.placementSummary.inside + D.placementSummary.outsideOutline === plotted,
    `${slug} placement accounting`);
  ok(D.placementSummary.inside > plotted * (insideMin || 0.85), `${slug} most points inside outline (Alaska island/panhandle outline simplified, labelled)`);
  ok(D.placementSummary.corrected === 0, `${slug} nothing silently moved`);
  // Layer 1 terrain true size.
  const spawnPlace = D.placeByName(spawn);
  const landPoint = landAt || [spawnPlace.lat, spawnPlace.lon];
  ok(D.isProvinceLand(landPoint[0], landPoint[1]), `${slug} land point on land`);
  ok(D.elevationLatLon(peak[0], peak[1]) > peak[2], `${slug} highest peak true height`);
  if (flatAt) {
    ok(Math.abs(D.elevationLatLon(flatAt[0], flatAt[1]) - flatAt[2]) < 1,
      `${slug} town flattened to true elevation (spawn peak-overlap labelled in INFO)`);
  } else {
    ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnPlace.elevM) < (flatTol || 1),
      `${slug} spawn flattened to true elevation${flatTol ? ' (tiny-district peak overlap labelled in INFO)' : ''}`);
  }
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  // Layer 2 water.
  ok(D.water.summary.lakes >= 12 && D.water.summary.rivers >= 12, `${slug} water counts`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  // Layer 4 roads (real TIGER centrelines).
  ok(D.roads.summary.routes >= minRoutes, `${slug} numbered routes`);
  ok(D.roads.summary.highwayKm > minRoadKm, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched >= 30, `${slug} curated streets matched`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, `${slug} modelled streetlights`);
  // Layer 5 rail (real TIGER track, curated passenger stations).
  ok(D.rail.summary.trackKm > minRailKm, `${slug} track km`);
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
ok(stateAt(43.2081, -71.5376)?.slug === 'new-hampshire'
  && stateAt(43.2081, -71.5376).route === '/new-hampshire', 'New Hampshire built in batch 12');
ok(stateAt(44.3106, -69.7795)?.slug === 'maine'
  && stateAt(44.3106, -69.7795).route === '/maine', 'Maine built in batch 12');
ok(stateAt(61.2181, -149.9003)?.slug === 'alaska'
  && stateAt(61.2181, -149.9003).route === '/alaska', 'Alaska built in batch 12');
ok(stateAt(21.3099, -157.8581)?.slug === 'hawaii'
  && stateAt(21.3099, -157.8581).route === '/hawaii', 'Hawaii built in batch 12');
ok(USA_STATES.length === 51
  && USA_STATES.every((st) => st.route === `/${st.slug}` && st.spawn),
  'USA complete: all 50 states + DC built, no flag-only state left');
for (const [q, slug] of [['New Hampshire', 'new-hampshire'], ['Maine', 'maine'],
  ['Alaska', 'alaska'], ['Hawaii', 'hawaii'], ['Manchester', 'new-hampshire'],
  ['Portland', 'maine'], ['Anchorage', 'alaska'], ['Honolulu', 'hawaii']]) {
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

console.log(`usa-true-size-batch12: ${checks} checks passed`);
