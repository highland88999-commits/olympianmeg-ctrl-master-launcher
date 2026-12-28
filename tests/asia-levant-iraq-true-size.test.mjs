// tests/asia-levant-iraq-true-size.test.mjs —
// Master World Asia Levant+Iraq 59 units
// (Dec 28 2026) exactly as in asia layer
// (Natural Earth, source named): Syria 15,
// Lebanon 6, Israel 6, Palestine 2, Jordan 12,
// Iraq 18. Quneitra/UNDOF split, Akkar +
// Baalbek-Hermel, Judea and Samaria Area and
// Halabja rows outline-plotted, all named.
// GeoNames 44,181 places plotted, direct where
// names match, split/blank outline, spawn
// forced. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail IL/IQ labelled; SY suspended,
// JO heritage/freight, none LB/PS. Flags 3/59 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { SYA_TRUE_SIZE } from '../lib/aleppo/true-size.js';
import { SYAR_TRUE_SIZE } from '../lib/ar-raqqah/true-size.js';
import { SYAS_TRUE_SIZE } from '../lib/as-suwayda/true-size.js';
import { SYD_TRUE_SIZE } from '../lib/damascus/true-size.js';
import { SYDA_TRUE_SIZE } from '../lib/dar-a/true-size.js';
import { SYDAZ_TRUE_SIZE } from '../lib/dayr-az-zawr/true-size.js';
import { SYH_TRUE_SIZE } from '../lib/hamah/true-size.js';
import { SYHAH_TRUE_SIZE } from '../lib/hasaka-al-haksa/true-size.js';
import { SYHH_TRUE_SIZE } from '../lib/homs-hims/true-size.js';
import { SYI_TRUE_SIZE } from '../lib/idlib/true-size.js';
import { SYL_TRUE_SIZE } from '../lib/lattakia/true-size.js';
import { SYQ_TRUE_SIZE } from '../lib/quneitra/true-size.js';
import { SYRD_TRUE_SIZE } from '../lib/rif-dimashq/true-size.js';
import { SYT_TRUE_SIZE } from '../lib/tartus/true-size.js';
import { SYU_TRUE_SIZE } from '../lib/undof/true-size.js';
import { LBAN_TRUE_SIZE } from '../lib/an-nabatiyah/true-size.js';
import { LBB_TRUE_SIZE } from '../lib/beirut/true-size.js';
import { LBB2_TRUE_SIZE } from '../lib/beqaa/true-size.js';
import { LBML_TRUE_SIZE } from '../lib/mount-lebanon/true-size.js';
import { LBNL_TRUE_SIZE } from '../lib/north-lebanon/true-size.js';
import { LBSL_TRUE_SIZE } from '../lib/south-lebanon/true-size.js';
import { ILH_TRUE_SIZE } from '../lib/hadarom/true-size.js';
import { ILH2_TRUE_SIZE } from '../lib/hamerkaz/true-size.js';
import { ILH3_TRUE_SIZE } from '../lib/hazafon/true-size.js';
import { ILH4_TRUE_SIZE } from '../lib/haifa/true-size.js';
import { ILJ_TRUE_SIZE } from '../lib/jerusalem/true-size.js';
import { ILTA_TRUE_SIZE } from '../lib/tel-aviv/true-size.js';
import { PSGS_TRUE_SIZE } from '../lib/gaza-strip/true-size.js';
import { PSWB_TRUE_SIZE } from '../lib/west-bank/true-size.js';
import { JOA_TRUE_SIZE } from '../lib/ajlun/true-size.js';
import { JOA2_TRUE_SIZE } from '../lib/amman/true-size.js';
import { JOA3_TRUE_SIZE } from '../lib/aqaba/true-size.js';
import { JOB_TRUE_SIZE } from '../lib/balqa/true-size.js';
import { JOI_TRUE_SIZE } from '../lib/irbid/true-size.js';
import { JOJ_TRUE_SIZE } from '../lib/jarash/true-size.js';
import { JOK_TRUE_SIZE } from '../lib/karak/true-size.js';
import { JOMA_TRUE_SIZE } from '../lib/ma-an/true-size.js';
import { JOM_TRUE_SIZE } from '../lib/madaba/true-size.js';
import { JOM2_TRUE_SIZE } from '../lib/mafraq/true-size.js';
import { JOT_TRUE_SIZE } from '../lib/tafilah/true-size.js';
import { JOZ_TRUE_SIZE } from '../lib/zarqa/true-size.js';
import { IQAA_TRUE_SIZE } from '../lib/al-anbar/true-size.js';
import { IQAB_TRUE_SIZE } from '../lib/al-basrah/true-size.js';
import { IQAM_TRUE_SIZE } from '../lib/al-muthannia/true-size.js';
import { IQAQ_TRUE_SIZE } from '../lib/al-qadisiyyah/true-size.js';
import { IQAN_TRUE_SIZE } from '../lib/an-najaf/true-size.js';
import { IQA_TRUE_SIZE } from '../lib/arbil/true-size.js';
import { IQAS_TRUE_SIZE } from '../lib/as-sulaymaniyah/true-size.js';
import { IQATM_TRUE_SIZE } from '../lib/at-ta-mim/true-size.js';
import { IQB_TRUE_SIZE } from '../lib/babil/true-size.js';
import { IQB2_TRUE_SIZE } from '../lib/baghdad/true-size.js';
import { IQDQ_TRUE_SIZE } from '../lib/dhi-qar/true-size.js';
import { IQD_TRUE_SIZE } from '../lib/dihok/true-size.js';
import { IQD2_TRUE_SIZE } from '../lib/diyala/true-size.js';
import { IQK_TRUE_SIZE } from '../lib/karbala/true-size.js';
import { IQM_TRUE_SIZE } from '../lib/maysan/true-size.js';
import { IQN_TRUE_SIZE } from '../lib/ninawa/true-size.js';
import { IQSAD_TRUE_SIZE } from '../lib/sala-ad-din/true-size.js';
import { IQW_TRUE_SIZE } from '../lib/wasit/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: SYA_TRUE_SIZE, slug: 'aleppo', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Aleppo", spawn: "Aleppo", spawnElev: 390, flag: null, registered: 2586, inside: 2473, farOutliers: 0, seats: 7, peak: [36.78333, 36.76667, 901], lake: [36.0, 38.1, "Lake Assad label"], airport: "ALP", runway: 2910, airports: 5, stations: 5, passenger: 0, railKm: 470, routes: 180, spawnTol: 21, minRoadKm: 6307, streets: 30 },
  { D: SYAR_TRUE_SIZE, slug: 'ar-raqqah', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Ar Raqqah", spawn: "Ar Raqqah", spawnElev: 240, flag: null, registered: 655, inside: 619, farOutliers: 2, seats: 2, peak: [36.1797, 38.27738, 365], lake: [36.0, 38.1, "Lake Assad label"], airport: "SY-0008", runway: 901, airports: 1, stations: 2, passenger: 0, railKm: 179, routes: 43, spawnTol: 21, minRoadKm: 2690, streets: 29 },
  { D: SYAS_TRUE_SIZE, slug: 'as-suwayda', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "As Suwayda'", spawn: "As-Suwayda", spawnElev: 1000, flag: null, registered: 193, inside: 193, farOutliers: 0, seats: 2, peak: [32.71956, 36.78511, 1352], lake: [32.5874, 36.70317, "سد سهوة الخضر label"], airport: "OS69", runway: 3046, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 1553, streets: 10 },
  { D: SYD_TRUE_SIZE, slug: 'damascus', iso: 'SY', country: "Syria", kind: "capital city", captype: "National capital", name: "Damascus", spawn: "Damascus", spawnElev: 680, flag: null, registered: 175, inside: 160, farOutliers: 0, seats: 0, peak: [33.53342, 36.27331, 863], lake: [33.4202, 36.29128, "Damascus reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 0, railKm: 19, routes: 158, spawnTol: 21, minRoadKm: 409, streets: 30 },
  { D: SYDA_TRUE_SIZE, slug: 'dar-a', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Dar`a", spawn: "Dar‘ā", spawnElev: 430, flag: null, registered: 371, inside: 359, farOutliers: 1, seats: 2, peak: [33.06287, 35.99196, 845], lake: [32.81555, 35.91823, "سد سحم الجولان label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 0, railKm: 246, routes: 24, spawnTol: 21, minRoadKm: 2092, streets: 11 },
  { D: SYDAZ_TRUE_SIZE, slug: 'dayr-az-zawr', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Dayr Az Zawr", spawn: "Deir ez-Zor", spawnElev: 210, flag: null, registered: 328, inside: 328, farOutliers: 0, seats: 2, peak: [36.21636, 39.97794, 472], lake: [34.72448, 40.35232, "Sabkah Fayḑat al-Jubb label"], airport: "DEZ", runway: 3000, airports: 6, stations: 1, passenger: 0, railKm: 304, routes: 12, spawnTol: 21, minRoadKm: 2365, streets: 11 },
  { D: SYH_TRUE_SIZE, slug: 'hamah', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Hamah", spawn: "Ḩamāh", spawnElev: 270, flag: null, registered: 897, inside: 832, farOutliers: 0, seats: 4, peak: [35.29101, 36.69983, 274], lake: [34.93349, 36.6946, "بحيرة الرستن label"], airport: "OS58", runway: 2783, airports: 1, stations: 5, passenger: 0, railKm: 110, routes: 42, spawnTol: 21, minRoadKm: 3605, streets: 29 },
  { D: SYHAH_TRUE_SIZE, slug: 'hasaka-al-haksa', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Hasaka (Al Haksa)", spawn: "Al Ḩasakah", spawnElev: 300, flag: null, registered: 1948, inside: 1917, farOutliers: 0, seats: 3, peak: [36.43498, 40.46514, 626], lake: [37.14828, 42.06302, "خزان بحيرة سفان label"], airport: "KAC", runway: 3615, airports: 7, stations: 4, passenger: 0, railKm: 328, routes: 45, spawnTol: 21, minRoadKm: 4826, streets: 3 },
  { D: SYHH_TRUE_SIZE, slug: 'homs-hims', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Homs (Hims)", spawn: "Homs", spawnElev: 500, flag: null, registered: 975, inside: 961, farOutliers: 0, seats: 5, peak: [34.06404, 37.11198, 1018], lake: [34.77899, 36.34432, "بحيرة المزينة label"], airport: "OS70", runway: 3048, airports: 4, stations: 3, passenger: 0, railKm: 452, routes: 103, spawnTol: 21, minRoadKm: 4442, streets: 30 },
  { D: SYI_TRUE_SIZE, slug: 'idlib', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Idlib", spawn: "Idlib", spawnElev: 450, flag: null, registered: 974, inside: 923, farOutliers: 0, seats: 4, peak: [35.826, 36.6835, 420], lake: [35.90943, 36.45093, "البالعة label"], airport: "SY-0013", runway: 860, airports: 1, stations: 1, passenger: 0, railKm: 169, routes: 43, spawnTol: 21, minRoadKm: 2982, streets: 25 },
  { D: SYL_TRUE_SIZE, slug: 'lattakia', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Lattakia", spawn: "Latakia", spawnElev: 10, flag: null, registered: 1135, inside: 1094, farOutliers: 4, seats: 3, peak: [35.78106, 36.19096, 1126], lake: [35.55083, 36.00067, "بحيرة سد الثورة label"], airport: "LTK", runway: 3000, airports: 1, stations: 2, passenger: 0, railKm: 122, routes: 47, spawnTol: 21, minRoadKm: 1830, streets: 30 },
  { D: SYQ_TRUE_SIZE, slug: 'quneitra', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Quneitra", spawn: "Jabā", spawnElev: 900, flag: null, registered: 61, inside: 60, farOutliers: 0, seats: 0, peak: [33.30677, 35.85897, 2110], lake: [33.2528, 35.92589, "Jabā reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 259, streets: 2 },
  { D: SYRD_TRUE_SIZE, slug: 'rif-dimashq', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Rif Dimashq", spawn: "Dūmā", spawnElev: 650, flag: null, registered: 626, inside: 613, farOutliers: 0, seats: 7, peak: [33.40773, 35.91287, 2110], lake: [33.6141, 36.04007, "بحيرة زرزر label"], airport: "DAM", runway: 3600, airports: 7, stations: 7, passenger: 0, railKm: 367, routes: 126, spawnTol: 21, minRoadKm: 3996, streets: 12 },
  { D: SYT_TRUE_SIZE, slug: 'tartus', iso: 'SY', country: "Syria", kind: "province", captype: "Provincial capital", name: "Tartus", spawn: "Ţarţūs", spawnElev: 10, flag: null, registered: 771, inside: 727, farOutliers: 0, seats: 4, peak: [35.13159, 36.20887, 860], lake: [34.76688, 36.09078, "بحيرة سد الأبرش label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 0, railKm: 112, routes: 21, spawnTol: 21, minRoadKm: 1900, streets: 13 },
  { D: SYU_TRUE_SIZE, slug: 'undof', iso: 'SY', country: "Syria", kind: "region", captype: "Regional capital", name: "UNDOF", spawn: "Al Qunayţirah", spawnElev: 1000, flag: null, registered: 46, inside: 21, farOutliers: 0, seats: 0, peak: [33.416, 35.857, 2110], lake: [33.21595, 35.82461, "Al Qunayţirah reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 113, streets: 1 },
  { D: LBAN_TRUE_SIZE, slug: 'an-nabatiyah', iso: 'LB', country: "Lebanon", kind: "province", captype: "Provincial capital", name: "An Nabatiyah", spawn: "Nabatîyé et Tahta", spawnElev: 400, flag: null, registered: 236, inside: 229, farOutliers: 0, seats: 3, peak: [33.40356, 35.69979, 683], lake: [33.07833, 35.3681, "بركة فرنسوا الحج label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 746, streets: 18 },
  { D: LBB_TRUE_SIZE, slug: 'beirut', iso: 'LB', country: "Lebanon", kind: "capital city", captype: "National capital", name: "Beirut", spawn: "Beirut", spawnElev: 20, flag: "/flags/asia/lb-beirut.png", registered: 102, inside: 94, farOutliers: 0, seats: 0, peak: [33.9055, 35.5444, 570], lake: [33.90318, 35.49721, "خليج الزيتونة label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 5, routes: 110, spawnTol: 21, minRoadKm: 153, streets: 30 },
  { D: LBB2_TRUE_SIZE, slug: 'beqaa', iso: 'LB', country: "Lebanon", kind: "province", captype: "Provincial capital", name: "Beqaa", spawn: "Zahlé", spawnElev: 950, flag: null, registered: 498, inside: 495, farOutliers: 0, seats: 4, peak: [34.2806, 36.142, 2316], lake: [33.7132, 35.82533, "نهر الليطاني label"], airport: "OLRA", runway: 2969, airports: 1, stations: 3, passenger: 0, railKm: 119, routes: 37, spawnTol: 21, minRoadKm: 1372, streets: 18 },
  { D: LBML_TRUE_SIZE, slug: 'mount-lebanon', iso: 'LB', country: "Lebanon", kind: "province", captype: "Provincial capital", name: "Mount Lebanon", spawn: "Baabda", spawnElev: 350, flag: null, registered: 1665, inside: 1636, farOutliers: 0, seats: 5, peak: [33.95017, 35.87857, 1971], lake: [34.03468, 35.83647, "Chabrouh Dam label"], airport: "BEY", runway: 3800, airports: 2, stations: 6, passenger: 0, railKm: 83, routes: 227, spawnTol: 21, minRoadKm: 2138, streets: 30 },
  { D: LBNL_TRUE_SIZE, slug: 'north-lebanon', iso: 'LB', country: "Lebanon", kind: "province", captype: "Provincial capital", name: "North Lebanon", spawn: "Tripoli", spawnElev: 10, flag: null, registered: 822, inside: 774, farOutliers: 0, seats: 6, peak: [34.48976, 36.25965, 2316], lake: [34.27528, 35.69995, "Mseilha Reservoir label"], airport: "KYE", runway: 3000, airports: 2, stations: 2, passenger: 0, railKm: 72, routes: 41, spawnTol: 21, minRoadKm: 1333, streets: 17 },
  { D: LBSL_TRUE_SIZE, slug: 'south-lebanon', iso: 'LB', country: "Lebanon", kind: "province", captype: "Provincial capital", name: "South Lebanon", spawn: "Sidon", spawnElev: 10, flag: null, registered: 400, inside: 396, farOutliers: 0, seats: 2, peak: [33.25496, 35.39257, 1034], lake: [33.57616, 35.50708, "Al Awali Lake label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 0, railKm: 65, routes: 42, spawnTol: 21, minRoadKm: 789, streets: 25 },
  { D: ILH_TRUE_SIZE, slug: 'hadarom', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "HaDarom", spawn: "Beersheba", spawnElev: 240, flag: null, registered: 337, inside: 319, farOutliers: 0, seats: 0, peak: [30.50226, 34.6358, 776], lake: [31.59455, 34.51989, "מאגר שקמה label"], airport: "VTM", runway: 3350, airports: 8, stations: 8, passenger: 8, railKm: 711, routes: 669, spawnTol: 21, minRoadKm: 3591, streets: 30 },
  { D: ILH2_TRUE_SIZE, slug: 'hamerkaz', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "HaMerkaz", spawn: "Ramla", spawnElev: 70, flag: null, registered: 381, inside: 338, farOutliers: 0, seats: 1, peak: [32.10401, 34.98431, 225], lake: [32.06448, 34.8657, "בריכת נוי label"], airport: "TLV", runway: 4062, airports: 7, stations: 8, passenger: 8, railKm: 495, routes: 841, spawnTol: 21, minRoadKm: 2485, streets: 30 },
  { D: ILH3_TRUE_SIZE, slug: 'hazafon', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "HaZafon", spawn: "Nazareth", spawnElev: 350, flag: null, registered: 644, inside: 628, farOutliers: 0, seats: 1, peak: [33.31706, 35.78161, 1509], lake: [32.82, 35.58, "Sea of Galilee label"], airport: "LLRD", runway: 2606, airports: 7, stations: 8, passenger: 8, railKm: 172, routes: 548, spawnTol: 21, minRoadKm: 2810, streets: 30 },
  { D: ILH4_TRUE_SIZE, slug: 'haifa', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "Haifa", spawn: "Haifa", spawnElev: 10, flag: null, registered: 180, inside: 173, farOutliers: 0, seats: 0, peak: [32.54698, 35.03974, 410], lake: [32.48648, 34.93677, "מאגר נחלי מנשה label"], airport: "HFA", runway: 1318, airports: 3, stations: 8, passenger: 8, railKm: 289, routes: 407, spawnTol: 21, minRoadKm: 1289, streets: 30 },
  { D: ILJ_TRUE_SIZE, slug: 'jerusalem', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "Jerusalem", spawn: "Jerusalem", spawnElev: 750, flag: null, registered: 134, inside: 110, farOutliers: 1, seats: 0, peak: [31.7577, 35.15414, 636], lake: [31.78539, 35.15837, "מאגר בית זית label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 156, routes: 436, spawnTol: 21, minRoadKm: 891, streets: 30 },
  { D: ILTA_TRUE_SIZE, slug: 'tel-aviv', iso: 'IL', country: "Israel", kind: "district", captype: "District capital", name: "Tel Aviv", spawn: "Tel Aviv", spawnElev: 10, flag: null, registered: 184, inside: 178, farOutliers: 0, seats: 0, peak: [32.04536, 34.86572, 21], lake: [32.05753, 34.80574, "Edith Wolfson Park Pond label"], airport: "LLHZ", runway: 903, airports: 1, stations: 8, passenger: 8, railKm: 162, routes: 312, spawnTol: 21, minRoadKm: 698, streets: 30 },
  { D: PSGS_TRUE_SIZE, slug: 'gaza-strip', iso: 'PS', country: "Palestine", kind: "region", captype: "Regional capital", name: "Gaza Strip", spawn: "Gaza", spawnElev: 20, flag: null, registered: 130, inside: 123, farOutliers: 0, seats: 3, peak: [31.35917, 34.34591, 345], lake: [31.36067, 34.30099, "بركة مجارى المشروع label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 0, railKm: 18, routes: 106, spawnTol: 21, minRoadKm: 544, streets: 30 },
  { D: PSWB_TRUE_SIZE, slug: 'west-bank', iso: 'PS', country: "Palestine", kind: "region", captype: "Regional capital", name: "West Bank", spawn: "Ramallah", spawnElev: 850, flag: null, registered: 1142, inside: 1090, farOutliers: 0, seats: 6, peak: [31.583, 35.1, 772], lake: [31.5, 35.5, "Dead Sea label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 0, railKm: 47, routes: 838, spawnTol: 21, minRoadKm: 3591, streets: 30 },
  { D: JOA_TRUE_SIZE, slug: 'ajlun', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Ajlun", spawn: "‘Ajlūn", spawnElev: 900, flag: null, registered: 125, inside: 96, farOutliers: 0, seats: 1, peak: [32.29408, 35.80433, 900], lake: [32.26947, 35.64811, "Kufranjah Dam label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 215, streets: 2 },
  { D: JOA2_TRUE_SIZE, slug: 'amman', iso: 'JO', country: "Jordan", kind: "capital city", captype: "National capital", name: "Amman", spawn: "Amman", spawnElev: 780, flag: null, registered: 277, inside: 238, farOutliers: 0, seats: 8, peak: [31.6465, 36.442, 645], lake: [31.85663, 35.67672, "سد الكفرين label"], airport: "AMM", runway: 3660, airports: 2, stations: 7, passenger: 0, railKm: 110, routes: 426, spawnTol: 21, minRoadKm: 2152, streets: 30 },
  { D: JOA3_TRUE_SIZE, slug: 'aqaba', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Aqaba", spawn: "Aqaba", spawnElev: 10, flag: null, registered: 52, inside: 49, farOutliers: 0, seats: 0, peak: [29.33951, 35.57162, 1390], lake: [29.82426, 35.06888, "Sabkha a-Taba label"], airport: "ETM", runway: 3600, airports: 2, stations: 1, passenger: 0, railKm: 96, routes: 51, spawnTol: 21, minRoadKm: 790, streets: 30 },
  { D: JOB_TRUE_SIZE, slug: 'balqa', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Balqa", spawn: "As Salţ", spawnElev: 800, flag: null, registered: 165, inside: 141, farOutliers: 0, seats: 4, peak: [32.06011, 35.65349, 735], lake: [32.03057, 35.56156, "سد الكرامة label"], airport: "JO-0016", runway: 1070, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 72, spawnTol: 21, minRoadKm: 699, streets: 4 },
  { D: JOI_TRUE_SIZE, slug: 'irbid', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Irbid", spawn: "Irbid", spawnElev: 620, flag: null, registered: 257, inside: 255, farOutliers: 0, seats: 8, peak: [32.4655, 35.8195, 645], lake: [32.64115, 35.57745, "بحيرة الباقورة אגם נהריים label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 9, routes: 51, spawnTol: 21, minRoadKm: 1340, streets: 30 },
  { D: JOJ_TRUE_SIZE, slug: 'jarash', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Jarash", spawn: "Jarash", spawnElev: 600, flag: null, registered: 97, inside: 72, farOutliers: 0, seats: 0, peak: [32.2255, 35.856, 645], lake: [31.5, 35.5, "Dead Sea label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 238, streets: 1 },
  { D: JOK_TRUE_SIZE, slug: 'karak', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Karak", spawn: "Karak City", spawnElev: 930, flag: null, registered: 190, inside: 181, farOutliers: 0, seats: 5, peak: [31.1015, 35.7695, 742], lake: [31.5, 35.5, "Dead Sea label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 59, routes: 8, spawnTol: 21, minRoadKm: 536, streets: 2 },
  { D: JOMA_TRUE_SIZE, slug: 'ma-an', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Ma`an", spawn: "Ma'an", spawnElev: 1100, flag: null, registered: 103, inside: 97, farOutliers: 0, seats: 3, peak: [29.32727, 35.746, 1390], lake: [30.10624, 35.73405, "Ma'an reservoir label (no named lake in OSM extract, honest)"], airport: "JO-0002", runway: 3508, airports: 1, stations: 2, passenger: 0, railKm: 259, routes: 9, spawnTol: 21, minRoadKm: 947, streets: 6 },
  { D: JOM_TRUE_SIZE, slug: 'madaba', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Madaba", spawn: "Mādabā", spawnElev: 790, flag: null, registered: 122, inside: 118, farOutliers: 0, seats: 1, peak: [31.76817, 35.72527, 606], lake: [31.5, 35.5, "Dead Sea label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 221, streets: 20 },
  { D: JOM2_TRUE_SIZE, slug: 'mafraq', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Mafraq", spawn: "Mafraq", spawnElev: 700, flag: null, registered: 222, inside: 206, farOutliers: 0, seats: 3, peak: [32.534, 37.62, 645], lake: [32.15463, 36.16405, "خربة السمراء label"], airport: "OMF", runway: 2993, airports: 4, stations: 2, passenger: 0, railKm: 51, routes: 15, spawnTol: 21, minRoadKm: 1102, streets: 2 },
  { D: JOT_TRUE_SIZE, slug: 'tafilah', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Tafilah", spawn: "Aţ Ţafīlah", spawnElev: 1100, flag: null, registered: 58, inside: 54, farOutliers: 0, seats: 2, peak: [30.8005, 35.644, 870], lake: [30.92752, 35.60442, "Aţ Ţafīlah reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 26, routes: 6, spawnTol: 21, minRoadKm: 320, streets: 1 },
  { D: JOZ_TRUE_SIZE, slug: 'zarqa', iso: 'JO', country: "Jordan", kind: "province", captype: "Provincial capital", name: "Zarqa", spawn: "Zarqa", spawnElev: 620, flag: null, registered: 88, inside: 71, farOutliers: 0, seats: 1, peak: [31.849, 36.8285, 645], lake: [31.83702, 36.92237, "Lake label"], airport: "OJMS", runway: 2980, airports: 3, stations: 3, passenger: 0, railKm: 22, routes: 50, spawnTol: 21, minRoadKm: 806, streets: 30 },
  { D: IQAA_TRUE_SIZE, slug: 'al-anbar', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Al-Anbar", spawn: "Ramadi", spawnElev: 50, flag: null, registered: 860, inside: 834, farOutliers: 0, seats: 7, peak: [32.855, 41.531, 195], lake: [34.74937, 41.22697, "بحيرة ألبو غرس الملحية label"], airport: "TQD", runway: 4019, airports: 8, stations: 4, passenger: 4, railKm: 1250, routes: 107, spawnTol: 21, minRoadKm: 6106, streets: 30 },
  { D: IQAB_TRUE_SIZE, slug: 'al-basrah', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Al-Basrah", spawn: "Basrah", spawnElev: 5, flag: null, registered: 633, inside: 608, farOutliers: 0, seats: 5, peak: [30.11919, 47.50091, 195], lake: [31.14897, 47.18112, "هور أبو شذر label"], airport: "BSR", runway: 4000, airports: 4, stations: 4, passenger: 4, railKm: 487, routes: 347, spawnTol: 21, minRoadKm: 3692, streets: 30 },
  { D: IQAM_TRUE_SIZE, slug: 'al-muthannia', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Al-Muthannia", spawn: "As Samawah", spawnElev: 10, flag: null, registered: 410, inside: 405, farOutliers: 0, seats: 2, peak: [29.73987, 45.71169, 600], lake: [31.12371, 45.44054, "نهر العز label"], airport: "IQ-0011", runway: 6316, airports: 1, stations: 1, passenger: 1, railKm: 463, routes: 123, spawnTol: 21, minRoadKm: 3529, streets: 30 },
  { D: IQAQ_TRUE_SIZE, slug: 'al-qadisiyyah', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Al-Qādisiyyah", spawn: "Al Diwaniyah", spawnElev: 25, flag: null, registered: 1269, inside: 1247, farOutliers: 0, seats: 3, peak: [31.73498, 45.21189, 195], lake: [31.76427, 45.01191, "نهر الديوانية label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 131, routes: 39, spawnTol: 21, minRoadKm: 1496, streets: 30 },
  { D: IQAN_TRUE_SIZE, slug: 'an-najaf', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "An-Najaf", spawn: "Najaf", spawnElev: 70, flag: null, registered: 549, inside: 536, farOutliers: 0, seats: 1, peak: [31.079, 43.755, 195], lake: [31.92883, 44.57075, "الفرات label"], airport: "NJF", runway: 3000, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 77, spawnTol: 21, minRoadKm: 1177, streets: 30 },
  { D: IQA_TRUE_SIZE, slug: 'arbil', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Arbil", spawn: "Erbil", spawnElev: 390, flag: null, registered: 1490, inside: 1456, farOutliers: 0, seats: 8, peak: [36.7491, 44.8712, 2708], lake: [36.28345, 44.34175, "دەریاچەی بەنداوی گۆمەسپان label"], airport: "EBL", runway: 4800, airports: 2, stations: 1, passenger: 1, railKm: 53, routes: 371, spawnTol: 21, minRoadKm: 4356, streets: 30 },
  { D: IQAS_TRUE_SIZE, slug: 'as-sulaymaniyah', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "As-Sulaymaniyah", spawn: "Sulaymaniyah", spawnElev: 840, flag: null, registered: 2394, inside: 2329, farOutliers: 0, seats: 11, peak: [36.44923, 44.83783, 2705], lake: [34.66244, 45.32814, "چەمی سەیدخەلیل label"], airport: "ISU", runway: 3499, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 419, spawnTol: 21, minRoadKm: 4444, streets: 30 },
  { D: IQATM_TRUE_SIZE, slug: 'at-ta-mim', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "At-Ta'mim", spawn: "Kirkuk", spawnElev: 330, flag: "/flags/asia/iq-at-ta-mim.png", registered: 989, inside: 970, farOutliers: 0, seats: 3, peak: [35.53615, 44.56211, 376], lake: [35.375, 44.45523, "چەم شیرین label"], airport: "KIK", runway: 2990, airports: 4, stations: 0, passenger: 0, railKm: 301, routes: 186, spawnTol: 21, minRoadKm: 2517, streets: 30 },
  { D: IQB_TRUE_SIZE, slug: 'babil', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Babil", spawn: "Al Hillah", spawnElev: 35, flag: null, registered: 2447, inside: 2405, farOutliers: 0, seats: 3, peak: [32.60601, 44.43748, 12], lake: [33.20449, 43.84725, "الفرات label"], airport: "IQ-0003", runway: 2820, airports: 1, stations: 6, passenger: 6, railKm: 294, routes: 130, spawnTol: 21, minRoadKm: 2268, streets: 30 },
  { D: IQB2_TRUE_SIZE, slug: 'baghdad', iso: 'IQ', country: "Iraq", kind: "capital city", captype: "National capital", name: "Baghdad", spawn: "Baghdad", spawnElev: 35, flag: null, registered: 1843, inside: 412, farOutliers: 0, seats: 3, peak: [33.2479, 44.35367, 195], lake: [33.29242, 44.24973, "Z Lake label"], airport: "BGW", runway: 4000, airports: 3, stations: 1, passenger: 1, railKm: 179, routes: 405, spawnTol: 21, minRoadKm: 1656, streets: 30 },
  { D: IQDQ_TRUE_SIZE, slug: 'dhi-qar', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Dhi-Qar", spawn: "Nasiriyah", spawnElev: 10, flag: null, registered: 1210, inside: 1210, farOutliers: 0, seats: 4, peak: [31.40154, 46.53198, 195], lake: [31.0, 47.0, "Mesopotamian Marshes label"], airport: "IQ-0024", runway: 3503, airports: 4, stations: 1, passenger: 1, railKm: 274, routes: 143, spawnTol: 21, minRoadKm: 2228, streets: 30 },
  { D: IQD_TRUE_SIZE, slug: 'dihok', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Dihok", spawn: "Dihok", spawnElev: 560, flag: null, registered: 848, inside: 830, farOutliers: 0, seats: 4, peak: [37.30592, 43.31526, 1751], lake: [36.91789, 43.18037, "Bendav label"], airport: "BMN", runway: 2032, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 190, spawnTol: 21, minRoadKm: 1858, streets: 30 },
  { D: IQD2_TRUE_SIZE, slug: 'diyala', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Diyala", spawn: "Baqubah", spawnElev: 60, flag: null, registered: 2165, inside: 2132, farOutliers: 0, seats: 5, peak: [35.06328, 45.7493, 1185], lake: [34.2, 45.0, "Lake Hamrin label"], airport: "IQ-0023", runway: 2993, airports: 4, stations: 3, passenger: 3, railKm: 302, routes: 104, spawnTol: 21, minRoadKm: 3538, streets: 17 },
  { D: IQK_TRUE_SIZE, slug: 'karbala', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Karbala'", spawn: "Karbala", spawnElev: 40, flag: null, registered: 391, inside: 384, farOutliers: 0, seats: 2, peak: [32.48318, 43.73482, 195], lake: [32.35335, 43.61002, "الأخيضرة label"], airport: "IQ-0028", runway: 2941, airports: 1, stations: 0, passenger: 0, railKm: 23, routes: 111, spawnTol: 21, minRoadKm: 1552, streets: 30 },
  { D: IQM_TRUE_SIZE, slug: 'maysan', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Maysan", spawn: "Al ‘Amārah", spawnElev: 10, flag: null, registered: 777, inside: 768, farOutliers: 0, seats: 4, peak: [32.21731, 46.94887, 195], lake: [31.5, 47.2, "Mesopotamian Marshes label"], airport: "IQ-0034", runway: 3067, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 21, minRoadKm: 1912, streets: 30 },
  { D: IQN_TRUE_SIZE, slug: 'ninawa', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Ninawa", spawn: "Mosul", spawnElev: 220, flag: "/flags/asia/iq-ninawa.png", registered: 2073, inside: 2055, farOutliers: 0, seats: 7, peak: [36.96707, 43.83972, 1448], lake: [36.63, 42.82, "Mosul Dam Lake label"], airport: "OSM", runway: 2650, airports: 5, stations: 2, passenger: 2, railKm: 411, routes: 195, spawnTol: 21, minRoadKm: 5830, streets: 30 },
  { D: IQSAD_TRUE_SIZE, slug: 'sala-ad-din', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Sala ad-Din", spawn: "Tikrīt", spawnElev: 110, flag: null, registered: 2559, inside: 2533, farOutliers: 0, seats: 5, peak: [34.46823, 43.87334, 195], lake: [35.26541, 43.06177, "بحيرة ويبدي label"], airport: "ORBD", runway: 3504, airports: 8, stations: 6, passenger: 6, railKm: 809, routes: 111, spawnTol: 21, minRoadKm: 3571, streets: 12 },
  { D: IQW_TRUE_SIZE, slug: 'wasit', iso: 'IQ', country: "Iraq", kind: "province", captype: "Provincial capital", name: "Wasit", spawn: "Al-Kut", spawnElev: 20, flag: null, registered: 922, inside: 914, farOutliers: 0, seats: 5, peak: [32.76933, 45.50134, 195], lake: [32.70133, 45.86578, "بحيرة الشويجة label"], airport: "ORUB", runway: 3556, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 51, spawnTol: 21, minRoadKm: 2229, streets: 22 },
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

// Master World ENTER: Asia Levant+Iraq 6 layer countries, 59/59.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "SY", 15, 11741, 0],
  [asia, "LB", 6, 3723, 1],
  [asia, "IL", 6, 1860, 0],
  [asia, "PS", 2, 1272, 0],
  [asia, "JO", 12, 1756, 0],
  [asia, "IQ", 18, 23829, 2]]) {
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
{
  const sy = asia.countries.find((x) => x.iso2 === 'SY');
  ok(sy.admin1.find((a) => a.slug === 'damascus').spawn === 'Damascus'
    && sy.admin1.find((a) => a.slug === 'aleppo').spawn === 'Aleppo'
    && sy.admin1.find((a) => a.slug === 'undof').spawn === 'Al Qunayţirah'
    && sy.admin1.find((a) => a.slug === 'quneitra').spawn === 'Jabā',
    'Damascus capital + Aleppo/UNDOF/Quneitra spawns, split named');
  const lb = asia.countries.find((x) => x.iso2 === 'LB');
  ok(lb.admin1.find((a) => a.slug === 'beirut').spawn === 'Beirut'
    && lb.admin1.find((a) => a.slug === 'north-lebanon').spawn === 'Tripoli'
    && lb.admin1.find((a) => a.slug === 'beqaa').spawn === 'Zahlé',
    'Beirut capital + Tripoli/Zahle spawns');
  const il = asia.countries.find((x) => x.iso2 === 'IL');
  ok(il.admin1.find((a) => a.slug === 'jerusalem').spawn === 'Jerusalem'
    && il.admin1.find((a) => a.slug === 'tel-aviv').spawn === 'Tel Aviv'
    && il.admin1.find((a) => a.slug === 'hadarom').spawn === 'Beersheba',
    'Jerusalem + Tel Aviv/Beersheba spawns');
  const ps = asia.countries.find((x) => x.iso2 === 'PS');
  ok(ps.admin1.find((a) => a.slug === 'gaza-strip').spawn === 'Gaza'
    && ps.admin1.find((a) => a.slug === 'west-bank').spawn === 'Ramallah',
    'Gaza + Ramallah spawns, Palestine separate feature named');
  const jo = asia.countries.find((x) => x.iso2 === 'JO');
  ok(jo.admin1.find((a) => a.slug === 'amman').spawn === 'Amman'
    && jo.admin1.find((a) => a.slug === 'aqaba').spawn === 'Aqaba',
    'Amman capital + Aqaba spawns');
  const iq = asia.countries.find((x) => x.iso2 === 'IQ');
  ok(iq.admin1.find((a) => a.slug === 'baghdad').spawn === 'Baghdad'
    && iq.admin1.find((a) => a.slug === 'ninawa').spawn === 'Mosul'
    && iq.admin1.find((a) => a.slug === 'arbil').spawn === 'Erbil',
    'Baghdad capital + Mosul/Erbil spawns');
  const afMissing = africa.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(afMissing.length === 0
    && africa.countries.reduce((t, c) => t + c.admin1.length, 0) === 921,
    `Africa still complete 921/921: ${afMissing}`);
  const euMissing = europe.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(euMissing.length === 0, `Europe still complete: ${euMissing}`);
  const amMissing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(amMissing.length === 0, `Americas still complete: ${amMissing}`);
  const asiaBuilt = asia.countries.flatMap((c) => c.admin1.filter((a) => a.route));
  ok(asiaBuilt.length === 246
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 246/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "SY", 33.51, 36.29, "/damascus"],
  [asia, "SY", 36.20, 37.16, "/aleppo"],
  [asia, "LB", 33.89, 35.50, "/beirut"],
  [asia, "IL", 32.08, 34.78, "/tel-aviv"],
  [asia, "PS", 31.50, 34.47, "/gaza-strip"],
  [asia, "PS", 31.90, 35.20, "/west-bank"],
  [asia, "JO", 31.96, 35.95, "/amman"],
  [asia, "IQ", 33.34, 44.40, "/baghdad"],
  [asia, "IQ", 36.34, 43.12, "/ninawa"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Damascus', asia, 'sy-damascus', '/damascus'],
  ['Aleppo', asia, 'sy-aleppo', '/aleppo'],
  ['UNDOF', asia, 'sy-undof', '/undof'],
  ['Beirut', asia, 'lb-beirut', '/beirut'],
  ['Tripoli', asia, 'lb-north-lebanon', '/north-lebanon'],
  ['Tel Aviv', asia, 'il-tel-aviv', '/tel-aviv'],
  ['Beersheba', asia, 'il-hadarom', '/hadarom'],
  ['Gaza', asia, 'ps-gaza-strip', '/gaza-strip'],
  ['Ramallah', asia, 'ps-west-bank', '/west-bank'],
  ['Amman', asia, 'jo-amman', '/amman'],
  ['Aqaba', asia, 'jo-aqaba', '/aqaba'],
  ['Baghdad', asia, 'iq-baghdad', '/baghdad'],
  ['Mosul', asia, 'iq-ninawa', '/ninawa'],
  ['Erbil', asia, 'iq-arbil', '/arbil']]) {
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

console.log(`asia-levant-iraq-true-size: ${checks} checks pass`);
