// tests/mexico-true-size-batch9.test.mjs — Master World Mexico
// batch 9 (Dec 27 2026): Tabasco / Campeche / Yucatán / Quintana
// Roo true-size worlds, ninth and final contiguous batch of the
// 32 federal entities — Mexico complete 32/32, Layers 0-10 +
// Airports + register, same stack as Canada provinces / USA
// states; data sources adapted honestly (GeoNames register,
// OpenStreetMap roads/rail, OurAirports); ENTER from Master World
// Mexico; Canada/USA unbroken. Tren Maya passenger labels in all
// four states; flat limestone/Gulf-plain peaks labelled modelled
// anchors (Madrigal/Sierrita de Ticul moved clear of spawn).
import assert from 'node:assert';
import fs from 'node:fs';
import { TAB_TRUE_SIZE } from '../lib/tabasco/true-size.js';
import { CAM_TRUE_SIZE } from '../lib/campeche/true-size.js';
import { YUC_TRUE_SIZE } from '../lib/yucatan/true-size.js';
import { QRO_TRUE_SIZE } from '../lib/quintana-roo/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const STATES = [
  { D: TAB_TRUE_SIZE, slug: 'tabasco', spawn: 'Villahermosa', kind: 'state',
    flag: '/flags/americas/mx-tabasco.png',
    plotted: 865, registered: 3675, peak: [17.46, -92.85, 800],
    lake: [18.00, -92.95, 'Laguna de las Ilusiones label (Villahermosa)'],
    airport: 'VSA', runway: 2200,
    stations: 12, seats: 12, minRoutes: 170, minRoadKm: 3100, minRailKm: 260,
    trains: 2, farOutliers: 0 },
  { D: CAM_TRUE_SIZE, slug: 'campeche', spawn: 'Campeche', kind: 'state',
    flag: '/flags/americas/mx-campeche.png',
    plotted: 424, registered: 6761, peak: [18.30, -89.60, 350],
    lake: [18.65, -91.65, 'Laguna de Términos label'], airport: 'CPE', runway: 2500,
    stations: 12, seats: 7, minRoutes: 90, minRoadKm: 3200, minRailKm: 450,
    trains: 2, farOutliers: 0 },
  { D: YUC_TRUE_SIZE, slug: 'yucatan', spawn: 'Mérida', kind: 'state',
    flag: '/flags/americas/mx-yucatan.png',
    plotted: 489, registered: 5505, peak: [20.35, -89.80, 180],
    lake: [20.86, -90.40, 'Ría Celestún label'], airport: 'MID', runway: 3200,
    stations: 12, seats: 40, minRoutes: 200, minRoadKm: 5400, minRailKm: 520,
    trains: 2, farOutliers: 0 },
  { D: QRO_TRUE_SIZE, slug: 'quintana-roo', spawn: 'Chetumal', kind: 'state',
    flag: '/flags/americas/mx-quintana-roo.png',
    plotted: 246, registered: 2126, peak: [18.60, -88.90, 200],
    lake: [18.68, -88.39, 'Laguna de Bacalar label (seven colours)'],
    airport: 'TQO', runway: 3700,
    stations: 12, seats: 5, minRoutes: 240, minRoadKm: 3300, minRailKm: 590,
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
  // Layer 5 rail: real OSM track; Tren Maya passenger
  // labels modelled, not live.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm >= minRailKm, `${slug} track km`);
  ok(D.rail.summary.stations === stations, `${slug} stations`);
  ok(D.rail.summary.freightStations === 0, `${slug} freight stations honest none`);
  ok(D.rail.trainRuns().length === trains, `${slug} modelled trains on real paths`);
  const st0 = D.rail.stations[0];
  ok(st0 && D.rail.nearestStation(st0.lat, st0.lon), `${slug} nearest station lookup`);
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
    '32 of 32 federal entities', 'Tren Maya'])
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
ok(admin1At(mx, 17.9900, -92.9300)?.route === '/tabasco',
  'Villahermosa tap -> Tabasco ENTER');
ok(admin1At(mx, 19.8450, -90.5230)?.route === '/campeche',
  'Campeche tap -> Campeche ENTER');
ok(admin1At(mx, 20.9670, -89.6230)?.route === '/yucatan',
  'Mérida tap -> Yucatán ENTER');
ok(admin1At(mx, 18.5000, -88.3000)?.route === '/quintana-roo',
  'Chetumal tap -> Quintana Roo ENTER');
for (const [q, slug] of [['Tabasco', 'mx-tabasco'],
  ['Campeche', 'mx-campeche'], ['Yucatán', 'mx-yucatan'],
  ['Quintana Roo', 'mx-quintana-roo'], ['Villahermosa', 'mx-tabasco'],
  ['Mérida', 'mx-yucatan'], ['Chetumal', 'mx-quintana-roo']]) {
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

console.log(`mexico-true-size-batch9: ${checks} checks passed`);
