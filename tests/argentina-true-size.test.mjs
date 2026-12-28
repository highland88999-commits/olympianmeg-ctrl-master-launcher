// tests/argentina-true-size.test.mjs — Master World
// Argentina 23 provinces + Ciudad de Buenos Aires (Dec 27
// 2026): every unit true-size Layers 0-10 + Airports +
// register, same stack as Canada/USA/Mexico/Central America/
// Colombia/Ecuador/Peru/Bolivia/Brazil/Paraguay/Uruguay/Chile;
// data honest (GeoNames register ALL 14,889 places plotted,
// admin1 sums reconcile exactly, no count corrected; OSM
// per-province bbox extracts deduped + clipped; OurAirports +
// OSM runway geometry); ENTER from Master World Argentina;
// prior countries unbroken. Operating rail only where service
// exists (Trenes Argentinos / Belgrano Cargas / Tren
// Patagonico / La Trochita / subte), historic/yard in La Rioja
// + Santa Cruz, no modelled trains. Flags 24/24 verified.
// Route clashes /cordoba-argentina (plain Colombia),
// /misiones-argentina (plain Paraguay), /rio-negro-argentina
// (plain Uruguay), /santa-cruz-argentina (plain Bolivia).
import assert from 'node:assert';
import fs from 'node:fs';
import { ARB_TRUE_SIZE } from '../lib/buenos-aires/true-size.js';
import { ARK_TRUE_SIZE } from '../lib/catamarca/true-size.js';
import { ARH_TRUE_SIZE } from '../lib/chaco/true-size.js';
import { ARU_TRUE_SIZE } from '../lib/chubut/true-size.js';
import { ARC_TRUE_SIZE } from '../lib/ciudad-de-buenos-aires/true-size.js';
import { ARW_TRUE_SIZE } from '../lib/corrientes/true-size.js';
import { ARX_TRUE_SIZE } from '../lib/cordoba-argentina/true-size.js';
import { ARE_TRUE_SIZE } from '../lib/entre-rios/true-size.js';
import { ARP_TRUE_SIZE } from '../lib/formosa/true-size.js';
import { ARY_TRUE_SIZE } from '../lib/jujuy/true-size.js';
import { ARL_TRUE_SIZE } from '../lib/la-pampa/true-size.js';
import { ARF_TRUE_SIZE } from '../lib/la-rioja/true-size.js';
import { ARM_TRUE_SIZE } from '../lib/mendoza/true-size.js';
import { ARN_TRUE_SIZE } from '../lib/misiones-argentina/true-size.js';
import { ARQ_TRUE_SIZE } from '../lib/neuquen/true-size.js';
import { ARR_TRUE_SIZE } from '../lib/rio-negro-argentina/true-size.js';
import { ARA_TRUE_SIZE } from '../lib/salta/true-size.js';
import { ARJ_TRUE_SIZE } from '../lib/san-juan/true-size.js';
import { ARD_TRUE_SIZE } from '../lib/san-luis/true-size.js';
import { ARZ_TRUE_SIZE } from '../lib/santa-cruz-argentina/true-size.js';
import { ARS_TRUE_SIZE } from '../lib/santa-fe/true-size.js';
import { ARG_TRUE_SIZE } from '../lib/santiago-del-estero/true-size.js';
import { ARV_TRUE_SIZE } from '../lib/tierra-del-fuego/true-size.js';
import { ART_TRUE_SIZE } from '../lib/tucuman/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: ARB_TRUE_SIZE, slug: 'buenos-aires', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Buenos Aires", spawn: "La Plata", spawnElev: 25, flag: "/flags/americas/ar-buenos-aires.png", registered: 2415, inside: 2347, farOutliers: 0, seats: 123, peak: [-38.15803, -61.95242, 929], lake: [-36.52405, -57.49012, "Laguna La Limpia label"], airport: "EZE", runway: 3300, airports: 8, stations: 8, railKm: 15406, routes: 1415, spawnTol: 1, minRoadKm: 18694, streets: 30 },
  { D: ARK_TRUE_SIZE, slug: 'catamarca', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Catamarca", spawn: "Catamarca", spawnElev: 500, flag: "/flags/americas/ar-catamarca.png", registered: 551, inside: 540, farOutliers: 1, seats: 15, peak: [-27.11, -68.54, 5170], lake: [-25.45, -67.65, "Salar de Antofalla label"], airport: "CTC", runway: 2800, airports: 6, stations: 7, railKm: 562, routes: 116, spawnTol: 1, minRoadKm: 2434, streets: 30 },
  { D: ARH_TRUE_SIZE, slug: 'chaco', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Chaco", spawn: "Resistencia", spawnElev: 50, flag: "/flags/americas/ar-chaco.png", registered: 793, inside: 784, farOutliers: 0, seats: 24, peak: [-25.5, -61.5, 225], lake: [-26.88058, -59.4578, "Laguna Limpia label"], airport: "RES", runway: 2770, airports: 8, stations: 8, railKm: 1322, routes: 130, spawnTol: 1, minRoadKm: 2395, streets: 30 },
  { D: ARU_TRUE_SIZE, slug: 'chubut', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Chubut", spawn: "Rawson", spawnElev: 10, flag: "/flags/americas/ar-chubut.png", registered: 291, inside: 280, farOutliers: 0, seats: 13, peak: [-42.43978, -71.92734, 1886], lake: [-45.52, -68.8, "Colhue Huapi Lake label"], airport: "CRD", runway: 2810, airports: 8, stations: 8, railKm: 669, routes: 156, spawnTol: 1, minRoadKm: 3074, streets: 29 },
  { D: ARC_TRUE_SIZE, slug: 'ciudad-de-buenos-aires', iso: 'AR', country: "Argentina", kind: "autonomous city", captype: "Autonomous city capital", name: "Ciudad de Buenos Aires", spawn: "Buenos Aires", spawnElev: 25, flag: "/flags/americas/ar-ciudad-de-buenos-aires.png", registered: 71, inside: 64, farOutliers: 0, seats: 0, peak: [-34.66115, -58.5487, 244], lake: [-34.6883, -58.45178, "Lago de Regatas label"], airport: "AEP", runway: 2350, airports: 1, stations: 8, railKm: 541, routes: 217, spawnTol: 187, minRoadKm: 736, streets: 29 },
  { D: ARW_TRUE_SIZE, slug: 'corrientes', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Corrientes", spawn: "Corrientes", spawnElev: 55, flag: "/flags/americas/ar-corrientes.png", registered: 625, inside: 612, farOutliers: 0, seats: 24, peak: [-28.5, -56.5, 150], lake: [-28.5, -57.8, "Ibera Lagoon label"], airport: "CNQ", runway: 2100, airports: 8, stations: 8, railKm: 1198, routes: 111, spawnTol: 1, minRoadKm: 2613, streets: 30 },
  { D: ARX_TRUE_SIZE, slug: 'cordoba-argentina', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Córdoba", spawn: "Córdoba", spawnElev: 390, flag: "/flags/americas/ar-cordoba.png", registered: 1670, inside: 1663, farOutliers: 1, seats: 24, peak: [-31.9874, -64.93617, 2092], lake: [-30.65, -62.65, "Mar Chiquita label"], airport: "COR", runway: 3200, airports: 8, stations: 8, railKm: 5098, routes: 695, spawnTol: 1, minRoadKm: 9886, streets: 30 },
  { D: ARE_TRUE_SIZE, slug: 'entre-rios', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Entre Ríos", spawn: "Paraná", spawnElev: 80, flag: "/flags/americas/ar-entre-rios.png", registered: 744, inside: 728, farOutliers: 1, seats: 15, peak: [-31.5, -58.8, 112], lake: [-31.15, -57.95, "Salto Grande Reservoir label"], airport: "PRA", runway: 2100, airports: 8, stations: 8, railKm: 2102, routes: 216, spawnTol: 1, minRoadKm: 3912, streets: 30 },
  { D: ARP_TRUE_SIZE, slug: 'formosa', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Formosa", spawn: "Formosa", spawnElev: 60, flag: "/flags/americas/ar-formosa.png", registered: 463, inside: 456, farOutliers: 0, seats: 8, peak: [-24.5, -61.0, 210], lake: [-26.06141, -58.0492, "Laguna label"], airport: "FMA", runway: 1800, airports: 8, stations: 3, railKm: 480, routes: 108, spawnTol: 1, minRoadKm: 2480, streets: 30 },
  { D: ARY_TRUE_SIZE, slug: 'jujuy', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Jujuy", spawn: "San Salvador de Jujuy", spawnElev: 1250, flag: "/flags/americas/ar-jujuy.png", registered: 461, inside: 451, farOutliers: 0, seats: 15, peak: [-24.06269, -65.7462, 4422], lake: [-22.98601, -65.16777, "Laguna Verde label"], airport: "JUJ", runway: 2956, airports: 5, stations: 8, railKm: 561, routes: 89, spawnTol: 1, minRoadKm: 1127, streets: 30 },
  { D: ARL_TRUE_SIZE, slug: 'la-pampa', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "La Pampa", spawn: "Santa Rosa", spawnElev: 190, flag: "/flags/americas/ar-la-pampa.png", registered: 192, inside: 186, farOutliers: 0, seats: 20, peak: [-36.14652, -68.18784, 840], lake: [-38.21188, -66.09188, "Laguna La Amarga label"], airport: "RSA", runway: 2300, airports: 8, stations: 8, railKm: 1618, routes: 143, spawnTol: 1, minRoadKm: 3586, streets: 30 },
  { D: ARF_TRUE_SIZE, slug: 'la-rioja', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "La Rioja", spawn: "La Rioja", spawnElev: 500, flag: "/flags/americas/ar-la-rioja.png", registered: 287, inside: 275, farOutliers: 0, seats: 17, peak: [-27.76, -68.8, 5096], lake: [-28.34027, -68.86842, "Laguna Brava label"], airport: "IRJ", runway: 2860, airports: 5, stations: 8, railKm: 865, routes: 55, spawnTol: 1, minRoadKm: 2434, streets: 30 },
  { D: ARM_TRUE_SIZE, slug: 'mendoza', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Mendoza", spawn: "Mendoza", spawnElev: 750, flag: "/flags/americas/ar-mendoza.png", registered: 540, inside: 536, farOutliers: 0, seats: 17, peak: [-32.65315, -70.01196, 5221], lake: [-35.65324, -69.10316, "Laguna Llancanelo label"], airport: "MDZ", runway: 2835, airports: 8, stations: 8, railKm: 1928, routes: 250, spawnTol: 1, minRoadKm: 4067, streets: 30 },
  { D: ARN_TRUE_SIZE, slug: 'misiones-argentina', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Misiones", spawn: "Posadas", spawnElev: 120, flag: "/flags/americas/ar-misiones.png", registered: 458, inside: 413, farOutliers: 0, seats: 16, peak: [-26.5, -54.2, 600], lake: [-27.4, -56.7, "Yacyreta Reservoir label"], airport: "IGR", runway: 3300, airports: 8, stations: 2, railKm: 87, routes: 290, spawnTol: 1, minRoadKm: 2687, streets: 30 },
  { D: ARQ_TRUE_SIZE, slug: 'neuquen', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Neuquén", spawn: "Neuquén", spawnElev: 270, flag: "/flags/americas/ar-neuquen.png", registered: 362, inside: 349, farOutliers: 0, seats: 13, peak: [-36.6366, -70.43127, 3532], lake: [-39.25, -68.75, "El Chocon Reservoir label"], airport: "NQN", runway: 2570, airports: 8, stations: 6, railKm: 242, routes: 214, spawnTol: 1, minRoadKm: 2900, streets: 30 },
  { D: ARR_TRUE_SIZE, slug: 'rio-negro-argentina', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Río Negro", spawn: "Viedma", spawnElev: 10, flag: "/flags/americas/ar-rio-negro.png", registered: 334, inside: 316, farOutliers: 0, seats: 10, peak: [-41.16046, -71.87808, 2415], lake: [-41.0, -71.5, "Nahuel Huapi Lake label"], airport: "BRC", runway: 2348, airports: 8, stations: 8, railKm: 1665, routes: 176, spawnTol: 1, minRoadKm: 3017, streets: 29 },
  { D: ARA_TRUE_SIZE, slug: 'salta', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Salta", spawn: "Salta", spawnElev: 1180, flag: "/flags/americas/ar-salta.png", registered: 868, inside: 852, farOutliers: 0, seats: 19, peak: [-24.71996, -68.53681, 5054], lake: [-25.28, -65.33, "Cabra Corral Reservoir label"], airport: "SLA", runway: 3000, airports: 8, stations: 8, railKm: 1855, routes: 155, spawnTol: 1, minRoadKm: 2650, streets: 30 },
  { D: ARJ_TRUE_SIZE, slug: 'san-juan', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "San Juan", spawn: "San Juan", spawnElev: 640, flag: "/flags/americas/ar-san-juan.png", registered: 290, inside: 284, farOutliers: 0, seats: 16, peak: [-31.97927, -70.11309, 5040], lake: [-31.95913, -68.14599, "Laguna Seca label"], airport: "UAQ", runway: 2460, airports: 3, stations: 8, railKm: 616, routes: 93, spawnTol: 1, minRoadKm: 1783, streets: 30 },
  { D: ARD_TRUE_SIZE, slug: 'san-luis', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "San Luis", spawn: "San Luis", spawnElev: 710, flag: "/flags/americas/ar-san-luis.png", registered: 424, inside: 420, farOutliers: 0, seats: 7, peak: [-33.06477, -66.18156, 1660], lake: [-35.01544, -65.49796, "Laguna Alto del Pedernal label"], airport: "LUQ", runway: 2950, airports: 8, stations: 7, railKm: 1074, routes: 142, spawnTol: 1, minRoadKm: 4566, streets: 30 },
  { D: ARZ_TRUE_SIZE, slug: 'santa-cruz-argentina', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Santa Cruz", spawn: "Río Gallegos", spawnElev: 20, flag: "/flags/americas/ar-santa-cruz.png", registered: 162, inside: 154, farOutliers: 0, seats: 5, peak: [-47.59184, -72.31102, 2780], lake: [-46.45, -71.8, "Buenos Aires Lake label"], airport: "RGL", runway: 2750, airports: 8, stations: 6, railKm: 579, routes: 95, spawnTol: 1, minRoadKm: 6207, streets: 30 },
  { D: ARS_TRUE_SIZE, slug: 'santa-fe', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Santa Fe", spawn: "Santa Fe", spawnElev: 25, flag: "/flags/americas/ar-santa-fe.png", registered: 591, inside: 588, farOutliers: 0, seats: 18, peak: [-30.5, -61.5, 112], lake: [-31.75435, -60.81483, "Reservorio label"], airport: "ROS", runway: 3000, airports: 8, stations: 8, railKm: 5663, routes: 460, spawnTol: 1, minRoadKm: 7798, streets: 30 },
  { D: ARG_TRUE_SIZE, slug: 'santiago-del-estero', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Santiago del Estero", spawn: "Santiago del Estero", spawnElev: 180, flag: "/flags/americas/ar-santiago-del-estero.png", registered: 1368, inside: 1348, farOutliers: 1, seats: 24, peak: [-28.2, -64.8, 525], lake: [-28.30735, -64.10833, "Represa label"], airport: "RHD", runway: 2509, airports: 8, stations: 8, railKm: 2344, routes: 104, spawnTol: 1, minRoadKm: 3902, streets: 30 },
  { D: ARV_TRUE_SIZE, slug: 'tierra-del-fuego', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Tierra del Fuego", spawn: "Ushuaia", spawnElev: 20, flag: "/flags/americas/ar-tierra-del-fuego.png", registered: 85, inside: 42, farOutliers: 32, seats: 2, peak: [-54.52848, -67.64577, 994], lake: [-54.65042, -67.78862, "Lago Escondido label"], airport: "USH", runway: 2800, airports: 8, stations: 0, railKm: 8, routes: 20, spawnTol: 1, minRoadKm: 308, streets: 29 },
  { D: ART_TRUE_SIZE, slug: 'tucuman', iso: 'AR', country: "Argentina", kind: "province", captype: "Province capital", name: "Tucumán", spawn: "San Miguel de Tucumán", spawnElev: 430, flag: "/flags/americas/ar-tucuman.png", registered: 844, inside: 830, farOutliers: 0, seats: 15, peak: [-27.2, -66.0, 4164], lake: [-26.62, -65.2, "El Cadillal Reservoir label"], airport: "TUC", runway: 3500, airports: 6, stations: 8, railKm: 978, routes: 130, spawnTol: 1, minRoadKm: 1876, streets: 30 },
];

for (const { D, slug, iso, country, kind, captype, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  railKm, routes, spawnTol, minRoadKm, streets } of DEPTS) {
  ok(D.slug === slug && D.country === country, `${slug} identity`);
  ok(D.regionKind === kind && D.registerNoun === 'places', `${slug} generic fields`);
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
  ok(D.register.some((e) => e.type === captype), `${slug} capital plotted`);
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
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnElev) < spawnTol,
    `${slug} spawn flattened to researched approx elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  ok(D.water.summary.lakes >= 1 && D.water.summary.rivers >= 2, `${slug} water counts honest`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  ok(D.roads.summary.source.includes('OpenStreetMap'), `${slug} OSM roads source labelled`);
  ok(D.roads.summary.routes === routes, `${slug} route/name groups`);
  ok(D.roads.summary.highwayKm >= minRoadKm, `${slug} highway centreline km`);
  ok(D.roads.summary.heldStreetsMatched === streets && streets >= 2,
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 200, `${slug} modelled streetlights`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['buenos-aires','ciudad-de-buenos-aires','catamarca','chaco','chubut','cordoba-argentina','corrientes','entre-rios','formosa','jujuy','la-pampa','mendoza','misiones-argentina','neuquen','rio-negro-argentina','salta','san-juan','san-luis','santa-fe','santiago-del-estero','tierra-del-fuego','tucuman'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
    `${slug} operating stations honest per country`);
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
    `${country} complete`, 'Modelled trains: none'])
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

// Master World ENTER: Argentina 23 provinces + CABA = 24.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
{
  const c = americas.countries.find((x) => x.iso2 === 'AR');
  ok(c.admin1.length === 24, 'AR 24 units in Master World');
  ok(c.admin1.every((a) => a.route && a.spawn), 'AR ENTER route + spawn all');
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === c.registerCount
    && c.registerCount === 14889,
    'AR admin1 register counts reconcile with country total 14889');
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === 24,
    'AR flags 24/24 verified');
  ok(c.admin1.find((a) => a.slug === 'cordoba').route === '/cordoba-argentina',
    'AR Cordoba disambiguated from Colombia');
  ok(c.admin1.find((a) => a.slug === 'misiones').route === '/misiones-argentina',
    'AR Misiones disambiguated from Paraguay');
  ok(c.admin1.find((a) => a.slug === 'rio-negro').route === '/rio-negro-argentina',
    'AR Rio Negro disambiguated from Uruguay');
  ok(c.admin1.find((a) => a.slug === 'santa-cruz').route === '/santa-cruz-argentina',
    'AR Santa Cruz disambiguated from Bolivia');
  ok(c.admin1.find((a) => a.slug === 'buenos-aires').spawn === 'La Plata',
    'Buenos Aires province spawn La Plata');
  ok(c.admin1.find((a) => a.slug === 'ciudad-de-buenos-aires').spawn === 'Buenos Aires',
    'CABA spawn Buenos Aires');
}
for (const [lat, lon, route] of [
  [-34.92126, -57.95442, '/buenos-aires'],
  [-34.61315, -58.37723, '/ciudad-de-buenos-aires'],
  [-31.40648, -64.18853, '/cordoba-argentina'],
  [-32.88946, -68.84582, '/mendoza'],
  [-27.39184, -55.92379, '/misiones-argentina'],
  [-25.69, -54.44, '/misiones-argentina'],
  [-24.80645, -65.41999, '/salta'],
  [-26.81601, -65.21051, '/tucuman'],
  [-31.64881, -60.70868, '/santa-fe'],
  [-41.13, -71.31, '/rio-negro-argentina'],
  [-50.34, -72.26, '/santa-cruz-argentina'],
  [-54.81084, -68.31591, '/tierra-del-fuego'],
  [-38.95078, -68.0592, '/neuquen'],
  [-43.30031, -65.10564, '/chubut']]) {
  const c = americas.countries.find((x) => x.iso2 === 'AR');
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Argentina', 'ar-buenos-aires', '/buenos-aires'],
  ['La Plata', 'ar-buenos-aires', '/buenos-aires'],
  ['Buenos Aires', 'ar-ciudad-de-buenos-aires', '/ciudad-de-buenos-aires'],
  ['Cordoba', 'ar-cordoba', '/cordoba-argentina'],
  ['Mendoza', 'ar-mendoza', '/mendoza'],
  ['Posadas', 'ar-misiones', '/misiones-argentina'],
  ['Salta', 'ar-salta', '/salta'],
  ['Tucuman', 'ar-tucuman', '/tucuman'],
  ['Santa Fe', 'ar-santa-fe', '/santa-fe'],
  ['Viedma', 'ar-rio-negro', '/rio-negro-argentina'],
  ['Ushuaia', 'ar-tierra-del-fuego', '/tierra-del-fuego'],
  ['Rio Gallegos', 'ar-santa-cruz', '/santa-cruz-argentina']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27], ['PY', 18], ['UY', 19], ['CL', 16]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n, `${iso} complete ${n} untouched`);
}
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(Object.keys(BUILT_STATE_WORLDS).length === 51, 'USA complete 51 built, untouched');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

console.log(`argentina-true-size: ${checks} checks pass`);
