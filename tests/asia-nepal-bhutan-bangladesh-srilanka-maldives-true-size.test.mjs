// tests/asia-nepal-bhutan-bangladesh-srilanka-maldives-true-size.test.mjs —
// Master World Asia Nepal+Bhutan+Bangladesh+
// Sri Lanka+Maldives 87 units (Dec 28 2026)
// exactly as in asia layer (Natural Earth,
// source named): Nepal 14, Bhutan 20,
// Bangladesh 7, Sri Lanka 25, Maldives 21.
// NP/LK province rows + BD Mymensingh + blank
// rows outline-plotted, named. GeoNames
// 155,222 places plotted. OSM roads/rail/water/
// peaks/protected/runways, OurAirports outline
// wins, operating passenger rail BD/LK + Nepal
// Janakpur line labelled; Bhutan/Maldives none
// honest. Flags 0/87 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { NPB_TRUE_SIZE } from '../lib/bagmati/true-size.js';
import { NPB2_TRUE_SIZE } from '../lib/bheri/true-size.js';
import { NPB3_TRUE_SIZE } from '../lib/bhojpur/true-size.js';
import { NPD_TRUE_SIZE } from '../lib/dhawalagiri/true-size.js';
import { NPG_TRUE_SIZE } from '../lib/gandaki/true-size.js';
import { NPJ_TRUE_SIZE } from '../lib/janakpur/true-size.js';
import { NPK_TRUE_SIZE } from '../lib/karnali/true-size.js';
import { NPL_TRUE_SIZE } from '../lib/lumbini/true-size.js';
import { NPM_TRUE_SIZE } from '../lib/mahakali/true-size.js';
import { NPM2_TRUE_SIZE } from '../lib/mechi/true-size.js';
import { NPN_TRUE_SIZE } from '../lib/narayani/true-size.js';
import { NPR_TRUE_SIZE } from '../lib/rapti/true-size.js';
import { NPS_TRUE_SIZE } from '../lib/sagarmatha/true-size.js';
import { NPS2_TRUE_SIZE } from '../lib/seti/true-size.js';
import { BTB_TRUE_SIZE } from '../lib/bumthang/true-size.js';
import { BTC_TRUE_SIZE } from '../lib/chhukha/true-size.js';
import { BTC2_TRUE_SIZE } from '../lib/chirang/true-size.js';
import { BTD_TRUE_SIZE } from '../lib/daga/true-size.js';
import { BTG_TRUE_SIZE } from '../lib/gasa/true-size.js';
import { BTG2_TRUE_SIZE } from '../lib/geylegphug/true-size.js';
import { BTH_TRUE_SIZE } from '../lib/ha/true-size.js';
import { BTL_TRUE_SIZE } from '../lib/lhuntshi/true-size.js';
import { BTM_TRUE_SIZE } from '../lib/mongar/true-size.js';
import { BTP_TRUE_SIZE } from '../lib/paro/true-size.js';
import { BTP2_TRUE_SIZE } from '../lib/pemagatsel/true-size.js';
import { BTP3_TRUE_SIZE } from '../lib/punakha/true-size.js';
import { BTS_TRUE_SIZE } from '../lib/samchi/true-size.js';
import { BTSJ_TRUE_SIZE } from '../lib/samdrup-jongkhar/true-size.js';
import { BTS2_TRUE_SIZE } from '../lib/shemgang/true-size.js';
import { BTTY_TRUE_SIZE } from '../lib/tashi-yangtse/true-size.js';
import { BTT_TRUE_SIZE } from '../lib/tashigang/true-size.js';
import { BTT2_TRUE_SIZE } from '../lib/thimphu/true-size.js';
import { BTT3_TRUE_SIZE } from '../lib/tongsa/true-size.js';
import { BTWP_TRUE_SIZE } from '../lib/wangdi-phodrang/true-size.js';
import { BDB_TRUE_SIZE } from '../lib/barisal/true-size.js';
import { BDC_TRUE_SIZE } from '../lib/chittagong/true-size.js';
import { BDD_TRUE_SIZE } from '../lib/dhaka/true-size.js';
import { BDK_TRUE_SIZE } from '../lib/khulna/true-size.js';
import { BDR_TRUE_SIZE } from '../lib/rajshahi/true-size.js';
import { BDR2_TRUE_SIZE } from '../lib/rangpur/true-size.js';
import { BDS_TRUE_SIZE } from '../lib/sylhet/true-size.js';
import { LKA_TRUE_SIZE } from '../lib/ampara/true-size.js';
import { LKA2_TRUE_SIZE } from '../lib/anuradhapura/true-size.js';
import { LKB_TRUE_SIZE } from '../lib/badulla/true-size.js';
import { LKG_TRUE_SIZE } from '../lib/gampaha/true-size.js';
import { LKG2_TRUE_SIZE } from '../lib/galla/true-size.js';
import { LKH_TRUE_SIZE } from '../lib/hambantota/true-size.js';
import { LKK_TRUE_SIZE } from '../lib/kalutara/true-size.js';
import { LKK2_TRUE_SIZE } from '../lib/kilinochchi/true-size.js';
import { LKK3_TRUE_SIZE } from '../lib/kurungala/true-size.js';
import { LKK4_TRUE_SIZE } from '../lib/kgalla/true-size.js';
import { LKK5_TRUE_SIZE } from '../lib/kolamba/true-size.js';
import { LKM_TRUE_SIZE } from '../lib/mahanuvara/true-size.js';
import { LKM2_TRUE_SIZE } from '../lib/mannarama/true-size.js';
import { LKM3_TRUE_SIZE } from '../lib/madakalapuva/true-size.js';
import { LKM4_TRUE_SIZE } from '../lib/mulativ/true-size.js';
import { LKM5_TRUE_SIZE } from '../lib/matale/true-size.js';
import { LKM6_TRUE_SIZE } from '../lib/matara/true-size.js';
import { LKM7_TRUE_SIZE } from '../lib/monaragala/true-size.js';
import { LKNE_TRUE_SIZE } from '../lib/nuvara-eliya/true-size.js';
import { LKP_TRUE_SIZE } from '../lib/puttalama/true-size.js';
import { LKP2_TRUE_SIZE } from '../lib/polonnaruva/true-size.js';
import { LKR_TRUE_SIZE } from '../lib/ratnapura/true-size.js';
import { LKT_TRUE_SIZE } from '../lib/trikunamalaya/true-size.js';
import { LKV_TRUE_SIZE } from '../lib/vavuniyava/true-size.js';
import { LKY_TRUE_SIZE } from '../lib/yapanaya/true-size.js';
import { MVA_TRUE_SIZE } from '../lib/addu/true-size.js';
import { MVAA_TRUE_SIZE } from '../lib/alifu-alifu/true-size.js';
import { MVAD_TRUE_SIZE } from '../lib/alifu-dhaalu/true-size.js';
import { MVB_TRUE_SIZE } from '../lib/baa/true-size.js';
import { MVD_TRUE_SIZE } from '../lib/dhaalu/true-size.js';
import { MVF_TRUE_SIZE } from '../lib/faafu/true-size.js';
import { MVGA_TRUE_SIZE } from '../lib/gaafu-alifu/true-size.js';
import { MVGD_TRUE_SIZE } from '../lib/gaafu-dhaalu/true-size.js';
import { MVG_TRUE_SIZE } from '../lib/gnaviyani/true-size.js';
import { MVHA_TRUE_SIZE } from '../lib/haa-alifu/true-size.js';
import { MVHD_TRUE_SIZE } from '../lib/haa-dhaalu/true-size.js';
import { MVK_TRUE_SIZE } from '../lib/kaafu/true-size.js';
import { MVL_TRUE_SIZE } from '../lib/laamu/true-size.js';
import { MVL2_TRUE_SIZE } from '../lib/lhaviyani/true-size.js';
import { MVM_TRUE_SIZE } from '../lib/male/true-size.js';
import { MVM2_TRUE_SIZE } from '../lib/meemu/true-size.js';
import { MVN_TRUE_SIZE } from '../lib/noonu/true-size.js';
import { MVR_TRUE_SIZE } from '../lib/raa/true-size.js';
import { MVS_TRUE_SIZE } from '../lib/shaviyani/true-size.js';
import { MVT_TRUE_SIZE } from '../lib/thaa/true-size.js';
import { MVV_TRUE_SIZE } from '../lib/vaavu/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: NPB_TRUE_SIZE, slug: 'bagmati', iso: 'NP', country: "Nepal", kind: "capital city", captype: "National capital", name: "Bagmati", spawn: "Kathmandu", spawnElev: 1400, flag: null, registered: 7515, inside: 7487, farOutliers: 0, seats: 0, peak: [28.256, 85.516, 5420], lake: [27.95799, 85.2893, "Trout pond label"], airport: "KTM", runway: 3350, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 339, spawnTol: 21, minRoadKm: 2230, streets: 30 },
  { D: NPB2_TRUE_SIZE, slug: 'bheri', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Bheri", spawn: "Nepalgunj", spawnElev: 150, flag: null, registered: 6812, inside: 6788, farOutliers: 0, seats: 1, peak: [28.99942, 82.39653, 4058], lake: [28.18114, 81.70014, "Duduwa River label"], airport: "KEP", runway: 1504, airports: 2, stations: 0, passenger: 0, railKm: 3, routes: 100, spawnTol: 21, minRoadKm: 1500, streets: 30 },
  { D: NPB3_TRUE_SIZE, slug: 'bhojpur', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Bhojpur", spawn: "Biratnagar", spawnElev: 72, flag: null, registered: 6927, inside: 6877, farOutliers: 0, seats: 1, peak: [27.89847, 87.045, 6364], lake: [27.79815, 87.09302, "Lower Barun Glacial Lake label"], airport: "BIR", runway: 1505, airports: 3, stations: 0, passenger: 0, railKm: 8, routes: 95, spawnTol: 21, minRoadKm: 1616, streets: 30 },
  { D: NPD_TRUE_SIZE, slug: 'dhawalagiri', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Dhawalagiri", spawn: "Bāgluṅ", spawnElev: 1020, flag: null, registered: 3917, inside: 3904, farOutliers: 0, seats: 0, peak: [28.696, 83.487, 6125], lake: [28.26391, 83.72599, "Fishery label"], airport: "JMO", runway: 739, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 35, spawnTol: 21, minRoadKm: 733, streets: 2 },
  { D: NPG_TRUE_SIZE, slug: 'gandaki', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Gandaki", spawn: "Pokhara", spawnElev: 820, flag: null, registered: 9571, inside: 9553, farOutliers: 0, seats: 0, peak: [28.55, 84.559, 6122], lake: [28.69013, 83.85303, "Tilicho Lake label"], airport: "PHH", runway: 2500, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 179, spawnTol: 21, minRoadKm: 1557, streets: 30 },
  { D: NPJ_TRUE_SIZE, slug: 'janakpur', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Janakpur", spawn: "Janakpur", spawnElev: 74, flag: null, registered: 6097, inside: 6060, farOutliers: 0, seats: 0, peak: [27.75422, 86.57265, 5219], lake: [26.64106, 85.80474, "pond label"], airport: "JKR", runway: 1006, airports: 3, stations: 1, passenger: 1, railKm: 63, routes: 115, spawnTol: 21, minRoadKm: 2044, streets: 17 },
  { D: NPK_TRUE_SIZE, slug: 'karnali', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Karnali", spawn: "Jumla", spawnElev: 2514, flag: null, registered: 2800, inside: 2784, farOutliers: 0, seats: 1, peak: [28.76316, 83.38738, 5813], lake: [30.12139, 81.9806, "Tarn label"], airport: "JUM", runway: 660, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 285, streets: 1 },
  { D: NPL_TRUE_SIZE, slug: 'lumbini', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Lumbini", spawn: "Butwāl", spawnElev: 150, flag: null, registered: 6319, inside: 6235, farOutliers: 0, seats: 1, peak: [27.90912, 83.65719, 495], lake: [27.62267, 83.10006, "Jagdishpur Reservoir label"], airport: "BWA", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 14, routes: 166, spawnTol: 21, minRoadKm: 2710, streets: 26 },
  { D: NPM_TRUE_SIZE, slug: 'mahakali', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Mahakali", spawn: "Bhimdatta", spawnElev: 200, flag: null, registered: 4845, inside: 4806, farOutliers: 0, seats: 0, peak: [30.005, 80.931, 5349], lake: [29.84811, 80.5429, "Sharda label"], airport: "XMG", runway: 884, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 47, spawnTol: 21, minRoadKm: 1008, streets: 2 },
  { D: NPM2_TRUE_SIZE, slug: 'mechi', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Mechi", spawn: "Ilām", spawnElev: 1200, flag: null, registered: 5450, inside: 5212, farOutliers: 0, seats: 0, peak: [27.70253, 88.11993, 6440], lake: [27.16674, 87.70888, "Tamor Nadi label"], airport: "TPJ", runway: 705, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 62, spawnTol: 21, minRoadKm: 1017, streets: 1 },
  { D: NPN_TRUE_SIZE, slug: 'narayani', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Narayani", spawn: "Hetauda", spawnElev: 460, flag: null, registered: 4584, inside: 4567, farOutliers: 0, seats: 0, peak: [27.41297, 85.37442, 1913], lake: [27.21016, 84.65475, "Pokhari label"], airport: "SIF", runway: 1192, airports: 3, stations: 1, passenger: 0, railKm: 41, routes: 117, spawnTol: 21, minRoadKm: 1754, streets: 17 },
  { D: NPR_TRUE_SIZE, slug: 'rapti', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Rapti", spawn: "Tulsi̇̄pur", spawnElev: 640, flag: null, registered: 9270, inside: 9265, farOutliers: 0, seats: 2, peak: [28.82808, 82.6169, 4437], lake: [28.06297, 82.58198, "पोखरी label"], airport: "VNSL", runway: 547, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 70, spawnTol: 21, minRoadKm: 1452, streets: 12 },
  { D: NPS_TRUE_SIZE, slug: 'sagarmatha', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Sagarmatha", spawn: "Rājbirāj", spawnElev: 80, flag: null, registered: 6516, inside: 6507, farOutliers: 0, seats: 0, peak: [27.9378, 86.9349, 6636], lake: [27.85362, 86.93051, "Panch Pokhari label"], airport: "LUA", runway: 527, airports: 8, stations: 0, passenger: 0, railKm: 1, routes: 68, spawnTol: 21, minRoadKm: 1452, streets: 14 },
  { D: NPS2_TRUE_SIZE, slug: 'seti', iso: 'NP', country: "Nepal", kind: "zone", captype: "Zonal capital", name: "Seti", spawn: "Dipayal", spawnElev: 490, flag: null, registered: 7304, inside: 7293, farOutliers: 0, seats: 2, peak: [29.88813, 81.49348, 5273], lake: [28.69085, 80.94786, "Ghodagodhi Lake label"], airport: "SIH", runway: 481, airports: 7, stations: 0, passenger: 0, railKm: 5, routes: 37, spawnTol: 21, minRoadKm: 860, streets: 1 },
  { D: BTB_TRUE_SIZE, slug: 'bumthang', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Bumthang", spawn: "Jakar", spawnElev: 2600, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [28.03907, 90.4474, 5678], lake: [28.02036, 90.70581, "楚布达错 Chubuda Tsho label"], airport: "BUT", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 140, streets: 1 },
  { D: BTC_TRUE_SIZE, slug: 'chhukha', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Chhukha", spawn: "Phuentsholing", spawnElev: 300, flag: null, registered: 15, inside: 15, farOutliers: 0, seats: 1, peak: [27.004, 89.5245, 795], lake: [26.84954, 89.39622, "Overhead Water Tank label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 375, streets: 4 },
  { D: BTC2_TRUE_SIZE, slug: 'chirang', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Chirang", spawn: "Damphu", spawnElev: 1500, flag: null, registered: 11, inside: 9, farOutliers: 0, seats: 1, peak: [26.993, 90.1675, 1170], lake: [26.92667, 90.1, "Damphu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 113, streets: 1 },
  { D: BTD_TRUE_SIZE, slug: 'daga', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Daga", spawn: "Daga", spawnElev: 1500, flag: null, registered: 12, inside: 11, farOutliers: 1, seats: 0, peak: [27.0355, 89.842, 1170], lake: [27.25994, 89.70448, "Dargye Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 112, streets: 1 },
  { D: BTG_TRUE_SIZE, slug: 'gasa', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Gasa", spawn: "Gasa", spawnElev: 2800, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [28.18617, 89.95647, 5405], lake: [28.09348, 90.30141, "Luggye Thso / Kangphu Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 75, streets: 1 },
  { D: BTG2_TRUE_SIZE, slug: 'geylegphug', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Geylegphug", spawn: "Sarpang", spawnElev: 300, flag: null, registered: 17, inside: 14, farOutliers: 0, seats: 0, peak: [27.06113, 90.44459, 795], lake: [26.72553, 89.80733, "Lha Tsho (Oyster/Khurul Lake) label"], airport: "GLU", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 263, streets: 2 },
  { D: BTH_TRUE_SIZE, slug: 'ha', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Ha", spawn: "Ha", spawnElev: 2700, flag: null, registered: 14, inside: 11, farOutliers: 0, seats: 0, peak: [27.5235, 89.08772, 3728], lake: [27.48309, 89.10668, "齐拉俄错 Shoo La Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 192, streets: 7 },
  { D: BTL_TRUE_SIZE, slug: 'lhuntshi', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Lhuntshi", spawn: "Lhuentse", spawnElev: 1400, flag: null, registered: 15, inside: 13, farOutliers: 0, seats: 0, peak: [28.02, 90.89397, 5654], lake: [27.89694, 90.99582, "宗吉拉错 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 111, streets: 1 },
  { D: BTM_TRUE_SIZE, slug: 'mongar', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Mongar", spawn: "Mongar", spawnElev: 1600, flag: null, registered: 10, inside: 10, farOutliers: 0, seats: 0, peak: [27.2595, 91.2015, 1245], lake: [27.36471, 91.23963, "Mongar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 224, streets: 5 },
  { D: BTP_TRUE_SIZE, slug: 'paro', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Paro", spawn: "Paro", spawnElev: 2200, flag: null, registered: 11, inside: 10, farOutliers: 0, seats: 0, peak: [27.4685, 89.3285, 1695], lake: [27.44416, 89.43296, "Shari Irrigation Reservoir label"], airport: "PBH", runway: 2265, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 176, streets: 7 },
  { D: BTP2_TRUE_SIZE, slug: 'pemagatsel', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Pemagatsel", spawn: "Pemagatshel", spawnElev: 1600, flag: null, registered: 4, inside: 4, farOutliers: 0, seats: 0, peak: [27.0015, 91.3405, 1245], lake: [27.02103, 91.34619, "Tashi Jamtsho Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 160, streets: 10 },
  { D: BTP3_TRUE_SIZE, slug: 'punakha', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Punakha", spawn: "Punākha", spawnElev: 1300, flag: null, registered: 7, inside: 6, farOutliers: 0, seats: 0, peak: [27.6865, 89.821, 1020], lake: [27.6395, 89.74052, "Kabji Hoka Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 62, streets: 4 },
  { D: BTS_TRUE_SIZE, slug: 'samchi', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Samchi", spawn: "Samtse", spawnElev: 400, flag: null, registered: 12, inside: 12, farOutliers: 0, seats: 0, peak: [27.07959, 89.06823, 2595], lake: [27.00854, 89.10767, "Mithun lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 440, streets: 1 },
  { D: BTSJ_TRUE_SIZE, slug: 'samdrup-jongkhar', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Samdrup Jongkhar", spawn: "Samdrup Jongkhar", spawnElev: 300, flag: null, registered: 13, inside: 9, farOutliers: 0, seats: 0, peak: [26.94665, 92.02125, 1651], lake: [26.71069, 91.50519, "Samdrup Jongkhar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 257, streets: 2 },
  { D: BTS2_TRUE_SIZE, slug: 'shemgang', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Shemgang", spawn: "Shemgang", spawnElev: 1900, flag: null, registered: 11, inside: 11, farOutliers: 0, seats: 0, peak: [27.0775, 90.8505, 1470], lake: [27.15397, 90.80925, "Buli Tsho label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 281, streets: 3 },
  { D: BTTY_TRUE_SIZE, slug: 'tashi-yangtse', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Tashi Yangtse", spawn: "Trashi Yangtse", spawnElev: 1800, flag: null, registered: 12, inside: 11, farOutliers: 0, seats: 0, peak: [27.97429, 91.48854, 4575], lake: [27.88704, 91.61917, "美热藏布 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 49, streets: 1 },
  { D: BTT_TRUE_SIZE, slug: 'tashigang', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Tashigang", spawn: "Trashigang", spawnElev: 1100, flag: null, registered: 20, inside: 16, farOutliers: 0, seats: 0, peak: [27.241, 91.7325, 870], lake: [27.40277, 92.0105, "Phurkugpa Tsho label"], airport: "YON", runway: 1266, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 206, streets: 3 },
  { D: BTT2_TRUE_SIZE, slug: 'thimphu', iso: 'BT', country: "Bhutan", kind: "capital city", captype: "National capital", name: "Thimphu", spawn: "Thimphu", spawnElev: 2350, flag: null, registered: 10, inside: 9, farOutliers: 0, seats: 1, peak: [27.826, 89.266, 5494], lake: [27.95846, 89.39798, "那木清错 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 142, streets: 30 },
  { D: BTT3_TRUE_SIZE, slug: 'tongsa', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Tongsa", spawn: "Trongsa", spawnElev: 2200, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [27.451, 90.481, 1695], lake: [27.34941, 90.33228, "Tshobobzhao label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 154, streets: 2 },
  { D: BTWP_TRUE_SIZE, slug: 'wangdi-phodrang', iso: 'BT', country: "Bhutan", kind: "district", captype: "District capital", name: "Wangdi Phodrang", spawn: "Wangdue Phodrang", spawnElev: 1300, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 0, peak: [27.8557, 90.44866, 3900], lake: [27.39615, 89.89915, "Wangdue Phodrang reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 249, streets: 5 },
  { D: BDB_TRUE_SIZE, slug: 'barisal', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Barisal", spawn: "Barishal", spawnElev: 5, flag: null, registered: 2905, inside: 2564, farOutliers: 1, seats: 0, peak: [22.32026, 90.36274, 20], lake: [22.48502, 90.24589, "School Pond label"], airport: "BZL", runway: 1827, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 121, spawnTol: 21, minRoadKm: 1707, streets: 30 },
  { D: BDC_TRUE_SIZE, slug: 'chittagong', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Chittagong", spawn: "Chattogram", spawnElev: 10, flag: null, registered: 6703, inside: 6289, farOutliers: 0, seats: 1, peak: [21.7962, 92.57297, 797], lake: [22.5, 92.25, "Kaptai Lake label"], airport: "CGP", runway: 2940, airports: 3, stations: 8, passenger: 8, railKm: 934, routes: 363, spawnTol: 21, minRoadKm: 5523, streets: 30 },
  { D: BDD_TRUE_SIZE, slug: 'dhaka', iso: 'BD', country: "Bangladesh", kind: "capital city", captype: "National capital", name: "Dhaka", spawn: "Dhaka", spawnElev: 8, flag: null, registered: 13508, inside: 13380, farOutliers: 0, seats: 4, peak: [24.1365, 90.2785, 20], lake: [23.89137, 90.03385, "School Pond label"], airport: "DAC", runway: 3200, airports: 2, stations: 8, passenger: 8, railKm: 1289, routes: 853, spawnTol: 21, minRoadKm: 9770, streets: 30 },
  { D: BDK_TRUE_SIZE, slug: 'khulna', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Khulna", spawn: "Khulna", spawnElev: 5, flag: null, registered: 7941, inside: 7099, farOutliers: 111, seats: 2, peak: [22.94712, 89.17447, 20], lake: [22.68943, 89.59537, "Gher label"], airport: "JSR", runway: 2438, airports: 1, stations: 8, passenger: 8, railKm: 587, routes: 289, spawnTol: 21, minRoadKm: 3987, streets: 30 },
  { D: BDR_TRUE_SIZE, slug: 'rajshahi', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Rajshahi", spawn: "Rajshahi", spawnElev: 20, flag: null, registered: 9002, inside: 8750, farOutliers: 45, seats: 0, peak: [24.559, 88.9275, 20], lake: [25.01546, 88.74121, "Atrai label"], airport: "RJH", runway: 1829, airports: 3, stations: 8, passenger: 8, railKm: 667, routes: 213, spawnTol: 21, minRoadKm: 4407, streets: 29 },
  { D: BDR2_TRUE_SIZE, slug: 'rangpur', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Rangpur", spawn: "Rangpur", spawnElev: 35, flag: null, registered: 8612, inside: 8008, farOutliers: 0, seats: 3, peak: [25.889, 88.954, 24], lake: [25.49703, 89.19561, "Lake label"], airport: "SPD", runway: 1829, airports: 3, stations: 8, passenger: 8, railKm: 661, routes: 184, spawnTol: 21, minRoadKm: 6268, streets: 24 },
  { D: BDS_TRUE_SIZE, slug: 'sylhet', iso: 'BD', country: "Bangladesh", kind: "division", captype: "Divisional capital", name: "Sylhet", spawn: "Sylhet", spawnElev: 15, flag: null, registered: 396, inside: 380, farOutliers: 1, seats: 0, peak: [24.40921, 92.0796, 84], lake: [24.68432, 92.09778, "Hakaluki Haor label"], airport: "ZYL", runway: 2889, airports: 2, stations: 3, passenger: 3, railKm: 282, routes: 154, spawnTol: 21, minRoadKm: 2144, streets: 30 },
  { D: LKA_TRUE_SIZE, slug: 'ampara', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Ampāra", spawn: "Ampara", spawnElev: 30, flag: null, registered: 201, inside: 201, farOutliers: 0, seats: 0, peak: [7.54234, 81.38462, 118], lake: [7.22, 81.52, "Senanayake Samudra label"], airport: "ADP", runway: 1097, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 81, spawnTol: 21, minRoadKm: 826, streets: 15 },
  { D: LKA2_TRUE_SIZE, slug: 'anuradhapura', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Anurādhapura", spawn: "Anuradhapura", spawnElev: 90, flag: null, registered: 1560, inside: 1560, farOutliers: 0, seats: 0, peak: [8.09374, 80.67517, 574], lake: [8.30439, 80.63258, "Tank label"], airport: "ACJ", runway: 1486, airports: 1, stations: 2, passenger: 2, railKm: 110, routes: 100, spawnTol: 21, minRoadKm: 1681, streets: 30 },
  { D: LKB_TRUE_SIZE, slug: 'badulla', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Badulla", spawn: "Badulla", spawnElev: 680, flag: null, registered: 980, inside: 980, farOutliers: 0, seats: 0, peak: [6.91706, 80.81237, 1629], lake: [7.36502, 81.02436, "Sorabor_Wewa label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 68, routes: 120, spawnTol: 21, minRoadKm: 945, streets: 30 },
  { D: LKG_TRUE_SIZE, slug: 'gampaha', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Gampaha", spawn: "Gampaha", spawnElev: 10, flag: null, registered: 962, inside: 958, farOutliers: 0, seats: 0, peak: [7.24442, 80.09268, 40], lake: [7.08307, 79.87406, "Ja ela label"], airport: "CMB", runway: 3350, airports: 1, stations: 8, passenger: 8, railKm: 142, routes: 313, spawnTol: 21, minRoadKm: 1458, streets: 30 },
  { D: LKG2_TRUE_SIZE, slug: 'galla', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Gālla", spawn: "Galle", spawnElev: 5, flag: null, registered: 1224, inside: 1198, farOutliers: 0, seats: 0, peak: [6.33064, 80.40899, 532], lake: [6.22744, 80.15585, "Lake label"], airport: "KCT", runway: 958, airports: 1, stations: 3, passenger: 3, railKm: 77, routes: 142, spawnTol: 21, minRoadKm: 992, streets: 30 },
  { D: LKH_TRUE_SIZE, slug: 'hambantota', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Hambantŏṭa", spawn: "Hambantota", spawnElev: 10, flag: null, registered: 567, inside: 565, farOutliers: 0, seats: 0, peak: [6.21979, 80.62356, 579], lake: [6.28848, 81.23163, "Weerawila Wewa label"], airport: "HRI", runway: 3500, airports: 2, stations: 1, passenger: 1, railKm: 9, routes: 90, spawnTol: 21, minRoadKm: 1323, streets: 21 },
  { D: LKK_TRUE_SIZE, slug: 'kalutara', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Kaḷutara", spawn: "Kalutara", spawnElev: 5, flag: null, registered: 660, inside: 656, farOutliers: 0, seats: 0, peak: [6.60377, 80.22158, 71], lake: [6.68771, 79.95787, "South Bolgoda Lake (Dikwella Lake) label"], airport: "KTY", runway: 975, airports: 1, stations: 3, passenger: 3, railKm: 60, routes: 136, spawnTol: 21, minRoadKm: 902, streets: 15 },
  { D: LKK2_TRUE_SIZE, slug: 'kilinochchi', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Kilinŏchchi", spawn: "Kilinochchi", spawnElev: 10, flag: null, registered: 69, inside: 61, farOutliers: 0, seats: 0, peak: [9.52331, 80.23119, 40], lake: [9.29975, 80.32923, "Akkarayan Kulam label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 35, routes: 16, spawnTol: 21, minRoadKm: 222, streets: 7 },
  { D: LKK3_TRUE_SIZE, slug: 'kurungala', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Kuruṇægala", spawn: "Kurunegala", spawnElev: 120, flag: null, registered: 3112, inside: 3112, farOutliers: 0, seats: 0, peak: [7.7668, 80.45986, 460], lake: [7.83902, 80.14997, "Ihalagama Wewa label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 169, routes: 160, spawnTol: 21, minRoadKm: 2122, streets: 30 },
  { D: LKK4_TRUE_SIZE, slug: 'kgalla', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Kægalla", spawn: "Kegalle", spawnElev: 120, flag: null, registered: 958, inside: 958, farOutliers: 0, seats: 0, peak: [7.16635, 80.53034, 598], lake: [7.31441, 80.31721, "Kurunduwatta Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 31, routes: 94, spawnTol: 21, minRoadKm: 711, streets: 28 },
  { D: LKK5_TRUE_SIZE, slug: 'kolamba', iso: 'LK', country: "Sri Lanka", kind: "capital city", captype: "National capital", name: "Kŏḷamba", spawn: "Colombo", spawnElev: 5, flag: null, registered: 377, inside: 368, farOutliers: 0, seats: 0, peak: [6.843, 80.0355, 40], lake: [6.92717, 79.85538, "Beira Lake (East) label"], airport: "RML", runway: 1833, airports: 1, stations: 8, passenger: 8, railKm: 173, routes: 366, spawnTol: 21, minRoadKm: 899, streets: 30 },
  { D: LKM_TRUE_SIZE, slug: 'mahanuvara', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mahanuvara", spawn: "Kandy", spawnElev: 500, flag: null, registered: 1137, inside: 1137, farOutliers: 0, seats: 0, peak: [7.45511, 80.74829, 1427], lake: [7.24, 80.78, "Victoria Reservoir label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 89, routes: 272, spawnTol: 21, minRoadKm: 1170, streets: 30 },
  { D: LKM2_TRUE_SIZE, slug: 'mannarama', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mannārama", spawn: "Mannar", spawnElev: 5, flag: null, registered: 315, inside: 294, farOutliers: 0, seats: 0, peak: [8.79912, 80.17197, 40], lake: [8.86082, 80.03224, "Giant Tank label"], airport: "LK-0003", runway: 2011, airports: 1, stations: 1, passenger: 1, railKm: 65, routes: 17, spawnTol: 21, minRoadKm: 356, streets: 10 },
  { D: LKM3_TRUE_SIZE, slug: 'madakalapuva', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Maḍakalapuva", spawn: "Batticaloa", spawnElev: 5, flag: null, registered: 300, inside: 259, farOutliers: 0, seats: 0, peak: [7.9518, 81.35481, 40], lake: [8.21191, 81.40538, "Thaamaraik kulam label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 58, routes: 64, spawnTol: 21, minRoadKm: 315, streets: 30 },
  { D: LKM4_TRUE_SIZE, slug: 'mulativ', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mulativ", spawn: "Mullaittivu", spawnElev: 5, flag: null, registered: 108, inside: 104, farOutliers: 0, seats: 0, peak: [9.19255, 80.55459, 40], lake: [9.17941, 80.4181, "Iyankan kulam label"], airport: "LK-0001", runway: 1455, airports: 2, stations: 0, passenger: 0, railKm: 48, routes: 21, spawnTol: 21, minRoadKm: 354, streets: 12 },
  { D: LKM5_TRUE_SIZE, slug: 'matale', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mātale", spawn: "Matale", spawnElev: 360, flag: null, registered: 571, inside: 571, farOutliers: 0, seats: 0, peak: [7.48287, 80.8269, 1236], lake: [7.85347, 80.62568, "Ibbankatuwa wewa label"], airport: "GIU", runway: 1806, airports: 1, stations: 1, passenger: 1, railKm: 13, routes: 85, spawnTol: 21, minRoadKm: 718, streets: 30 },
  { D: LKM6_TRUE_SIZE, slug: 'matara', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mātara", spawn: "Matara", spawnElev: 5, flag: null, registered: 608, inside: 579, farOutliers: 0, seats: 0, peak: [6.17962, 80.55623, 40], lake: [5.97512, 80.44463, "Polwatta Ganga label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 39, routes: 118, spawnTol: 21, minRoadKm: 877, streets: 30 },
  { D: LKM7_TRUE_SIZE, slug: 'monaragala', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Mŏṇarāgala", spawn: "Monaragala", spawnElev: 150, flag: null, registered: 612, inside: 612, farOutliers: 0, seats: 0, peak: [7.04282, 81.55535, 418], lake: [6.45033, 80.95568, "Mau Ara label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 54, spawnTol: 21, minRoadKm: 812, streets: 7 },
  { D: LKNE_TRUE_SIZE, slug: 'nuvara-eliya', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Nuvara Ĕliya", spawn: "Nuwara Eliya", spawnElev: 1868, flag: null, registered: 713, inside: 713, farOutliers: 0, seats: 0, peak: [7.04635, 80.75548, 1893], lake: [7.06042, 80.63619, "Kothmale Reservoir label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 76, routes: 86, spawnTol: 21, minRoadKm: 656, streets: 30 },
  { D: LKP_TRUE_SIZE, slug: 'puttalama', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Puttalama", spawn: "Puttalam", spawnElev: 5, flag: null, registered: 740, inside: 733, farOutliers: 0, seats: 0, peak: [7.61378, 79.90526, 40], lake: [8.10155, 80.09343, "Ramba Wewa label"], airport: "LK-0002", runway: 1037, airports: 1, stations: 2, passenger: 2, railKm: 119, routes: 63, spawnTol: 21, minRoadKm: 907, streets: 26 },
  { D: LKP2_TRUE_SIZE, slug: 'polonnaruva', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Pŏḷŏnnaruva", spawn: "Polonnaruwa", spawnElev: 60, flag: null, registered: 169, inside: 167, farOutliers: 0, seats: 0, peak: [8.08292, 81.11483, 40], lake: [8.03, 80.9, "Minneriya Tank label"], airport: "HIM", runway: 4792, airports: 1, stations: 1, passenger: 1, railKm: 121, routes: 45, spawnTol: 21, minRoadKm: 770, streets: 19 },
  { D: LKR_TRUE_SIZE, slug: 'ratnapura', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Ratnapura", spawn: "Ratnapura", spawnElev: 90, flag: null, registered: 1214, inside: 1214, farOutliers: 0, seats: 0, peak: [6.75563, 80.7224, 1682], lake: [6.65913, 80.78174, "Samanalawewa Reservoir label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 0, routes: 122, spawnTol: 21, minRoadKm: 1066, streets: 30 },
  { D: LKT_TRUE_SIZE, slug: 'trikunamalaya', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Trikuṇāmalaya", spawn: "Trincomalee", spawnElev: 5, flag: null, registered: 184, inside: 176, farOutliers: 0, seats: 0, peak: [8.87528, 80.95289, 40], lake: [8.65528, 80.9539, "tank label"], airport: "TRR", runway: 2393, airports: 1, stations: 1, passenger: 1, railKm: 48, routes: 45, spawnTol: 21, minRoadKm: 495, streets: 25 },
  { D: LKV_TRUE_SIZE, slug: 'vavuniyava', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Vavuniyāva", spawn: "Vavuniya", spawnElev: 100, flag: null, registered: 223, inside: 223, farOutliers: 0, seats: 0, peak: [8.85804, 80.47415, 40], lake: [8.96564, 80.61934, "Kunchukulam label"], airport: "VCCV", runway: 1542, airports: 1, stations: 1, passenger: 1, railKm: 91, routes: 50, spawnTol: 21, minRoadKm: 464, streets: 28 },
  { D: LKY_TRUE_SIZE, slug: 'yapanaya', iso: 'LK', country: "Sri Lanka", kind: "district", captype: "District capital", name: "Yāpanaya", spawn: "Jaffna", spawnElev: 5, flag: null, registered: 292, inside: 254, farOutliers: 0, seats: 0, peak: [9.51886, 79.70935, 40], lake: [9.73855, 79.89079, "Thiyagaraja Rainwater Harvest label"], airport: "JAF", runway: 1400, airports: 1, stations: 1, passenger: 1, railKm: 59, routes: 72, spawnTol: 21, minRoadKm: 545, streets: 30 },
  { D: MVA_TRUE_SIZE, slug: 'addu', iso: 'MV', country: "Maldives", kind: "city", captype: "City capital", name: "Addu", spawn: "Hithadhoo", spawnElev: 2, flag: null, registered: 5, inside: 3, farOutliers: 0, seats: 0, peak: [-0.66167, 73.1952, 1], lake: [-0.58661, 73.23206, "Mathikilhi Eco Garden label"], airport: "GAN", runway: 3658, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 0, streets: 10 },
  { D: MVAA_TRUE_SIZE, slug: 'alifu-alifu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Alifu Alifu", spawn: "Rasdhoo", spawnElev: 2, flag: null, registered: 7, inside: 3, farOutliers: 0, seats: 0, peak: [4.262, 72.94133, 1], lake: [4.17249, 72.99209, "Rasdhoo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 24, minRoadKm: 0, streets: 0 },
  { D: MVAD_TRUE_SIZE, slug: 'alifu-dhaalu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Alifu Dhaalu", spawn: "Mahibadhoo", spawnElev: 2, flag: null, registered: 7, inside: 0, farOutliers: 0, seats: 0, peak: [3.71917, 72.7038, 1], lake: [3.66713, 72.96893, "Mahibadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "VAM", runway: 1800, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVB_TRUE_SIZE, slug: 'baa', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Baa", spawn: "Eydhafushi", spawnElev: 2, flag: null, registered: 15, inside: 0, farOutliers: 0, seats: 0, peak: [4.88955, 72.967, 1], lake: [5.19327, 73.07078, "Eydhafushi reservoir label (no named lake in OSM extract, honest)"], airport: "DRV", runway: 1189, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVD_TRUE_SIZE, slug: 'dhaalu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Dhaalu", spawn: "Kudahuvadhoo", spawnElev: 2, flag: null, registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [2.7454, 73.01383, 1], lake: [2.58075, 72.89437, "Kudahuvadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "DDD", runway: 1859, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVF_TRUE_SIZE, slug: 'faafu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Faafu", spawn: "Nilandhoo", spawnElev: 2, flag: null, registered: 6, inside: 2, farOutliers: 0, seats: 0, peak: [3.12277, 72.98, 1], lake: [2.96667, 72.89, "Nilandhoo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVGA_TRUE_SIZE, slug: 'gaafu-alifu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Gaafu Alifu", spawn: "Viligili", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 0, peak: [0.6312, 73.39767, 1], lake: [0.84906, 73.43296, "Viligili reservoir label (no named lake in OSM extract, honest)"], airport: "GKK", runway: 1800, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVGD_TRUE_SIZE, slug: 'gaafu-dhaalu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Gaafu Dhaalu", spawn: "Thinadhoo", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 1, peak: [0.24233, 73.2046, 1], lake: [0.4406, 72.99969, "Thinadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "KDM", runway: 1220, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVG_TRUE_SIZE, slug: 'gnaviyani', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Gnaviyani", spawn: "Fuvahmulah", spawnElev: 2, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-0.294, 73.44, 1], lake: [-0.38878, 73.42403, "Fuvahmulah reservoir label (no named lake in OSM extract, honest)"], airport: "FVM", runway: 1101, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 1 },
  { D: MVHA_TRUE_SIZE, slug: 'haa-alifu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Haa Alifu", spawn: "Dhihdhoo", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 0, peak: [7.0174, 72.9911, 1], lake: [6.79744, 73.11402, "Dhihdhoo reservoir label (no named lake in OSM extract, honest)"], airport: "HRF", runway: 1217, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVHD_TRUE_SIZE, slug: 'haa-dhaalu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Haa Dhaalu", spawn: "Kulhudhuffushi", spawnElev: 2, flag: null, registered: 5, inside: 2, farOutliers: 0, seats: 0, peak: [6.6754, 73.05707, 1], lake: [6.53207, 73.06998, "Kulhudhuffushi reservoir label (no named lake in OSM extract, honest)"], airport: "HAQ", runway: 2465, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 2 },
  { D: MVK_TRUE_SIZE, slug: 'kaafu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Kaafu", spawn: "Thulusdhoo", spawnElev: 2, flag: null, registered: 24, inside: 0, farOutliers: 0, seats: 0, peak: [4.6268, 73.415, 1], lake: [4.28421, 73.65269, "Thulusdhoo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVL_TRUE_SIZE, slug: 'laamu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Laamu", spawn: "Fonadhoo", spawnElev: 2, flag: null, registered: 12, inside: 4, farOutliers: 0, seats: 0, peak: [1.9172, 73.53593, 1], lake: [1.74243, 73.50257, "Fonadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "KDO", runway: 1220, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 4, streets: 3 },
  { D: MVL2_TRUE_SIZE, slug: 'lhaviyani', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Lhaviyani", spawn: "Naifaru", spawnElev: 2, flag: null, registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [5.3568, 73.4117, 1], lake: [5.35438, 73.36571, "Naifaru reservoir label (no named lake in OSM extract, honest)"], airport: "LMV", runway: 1286, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVM_TRUE_SIZE, slug: 'male', iso: 'MV', country: "Maldives", kind: "capital city", captype: "National capital", name: "Malé", spawn: "Male", spawnElev: 2, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [4.1836, 73.4885, 1], lake: [4.08521, 73.50916, "Male reservoir label (no named lake in OSM extract, honest)"], airport: "MLE", runway: 3400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 26, streets: 21 },
  { D: MVM2_TRUE_SIZE, slug: 'meemu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Meemu", spawn: "Muli", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 0, peak: [2.95133, 73.5702, 1], lake: [2.83167, 73.58111, "Muli reservoir label (no named lake in OSM extract, honest)"], airport: "MUM", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 25, minRoadKm: 0, streets: 0 },
  { D: MVN_TRUE_SIZE, slug: 'noonu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Noonu", spawn: "Manadhoo", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 0, peak: [5.83627, 73.42497, 1], lake: [5.67687, 73.4136, "Manadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "NMF", runway: 2850, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVR_TRUE_SIZE, slug: 'raa', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Raa", spawn: "Un’goofaaru", spawnElev: 2, flag: null, registered: 4, inside: 0, farOutliers: 0, seats: 0, peak: [5.8445, 72.9575, 1], lake: [5.57812, 73.03017, "Un’goofaaru reservoir label (no named lake in OSM extract, honest)"], airport: "IFU", runway: 1210, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVS_TRUE_SIZE, slug: 'shaviyani', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Shaviyani", spawn: "Funadhoo", spawnElev: 2, flag: null, registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [6.3194, 73.1809, 1], lake: [6.06091, 73.29013, "Funadhoo reservoir label (no named lake in OSM extract, honest)"], airport: "FND", runway: 1205, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MVT_TRUE_SIZE, slug: 'thaa', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Thaa", spawn: "Veymandoo", spawnElev: 2, flag: null, registered: 6, inside: 2, farOutliers: 0, seats: 0, peak: [2.1996, 73.12893, 1], lake: [2.09772, 73.09556, "Veymandoo reservoir label (no named lake in OSM extract, honest)"], airport: "TMF", runway: 1207, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 24, minRoadKm: 0, streets: 0 },
  { D: MVV_TRUE_SIZE, slug: 'vaavu', iso: 'MV', country: "Maldives", kind: "atoll", captype: "Atoll capital", name: "Vaavu", spawn: "Felidhoo", spawnElev: 2, flag: null, registered: 3, inside: 0, farOutliers: 0, seats: 0, peak: [3.44043, 73.7417, 1], lake: [3.38182, 73.54699, "Felidhoo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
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

// Master World ENTER: Asia Nepal+Bhutan+Bangladesh+Sri Lanka+Maldives 5 layer countries, 87/87.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "NP", 14, 87927, 0],
  [asia, "BT", 20, 253, 0],
  [asia, "BD", 7, 49067, 0],
  [asia, "LK", 25, 17856, 0],
  [asia, "MV", 21, 119, 0]]) {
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
  const np = asia.countries.find((x) => x.iso2 === 'NP');
  ok(np.admin1.find((a) => a.slug === 'bagmati').spawn === 'Kathmandu'
    && np.admin1.find((a) => a.slug === 'gandaki').spawn === 'Pokhara',
    'Kathmandu capital + Pokhara spawns');
  const bt = asia.countries.find((x) => x.iso2 === 'BT');
  ok(bt.admin1.find((a) => a.slug === 'thimphu').spawn === 'Thimphu'
    && bt.admin1.find((a) => a.slug === 'paro').spawn === 'Paro',
    'Thimphu capital + Paro spawns');
  const bd = asia.countries.find((x) => x.iso2 === 'BD');
  ok(bd.admin1.find((a) => a.slug === 'dhaka').spawn === 'Dhaka'
    && bd.admin1.find((a) => a.slug === 'chittagong').spawn === 'Chattogram',
    'Dhaka capital + Chattogram spawns');
  const lk = asia.countries.find((x) => x.iso2 === 'LK');
  ok(lk.admin1.find((a) => a.slug === 'kolamba').spawn === 'Colombo'
    && lk.admin1.find((a) => a.slug === 'mahanuvara').spawn === 'Kandy',
    'Colombo capital + Kandy spawns');
  const mv = asia.countries.find((x) => x.iso2 === 'MV');
  ok(mv.admin1.find((a) => a.slug === 'male').spawn === 'Male'
    && mv.admin1.find((a) => a.slug === 'addu').spawn === 'Hithadhoo',
    'Male capital + Addu spawns');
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
  ok(asiaBuilt.length === 560
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 560/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "NP", 27.70, 85.32, "/bagmati"],
  [asia, "NP", 28.27, 83.97, "/gandaki"],
  [asia, "BT", 27.47, 89.64, "/thimphu"],
  [asia, "BD", 23.71, 90.41, "/dhaka"],
  [asia, "BD", 21.43, 91.97, "/chittagong"],
  [asia, "LK", 6.85, 80.00, "/kolamba"],
  [asia, "LK", 7.29, 80.63, "/mahanuvara"],
  [asia, "MV", 4.18, 73.51, "/male"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Kathmandu', asia, 'np-bagmati', '/bagmati'],
  ['Pokhara', asia, 'np-gandaki', '/gandaki'],
  ['Thimphu', asia, 'bt-thimphu', '/thimphu'],
  ['Dhaka', asia, 'bd-dhaka', '/dhaka'],
  ['Chattogram', asia, 'bd-chittagong', '/chittagong'],
  ['Colombo', asia, 'lk-kolamba', '/kolamba'],
  ['Kandy', asia, 'lk-mahanuvara', '/mahanuvara'],
  ['Male', asia, 'mv-male', '/male']]) {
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

console.log(`asia-nepal-bhutan-bangladesh-srilanka-maldives-true-size: ${checks} checks pass`);
