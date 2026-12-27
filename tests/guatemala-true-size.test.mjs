// tests/guatemala-true-size.test.mjs — Master World Guatemala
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
import { GTAV_TRUE_SIZE } from '../lib/alta-verapaz/true-size.js';
import { GTBV_TRUE_SIZE } from '../lib/baja-verapaz/true-size.js';
import { GTCM_TRUE_SIZE } from '../lib/chimaltenango/true-size.js';
import { GTCQ_TRUE_SIZE } from '../lib/chiquimula/true-size.js';
import { GTPR_TRUE_SIZE } from '../lib/el-progreso/true-size.js';
import { GTES_TRUE_SIZE } from '../lib/escuintla/true-size.js';
import { GTGU_TRUE_SIZE } from '../lib/guatemala/true-size.js';
import { GTHU_TRUE_SIZE } from '../lib/huehuetenango/true-size.js';
import { GTIZ_TRUE_SIZE } from '../lib/izabal/true-size.js';
import { GTJA_TRUE_SIZE } from '../lib/jalapa/true-size.js';
import { GTJU_TRUE_SIZE } from '../lib/jutiapa/true-size.js';
import { GTPE_TRUE_SIZE } from '../lib/peten/true-size.js';
import { GTQZ_TRUE_SIZE } from '../lib/quezaltenango/true-size.js';
import { GTQC_TRUE_SIZE } from '../lib/quiche/true-size.js';
import { GTRE_TRUE_SIZE } from '../lib/retalhuleu/true-size.js';
import { GTSA_TRUE_SIZE } from '../lib/sacatepequez/true-size.js';
import { GTSM_TRUE_SIZE } from '../lib/san-marcos/true-size.js';
import { GTSR_TRUE_SIZE } from '../lib/santa-rosa/true-size.js';
import { GTSO_TRUE_SIZE } from '../lib/solola/true-size.js';
import { GTSU_TRUE_SIZE } from '../lib/suchitepequez/true-size.js';
import { GTTO_TRUE_SIZE } from '../lib/totonicapan/true-size.js';
import { GTZA_TRUE_SIZE } from '../lib/zacapa/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: GTAV_TRUE_SIZE, slug: 'alta-verapaz', name: "Alta Verapaz", spawn: "Cobán", spawnElev: 1320, flag: "/flags/americas/gt-alta-verapaz.png", registered: 1800, inside: 1694, farOutliers: 0, seats: 12, peak: [15.22, -89.63, 2261], lake: [15.91953, -90.67288, "Laguna Lachuá label"], airport: "RUV", runway: 1430, airports: 5, stations: 0, railKm: 0, minRoutes: 15, minRoadKm: 525, streets: 30 },
  { D: GTBV_TRUE_SIZE, slug: 'baja-verapaz', name: "Baja Verapaz", spawn: "Salamá", spawnElev: 940, flag: "/flags/americas/gt-baja-verapaz.png", registered: 645, inside: 595, farOutliers: 1, seats: 7, peak: [15.2, -90.6, 1500], lake: [15.1521, -90.26906, "Salamá reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, minRoutes: 6, minRoadKm: 201, streets: 29 },
  { D: GTCM_TRUE_SIZE, slug: 'chimaltenango', name: "Chimaltenango", spawn: "Chimaltenango", spawnElev: 1800, flag: "/flags/americas/gt-chimaltenango.png", registered: 582, inside: 509, farOutliers: 0, seats: 15, peak: [14.7835, -91.02501, 2302], lake: [14.57709, -91.04216, "Rio Nicán label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, minRoutes: 31, minRoadKm: 280, streets: 30 },
  { D: GTCQ_TRUE_SIZE, slug: 'chiquimula', name: "Chiquimula", spawn: "Chiquimula", spawnElev: 424, flag: "/flags/americas/gt-chiquimula.png", registered: 928, inside: 886, farOutliers: 0, seats: 9, peak: [14.46802, -89.39221, 1478], lake: [14.78893, -89.62324, "Laguna del Jute label"], airport: "MGES", runway: 1412, airports: 2, stations: 3, railKm: 57, minRoutes: 10, minRoadKm: 219, streets: 30 },
  { D: GTPR_TRUE_SIZE, slug: 'el-progreso', name: "El Progreso", spawn: "Guastatoya", spawnElev: 515, flag: "/flags/americas/gt-el-progreso.png", registered: 393, inside: 360, farOutliers: 3, seats: 7, peak: [15.11124, -89.89133, 2100], lake: [14.90442, -90.01991, "Guastatoya reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 4, railKm: 88, minRoutes: 6, minRoadKm: 212, streets: 30 },
  { D: GTES_TRUE_SIZE, slug: 'escuintla', name: "Escuintla", spawn: "Escuintla", spawnElev: 347, flag: "/flags/americas/gt-escuintla.png", registered: 428, inside: 418, farOutliers: 0, seats: 10, peak: [13.9437, -90.7049, 2822], lake: [13.91728, -90.85403, "Canal de Chiquimulitla label"], airport: "GSJ", runway: 2010, airports: 5, stations: 6, railKm: 123, minRoutes: 24, minRoadKm: 511, streets: 30 },
  { D: GTGU_TRUE_SIZE, slug: 'guatemala', name: "Guatemala", spawn: "Guatemala City", spawnElev: 1500, flag: "/flags/americas/gt-guatemala.png", registered: 851, inside: 816, farOutliers: 0, seats: 16, peak: [14.39045, -90.58658, 1912], lake: [14.47, -90.6, "Lago de Amatitlán label"], airport: "GUA", runway: 2987, airports: 1, stations: 6, railKm: 82, minRoutes: 142, minRoadKm: 950, streets: 30 },
  { D: GTHU_TRUE_SIZE, slug: 'huehuetenango', name: "Huehuetenango", spawn: "Huehuetenango", spawnElev: 1900, flag: "/flags/americas/gt-huehuetenango.png", registered: 1759, inside: 1691, farOutliers: 0, seats: 31, peak: [15.51857, -91.54477, 2876], lake: [16.04853, -91.56797, "Laguna Yolnhajab’ label"], airport: "HUG", runway: 825, airports: 4, stations: 0, railKm: 0, minRoutes: 13, minRoadKm: 590, streets: 30 },
  { D: GTIZ_TRUE_SIZE, slug: 'izabal', name: "Izabal", spawn: "Puerto Barrios", spawnElev: 5, flag: "/flags/americas/gt-izabal.png", registered: 779, inside: 759, farOutliers: 0, seats: 3, peak: [15.5649, -89.14092, 950], lake: [15.5, -89.2, "Lago de Izabal label"], airport: "PBR", runway: 2707, airports: 4, stations: 2, railKm: 116, minRoutes: 16, minRoadKm: 277, streets: 30 },
  { D: GTJA_TRUE_SIZE, slug: 'jalapa', name: "Jalapa", spawn: "Jalapa", spawnElev: 1362, flag: null, registered: 508, inside: 466, farOutliers: 0, seats: 6, peak: [14.80091, -89.95076, 1636], lake: [14.66515, -90.00301, "Laguneta Achiotes label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, minRoutes: 7, minRoadKm: 110, streets: 30 },
  { D: GTJU_TRUE_SIZE, slug: 'jutiapa', name: "Jutiapa", spawn: "Jutiapa", spawnElev: 906, flag: "/flags/americas/gt-jutiapa.png", registered: 933, inside: 894, farOutliers: 0, seats: 16, peak: [14.44259, -89.73081, 1534], lake: [14.27, -89.52, "Lago de Güija label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 29, minRoutes: 21, minRoadKm: 356, streets: 30 },
  { D: GTPE_TRUE_SIZE, slug: 'peten', name: "Petén", spawn: "Flores", spawnElev: 127, flag: "/flags/americas/gt-peten.png", registered: 971, inside: 946, farOutliers: 0, seats: 11, peak: [16.29796, -89.42231, 482], lake: [17.40578, -90.34391, "Laguna Larga label"], airport: "FRS", runway: 3000, airports: 8, stations: 0, railKm: 0, minRoutes: 25, minRoadKm: 905, streets: 30 },
  { D: GTQZ_TRUE_SIZE, slug: 'quezaltenango', name: "Quezaltenango", spawn: "Quetzaltenango", spawnElev: 2333, flag: "/flags/americas/gt-quezaltenango.png", registered: 563, inside: 491, farOutliers: 0, seats: 23, peak: [14.69918, -91.61873, 2858], lake: [14.78736, -91.6559, "Laguna Chicabal label"], airport: "AAZ", runway: 2103, airports: 2, stations: 3, railKm: 38, minRoutes: 37, minRoadKm: 288, streets: 30 },
  { D: GTQC_TRUE_SIZE, slug: 'quiche', name: "Quiché", spawn: "Santa Cruz del Quiché", spawnElev: 2021, flag: "/flags/americas/gt-quiche.png", registered: 1523, inside: 1384, farOutliers: 0, seats: 20, peak: [15.5, -91.2, 2479], lake: [14.9892, -91.12559, "Laguna de Lemoa label"], airport: "PKJ", runway: 1814, airports: 6, stations: 0, railKm: 0, minRoutes: 24, minRoadKm: 545, streets: 30 },
  { D: GTRE_TRUE_SIZE, slug: 'retalhuleu', name: "Retalhuleu", spawn: "Retalhuleu", spawnElev: 239, flag: "/flags/americas/gt-retalhuleu.png", registered: 246, inside: 226, farOutliers: 0, seats: 8, peak: [14.40223, -91.87459, 450], lake: [14.29633, -91.9066, "El Champericon label"], airport: "RER", runway: 1544, airports: 2, stations: 4, railKm: 67, minRoutes: 17, minRoadKm: 183, streets: 30 },
  { D: GTSA_TRUE_SIZE, slug: 'sacatepequez', name: "Sacatepéquez", spawn: "Antigua Guatemala", spawnElev: 1530, flag: "/flags/americas/gt-sacatepequez.png", registered: 151, inside: 149, farOutliers: 0, seats: 15, peak: [14.46798, -90.95942, 2982], lake: [14.64645, -90.7346, "Tanque municipal label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, minRoutes: 20, minRoadKm: 183, streets: 30 },
  { D: GTSM_TRUE_SIZE, slug: 'san-marcos', name: "San Marcos", spawn: "San Marcos", spawnElev: 2398, flag: "/flags/americas/gt-san-marcos.png", registered: 1418, inside: 1355, farOutliers: 0, seats: 29, peak: [15.07538, -91.94819, 3165], lake: [15.01437, -91.74486, "San Marcos reservoir label (no named lake in OSM extract, honest)"], airport: "MGSM", runway: 1175, airports: 3, stations: 2, railKm: 13, minRoutes: 28, minRoadKm: 432, streets: 30 },
  { D: GTSR_TRUE_SIZE, slug: 'santa-rosa', name: "Santa Rosa", spawn: "Cuilapa", spawnElev: 893, flag: null, registered: 652, inside: 636, farOutliers: 0, seats: 11, peak: [14.132, -90.45066, 1361], lake: [14.41771, -90.12053, "Laguna de Ayarza label"], airport: "MGRF", runway: 771, airports: 1, stations: 0, railKm: 0, minRoutes: 14, minRoadKm: 289, streets: 25 },
  { D: GTSO_TRUE_SIZE, slug: 'solola', name: "Sololá", spawn: "Sololá", spawnElev: 2114, flag: "/flags/americas/gt-solola.png", registered: 400, inside: 367, farOutliers: 0, seats: 15, peak: [14.73995, -91.45, 2666], lake: [14.69, -91.2, "Lago de Atitlán label"], airport: "GT-0008", runway: 813, airports: 1, stations: 0, railKm: 0, minRoutes: 9, minRoadKm: 214, streets: 30 },
  { D: GTSU_TRUE_SIZE, slug: 'suchitepequez', name: "Suchitepéquez", spawn: "Mazatenango", spawnElev: 371, flag: "/flags/americas/gt-suchitepequez.png", registered: 376, inside: 348, farOutliers: 0, seats: 18, peak: [14.4864, -91.15172, 2640], lake: [14.54389, -91.50334, "Estanque Banbu label"], airport: null, runway: 0, airports: 0, stations: 6, railKm: 58, minRoutes: 16, minRoadKm: 286, streets: 30 },
  { D: GTTO_TRUE_SIZE, slug: 'totonicapan', name: "Totonicapán", spawn: "Totonicapán", spawnElev: 2495, flag: "/flags/americas/gt-totonicapan.png", registered: 554, inside: 533, farOutliers: 0, seats: 7, peak: [14.8463, -91.40392, 2021], lake: [14.8833, -91.45954, "Laguneta Salcaja label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, minRoutes: 7, minRoadKm: 143, streets: 30 },
  { D: GTZA_TRUE_SIZE, slug: 'zacapa', name: "Zacapa", spawn: "Zacapa", spawnElev: 185, flag: "/flags/americas/gt-zacapa.png", registered: 521, inside: 480, farOutliers: 0, seats: 9, peak: [15.24961, -89.24771, 2261], lake: [15.01867, -89.47732, "Zacapa reservoir label (no named lake in OSM extract, honest)"], airport: "MGZA", runway: 1005, airports: 1, stations: 3, railKm: 87, minRoutes: 4, minRoadKm: 133, streets: 24 },
];

for (const { D, slug, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  railKm, minRoutes, minRoadKm, streets } of DEPTS) {
  ok(D.slug === slug && D.country === 'Guatemala', `${slug} identity`);
  ok(D.regionKind === 'department' && D.registerNoun === 'places', `${slug} generic fields`);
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
  ok(D.register.some((e) => e.type === 'Department capital'), `${slug} capital plotted`);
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
    '22 of 22 departments', 'Guatemala complete', 'Modelled trains: none'])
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
const gt = americas.countries.find((c) => c.iso2 === 'GT');
ok(gt.admin1.length === 22, 'Guatemala 22 departments in Master World');
const built = gt.admin1.filter((a) => a.route);
assert.deepStrictEqual(built.map((a) => a.slug).sort(),
  ["alta-verapaz", "baja-verapaz", "chimaltenango", "chiquimula", "el-progreso", "escuintla", "guatemala", "huehuetenango", "izabal", "jalapa", "jutiapa", "peten", "quezaltenango", "quiche", "retalhuleu", "sacatepequez", "san-marcos", "santa-rosa", "solola", "suchitepequez", "totonicapan", "zacapa"]);
checks++;
for (const a of gt.admin1)
  ok(a.route === `/${a.slug}` && a.spawn, `${a.slug} ENTER route + spawn`);
for (const [lat, lon, route] of [[16.92258, -89.89941, '/peten'],
  [14.64072, -90.51327, '/guatemala'], [15.47025, -90.37455, '/alta-verapaz'],
  [14.55636, -90.73320, '/sacatepequez'], [15.72724, -88.59787, '/izabal']])
  ok(admin1At(gt, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug] of [['Petén', 'gt-peten'], ['Guatemala', 'gt-guatemala'],
  ['Flores', 'gt-peten'], ['Cobán', 'gt-alta-verapaz'],
  ['Antigua Guatemala', 'gt-sacatepequez'], ['Huehuetenango', 'gt-huehuetenango'],
  ['Quiché', 'gt-quiche'], ['San Marcos', 'gt-san-marcos']]) {
  const hit = searchMasterWorld(q, americas.countries)
    .find((r) => r.slug === slug);
  ok(hit && hit.route === `/${slug.slice(3)}`
    && hit.detail.includes('ENTER'), `Master World search ${q} -> ENTER`);
}
// Jalapa / Santa Rosa flag gaps stay honest (no faked flag).
for (const slug of ['jalapa', 'santa-rosa']) {
  const e = gt.admin1.find((a) => a.slug === slug);
  ok(e && !e.flag, `${slug} flag gap honest, untouched`);
}
// Mexico complete + Canada/USA unbroken.
const mx = americas.countries.find((c) => c.iso2 === 'MX');
ok(mx.admin1.filter((a) => a.route).length === 32, 'Mexico complete 32/32 untouched');
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(Object.keys(BUILT_STATE_WORLDS).length === 51, 'USA complete 51 built, untouched');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

console.log(`guatemala-true-size: ${checks} checks pass`);
