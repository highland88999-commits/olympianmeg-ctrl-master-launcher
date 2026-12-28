// tests/cameroon-central-african-republic-chad-true-size.test.mjs —
// Master World Cameroon10+CentralAfricanRepublic17+
// Chad22 (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): CM 10 official
// (English register names direct, blanks 81
// outline), CF 17 pre-2021 (official 20, split
// rows outline, blanks 18), TD 22 pre-2012 Ennedi
// unsplit (official 23, split rows outline,
// blanks 10), true-size Layers 0-10 + Airports +
// register; GeoNames 32,359 places plotted
// (CM 14,374 CF 5,707 TD 12,278), direct where
// names match, split/blank outline, spawn forced.
// OSM roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating passenger
// rail Cameroon Camrail labelled, Central African
// Republic + Chad no railway honest. Flags 1/49.
import assert from 'node:assert';
import fs from 'node:fs';
import { CMA_TRUE_SIZE } from '../lib/adamaoua/true-size.js';
import { CMCC_TRUE_SIZE } from '../lib/centre-cameroon/true-size.js';
import { CME_TRUE_SIZE } from '../lib/est/true-size.js';
import { CMEN_TRUE_SIZE } from '../lib/extreme-nord/true-size.js';
import { CMLC_TRUE_SIZE } from '../lib/littoral-cameroon/true-size.js';
import { CMNC_TRUE_SIZE } from '../lib/nord-cameroon/true-size.js';
import { CMNOC_TRUE_SIZE } from '../lib/nord-ouest-cameroon/true-size.js';
import { CMOC_TRUE_SIZE } from '../lib/ouest-cameroon/true-size.js';
import { CMSC_TRUE_SIZE } from '../lib/sud-cameroon/true-size.js';
import { CMSO_TRUE_SIZE } from '../lib/sud-ouest/true-size.js';
import { CFBB_TRUE_SIZE } from '../lib/bamingui-bangoran/true-size.js';
import { CFB_TRUE_SIZE } from '../lib/bangui/true-size.js';
import { CFBK_TRUE_SIZE } from '../lib/basse-kotto/true-size.js';
import { CFHM_TRUE_SIZE } from '../lib/haut-mbomou/true-size.js';
import { CFHK_TRUE_SIZE } from '../lib/haute-kotto/true-size.js';
import { CFK_TRUE_SIZE } from '../lib/kemo/true-size.js';
import { CFL_TRUE_SIZE } from '../lib/lobaye/true-size.js';
import { CFMK_TRUE_SIZE } from '../lib/mambere-kadei/true-size.js';
import { CFM_TRUE_SIZE } from '../lib/mbomou/true-size.js';
import { CFNG_TRUE_SIZE } from '../lib/nana-grebizi/true-size.js';
import { CFNM_TRUE_SIZE } from '../lib/nana-mambere/true-size.js';
import { CFOMP_TRUE_SIZE } from '../lib/ombella-m-poko/true-size.js';
import { CFO_TRUE_SIZE } from '../lib/ouaka/true-size.js';
import { CFO2_TRUE_SIZE } from '../lib/ouham/true-size.js';
import { CFOP_TRUE_SIZE } from '../lib/ouham-pende/true-size.js';
import { CFSM_TRUE_SIZE } from '../lib/sangha-mbaere/true-size.js';
import { CFV_TRUE_SIZE } from '../lib/vakaga/true-size.js';
import { TDBEG_TRUE_SIZE } from '../lib/barh-el-gazel/true-size.js';
import { TDB_TRUE_SIZE } from '../lib/batha/true-size.js';
import { TDB2_TRUE_SIZE } from '../lib/borkou/true-size.js';
import { TDCB_TRUE_SIZE } from '../lib/chari-baguirmi/true-size.js';
import { TDE_TRUE_SIZE } from '../lib/ennedi/true-size.js';
import { TDG_TRUE_SIZE } from '../lib/guera/true-size.js';
import { TDHL_TRUE_SIZE } from '../lib/hadjer-lamis/true-size.js';
import { TDK_TRUE_SIZE } from '../lib/kanem/true-size.js';
import { TDL_TRUE_SIZE } from '../lib/lac/true-size.js';
import { TDLO_TRUE_SIZE } from '../lib/logone-occidental/true-size.js';
import { TDLO2_TRUE_SIZE } from '../lib/logone-oriental/true-size.js';
import { TDM_TRUE_SIZE } from '../lib/mandoul/true-size.js';
import { TDMKE_TRUE_SIZE } from '../lib/mayo-kebbi-est/true-size.js';
import { TDMKO_TRUE_SIZE } from '../lib/mayo-kebbi-ouest/true-size.js';
import { TDMC_TRUE_SIZE } from '../lib/moyen-chari/true-size.js';
import { TDO_TRUE_SIZE } from '../lib/ouaddai/true-size.js';
import { TDS_TRUE_SIZE } from '../lib/salamat/true-size.js';
import { TDS2_TRUE_SIZE } from '../lib/sila/true-size.js';
import { TDT_TRUE_SIZE } from '../lib/tandjile/true-size.js';
import { TDT2_TRUE_SIZE } from '../lib/tibesti/true-size.js';
import { TDVDN_TRUE_SIZE } from '../lib/ville-de-n-djamena/true-size.js';
import { TDWF_TRUE_SIZE } from '../lib/wadi-fira/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: CMA_TRUE_SIZE, slug: 'adamaoua', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Adamaoua", spawn: "Ngaoundéré", spawnElev: 1100, flag: null, registered: 622, inside: 599, farOutliers: 0, seats: 0, peak: [7.36287, 13.99273, 1418], lake: [7.42189, 13.48472, "Lac Bini label"], airport: "NGE", runway: 2700, airports: 2, stations: 1, passenger: 1, railKm: 202, routes: 25, spawnTol: 21, minRoadKm: 3216, streets: 11 },
  { D: CMCC_TRUE_SIZE, slug: 'centre-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Centre", spawn: "Yaoundé", spawnElev: 750, flag: null, registered: 1887, inside: 1887, farOutliers: 0, seats: 0, peak: [3.97227, 11.37652, 971], lake: [4.76469, 10.5684, "Kyakan label"], airport: "NSI", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 533, routes: 268, spawnTol: 21, minRoadKm: 8448, streets: 30 },
  { D: CME_TRUE_SIZE, slug: 'est', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Est", spawn: "Bertoua", spawnElev: 650, flag: null, registered: 922, inside: 902, farOutliers: 0, seats: 0, peak: [4.5, 14.5, 675], lake: [4.48728, 13.68459, "Bertoua reservoir label (no named lake in OSM extract, honest)"], airport: "OUR", runway: 1900, airports: 8, stations: 1, passenger: 1, railKm: 164, routes: 33, spawnTol: 21, minRoadKm: 5121, streets: 8 },
  { D: CMEN_TRUE_SIZE, slug: 'extreme-nord', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Extrême-Nord", spawn: "Maroua", spawnElev: 400, flag: null, registered: 3741, inside: 3674, farOutliers: 0, seats: 0, peak: [10.9, 13.8, 1050], lake: [12.2, 14.5, "Lake Chad label"], airport: "MVR", runway: 2100, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 50, spawnTol: 21, minRoadKm: 3476, streets: 11 },
  { D: CMLC_TRUE_SIZE, slug: 'littoral-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Littoral", spawn: "Douala", spawnElev: 15, flag: null, registered: 721, inside: 651, farOutliers: 0, seats: 0, peak: [5.02177, 9.84238, 1808], lake: [3.57075, 9.89121, "Lac Tissongo label"], airport: "DLA", runway: 2850, airports: 2, stations: 8, passenger: 8, railKm: 328, routes: 92, spawnTol: 21, minRoadKm: 2036, streets: 30 },
  { D: CMNC_TRUE_SIZE, slug: 'nord-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Nord", spawn: "Garoua", spawnElev: 240, flag: null, registered: 1810, inside: 1724, farOutliers: 1, seats: 0, peak: [8.57148, 12.59145, 1369], lake: [9.21143, 13.39771, "Garoua reservoir label (no named lake in OSM extract, honest)"], airport: "GOU", runway: 3363, airports: 2, stations: 0, passenger: 0, railKm: 1, routes: 39, spawnTol: 21, minRoadKm: 3880, streets: 26 },
  { D: CMNOC_TRUE_SIZE, slug: 'nord-ouest-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Nord-Ouest", spawn: "Bamenda", spawnElev: 1400, flag: null, registered: 562, inside: 540, farOutliers: 0, seats: 0, peak: [6.19947, 10.51803, 2258], lake: [6.19491, 10.45323, "Lake Oku label"], airport: "BPC", runway: 2500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 65, spawnTol: 21, minRoadKm: 2534, streets: 30 },
  { D: CMOC_TRUE_SIZE, slug: 'ouest-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Ouest", spawn: "Bafoussam", spawnElev: 1500, flag: null, registered: 1831, inside: 1829, farOutliers: 0, seats: 0, peak: [5.633, 10.067, 2055], lake: [5.74105, 10.86188, "pisciculture label"], airport: "BFX", runway: 2500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 62, spawnTol: 21, minRoadKm: 3958, streets: 30 },
  { D: CMSC_TRUE_SIZE, slug: 'sud-cameroon', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Sud", spawn: "Ébolowa", spawnElev: 600, flag: null, registered: 1246, inside: 1227, farOutliers: 0, seats: 1, peak: [2.71622, 11.27111, 553], lake: [2.9, 9.9, "Atlantic shore label"], airport: "KBI", runway: 1800, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 49, spawnTol: 21, minRoadKm: 3928, streets: 2 },
  { D: CMSO_TRUE_SIZE, slug: 'sud-ouest', iso: 'CM', country: "Cameroon", kind: "region", captype: "Regional capital", name: "Sud-Ouest", spawn: "Buea", spawnElev: 900, flag: null, registered: 1032, inside: 977, farOutliers: 0, seats: 0, peak: [4.31503, 9.00661, 3030], lake: [4.34911, 9.38355, "Yoke label"], airport: "TKC", runway: 1375, airports: 2, stations: 1, passenger: 1, railKm: 19, routes: 48, spawnTol: 21, minRoadKm: 1966, streets: 18 },
  { D: CFBB_TRUE_SIZE, slug: 'bamingui-bangoran', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Bamingui-Bangoran", spawn: "Ndélé", spawnElev: 460, flag: null, registered: 151, inside: 150, farOutliers: 0, seats: 0, peak: [8.5, 20.5, 600], lake: [8.32091, 20.64728, "Ndélé reservoir label (no named lake in OSM extract, honest)"], airport: "NDL", runway: 1500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 845, streets: 0 },
  { D: CFB_TRUE_SIZE, slug: 'bangui', iso: 'CF', country: "Central African Republic", kind: "city", captype: "City capital", name: "Bangui", spawn: "Bangui", spawnElev: 370, flag: "/flags/africa/cf-bangui.png", registered: 14, inside: 7, farOutliers: 0, seats: 0, peak: [4.37568, 18.58994, 442], lake: [4.27122, 18.55496, "Bangui reservoir label (no named lake in OSM extract, honest)"], airport: "BGF", runway: 2600, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 117, streets: 20 },
  { D: CFBK_TRUE_SIZE, slug: 'basse-kotto', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Basse-Kotto", spawn: "Mobaye", spawnElev: 390, flag: null, registered: 549, inside: 544, farOutliers: 0, seats: 0, peak: [4.9785, 21.302, 382], lake: [4.22902, 21.17861, "Mobaye reservoir label (no named lake in OSM extract, honest)"], airport: "FEFE", runway: 1990, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 1007, streets: 1 },
  { D: CFHM_TRUE_SIZE, slug: 'haut-mbomou', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Haut-Mbomou", spawn: "Obo", spawnElev: 650, flag: null, registered: 143, inside: 141, farOutliers: 0, seats: 0, peak: [6.5955, 25.851, 532], lake: [5.30586, 26.49211, "Obo reservoir label (no named lake in OSM extract, honest)"], airport: "MKI", runway: 1589, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 526, streets: 0 },
  { D: CFHK_TRUE_SIZE, slug: 'haute-kotto', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Haute-Kotto", spawn: "Bria", spawnElev: 550, flag: null, registered: 198, inside: 195, farOutliers: 0, seats: 0, peak: [7.5, 21.5, 675], lake: [6.45233, 21.98633, "Bria reservoir label (no named lake in OSM extract, honest)"], airport: "BIV", runway: 1800, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 729, streets: 0 },
  { D: CFK_TRUE_SIZE, slug: 'kemo', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Kémo", spawn: "Sibut", spawnElev: 460, flag: null, registered: 297, inside: 284, farOutliers: 0, seats: 0, peak: [5.738, 19.321, 390], lake: [5.62801, 19.07389, "Sibut reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 450, streets: 0 },
  { D: CFL_TRUE_SIZE, slug: 'lobaye', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Lobaye", spawn: "Mbaïki", spawnElev: 500, flag: null, registered: 303, inside: 299, farOutliers: 0, seats: 0, peak: [4.2525, 17.682, 420], lake: [3.91329, 17.91931, "Lake Boukoko label"], airport: "CF-0004", runway: 714, airports: 1, stations: 0, passenger: 0, railKm: 7, routes: 4, spawnTol: 21, minRoadKm: 832, streets: 0 },
  { D: CFMK_TRUE_SIZE, slug: 'mambere-kadei', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Mambéré-Kadéï", spawn: "Berbérati", spawnElev: 600, flag: null, registered: 419, inside: 412, farOutliers: 0, seats: 1, peak: [4.5, 15.0, 675], lake: [4.17116, 15.79216, "Berbérati reservoir label (no named lake in OSM extract, honest)"], airport: "BBT", runway: 1660, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 1750, streets: 0 },
  { D: CFM_TRUE_SIZE, slug: 'mbomou', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Mbomou", spawn: "Bangassou", spawnElev: 430, flag: null, registered: 363, inside: 353, farOutliers: 0, seats: 0, peak: [5.444, 23.46, 382], lake: [4.65132, 22.81838, "Bangassou reservoir label (no named lake in OSM extract, honest)"], airport: "BGU", runway: 1795, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 1063, streets: 4 },
  { D: CFNG_TRUE_SIZE, slug: 'nana-grebizi', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Nana-Grébizi", spawn: "Kaga-Bandoro", spawnElev: 400, flag: null, registered: 226, inside: 222, farOutliers: 0, seats: 0, peak: [7.51, 19.4055, 382], lake: [6.89961, 19.18744, "Kaga-Bandoro reservoir label (no named lake in OSM extract, honest)"], airport: "FEFQ", runway: 1057, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 356, streets: 1 },
  { D: CFNM_TRUE_SIZE, slug: 'nana-mambere', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Nana-Mambéré", spawn: "Bouar", spawnElev: 1050, flag: null, registered: 213, inside: 209, farOutliers: 0, seats: 0, peak: [6.5738, 14.8861, 1065], lake: [5.84404, 15.59599, "Bouar reservoir label (no named lake in OSM extract, honest)"], airport: "BOP", runway: 1959, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 1434, streets: 0 },
  { D: CFOMP_TRUE_SIZE, slug: 'ombella-m-poko', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Ombella-M'Poko", spawn: "Boali", spawnElev: 460, flag: null, registered: 470, inside: 461, farOutliers: 0, seats: 1, peak: [4.8815, 17.802, 390], lake: [4.40688, 18.38537, "M’Pama label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 818, streets: 0 },
  { D: CFO_TRUE_SIZE, slug: 'ouaka', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Ouaka", spawn: "Bambari", spawnElev: 460, flag: null, registered: 668, inside: 666, farOutliers: 0, seats: 0, peak: [6.114, 20.7055, 390], lake: [5.67795, 20.67565, "Bambari reservoir label (no named lake in OSM extract, honest)"], airport: "BBY", runway: 1599, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 1676, streets: 0 },
  { D: CFO2_TRUE_SIZE, slug: 'ouham', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Ouham", spawn: "Bossangoa", spawnElev: 460, flag: null, registered: 813, inside: 811, farOutliers: 0, seats: 1, peak: [7.096, 17.877, 390], lake: [6.40263, 17.45518, "Bossangoa reservoir label (no named lake in OSM extract, honest)"], airport: "BSN", runway: 1824, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 2154, streets: 1 },
  { D: CFOP_TRUE_SIZE, slug: 'ouham-pende', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Ouham-Pendé", spawn: "Bozoum", spawnElev: 700, flag: null, registered: 670, inside: 665, farOutliers: 0, seats: 1, peak: [7.0, 16.5, 750], lake: [6.22933, 16.37992, "Bozoum reservoir label (no named lake in OSM extract, honest)"], airport: "FEFP", runway: 1398, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 1801, streets: 0 },
  { D: CFSM_TRUE_SIZE, slug: 'sangha-mbaere', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Sangha-Mbaéré", spawn: "Nola", spawnElev: 460, flag: null, registered: 140, inside: 137, farOutliers: 0, seats: 0, peak: [3.2475, 16.338, 390], lake: [3.43494, 16.04583, "Nola reservoir label (no named lake in OSM extract, honest)"], airport: "CF-0002", runway: 1364, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 489, streets: 0 },
  { D: CFV_TRUE_SIZE, slug: 'vakaga', iso: 'CF', country: "Central African Republic", kind: "prefecture", captype: "Prefecture capital", name: "Vakaga", spawn: "Birao", spawnElev: 460, flag: null, registered: 70, inside: 68, farOutliers: 0, seats: 0, peak: [9.16972, 23.48383, 780], lake: [10.19488, 22.78818, "Birao reservoir label (no named lake in OSM extract, honest)"], airport: "IRO", runway: 1801, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 587, streets: 0 },
  { D: TDBEG_TRUE_SIZE, slug: 'barh-el-gazel', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Barh El Gazel", spawn: "Moussoro", spawnElev: 300, flag: null, registered: 297, inside: 296, farOutliers: 0, seats: 0, peak: [14.695, 16.7915, 285], lake: [13.73506, 15.93904, "Am Chigélé label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 374, streets: 2 },
  { D: TDB_TRUE_SIZE, slug: 'batha', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Batha", spawn: "Ati", spawnElev: 340, flag: null, registered: 882, inside: 862, farOutliers: 0, seats: 0, peak: [14.169, 18.623, 308], lake: [12.8, 17.5, "Lake Fitri label"], airport: "OUM", runway: 1910, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 553, streets: 0 },
  { D: TDB2_TRUE_SIZE, slug: 'borkou', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Borkou", spawn: "Faya-Largeau", spawnElev: 240, flag: null, registered: 26, inside: 24, farOutliers: 0, seats: 0, peak: [19.79222, 18.54644, 2584], lake: [19.99043, 18.08719, "Guelta قلتة label"], airport: "FTFY", runway: 3651, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 1446, streets: 1 },
  { D: TDCB_TRUE_SIZE, slug: 'chari-baguirmi', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Chari-Baguirmi", spawn: "Massenya", spawnElev: 320, flag: null, registered: 989, inside: 968, farOutliers: 0, seats: 0, peak: [12.24362, 16.5322, 229], lake: [10.69643, 17.05226, "Kaye label"], airport: "TD-0020", runway: 1042, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 2200, streets: 0 },
  { D: TDE_TRUE_SIZE, slug: 'ennedi', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Ennedi", spawn: "Fada", spawnElev: 550, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [17.0, 22.0, 1088], lake: [19.05, 20.5, "Lakes of Ounianga label"], airport: "TD-0014", runway: 3048, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 1975, streets: 0 },
  { D: TDG_TRUE_SIZE, slug: 'guera', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Guéra", spawn: "Mongo", spawnElev: 430, flag: null, registered: 684, inside: 678, farOutliers: 1, seats: 0, peak: [11.90272, 18.19155, 1210], lake: [10.57279, 17.58284, "Tchokrou label"], airport: "MVO", runway: 1005, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 987, streets: 7 },
  { D: TDHL_TRUE_SIZE, slug: 'hadjer-lamis', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Hadjer-Lamis", spawn: "Massakory", spawnElev: 300, flag: null, registered: 869, inside: 825, farOutliers: 0, seats: 0, peak: [12.20596, 17.26152, 318], lake: [12.6, 15.2, "Lake Chad label"], airport: "BKR", runway: 1150, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 1762, streets: 2 },
  { D: TDK_TRUE_SIZE, slug: 'kanem', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Kanem", spawn: "Mao", spawnElev: 330, flag: null, registered: 655, inside: 589, farOutliers: 1, seats: 0, peak: [15.038, 15.1395, 308], lake: [13.0, 14.8, "Lake Chad label"], airport: "AMO", runway: 1671, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 687, streets: 0 },
  { D: TDL_TRUE_SIZE, slug: 'lac', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Lac", spawn: "Bol", spawnElev: 280, flag: null, registered: 535, inside: 517, farOutliers: 3, seats: 0, peak: [13.7585, 14.5045, 270], lake: [12.8, 14.2, "Lake Chad label"], airport: "OTC", runway: 796, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 471, streets: 0 },
  { D: TDLO_TRUE_SIZE, slug: 'logone-occidental', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Logone Occidental", spawn: "Moundou", spawnElev: 420, flag: null, registered: 546, inside: 528, farOutliers: 0, seats: 0, peak: [8.7505, 15.9345, 360], lake: [8.5565, 16.03657, "Wey وي label"], airport: "MQQ", runway: 1800, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 726, streets: 17 },
  { D: TDLO2_TRUE_SIZE, slug: 'logone-oriental', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Logone Oriental", spawn: "Doba", spawnElev: 390, flag: null, registered: 918, inside: 902, farOutliers: 0, seats: 0, peak: [8.296, 16.23, 338], lake: [8.7249, 16.52666, "Etang de Kangra label"], airport: "TD-0002", runway: 1513, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 1338, streets: 5 },
  { D: TDM_TRUE_SIZE, slug: 'mandoul', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Mandoul", spawn: "Koumra", spawnElev: 400, flag: null, registered: 808, inside: 797, farOutliers: 0, seats: 0, peak: [8.7265, 17.604, 345], lake: [8.82587, 17.55046, "Koumra reservoir label (no named lake in OSM extract, honest)"], airport: "TD-0006", runway: 1854, airports: 1, stations: 0, passenger: 0, railKm: 1, routes: 4, spawnTol: 21, minRoadKm: 1266, streets: 1 },
  { D: TDMKE_TRUE_SIZE, slug: 'mayo-kebbi-est', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Mayo-Kebbi Est", spawn: "Bongor", spawnElev: 320, flag: null, registered: 664, inside: 636, farOutliers: 0, seats: 0, peak: [10.1865, 15.4845, 308], lake: [9.8762, 14.88618, "Lac N’gara label"], airport: "OGR", runway: 1113, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 1062, streets: 2 },
  { D: TDMKO_TRUE_SIZE, slug: 'mayo-kebbi-ouest', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Mayo-Kebbi Ouest", spawn: "Pala", spawnElev: 460, flag: null, registered: 380, inside: 349, farOutliers: 7, seats: 0, peak: [9.62032, 14.95756, 300], lake: [9.65955, 14.28854, "Lac de Tréné label"], airport: "PLF", runway: 1571, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 1004, streets: 0 },
  { D: TDMC_TRUE_SIZE, slug: 'moyen-chari', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Moyen-Chari", spawn: "Sarh", spawnElev: 360, flag: null, registered: 650, inside: 639, farOutliers: 0, seats: 0, peak: [9.32, 18.631, 315], lake: [10.1147, 19.39991, "Iro بحيرة إيرو label"], airport: "TD-0008", runway: 3656, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 1895, streets: 16 },
  { D: TDO_TRUE_SIZE, slug: 'ouaddai', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Ouaddaï", spawn: "Abéché", spawnElev: 545, flag: null, registered: 923, inside: 902, farOutliers: 2, seats: 0, peak: [13.5, 20.5, 975], lake: [13.14355, 22.04215, "Wadi Kadja label"], airport: "AEH", runway: 2800, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 1300, streets: 10 },
  { D: TDS_TRUE_SIZE, slug: 'salamat', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Salamat", spawn: "Am Timan", spawnElev: 430, flag: null, registered: 313, inside: 305, farOutliers: 0, seats: 0, peak: [10.611, 20.6125, 368], lake: [10.62422, 19.66746, "Sakina label"], airport: "AMC", runway: 1960, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 796, streets: 7 },
  { D: TDS2_TRUE_SIZE, slug: 'sila', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Sila", spawn: "Goz Beida", spawnElev: 570, flag: null, registered: 475, inside: 463, farOutliers: 0, seats: 0, peak: [11.64333, 21.49153, 675], lake: [10.94543, 22.81423, "Lac Tissi label"], airport: "FTTG", runway: 1796, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 713, streets: 1 },
  { D: TDT_TRUE_SIZE, slug: 'tandjile', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Tandjilé", spawn: "Laï", spawnElev: 350, flag: null, registered: 728, inside: 706, farOutliers: 0, seats: 0, peak: [9.6215, 16.498, 308], lake: [9.48816, 17.04414, "Digri label"], airport: "LTC", runway: 798, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 507, streets: 2 },
  { D: TDT2_TRUE_SIZE, slug: 'tibesti', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Tibesti", spawn: "Bardaï", spawnElev: 1020, flag: null, registered: 39, inside: 38, farOutliers: 0, seats: 0, peak: [20.917, 17.99837, 2584], lake: [20.46813, 17.09341, "Guelta قلتة label"], airport: "FTTZ", runway: 2780, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 1013, streets: 0 },
  { D: TDVDN_TRUE_SIZE, slug: 'ville-de-n-djamena', iso: 'TD', country: "Chad", kind: "city", captype: "City capital", name: "Ville de N'Djamena", spawn: "N'Djamena", spawnElev: 295, flag: null, registered: 62, inside: 33, farOutliers: 0, seats: 0, peak: [12.1175, 15.068, 308], lake: [12.10947, 15.09936, "Bouta courant label"], airport: "NDJ", runway: 2800, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 62, spawnTol: 21, minRoadKm: 206, streets: 30 },
  { D: TDWF_TRUE_SIZE, slug: 'wadi-fira', iso: 'TD', country: "Chad", kind: "province", captype: "Provincial capital", name: "Wadi Fira", spawn: "Biltine", spawnElev: 500, flag: null, registered: 826, inside: 814, farOutliers: 1, seats: 0, peak: [14.5, 21.5, 900], lake: [15.03129, 20.68047, "Am Chemoula label"], airport: "TD-0013", runway: 2171, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 723, streets: 2 },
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

// Master World ENTER: Cameroon + Central African Republic + Chad.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "CM", 10, 14374, 0],
  [africa, "CF", 17, 5707, 1],
  [africa, "TD", 22, 12278, 0]]) {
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
  const cm = africa.countries.find((x) => x.iso2 === 'CM');
  ok(cm.admin1.find((a) => a.slug === 'centre').spawn === 'Yaoundé'
    && cm.admin1.find((a) => a.slug === 'centre').route === '/centre-cameroon'
    && cm.admin1.find((a) => a.slug === 'littoral').route === '/littoral-cameroon',
    'Yaoundé capital spawn + centre/littoral-cameroon routes (France /centre, Benin /littoral untouched)');
  ok(cm.admin1.find((a) => a.slug === 'littoral').spawn === 'Douala'
    && cm.admin1.find((a) => a.slug === 'sud-ouest').spawn === 'Buea',
    'Douala + Buea spawns');
  const cf = africa.countries.find((x) => x.iso2 === 'CF');
  ok(cf.admin1.find((a) => a.slug === 'bangui').spawn === 'Bangui'
    && cf.admin1.find((a) => a.slug === 'ombella-m-poko').spawn === 'Boali',
    'Bangui capital + Boali Ombella-M-Poko (now capital) spawns');
  ok(!cf.admin1.some((a) => a.slug === 'lim-pende' || a.slug === 'ouham-fafa'),
    'Lim-Pende/Ouham-Fafa missing from layer named gap (official 20)');
  const td = africa.countries.find((x) => x.iso2 === 'TD');
  ok(td.admin1.find((a) => a.slug === 'ville-de-n-djamena').spawn === "N'Djamena"
    && td.admin1.find((a) => a.slug === 'ennedi').spawn === 'Fada',
    "N'Djamena capital + Fada Ennedi (Ennedi-Ouest seat, Amdjarass named) spawns");
  ok(!td.admin1.some((a) => a.slug === 'ennedi-est'),
    'Ennedi-Est missing from layer named gap (official 23)');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "CM", 3.84803, 11.50208, "/centre-cameroon"],
  [africa, "CM", 4.04827, 9.70428, "/littoral-cameroon"],
  [africa, "CM", 9.30167, 13.39217, "/nord-cameroon"],
  [africa, "CF", 4.36122, 18.55042, "/bangui"],
  [africa, "CF", 5.76111, 20.67083, "/ouaka"],
  [africa, "TD", 12.10672, 15.0444, "/ville-de-n-djamena"],
  [africa, "TD", 13.82916, 20.83239, "/ouaddai"],
  [africa, "TD", 17.93333, 19.11667, "/borkou"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Yaounde', africa, 'cm-centre', '/centre-cameroon'],
  ['Douala', africa, 'cm-littoral', '/littoral-cameroon'],
  ['Garoua', africa, 'cm-nord', '/nord-cameroon'],
  ['Maroua', africa, 'cm-extreme-nord', '/extreme-nord'],
  ['Bamenda', africa, 'cm-nord-ouest', '/nord-ouest-cameroon'],
  ['Bafoussam', africa, 'cm-ouest', '/ouest-cameroon'],
  ['Buea', africa, 'cm-sud-ouest', '/sud-ouest'],
  ['Bangui', africa, 'cf-bangui', '/bangui'],
  ['Boali', africa, 'cf-ombella-m-poko', '/ombella-m-poko'],
  ['Bambari', africa, 'cf-ouaka', '/ouaka'],
  ['Berberati', africa, 'cf-mambere-kadei', '/mambere-kadei'],
  ["N'Djamena", africa, 'td-ville-de-n-djamena', '/ville-de-n-djamena'],
  ['Moundou', africa, 'td-logone-occidental', '/logone-occidental'],
  ['Abeche', africa, 'td-ouaddai', '/ouaddai'],
  ['Fada', africa, 'td-ennedi', '/ennedi'],
  ['Amdjarass', africa, 'td-ennedi', '/ennedi'],
  ['Bol', africa, 'td-lac', '/lac']]) {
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

console.log(`cameroon-central-african-republic-chad-true-size: ${checks} checks pass`);
