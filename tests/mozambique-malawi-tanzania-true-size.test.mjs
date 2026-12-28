// tests/mozambique-malawi-tanzania-true-size.test.mjs —
// Master World Mozambique11+Malawi27+Tanzania30
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): MZ 11 official
// (blanks 1,481 outline), MW 27 (official 28,
// Karonga missing named, register 3 Regions all
// outline, route mwanza-malawi collision named),
// TZ 30 (official 31, Songwe missing named,
// variant register rows direct, blanks 10),
// true-size Layers 0-10 + Airports + register;
// GeoNames 38,426 places plotted (MZ 22,688
// MW 7,980 TZ 7,758), direct where names
// match, split/blank outline, spawn forced.
// OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail CFM, CEAR/Malawi Railways,
// TRC/SGR/TAZARA labelled.
// Flags 6/68.
import assert from 'node:assert';
import fs from 'node:fs';
import { MZCD_TRUE_SIZE } from '../lib/cabo-delgado/true-size.js';
import { MZG_TRUE_SIZE } from '../lib/gaza/true-size.js';
import { MZI_TRUE_SIZE } from '../lib/inhambane/true-size.js';
import { MZM_TRUE_SIZE } from '../lib/manica/true-size.js';
import { MZM2_TRUE_SIZE } from '../lib/maputo/true-size.js';
import { MZMC_TRUE_SIZE } from '../lib/maputo-city/true-size.js';
import { MZN_TRUE_SIZE } from '../lib/nampula/true-size.js';
import { MZN2_TRUE_SIZE } from '../lib/niassa/true-size.js';
import { MZS_TRUE_SIZE } from '../lib/sofala/true-size.js';
import { MZT_TRUE_SIZE } from '../lib/tete/true-size.js';
import { MZZ_TRUE_SIZE } from '../lib/zambezia/true-size.js';
import { MWB_TRUE_SIZE } from '../lib/balaka/true-size.js';
import { MWB2_TRUE_SIZE } from '../lib/blantyre/true-size.js';
import { MWC_TRUE_SIZE } from '../lib/chikwawa/true-size.js';
import { MWC2_TRUE_SIZE } from '../lib/chiradzulu/true-size.js';
import { MWC3_TRUE_SIZE } from '../lib/chitipa/true-size.js';
import { MWD_TRUE_SIZE } from '../lib/dedza/true-size.js';
import { MWD2_TRUE_SIZE } from '../lib/dowa/true-size.js';
import { MWK_TRUE_SIZE } from '../lib/kasungu/true-size.js';
import { MWL_TRUE_SIZE } from '../lib/likoma/true-size.js';
import { MWL2_TRUE_SIZE } from '../lib/lilongwe/true-size.js';
import { MWM_TRUE_SIZE } from '../lib/machinga/true-size.js';
import { MWM2_TRUE_SIZE } from '../lib/mangochi/true-size.js';
import { MWM3_TRUE_SIZE } from '../lib/mchinji/true-size.js';
import { MWM4_TRUE_SIZE } from '../lib/mulanje/true-size.js';
import { MWMM_TRUE_SIZE } from '../lib/mwanza-malawi/true-size.js';
import { MWM5_TRUE_SIZE } from '../lib/mzimba/true-size.js';
import { MWN_TRUE_SIZE } from '../lib/neno/true-size.js';
import { MWNB_TRUE_SIZE } from '../lib/nkhata-bay/true-size.js';
import { MWN2_TRUE_SIZE } from '../lib/nkhotakota/true-size.js';
import { MWN3_TRUE_SIZE } from '../lib/nsanje/true-size.js';
import { MWN4_TRUE_SIZE } from '../lib/ntcheu/true-size.js';
import { MWN5_TRUE_SIZE } from '../lib/ntchisi/true-size.js';
import { MWP_TRUE_SIZE } from '../lib/phalombe/true-size.js';
import { MWR_TRUE_SIZE } from '../lib/rumphi/true-size.js';
import { MWS_TRUE_SIZE } from '../lib/salima/true-size.js';
import { MWT_TRUE_SIZE } from '../lib/thyolo/true-size.js';
import { MWZ_TRUE_SIZE } from '../lib/zomba/true-size.js';
import { TZA_TRUE_SIZE } from '../lib/arusha/true-size.js';
import { TZDES_TRUE_SIZE } from '../lib/dar-es-salaam/true-size.js';
import { TZD_TRUE_SIZE } from '../lib/dodoma/true-size.js';
import { TZG_TRUE_SIZE } from '../lib/geita/true-size.js';
import { TZI_TRUE_SIZE } from '../lib/iringa/true-size.js';
import { TZK_TRUE_SIZE } from '../lib/kagera/true-size.js';
import { TZKP_TRUE_SIZE } from '../lib/kaskazini-pemba/true-size.js';
import { TZKU_TRUE_SIZE } from '../lib/kaskazini-unguja/true-size.js';
import { TZK2_TRUE_SIZE } from '../lib/katavi/true-size.js';
import { TZK3_TRUE_SIZE } from '../lib/kigoma/true-size.js';
import { TZK4_TRUE_SIZE } from '../lib/kilimanjaro/true-size.js';
import { TZKP2_TRUE_SIZE } from '../lib/kusini-pemba/true-size.js';
import { TZL_TRUE_SIZE } from '../lib/lindi/true-size.js';
import { TZM_TRUE_SIZE } from '../lib/manyara/true-size.js';
import { TZM2_TRUE_SIZE } from '../lib/mara/true-size.js';
import { TZM3_TRUE_SIZE } from '../lib/mbeya/true-size.js';
import { TZM4_TRUE_SIZE } from '../lib/morogoro/true-size.js';
import { TZM5_TRUE_SIZE } from '../lib/mtwara/true-size.js';
import { TZM6_TRUE_SIZE } from '../lib/mwanza/true-size.js';
import { TZN_TRUE_SIZE } from '../lib/njombe/true-size.js';
import { TZP_TRUE_SIZE } from '../lib/pwani/true-size.js';
import { TZR_TRUE_SIZE } from '../lib/rukwa/true-size.js';
import { TZR2_TRUE_SIZE } from '../lib/ruvuma/true-size.js';
import { TZS_TRUE_SIZE } from '../lib/shinyanga/true-size.js';
import { TZS2_TRUE_SIZE } from '../lib/simiyu/true-size.js';
import { TZS3_TRUE_SIZE } from '../lib/singida/true-size.js';
import { TZT_TRUE_SIZE } from '../lib/tabora/true-size.js';
import { TZT2_TRUE_SIZE } from '../lib/tanga/true-size.js';
import { TZZSA_TRUE_SIZE } from '../lib/zanzibar-south-and-central/true-size.js';
import { TZZW_TRUE_SIZE } from '../lib/zanzibar-west/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: MZCD_TRUE_SIZE, slug: 'cabo-delgado', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Cabo Delgado", spawn: "Pemba", spawnElev: 30, flag: "/flags/africa/mz-cabo-delgado.png", registered: 2621, inside: 2580, farOutliers: 0, seats: 0, peak: [-12.5, 39.5, 675], lake: [-12.60943, 40.24761, "Lake Bilibiza label"], airport: "POL", runway: 1800, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 3287, streets: 10 },
  { D: MZG_TRUE_SIZE, slug: 'gaza', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Gaza", spawn: "Xai-Xai", spawnElev: 10, flag: null, registered: 2208, inside: 2177, farOutliers: 0, seats: 1, peak: [-23.444, 31.54703, 356], lake: [-24.90192, 34.29568, "Nhambavale label"], airport: "VJB", runway: 1800, airports: 7, stations: 2, passenger: 2, railKm: 389, routes: 26, spawnTol: 21, minRoadKm: 2272, streets: 0 },
  { D: MZI_TRUE_SIZE, slug: 'inhambane', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Inhambane", spawn: "Inhambane", spawnElev: 10, flag: "/flags/africa/mz-inhambane.png", registered: 4287, inside: 4184, farOutliers: 0, seats: 0, peak: [-22.9025, 34.376, 105], lake: [-24.73912, 34.77848, "Lagoa Quissico label"], airport: "INH", runway: 1500, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 2574, streets: 1 },
  { D: MZM_TRUE_SIZE, slug: 'manica', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Manica", spawn: "Chimoio", spawnElev: 650, flag: null, registered: 1423, inside: 1395, farOutliers: 0, seats: 0, peak: [-19.783, 33.05, 1827], lake: [-19.15, 33.15, "Chicamba Dam label"], airport: "VPY", runway: 2400, airports: 4, stations: 5, passenger: 5, railKm: 212, routes: 38, spawnTol: 21, minRoadKm: 2674, streets: 3 },
  { D: MZM2_TRUE_SIZE, slug: 'maputo', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Maputo", spawn: "Matola", spawnElev: 20, flag: null, registered: 1692, inside: 1605, farOutliers: 0, seats: 1, peak: [-26.52689, 32.13493, 354], lake: [-26.12158, 32.20999, "Barragem Pequenos Libombos label"], airport: "MZ-0054", runway: 1144, airports: 4, stations: 7, passenger: 7, railKm: 557, routes: 59, spawnTol: 21, minRoadKm: 1899, streets: 20 },
  { D: MZMC_TRUE_SIZE, slug: 'maputo-city', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Maputo City", spawn: "Maputo", spawnElev: 30, flag: "/flags/africa/mz-maputo-city.png", registered: 10, inside: 8, farOutliers: 1, seats: 0, peak: [-25.9175, 32.588, 105], lake: [-25.93158, 32.59172, "Bacia de Retenção (Conselho Municipal) label"], airport: "MPM", runway: 3660, airports: 1, stations: 1, passenger: 1, railKm: 57, routes: 91, spawnTol: 21, minRoadKm: 147, streets: 30 },
  { D: MZN_TRUE_SIZE, slug: 'nampula', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Nampula", spawn: "Nampula", spawnElev: 430, flag: null, registered: 3193, inside: 3094, farOutliers: 0, seats: 0, peak: [-15.25306, 39.3978, 600], lake: [-15.0, 40.7, "Indian Ocean shore label"], airport: "APL", runway: 2000, airports: 6, stations: 6, passenger: 6, railKm: 765, routes: 46, spawnTol: 21, minRoadKm: 3993, streets: 13 },
  { D: MZN2_TRUE_SIZE, slug: 'niassa', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Niassa", spawn: "Lichinga", spawnElev: 1360, flag: null, registered: 1581, inside: 1570, farOutliers: 0, seats: 0, peak: [-13.1851, 35.23497, 1350], lake: [-12.5, 34.8, "Lake Malawi label"], airport: "VXC", runway: 2530, airports: 7, stations: 2, passenger: 2, railKm: 403, routes: 17, spawnTol: 21, minRoadKm: 3294, streets: 0 },
  { D: MZS_TRUE_SIZE, slug: 'sofala', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Sofala", spawn: "Beira", spawnElev: 10, flag: null, registered: 1468, inside: 1419, farOutliers: 0, seats: 0, peak: [-18.40501, 34.1059, 1397], lake: [-18.89277, 34.49883, "Lago Urema label"], airport: "BEW", runway: 2400, airports: 8, stations: 6, passenger: 6, railKm: 622, routes: 28, spawnTol: 21, minRoadKm: 3021, streets: 17 },
  { D: MZT_TRUE_SIZE, slug: 'tete', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Tete", spawn: "Tete", spawnElev: 150, flag: null, registered: 1471, inside: 1423, farOutliers: 0, seats: 0, peak: [-14.91439, 33.59328, 1072], lake: [-15.6, 32.7, "Cahora Bassa label"], airport: "TET", runway: 2507, airports: 8, stations: 2, passenger: 2, railKm: 425, routes: 43, spawnTol: 21, minRoadKm: 3481, streets: 13 },
  { D: MZZ_TRUE_SIZE, slug: 'zambezia', iso: 'MZ', country: "Mozambique", kind: "province", captype: "Provincial capital", name: "Zambezia", spawn: "Quelimane", spawnElev: 20, flag: "/flags/africa/mz-zambezia.png", registered: 2734, inside: 2696, farOutliers: 0, seats: 0, peak: [-15.367, 37.067, 1814], lake: [-17.40954, 37.27153, "Lago Tundamela label"], airport: "UEL", runway: 1800, airports: 8, stations: 2, passenger: 2, railKm: 148, routes: 40, spawnTol: 21, minRoadKm: 5435, streets: 6 },
  { D: MWB_TRUE_SIZE, slug: 'balaka', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Balaka", spawn: "Balaka", spawnElev: 625, flag: null, registered: 33, inside: 33, farOutliers: 0, seats: 0, peak: [-14.91593, 35.10872, 575], lake: [-14.97441, 35.17149, "some kind of structure - river label"], airport: "VUU", runway: 1348, airports: 1, stations: 2, passenger: 2, railKm: 116, routes: 6, spawnTol: 21, minRoadKm: 324, streets: 0 },
  { D: MWB2_TRUE_SIZE, slug: 'blantyre', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Blantyre", spawn: "Blantyre", spawnElev: 1030, flag: null, registered: 47, inside: 47, farOutliers: 0, seats: 0, peak: [-15.69658, 35.09868, 1209], lake: [-15.7907, 35.04307, "Mudi label"], airport: "BLZ", runway: 2325, airports: 1, stations: 1, passenger: 1, railKm: 96, routes: 37, spawnTol: 21, minRoadKm: 472, streets: 30 },
  { D: MWC_TRUE_SIZE, slug: 'chikwawa', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Chikwawa", spawn: "Chikwawa", spawnElev: 100, flag: null, registered: 162, inside: 162, farOutliers: 0, seats: 0, peak: [-16.25809, 34.63257, 308], lake: [-16.39485, 35.05252, "Shire label"], airport: "FWSU", runway: 1250, airports: 1, stations: 0, passenger: 0, railKm: 28, routes: 10, spawnTol: 21, minRoadKm: 434, streets: 2 },
  { D: MWC2_TRUE_SIZE, slug: 'chiradzulu', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Chiradzulu", spawn: "Chiradzulu", spawnElev: 950, flag: null, registered: 7, inside: 7, farOutliers: 0, seats: 0, peak: [-15.83046, 35.22019, 857], lake: [-15.76461, 35.14071, "Chiradzulu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 7, routes: 10, spawnTol: 21, minRoadKm: 473, streets: 1 },
  { D: MWC3_TRUE_SIZE, slug: 'chitipa', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Chitipa", spawn: "Chitipa", spawnElev: 1250, flag: null, registered: 690, inside: 648, farOutliers: 0, seats: 1, peak: [-10.43822, 33.87755, 1880], lake: [-9.9, 33.93, "Lake Malawi label"], airport: "KGJ", runway: 1280, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 877, streets: 0 },
  { D: MWD_TRUE_SIZE, slug: 'dedza', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Dedza", spawn: "Dedza", spawnElev: 1600, flag: null, registered: 201, inside: 197, farOutliers: 0, seats: 0, peak: [-14.26749, 34.28091, 1648], lake: [-14.13776, 34.22221, "Swampy label"], airport: "FWTK", runway: 1575, airports: 1, stations: 0, passenger: 0, railKm: 36, routes: 12, spawnTol: 21, minRoadKm: 619, streets: 2 },
  { D: MWD2_TRUE_SIZE, slug: 'dowa', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Dowa", spawn: "Dowa", spawnElev: 1150, flag: null, registered: 519, inside: 515, farOutliers: 0, seats: 0, peak: [-13.5285, 33.8645, 908], lake: [-13.74399, 33.93754, "Dowa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 49, routes: 11, spawnTol: 21, minRoadKm: 446, streets: 0 },
  { D: MWK_TRUE_SIZE, slug: 'kasungu', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Kasungu", spawn: "Kasungu", spawnElev: 1030, flag: null, registered: 1058, inside: 1056, farOutliers: 0, seats: 0, peak: [-12.96936, 33.42431, 870], lake: [-13.05841, 33.48763, "Chitete/Mtambalala Dam label"], airport: "FWLP", runway: 1260, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 792, streets: 1 },
  { D: MWL_TRUE_SIZE, slug: 'likoma', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Likoma", spawn: "Likoma", spawnElev: 480, flag: null, registered: 36, inside: 33, farOutliers: 0, seats: 0, peak: [-12.05313, 34.66753, 405], lake: [-12.15667, 34.73333, "Likoma reservoir label (no named lake in OSM extract, honest)"], airport: "LIX", runway: 1123, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 6, streets: 2 },
  { D: MWL2_TRUE_SIZE, slug: 'lilongwe', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Lilongwe", spawn: "Lilongwe", spawnElev: 1050, flag: null, registered: 964, inside: 964, farOutliers: 0, seats: 0, peak: [-14.02439, 34.09017, 1306], lake: [-14.00013, 33.44284, "well label"], airport: "LLW", runway: 3540, airports: 2, stations: 0, passenger: 0, railKm: 109, routes: 46, spawnTol: 21, minRoadKm: 1371, streets: 28 },
  { D: MWM_TRUE_SIZE, slug: 'machinga', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Machinga", spawn: "Machinga", spawnElev: 700, flag: null, registered: 240, inside: 235, farOutliers: 0, seats: 0, peak: [-15.12523, 35.49481, 1220], lake: [-15.25849, 35.30002, "Machinga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 84, routes: 7, spawnTol: 21, minRoadKm: 449, streets: 0 },
  { D: MWM2_TRUE_SIZE, slug: 'mangochi', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Mangochi", spawn: "Mangochi", spawnElev: 500, flag: null, registered: 138, inside: 138, farOutliers: 0, seats: 0, peak: [-14.02096, 35.32208, 1327], lake: [-14.3, 35.0, "Lake Malawi label"], airport: "CMK", runway: 1158, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 766, streets: 3 },
  { D: MWM3_TRUE_SIZE, slug: 'mchinji', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Mchinji", spawn: "Mchinji", spawnElev: 1150, flag: null, registered: 546, inside: 544, farOutliers: 0, seats: 0, peak: [-14.13262, 33.30233, 994], lake: [-13.71525, 32.89667, "Fisheries label"], airport: "FWMC", runway: 1047, airports: 2, stations: 1, passenger: 1, railKm: 57, routes: 12, spawnTol: 21, minRoadKm: 615, streets: 0 },
  { D: MWM4_TRUE_SIZE, slug: 'mulanje', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Mulanje", spawn: "Mulanje", spawnElev: 650, flag: null, registered: 18, inside: 17, farOutliers: 0, seats: 0, peak: [-15.9037, 35.65672, 2252], lake: [-16.02238, 35.65669, "Lujeri label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 12, routes: 15, spawnTol: 21, minRoadKm: 401, streets: 1 },
  { D: MWMM_TRUE_SIZE, slug: 'mwanza-malawi', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Mwanza", spawn: "Mwanza", spawnElev: 1000, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 0, peak: [-15.60361, 34.50724, 676], lake: [-15.69262, 34.52479, "Mwanza reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 35, routes: 6, spawnTol: 21, minRoadKm: 138, streets: 2 },
  { D: MWM5_TRUE_SIZE, slug: 'mzimba', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Mzimba", spawn: "Mzimba", spawnElev: 1300, flag: null, registered: 1395, inside: 1387, farOutliers: 0, seats: 0, peak: [-11.9, 33.74009, 1350], lake: [-11.14927, 33.61855, "Kazuni label"], airport: "ZZU", runway: 1308, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 1334, streets: 0 },
  { D: MWN_TRUE_SIZE, slug: 'neno', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Neno", spawn: "Neno", spawnElev: 800, flag: null, registered: 55, inside: 54, farOutliers: 0, seats: 0, peak: [-15.4055, 34.7325, 720], lake: [-15.48805, 34.65343, "Neno reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 43, routes: 9, spawnTol: 21, minRoadKm: 267, streets: 3 },
  { D: MWNB_TRUE_SIZE, slug: 'nkhata-bay', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Nkhata Bay", spawn: "Nkhata Bay", spawnElev: 480, flag: null, registered: 282, inside: 282, farOutliers: 0, seats: 1, peak: [-11.57229, 34.37086, 405], lake: [-11.69659, 34.29073, "Nkhata Bay reservoir label (no named lake in OSM extract, honest)"], airport: "MW-0001", runway: 304, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 353, streets: 2 },
  { D: MWN2_TRUE_SIZE, slug: 'nkhotakota', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Nkhotakota", spawn: "Nkhotakota", spawnElev: 480, flag: null, registered: 178, inside: 176, farOutliers: 0, seats: 0, peak: [-12.88816, 34.03409, 795], lake: [-13.13144, 34.31718, "Chia Lagoon label"], airport: "DWA", runway: 1213, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 338, streets: 3 },
  { D: MWN3_TRUE_SIZE, slug: 'nsanje', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Nsanje", spawn: "Nsanje", spawnElev: 60, flag: null, registered: 109, inside: 101, farOutliers: 0, seats: 0, peak: [-16.69511, 35.06777, 308], lake: [-16.44666, 35.07057, "Big Pond label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 24, routes: 6, spawnTol: 21, minRoadKm: 193, streets: 0 },
  { D: MWN4_TRUE_SIZE, slug: 'ntcheu', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Ntcheu", spawn: "Ntcheu", spawnElev: 1200, flag: null, registered: 134, inside: 134, farOutliers: 0, seats: 0, peak: [-14.43938, 34.44787, 1381], lake: [-14.9043, 34.67039, "Mpira Dam label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 74, routes: 12, spawnTol: 21, minRoadKm: 511, streets: 0 },
  { D: MWN5_TRUE_SIZE, slug: 'ntchisi', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Ntchisi", spawn: "Ntchisi", spawnElev: 1150, flag: null, registered: 457, inside: 455, farOutliers: 0, seats: 0, peak: [-13.272, 33.8765, 945], lake: [-13.61775, 33.9149, "Ntchisi reservoir label (no named lake in OSM extract, honest)"], airport: "FWCS", runway: 1097, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 270, streets: 0 },
  { D: MWP_TRUE_SIZE, slug: 'phalombe', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Phalombe", spawn: "Phalombe", spawnElev: 750, flag: null, registered: 34, inside: 30, farOutliers: 0, seats: 0, peak: [-15.93343, 35.72585, 1982], lake: [-15.63946, 35.80457, "Mpoto Lagoon label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 267, streets: 1 },
  { D: MWR_TRUE_SIZE, slug: 'rumphi', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Rumphi", spawn: "Rumphi", spawnElev: 1150, flag: null, registered: 292, inside: 290, farOutliers: 0, seats: 0, peak: [-10.6, 33.8, 1954], lake: [-10.59575, 33.80549, "Chelinda Dam 2 label"], airport: "CEH", runway: 1270, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 327, streets: 1 },
  { D: MWS_TRUE_SIZE, slug: 'salima', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Salima", spawn: "Salima", spawnElev: 550, flag: null, registered: 170, inside: 169, farOutliers: 0, seats: 0, peak: [-13.74272, 34.51469, 458], lake: [-13.98755, 34.49369, "Sewage label"], airport: "LMB", runway: 1388, airports: 1, stations: 2, passenger: 2, railKm: 67, routes: 8, spawnTol: 21, minRoadKm: 374, streets: 0 },
  { D: MWT_TRUE_SIZE, slug: 'thyolo', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Thyolo", spawn: "Thyolo", spawnElev: 950, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 0, peak: [-16.15925, 35.12175, 1050], lake: [-16.10795, 35.26618, "Khonjeni Dam label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 50, routes: 9, spawnTol: 21, minRoadKm: 352, streets: 2 },
  { D: MWZ_TRUE_SIZE, slug: 'zomba', iso: 'MW', country: "Malawi", kind: "district", captype: "District capital", name: "Zomba", spawn: "Zomba", spawnElev: 950, flag: null, registered: 170, inside: 167, farOutliers: 0, seats: 0, peak: [-15.2468, 35.32344, 1565], lake: [-15.42235, 35.61202, "Lake Chilwa label"], airport: "FWZA", runway: 1250, airports: 1, stations: 0, passenger: 0, railKm: 30, routes: 14, spawnTol: 21, minRoadKm: 682, streets: 4 },
  { D: TZA_TRUE_SIZE, slug: 'arusha', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Arusha", spawn: "Arusha", spawnElev: 1400, flag: "/flags/africa/tz-arusha.png", registered: 90, inside: 83, farOutliers: 0, seats: 1, peak: [-3.15267, 36.82043, 3424], lake: [-3.58, 35.0, "Lake Eyasi label"], airport: "ARK", runway: 1639, airports: 8, stations: 2, passenger: 2, railKm: 51, routes: 76, spawnTol: 21, minRoadKm: 1909, streets: 30 },
  { D: TZDES_TRUE_SIZE, slug: 'dar-es-salaam', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Dar-Es-Salaam", spawn: "Dar es Salaam", spawnElev: 20, flag: null, registered: 68, inside: 62, farOutliers: 0, seats: 0, peak: [-7.00298, 39.41137, 105], lake: [-6.80996, 39.22514, "Mbwawa Saba label"], airport: "DAR", runway: 3000, airports: 3, stations: 1, passenger: 1, railKm: 154, routes: 137, spawnTol: 21, minRoadKm: 807, streets: 30 },
  { D: TZD_TRUE_SIZE, slug: 'dodoma', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Dodoma", spawn: "Dodoma", spawnElev: 1120, flag: null, registered: 304, inside: 296, farOutliers: 1, seats: 0, peak: [-6.03298, 35.77286, 1200], lake: [-6.10058, 35.16519, "Lake Sulunga label"], airport: "DOD", runway: 2042, airports: 5, stations: 2, passenger: 2, railKm: 373, routes: 41, spawnTol: 21, minRoadKm: 3092, streets: 26 },
  { D: TZG_TRUE_SIZE, slug: 'geita', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Geita", spawn: "Geita", spawnElev: 1200, flag: null, registered: 121, inside: 100, farOutliers: 0, seats: 0, peak: [-3.252, 31.736, 945], lake: [-2.7, 32.2, "Lake Victoria label"], airport: "GIT", runway: 3714, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 2215, streets: 2 },
  { D: TZI_TRUE_SIZE, slug: 'iringa', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Iringa", spawn: "Iringa", spawnElev: 1550, flag: null, registered: 293, inside: 290, farOutliers: 1, seats: 0, peak: [-7.74316, 35.59076, 1429], lake: [-7.64107, 36.84056, "Kidatu Lake label"], airport: "IRI", runway: 1679, airports: 7, stations: 1, passenger: 1, railKm: 41, routes: 15, spawnTol: 21, minRoadKm: 1951, streets: 13 },
  { D: TZK_TRUE_SIZE, slug: 'kagera', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kagera", spawn: "Bukoba", spawnElev: 1140, flag: null, registered: 436, inside: 349, farOutliers: 0, seats: 0, peak: [-1.5, 31.0, 1350], lake: [-1.47415, 31.52945, "Ikimba label"], airport: "BKZ", runway: 1382, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 2434, streets: 9 },
  { D: TZKP_TRUE_SIZE, slug: 'kaskazini-pemba', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kaskazini-Pemba", spawn: "Wete", spawnElev: 20, flag: null, registered: 523, inside: 452, farOutliers: 0, seats: 0, peak: [-5.01202, 39.84029, 105], lake: [-5.14589, 39.72938, "Wete reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 102, streets: 0 },
  { D: TZKU_TRUE_SIZE, slug: 'kaskazini-unguja', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kaskazini-Unguja", spawn: "Mkokotoni", spawnElev: 10, flag: null, registered: 297, inside: 215, farOutliers: 0, seats: 0, peak: [-5.9675, 39.35921, 105], lake: [-5.96506, 39.25523, "Mkokotoni reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 136, streets: 0 },
  { D: TZK2_TRUE_SIZE, slug: 'katavi', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Katavi", spawn: "Mpanda", spawnElev: 1100, flag: null, registered: 147, inside: 141, farOutliers: 0, seats: 0, peak: [-6.4, 31.3, 1350], lake: [-6.4, 30.2, "Lake Tanganyika label"], airport: "TZ-0104", runway: 2676, airports: 8, stations: 1, passenger: 1, railKm: 104, routes: 5, spawnTol: 21, minRoadKm: 1291, streets: 4 },
  { D: TZK3_TRUE_SIZE, slug: 'kigoma', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kigoma", spawn: "Kigoma", spawnElev: 780, flag: null, registered: 286, inside: 283, farOutliers: 0, seats: 0, peak: [-4.94163, 29.83237, 1350], lake: [-4.85191, 29.65941, "Lake Katosho label"], airport: "TKQ", runway: 1767, airports: 8, stations: 4, passenger: 4, railKm: 223, routes: 30, spawnTol: 21, minRoadKm: 2390, streets: 14 },
  { D: TZK4_TRUE_SIZE, slug: 'kilimanjaro', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kilimanjaro", spawn: "Moshi", spawnElev: 890, flag: null, registered: 111, inside: 109, farOutliers: 0, seats: 0, peak: [-3.0318, 37.3577, 4421], lake: [-4.40399, 38.09467, "Ndungu lake label"], airport: "JRO", runway: 3600, airports: 6, stations: 5, passenger: 5, railKm: 252, routes: 60, spawnTol: 21, minRoadKm: 1207, streets: 28 },
  { D: TZKP2_TRUE_SIZE, slug: 'kusini-pemba', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Kusini-Pemba", spawn: "Mkoani", spawnElev: 20, flag: null, registered: 441, inside: 363, farOutliers: 0, seats: 1, peak: [-5.29239, 39.74948, 105], lake: [-5.35, 39.75, "Indian Ocean shore label"], airport: "PMA", runway: 1525, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 82, streets: 0 },
  { D: TZL_TRUE_SIZE, slug: 'lindi', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Lindi", spawn: "Lindi", spawnElev: 20, flag: null, registered: 319, inside: 304, farOutliers: 0, seats: 0, peak: [-9.38, 38.4235, 105], lake: [-10.02624, 39.46536, "Ziwa Lutamba label"], airport: "KIY", runway: 1800, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 2226, streets: 7 },
  { D: TZM_TRUE_SIZE, slug: 'manyara', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Manyara", spawn: "Babati", spawnElev: 1320, flag: null, registered: 78, inside: 69, farOutliers: 0, seats: 0, peak: [-4.433, 35.4, 2565], lake: [-3.58, 35.83, "Lake Manyara label"], airport: "TZ-0066", runway: 1263, airports: 2, stations: 0, passenger: 0, railKm: 10, routes: 7, spawnTol: 21, minRoadKm: 2325, streets: 0 },
  { D: TZM2_TRUE_SIZE, slug: 'mara', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Mara", spawn: "Musoma", spawnElev: 1140, flag: null, registered: 234, inside: 171, farOutliers: 0, seats: 0, peak: [-1.84869, 33.80956, 1263], lake: [-1.86908, 34.70388, "Rambo la Machira label"], airport: "SEU", runway: 2280, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 2378, streets: 8 },
  { D: TZM3_TRUE_SIZE, slug: 'mbeya', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Mbeya", spawn: "Mbeya", spawnElev: 1700, flag: null, registered: 322, inside: 317, farOutliers: 0, seats: 1, peak: [-9.133, 33.667, 2236], lake: [-9.6, 34.2, "Lake Malawi label"], airport: "MBI", runway: 3330, airports: 7, stations: 6, passenger: 6, railKm: 327, routes: 47, spawnTol: 21, minRoadKm: 3736, streets: 18 },
  { D: TZM4_TRUE_SIZE, slug: 'morogoro', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Morogoro", spawn: "Morogoro", spawnElev: 520, flag: null, registered: 353, inside: 342, farOutliers: 0, seats: 1, peak: [-7.11476, 37.61732, 1992], lake: [-6.86806, 37.61359, "Mindu reservoir label"], airport: "HTNG", runway: 2396, airports: 8, stations: 8, passenger: 8, railKm: 1031, routes: 15, spawnTol: 21, minRoadKm: 2104, streets: 13 },
  { D: TZM5_TRUE_SIZE, slug: 'mtwara', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Mtwara", spawn: "Mtwara", spawnElev: 30, flag: null, registered: 291, inside: 279, farOutliers: 1, seats: 0, peak: [-10.772, 39.221, 105], lake: [-10.60695, 40.1737, "Lake Chidya label"], airport: "MYW", runway: 2259, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 3000, streets: 8 },
  { D: TZM6_TRUE_SIZE, slug: 'mwanza', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Mwanza", spawn: "Mwanza", spawnElev: 1140, flag: "/flags/africa/tz-mwanza.png", registered: 178, inside: 173, farOutliers: 0, seats: 0, peak: [-2.4585, 32.832, 908], lake: [-2.50018, 32.56643, "Luchiri Lake label"], airport: "MWZ", runway: 3113, airports: 1, stations: 2, passenger: 2, railKm: 124, routes: 66, spawnTol: 21, minRoadKm: 2538, streets: 30 },
  { D: TZN_TRUE_SIZE, slug: 'njombe', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Njombe", spawn: "Njombe", spawnElev: 1850, flag: null, registered: 51, inside: 44, farOutliers: 0, seats: 0, peak: [-9.41176, 34.23008, 1734], lake: [-9.26307, 34.56785, "Idunda Water Tank label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 89, routes: 16, spawnTol: 21, minRoadKm: 2389, streets: 3 },
  { D: TZP_TRUE_SIZE, slug: 'pwani', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Pwani", spawn: "Kibaha", spawnElev: 110, flag: null, registered: 325, inside: 289, farOutliers: 0, seats: 0, peak: [-7.1745, 38.8485, 128], lake: [-6.8, 39.3, "Indian Ocean shore label"], airport: "MFA", runway: 1630, airports: 8, stations: 1, passenger: 1, railKm: 445, routes: 29, spawnTol: 21, minRoadKm: 2437, streets: 3 },
  { D: TZR_TRUE_SIZE, slug: 'rukwa', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Rukwa", spawn: "Sumbawanga", spawnElev: 1750, flag: null, registered: 195, inside: 175, farOutliers: 0, seats: 0, peak: [-7.84408, 31.58602, 1725], lake: [-8.0, 32.4, "Lake Rukwa label"], airport: "SUT", runway: 1456, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 1788, streets: 4 },
  { D: TZR2_TRUE_SIZE, slug: 'ruvuma', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Ruvuma", spawn: "Songea", spawnElev: 1150, flag: null, registered: 283, inside: 271, farOutliers: 0, seats: 0, peak: [-10.459, 36.3365, 908], lake: [-11.0, 34.6, "Lake Malawi label"], airport: "SGX", runway: 1861, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 3143, streets: 2 },
  { D: TZS_TRUE_SIZE, slug: 'shinyanga', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Shinyanga", spawn: "Shinyanga", spawnElev: 1150, flag: null, registered: 158, inside: 152, farOutliers: 0, seats: 0, peak: [-3.814, 33.045, 908], lake: [-4.07871, 34.29114, "Lake Kitangiri label"], airport: "SHY", runway: 2068, airports: 4, stations: 4, passenger: 4, railKm: 145, routes: 27, spawnTol: 21, minRoadKm: 2374, streets: 2 },
  { D: TZS2_TRUE_SIZE, slug: 'simiyu', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Simiyu", spawn: "Bariadi", spawnElev: 1250, flag: null, registered: 154, inside: 142, farOutliers: 0, seats: 0, peak: [-2.47347, 33.94404, 1067], lake: [-2.65665, 34.79188, "Lake Makati label"], airport: "TZ-0032", runway: 2848, airports: 4, stations: 1, passenger: 1, railKm: 28, routes: 19, spawnTol: 21, minRoadKm: 1669, streets: 3 },
  { D: TZS3_TRUE_SIZE, slug: 'singida', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Singida", spawn: "Singida", spawnElev: 1500, flag: null, registered: 258, inside: 252, farOutliers: 0, seats: 0, peak: [-4.90136, 34.66149, 1425], lake: [-4.78385, 34.76283, "Lake Singida label"], airport: "TZ-0021", runway: 1741, airports: 7, stations: 6, passenger: 6, railKm: 250, routes: 14, spawnTol: 21, minRoadKm: 2382, streets: 1 },
  { D: TZT_TRUE_SIZE, slug: 'tabora', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Tabora", spawn: "Tabora", spawnElev: 1190, flag: null, registered: 235, inside: 235, farOutliers: 0, seats: 0, peak: [-5.492, 32.66, 938], lake: [-5.0084, 32.89567, "Kazima Dam label"], airport: "TBO", runway: 1900, airports: 8, stations: 6, passenger: 6, railKm: 657, routes: 36, spawnTol: 21, minRoadKm: 4068, streets: 13 },
  { D: TZT2_TRUE_SIZE, slug: 'tanga', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Tanga", spawn: "Tanga", spawnElev: 20, flag: null, registered: 890, inside: 862, farOutliers: 0, seats: 0, peak: [-4.8, 38.5, 1725], lake: [-4.73219, 38.07358, "Lake Mamka label"], airport: "TGT", runway: 1268, airports: 5, stations: 7, passenger: 7, railKm: 288, routes: 69, spawnTol: 21, minRoadKm: 2685, streets: 30 },
  { D: TZZSA_TRUE_SIZE, slug: 'zanzibar-south-and-central', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Zanzibar South and Central", spawn: "Koani", spawnElev: 20, flag: null, registered: 201, inside: 164, farOutliers: 0, seats: 0, peak: [-6.2315, 39.424, 105], lake: [-6.19943, 39.30656, "Suza Pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 168, streets: 4 },
  { D: TZZW_TRUE_SIZE, slug: 'zanzibar-west', iso: 'TZ', country: "Tanzania", kind: "region", captype: "Regional capital", name: "Zanzibar West", spawn: "Zanzibar", spawnElev: 20, flag: null, registered: 116, inside: 102, farOutliers: 0, seats: 0, peak: [-6.21975, 39.28933, 105], lake: [-6.1792, 39.22733, "Bwawa la Kwrerekwe label"], airport: "ZNZ", runway: 3022, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 156, streets: 20 },
];

for (const { D, slug, iso, country, kind, captype, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  passenger, railKm, routes, spawnTol, minRoadKm, streets } of DEPTS) {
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
  ok(D.register.some((e) => e.type === captype) || registered === 0, `${slug} capital plotted (0-register unit named)`);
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
  ok(D.roads.summary.heldStreetsMatched === streets,
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || [].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 25), `${slug} modelled streetlights (tiny/island register honest, Bolama 40)`);
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === passenger && D.rail.summary.freightStations === 0,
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
  ok(life.movers.length > (registered < 60 ? -1 : 50), `${slug} population traffic/pedestrians modelled (tiny register honest)`);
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
  ok(searchDirectory(name + ' —').some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada/USA/Mexico`);
}

// Master World ENTER: Mozambique + Malawi + Tanzania.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "MZ", 11, 22688, 4],
  [africa, "MW", 27, 7980, 0],
  [africa, "TZ", 30, 7758, 2]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && c.registerCount === total,
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
for (const [iso, n] of [['XK', 30], ['IS', 9], ['IE', 34], ['NO', 21], ['SE', 21],
  ['FI', 18], ['DK', 5], ['FO', 1], ['AX', 11], ['GB', 232],
  ['IM', 1], ['JE', 1], ['GG', 1], ['GI', 1], ['DE', 16],
  ['NL', 15], ['BE', 11], ['LU', 3], ['FR', 101], ['MC', 1],
  ['AD', 7], ['ES', 52], ['PT', 20], ['IT', 110], ['CH', 26],
  ['AT', 9], ['LI', 11], ['SM', 9], ['VA', 1], ['PL', 16],
  ['CZ', 14], ['SK', 8], ['HU', 43], ['SI', 193],
  ['HR', 21], ['BA', 18], ['RS', 25], ['ME', 21],
  ['AL', 12], ['MK', 84], ['GR', 14], ['BG', 28],
  ['RO', 42], ['MD', 40], ['MT', 68], ['UA', 25],
  ['BY', 7], ['EE', 15], ['LV', 119], ['LT', 10], ['RU', 85]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const euMissing = europe.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(euMissing.length === 0, `Europe complete incl Kosovo: ${euMissing}`);
  ok(!europe.countries.some((x) => x.iso2 === 'CY'),
    'Cyprus not in europe layer (Asia batch, named)');
  const mz = africa.countries.find((x) => x.iso2 === 'MZ');
  ok(mz.admin1.find((a) => a.slug === 'maputo-city').spawn === 'Maputo'
    && mz.admin1.find((a) => a.slug === 'maputo').spawn === 'Matola'
    && mz.admin1.find((a) => a.slug === 'sofala').spawn === 'Beira'
    && mz.admin1.find((a) => a.slug === 'cabo-delgado').spawn === 'Pemba',
    'Maputo capital + Matola + Beira + Pemba spawns');
  const mw = africa.countries.find((x) => x.iso2 === 'MW');
  ok(mw.admin1.find((a) => a.slug === 'lilongwe').spawn === 'Lilongwe'
    && mw.admin1.find((a) => a.slug === 'blantyre').spawn === 'Blantyre'
    && mw.admin1.find((a) => a.slug === 'mwanza').route === '/mwanza-malawi',
    'Lilongwe capital + Blantyre + mwanza-malawi route spawns');
  ok(!mw.admin1.some((a) => a.slug === 'karonga'),
    'Karonga district missing from layer named gap (official 28 districts)');
  const tz = africa.countries.find((x) => x.iso2 === 'TZ');
  ok(tz.admin1.find((a) => a.slug === 'dodoma').spawn === 'Dodoma'
    && tz.admin1.find((a) => a.slug === 'dar-es-salaam').spawn === 'Dar es Salaam'
    && tz.admin1.find((a) => a.slug === 'mwanza').route === '/mwanza'
    && tz.admin1.find((a) => a.slug === 'arusha').spawn === 'Arusha',
    'Dodoma capital + Dar es Salaam + Mwanza route + Arusha spawns');
  ok(!tz.admin1.some((a) => a.slug === 'songwe'),
    'Songwe region missing from layer named gap (official 31 regions)');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11], ['AO', 18], ['ZM', 10], ['ZW', 10], ['BW', 15], ['NA', 13], ['ZA', 9]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "MZ", -25.966, 32.583, "/maputo-city"],
  [africa, "MZ", -19.84, 34.856, "/sofala"],
  [africa, "MZ", -15.12, 39.27, "/nampula"],
  [africa, "MW", -13.97, 33.79, "/lilongwe"],
  [africa, "MW", -15.78, 35.01, "/blantyre"],
  [africa, "MW", -11.465, 34.025, "/mzimba"],
  [africa, "TZ", -6.17, 35.74, "/dodoma"],
  [africa, "TZ", -6.82, 39.27, "/dar-es-salaam"],
  [africa, "TZ", -3.37, 36.68, "/arusha"],
  [africa, "TZ", -2.52, 32.90, "/mwanza"],
  [africa, "TZ", -6.16, 39.20, "/zanzibar-west"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Maputo', africa, 'mz-maputo-city', '/maputo-city'],
  ['Beira', africa, 'mz-sofala', '/sofala'],
  ['Nampula', africa, 'mz-nampula', '/nampula'],
  ['Pemba', africa, 'mz-cabo-delgado', '/cabo-delgado'],
  ['Lilongwe', africa, 'mw-lilongwe', '/lilongwe'],
  ['Blantyre', africa, 'mw-blantyre', '/blantyre'],
  ['Mzuzu', africa, 'mw-mzimba', '/mzimba'],
  ['Karonga', africa, 'mw-chitipa', '/chitipa'],
  ['Dodoma', africa, 'tz-dodoma', '/dodoma'],
  ['Dar es Salaam', africa, 'tz-dar-es-salaam', '/dar-es-salaam'],
  ['Arusha', africa, 'tz-arusha', '/arusha'],
  ['Mwanza', africa, 'tz-mwanza', '/mwanza'],
  ['Zanzibar', africa, 'tz-zanzibar-west', '/zanzibar-west'],
  ['Kilimanjaro', africa, 'tz-kilimanjaro', '/kilimanjaro'],
  ['Mbeya', africa, 'tz-mbeya', '/mbeya']]) {
  const hit = searchMasterWorld(q, layer.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27], ['PY', 18], ['UY', 19], ['CL', 16], ['AR', 24], ['VE', 25], ['GY', 10], ['SR', 10], ['CU', 16], ['HT', 10], ['DO', 32], ['JM', 14], ['BS', 30], ['PR', 1], ['VI', 3], ['TT', 16], ['BB', 11], ['BM', 11]]) {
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

console.log(`mozambique-malawi-tanzania-true-size: ${checks} checks pass`);
