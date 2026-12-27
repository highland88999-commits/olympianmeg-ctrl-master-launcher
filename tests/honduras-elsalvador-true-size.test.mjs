// tests/honduras-elsalvador-true-size.test.mjs — Master World
// Honduras all-18 + El Salvador all-14 (Dec 27 2026): every department true-size Layers 0-10 +
// Airports + register, same stack as Canada provinces / USA
// states / Mexico; data sources adapted honestly (GeoNames
// register ALL places plotted, OpenStreetMap roads/rail/peaks/
// water, OurAirports + OSM runway geometry); ENTER from Master
// World Honduras/El Salvador; prior countries unbroken. Rail
// historic only, no operating scheduled passenger service in
// this build, no trains. Flag gaps honest (no fake). SV La Paz
// route /la-paz-el-salvador (plain /la-paz is Honduras).
import assert from 'node:assert';
import fs from 'node:fs';
import { HNAT_TRUE_SIZE } from '../lib/atlantida/true-size.js';
import { HNCH_TRUE_SIZE } from '../lib/choluteca/true-size.js';
import { HNCL_TRUE_SIZE } from '../lib/colon/true-size.js';
import { HNCM_TRUE_SIZE } from '../lib/comayagua/true-size.js';
import { HNCP_TRUE_SIZE } from '../lib/copan/true-size.js';
import { HNCR_TRUE_SIZE } from '../lib/cortes/true-size.js';
import { HNEP_TRUE_SIZE } from '../lib/el-paraiso/true-size.js';
import { HNFM_TRUE_SIZE } from '../lib/francisco-morazan/true-size.js';
import { HNGD_TRUE_SIZE } from '../lib/gracias-a-dios/true-size.js';
import { HNIN_TRUE_SIZE } from '../lib/intibuca/true-size.js';
import { HNIB_TRUE_SIZE } from '../lib/islas-de-la-bahia/true-size.js';
import { HNLP_TRUE_SIZE } from '../lib/la-paz/true-size.js';
import { HNLE_TRUE_SIZE } from '../lib/lempira/true-size.js';
import { HNOC_TRUE_SIZE } from '../lib/ocotepeque/true-size.js';
import { HNOL_TRUE_SIZE } from '../lib/olancho/true-size.js';
import { HNSB_TRUE_SIZE } from '../lib/santa-barbara/true-size.js';
import { HNVA_TRUE_SIZE } from '../lib/valle/true-size.js';
import { HNYO_TRUE_SIZE } from '../lib/yoro/true-size.js';
import { SVAH_TRUE_SIZE } from '../lib/ahuachapan/true-size.js';
import { SVCA_TRUE_SIZE } from '../lib/cabanas/true-size.js';
import { SVCH_TRUE_SIZE } from '../lib/chalatenango/true-size.js';
import { SVCU_TRUE_SIZE } from '../lib/cuscatlan/true-size.js';
import { SVLI_TRUE_SIZE } from '../lib/la-libertad/true-size.js';
import { SVPA_TRUE_SIZE } from '../lib/la-paz-el-salvador/true-size.js';
import { SVUN_TRUE_SIZE } from '../lib/la-union/true-size.js';
import { SVMO_TRUE_SIZE } from '../lib/morazan/true-size.js';
import { SVSM_TRUE_SIZE } from '../lib/san-miguel/true-size.js';
import { SVSS_TRUE_SIZE } from '../lib/san-salvador/true-size.js';
import { SVSV_TRUE_SIZE } from '../lib/san-vicente/true-size.js';
import { SVSA_TRUE_SIZE } from '../lib/santa-ana/true-size.js';
import { SVSO_TRUE_SIZE } from '../lib/sonsonate/true-size.js';
import { SVUS_TRUE_SIZE } from '../lib/usulutan/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: HNAT_TRUE_SIZE, slug: 'atlantida', iso: 'HN', country: "Honduras", name: "Atlántida", spawn: "La Ceiba", spawnElev: 10, flag: null, registered: 286, inside: 255, farOutliers: 1, seats: 0, peak: [15.46793, -87.26103, 1826], lake: [15.88873, -87.6417, "Laguna El Diamante label"], airport: "LCE", runway: 3010, airports: 3, stations: 2, railKm: 167, routes: 13, spawnTol: 1, minRoadKm: 216, streets: 30 },
  { D: HNCH_TRUE_SIZE, slug: 'choluteca', iso: 'HN', country: "Honduras", name: "Choluteca", spawn: "Ciudad Choluteca", spawnElev: 50, flag: null, registered: 1479, inside: 1458, farOutliers: 6, seats: 0, peak: [13.3143, -86.72741, 1264], lake: [13.05189, -87.01929, "Lago label"], airport: "MHNC", runway: 1057, airports: 6, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 313, streets: 30 },
  { D: HNCL_TRUE_SIZE, slug: 'colon', iso: 'HN', country: "Honduras", name: "Colón", spawn: "Trujillo", spawnElev: 10, flag: "/flags/americas/hn-colon.png", registered: 261, inside: 207, farOutliers: 0, seats: 0, peak: [15.32234, -85.1697, 994], lake: [15.89247, -85.59239, "Laguna Gualán label"], airport: "TJI", runway: 1071, airports: 5, stations: 0, railKm: 18, routes: 7, spawnTol: 1, minRoadKm: 237, streets: 30 },
  { D: HNCM_TRUE_SIZE, slug: 'comayagua', iso: 'HN', country: "Honduras", name: "Comayagua", spawn: "Comayagua", spawnElev: 594, flag: "/flags/americas/hn-comayagua.png", registered: 589, inside: 549, farOutliers: 1, seats: 0, peak: [14.8159, -87.88584, 1535], lake: [14.88, -87.98, "Lake Yojoa label"], airport: "XPL", runway: 2458, airports: 1, stations: 0, railKm: 0, routes: 24, spawnTol: 1, minRoadKm: 473, streets: 30 },
  { D: HNCP_TRUE_SIZE, slug: 'copan', iso: 'HN', country: "Honduras", name: "Copán", spawn: "Santa Rosa de Copán", spawnElev: 1120, flag: "/flags/americas/hn-copan.png", registered: 719, inside: 703, farOutliers: 3, seats: 0, peak: [15.1092, -88.91848, 1714], lake: [14.93834, -89.08574, "TANQUE label"], airport: "MHUY", runway: 1490, airports: 2, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 216, streets: 30 },
  { D: HNCR_TRUE_SIZE, slug: 'cortes', iso: 'HN', country: "Honduras", name: "Cortés", spawn: "San Pedro Sula", spawnElev: 83, flag: "/flags/americas/hn-cortes.png", registered: 543, inside: 461, farOutliers: 0, seats: 1, peak: [15.86176, -87.82027, 1258], lake: [15.8481, -87.76411, "Río Ulúa label"], airport: "SAP", runway: 2805, airports: 2, stations: 8, railKm: 189, routes: 52, spawnTol: 1, minRoadKm: 620, streets: 30 },
  { D: HNEP_TRUE_SIZE, slug: 'el-paraiso', iso: 'HN', country: "Honduras", name: "El Paraíso", spawn: "Yuscarán", spawnElev: 970, flag: null, registered: 1048, inside: 974, farOutliers: 0, seats: 0, peak: [13.76304, -86.39861, 1580], lake: [14.05658, -86.56511, "pilas de oxidacion label"], airport: "MHNB", runway: 1373, airports: 3, stations: 0, railKm: 0, routes: 18, spawnTol: 1, minRoadKm: 368, streets: 30 },
  { D: HNFM_TRUE_SIZE, slug: 'francisco-morazan', iso: 'HN', country: "Honduras", name: "Francisco Morazán", spawn: "Tegucigalpa", spawnElev: 990, flag: "/flags/americas/hn-francisco-morazan.png", registered: 2726, inside: 2663, farOutliers: 0, seats: 0, peak: [14.62793, -86.81595, 1607], lake: [13.99299, -87.27768, "Embalse La Concepción label"], airport: "TGU", runway: 1863, airports: 4, stations: 0, railKm: 0, routes: 60, spawnTol: 1, minRoadKm: 703, streets: 30 },
  { D: HNGD_TRUE_SIZE, slug: 'gracias-a-dios', iso: 'HN', country: "Honduras", name: "Gracias a Dios", spawn: "Puerto Lempira", spawnElev: 5, flag: "/flags/americas/hn-gracias-a-dios.png", registered: 260, inside: 205, farOutliers: 0, seats: 0, peak: [14.8365, -84.99747, 428], lake: [15.35, -83.85, "Caratasca Lagoon label"], airport: "PEU", runway: 1533, airports: 8, stations: 0, railKm: 0, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 30 },
  { D: HNIN_TRUE_SIZE, slug: 'intibuca', iso: 'HN', country: "Honduras", name: "Intibucá", spawn: "La Esperanza", spawnElev: 1700, flag: "/flags/americas/hn-intibuca.png", registered: 459, inside: 316, farOutliers: 0, seats: 0, peak: [14.3112, -88.29087, 1582], lake: [14.37573, -88.18336, "Laguna de Chiligatoro label"], airport: "LEZ", runway: 903, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 214, streets: 30 },
  { D: HNIB_TRUE_SIZE, slug: 'islas-de-la-bahia', iso: 'HN', country: "Honduras", name: "Islas de la Bahía", spawn: "Coxen Hole", spawnElev: 10, flag: null, registered: 63, inside: 37, farOutliers: 0, seats: 0, peak: [16.47549, -85.88954, 311], lake: [16.10033, -86.93349, "Turtle Harbour Pond label"], airport: "RTB", runway: 2240, airports: 4, stations: 0, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 51, streets: 30 },
  { D: HNLP_TRUE_SIZE, slug: 'la-paz', iso: 'HN', country: "Honduras", name: "La Paz", spawn: "La Paz", spawnElev: 750, flag: null, registered: 529, inside: 496, farOutliers: 0, seats: 0, peak: [14.13, -87.83, 1425], lake: [14.32432, -87.70763, "Aguas Termales label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 16, spawnTol: 1, minRoadKm: 222, streets: 30 },
  { D: HNLE_TRUE_SIZE, slug: 'lempira', iso: 'HN', country: "Honduras", name: "Lempira", spawn: "Gracias", spawnElev: 800, flag: "/flags/americas/hn-lempira.png", registered: 969, inside: 875, farOutliers: 2, seats: 0, peak: [14.40969, -88.7932, 2137], lake: [14.79593, -88.41483, "tanque label"], airport: "GAC", runway: 1178, airports: 4, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 195, streets: 29 },
  { D: HNOC_TRUE_SIZE, slug: 'ocotepeque', iso: 'HN', country: "Honduras", name: "Ocotepeque", spawn: "Nueva Ocotepeque", spawnElev: 860, flag: "/flags/americas/hn-ocotepeque.png", registered: 283, inside: 269, farOutliers: 0, seats: 0, peak: [14.66997, -89.11519, 1814], lake: [14.48382, -89.13281, "Nueva Ocotepeque reservoir label (no named lake in OSM extract, honest)"], airport: "MHNV", runway: 425, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 158, streets: 30 },
  { D: HNOL_TRUE_SIZE, slug: 'olancho', iso: 'HN', country: "Honduras", name: "Olancho", spawn: "Juticalpa", spawnElev: 450, flag: "/flags/americas/hn-olancho.png", registered: 747, inside: 726, farOutliers: 6, seats: 0, peak: [14.90941, -85.99231, 1428], lake: [14.50541, -85.96886, "Hidroeléctrica Patuca III label"], airport: "MHCA", runway: 1547, airports: 8, stations: 0, railKm: 0, routes: 13, spawnTol: 1, minRoadKm: 640, streets: 30 },
  { D: HNSB_TRUE_SIZE, slug: 'santa-barbara', iso: 'HN', country: "Honduras", name: "Santa Bárbara", spawn: "Santa Bárbara", spawnElev: 290, flag: "/flags/americas/hn-santa-barbara.png", registered: 716, inside: 682, farOutliers: 2, seats: 0, peak: [15.26622, -88.15039, 2058], lake: [14.88, -88.02, "Lake Yojoa label"], airport: "MHGA", runway: 604, airports: 3, stations: 0, railKm: 0, routes: 13, spawnTol: 1, minRoadKm: 269, streets: 30 },
  { D: HNVA_TRUE_SIZE, slug: 'valle', iso: 'HN', country: "Honduras", name: "Valle", spawn: "Nacaome", spawnElev: 50, flag: null, registered: 643, inside: 593, farOutliers: 2, seats: 0, peak: [13.83761, -87.72781, 492], lake: [13.28407, -87.65581, "Laguna label"], airport: "MHSL", runway: 1262, airports: 1, stations: 0, railKm: 0, routes: 9, spawnTol: 1, minRoadKm: 160, streets: 30 },
  { D: HNYO_TRUE_SIZE, slug: 'yoro', iso: 'HN', country: "Honduras", name: "Yoro", spawn: "Yoro", spawnElev: 660, flag: null, registered: 647, inside: 578, farOutliers: 0, seats: 1, peak: [15.55805, -86.87478, 1860], lake: [15.52566, -87.66131, "Rio Guaymon label"], airport: "CYL", runway: 1183, airports: 6, stations: 0, railKm: 39, routes: 16, spawnTol: 1, minRoadKm: 384, streets: 30 },
  { D: SVAH_TRUE_SIZE, slug: 'ahuachapan', iso: 'SV', country: "El Salvador", name: "Ahuachapán", spawn: "Ahuachapán", spawnElev: 785, flag: null, registered: 242, inside: 237, farOutliers: 0, seats: 0, peak: [13.70168, -89.81631, 1381], lake: [13.95311, -89.86202, "Laguna Llano El Espino label"], airport: "MSZT", runway: 995, airports: 1, stations: 3, railKm: 20, routes: 11, spawnTol: 1, minRoadKm: 121, streets: 30 },
  { D: SVCA_TRUE_SIZE, slug: 'cabanas', iso: 'SV', country: "El Salvador", name: "Cabañas", spawn: "Sensuntepeque", spawnElev: 750, flag: "/flags/americas/sv-cabanas.png", registered: 181, inside: 167, farOutliers: 0, seats: 0, peak: [13.84843, -88.53352, 638], lake: [13.95, -88.88, "Cerron Grande Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 133, streets: 30 },
  { D: SVCH_TRUE_SIZE, slug: 'chalatenango', iso: 'SV', country: "El Salvador", name: "Chalatenango", spawn: "Chalatenango", spawnElev: 400, flag: "/flags/americas/sv-chalatenango.png", registered: 283, inside: 248, farOutliers: 0, seats: 0, peak: [14.38439, -89.12915, 2048], lake: [13.95, -88.92, "Cerron Grande Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 2, routes: 22, spawnTol: 1, minRoadKm: 177, streets: 30 },
  { D: SVCU_TRUE_SIZE, slug: 'cuscatlan', iso: 'SV', country: "El Salvador", name: "Cuscatlán", spawn: "Cojutepeque", spawnElev: 860, flag: "/flags/americas/sv-cuscatlan.png", registered: 154, inside: 144, farOutliers: 0, seats: 0, peak: [13.88282, -89.11293, 1097], lake: [13.68, -89.02, "Lake Ilopango label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 28, routes: 9, spawnTol: 1, minRoadKm: 93, streets: 30 },
  { D: SVLI_TRUE_SIZE, slug: 'la-libertad', iso: 'SV', country: "El Salvador", name: "La Libertad", spawn: "Santa Tecla", spawnElev: 965, flag: "/flags/americas/sv-la-libertad.png", registered: 355, inside: 327, farOutliers: 0, seats: 0, peak: [13.81809, -89.34703, 1054], lake: [13.7785, -89.3541, "Laguna de Chanmico label"], airport: "SV-0002", runway: 698, airports: 1, stations: 2, railKm: 38, routes: 72, spawnTol: 1, minRoadKm: 436, streets: 30 },
  { D: SVPA_TRUE_SIZE, slug: 'la-paz-el-salvador', iso: 'SV', country: "El Salvador", name: "La Paz (El Salvador)", spawn: "Zacatecoluca", spawnElev: 175, flag: "/flags/americas/sv-la-paz.png", registered: 216, inside: 193, farOutliers: 0, seats: 0, peak: [13.40845, -89.12585, 356], lake: [13.4697, -89.00105, "Laguna Nahualapa label"], airport: "SAL", runway: 3200, airports: 1, stations: 1, railKm: 1, routes: 20, spawnTol: 1, minRoadKm: 158, streets: 30 },
  { D: SVUN_TRUE_SIZE, slug: 'la-union', iso: 'SV', country: "El Salvador", name: "La Unión", spawn: "La Unión", spawnElev: 10, flag: "/flags/americas/sv-la-union.png", registered: 325, inside: 290, farOutliers: 0, seats: 0, peak: [13.85509, -87.7787, 1087], lake: [13.44697, -87.9633, "La Represa label"], airport: "MSET", runway: 1341, airports: 2, stations: 1, railKm: 44, routes: 20, spawnTol: 1, minRoadKm: 207, streets: 30 },
  { D: SVMO_TRUE_SIZE, slug: 'morazan', iso: 'SV', country: "El Salvador", name: "Morazán", spawn: "San Francisco", spawnElev: 260, flag: "/flags/americas/sv-morazan.png", registered: 223, inside: 204, farOutliers: 0, seats: 0, peak: [13.99026, -88.23732, 1247], lake: [13.88822, -88.19674, "Poza La Sirena label"], airport: "MSLD", runway: 1000, airports: 1, stations: 0, railKm: 0, routes: 15, spawnTol: 1, minRoadKm: 162, streets: 30 },
  { D: SVSM_TRUE_SIZE, slug: 'san-miguel', iso: 'SV', country: "El Salvador", name: "San Miguel", spawn: "San Miguel", spawnElev: 130, flag: null, registered: 432, inside: 403, farOutliers: 1, seats: 0, peak: [13.72688, -88.4992, 1598], lake: [13.32, -88.07, "Lake Olomega label"], airport: "MSAC", runway: 782, airports: 2, stations: 2, railKm: 39, routes: 39, spawnTol: 1, minRoadKm: 319, streets: 30 },
  { D: SVSS_TRUE_SIZE, slug: 'san-salvador', iso: 'SV', country: "El Salvador", name: "San Salvador", spawn: "San Salvador", spawnElev: 660, flag: "/flags/americas/sv-san-salvador.png", registered: 1468, inside: 1395, farOutliers: 0, seats: 0, peak: [13.94031, -89.18825, 1468], lake: [13.67, -89.05, "Lake Ilopango label"], airport: "ILS", runway: 2240, airports: 2, stations: 8, railKm: 41, routes: 96, spawnTol: 1, minRoadKm: 404, streets: 30 },
  { D: SVSV_TRUE_SIZE, slug: 'san-vicente', iso: 'SV', country: "El Salvador", name: "San Vicente", spawn: "San Vicente", spawnElev: 390, flag: "/flags/americas/sv-san-vicente.png", registered: 171, inside: 163, farOutliers: 0, seats: 0, peak: [13.32965, -88.76783, 1636], lake: [13.7, -88.78, "Lake Apastepeque label"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 59, routes: 8, spawnTol: 1, minRoadKm: 122, streets: 30 },
  { D: SVSA_TRUE_SIZE, slug: 'santa-ana', iso: 'SV', country: "El Salvador", name: "Santa Ana", spawn: "Santa Ana", spawnElev: 665, flag: "/flags/americas/sv-santa-ana.png", registered: 328, inside: 308, farOutliers: 0, seats: 0, peak: [14.41619, -89.36721, 1796], lake: [13.87, -89.55, "Lake Coatepeque label"], airport: null, runway: 0, airports: 0, stations: 5, railKm: 139, routes: 38, spawnTol: 1, minRoadKm: 302, streets: 30 },
  { D: SVSO_TRUE_SIZE, slug: 'sonsonate', iso: 'SV', country: "El Salvador", name: "Sonsonate", spawn: "Sonsonate", spawnElev: 225, flag: null, registered: 185, inside: 174, farOutliers: 0, seats: 0, peak: [13.76622, -89.4473, 615], lake: [13.90283, -89.72276, "Laguna Seca de las Ranas label"], airport: "MSJC", runway: 814, airports: 1, stations: 5, railKm: 53, routes: 26, spawnTol: 1, minRoadKm: 208, streets: 30 },
  { D: SVUS_TRUE_SIZE, slug: 'usulutan', iso: 'SV', country: "El Salvador", name: "Usulután", spawn: "Usulután", spawnElev: 90, flag: "/flags/americas/sv-usulutan.png", registered: 326, inside: 318, farOutliers: 0, seats: 0, peak: [13.25464, -88.78374, 577], lake: [13.25274, -88.73757, "Laguna San Juan del Gozo label"], airport: "MSBS", runway: 1524, airports: 8, stations: 2, railKm: 46, routes: 18, spawnTol: 1, minRoadKm: 189, streets: 30 },
];

for (const { D, slug, iso, country, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  railKm, routes, spawnTol, minRoadKm, streets } of DEPTS) {
  ok(D.slug === slug && D.country === country, `${slug} identity`);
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
  ok(Math.abs(D.elevationLatLon(spawnPlace.lat, spawnPlace.lon) - spawnElev) < spawnTol,
    `${slug} spawn flattened to researched approx elevation`);
  ok(D.forestZones.length >= 6, `${slug} forest zones`);
  ok(D.water.summary.lakes >= 1 && D.water.summary.rivers >= 2, `${slug} water counts honest`);
  ok(D.water.waterAt(lake[0], lake[1])?.name === lake[2], `${slug} HUD water ${lake[2]}`);
  ok(D.water.summary.waterfalls >= 5, `${slug} waterfalls`);
  ok(D.roads.summary.source.includes('OpenStreetMap'), `${slug} OSM roads source labelled`);
  ok(D.roads.summary.routes === routes, `${slug} route/name groups`);
  ok(D.roads.summary.highwayKm >= minRoadKm, `${slug} highway centreline km`);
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
    iso === 'HN' ? '18 of 18 departments' : '14 of 14 departments',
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

// Master World ENTER: Honduras 18/18 + El Salvador 14/14 built.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, total] of [['HN', 18], ['SV', 14]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === total, `${iso} ${total} departments in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn), `${iso} ENTER route + spawn all`);
}
const hn = americas.countries.find((c) => c.iso2 === 'HN');
const sv = americas.countries.find((c) => c.iso2 === 'SV');
ok(hn.admin1.find((a) => a.slug === 'la-paz').route === '/la-paz', 'HN La Paz plain route');
ok(sv.admin1.find((a) => a.slug === 'la-paz').route === '/la-paz-el-salvador',
  'SV La Paz disambiguated route, no clash');
for (const [c, lat, lon, route] of [[hn, 15.75971, -86.78221, '/atlantida'],
  [hn, 14.0818, -87.20681, '/francisco-morazan'], [hn, 15.50585, -88.02588, '/cortes'],
  [hn, 16.31553, -86.53966, '/islas-de-la-bahia'], [hn, 15.26566, -83.77436, '/gracias-a-dios'],
  [sv, 13.68935, -89.18718, '/san-salvador'], [sv, 13.50872, -88.87017, '/la-paz-el-salvador'],
  [sv, 13.48261, -88.18211, '/san-miguel'], [sv, 13.98827, -89.55685, '/santa-ana']])
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug, route] of [['Honduras', 'hn-atlantida', '/atlantida'],
  ['Tegucigalpa', 'hn-francisco-morazan', '/francisco-morazan'],
  ['San Pedro Sula', 'hn-cortes', '/cortes'], ['Copán', 'hn-copan', '/copan'],
  ['Ahuachapán', 'sv-ahuachapan', '/ahuachapan'],
  ['San Salvador', 'sv-san-salvador', '/san-salvador'],
  ['Zacatecoluca', 'sv-la-paz', '/la-paz-el-salvador'],
  ['Santa Ana', 'sv-santa-ana', '/santa-ana']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6]]) {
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

console.log(`honduras-elsalvador-true-size: ${checks} checks pass`);
