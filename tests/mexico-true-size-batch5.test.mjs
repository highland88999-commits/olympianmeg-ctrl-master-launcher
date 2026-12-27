// tests/mexico-true-size-batch5.test.mjs — Master World Mexico
// batch 5 (Dec 27 2026): Aguascalientes / Guanajuato /
// Querétaro / Hidalgo true-size worlds, fifth contiguous batch of the 32
// federal entities, Layers 0-10 + Airports + register, same stack
// as Canada provinces / USA states; data sources adapted honestly
// (GeoNames register, OpenStreetMap roads/rail, OurAirports);
// ENTER from Master World Mexico; Canada/USA unbroken. Hidalgo
// has 0 curated large/medium IATA airports in the OurAirports
// extract — honest none (Pachuca small field MMPC named in INFO),
// modelled routes are external-gateway overflights, labelled.
import assert from 'node:assert';
import fs from 'node:fs';
import { AGS_TRUE_SIZE } from '../lib/aguascalientes/true-size.js';
import { GTO_TRUE_SIZE } from '../lib/guanajuato/true-size.js';
import { QUE_TRUE_SIZE } from '../lib/queretaro/true-size.js';
import { HID_TRUE_SIZE } from '../lib/hidalgo/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: AGS_TRUE_SIZE, slug: 'aguascalientes', spawn: 'Aguascalientes',
    plotted: 301, registered: 3284, peak: [22.25, -102.62, 2900],
    lake: [22.15, -102.42, 'Presa Plutarco Elías Calles'], airport: 'AGU', runway: 3000,
    stations: 12, seats: 8, minRoutes: 140, minRoadKm: 1500, minRailKm: 190,
    trains: 3 },
  { D: GTO_TRUE_SIZE, slug: 'guanajuato', spawn: 'Guanajuato',
    plotted: 2818, registered: 12613, peak: [20.317, -100.967, 2700],
    lake: [20.05, -100.67, 'Presa Solís'],
    airport: 'BJX', runway: 3500,
    stations: 12, seats: 40, minRoutes: 340, minRoadKm: 4500, minRailKm: 1000,
    trains: 3 },
  { D: QUE_TRUE_SIZE, slug: 'queretaro', spawn: 'Querétaro',
    plotted: 891, registered: 4199, peak: [20.880, -100.150, 3200],
    lake: [20.67, -99.48, 'Presa Zimapán'],
    airport: 'QRO', runway: 3500,
    stations: 12, seats: 15, minRoutes: 180, minRoadKm: 2400, minRailKm: 500,
    trains: 3 },
  { D: HID_TRUE_SIZE, slug: 'hidalgo', spawn: 'Pachuca',
    plotted: 2188, registered: 6090, peak: [20.05, -98.15, 3200],
    lake: [20.60, -98.77, 'Lago de Metztitlán'],
    airport: null, runway: 0,
    stations: 12, seats: 70, minRoutes: 240, minRoadKm: 3000, minRailKm: 550,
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
  ok(D.register.some((e) => e.type === 'State capital'), `${slug} capital plotted`);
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
    if (layer.id === 'airports' && !airport) {
      // Hidalgo honest none: no curated airport markers/labels
      // invented; modelled overflight movers only.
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
    ok(D.infoLines.join(' ').includes('MMPC'),
      `${slug} small Pachuca field MMPC named, below recipe threshold`);
  }
  ok(airports.movers.length >= 9, `${slug} modelled air routes`);
  const life = D.extraLayers.find((l) => l.id === 'life');
  ok(life.movers.length > 100, `${slug} population traffic/pedestrians modelled`);
  ok(D.infoLines.length === 13, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    '17 of 32 federal entities'])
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
ok(admin1At(mx, 21.8818, -102.2916)?.route === '/aguascalientes',
  'Aguascalientes tap -> Aguascalientes ENTER');
ok(admin1At(mx, 21.0190, -101.2570)?.route === '/guanajuato',
  'Guanajuato tap -> Guanajuato ENTER');
ok(admin1At(mx, 20.5888, -100.3899)?.route === '/queretaro',
  'Querétaro tap -> Querétaro ENTER');
ok(admin1At(mx, 20.1010, -98.7590)?.route === '/hidalgo',
  'Pachuca tap -> Hidalgo ENTER');
for (const [q, slug] of [['Aguascalientes', 'mx-aguascalientes'],
  ['Guanajuato', 'mx-guanajuato'], ['Querétaro', 'mx-queretaro'],
  ['Hidalgo', 'mx-hidalgo'], ['Pachuca', 'mx-hidalgo']]) {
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

console.log(`mexico-true-size-batch5: ${checks} checks passed`);
