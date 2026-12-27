// tests/belize-true-size.test.mjs — Master World Belize
// all-22 (Dec 27 2026): every department true-size Layers 0-10 +
// Airports + register, same stack as Canada provinces / USA
// states / Mexico; data sources adapted honestly (GeoNames
// register ALL places plotted, OpenStreetMap roads/rail/peaks/
// water, OurAirports + OSM runway geometry); ENTER from Master
// World Guatemala; Canada/USA/Mexico unbroken. Rail historic
// abandoned/disused only — no operating railway, no trains.
// Jalapa/Santa Rosa flag gaps honest (country tint, no fake).
import assert from 'node:assert';
import fs from 'node:fs';
import { BZBZ_TRUE_SIZE } from '../lib/belize/true-size.js';
import { BZCY_TRUE_SIZE } from '../lib/cayo/true-size.js';
import { BZCZ_TRUE_SIZE } from '../lib/corozal/true-size.js';
import { BZOW_TRUE_SIZE } from '../lib/orange-walk/true-size.js';
import { BZSC_TRUE_SIZE } from '../lib/stann-creek/true-size.js';
import { BZTO_TRUE_SIZE } from '../lib/toledo/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BZBZ_TRUE_SIZE, slug: 'belize', name: "Belize", spawn: "Belize City", spawnElev: 5, flag: null, registered: 68, inside: 64, farOutliers: 0, seats: 0, peak: [17.16071, -88.47127, 112], lake: [17.63387, -88.38202, "Jones Lagoon label"], airport: "BZE", runway: 2950, airports: 7, stations: 0, railKm: 0, minRoutes: 24, minRoadKm: 261, streets: 30 },
  { D: BZCY_TRUE_SIZE, slug: 'cayo', name: "Cayo", spawn: "Belmopan", spawnElev: 76, flag: null, registered: 137, inside: 135, farOutliers: 0, seats: 0, peak: [16.5, -89.05, 843], lake: [16.98199, -88.93421, "Santa Maria Pool label"], airport: "MZE", runway: 1241, airports: 5, stations: 0, railKm: 0, minRoutes: 32, minRoadKm: 206, streets: 30 },
  { D: BZCZ_TRUE_SIZE, slug: 'corozal', name: "Corozal", spawn: "Corozal", spawnElev: 5, flag: null, registered: 69, inside: 62, farOutliers: 0, seats: 0, peak: [18.01135, -88.29874, 60], lake: [18.22, -88.42, "Progresso Lagoon label"], airport: "CZH", runway: 670, airports: 3, stations: 0, railKm: 0, minRoutes: 15, minRoadKm: 150, streets: 30 },
  { D: BZOW_TRUE_SIZE, slug: 'orange-walk', name: "Orange Walk", spawn: "Orange Walk", spawnElev: 10, flag: null, registered: 91, inside: 87, farOutliers: 0, seats: 0, peak: [17.68218, -89.04868, 98], lake: [17.85, -88.63, "New River Lagoon label"], airport: "ORZ", runway: 711, airports: 4, stations: 0, railKm: 2, minRoutes: 20, minRoadKm: 151, streets: 30 },
  { D: BZSC_TRUE_SIZE, slug: 'stann-creek', name: "Stann Creek", spawn: "Dangriga", spawnElev: 5, flag: null, registered: 57, inside: 52, farOutliers: 0, seats: 0, peak: [16.734, -88.74269, 840], lake: [16.6, -88.4, "Placencia Lagoon label"], airport: "DGA", runway: 790, airports: 6, stations: 0, railKm: 1, minRoutes: 4, minRoadKm: 139, streets: 30 },
  { D: BZTO_TRUE_SIZE, slug: 'toledo', name: "Toledo", spawn: "Punta Gorda", spawnElev: 5, flag: null, registered: 106, inside: 104, farOutliers: 0, seats: 0, peak: [16.6454, -88.81774, 843], lake: [16.27724, -88.56755, "Punta Negra Lake label"], airport: "PND", runway: 723, airports: 1, stations: 0, railKm: 0, minRoutes: 7, minRoadKm: 174, streets: 30 },
];

for (const { D, slug, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  railKm, minRoutes, minRoadKm, streets } of DEPTS) {
  ok(D.slug === slug && D.country === 'Belize', `${slug} identity`);
  ok(D.regionKind === 'district' && D.registerNoun === 'places', `${slug} generic fields`);
  ok(D.flag === flag, `${slug} flag honest (${flag || 'gap, no faked flag'})`);
  if (flag) ok(fs.existsSync(`public${flag}`), `${slug} flag file exists`);
  ok(D.spawnPlace === spawn && D.placeByName(spawn), `${slug} spawn ${spawn}`);
  ok(D.register.length === registered, `${slug} register ALL plotted ${registered}`);
  ok(D.registerMeta.registerTotal === registered && D.registerMeta.total === registered,
    `${slug} register total = plotted, none hidden`);
  for (const e of D.register) {
    ok(Number.isFinite(e.lat) && Number.isFinite(e.lon), `${slug} coords ${e.name}`);
    ok((e.lat >= D.bounds.latMin - 0.6 && e.lat <= D.bounds.latMax + 0.6
      && e.lon >= D.bounds.lonMin - 0.6 && e.lon <= D.bounds.lonMax + 0.6)
      || e.placement.inside === false,
    `${slug} in bounds or named outside ${e.name}`);
    ok(e.placement && e.placement.footprintRadiusM > 0, `${slug} placement ${e.name}`);
  }
  ok(D.register.some((e) => e.type === 'District capital'), `${slug} capital plotted`);
  ok(D.register.filter((e) => e.type === 'Municipal seat').length >= seats,
    `${slug} municipal seats plotted`);
  ok(D.placementSummary.inside === inside
    && D.placementSummary.inside + D.placementSummary.outsideOutline === registered,
    `${slug} placement accounting`);
  ok(D.placementSummary.corrected === 0, `${slug} nothing silently moved`);
  ok(D.register.filter((e) => e.lat < D.bounds.latMin - 0.6
    || e.lat > D.bounds.latMax + 0.6 || e.lon < D.bounds.lonMin - 0.6
    || e.lon > D.bounds.lonMax + 0.6).length === farOutliers,
  `${slug} far register outliers named count ${farOutliers}`);
  const spawnPlace = D.placeByName(spawn);
  ok(D.isProvinceLand(spawnPlace.lat, spawnPlace.lon), `${slug} spawn on land`);
  ok(D.elevationLatLon(peak[0], peak[1]) > peak[2], `${slug} highest peak true height`);
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnElev) < 1,
    `${slug} spawn flattened to researched approx elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  ok(D.water.summary.lakes >= 1 && D.water.summary.rivers >= 4, `${slug} water counts honest`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  ok(D.roads.summary.source.includes('OpenStreetMap'), `${slug} OSM roads source labelled`);
  ok(D.roads.summary.routes >= minRoutes, `${slug} route/name groups`);
  ok(D.roads.summary.highwayKm > minRoadKm, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched === streets && streets >= 20,
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 200, `${slug} modelled streetlights`);
  // Layer 5 rail: historic abandoned/disused geometry, honest —
  // no operating railway, no modelled trains anywhere in GT.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === 0 && D.rail.summary.freightStations === 0,
    `${slug} no operating stations honest`);
  ok(D.rail.trainRuns().length === 0, `${slug} no modelled trains honest`);
  if (stations) {
    const st0 = D.rail.stations[0];
    ok(st0 && D.rail.nearestStation(st0.lat, st0.lon), `${slug} nearest heritage station`);
  }
  const ids = D.extraLayers.map((l) => l.id);
  assert.deepStrictEqual(ids,
    ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']);
  checks++;
  ok(D.wraps.length === 60, `${slug} 60 wrap surfaces`);
  const wrapIds = new Set(D.wraps.map((w) => w.id));
  for (const layer of D.extraLayers) {
    ok((layer.markers.length > 0 && layer.labels.length > 0)
      || (layer.id === 'airports' && airports === 0 && layer.movers.length >= 9),
      `${slug} ${layer.id} markers+labels (0-airport honest none)`);
    for (const m of [...layer.markers, ...layer.movers])
      ok(m.wrap && wrapIds.has(m.wrap), `${slug} ${layer.id} marker wrap ${m.wrap}`);
  }
  const airportsLayer = D.extraLayers.find((l) => l.id === 'airports');
  if (airport) {
    ok(airportsLayer.labels.some((l) => l.text.startsWith(`${airport} ·`)
      && l.sub.includes(runway.toLocaleString())), `${slug} ${airport} true runway`);
  } else {
    ok(airports === 0, `${slug} 0 airports honest none`);
  }
  ok(airportsLayer.movers.length >= 9, `${slug} modelled air routes`);
  const life = D.extraLayers.find((l) => l.id === 'life');
  ok(life.movers.length > 50, `${slug} population traffic/pedestrians modelled`);
  ok(D.infoLines.length === 14, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    '6 of 6 districts', 'Belize complete', 'Modelled trains: none'])
    ok(info.includes(word), `${slug} info names ${word}`);
  ok(D.portals.some((p) => p.route === '/rem/master-world'), `${slug} Master World portal`);
  for (const p of D.portals)
    ok(fs.existsSync(`app${p.route}/page.jsx`), `${slug} portal route exists ${p.route}`);
  const page = fs.readFileSync(`app/${slug}/page.jsx`, 'utf8');
  ok(page.includes('TrueSizeProvincePage'), `${slug} shared page`);
  ok(UNIVERSAL_REALM_ROUTES.includes(`/${slug}`), `${slug} universal realm route`);
  ok(searchDirectory(name).some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada/USA/Mexico`);
}

// Master World ENTER: all 22 Guatemala departments built.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const gt = americas.countries.find((c) => c.iso2 === 'BZ');
ok(gt.admin1.length === 6, 'Belize 6 districts in Master World');
const built = gt.admin1.filter((a) => a.route);
assert.deepStrictEqual(built.map((a) => a.slug).sort(),
  ["belize", "cayo", "corozal", "orange-walk", "stann-creek", "toledo"]);
checks++;
for (const a of gt.admin1)
  ok(a.route === `/${a.slug}` && a.spawn, `${a.slug} ENTER route + spawn`);
for (const [lat, lon, route] of [[17.49952, -88.19756, '/belize'],
  [17.25376, -88.76401, '/cayo'], [18.39375, -88.38849, '/corozal'],
  [16.96970, -88.23313, '/stann-creek'], [16.09835, -88.80970, '/toledo']])
  ok(admin1At(gt, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug] of [['Belize', 'bz-belize'], ['Cayo', 'bz-cayo'],
  ['Belmopan', 'bz-cayo'], ['Corozal', 'bz-corozal'],
  ['Dangriga', 'bz-stann-creek'], ['Punta Gorda', 'bz-toledo'],
  ['Orange Walk', 'bz-orange-walk']]) {
  const hit = searchMasterWorld(q, americas.countries)
    .find((r) => r.slug === slug);
  ok(hit && hit.route === `/${slug.slice(3)}`
    && hit.detail.includes('ENTER'), `Master World search ${q} -> ENTER`);
}
// No district flags verified — all six flag gaps honest.
for (const slug of ['belize', 'cayo', 'corozal', 'orange-walk', 'stann-creek', 'toledo']) {
  const e = gt.admin1.find((a) => a.slug === slug);
  ok(e && !e.flag, `${slug} flag gap honest, untouched`);
}
// Mexico complete + Canada/USA unbroken.
const mx = americas.countries.find((c) => c.iso2 === 'MX');
ok(mx.admin1.filter((a) => a.route).length === 32, 'Mexico complete 32/32 untouched');
const gtq = americas.countries.find((c) => c.iso2 === 'GT');
ok(gtq.admin1.filter((a) => a.route).length === 22, 'Guatemala complete 22/22 untouched');
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(Object.keys(BUILT_STATE_WORLDS).length === 51, 'USA complete 51 built, untouched');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

console.log(`belize-true-size: ${checks} checks pass`);
