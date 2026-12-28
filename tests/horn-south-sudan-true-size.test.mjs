// tests/horn-south-sudan-true-size.test.mjs —
// Master World Ethiopia11+Eritrea6+Djibouti6+
// Somalia13+Somaliland1+SouthSudan10=47
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): ET older
// 11-state map (Sidama/South West/Central/
// South Ethiopia 2020-2023 missing named),
// SO bari-somalia route collision named, SOL
// register 683 rows under Somalia admin1
// names (Awdal/Sanaag/Sool/Togdheer/Woqooyi
// Galbeed) named, true-size Layers 0-10 +
// Airports + register; GeoNames 22,405
// places plotted (ET 11,115 ER 1,367 DJ 70
// SO 3,829 SOL 683 SS 5,341), direct where
// names match, split/blank outline, spawn
// forced. OSM roads/rail/water/peaks/
// protected/runways, OurAirports outline
// wins, operating passenger rail Ethiopia-
// Djibouti standard gauge + Addis light rail,
// Eritrean heritage line labelled; none in
// Somalia/Somaliland/South Sudan.
// Flags 22/47.
import assert from 'node:assert';
import fs from 'node:fs';
import { ETAA_TRUE_SIZE } from '../lib/addis-ababa/true-size.js';
import { ETA_TRUE_SIZE } from '../lib/afar/true-size.js';
import { ETA2_TRUE_SIZE } from '../lib/amhara/true-size.js';
import { ETBG_TRUE_SIZE } from '../lib/benshangul-gumaz/true-size.js';
import { ETDD_TRUE_SIZE } from '../lib/dire-dawa/true-size.js';
import { ETGP_TRUE_SIZE } from '../lib/gambela-peoples/true-size.js';
import { ETHP_TRUE_SIZE } from '../lib/harari-people/true-size.js';
import { ETO_TRUE_SIZE } from '../lib/oromiya/true-size.js';
import { ETS_TRUE_SIZE } from '../lib/somali/true-size.js';
import { ETSNN_TRUE_SIZE } from '../lib/southern-nations-nationalities-and-peoples/true-size.js';
import { ETT_TRUE_SIZE } from '../lib/tigray/true-size.js';
import { ERA_TRUE_SIZE } from '../lib/anseba/true-size.js';
import { ERD_TRUE_SIZE } from '../lib/debub/true-size.js';
import { ERDKB_TRUE_SIZE } from '../lib/debubawi-keyih-bahri/true-size.js';
import { ERGB_TRUE_SIZE } from '../lib/gash-barka/true-size.js';
import { ERM_TRUE_SIZE } from '../lib/maekel/true-size.js';
import { ERSKB_TRUE_SIZE } from '../lib/semenawi-keyih-bahri/true-size.js';
import { DJAS_TRUE_SIZE } from '../lib/ali-sabieh/true-size.js';
import { DJA_TRUE_SIZE } from '../lib/arta/true-size.js';
import { DJD_TRUE_SIZE } from '../lib/dikhil/true-size.js';
import { DJD2_TRUE_SIZE } from '../lib/djibouti/true-size.js';
import { DJO_TRUE_SIZE } from '../lib/obock/true-size.js';
import { DJT_TRUE_SIZE } from '../lib/tadjourah/true-size.js';
import { SOB_TRUE_SIZE } from '../lib/bakool/true-size.js';
import { SOB2_TRUE_SIZE } from '../lib/banaadir/true-size.js';
import { SOBS_TRUE_SIZE } from '../lib/bari-somalia/true-size.js';
import { SOB3_TRUE_SIZE } from '../lib/bay/true-size.js';
import { SOG_TRUE_SIZE } from '../lib/galguduud/true-size.js';
import { SOG2_TRUE_SIZE } from '../lib/gedo/true-size.js';
import { SOH_TRUE_SIZE } from '../lib/hiiraan/true-size.js';
import { SOJD_TRUE_SIZE } from '../lib/jubbada-dhexe/true-size.js';
import { SOJH_TRUE_SIZE } from '../lib/jubbada-hoose/true-size.js';
import { SOM_TRUE_SIZE } from '../lib/mudug/true-size.js';
import { SON_TRUE_SIZE } from '../lib/nugaal/true-size.js';
import { SOSD_TRUE_SIZE } from '../lib/shabeellaha-dhexe/true-size.js';
import { SOSH_TRUE_SIZE } from '../lib/shabeellaha-hoose/true-size.js';
import { SOLS_TRUE_SIZE } from '../lib/somaliland/true-size.js';
import { SSCE_TRUE_SIZE } from '../lib/central-equatoria/true-size.js';
import { SSEE_TRUE_SIZE } from '../lib/eastern-equatoria/true-size.js';
import { SSJ_TRUE_SIZE } from '../lib/jonglei/true-size.js';
import { SSL_TRUE_SIZE } from '../lib/lakes/true-size.js';
import { SSNBE_TRUE_SIZE } from '../lib/northern-bahr-el-ghazal/true-size.js';
import { SSU_TRUE_SIZE } from '../lib/unity/true-size.js';
import { SSUN_TRUE_SIZE } from '../lib/upper-nile/true-size.js';
import { SSW_TRUE_SIZE } from '../lib/warrap/true-size.js';
import { SSWBE_TRUE_SIZE } from '../lib/western-bahr-el-ghazal/true-size.js';
import { SSWE_TRUE_SIZE } from '../lib/western-equatoria/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: ETAA_TRUE_SIZE, slug: 'addis-ababa', iso: 'ET', country: "Ethiopia", kind: "chartered city", captype: "City capital", name: "Addis Ababa", spawn: "Addis Ababa", spawnElev: 2355, flag: "/flags/africa/et-addis-ababa.png", registered: 32, inside: 30, farOutliers: 0, seats: 0, peak: [9.0882, 38.7562, 2400], lake: [9.02497, 38.65689, "Addis Ababa reservoir label (no named lake in OSM extract, honest)"], airport: "ADD", runway: 3800, airports: 2, stations: 1, passenger: 1, railKm: 104, routes: 221, spawnTol: 21, minRoadKm: 1116, streets: 30 },
  { D: ETA_TRUE_SIZE, slug: 'afar', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Afar", spawn: "Samara", spawnElev: 430, flag: "/flags/africa/et-afar.png", registered: 247, inside: 240, farOutliers: 0, seats: 0, peak: [10.08423, 40.70289, 1609], lake: [11.17, 42.0, "Lake Abbe label"], airport: "SZE", runway: 2500, airports: 1, stations: 2, passenger: 2, railKm: 201, routes: 17, spawnTol: 21, minRoadKm: 2384, streets: 6 },
  { D: ETA2_TRUE_SIZE, slug: 'amhara', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Amhara", spawn: "Bahir Dar", spawnElev: 1820, flag: "/flags/africa/et-amhara.png", registered: 2587, inside: 2560, farOutliers: 0, seats: 0, peak: [13.235, 38.37, 3412], lake: [11.34949, 39.70198, "Lake Haiq label"], airport: "BJR", runway: 3000, airports: 7, stations: 4, passenger: 4, railKm: 281, routes: 92, spawnTol: 21, minRoadKm: 13813, streets: 15 },
  { D: ETBG_TRUE_SIZE, slug: 'benshangul-gumaz', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Benshangul-Gumaz", spawn: "Āsosa", spawnElev: 1570, flag: "/flags/africa/et-benshangul-gumaz.png", registered: 134, inside: 120, farOutliers: 7, seats: 0, peak: [10.967, 35.583, 1601], lake: [11.17038, 35.04515, "emergency spillway label"], airport: "ASO", runway: 2505, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 2349, streets: 3 },
  { D: ETDD_TRUE_SIZE, slug: 'dire-dawa', iso: 'ET', country: "Ethiopia", kind: "chartered city", captype: "City capital", name: "Dire Dawa", spawn: "Dire Dawa", spawnElev: 1276, flag: "/flags/africa/et-dire-dawa.png", registered: 56, inside: 51, farOutliers: 0, seats: 0, peak: [9.65, 41.85, 1200], lake: [9.50306, 41.86611, "Dire Dawa reservoir label (no named lake in OSM extract, honest)"], airport: "DIR", runway: 2679, airports: 1, stations: 1, passenger: 1, railKm: 48, routes: 27, spawnTol: 21, minRoadKm: 207, streets: 26 },
  { D: ETGP_TRUE_SIZE, slug: 'gambela-peoples', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Gambela Peoples", spawn: "Gambēla", spawnElev: 526, flag: "/flags/africa/et-gambela-peoples.png", registered: 189, inside: 179, farOutliers: 1, seats: 0, peak: [7.9, 34.8, 675], lake: [7.85886, 34.53429, "Abobo Dam label"], airport: "GMB", runway: 2514, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 849, streets: 2 },
  { D: ETHP_TRUE_SIZE, slug: 'harari-people', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Harari People", spawn: "Harar", spawnElev: 1885, flag: "/flags/africa/et-harari-people.png", registered: 31, inside: 26, farOutliers: 2, seats: 0, peak: [9.31879, 42.14151, 1575], lake: [9.22387, 42.11815, "Harar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 154, streets: 19 },
  { D: ETO_TRUE_SIZE, slug: 'oromiya', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Oromiya", spawn: "Nazrēt", spawnElev: 1712, flag: "/flags/africa/et-oromiya.png", registered: 4632, inside: 4449, farOutliers: 0, seats: 0, peak: [6.82642, 39.81901, 3283], lake: [4.6, 36.6, "Lake Turkana label"], airport: "JIM", runway: 3120, airports: 8, stations: 7, passenger: 7, railKm: 632, routes: 143, spawnTol: 21, minRoadKm: 26422, streets: 30 },
  { D: ETS_TRUE_SIZE, slug: 'somali', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Somali", spawn: "Jijiga", spawnElev: 1609, flag: "/flags/africa/et-somali.png", registered: 977, inside: 951, farOutliers: 0, seats: 0, peak: [9.0, 43.0, 1350], lake: [10.87101, 41.92002, "K'Ak'Le Hayk' label"], airport: "JIJ", runway: 2500, airports: 8, stations: 0, passenger: 0, railKm: 658, routes: 19, spawnTol: 21, minRoadKm: 4336, streets: 3 },
  { D: ETSNN_TRUE_SIZE, slug: 'southern-nations-nationalities-and-peoples', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Southern Nations, Nationalities and Peoples", spawn: "Awasa", spawnElev: 1708, flag: "/flags/africa/et-southern-nations-nationalities-and-peoples.png", registered: 900, inside: 884, farOutliers: 0, seats: 3, peak: [6.0, 37.65, 3150], lake: [4.7, 36.8, "Lake Turkana label"], airport: "AWA", runway: 3000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 108, spawnTol: 21, minRoadKm: 10930, streets: 3 },
  { D: ETT_TRUE_SIZE, slug: 'tigray', iso: 'ET', country: "Ethiopia", kind: "regional state", captype: "Regional capital", name: "Tigray", spawn: "Mek'ele", spawnElev: 2084, flag: "/flags/africa/et-tigray.png", registered: 1330, inside: 1312, farOutliers: 0, seats: 0, peak: [13.57265, 39.29678, 2974], lake: [14.30755, 36.68476, "Setit ፈለግ ሰቲት ننهر ستيت label"], airport: "MQX", runway: 3600, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 5157, streets: 9 },
  { D: ERA_TRUE_SIZE, slug: 'anseba', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Anseba", spawn: "Keren", spawnElev: 1390, flag: null, registered: 95, inside: 91, farOutliers: 0, seats: 0, peak: [15.74242, 38.72386, 1961], lake: [17.31426, 37.51197, "Ambakta / አመባከታ/ أمباكتا label"], airport: "HHKT", runway: 1505, airports: 2, stations: 1, passenger: 1, railKm: 33, routes: 6, spawnTol: 21, minRoadKm: 424, streets: 9 },
  { D: ERD_TRUE_SIZE, slug: 'debub', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Debub", spawn: "Mendefera", spawnElev: 1972, flag: null, registered: 515, inside: 453, farOutliers: 31, seats: 1, peak: [14.75698, 39.5234, 2264], lake: [15.02215, 38.88413, "Gergera Lake label"], airport: "HHGU", runway: 2096, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 603, streets: 2 },
  { D: ERDKB_TRUE_SIZE, slug: 'debubawi-keyih-bahri', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Debubawi Keyih Bahri", spawn: "Assab", spawnElev: 16, flag: null, registered: 115, inside: 94, farOutliers: 6, seats: 0, peak: [13.57944, 41.80883, 1219], lake: [13.2, 42.8, "Red Sea label"], airport: "ASA", runway: 3515, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 523, streets: 4 },
  { D: ERGB_TRUE_SIZE, slug: 'gash-barka', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Gash Barka", spawn: "Barentu", spawnElev: 1026, flag: null, registered: 243, inside: 208, farOutliers: 0, seats: 0, peak: [14.99221, 37.49332, 1125], lake: [14.35968, 36.6397, "Bademit Reservoir خزان بادميت label"], airport: "TES", runway: 2261, airports: 4, stations: 1, passenger: 1, railKm: 106, routes: 11, spawnTol: 21, minRoadKm: 1507, streets: 9 },
  { D: ERM_TRUE_SIZE, slug: 'maekel', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Maekel", spawn: "Asmara", spawnElev: 2325, flag: null, registered: 102, inside: 87, farOutliers: 0, seats: 0, peak: [15.31154, 38.93793, 1800], lake: [15.42256, 38.91991, "Beleza lake بحيرة بلزا label"], airport: "ASM", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 32, routes: 41, spawnTol: 21, minRoadKm: 326, streets: 30 },
  { D: ERSKB_TRUE_SIZE, slug: 'semenawi-keyih-bahri', iso: 'ER', country: "Eritrea", kind: "region", captype: "Regional capital", name: "Semenawi Keyih Bahri", spawn: "Massawa", spawnElev: 63, flag: null, registered: 297, inside: 192, farOutliers: 0, seats: 0, peak: [14.88105, 39.61458, 1988], lake: [15.8, 39.6, "Red Sea label"], airport: "MSW", runway: 3500, airports: 8, stations: 1, passenger: 1, railKm: 123, routes: 6, spawnTol: 21, minRoadKm: 1018, streets: 6 },
  { D: DJAS_TRUE_SIZE, slug: 'ali-sabieh', iso: 'DJ', country: "Djibouti", kind: "region", captype: "Regional capital", name: "Ali Sabieh", spawn: "Ali Sabih", spawnElev: 720, flag: null, registered: 14, inside: 12, farOutliers: 0, seats: 0, peak: [11.05737, 42.75012, 964], lake: [11.24583, 42.7125, "Ali Sabih reservoir label (no named lake in OSM extract, honest)"], airport: "AII", runway: 1011, airports: 1, stations: 1, passenger: 1, railKm: 160, routes: 4, spawnTol: 21, minRoadKm: 186, streets: 7 },
  { D: DJA_TRUE_SIZE, slug: 'arta', iso: 'DJ', country: "Djibouti", kind: "region", captype: "Regional capital", name: "Arta", spawn: "Arta", spawnElev: 755, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [11.45441, 42.83707, 675], lake: [11.55, 43.0, "Gulf of Tadjourah label"], airport: "HDCH", runway: 2376, airports: 1, stations: 0, passenger: 0, railKm: 34, routes: 11, spawnTol: 21, minRoadKm: 137, streets: 7 },
  { D: DJD_TRUE_SIZE, slug: 'dikhil', iso: 'DJ', country: "Djibouti", kind: "region", captype: "Regional capital", name: "Dikhil", spawn: "Dikhil", spawnElev: 500, flag: null, registered: 13, inside: 10, farOutliers: 0, seats: 0, peak: [10.98876, 42.22729, 675], lake: [11.17, 42.0, "Lake Abbe label"], airport: "HDDK", runway: 1759, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 188, streets: 2 },
  { D: DJD2_TRUE_SIZE, slug: 'djibouti', iso: 'DJ', country: "Djibouti", kind: "capital city", captype: "National capital", name: "Djibouti", spawn: "Djibouti", spawnElev: 10, flag: null, registered: 11, inside: 8, farOutliers: 0, seats: 0, peak: [11.53584, 43.07803, 90], lake: [11.56699, 43.12781, "Oued d'Ambouli وادي أمبولي label"], airport: "JIB", runway: 3150, airports: 1, stations: 2, passenger: 2, railKm: 31, routes: 26, spawnTol: 21, minRoadKm: 123, streets: 30 },
  { D: DJO_TRUE_SIZE, slug: 'obock', iso: 'DJ', country: "Djibouti", kind: "region", captype: "Regional capital", name: "Obock", spawn: "Obock", spawnElev: 32, flag: null, registered: 15, inside: 14, farOutliers: 0, seats: 0, peak: [12.11417, 42.89498, 675], lake: [12.2, 43.4, "Gulf of Aden label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 172, streets: 3 },
  { D: DJT_TRUE_SIZE, slug: 'tadjourah', iso: 'DJ', country: "Djibouti", kind: "region", captype: "Regional capital", name: "Tadjourah", spawn: "Tadjoura", spawnElev: 10, flag: null, registered: 16, inside: 15, farOutliers: 0, seats: 0, peak: [12.467, 42.4, 1521], lake: [11.92407, 42.30952, "Harrâlol label"], airport: "HDAG", runway: 1303, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 303, streets: 4 },
  { D: SOB_TRUE_SIZE, slug: 'bakool', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Bakool", spawn: "Xuddur", spawnElev: 460, flag: null, registered: 136, inside: 136, farOutliers: 0, seats: 0, peak: [4.0, 43.8, 450], lake: [4.21364, 43.16171, "Gurubooy label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 767, streets: 3 },
  { D: SOB2_TRUE_SIZE, slug: 'banaadir', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Banaadir", spawn: "Mogadishu", spawnElev: 9, flag: null, registered: 7, inside: 5, farOutliers: 0, seats: 0, peak: [2.15944, 45.40306, 20], lake: [1.94711, 45.34375, "Mogadishu reservoir label (no named lake in OSM extract, honest)"], airport: "MGQ", runway: 3184, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 49, spawnTol: 21, minRoadKm: 211, streets: 30 },
  { D: SOBS_TRUE_SIZE, slug: 'bari-somalia', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Bari", spawn: "Bosaso", spawnElev: 10, flag: null, registered: 261, inside: 249, farOutliers: 0, seats: 1, peak: [10.5, 49.5, 1125], lake: [11.14521, 51.13427, "Xoor Binna label"], airport: "BSA", runway: 2400, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 1013, streets: 2 },
  { D: SOB3_TRUE_SIZE, slug: 'bay', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Bay", spawn: "Baidoa", spawnElev: 460, flag: null, registered: 956, inside: 955, farOutliers: 0, seats: 1, peak: [2.36, 42.95425, 473], lake: [2.96398, 43.17227, "Garas label"], airport: "BIB", runway: 6089, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 1889, streets: 6 },
  { D: SOG_TRUE_SIZE, slug: 'galguduud', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Galguduud", spawn: "Dhuusamarreeb", spawnElev: 280, flag: null, registered: 127, inside: 124, farOutliers: 0, seats: 1, peak: [5.49249, 46.52367, 300], lake: [4.96192, 46.92144, "Gal Garas label"], airport: "HCDM", runway: 2899, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 823, streets: 4 },
  { D: SOG2_TRUE_SIZE, slug: 'gedo', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Gedo", spawn: "Garbahaarrey", spawnElev: 550, flag: null, registered: 253, inside: 253, farOutliers: 0, seats: 1, peak: [2.76749, 41.87115, 681], lake: [2.86778, 41.46003, "Dhas label"], airport: "SO-0019", runway: 1684, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 1517, streets: 4 },
  { D: SOH_TRUE_SIZE, slug: 'hiiraan', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Hiiraan", spawn: "Beledweyne", spawnElev: 170, flag: null, registered: 182, inside: 181, farOutliers: 0, seats: 0, peak: [4.3, 45.2, 300], lake: [5.21039, 45.62291, "Dogobley label"], airport: "BLW", runway: 2200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 1562, streets: 4 },
  { D: SOJD_TRUE_SIZE, slug: 'jubbada-dhexe', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Jubbada Dhexe", spawn: "Bu’aale", spawnElev: 90, flag: null, registered: 283, inside: 283, farOutliers: 0, seats: 0, peak: [1.31459, 42.47285, 225], lake: [1.62131, 41.55461, "Ganaafta label"], airport: "SO-0018", runway: 904, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 528, streets: 1 },
  { D: SOJH_TRUE_SIZE, slug: 'jubbada-hoose', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Jubbada Hoose", spawn: "Kismayo", spawnElev: 10, flag: null, registered: 345, inside: 327, farOutliers: 0, seats: 0, peak: [0.2, 42.0, 225], lake: [0.05859, 42.90426, "Dry Lake Salt Bed label"], airport: "KMU", runway: 3700, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 950, streets: 4 },
  { D: SOM_TRUE_SIZE, slug: 'mudug', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Mudug", spawn: "Gaalkacyo", spawnElev: 290, flag: null, registered: 153, inside: 147, farOutliers: 0, seats: 1, peak: [6.5, 47.5, 375], lake: [6.46802, 48.689, "Taalloole label"], airport: "GLK", runway: 3005, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 1101, streets: 6 },
  { D: SON_TRUE_SIZE, slug: 'nugaal', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Nugaal", spawn: "Garoowe", spawnElev: 460, flag: null, registered: 58, inside: 53, farOutliers: 2, seats: 0, peak: [8.37428, 48.71319, 900], lake: [7.96196, 49.63903, "Godob Garasle label"], airport: "GGR", runway: 2000, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 748, streets: 6 },
  { D: SOSD_TRUE_SIZE, slug: 'shabeellaha-dhexe', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Shabeellaha Dhexe", spawn: "Jawhar", spawnElev: 100, flag: null, registered: 284, inside: 279, farOutliers: 0, seats: 0, peak: [2.8, 46.0, 225], lake: [2.87971, 45.78949, "Goomey label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 4, routes: 21, spawnTol: 21, minRoadKm: 850, streets: 4 },
  { D: SOSH_TRUE_SIZE, slug: 'shabeellaha-hoose', iso: 'SO', country: "Somalia", kind: "region", captype: "Regional capital", name: "Shabeellaha Hoose", spawn: "Marka", spawnElev: 10, flag: null, registered: 784, inside: 772, farOutliers: 0, seats: 2, peak: [1.84171, 44.3652, 225], lake: [2.32177, 44.70649, "Dugul Galool label"], airport: "SO-0001", runway: 1931, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 1411, streets: 3 },
  { D: SOLS_TRUE_SIZE, slug: 'somaliland', iso: 'SOL', country: "Somaliland", kind: "region", captype: "Regional capital", name: "Somaliland", spawn: "Hargeysa", spawnElev: 1334, flag: "/flags/africa/sol-somaliland.png", registered: 683, inside: 675, farOutliers: 1, seats: 6, peak: [10.733, 47.25, 1812], lake: [10.8, 45.5, "Gulf of Aden label"], airport: "HGA", runway: 3700, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 113, spawnTol: 21, minRoadKm: 4633, streets: 30 },
  { D: SSCE_TRUE_SIZE, slug: 'central-equatoria', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Central Equatoria", spawn: "Juba", spawnElev: 550, flag: "/flags/africa/ss-central-equatoria.png", registered: 553, inside: 540, farOutliers: 0, seats: 0, peak: [4.5, 31.0, 1125], lake: [4.10153, 30.66845, "kajoro stream label"], airport: "JUB", runway: 3100, airports: 4, stations: 1, passenger: 0, railKm: 2, routes: 78, spawnTol: 21, minRoadKm: 2366, streets: 30 },
  { D: SSEE_TRUE_SIZE, slug: 'eastern-equatoria', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Eastern Equatoria", spawn: "Torit", spawnElev: 615, flag: "/flags/africa/ss-eastern-equatoria.png", registered: 395, inside: 381, farOutliers: 0, seats: 0, peak: [3.95, 32.917, 2390], lake: [4.37465, 33.37234, "Kodobol label"], airport: "HSTR", runway: 1448, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 1824, streets: 4 },
  { D: SSJ_TRUE_SIZE, slug: 'jonglei', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Jonglei", spawn: "Bor", spawnElev: 407, flag: "/flags/africa/ss-jonglei.png", registered: 614, inside: 596, farOutliers: 0, seats: 0, peak: [6.2212, 33.96107, 682], lake: [7.5, 31.0, "Sudd wetlands label"], airport: "HSPI", runway: 2497, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 2131, streets: 3 },
  { D: SSL_TRUE_SIZE, slug: 'lakes', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Lakes", spawn: "Rumbek", spawnElev: 429, flag: "/flags/africa/ss-lakes.png", registered: 606, inside: 540, farOutliers: 0, seats: 0, peak: [6.8, 30.0, 450], lake: [6.8, 30.8, "Sudd wetlands label"], airport: "RBX", runway: 1896, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 1001, streets: 4 },
  { D: SSNBE_TRUE_SIZE, slug: 'northern-bahr-el-ghazal', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Northern Bahr el Ghazal", spawn: "Aweil", spawnElev: 430, flag: "/flags/africa/ss-northern-bahr-el-ghazal.png", registered: 438, inside: 429, farOutliers: 0, seats: 0, peak: [8.95347, 26.15127, 592], lake: [8.9398, 27.8583, "Fraser Lake 1 label"], airport: "HSAW", runway: 2331, airports: 3, stations: 1, passenger: 0, railKm: 209, routes: 23, spawnTol: 21, minRoadKm: 1241, streets: 7 },
  { D: SSU_TRUE_SIZE, slug: 'unity', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Unity", spawn: "Bentiu", spawnElev: 390, flag: "/flags/africa/ss-unity.png", registered: 339, inside: 326, farOutliers: 1, seats: 0, peak: [8.8, 29.8, 375], lake: [8.8, 30.2, "Sudd wetlands label"], airport: "HSBT", runway: 2260, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 994, streets: 6 },
  { D: SSUN_TRUE_SIZE, slug: 'upper-nile', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Upper Nile", spawn: "Malakal", spawnElev: 390, flag: "/flags/africa/ss-upper-nile.png", registered: 919, inside: 866, farOutliers: 0, seats: 0, peak: [10.0, 32.5, 450], lake: [9.00169, 32.65097, "Pul Chielang label"], airport: "MAK", runway: 2000, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 1613, streets: 17 },
  { D: SSW_TRUE_SIZE, slug: 'warrap', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Warrap", spawn: "Kuacjok", spawnElev: 430, flag: "/flags/africa/ss-warrap.png", registered: 847, inside: 727, farOutliers: 0, seats: 0, peak: [7.8, 28.5, 450], lake: [8.21278, 27.98, "Kuacjok reservoir label (no named lake in OSM extract, honest)"], airport: "HJKJ", runway: 1558, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 1198, streets: 1 },
  { D: SSWBE_TRUE_SIZE, slug: 'western-bahr-el-ghazal', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Western Bahr el Ghazal", spawn: "Wau", spawnElev: 439, flag: "/flags/africa/ss-western-bahr-el-ghazal.png", registered: 347, inside: 284, farOutliers: 0, seats: 0, peak: [8.63559, 24.56168, 832], lake: [7.61111, 27.98972, "Wau reservoir label (no named lake in OSM extract, honest)"], airport: "WUU", runway: 2500, airports: 3, stations: 1, passenger: 0, railKm: 35, routes: 23, spawnTol: 21, minRoadKm: 1228, streets: 18 },
  { D: SSWE_TRUE_SIZE, slug: 'western-equatoria', iso: 'SS', country: "South Sudan", kind: "state", captype: "State capital", name: "Western Equatoria", spawn: "Yambio", spawnElev: 650, flag: "/flags/africa/ss-western-equatoria.png", registered: 283, inside: 260, farOutliers: 0, seats: 0, peak: [5.5, 28.5, 675], lake: [4.55977, 28.39667, "Lake Nakpangau label"], airport: "SS-0021", runway: 1900, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 43, spawnTol: 21, minRoadKm: 1904, streets: 21 },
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

// Master World ENTER: Ethiopia + Eritrea + Djibouti + Somalia + Somaliland + South Sudan.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "ET", 11, 11115, 11],
  [africa, "ER", 6, 1367, 0],
  [africa, "DJ", 6, 70, 0],
  [africa, "SO", 13, 3829, 0],
  [africa, "SOL", 1, 683, 1],
  [africa, "SS", 10, 5341, 10]]) {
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
  const et = africa.countries.find((x) => x.iso2 === 'ET');
  ok(et.admin1.find((a) => a.slug === 'addis-ababa').spawn === 'Addis Ababa'
    && et.admin1.find((a) => a.slug === 'amhara').spawn === 'Bahir Dar'
    && et.admin1.find((a) => a.slug === 'tigray').spawn === "Mek'ele"
    && et.admin1.length === 11,
    'Addis Ababa capital + Bahir Dar + Mekelle spawns, ET older 11-state map named');
  const er = africa.countries.find((x) => x.iso2 === 'ER');
  ok(er.admin1.find((a) => a.slug === 'maekel').spawn === 'Asmara'
    && er.admin1.find((a) => a.slug === 'semenawi-keyih-bahri').spawn === 'Massawa'
    && er.admin1.find((a) => a.slug === 'debubawi-keyih-bahri').spawn === 'Assab',
    'Asmara capital + Massawa + Assab spawns');
  const dj = africa.countries.find((x) => x.iso2 === 'DJ');
  ok(dj.admin1.find((a) => a.slug === 'djibouti').spawn === 'Djibouti',
    'Djibouti City capital spawn');
  const so = africa.countries.find((x) => x.iso2 === 'SO');
  ok(so.admin1.find((a) => a.slug === 'banaadir').spawn === 'Mogadishu'
    && so.admin1.find((a) => a.slug === 'bari').spawn === 'Bosaso'
    && so.admin1.find((a) => a.slug === 'bari').route === '/bari-somalia',
    'Mogadishu capital + Bosaso spawns, bari-somalia route collision named');
  const sol = africa.countries.find((x) => x.iso2 === 'SOL');
  ok(sol.admin1[0].spawn === 'Hargeysa' && sol.admin1[0].route === '/somaliland',
    'Hargeisa Somaliland spawn');
  const ss = africa.countries.find((x) => x.iso2 === 'SS');
  ok(ss.admin1.find((a) => a.slug === 'central-equatoria').spawn === 'Juba'
    && ss.admin1.find((a) => a.slug === 'western-bahr-el-ghazal').spawn === 'Wau'
    && ss.admin1.find((a) => a.slug === 'upper-nile').spawn === 'Malakal',
    'Juba capital + Wau + Malakal spawns');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11], ['AO', 18], ['ZM', 10], ['ZW', 10], ['BW', 15], ['NA', 13], ['ZA', 9], ['MZ', 11], ['MW', 27], ['TZ', 30], ['KE', 8], ['UG', 111]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "ET", 9.03, 38.74, "/addis-ababa"],
  [africa, "ET", 13.49, 39.47, "/tigray"],
  [africa, "ER", 15.32, 38.93, "/maekel"],
  [africa, "DJ", 11.59, 43.15, "/djibouti"],
  [africa, "SO", 2.04, 45.34, "/banaadir"],
  [africa, "SO", 11.28, 49.18, "/bari-somalia"],
  [africa, "SOL", 9.56, 44.07, "/somaliland"],
  [africa, "SS", 4.86, 31.57, "/central-equatoria"],
  [africa, "SS", 7.70, 27.99, "/western-bahr-el-ghazal"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Addis Ababa', africa, 'et-addis-ababa', '/addis-ababa'],
  ['Bahir Dar', africa, 'et-amhara', '/amhara'],
  ['Mekelle', africa, 'et-tigray', '/tigray'],
  ['Harar', africa, 'et-harari-people', '/harari-people'],
  ['Asmara', africa, 'er-maekel', '/maekel'],
  ['Massawa', africa, 'er-semenawi-keyih-bahri', '/semenawi-keyih-bahri'],
  ['Djibouti City', africa, 'dj-djibouti', '/djibouti'],
  ['Mogadishu', africa, 'so-banaadir', '/banaadir'],
  ['Bosaso', africa, 'so-bari', '/bari-somalia'],
  ['Kismayo', africa, 'so-jubbada-hoose', '/jubbada-hoose'],
  ['Hargeisa', africa, 'sol-somaliland', '/somaliland'],
  ['Juba', africa, 'ss-central-equatoria', '/central-equatoria'],
  ['Wau', africa, 'ss-western-bahr-el-ghazal', '/western-bahr-el-ghazal']]) {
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

console.log(`horn-south-sudan-true-size: ${checks} checks pass`);
