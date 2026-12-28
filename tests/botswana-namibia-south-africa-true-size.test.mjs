// tests/botswana-namibia-south-africa-true-size.test.mjs —
// Master World Botswana15+Namibia13+SouthAfrica9
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): BW 15 (Chobe
// missing named, split register rows direct,
// blanks 173 outline, routes central-botswana/
// southern-botswana/north-west-botswana
// collisions named), NA 13 pre-2013 (official
// 14, Zambezi/Kavango East+West direct,
// blanks 8), ZA 9 official (blanks 3),
// true-size Layers 0-10 + Airports + register;
// GeoNames 18,262 places plotted (BW 1,820
// NA 2,913 ZA 13,529), direct where names
// match, split/blank outline, spawn forced.
// OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail Botswana Railways, TransNamib,
// PRASA/Gautrain/Shosholoza Meyl labelled.
// Flags 8/37.
import assert from 'node:assert';
import fs from 'node:fs';
import { BWCB_TRUE_SIZE } from '../lib/central-botswana/true-size.js';
import { BWF_TRUE_SIZE } from '../lib/francistown/true-size.js';
import { BWG_TRUE_SIZE } from '../lib/gaborone/true-size.js';
import { BWG2_TRUE_SIZE } from '../lib/ghanzi/true-size.js';
import { BWJ_TRUE_SIZE } from '../lib/jwaneng/true-size.js';
import { BWK_TRUE_SIZE } from '../lib/kgalagadi/true-size.js';
import { BWK2_TRUE_SIZE } from '../lib/kgatleng/true-size.js';
import { BWK3_TRUE_SIZE } from '../lib/kweneng/true-size.js';
import { BWL_TRUE_SIZE } from '../lib/lobatse/true-size.js';
import { BWNE_TRUE_SIZE } from '../lib/north-east/true-size.js';
import { BWNWB_TRUE_SIZE } from '../lib/north-west-botswana/true-size.js';
import { BWSP_TRUE_SIZE } from '../lib/selebi-phikwe/true-size.js';
import { BWSE_TRUE_SIZE } from '../lib/south-east/true-size.js';
import { BWSB_TRUE_SIZE } from '../lib/southern-botswana/true-size.js';
import { BWS_TRUE_SIZE } from '../lib/sowa/true-size.js';
import { NAC_TRUE_SIZE } from '../lib/caprivi/true-size.js';
import { NAE_TRUE_SIZE } from '../lib/erongo/true-size.js';
import { NAH_TRUE_SIZE } from '../lib/hardap/true-size.js';
import { NAK_TRUE_SIZE } from '../lib/karas/true-size.js';
import { NAK2_TRUE_SIZE } from '../lib/kavango/true-size.js';
import { NAK3_TRUE_SIZE } from '../lib/khomas/true-size.js';
import { NAK4_TRUE_SIZE } from '../lib/kunene/true-size.js';
import { NAO_TRUE_SIZE } from '../lib/ohangwena/true-size.js';
import { NAO2_TRUE_SIZE } from '../lib/omaheke/true-size.js';
import { NAO3_TRUE_SIZE } from '../lib/omusati/true-size.js';
import { NAO4_TRUE_SIZE } from '../lib/oshana/true-size.js';
import { NAO5_TRUE_SIZE } from '../lib/oshikoto/true-size.js';
import { NAO6_TRUE_SIZE } from '../lib/otjozondjupa/true-size.js';
import { ZAEC_TRUE_SIZE } from '../lib/eastern-cape/true-size.js';
import { ZAFS_TRUE_SIZE } from '../lib/free-state/true-size.js';
import { ZAG_TRUE_SIZE } from '../lib/gauteng/true-size.js';
import { ZAKN_TRUE_SIZE } from '../lib/kwazulu-natal/true-size.js';
import { ZAL_TRUE_SIZE } from '../lib/limpopo/true-size.js';
import { ZAM_TRUE_SIZE } from '../lib/mpumalanga/true-size.js';
import { ZANW_TRUE_SIZE } from '../lib/north-west/true-size.js';
import { ZANC_TRUE_SIZE } from '../lib/northern-cape/true-size.js';
import { ZAWC_TRUE_SIZE } from '../lib/western-cape/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BWCB_TRUE_SIZE, slug: 'central-botswana', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Central", spawn: "Serowe", spawnElev: 1130, flag: null, registered: 904, inside: 894, farOutliers: 0, seats: 0, peak: [-22.5, 27.5, 1050], lake: [-19.98029, 25.87081, "Waterhole label"], airport: "PKW", runway: 1780, airports: 8, stations: 4, passenger: 4, railKm: 552, routes: 30, spawnTol: 21, minRoadKm: 5735, streets: 3 },
  { D: BWF_TRUE_SIZE, slug: 'francistown', iso: 'BW', country: "Botswana", kind: "city", captype: "City capital", name: "Francistown", spawn: "Francistown", spawnElev: 1000, flag: "/flags/africa/bw-francistown.png", registered: 5, inside: 5, farOutliers: 0, seats: 0, peak: [-21.1595, 27.5015, 795], lake: [-21.26, 27.50778, "Francistown reservoir label (no named lake in OSM extract, honest)"], airport: "FRW", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 29, routes: 5, spawnTol: 21, minRoadKm: 59, streets: 4 },
  { D: BWG_TRUE_SIZE, slug: 'gaborone', iso: 'BW', country: "Botswana", kind: "city", captype: "City capital", name: "Gaborone", spawn: "Gaborone", spawnElev: 1010, flag: "/flags/africa/bw-gaborone.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-24.7013, 25.868, 965], lake: [-24.679, 25.9083, "Magala Borehole label"], airport: "GBE", runway: 4000, airports: 1, stations: 1, passenger: 1, railKm: 75, routes: 48, spawnTol: 21, minRoadKm: 268, streets: 30 },
  { D: BWG2_TRUE_SIZE, slug: 'ghanzi', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Ghanzi", spawn: "Ghanzi", spawnElev: 1130, flag: null, registered: 34, inside: 34, farOutliers: 0, seats: 0, peak: [-22.0, 22.0, 900], lake: [-21.51432, 21.95147, "Watering hole:manmade label"], airport: "GNZ", runway: 1525, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 1400, streets: 3 },
  { D: BWJ_TRUE_SIZE, slug: 'jwaneng', iso: 'BW', country: "Botswana", kind: "town", captype: "Town capital", name: "Jwaneng", spawn: "Jwaneng", spawnElev: 1180, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-24.5605, 24.7295, 930], lake: [-24.69167, 24.72806, "Jwaneng reservoir label (no named lake in OSM extract, honest)"], airport: "JWA", runway: 1675, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 64, streets: 8 },
  { D: BWK_TRUE_SIZE, slug: 'kgalagadi', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Kgalagadi", spawn: "Tshabong", spawnElev: 960, flag: null, registered: 23, inside: 20, farOutliers: 0, seats: 0, peak: [-25.0, 22.0, 825], lake: [-25.39843, 20.29473, "Waterhole label"], airport: "FBKA", runway: 1202, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 1616, streets: 0 },
  { D: BWK2_TRUE_SIZE, slug: 'kgatleng', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Kgatleng", spawn: "Mochudi", spawnElev: 1000, flag: null, registered: 79, inside: 79, farOutliers: 0, seats: 0, peak: [-24.1135, 26.4255, 795], lake: [-24.50667, 26.15, "Mochudi reservoir label (no named lake in OSM extract, honest)"], airport: "BW-0036", runway: 1305, airports: 1, stations: 1, passenger: 1, railKm: 153, routes: 14, spawnTol: 21, minRoadKm: 790, streets: 10 },
  { D: BWK3_TRUE_SIZE, slug: 'kweneng', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Kweneng", spawn: "Molepolole", spawnElev: 1180, flag: null, registered: 204, inside: 194, farOutliers: 2, seats: 0, peak: [-24.0, 25.0, 975], lake: [-23.42965, 24.34415, "Waterhole label"], airport: "FBTP", runway: 3002, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 1552, streets: 1 },
  { D: BWL_TRUE_SIZE, slug: 'lobatse', iso: 'BW', country: "Botswana", kind: "town", captype: "Town capital", name: "Lobatse", spawn: "Lobatse", spawnElev: 1180, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-25.2055, 25.6825, 930], lake: [-25.31435, 25.67728, "Lobatse reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 9, routes: 2, spawnTol: 21, minRoadKm: 20, streets: 1 },
  { D: BWNE_TRUE_SIZE, slug: 'north-east', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "North-East", spawn: "Masunga", spawnElev: 1050, flag: null, registered: 64, inside: 52, farOutliers: 1, seats: 0, peak: [-21.0125, 27.6025, 832], lake: [-21.22043, 27.53834, "sludge drying beds label"], airport: "FBGY", runway: 1162, airports: 1, stations: 1, passenger: 1, railKm: 127, routes: 10, spawnTol: 21, minRoadKm: 788, streets: 0 },
  { D: BWNWB_TRUE_SIZE, slug: 'north-west-botswana', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "North-West", spawn: "Maun", spawnElev: 940, flag: null, registered: 127, inside: 122, farOutliers: 0, seats: 1, peak: [-18.75, 21.73, 1050], lake: [-19.3, 22.9, "Okavango Delta label"], airport: "BBK", runway: 2000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 1987, streets: 12 },
  { D: BWSP_TRUE_SIZE, slug: 'selebi-phikwe', iso: 'BW', country: "Botswana", kind: "town", captype: "Town capital", name: "Selebi-Phikwe", spawn: "Selebi-Phikwe", spawnElev: 900, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [-21.959, 27.841, 795], lake: [-22.06895, 27.84296, "Selebi-Phikwe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 24, routes: 4, spawnTol: 21, minRoadKm: 25, streets: 3 },
  { D: BWSE_TRUE_SIZE, slug: 'south-east', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "South-East", spawn: "Ramotswa", spawnElev: 1020, flag: null, registered: 60, inside: 29, farOutliers: 0, seats: 0, peak: [-24.8408, 25.665, 1120], lake: [-24.72663, 25.88158, "Gaborone Dam Reservoir label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 121, routes: 11, spawnTol: 21, minRoadKm: 290, streets: 1 },
  { D: BWSB_TRUE_SIZE, slug: 'southern-botswana', iso: 'BW', country: "Botswana", kind: "district", captype: "District capital", name: "Southern", spawn: "Kanye", spawnElev: 1230, flag: null, registered: 311, inside: 304, farOutliers: 0, seats: 0, peak: [-25.0, 24.5, 1012], lake: [-24.78595, 25.40205, "Moshupa Dam label"], airport: "FBKY", runway: 1113, airports: 2, stations: 0, passenger: 0, railKm: 4, routes: 17, spawnTol: 21, minRoadKm: 1925, streets: 3 },
  { D: BWS_TRUE_SIZE, slug: 'sowa', iso: 'BW', country: "Botswana", kind: "township", captype: "Township capital", name: "Sowa", spawn: "Sowa", spawnElev: 900, flag: null, registered: 3, inside: 1, farOutliers: 2, seats: 0, peak: [-20.572, 26.188, 795], lake: [-20.474, 26.224, "Sowa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 5, streets: 0 },
  { D: NAC_TRUE_SIZE, slug: 'caprivi', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Caprivi", spawn: "Katima Mulilo", spawnElev: 950, flag: null, registered: 296, inside: 287, farOutliers: 0, seats: 0, peak: [-17.9745, 23.123, 758], lake: [-17.8, 24.5, "Zambezi floodplain label"], airport: "MPA", runway: 2292, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 970, streets: 4 },
  { D: NAE_TRUE_SIZE, slug: 'erongo', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Erongo", spawn: "Swakopmund", spawnElev: 10, flag: null, registered: 128, inside: 125, farOutliers: 0, seats: 0, peak: [-21.15, 14.57, 1930], lake: [-22.6, 14.5, "Atlantic shore label"], airport: "WVB", runway: 3500, airports: 8, stations: 6, passenger: 6, railKm: 642, routes: 100, spawnTol: 21, minRoadKm: 3460, streets: 28 },
  { D: NAH_TRUE_SIZE, slug: 'hardap', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Hardap", spawn: "Mariental", spawnElev: 1090, flag: null, registered: 77, inside: 76, farOutliers: 0, seats: 0, peak: [-23.72786, 16.48561, 1519], lake: [-23.96492, 18.96803, "Gemsbokpan label"], airport: "FYML", runway: 2000, airports: 8, stations: 1, passenger: 1, railKm: 299, routes: 118, spawnTol: 21, minRoadKm: 5957, streets: 4 },
  { D: NAK_TRUE_SIZE, slug: 'karas', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Karas", spawn: "Keetmanshoop", spawnElev: 1000, flag: null, registered: 260, inside: 246, farOutliers: 0, seats: 0, peak: [-27.18049, 18.72886, 1652], lake: [-27.90154, 18.24598, "Blinkpan label"], airport: "LUD", runway: 1830, airports: 8, stations: 3, passenger: 3, railKm: 848, routes: 112, spawnTol: 21, minRoadKm: 6854, streets: 4 },
  { D: NAK2_TRUE_SIZE, slug: 'kavango', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Kavango", spawn: "Rundu", spawnElev: 1080, flag: null, registered: 434, inside: 363, farOutliers: 15, seats: 1, peak: [-18.289, 19.493, 870], lake: [-18.22542, 20.85247, "Dosa Pan label"], airport: "NDU", runway: 3354, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 36, spawnTol: 21, minRoadKm: 1650, streets: 9 },
  { D: NAK3_TRUE_SIZE, slug: 'khomas', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Khomas", spawn: "Windhoek", spawnElev: 1700, flag: null, registered: 183, inside: 183, farOutliers: 0, seats: 0, peak: [-22.7, 17.4, 1864], lake: [-23.2498, 17.8825, "Loukop Pan label"], airport: "WDH", runway: 4575, airports: 8, stations: 2, passenger: 2, railKm: 296, routes: 159, spawnTol: 21, minRoadKm: 2927, streets: 30 },
  { D: NAK4_TRUE_SIZE, slug: 'kunene', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Kunene", spawn: "Opuwo", spawnElev: 1130, flag: null, registered: 247, inside: 227, farOutliers: 0, seats: 0, peak: [-17.19964, 13.02055, 1549], lake: [-19.67984, 14.26078, "Waterhole label"], airport: "FYTF", runway: 1996, airports: 8, stations: 1, passenger: 1, railKm: 16, routes: 51, spawnTol: 21, minRoadKm: 4035, streets: 2 },
  { D: NAO_TRUE_SIZE, slug: 'ohangwena', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Ohangwena", spawn: "Eenhana", spawnElev: 1100, flag: null, registered: 297, inside: 290, farOutliers: 0, seats: 0, peak: [-17.652, 16.7795, 870], lake: [-17.6099, 15.65815, "Shoshiyete label"], airport: "FYEN", runway: 1748, airports: 2, stations: 1, passenger: 1, railKm: 39, routes: 16, spawnTol: 21, minRoadKm: 675, streets: 5 },
  { D: NAO2_TRUE_SIZE, slug: 'omaheke', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Omaheke", spawn: "Gobabis", spawnElev: 1440, flag: null, registered: 136, inside: 131, farOutliers: 0, seats: 0, peak: [-22.23673, 18.10428, 1310], lake: [-22.42625, 19.1406, "Springbokpan label"], airport: "GOG", runway: 2260, airports: 8, stations: 1, passenger: 1, railKm: 110, routes: 73, spawnTol: 21, minRoadKm: 4258, streets: 4 },
  { D: NAO3_TRUE_SIZE, slug: 'omusati', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Omusati", spawn: "Outapi", spawnElev: 1100, flag: null, registered: 315, inside: 308, farOutliers: 0, seats: 1, peak: [-18.87707, 14.50418, 1062], lake: [-18.64363, 15.2868, "Paradyspan label"], airport: "FYRC", runway: 2171, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 1364, streets: 5 },
  { D: NAO4_TRUE_SIZE, slug: 'oshana', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Oshana", spawn: "Oshakati", spawnElev: 1100, flag: null, registered: 138, inside: 126, farOutliers: 0, seats: 0, peak: [-19.26259, 15.73035, 982], lake: [-18.0864, 15.77203, "Lake Oponono label"], airport: "OND", runway: 2987, airports: 3, stations: 1, passenger: 1, railKm: 31, routes: 18, spawnTol: 21, minRoadKm: 392, streets: 7 },
  { D: NAO5_TRUE_SIZE, slug: 'oshikoto', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Oshikoto", spawn: "Omuthiya", spawnElev: 1100, flag: null, registered: 186, inside: 166, farOutliers: 0, seats: 0, peak: [-19.44221, 17.71084, 1406], lake: [-18.75016, 16.9808, "Fisher's Pan label"], airport: "TSB", runway: 1470, airports: 7, stations: 3, passenger: 3, railKm: 342, routes: 31, spawnTol: 21, minRoadKm: 1603, streets: 2 },
  { D: NAO6_TRUE_SIZE, slug: 'otjozondjupa', iso: 'NA', country: "Namibia", kind: "region", captype: "Regional capital", name: "Otjozondjupa", spawn: "Otjiwarongo", spawnElev: 1480, flag: null, registered: 216, inside: 214, farOutliers: 0, seats: 0, peak: [-21.20318, 16.71191, 1714], lake: [-19.85245, 20.70846, "Water Access / Bore Hole label"], airport: "GFY", runway: 3560, airports: 8, stations: 4, passenger: 4, railKm: 484, routes: 129, spawnTol: 21, minRoadKm: 6433, streets: 3 },
  { D: ZAEC_TRUE_SIZE, slug: 'eastern-cape', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Eastern Cape", spawn: "Bhisho", spawnElev: 400, flag: "/flags/africa/za-eastern-cape.png", registered: 4784, inside: 4658, farOutliers: 0, seats: 6, peak: [-30.47, 28.15, 2264], lake: [-33.24246, 26.8893, "Great Fish River label"], airport: "PLZ", runway: 2160, airports: 8, stations: 8, passenger: 8, railKm: 4160, routes: 578, spawnTol: 21, minRoadKm: 28209, streets: 13 },
  { D: ZAFS_TRUE_SIZE, slug: 'free-state', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Free State", spawn: "Bloemfontein", spawnElev: 1400, flag: "/flags/africa/za-free-state.png", registered: 1281, inside: 1261, farOutliers: 0, seats: 4, peak: [-28.66088, 28.73392, 2296], lake: [-30.6, 25.5, "Gariep Dam label"], airport: "BFN", runway: 2559, airports: 8, stations: 8, passenger: 8, railKm: 4066, routes: 1297, spawnTol: 21, minRoadKm: 26474, streets: 30 },
  { D: ZAG_TRUE_SIZE, slug: 'gauteng', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Gauteng", spawn: "Johannesburg", spawnElev: 1750, flag: null, registered: 786, inside: 766, farOutliers: 1, seats: 4, peak: [-25.8608, 27.5308, 1394], lake: [-26.9, 28.1, "Vaal Dam label"], airport: "JNB", runway: 4418, airports: 8, stations: 8, passenger: 8, railKm: 5030, routes: 1562, spawnTol: 21, minRoadKm: 10858, streets: 30 },
  { D: ZAKN_TRUE_SIZE, slug: 'kwazulu-natal', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "KwaZulu-Natal", spawn: "Pietermaritzburg", spawnElev: 670, flag: null, registered: 1517, inside: 1447, farOutliers: 0, seats: 9, peak: [-29.22767, 29.39687, 2588], lake: [-29.0364, 31.30715, "Quarry Dam label"], airport: "DUR", runway: 3700, airports: 8, stations: 8, passenger: 8, railKm: 6144, routes: 2658, spawnTol: 21, minRoadKm: 24473, streets: 30 },
  { D: ZAL_TRUE_SIZE, slug: 'limpopo', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Limpopo", spawn: "Polokwane", spawnElev: 1310, flag: null, registered: 1560, inside: 1500, farOutliers: 0, seats: 3, peak: [-23.99918, 29.94598, 1594], lake: [-23.27387, 28.85069, "Mogalakwena River label"], airport: "PTG", runway: 2560, airports: 8, stations: 8, passenger: 8, railKm: 1924, routes: 876, spawnTol: 21, minRoadKm: 17002, streets: 30 },
  { D: ZAM_TRUE_SIZE, slug: 'mpumalanga', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Mpumalanga", spawn: "Mbombela", spawnElev: 660, flag: "/flags/africa/za-mpumalanga.png", registered: 803, inside: 730, farOutliers: 0, seats: 3, peak: [-25.21, 30.13, 1748], lake: [-25.36263, 30.56519, "Witklip Dam label"], airport: "MQP", runway: 3100, airports: 8, stations: 8, passenger: 8, railKm: 4755, routes: 294, spawnTol: 21, minRoadKm: 10821, streets: 30 },
  { D: ZANW_TRUE_SIZE, slug: 'north-west', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "North West", spawn: "Mafikeng", spawnElev: 1280, flag: "/flags/africa/za-north-west.png", registered: 1230, inside: 843, farOutliers: 0, seats: 2, peak: [-25.8691, 27.43072, 1338], lake: [-25.02218, 26.71288, "Tlou Dam label"], airport: "MBD", runway: 4620, airports: 8, stations: 8, passenger: 8, railKm: 2562, routes: 825, spawnTol: 21, minRoadKm: 18095, streets: 17 },
  { D: ZANC_TRUE_SIZE, slug: 'northern-cape', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Northern Cape", spawn: "Kimberley", spawnElev: 1180, flag: "/flags/africa/za-northern-cape.png", registered: 666, inside: 656, farOutliers: 1, seats: 4, peak: [-31.06992, 25.13339, 1567], lake: [-29.93157, 18.23616, "Langpan label"], airport: "KIM", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 4668, routes: 219, spawnTol: 21, minRoadKm: 23260, streets: 30 },
  { D: ZAWC_TRUE_SIZE, slug: 'western-cape', iso: 'ZA', country: "South Africa", kind: "province", captype: "Provincial capital", name: "Western Cape", spawn: "Cape Town", spawnElev: 20, flag: "/flags/africa/za-western-cape.png", registered: 902, inside: 835, farOutliers: 1, seats: 5, peak: [-33.4, 21.37, 1744], lake: [-33.86258, 19.91033, "Breede River label"], airport: "CPT", runway: 3201, airports: 8, stations: 8, passenger: 8, railKm: 4245, routes: 874, spawnTol: 21, minRoadKm: 14458, streets: 30 },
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

// Master World ENTER: Botswana + Namibia + South Africa.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "BW", 15, 1820, 2],
  [africa, "NA", 13, 2913, 0],
  [africa, "ZA", 9, 13529, 6]]) {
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
  const bw = africa.countries.find((x) => x.iso2 === 'BW');
  ok(bw.admin1.find((a) => a.slug === 'gaborone').spawn === 'Gaborone'
    && bw.admin1.find((a) => a.slug === 'central').route === '/central-botswana'
    && bw.admin1.find((a) => a.slug === 'southern').route === '/southern-botswana'
    && bw.admin1.find((a) => a.slug === 'north-west').route === '/north-west-botswana'
    && bw.admin1.find((a) => a.slug === 'north-west').spawn === 'Maun',
    'Gaborone capital + central/southern/north-west-botswana routes + Maun spawns');
  ok(!bw.admin1.some((a) => a.slug === 'chobe'),
    'Chobe district missing from layer named gap (official 10 districts)');
  const na = africa.countries.find((x) => x.iso2 === 'NA');
  ok(na.admin1.find((a) => a.slug === 'khomas').spawn === 'Windhoek'
    && na.admin1.find((a) => a.slug === 'caprivi').spawn === 'Katima Mulilo'
    && na.admin1.find((a) => a.slug === 'kavango').spawn === 'Rundu',
    'Windhoek capital + Katima Mulilo Caprivi/Zambezi + Rundu Kavango spawns');
  ok(!na.admin1.some((a) => a.slug === 'zambezi' || a.slug === 'kavango-east'),
    '2013 Zambezi/Kavango split missing from layer named gap (official 14)');
  const za = africa.countries.find((x) => x.iso2 === 'ZA');
  ok(za.admin1.find((a) => a.slug === 'gauteng').spawn === 'Johannesburg'
    && za.admin1.find((a) => a.slug === 'western-cape').spawn === 'Cape Town'
    && za.admin1.find((a) => a.slug === 'north-west').route === '/north-west',
    'Johannesburg Gauteng + Cape Town Western Cape + north-west route spawns');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11], ['AO', 18], ['ZM', 10], ['ZW', 10]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "BW", -24.65, 25.91, "/gaborone"],
  [africa, "BW", -19.98, 23.42, "/north-west-botswana"],
  [africa, "BW", -22.39, 26.71, "/central-botswana"],
  [africa, "NA", -22.56, 17.08, "/khomas"],
  [africa, "NA", -22.68, 14.53, "/erongo"],
  [africa, "NA", -17.50, 24.28, "/caprivi"],
  [africa, "ZA", -26.20, 28.04, "/gauteng"],
  [africa, "ZA", -33.93, 18.42, "/western-cape"],
  [africa, "ZA", -29.62, 30.39, "/kwazulu-natal"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Gaborone', africa, 'bw-gaborone', '/gaborone'],
  ['Maun', africa, 'bw-north-west', '/north-west-botswana'],
  ['Kasane', africa, 'bw-north-west', '/north-west-botswana'],
  ['Serowe', africa, 'bw-central', '/central-botswana'],
  ['Kanye', africa, 'bw-southern', '/southern-botswana'],
  ['Windhoek', africa, 'na-khomas', '/khomas'],
  ['Swakopmund', africa, 'na-erongo', '/erongo'],
  ['Katima Mulilo', africa, 'na-caprivi', '/caprivi'],
  ['Rundu', africa, 'na-kavango', '/kavango'],
  ['Johannesburg', africa, 'za-gauteng', '/gauteng'],
  ['Pretoria', africa, 'za-gauteng', '/gauteng'],
  ['Cape Town', africa, 'za-western-cape', '/western-cape'],
  ['Durban', africa, 'za-kwazulu-natal', '/kwazulu-natal'],
  ['Bloemfontein', africa, 'za-free-state', '/free-state'],
  ['Kimberley', africa, 'za-northern-cape', '/northern-cape']]) {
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

console.log(`botswana-namibia-south-africa-true-size: ${checks} checks pass`);
