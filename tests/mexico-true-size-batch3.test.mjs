// tests/mexico-true-size-batch2.test.mjs — Master World Mexico
// batch 3 (Dec 27 2026): Coahuila / Nuevo León /
// Tamaulipas true-size worlds, third contiguous batch of the 32
// federal entities, Layers 0-10 + Airports + register, same stack
// as Canada provinces / USA states; data sources adapted honestly
// (GeoNames register, OpenStreetMap roads/rail, OurAirports);
// ENTER from Master World Mexico; Canada/USA unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { COA_TRUE_SIZE } from '../lib/coahuila/true-size.js';
import { NLE_TRUE_SIZE } from '../lib/nuevo-leon/true-size.js';
import { TAM_TRUE_SIZE } from '../lib/tamaulipas/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: COA_TRUE_SIZE, slug: 'coahuila', spawn: 'Saltillo',
    plotted: 469, registered: 14718, peak: [25.37, -100.80, 3400],
    lake: [29.45, -101.05, 'Presa La Amistad'], airport: 'SLW', runway: 2897,
    stations: 12, seats: 30, minRoutes: 250, minRoadKm: 5000, minRailKm: 1800,
    trains: 3 },
  { D: NLE_TRUE_SIZE, slug: 'nuevo-leon', spawn: 'Monterrey',
    plotted: 553, registered: 15372, peak: [24.87, -100.23, 3400],
    lake: [25.70, -99.47, 'Presa El Cuchillo'],
    airport: 'MTY', runway: 3000,
    // Register carries no PPLA2 municipal-seat entries for
    // Nuevo León (honest gap, named in INFO) — seats floor 0.
    stations: 12, seats: 0, minRoutes: 200, minRoadKm: 5000, minRailKm: 1200,
    trains: 3 },
  { D: TAM_TRUE_SIZE, slug: 'tamaulipas', spawn: 'Ciudad Victoria',
    plotted: 821, registered: 15849, peak: [23.60, -99.80, 2900],
    lake: [24.05, -98.85, 'Presa Vicente Guerrero'],
    airport: 'TAM', runway: 2550,
    stations: 12, seats: 35, minRoutes: 300, minRoadKm: 5000, minRailKm: 900,
    trains: 3 },
];

for (const { D, slug, spawn, plotted, registered, peak, lake, airport,
  runway, stations, seats, minRoutes, minRoadKm, minRailKm, trains } of STATES) {
  ok(D.slug === slug && D.country === 'Mexico', `${slug} identity`);
  ok(D.regionKind === 'state' && D.registerNoun === 'places', `${slug} generic fields`);
  ok(D.flag === `/flags/americas/mx-${slug}.png`, `${slug} actual flag`);
  ok(fs.existsSync(`public/flags/americas/mx-${slug}.png`), `${slug} flag file exists`);
  ok(D.spawnPlace === spawn && D.placeByName(spawn), `${slug} spawn ${spawn}`);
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
  ok(D.register.some((e) => e.type === 'State capital'
    || e.name === 'Saltillo'), `${slug} capital plotted`);
  ok(D.register.filter((e) => e.type === 'Municipal seat').length >= seats,
    `${slug} municipal seats plotted`);
  ok(D.placementSummary.inside + D.placementSummary.outsideOutline === plotted,
    `${slug} placement accounting`);
  ok(D.placementSummary.inside > plotted * 0.85, `${slug} most points inside outline`);
  ok(D.placementSummary.corrected === 0, `${slug} nothing silently moved`);
  const spawnPlace = D.placeByName(spawn);
  ok(D.isProvinceLand(spawnPlace.lat, spawnPlace.lon), `${slug} spawn on land`);
  ok(D.elevationLatLon(peak[0], peak[1]) > peak[2], `${slug} highest peak true height`);
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnPlace.elevM) < 1,
    `${slug} spawn flattened to true elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  ok(D.water.summary.lakes >= 12 && D.water.summary.rivers >= 12, `${slug} water counts`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  // Layer 4 roads: real OpenStreetMap centrelines (ODbL).
  ok(D.roads.summary.source.includes('OpenStreetMap'), `${slug} OSM roads source labelled`);
  ok(D.roads.summary.routes >= minRoutes, `${slug} route/name groups`);
  ok(D.roads.summary.highwayKm > minRoadKm, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched >= 29, `${slug} curated streets matched`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 500, `${slug} modelled streetlights`);
  // Layer 5 rail: real OSM track; heritage depots, no scheduled
  // intercity passenger service in these states.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm >= minRailKm, `${slug} track km`);
  ok(D.rail.summary.stations === stations, `${slug} stations`);
  ok(D.rail.summary.freightStations === 0, `${slug} freight stations honest none`);
  ok(D.rail.trainRuns().length === trains, `${slug} modelled trains on real paths`);
  if (stations > 0) {
    const st0 = D.rail.stations[0];
    ok(st0 && D.rail.nearestStation(st0.lat, st0.lon), `${slug} nearest station lookup`);
  } else {
    ok(D.rail.lines.length === 0 && D.rail.nearestStation(spawnPlace.lat, spawnPlace.lon) === null,
      `${slug} no railway honest none, nothing invented`);
  }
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
  ok(D.infoLines.length === 13, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    '9 of 32 federal entities'])
    ok(info.includes(word), `${slug} info names ${word}`);
  ok(D.portals.some((p) => p.route === '/rem/master-world'), `${slug} Master World portal`);
  for (const p of D.portals)
    ok(fs.existsSync(`app${p.route}/page.jsx`), `${slug} portal route exists ${p.route}`);
  const page = fs.readFileSync(`app/${slug}/page.jsx`, 'utf8');
  ok(page.includes('TrueSizeProvincePage'), `${slug} shared page`);
  ok(UNIVERSAL_REALM_ROUTES.includes(`/${slug}`), `${slug} universal realm route`);
  ok(searchDirectory(D.name).some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada provinces / USA states`);
}

// Master World ENTER: only built Mexico entities carry a route.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const mx = americas.countries.find((c) => c.iso2 === 'MX');
ok(mx.admin1.length === 32, 'Mexico 32 federal entities in Master World');
const built = mx.admin1.filter((a) => a.route);
assert.deepStrictEqual(built.map((a) => a.slug).sort(),
  ['aguascalientes', 'baja-california', 'baja-california-sur', 'campeche',
   'chiapas', 'chihuahua', 'coahuila', 'colima', 'distrito-federal',
   'durango', 'guanajuato', 'guerrero', 'hidalgo', 'jalisco', 'mexico',
   'michoacan', 'morelos', 'nayarit', 'nuevo-leon', 'oaxaca', 'puebla',
   'queretaro', 'quintana-roo', 'san-luis-potosi', 'sinaloa', 'sonora',
   'tabasco', 'tamaulipas', 'tlaxcala', 'veracruz', 'yucatan',
   'zacatecas']);
checks++;
for (const a of mx.admin1) {
  if (a.route) ok(a.route === `/${a.slug}` && a.spawn, `${a.slug} ENTER route + spawn`);
  else ok(!a.route, `${a.slug} unbuilt: no dead ENTER`);
}
ok(admin1At(mx, 25.4232, -101.0053)?.route === '/coahuila',
  'Saltillo tap -> Coahuila ENTER');
ok(admin1At(mx, 25.6866, -100.3161)?.route === '/nuevo-leon',
  'Monterrey tap -> Nuevo León ENTER');
ok(admin1At(mx, 23.7369, -99.1460)?.route === '/tamaulipas',
  'Ciudad Victoria tap -> Tamaulipas ENTER');
for (const [q, slug] of [['Coahuila', 'mx-coahuila'],
  ['Nuevo León', 'mx-nuevo-leon'], ['Tamaulipas', 'mx-tamaulipas'],
  ['Monterrey', 'mx-nuevo-leon']]) {
  const hit = searchMasterWorld(q, americas.countries)
    .find((r) => r.slug === slug);
  ok(hit && hit.route === `/${slug.slice(3)}`
    && hit.detail.includes('ENTER'), `Master World search ${q} -> ENTER`);
}
// Batch 9 built the last four: Mexico complete, ENTER in search.
const tab = searchMasterWorld('Tabasco', americas.countries)
  .find((r) => r.slug === 'mx-tabasco');
ok(tab && tab.route === '/tabasco',
  'Tabasco built (batch 9): Mexico complete 32/32, ENTER in search');
// Estado de México flag gap stays honest (no faked flag).
const edomex = mx.admin1.find((a) => a.slug === 'mexico');
ok(edomex && !edomex.flag && edomex.flagStatus === 'no-flag-found',
  'Estado de Mexico flag gap honest, untouched');

// Canada/USA unbroken.
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(Object.keys(BUILT_STATE_WORLDS).length === 51, 'USA complete 51 built, untouched');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

console.log(`mexico-true-size-batch3: ${checks} checks passed`);
