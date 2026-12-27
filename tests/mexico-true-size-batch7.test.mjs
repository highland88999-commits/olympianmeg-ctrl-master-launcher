// tests/mexico-true-size-batch7.test.mjs — Master World Mexico
// batch 7 (Dec 27 2026): Estado de México / Ciudad de México /
// Morelos / Puebla / Tlaxcala true-size worlds, seventh
// contiguous batch of the 32 federal entities, Layers 0-10 +
// Airports + register, same stack as Canada provinces / USA
// states; data sources adapted honestly (GeoNames register,
// OpenStreetMap roads/rail, OurAirports); ENTER from Master
// World Mexico; Canada/USA unbroken. Estado de México flag gap
// honest (flag=null, no faked flag). Ciudad de México built on
// the Distrito Federal outline/flag file already in Master
// World, named honestly today; Metro/Tren Ligero named in INFO,
// not plotted as railway=rail. Morelos rail 0 km honest none;
// Tlaxcala airports 0 honest none (external gateways labelled).
import assert from 'node:assert';
import fs from 'node:fs';
import { EDM_TRUE_SIZE } from '../lib/mexico/true-size.js';
import { CDMX_TRUE_SIZE } from '../lib/distrito-federal/true-size.js';
import { MOR_TRUE_SIZE } from '../lib/morelos/true-size.js';
import { PUE_TRUE_SIZE } from '../lib/puebla/true-size.js';
import { TLA_TRUE_SIZE } from '../lib/tlaxcala/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: EDM_TRUE_SIZE, slug: 'mexico', spawn: 'Toluca', kind: 'state',
    flag: null, plotted: 2740, registered: 8701, peak: [19.108, -99.767, 4500],
    lake: [19.20, -100.17, 'Presa Valle de Bravo'], airport: 'NLU', runway: 4500,
    stations: 12, seats: 90, minRoutes: 1300, minRoadKm: 9000, minRailKm: 1300,
    trains: 4, farOutliers: 2 },
  { D: CDMX_TRUE_SIZE, slug: 'distrito-federal', spawn: 'Ciudad de México',
    kind: 'federal entity', flag: '/flags/americas/mx-distrito-federal.png',
    plotted: 146, registered: 2197, peak: [19.208, -99.258, 3800],
    lake: [19.26, -99.10, 'Xochimilco canals label'], airport: 'MEX', runway: 3952,
    stations: 12, seats: 0, minRoutes: 300, minRoadKm: 2000, minRailKm: 110,
    trains: 3, farOutliers: 0 },
  { D: MOR_TRUE_SIZE, slug: 'morelos', spawn: 'Cuernavaca', kind: 'state',
    flag: '/flags/americas/mx-morelos.png',
    plotted: 542, registered: 2662, peak: [18.99, -99.06, 2200],
    lake: [18.63, -99.27, 'Lago de Tequesquitengo'], airport: 'CVJ', runway: 2798,
    stations: 0, seats: 20, minRoutes: 140, minRoadKm: 1400, minRailKm: 0,
    trains: 0, farOutliers: 2 },
  { D: PUE_TRUE_SIZE, slug: 'puebla', spawn: 'Puebla', kind: 'state',
    flag: '/flags/americas/mx-puebla.png',
    plotted: 2872, registered: 8142, peak: [19.023, -98.622, 5200],
    lake: [18.92, -98.10, 'Presa Manuel Ávila Camacho (Valsequillo)'],
    airport: 'PBC', runway: 3600,
    stations: 12, seats: 110, minRoutes: 500, minRoadKm: 5700, minRailKm: 530,
    trains: 2, farOutliers: 0 },
  { D: TLA_TRUE_SIZE, slug: 'tlaxcala', spawn: 'Tlaxcala', kind: 'state',
    flag: '/flags/americas/mx-tlaxcala.png',
    plotted: 304, registered: 1317, peak: [19.23, -98.03, 4300],
    lake: [19.55, -98.20, 'Presa Atlangatepec'], airport: null, runway: 0,
    stations: 12, seats: 40, minRoutes: 180, minRoadKm: 1400, minRailKm: 270,
    trains: 2, farOutliers: 0 },
];

for (const { D, slug, spawn, kind, flag, plotted, registered, peak, lake, airport,
  runway, stations, seats, minRoutes, minRoadKm, minRailKm, trains, farOutliers } of STATES) {
  ok(D.slug === slug && D.country === 'Mexico', `${slug} identity`);
  ok(D.regionKind === kind && D.registerNoun === 'places', `${slug} generic fields`);
  ok(D.flag === flag, `${slug} flag honest (${flag || 'gap, no faked flag'})`);
  if (flag) ok(fs.existsSync(`public${flag}`), `${slug} flag file exists`);
  ok(D.spawnPlace === spawn && D.placeByName(spawn), `${slug} spawn ${spawn}`);
  ok(D.register.length === plotted, `${slug} register plotted ${plotted}`);
  ok(D.registerMeta.registerTotal === registered, `${slug} register total ${registered}`);
  ok(D.registerMeta.total === plotted && plotted < registered,
    `${slug} plotted subset named, remainder registered`);
  for (const e of D.register) {
    ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `${slug} coords ${e.name}`);
    // Far register outliers (GeoNames admin1 misassignments,
    // Estado de México 2 / Morelos 2) stay plotted at their true
    // register coordinates, named outside-outline, never moved.
    ok((e.lat >= D.bounds.latMin - 0.6 && e.lat <= D.bounds.latMax + 0.6
      && e.lon >= D.bounds.lonMin - 0.6 && e.lon <= D.bounds.lonMax + 0.6)
      || e.placement.inside === false,
    `${slug} in bounds or named outside ${e.name}`);
    ok(e.placement && e.placement.footprintRadiusM > 0, `${slug} placement ${e.name}`);
  }
  ok(D.register.some((e) => /capital/i.test(e.type)), `${slug} capital plotted`);
  ok(D.register.filter((e) => e.type === 'Municipal seat').length >= seats,
    `${slug} municipal seats plotted`);
  ok(D.placementSummary.inside + D.placementSummary.outsideOutline === plotted,
    `${slug} placement accounting`);
  ok(D.placementSummary.inside > plotted * 0.85, `${slug} most points inside outline`);
  ok(D.placementSummary.corrected === 0, `${slug} nothing silently moved`);
  ok(D.register.filter((e) => e.lat < D.bounds.latMin - 0.6
    || e.lat > D.bounds.latMax + 0.6 || e.lon < D.bounds.lonMin - 0.6
    || e.lon > D.bounds.lonMax + 0.6).length === farOutliers,
  `${slug} far register outliers named count ${farOutliers}`);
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
    if (layer.id === 'airports' && !airport) {
      ok(layer.markers.length === 0 && layer.labels.length === 0,
        `${slug} airports honest none, nothing invented`);
    } else {
      ok(layer.markers.length > 0 && layer.labels.length > 0,
        `${slug} ${layer.id} markers+labels`);
    }
    for (const m of [...layer.markers, ...layer.movers])
      ok(m.wrap && wrapIds.has(m.wrap), `${slug} ${layer.id} marker wrap ${m.wrap}`);
  }
  const airports = D.extraLayers.find((l) => l.id === 'airports');
  if (airport) {
    ok(airports.labels.some((l) => l.text.startsWith(`${airport} ·`)
      && l.sub.includes(runway.toLocaleString())), `${slug} ${airport} true runway`);
  } else {
    ok(D.infoLines.join(' ').includes('0 fields in the Tlaxcala extract'),
      `${slug} 0-airport honest label named`);
  }
  ok(airports.movers.length >= 9, `${slug} modelled air routes`);
  const life = D.extraLayers.find((l) => l.id === 'life');
  ok(life.movers.length > 100, `${slug} population traffic/pedestrians modelled`);
  ok(D.infoLines.length === 13, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    '25 of 32 federal entities'])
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
ok(admin1At(mx, 19.2920, -99.6560)?.route === '/mexico',
  'Toluca tap -> Estado de México ENTER');
ok(admin1At(mx, 19.4320, -99.1330)?.route === '/distrito-federal',
  'Ciudad de México tap -> CDMX ENTER');
ok(admin1At(mx, 18.9240, -99.2210)?.route === '/morelos',
  'Cuernavaca tap -> Morelos ENTER');
ok(admin1At(mx, 19.0410, -98.2060)?.route === '/puebla',
  'Puebla tap -> Puebla ENTER');
ok(admin1At(mx, 19.3140, -98.2380)?.route === '/tlaxcala',
  'Tlaxcala tap -> Tlaxcala ENTER');
for (const [q, slug] of [['Estado de México', 'mx-mexico'],
  ['Ciudad de México', 'mx-distrito-federal'], ['Morelos', 'mx-morelos'],
  ['Puebla', 'mx-puebla'], ['Tlaxcala', 'mx-tlaxcala'],
  ['Toluca', 'mx-mexico'], ['Cuernavaca', 'mx-morelos']]) {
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

console.log(`mexico-true-size-batch7: ${checks} checks passed`);
