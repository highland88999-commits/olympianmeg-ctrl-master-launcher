// tests/angola-zambia-zimbabwe-true-size.test.mjs —
// Master World Angola18+Zambia10+Zimbabwe10
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): AO 18 pre-2025
// (official 21, split register rows direct,
// blanks 154 outline, route huila-angola
// collision named), ZM 10 official (Muchinga
// direct, blanks 15, routes central-zambia and
// northern-zambia collisions named), ZW 10
// official (blanks 2), true-size Layers 0-10 +
// Airports + register; GeoNames 34,959 places
// plotted (AO 19,727 ZM 13,131 ZW 2,101),
// direct where names match, split/blank
// outline, spawn forced. OSM roads/rail/water/
// peaks/protected/runways, OurAirports outline
// wins, operating passenger rail Angola
// CFL/CFB/CFM, Zambia Railways/TAZARA,
// Zimbabwe NRZ labelled. Flags 2/38.
import assert from 'node:assert';
import fs from 'node:fs';
import { AOB_TRUE_SIZE } from '../lib/bengo/true-size.js';
import { AOB2_TRUE_SIZE } from '../lib/benguela/true-size.js';
import { AOB3_TRUE_SIZE } from '../lib/bie/true-size.js';
import { AOC_TRUE_SIZE } from '../lib/cabinda/true-size.js';
import { AOCC_TRUE_SIZE } from '../lib/cuando-cubango/true-size.js';
import { AOCN_TRUE_SIZE } from '../lib/cuanza-norte/true-size.js';
import { AOCS_TRUE_SIZE } from '../lib/cuanza-sul/true-size.js';
import { AOC2_TRUE_SIZE } from '../lib/cunene/true-size.js';
import { AOH_TRUE_SIZE } from '../lib/huambo/true-size.js';
import { AOHA_TRUE_SIZE } from '../lib/huila-angola/true-size.js';
import { AOL_TRUE_SIZE } from '../lib/luanda/true-size.js';
import { AOLN_TRUE_SIZE } from '../lib/lunda-norte/true-size.js';
import { AOLS_TRUE_SIZE } from '../lib/lunda-sul/true-size.js';
import { AOM_TRUE_SIZE } from '../lib/malanje/true-size.js';
import { AOM2_TRUE_SIZE } from '../lib/moxico/true-size.js';
import { AON_TRUE_SIZE } from '../lib/namibe/true-size.js';
import { AOU_TRUE_SIZE } from '../lib/uige/true-size.js';
import { AOZ_TRUE_SIZE } from '../lib/zaire/true-size.js';
import { ZMCZ_TRUE_SIZE } from '../lib/central-zambia/true-size.js';
import { ZMC_TRUE_SIZE } from '../lib/copperbelt/true-size.js';
import { ZME_TRUE_SIZE } from '../lib/eastern/true-size.js';
import { ZML_TRUE_SIZE } from '../lib/luapula/true-size.js';
import { ZML2_TRUE_SIZE } from '../lib/lusaka/true-size.js';
import { ZMM_TRUE_SIZE } from '../lib/muchinga/true-size.js';
import { ZMNW_TRUE_SIZE } from '../lib/north-western/true-size.js';
import { ZMNZ_TRUE_SIZE } from '../lib/northern-zambia/true-size.js';
import { ZMS_TRUE_SIZE } from '../lib/southern/true-size.js';
import { ZMW_TRUE_SIZE } from '../lib/western/true-size.js';
import { ZWB_TRUE_SIZE } from '../lib/bulawayo/true-size.js';
import { ZWH_TRUE_SIZE } from '../lib/harare/true-size.js';
import { ZWM_TRUE_SIZE } from '../lib/manicaland/true-size.js';
import { ZWMC_TRUE_SIZE } from '../lib/mashonaland-central/true-size.js';
import { ZWME_TRUE_SIZE } from '../lib/mashonaland-east/true-size.js';
import { ZWMW_TRUE_SIZE } from '../lib/mashonaland-west/true-size.js';
import { ZWM2_TRUE_SIZE } from '../lib/masvingo/true-size.js';
import { ZWMN_TRUE_SIZE } from '../lib/matabeleland-north/true-size.js';
import { ZWMS_TRUE_SIZE } from '../lib/matabeleland-south/true-size.js';
import { ZWM3_TRUE_SIZE } from '../lib/midlands/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: AOB_TRUE_SIZE, slug: 'bengo', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Bengo", spawn: "Caxito", spawnElev: 30, flag: null, registered: 667, inside: 471, farOutliers: 0, seats: 14, peak: [-8.28594, 14.1339, 578], lake: [-9.27724, 13.82154, "Lagoa Cabemba label"], airport: "NBJ", runway: 4000, airports: 3, stations: 0, passenger: 0, railKm: 108, routes: 22, spawnTol: 21, minRoadKm: 1490, streets: 2 },
  { D: AOB2_TRUE_SIZE, slug: 'benguela', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Benguela", spawn: "Benguela", spawnElev: 10, flag: null, registered: 1578, inside: 1548, farOutliers: 1, seats: 12, peak: [-12.21408, 14.8966, 1916], lake: [-13.21458, 14.41059, "Albufeira do Ndungo label"], airport: "CBT", runway: 3700, airports: 5, stations: 8, passenger: 8, railKm: 493, routes: 45, spawnTol: 21, minRoadKm: 2139, streets: 14 },
  { D: AOB3_TRUE_SIZE, slug: 'bie', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Bié", spawn: "Cuíto", spawnElev: 1700, flag: null, registered: 829, inside: 812, farOutliers: 0, seats: 10, peak: [-12.40403, 17.01611, 1425], lake: [-12.47333, 16.93333, "Cuíto reservoir label (no named lake in OSM extract, honest)"], airport: "SVP", runway: 2500, airports: 8, stations: 6, passenger: 6, railKm: 408, routes: 11, spawnTol: 21, minRoadKm: 3413, streets: 5 },
  { D: AOC_TRUE_SIZE, slug: 'cabinda', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Cabinda", spawn: "Cabinda", spawnElev: 20, flag: null, registered: 116, inside: 102, farOutliers: 0, seats: 8, peak: [-5.12693, 12.50653, 105], lake: [-5.5, 12.2, "Atlantic shore label"], airport: "CAB", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 719, streets: 25 },
  { D: AOCC_TRUE_SIZE, slug: 'cuando-cubango', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Cuando Cubango", spawn: "Menongue", spawnElev: 1350, flag: null, registered: 502, inside: 482, farOutliers: 0, seats: 17, peak: [-14.5, 18.5, 1125], lake: [-14.7485, 17.69099, "Menongue reservoir label (no named lake in OSM extract, honest)"], airport: "SPP", runway: 3500, airports: 8, stations: 2, passenger: 2, railKm: 147, routes: 11, spawnTol: 21, minRoadKm: 2308, streets: 1 },
  { D: AOCN_TRUE_SIZE, slug: 'cuanza-norte', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Cuanza Norte", spawn: "N'dalatando", spawnElev: 650, flag: null, registered: 1048, inside: 1006, farOutliers: 1, seats: 12, peak: [-8.60479, 14.64816, 775], lake: [-9.60909, 14.28459, "Lagoa Bondo label"], airport: "NDF", runway: 2004, airports: 3, stations: 4, passenger: 4, railKm: 226, routes: 11, spawnTol: 21, minRoadKm: 1569, streets: 3 },
  { D: AOCS_TRUE_SIZE, slug: 'cuanza-sul', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Cuanza Sul", spawn: "Sumbe", spawnElev: 10, flag: null, registered: 2449, inside: 2422, farOutliers: 0, seats: 16, peak: [-11.65138, 14.9564, 1546], lake: [-10.48856, 15.09619, "Barragem Montante label"], airport: "PBN", runway: 1030, airports: 5, stations: 3, passenger: 3, railKm: 80, routes: 27, spawnTol: 21, minRoadKm: 3031, streets: 5 },
  { D: AOC2_TRUE_SIZE, slug: 'cunene', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Cunene", spawn: "Ondjiva", spawnElev: 1100, flag: null, registered: 348, inside: 338, farOutliers: 0, seats: 11, peak: [-16.71897, 13.2066, 1021], lake: [-17.27921, 14.44489, "Reservatório Irrigação label"], airport: "VPE", runway: 3243, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 1513, streets: 2 },
  { D: AOH_TRUE_SIZE, slug: 'huambo', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Huambo", spawn: "Huambo", spawnElev: 1720, flag: null, registered: 2130, inside: 2089, farOutliers: 0, seats: 7, peak: [-12.467, 15.183, 1965], lake: [-12.79321, 15.90675, "Lago Verde label"], airport: "NOV", runway: 2660, airports: 3, stations: 5, passenger: 5, railKm: 317, routes: 36, spawnTol: 21, minRoadKm: 2650, streets: 21 },
  { D: AOHA_TRUE_SIZE, slug: 'huila-angola', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Huíla", spawn: "Lubango", spawnElev: 1760, flag: null, registered: 1347, inside: 1325, farOutliers: 0, seats: 16, peak: [-14.32203, 13.8918, 1770], lake: [-15.48268, 14.93629, "Waterhole label"], airport: "SDD", runway: 3150, airports: 6, stations: 8, passenger: 8, railKm: 771, routes: 75, spawnTol: 430, minRoadKm: 3295, streets: 30 },
  { D: AOL_TRUE_SIZE, slug: 'luanda', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Luanda", spawn: "Luanda", spawnElev: 10, flag: null, registered: 99, inside: 93, farOutliers: 0, seats: 14, peak: [-9.09898, 13.41509, 105], lake: [-8.73448, 13.45838, "Lagoa Panguila label"], airport: "LAD", runway: 3716, airports: 1, stations: 8, passenger: 8, railKm: 90, routes: 232, spawnTol: 21, minRoadKm: 1332, streets: 30 },
  { D: AOLN_TRUE_SIZE, slug: 'lunda-norte', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Lunda Norte", spawn: "Dundo", spawnElev: 750, flag: null, registered: 1244, inside: 1206, farOutliers: 1, seats: 15, peak: [-8.658, 19.6285, 645], lake: [-7.81027, 19.9495, "Lago Carumbo label"], airport: "DUE", runway: 1971, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 2557, streets: 0 },
  { D: AOLS_TRUE_SIZE, slug: 'lunda-sul', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Lunda Sul", spawn: "Saurimo", spawnElev: 1080, flag: null, registered: 580, inside: 533, farOutliers: 0, seats: 10, peak: [-10.5, 20.5, 975], lake: [-10.49696, 19.37642, "Lagoa Nangaje label"], airport: "VHC", runway: 3400, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 1153, streets: 1 },
  { D: AOM_TRUE_SIZE, slug: 'malanje', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Malanje", spawn: "Malanje", spawnElev: 1140, flag: null, registered: 2294, inside: 2243, farOutliers: 0, seats: 18, peak: [-9.46221, 16.26145, 1050], lake: [-10.14833, 17.38445, "Capalanga label"], airport: "MEG", runway: 2220, airports: 3, stations: 2, passenger: 2, railKm: 150, routes: 13, spawnTol: 21, minRoadKm: 3436, streets: 0 },
  { D: AOM2_TRUE_SIZE, slug: 'moxico', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Moxico", spawn: "Luena", spawnElev: 1320, flag: null, registered: 1294, inside: 1277, farOutliers: 0, seats: 16, peak: [-12.5, 20.5, 1050], lake: [-11.71636, 20.80836, "Lagoa Calundo label"], airport: "LUO", runway: 2400, airports: 8, stations: 6, passenger: 6, railKm: 501, routes: 13, spawnTol: 21, minRoadKm: 2968, streets: 0 },
  { D: AON_TRUE_SIZE, slug: 'namibe', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Namibe", spawn: "Mossamedes", spawnElev: 10, flag: null, registered: 252, inside: 237, farOutliers: 0, seats: 6, peak: [-13.77777, 13.19947, 1762], lake: [-15.75936, 12.09233, "Lagoa do Carvalhão label"], airport: "MSZ", runway: 2500, airports: 3, stations: 3, passenger: 3, railKm: 235, routes: 41, spawnTol: 21, minRoadKm: 1880, streets: 12 },
  { D: AOU_TRUE_SIZE, slug: 'uige', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Uíge", spawn: "Uíge", spawnElev: 840, flag: null, registered: 2303, inside: 2260, farOutliers: 0, seats: 15, peak: [-7.0, 15.0, 825], lake: [-6.58253, 16.60739, "Macossi label"], airport: "GXG", runway: 2400, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 2718, streets: 1 },
  { D: AOZ_TRUE_SIZE, slug: 'zaire', iso: 'AO', country: "Angola", kind: "province", captype: "Provincial capital", name: "Zaire", spawn: "Mbanza Kongo", spawnElev: 560, flag: null, registered: 647, inside: 606, farOutliers: 15, seats: 5, peak: [-6.8175, 13.6215, 495], lake: [-7.15861, 12.88131, "Lagoa Saca label"], airport: "SSY", runway: 1800, airports: 5, stations: 1, passenger: 1, railKm: 18, routes: 13, spawnTol: 21, minRoadKm: 1363, streets: 1 },
  { D: ZMCZ_TRUE_SIZE, slug: 'central-zambia', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Central", spawn: "Kabwe", spawnElev: 1180, flag: null, registered: 1577, inside: 1567, farOutliers: 0, seats: 0, peak: [-13.34542, 29.61154, 1420], lake: [-14.27259, 27.66004, "Lake Suye label"], airport: "ZM-0002", runway: 2480, airports: 8, stations: 4, passenger: 4, railKm: 558, routes: 115, spawnTol: 21, minRoadKm: 4271, streets: 11 },
  { D: ZMC_TRUE_SIZE, slug: 'copperbelt', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Copperbelt", spawn: "Ndola", spawnElev: 1300, flag: null, registered: 267, inside: 253, farOutliers: 4, seats: 1, peak: [-12.8, 28.2, 1088], lake: [-12.79637, 28.14332, "Mindolo Dam label"], airport: "NLA", runway: 3500, airports: 8, stations: 7, passenger: 7, railKm: 460, routes: 105, spawnTol: 21, minRoadKm: 1572, streets: 19 },
  { D: ZME_TRUE_SIZE, slug: 'eastern', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Eastern", spawn: "Chipata", spawnElev: 1220, flag: null, registered: 2279, inside: 2176, farOutliers: 51, seats: 0, peak: [-13.5, 32.0, 1125], lake: [-12.95069, 31.91716, "Kasikizi Lagoon label"], airport: "MFU", runway: 2240, airports: 5, stations: 0, passenger: 0, railKm: 38, routes: 139, spawnTol: 21, minRoadKm: 3288, streets: 30 },
  { D: ZML_TRUE_SIZE, slug: 'luapula', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Luapula", spawn: "Mansa", spawnElev: 1180, flag: null, registered: 476, inside: 443, farOutliers: 4, seats: 0, peak: [-10.413, 29.4045, 930], lake: [-9.0, 28.75, "Lake Mweru label"], airport: "CD-0002", runway: 1781, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 2025, streets: 1 },
  { D: ZML2_TRUE_SIZE, slug: 'lusaka', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Lusaka", spawn: "Lusaka", spawnElev: 1280, flag: null, registered: 269, inside: 256, farOutliers: 0, seats: 0, peak: [-15.2356, 29.48592, 1118], lake: [-15.75257, 29.34484, "Long Pool label"], airport: "LUN", runway: 3962, airports: 8, stations: 3, passenger: 3, railKm: 115, routes: 140, spawnTol: 21, minRoadKm: 1564, streets: 30 },
  { D: ZMM_TRUE_SIZE, slug: 'muchinga', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Muchinga", spawn: "Chinsali", spawnElev: 1400, flag: null, registered: 992, inside: 960, farOutliers: 0, seats: 0, peak: [-9.9944, 33.283, 1754], lake: [-11.23387, 31.73965, "Lake Ishiba Ng'andu label"], airport: "ZM-0047", runway: 1757, airports: 7, stations: 0, passenger: 0, railKm: 464, routes: 47, spawnTol: 21, minRoadKm: 2811, streets: 0 },
  { D: ZMNW_TRUE_SIZE, slug: 'north-western', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "North-Western", spawn: "Solwezi", spawnElev: 1380, flag: null, registered: 940, inside: 923, farOutliers: 6, seats: 0, peak: [-12.01452, 26.43166, 1264], lake: [-12.15127, 26.35293, "Kazhiba Dam label"], airport: "UMB", runway: 2755, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 53, spawnTol: 21, minRoadKm: 3458, streets: 1 },
  { D: ZMNZ_TRUE_SIZE, slug: 'northern-zambia', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Northern", spawn: "Kasama", spawnElev: 1380, flag: null, registered: 894, inside: 781, farOutliers: 31, seats: 0, peak: [-9.10592, 31.49688, 1420], lake: [-8.8, 31.0, "Lake Tanganyika label"], airport: "KAA", runway: 1874, airports: 6, stations: 1, passenger: 1, railKm: 178, routes: 65, spawnTol: 21, minRoadKm: 2656, streets: 5 },
  { D: ZMS_TRUE_SIZE, slug: 'southern', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Southern", spawn: "Choma", spawnElev: 1330, flag: null, registered: 1009, inside: 993, farOutliers: 8, seats: 1, peak: [-16.2862, 28.18159, 1076], lake: [-16.27507, 28.60586, "Nziba Menda label"], airport: "LVI", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 697, routes: 100, spawnTol: 21, minRoadKm: 3416, streets: 1 },
  { D: ZMW_TRUE_SIZE, slug: 'western', iso: 'ZM', country: "Zambia", kind: "province", captype: "Provincial capital", name: "Western", spawn: "Mongu", spawnElev: 1050, flag: null, registered: 4428, inside: 4386, farOutliers: 4, seats: 0, peak: [-15.662, 23.764, 832], lake: [-15.55451, 24.87136, "Luampa label"], airport: "MNR", runway: 1463, airports: 7, stations: 0, passenger: 0, railKm: 154, routes: 35, spawnTol: 21, minRoadKm: 3177, streets: 2 },
  { D: ZWB_TRUE_SIZE, slug: 'bulawayo', iso: 'ZW', country: "Zimbabwe", kind: "city", captype: "City capital", name: "Bulawayo", spawn: "Bulawayo", spawnElev: 1350, flag: "/flags/africa/zw-bulawayo.png", registered: 133, inside: 129, farOutliers: 0, seats: 0, peak: [-20.1, 28.6, 1088], lake: [-20.15756, 28.43226, "Khami Dam label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 229, routes: 64, spawnTol: 21, minRoadKm: 318, streets: 30 },
  { D: ZWH_TRUE_SIZE, slug: 'harare', iso: 'ZW', country: "Zimbabwe", kind: "city", captype: "City capital", name: "Harare", spawn: "Harare", spawnElev: 1480, flag: "/flags/africa/zw-harare.png", registered: 185, inside: 182, farOutliers: 1, seats: 0, peak: [-17.8, 31.1, 1200], lake: [-17.9, 30.8, "Lake Chivero label"], airport: "HRE", runway: 4725, airports: 1, stations: 2, passenger: 2, railKm: 212, routes: 210, spawnTol: 21, minRoadKm: 861, streets: 30 },
  { D: ZWM_TRUE_SIZE, slug: 'manicaland', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Manicaland", spawn: "Mutare", spawnElev: 1120, flag: null, registered: 230, inside: 224, farOutliers: 0, seats: 0, peak: [-18.317, 32.85, 1944], lake: [-18.70755, 32.4948, "Osbourne Dam label"], airport: "FVEF", runway: 1392, airports: 8, stations: 2, passenger: 2, railKm: 225, routes: 41, spawnTol: 21, minRoadKm: 3960, streets: 28 },
  { D: ZWMC_TRUE_SIZE, slug: 'mashonaland-central', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Mashonaland Central", spawn: "Bindura", spawnElev: 1090, flag: null, registered: 82, inside: 78, farOutliers: 0, seats: 0, peak: [-16.84126, 30.81761, 1148], lake: [-16.11522, 30.28017, "Angwa River label"], airport: "FVMD", runway: 1113, airports: 8, stations: 3, passenger: 3, railKm: 137, routes: 22, spawnTol: 21, minRoadKm: 3220, streets: 4 },
  { D: ZWME_TRUE_SIZE, slug: 'mashonaland-east', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Mashonaland East", spawn: "Marondera", spawnElev: 1640, flag: null, registered: 122, inside: 93, farOutliers: 0, seats: 0, peak: [-18.0, 32.0, 1350], lake: [-17.52201, 31.50085, "Lions Head Dam label"], airport: "FVMT", runway: 1100, airports: 4, stations: 2, passenger: 2, railKm: 129, routes: 39, spawnTol: 21, minRoadKm: 3907, streets: 11 },
  { D: ZWMW_TRUE_SIZE, slug: 'mashonaland-west', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Mashonaland West", spawn: "Chinhoyi", spawnElev: 1140, flag: null, registered: 241, inside: 238, farOutliers: 0, seats: 0, peak: [-17.2385, 29.5025, 945], lake: [-16.8, 28.5, "Lake Kariba label"], airport: "KAB", runway: 1650, airports: 8, stations: 6, passenger: 6, railKm: 504, routes: 59, spawnTol: 21, minRoadKm: 4903, streets: 22 },
  { D: ZWM2_TRUE_SIZE, slug: 'masvingo', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Masvingo", spawn: "Masvingo", spawnElev: 1100, flag: null, registered: 531, inside: 517, farOutliers: 0, seats: 0, peak: [-20.5, 31.0, 1050], lake: [-20.2, 31.1, "Lake Mutirikwi label"], airport: "BFO", runway: 1763, airports: 8, stations: 2, passenger: 2, railKm: 627, routes: 40, spawnTol: 21, minRoadKm: 4020, streets: 22 },
  { D: ZWMN_TRUE_SIZE, slug: 'matabeleland-north', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Matabeleland North", spawn: "Lupane", spawnElev: 1010, flag: null, registered: 416, inside: 410, farOutliers: 0, seats: 0, peak: [-18.5, 27.0, 975], lake: [-18.32007, 25.51085, "Waterhole label"], airport: "VFA", runway: 4000, airports: 8, stations: 2, passenger: 2, railKm: 640, routes: 21, spawnTol: 21, minRoadKm: 3073, streets: 3 },
  { D: ZWMS_TRUE_SIZE, slug: 'matabeleland-south', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Matabeleland South", spawn: "Gwanda", spawnElev: 1000, flag: null, registered: 99, inside: 91, farOutliers: 1, seats: 0, peak: [-20.5, 28.5, 1125], lake: [-20.31673, 29.25293, "Mayfaire Dam label"], airport: "ZW-0008", runway: 2117, airports: 5, stations: 3, passenger: 3, railKm: 678, routes: 23, spawnTol: 21, minRoadKm: 3098, streets: 7 },
  { D: ZWM3_TRUE_SIZE, slug: 'midlands', iso: 'ZW', country: "Zimbabwe", kind: "province", captype: "Provincial capital", name: "Midlands", spawn: "Gweru", spawnElev: 1420, flag: null, registered: 62, inside: 60, farOutliers: 0, seats: 0, peak: [-20.63441, 30.31567, 1220], lake: [-20.82525, 30.15762, "Mundi-Mataga Dam label"], airport: "GWE", runway: 2672, airports: 8, stations: 4, passenger: 4, railKm: 882, routes: 31, spawnTol: 21, minRoadKm: 3599, streets: 12 },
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

// Master World ENTER: Angola + Zambia + Zimbabwe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "AO", 18, 19727, 0],
  [africa, "ZM", 10, 13131, 0],
  [africa, "ZW", 10, 2101, 2]]) {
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
  const ao = africa.countries.find((x) => x.iso2 === 'AO');
  ok(ao.admin1.find((a) => a.slug === 'luanda').spawn === 'Luanda'
    && ao.admin1.find((a) => a.slug === 'huila').route === '/huila-angola'
    && ao.admin1.find((a) => a.slug === 'huila').spawn === 'Lubango',
    'Luanda capital + huila-angola route (Colombia /huila untouched) + Lubango spawns');
  ok(!ao.admin1.some((a) => a.slug === 'cuando' || a.slug === 'icolo-e-bengo'),
    'new 21 provinces missing from layer named gap (official 21)');
  const zm = africa.countries.find((x) => x.iso2 === 'ZM');
  ok(zm.admin1.find((a) => a.slug === 'lusaka').spawn === 'Lusaka'
    && zm.admin1.find((a) => a.slug === 'central').route === '/central-zambia'
    && zm.admin1.find((a) => a.slug === 'northern').route === '/northern-zambia'
    && zm.admin1.find((a) => a.slug === 'muchinga').spawn === 'Chinsali',
    'Lusaka capital + central-zambia/northern-zambia routes + Chinsali Muchinga spawns');
  const zw = africa.countries.find((x) => x.iso2 === 'ZW');
  ok(zw.admin1.find((a) => a.slug === 'harare').spawn === 'Harare'
    && zw.admin1.find((a) => a.slug === 'bulawayo').spawn === 'Bulawayo',
    'Harare capital + Bulawayo spawns');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "AO", -8.959, 13.317, "/luanda"],
  [africa, "AO", -12.799, 13.812, "/benguela"],
  [africa, "AO", -14.735, 14.984, "/huila-angola"],
  [africa, "ZM", -15.443, 29.085, "/lusaka"],
  [africa, "ZM", -13.104, 27.927, "/copperbelt"],
  [africa, "ZM", -14.52, 28.375, "/central-zambia"],
  [africa, "ZW", -17.893, 31.051, "/harare"],
  [africa, "ZW", -20.139, 28.546, "/bulawayo"],
  [africa, "ZW", -18.94, 32.121, "/manicaland"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Luanda', africa, 'ao-luanda', '/luanda'],
  ['Benguela', africa, 'ao-benguela', '/benguela'],
  ['Lubango', africa, 'ao-huila', '/huila-angola'],
  ['Menongue', africa, 'ao-cuando-cubango', '/cuando-cubango'],
  ['Mossamedes', africa, 'ao-namibe', '/namibe'],
  ['Lusaka', africa, 'zm-lusaka', '/lusaka'],
  ['Ndola', africa, 'zm-copperbelt', '/copperbelt'],
  ['Kabwe', africa, 'zm-central', '/central-zambia'],
  ['Kasama', africa, 'zm-northern', '/northern-zambia'],
  ['Chinsali', africa, 'zm-muchinga', '/muchinga'],
  ['Livingstone', africa, 'zm-southern', '/southern'],
  ['Harare', africa, 'zw-harare', '/harare'],
  ['Bulawayo', africa, 'zw-bulawayo', '/bulawayo'],
  ['Mutare', africa, 'zw-manicaland', '/manicaland'],
  ['Victoria Falls', africa, 'zw-matabeleland-north', '/matabeleland-north']]) {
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

console.log(`angola-zambia-zimbabwe-true-size: ${checks} checks pass`);
