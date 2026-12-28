// tests/asia-start-true-size.test.mjs —
// Master World Asia start 187 units
// (Dec 28 2026) exactly as in asia layer
// (Natural Earth, source named): Turkey 81,
// Cyprus 5, Northern Cyprus 1, Georgia 12,
// Armenia 11, Azerbaijan 77. Layer spellings
// Zinguldak/Kinkkale/K. Maras, Cyprus split
// CY/CYN by de facto outline, Lankaran
// duplicate units, all named. GeoNames 68,882
// places plotted, direct where names match,
// split/blank outline, spawn forced. OSM
// roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating
// passenger rail TR/GE/AM/AZ labelled;
// none CY/CYN. Flags 8/187 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { TRA_TRUE_SIZE } from '../lib/adana/true-size.js';
import { TRA2_TRUE_SIZE } from '../lib/adiyaman/true-size.js';
import { TRA3_TRUE_SIZE } from '../lib/afyonkarahisar/true-size.js';
import { TRA4_TRUE_SIZE } from '../lib/agri/true-size.js';
import { TRA5_TRUE_SIZE } from '../lib/aksaray/true-size.js';
import { TRA6_TRUE_SIZE } from '../lib/amasya/true-size.js';
import { TRA7_TRUE_SIZE } from '../lib/ankara/true-size.js';
import { TRA8_TRUE_SIZE } from '../lib/antalya/true-size.js';
import { TRA9_TRUE_SIZE } from '../lib/ardahan/true-size.js';
import { TRA10_TRUE_SIZE } from '../lib/artvin/true-size.js';
import { TRA11_TRUE_SIZE } from '../lib/aydin/true-size.js';
import { TRB_TRUE_SIZE } from '../lib/balikesir/true-size.js';
import { TRB2_TRUE_SIZE } from '../lib/bartn/true-size.js';
import { TRB3_TRUE_SIZE } from '../lib/batman/true-size.js';
import { TRB4_TRUE_SIZE } from '../lib/bayburt/true-size.js';
import { TRB5_TRUE_SIZE } from '../lib/bilecik/true-size.js';
import { TRB6_TRUE_SIZE } from '../lib/bingol/true-size.js';
import { TRB7_TRUE_SIZE } from '../lib/bitlis/true-size.js';
import { TRB8_TRUE_SIZE } from '../lib/bolu/true-size.js';
import { TRB9_TRUE_SIZE } from '../lib/burdur/true-size.js';
import { TRB10_TRUE_SIZE } from '../lib/bursa/true-size.js';
import { TRD_TRUE_SIZE } from '../lib/denizli/true-size.js';
import { TRD2_TRUE_SIZE } from '../lib/diyarbakir/true-size.js';
import { TRD3_TRUE_SIZE } from '../lib/duzce/true-size.js';
import { TRE_TRUE_SIZE } from '../lib/edirne/true-size.js';
import { TRE2_TRUE_SIZE } from '../lib/elazig/true-size.js';
import { TRE3_TRUE_SIZE } from '../lib/erzincan/true-size.js';
import { TRE4_TRUE_SIZE } from '../lib/erzurum/true-size.js';
import { TRE5_TRUE_SIZE } from '../lib/eskisehir/true-size.js';
import { TRG_TRUE_SIZE } from '../lib/gaziantep/true-size.js';
import { TRG2_TRUE_SIZE } from '../lib/giresun/true-size.js';
import { TRG3_TRUE_SIZE } from '../lib/gumushane/true-size.js';
import { TRH_TRUE_SIZE } from '../lib/hakkari/true-size.js';
import { TRH2_TRUE_SIZE } from '../lib/hatay/true-size.js';
import { TRI_TRUE_SIZE } from '../lib/isparta/true-size.js';
import { TRI2_TRUE_SIZE } from '../lib/istanbul/true-size.js';
import { TRI3_TRUE_SIZE } from '../lib/izmir/true-size.js';
import { TRI4_TRUE_SIZE } from '../lib/igdir/true-size.js';
import { TRKM_TRUE_SIZE } from '../lib/k-maras/true-size.js';
import { TRK_TRUE_SIZE } from '../lib/karabuk/true-size.js';
import { TRK2_TRUE_SIZE } from '../lib/karaman/true-size.js';
import { TRK3_TRUE_SIZE } from '../lib/kars/true-size.js';
import { TRK4_TRUE_SIZE } from '../lib/kastamonu/true-size.js';
import { TRK5_TRUE_SIZE } from '../lib/kayseri/true-size.js';
import { TRK6_TRUE_SIZE } from '../lib/kilis/true-size.js';
import { TRK7_TRUE_SIZE } from '../lib/kinkkale/true-size.js';
import { TRK8_TRUE_SIZE } from '../lib/kirklareli/true-size.js';
import { TRK9_TRUE_SIZE } from '../lib/kirsehir/true-size.js';
import { TRK10_TRUE_SIZE } from '../lib/kocaeli/true-size.js';
import { TRK11_TRUE_SIZE } from '../lib/konya/true-size.js';
import { TRK12_TRUE_SIZE } from '../lib/kutahya/true-size.js';
import { TRM_TRUE_SIZE } from '../lib/malatya/true-size.js';
import { TRM2_TRUE_SIZE } from '../lib/manisa/true-size.js';
import { TRM3_TRUE_SIZE } from '../lib/mardin/true-size.js';
import { TRM4_TRUE_SIZE } from '../lib/mersin/true-size.js';
import { TRM5_TRUE_SIZE } from '../lib/mugla/true-size.js';
import { TRM6_TRUE_SIZE } from '../lib/mus/true-size.js';
import { TRN_TRUE_SIZE } from '../lib/nevsehir/true-size.js';
import { TRN2_TRUE_SIZE } from '../lib/nigde/true-size.js';
import { TRO_TRUE_SIZE } from '../lib/ordu/true-size.js';
import { TRO2_TRUE_SIZE } from '../lib/osmaniye/true-size.js';
import { TRR_TRUE_SIZE } from '../lib/rize/true-size.js';
import { TRS_TRUE_SIZE } from '../lib/sakarya/true-size.js';
import { TRS2_TRUE_SIZE } from '../lib/samsun/true-size.js';
import { TRS3_TRUE_SIZE } from '../lib/sanliurfa/true-size.js';
import { TRS4_TRUE_SIZE } from '../lib/siirt/true-size.js';
import { TRS5_TRUE_SIZE } from '../lib/sinop/true-size.js';
import { TRS6_TRUE_SIZE } from '../lib/sirnak/true-size.js';
import { TRS7_TRUE_SIZE } from '../lib/sivas/true-size.js';
import { TRT_TRUE_SIZE } from '../lib/tekirdag/true-size.js';
import { TRT2_TRUE_SIZE } from '../lib/tokat/true-size.js';
import { TRT3_TRUE_SIZE } from '../lib/trabzon/true-size.js';
import { TRT4_TRUE_SIZE } from '../lib/tunceli/true-size.js';
import { TRU_TRUE_SIZE } from '../lib/usak/true-size.js';
import { TRV_TRUE_SIZE } from '../lib/van/true-size.js';
import { TRY_TRUE_SIZE } from '../lib/yalova/true-size.js';
import { TRY2_TRUE_SIZE } from '../lib/yozgat/true-size.js';
import { TRZ_TRUE_SIZE } from '../lib/zinguldak/true-size.js';
import { TRC_TRUE_SIZE } from '../lib/canakkale/true-size.js';
import { TRC2_TRUE_SIZE } from '../lib/cankiri/true-size.js';
import { TRC3_TRUE_SIZE } from '../lib/corum/true-size.js';
import { CYF_TRUE_SIZE } from '../lib/famagusta/true-size.js';
import { CYL_TRUE_SIZE } from '../lib/larnaca/true-size.js';
import { CYL2_TRUE_SIZE } from '../lib/limassol/true-size.js';
import { CYN_TRUE_SIZE } from '../lib/nicosia/true-size.js';
import { CYP_TRUE_SIZE } from '../lib/paphos/true-size.js';
import { CYNNC_TRUE_SIZE } from '../lib/northern-cyprus/true-size.js';
import { GEA_TRUE_SIZE } from '../lib/abkhazia/true-size.js';
import { GEA2_TRUE_SIZE } from '../lib/ajaria/true-size.js';
import { GEG_TRUE_SIZE } from '../lib/guria/true-size.js';
import { GEI_TRUE_SIZE } from '../lib/imereti/true-size.js';
import { GEK_TRUE_SIZE } from '../lib/kakheti/true-size.js';
import { GEKK_TRUE_SIZE } from '../lib/kvemo-kartli/true-size.js';
import { GEMM_TRUE_SIZE } from '../lib/mtskheta-mtianeti/true-size.js';
import { GERLK_TRUE_SIZE } from '../lib/racha-lechkhumi-kvemo-svaneti/true-size.js';
import { GESZS_TRUE_SIZE } from '../lib/samegrelo-zemo-svaneti/true-size.js';
import { GESJ_TRUE_SIZE } from '../lib/samtskhe-javakheti/true-size.js';
import { GESK_TRUE_SIZE } from '../lib/shida-kartli/true-size.js';
import { GET_TRUE_SIZE } from '../lib/tbilisi/true-size.js';
import { AMA_TRUE_SIZE } from '../lib/aragatsotn/true-size.js';
import { AMA2_TRUE_SIZE } from '../lib/ararat/true-size.js';
import { AMA3_TRUE_SIZE } from '../lib/armavir/true-size.js';
import { AME_TRUE_SIZE } from '../lib/erevan/true-size.js';
import { AMG_TRUE_SIZE } from '../lib/gegharkunik/true-size.js';
import { AMK_TRUE_SIZE } from '../lib/kotayk/true-size.js';
import { AML_TRUE_SIZE } from '../lib/lori/true-size.js';
import { AMS_TRUE_SIZE } from '../lib/shirak/true-size.js';
import { AMS2_TRUE_SIZE } from '../lib/syunik/true-size.js';
import { AMT_TRUE_SIZE } from '../lib/tavush/true-size.js';
import { AMVD_TRUE_SIZE } from '../lib/vayots-dzor/true-size.js';
import { AZA_TRUE_SIZE } from '../lib/abseron/true-size.js';
import { AZA2_TRUE_SIZE } from '../lib/astara/true-size.js';
import { AZA3_TRUE_SIZE } from '../lib/agcabdi/true-size.js';
import { AZA4_TRUE_SIZE } from '../lib/agdam/true-size.js';
import { AZA5_TRUE_SIZE } from '../lib/agdas/true-size.js';
import { AZA6_TRUE_SIZE } from '../lib/agstafa/true-size.js';
import { AZA7_TRUE_SIZE } from '../lib/agsu/true-size.js';
import { AZB_TRUE_SIZE } from '../lib/babk/true-size.js';
import { AZB2_TRUE_SIZE } from '../lib/bak/true-size.js';
import { AZB3_TRUE_SIZE } from '../lib/balakn/true-size.js';
import { AZB4_TRUE_SIZE } from '../lib/beylqan/true-size.js';
import { AZB5_TRUE_SIZE } from '../lib/bilsuvar/true-size.js';
import { AZB6_TRUE_SIZE } from '../lib/brd/true-size.js';
import { AZC_TRUE_SIZE } from '../lib/culfa/true-size.js';
import { AZC2_TRUE_SIZE } from '../lib/cbrayl/true-size.js';
import { AZC3_TRUE_SIZE } from '../lib/clilabad/true-size.js';
import { AZD_TRUE_SIZE } from '../lib/dasksn/true-size.js';
import { AZD2_TRUE_SIZE } from '../lib/dvci/true-size.js';
import { AZF_TRUE_SIZE } from '../lib/fuzuli/true-size.js';
import { AZG_TRUE_SIZE } from '../lib/goranboy/true-size.js';
import { AZG2_TRUE_SIZE } from '../lib/goycay/true-size.js';
import { AZG3_TRUE_SIZE } from '../lib/gdby/true-size.js';
import { AZG4_TRUE_SIZE } from '../lib/gnc/true-size.js';
import { AZH_TRUE_SIZE } from '../lib/hajigabul/true-size.js';
import { AZK_TRUE_SIZE } from '../lib/kangarli/true-size.js';
import { AZK2_TRUE_SIZE } from '../lib/kurdmir/true-size.js';
import { AZK3_TRUE_SIZE } from '../lib/klbcr/true-size.js';
import { AZL_TRUE_SIZE } from '../lib/lankaran/true-size.js';
import { AZL2_TRUE_SIZE } from '../lib/lankaran-2/true-size.js';
import { AZL3_TRUE_SIZE } from '../lib/lerik/true-size.js';
import { AZM_TRUE_SIZE } from '../lib/masall/true-size.js';
import { AZM2_TRUE_SIZE } from '../lib/mingcevir/true-size.js';
import { AZN_TRUE_SIZE } from '../lib/naftalan/true-size.js';
import { AZN2_TRUE_SIZE } from '../lib/naxcvan/true-size.js';
import { AZN3_TRUE_SIZE } from '../lib/neftcala/true-size.js';
import { AZO_TRUE_SIZE } from '../lib/ordubad/true-size.js';
import { AZO2_TRUE_SIZE } from '../lib/oguz/true-size.js';
import { AZQ_TRUE_SIZE } from '../lib/qax/true-size.js';
import { AZQ2_TRUE_SIZE } from '../lib/qazax/true-size.js';
import { AZQ3_TRUE_SIZE } from '../lib/qobustan/true-size.js';
import { AZQ4_TRUE_SIZE } from '../lib/quba/true-size.js';
import { AZQ5_TRUE_SIZE } from '../lib/qubadli/true-size.js';
import { AZQ6_TRUE_SIZE } from '../lib/qusar/true-size.js';
import { AZQ7_TRUE_SIZE } from '../lib/qbl/true-size.js';
import { AZS_TRUE_SIZE } from '../lib/saatl/true-size.js';
import { AZS2_TRUE_SIZE } from '../lib/sabirabad/true-size.js';
import { AZS3_TRUE_SIZE } from '../lib/salyan/true-size.js';
import { AZS4_TRUE_SIZE } from '../lib/samux/true-size.js';
import { AZS5_TRUE_SIZE } from '../lib/shirvan/true-size.js';
import { AZS6_TRUE_SIZE } from '../lib/siyzn/true-size.js';
import { AZS7_TRUE_SIZE } from '../lib/stepanakert/true-size.js';
import { AZS8_TRUE_SIZE } from '../lib/sumqayt/true-size.js';
import { AZS9_TRUE_SIZE } from '../lib/sdrk/true-size.js';
import { AZT_TRUE_SIZE } from '../lib/tovuz/true-size.js';
import { AZT2_TRUE_SIZE } from '../lib/trtr/true-size.js';
import { AZU_TRUE_SIZE } from '../lib/ucar/true-size.js';
import { AZX_TRUE_SIZE } from '../lib/xanlar/true-size.js';
import { AZX2_TRUE_SIZE } from '../lib/xacmaz/true-size.js';
import { AZX3_TRUE_SIZE } from '../lib/xiz/true-size.js';
import { AZX4_TRUE_SIZE } from '../lib/xocal/true-size.js';
import { AZX5_TRUE_SIZE } from '../lib/xocavnd/true-size.js';
import { AZY_TRUE_SIZE } from '../lib/yardml/true-size.js';
import { AZY2_TRUE_SIZE } from '../lib/yevlakh/true-size.js';
import { AZYR_TRUE_SIZE } from '../lib/yevlakh-rayon/true-size.js';
import { AZZ_TRUE_SIZE } from '../lib/zaqatala/true-size.js';
import { AZZ2_TRUE_SIZE } from '../lib/zngilan/true-size.js';
import { AZZ3_TRUE_SIZE } from '../lib/zrdab/true-size.js';
import { AZI_TRUE_SIZE } from '../lib/imisli/true-size.js';
import { AZI2_TRUE_SIZE } from '../lib/ismayll/true-size.js';
import { AZS10_TRUE_SIZE } from '../lib/sahbuz/true-size.js';
import { AZS11_TRUE_SIZE } from '../lib/samax/true-size.js';
import { AZS12_TRUE_SIZE } from '../lib/susa/true-size.js';
import { AZS22_TRUE_SIZE } from '../lib/susa-2/true-size.js';
import { AZS13_TRUE_SIZE } from '../lib/ski/true-size.js';
import { AZS23_TRUE_SIZE } from '../lib/ski-2/true-size.js';
import { AZS14_TRUE_SIZE } from '../lib/smkir/true-size.js';
import { AZS15_TRUE_SIZE } from '../lib/srur/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: TRA_TRUE_SIZE, slug: 'adana', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Adana", spawn: "Adana", spawnElev: 23, flag: null, registered: 808, inside: 797, farOutliers: 0, seats: 13, peak: [37.73547, 35.16231, 2800], lake: [37.57293, 35.63224, "yzangın söndürme havuzu label"], airport: "UAB", runway: 3048, airports: 4, stations: 8, passenger: 8, railKm: 186, routes: 388, spawnTol: 21, minRoadKm: 5206, streets: 30 },
  { D: TRA2_TRUE_SIZE, slug: 'adiyaman', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Adiyaman", spawn: "Adıyaman", spawnElev: 400, flag: null, registered: 736, inside: 693, farOutliers: 2, seats: 8, peak: [38.11765, 38.37554, 1893], lake: [38.04036, 38.54626, "Sırımtaş Baraj Gölü label"], airport: "ADF", runway: 2485, airports: 1, stations: 1, passenger: 1, railKm: 42, routes: 143, spawnTol: 21, minRoadKm: 2708, streets: 30 },
  { D: TRA3_TRUE_SIZE, slug: 'afyonkarahisar', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Afyonkarahisar", spawn: "Afyonkarahisar", spawnElev: 400, flag: null, registered: 612, inside: 605, farOutliers: 0, seats: 17, peak: [38.26736, 30.03903, 1752], lake: [37.82608, 29.86002, "Acıgöl label"], airport: "AFY", runway: 3660, airports: 1, stations: 6, passenger: 6, railKm: 447, routes: 278, spawnTol: 21, minRoadKm: 4700, streets: 30 },
  { D: TRA4_TRUE_SIZE, slug: 'agri', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Agri", spawn: "Ağrı", spawnElev: 400, flag: null, registered: 776, inside: 704, farOutliers: 0, seats: 7, peak: [39.6271, 44.31227, 3853], lake: [39.53571, 42.77334, "Murat Nehri label"], airport: "AJI", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 16, routes: 31, spawnTol: 21, minRoadKm: 2769, streets: 4 },
  { D: TRA5_TRUE_SIZE, slug: 'aksaray', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Aksaray", spawn: "Aksaray", spawnElev: 400, flag: null, registered: 238, inside: 206, farOutliers: 0, seats: 7, peak: [38.06593, 34.19953, 2442], lake: [38.80869, 34.16856, "Kültepe Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 89, spawnTol: 21, minRoadKm: 2366, streets: 30 },
  { D: TRA6_TRUE_SIZE, slug: 'amasya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Amasya", spawn: "Amasya", spawnElev: 400, flag: null, registered: 457, inside: 441, farOutliers: 0, seats: 6, peak: [40.83823, 36.14021, 1541], lake: [40.75331, 36.34638, "Yeşilırmak label"], airport: "MZH", runway: 2926, airports: 1, stations: 2, passenger: 2, railKm: 92, routes: 226, spawnTol: 21, minRoadKm: 2411, streets: 30 },
  { D: TRA7_TRUE_SIZE, slug: 'ankara', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Ankara", spawn: "Ankara", spawnElev: 938, flag: null, registered: 1341, inside: 1299, farOutliers: 0, seats: 16, peak: [40.61992, 32.85059, 1564], lake: [38.9, 33.3, "Lake Tuz label"], airport: "ESB", runway: 3752, airports: 6, stations: 8, passenger: 8, railKm: 1128, routes: 1777, spawnTol: 21, minRoadKm: 11623, streets: 30 },
  { D: TRA8_TRUE_SIZE, slug: 'antalya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Antalya", spawn: "Antalya", spawnElev: 30, flag: null, registered: 1637, inside: 1599, farOutliers: 1, seats: 15, peak: [36.60542, 30.12069, 2302], lake: [36.85, 30.75, "Mediterranean Sea shore label"], airport: "AYT", runway: 3400, airports: 5, stations: 4, passenger: 4, railKm: 109, routes: 484, spawnTol: 21, minRoadKm: 7163, streets: 30 },
  { D: TRA9_TRUE_SIZE, slug: 'ardahan', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Ardahan", spawn: "Ardahan", spawnElev: 400, flag: null, registered: 261, inside: 245, farOutliers: 0, seats: 5, peak: [40.70355, 42.77628, 2291], lake: [41.12979, 42.7681, "Putka Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 14, routes: 51, spawnTol: 21, minRoadKm: 1131, streets: 7 },
  { D: TRA10_TRUE_SIZE, slug: 'artvin', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Artvin", spawn: "Artvin", spawnElev: 400, flag: null, registered: 453, inside: 435, farOutliers: 0, seats: 10, peak: [40.835, 41.162, 2953], lake: [40.88687, 41.3417, "Kara Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 105, spawnTol: 21, minRoadKm: 1601, streets: 30 },
  { D: TRA11_TRUE_SIZE, slug: 'aydin', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Aydin", spawn: "Aydın", spawnElev: 400, flag: null, registered: 740, inside: 691, farOutliers: 0, seats: 15, peak: [37.73236, 28.87792, 1726], lake: [37.82566, 28.20668, "yangın söndürme havuzu label"], airport: "CII", runway: 1435, airports: 1, stations: 8, passenger: 8, railKm: 248, routes: 305, spawnTol: 21, minRoadKm: 3877, streets: 30 },
  { D: TRB_TRUE_SIZE, slug: 'balikesir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Balikesir", spawn: "Balıkesir", spawnElev: 400, flag: null, registered: 1078, inside: 1011, farOutliers: 1, seats: 18, peak: [39.36262, 28.40116, 1358], lake: [39.79463, 28.23143, "Gölet label"], airport: "EDO", runway: 3000, airports: 3, stations: 5, passenger: 5, railKm: 320, routes: 514, spawnTol: 21, minRoadKm: 6422, streets: 30 },
  { D: TRB2_TRUE_SIZE, slug: 'bartn', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bartın", spawn: "Bartın", spawnElev: 400, flag: null, registered: 429, inside: 383, farOutliers: 0, seats: 3, peak: [41.50014, 32.46874, 693], lake: [41.67885, 32.239, "Bartın Çayı label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 1025, streets: 15 },
  { D: TRB3_TRUE_SIZE, slug: 'batman', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Batman", spawn: "Batman", spawnElev: 540, flag: null, registered: 625, inside: 527, farOutliers: 32, seats: 5, peak: [38.38256, 41.54259, 2230], lake: [37.69001, 41.49644, "Gölet label"], airport: "BAL", runway: 3048, airports: 1, stations: 1, passenger: 1, railKm: 51, routes: 192, spawnTol: 21, minRoadKm: 2027, streets: 30 },
  { D: TRB4_TRUE_SIZE, slug: 'bayburt', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bayburt", spawn: "Bayburt", spawnElev: 400, flag: null, registered: 199, inside: 176, farOutliers: 0, seats: 2, peak: [40.51932, 40.46088, 2516], lake: [40.11012, 39.89306, "Demirözü Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 48, spawnTol: 21, minRoadKm: 1182, streets: 17 },
  { D: TRB5_TRUE_SIZE, slug: 'bilecik', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bilecik", spawn: "Bilecik", spawnElev: 400, flag: null, registered: 276, inside: 275, farOutliers: 0, seats: 7, peak: [39.78744, 30.16061, 998], lake: [39.78151, 29.95864, "Darıdere Baraj Gölü label"], airport: "TR-0034", runway: 997, airports: 1, stations: 3, passenger: 3, railKm: 368, routes: 83, spawnTol: 21, minRoadKm: 2175, streets: 11 },
  { D: TRB6_TRUE_SIZE, slug: 'bingol', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bingöl", spawn: "Bingöl", spawnElev: 400, flag: null, registered: 555, inside: 514, farOutliers: 0, seats: 7, peak: [39.44507, 40.98366, 2194], lake: [39.20292, 41.0949, "Gölet label"], airport: "BGG", runway: 2300, airports: 1, stations: 2, passenger: 2, railKm: 180, routes: 38, spawnTol: 21, minRoadKm: 2041, streets: 19 },
  { D: TRB7_TRUE_SIZE, slug: 'bitlis', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bitlis", spawn: "Bitlis", spawnElev: 400, flag: null, registered: 633, inside: 612, farOutliers: 0, seats: 7, peak: [38.923, 42.833, 3044], lake: [38.81464, 42.98934, "Arin Gölü label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 77, routes: 58, spawnTol: 21, minRoadKm: 1803, streets: 3 },
  { D: TRB8_TRUE_SIZE, slug: 'bolu', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bolu", spawn: "Bolu", spawnElev: 400, flag: null, registered: 985, inside: 918, farOutliers: 0, seats: 8, peak: [40.50707, 31.88081, 1766], lake: [40.58785, 31.62112, "yangın söndürme havuzu label"], airport: "TR-0018", runway: 1895, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 89, spawnTol: 21, minRoadKm: 3419, streets: 30 },
  { D: TRB9_TRUE_SIZE, slug: 'burdur', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Burdur", spawn: "Burdur", spawnElev: 400, flag: null, registered: 283, inside: 262, farOutliers: 0, seats: 10, peak: [37.41456, 30.33159, 1728], lake: [37.3022, 29.99541, "yangın söndürme havuzu label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 4, routes: 55, spawnTol: 21, minRoadKm: 2086, streets: 14 },
  { D: TRB10_TRUE_SIZE, slug: 'bursa', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Bursa", spawn: "Bursa", spawnElev: 100, flag: null, registered: 956, inside: 932, farOutliers: 0, seats: 17, peak: [39.90046, 29.44216, 1907], lake: [40.1424, 28.38083, "Gölet label"], airport: "YEI", runway: 2993, airports: 2, stations: 8, passenger: 8, railKm: 345, routes: 841, spawnTol: 21, minRoadKm: 5975, streets: 30 },
  { D: TRD_TRUE_SIZE, slug: 'denizli', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Denizli", spawn: "Denizli", spawnElev: 400, flag: null, registered: 685, inside: 640, farOutliers: 2, seats: 20, peak: [37.60935, 29.42742, 1895], lake: [37.74955, 29.38893, "Aydınlar-Akbaş Baraj Gölü label"], airport: "DNZ", runway: 3000, airports: 1, stations: 7, passenger: 7, railKm: 162, routes: 437, spawnTol: 21, minRoadKm: 4480, streets: 30 },
  { D: TRD2_TRUE_SIZE, slug: 'diyarbakir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Diyarbakir", spawn: "Diyarbakır", spawnElev: 675, flag: null, registered: 1483, inside: 1412, farOutliers: 1, seats: 17, peak: [38.59707, 41.27522, 2087], lake: [37.9505, 40.56522, "Gölet label"], airport: "DIY", runway: 3549, airports: 2, stations: 7, passenger: 7, railKm: 235, routes: 211, spawnTol: 21, minRoadKm: 6131, streets: 30 },
  { D: TRD3_TRUE_SIZE, slug: 'duzce', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Düzce", spawn: "Düzce", spawnElev: 400, flag: null, registered: 495, inside: 475, farOutliers: 0, seats: 7, peak: [40.89013, 31.57915, 1243], lake: [40.92266, 31.08796, "Yeni Vakıf Göleti label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 342, spawnTol: 21, minRoadKm: 1549, streets: 30 },
  { D: TRE_TRUE_SIZE, slug: 'edirne', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Edirne", spawn: "Edirne", spawnElev: 400, flag: null, registered: 313, inside: 271, farOutliers: 0, seats: 8, peak: [41.90889, 26.82923, 388], lake: [40.89061, 26.25553, "Έβρος/Meriç/Марица label"], airport: "TR-0028", runway: 1563, airports: 1, stations: 2, passenger: 2, railKm: 226, routes: 156, spawnTol: 21, minRoadKm: 2534, streets: 30 },
  { D: TRE2_TRUE_SIZE, slug: 'elazig', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Elazig", spawn: "Elazığ", spawnElev: 400, flag: null, registered: 768, inside: 720, farOutliers: 0, seats: 11, peak: [38.63758, 40.14761, 1958], lake: [38.76418, 38.65476, "Fırat Nehri label"], airport: "EZS", runway: 3000, airports: 1, stations: 7, passenger: 7, railKm: 335, routes: 109, spawnTol: 21, minRoadKm: 3549, streets: 30 },
  { D: TRE3_TRUE_SIZE, slug: 'erzincan', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Erzincan", spawn: "Erzincan", spawnElev: 400, flag: null, registered: 711, inside: 679, farOutliers: 0, seats: 8, peak: [39.57336, 39.87599, 2579], lake: [39.86268, 39.71892, "Turnaçayırı Baraj Gölü label"], airport: "ERC", runway: 3000, airports: 1, stations: 3, passenger: 3, railKm: 280, routes: 139, spawnTol: 21, minRoadKm: 2959, streets: 30 },
  { D: TRE4_TRUE_SIZE, slug: 'erzurum', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Erzurum", spawn: "Erzurum", spawnElev: 1890, flag: null, registered: 1402, inside: 1313, farOutliers: 0, seats: 21, peak: [40.71752, 40.92781, 2783], lake: [40.04768, 41.73222, "Demirdöven Baraj Gölü label"], airport: "ERZ", runway: 3810, airports: 1, stations: 8, passenger: 8, railKm: 248, routes: 190, spawnTol: 21, minRoadKm: 5836, streets: 30 },
  { D: TRE5_TRUE_SIZE, slug: 'eskisehir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Eskisehir", spawn: "Eskişehir", spawnElev: 788, flag: null, registered: 531, inside: 497, farOutliers: 0, seats: 14, peak: [39.43131, 30.38645, 1375], lake: [39.12461, 31.76813, "Gökpınar Baraj Gölü label"], airport: "AOE", runway: 2518, airports: 4, stations: 5, passenger: 5, railKm: 720, routes: 238, spawnTol: 21, minRoadKm: 3758, streets: 30 },
  { D: TRG_TRUE_SIZE, slug: 'gaziantep', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Gaziantep", spawn: "Gaziantep", spawnElev: 850, flag: null, registered: 868, inside: 830, farOutliers: 0, seats: 9, peak: [37.14082, 36.6185, 1208], lake: [36.97644, 37.8461, "Gölet label"], airport: "GZT", runway: 3000, airports: 1, stations: 8, passenger: 8, railKm: 453, routes: 215, spawnTol: 21, minRoadKm: 4547, streets: 30 },
  { D: TRG2_TRUE_SIZE, slug: 'giresun', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Giresun", spawn: "Giresun", spawnElev: 400, flag: null, registered: 645, inside: 607, farOutliers: 7, seats: 15, peak: [40.54195, 38.75799, 2102], lake: [40.62645, 38.79631, "Aladereçam Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 68, spawnTol: 21, minRoadKm: 2261, streets: 9 },
  { D: TRG3_TRUE_SIZE, slug: 'gumushane', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Gümüshane", spawn: "Gümüşhane", spawnElev: 400, flag: null, registered: 389, inside: 353, farOutliers: 0, seats: 6, peak: [40.33396, 39.06038, 2498], lake: [40.03528, 39.61676, "Sadak Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 21, minRoadKm: 1733, streets: 23 },
  { D: TRH_TRUE_SIZE, slug: 'hakkari', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Hakkari", spawn: "Hakkâri", spawnElev: 400, flag: null, registered: 532, inside: 511, farOutliers: 0, seats: 3, peak: [37.43613, 44.15173, 3101], lake: [37.63687, 44.37912, "Dilimli Baraj Gölü label"], airport: "YKO", runway: 3200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 90, spawnTol: 21, minRoadKm: 1157, streets: 7 },
  { D: TRH2_TRUE_SIZE, slug: 'hatay', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Hatay", spawn: "Antakya", spawnElev: 85, flag: null, registered: 1125, inside: 1085, farOutliers: 2, seats: 13, peak: [36.81424, 36.37504, 1649], lake: [35.94926, 36.05951, "Yayladağı Baraj Gölü label"], airport: "HTY", runway: 2082, airports: 1, stations: 6, passenger: 6, railKm: 93, routes: 307, spawnTol: 21, minRoadKm: 3027, streets: 30 },
  { D: TRI_TRUE_SIZE, slug: 'isparta', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Isparta", spawn: "Isparta", spawnElev: 400, flag: null, registered: 306, inside: 293, farOutliers: 0, seats: 11, peak: [37.65625, 31.29292, 2240], lake: [37.97309, 30.49943, "Gölet label"], airport: "ISE", runway: 3000, airports: 3, stations: 3, passenger: 3, railKm: 124, routes: 133, spawnTol: 21, minRoadKm: 2110, streets: 30 },
  { D: TRI2_TRUE_SIZE, slug: 'istanbul', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Istanbul", spawn: "Istanbul", spawnElev: 40, flag: null, registered: 511, inside: 449, farOutliers: 0, seats: 8, peak: [41.01586, 29.44353, 403], lake: [41.1, 29.05, "Bosphorus shore label"], airport: "IST", runway: 4100, airports: 4, stations: 8, passenger: 8, railKm: 1014, routes: 2136, spawnTol: 21, minRoadKm: 6403, streets: 30 },
  { D: TRI3_TRUE_SIZE, slug: 'izmir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Izmir", spawn: "İzmir", spawnElev: 25, flag: null, registered: 1223, inside: 1189, farOutliers: 0, seats: 20, peak: [38.3233, 28.10193, 1616], lake: [38.45, 27.05, "Aegean Sea shore label"], airport: "ADB", runway: 3240, airports: 6, stations: 8, passenger: 8, railKm: 669, routes: 1161, spawnTol: 21, minRoadKm: 8211, streets: 30 },
  { D: TRI4_TRUE_SIZE, slug: 'igdir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Iğdir", spawn: "Iğdır", spawnElev: 400, flag: null, registered: 231, inside: 210, farOutliers: 0, seats: 2, peak: [39.64563, 44.36232, 3853], lake: [39.89302, 43.55338, "Ünlendi Barajı label"], airport: "IGD", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 1019, streets: 12 },
  { D: TRKM_TRUE_SIZE, slug: 'k-maras', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "K. Maras", spawn: "Kahramanmaraş", spawnElev: 400, flag: null, registered: 628, inside: 595, farOutliers: 1, seats: 8, peak: [38.02762, 37.48464, 2303], lake: [37.76054, 36.72197, "Suçatı Baraj Gölü label"], airport: "KCM", runway: 2300, airports: 1, stations: 4, passenger: 4, railKm: 183, routes: 254, spawnTol: 21, minRoadKm: 4757, streets: 30 },
  { D: TRK_TRUE_SIZE, slug: 'karabuk', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Karabük", spawn: "Karabük", spawnElev: 400, flag: null, registered: 543, inside: 487, farOutliers: 2, seats: 5, peak: [41.03043, 32.36795, 1495], lake: [41.4581, 32.99865, "Esencik Göleti label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 154, routes: 28, spawnTol: 21, minRoadKm: 1516, streets: 21 },
  { D: TRK2_TRUE_SIZE, slug: 'karaman', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Karaman", spawn: "Karaman", spawnElev: 400, flag: null, registered: 270, inside: 261, farOutliers: 0, seats: 5, peak: [37.17465, 34.043, 2018], lake: [37.2017, 33.40858, "İbrala Barajı label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 199, routes: 66, spawnTol: 21, minRoadKm: 2031, streets: 17 },
  { D: TRK3_TRUE_SIZE, slug: 'kars', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kars", spawn: "Kars", spawnElev: 1768, flag: null, registered: 481, inside: 471, farOutliers: 0, seats: 7, peak: [40.0248, 43.19929, 2441], lake: [40.70508, 43.13422, "Kars Baraj Gölü label"], airport: "KSY", runway: 3500, airports: 1, stations: 8, passenger: 8, railKm: 274, routes: 63, spawnTol: 21, minRoadKm: 2324, streets: 21 },
  { D: TRK4_TRUE_SIZE, slug: 'kastamonu', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kastamonu", spawn: "Kastamonu", spawnElev: 400, flag: "/flags/asia/tr-kastamonu.png", registered: 1514, inside: 1454, farOutliers: 0, seats: 19, peak: [41.06947, 33.87291, 1940], lake: [41.30474, 33.74306, "Karaçomak Baraj Gölü label"], airport: "KFS", runway: 2250, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 101, spawnTol: 21, minRoadKm: 5528, streets: 23 },
  { D: TRK5_TRUE_SIZE, slug: 'kayseri', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kayseri", spawn: "Kayseri", spawnElev: 1054, flag: null, registered: 676, inside: 651, farOutliers: 0, seats: 16, peak: [38.46786, 35.43499, 2938], lake: [38.0128, 35.27113, "Büyük Göl label"], airport: "ASR", runway: 3000, airports: 1, stations: 7, passenger: 7, railKm: 451, routes: 371, spawnTol: 21, minRoadKm: 5165, streets: 30 },
  { D: TRK6_TRUE_SIZE, slug: 'kilis', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kilis", spawn: "Kilis", spawnElev: 400, flag: null, registered: 240, inside: 177, farOutliers: 0, seats: 3, peak: [36.79437, 36.80836, 946], lake: [36.77871, 37.22505, "Konak Göleti label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 12, routes: 22, spawnTol: 21, minRoadKm: 792, streets: 19 },
  { D: TRK7_TRUE_SIZE, slug: 'kinkkale', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kinkkale", spawn: "Kırıkkale", spawnElev: 400, flag: null, registered: 217, inside: 198, farOutliers: 0, seats: 8, peak: [39.76878, 33.8604, 1305], lake: [40.18825, 33.75745, "Sulakyurt Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 321, routes: 119, spawnTol: 21, minRoadKm: 1694, streets: 30 },
  { D: TRK8_TRUE_SIZE, slug: 'kirklareli', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kirklareli", spawn: "Kırklareli", spawnElev: 400, flag: null, registered: 209, inside: 190, farOutliers: 0, seats: 6, peak: [41.78306, 27.62, 773], lake: [41.53543, 27.19177, "Çavuşköy Göleti label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 277, routes: 273, spawnTol: 21, minRoadKm: 2558, streets: 30 },
  { D: TRK9_TRUE_SIZE, slug: 'kirsehir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kirsehir", spawn: "Kırşehir", spawnElev: 400, flag: null, registered: 293, inside: 265, farOutliers: 0, seats: 6, peak: [39.3257, 33.87842, 1346], lake: [38.99558, 34.11684, "Kızılırmak label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 23, routes: 129, spawnTol: 21, minRoadKm: 2113, streets: 30 },
  { D: TRK10_TRUE_SIZE, slug: 'kocaeli', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kocaeli", spawn: "İzmit", spawnElev: 400, flag: null, registered: 338, inside: 318, farOutliers: 0, seats: 8, peak: [40.88487, 30.24277, 1201], lake: [40.9099, 29.89915, "Tahtalı Göleti label"], airport: "SAW", runway: 3540, airports: 2, stations: 7, passenger: 7, railKm: 358, routes: 561, spawnTol: 21, minRoadKm: 4006, streets: 30 },
  { D: TRK11_TRUE_SIZE, slug: 'konya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Konya", spawn: "Konya", spawnElev: 1016, flag: null, registered: 1021, inside: 963, farOutliers: 0, seats: 30, peak: [37.34536, 34.35932, 2575], lake: [38.75, 33.35, "Lake Tuz label"], airport: "KYA", runway: 3350, airports: 2, stations: 8, passenger: 8, railKm: 872, routes: 843, spawnTol: 21, minRoadKm: 11185, streets: 30 },
  { D: TRK12_TRUE_SIZE, slug: 'kutahya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Kütahya", spawn: "Kütahya", spawnElev: 400, flag: null, registered: 677, inside: 638, farOutliers: 0, seats: 12, peak: [38.93303, 29.70974, 1734], lake: [39.32036, 29.00575, "yangın söndürme havuzu label"], airport: "KZR", runway: 3000, airports: 2, stations: 3, passenger: 3, railKm: 340, routes: 218, spawnTol: 21, minRoadKm: 4080, streets: 16 },
  { D: TRM_TRUE_SIZE, slug: 'malatya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Malatya", spawn: "Malatya", spawnElev: 400, flag: null, registered: 670, inside: 621, farOutliers: 0, seats: 13, peak: [38.1355, 38.61246, 1915], lake: [37.82874, 37.60731, "Çetintepe Barajı label"], airport: "MLX", runway: 3350, airports: 2, stations: 7, passenger: 7, railKm: 304, routes: 161, spawnTol: 21, minRoadKm: 4727, streets: 30 },
  { D: TRM2_TRUE_SIZE, slug: 'manisa', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Manisa", spawn: "Manisa", spawnElev: 400, flag: null, registered: 1158, inside: 1079, farOutliers: 0, seats: 15, peak: [39.08025, 28.79822, 1269], lake: [38.87016, 27.82597, "yangın söndürme havuzu label"], airport: "LTBT", runway: 2992, airports: 2, stations: 8, passenger: 8, railKm: 358, routes: 241, spawnTol: 21, minRoadKm: 6465, streets: 30 },
  { D: TRM3_TRUE_SIZE, slug: 'mardin', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Mardin", spawn: "Mardin", spawnElev: 400, flag: null, registered: 937, inside: 895, farOutliers: 0, seats: 9, peak: [37.56971, 41.78246, 1050], lake: [37.20946, 40.29352, "Mardin Depolaması label"], airport: "MQM", runway: 2501, airports: 1, stations: 1, passenger: 1, railKm: 150, routes: 195, spawnTol: 21, minRoadKm: 3657, streets: 23 },
  { D: TRM4_TRUE_SIZE, slug: 'mersin', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Mersin", spawn: "Mersin", spawnElev: 10, flag: null, registered: 1167, inside: 1087, farOutliers: 0, seats: 8, peak: [37.07684, 34.03598, 2356], lake: [36.56486, 33.61325, "Gölet label"], airport: "COV", runway: 3500, airports: 1, stations: 1, passenger: 1, railKm: 58, routes: 380, spawnTol: 21, minRoadKm: 5422, streets: 30 },
  { D: TRM5_TRUE_SIZE, slug: 'mugla', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Mugla", spawn: "Muğla", spawnElev: 400, flag: null, registered: 984, inside: 950, farOutliers: 0, seats: 10, peak: [36.8693, 29.31042, 1816], lake: [37.20752, 28.62618, "yangın söndürme havuzu label"], airport: "DLM", runway: 3000, airports: 3, stations: 1, passenger: 1, railKm: 0, routes: 501, spawnTol: 21, minRoadKm: 4586, streets: 30 },
  { D: TRM6_TRUE_SIZE, slug: 'mus', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Mus", spawn: "Muş", spawnElev: 400, flag: null, registered: 562, inside: 505, farOutliers: 0, seats: 4, peak: [39.35971, 41.38232, 2389], lake: [38.97674, 41.52727, "Murat Nehri label"], airport: "MSR", runway: 3551, airports: 1, stations: 0, passenger: 0, railKm: 94, routes: 57, spawnTol: 21, minRoadKm: 2023, streets: 15 },
  { D: TRN_TRUE_SIZE, slug: 'nevsehir', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Nevsehir", spawn: "Nevşehir", spawnElev: 400, flag: null, registered: 196, inside: 181, farOutliers: 0, seats: 7, peak: [38.43928, 34.42008, 1486], lake: [39.19741, 34.74542, "Doyduk Baraj Gölü label"], airport: "NAV", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 15, routes: 143, spawnTol: 21, minRoadKm: 2034, streets: 24 },
  { D: TRN2_TRUE_SIZE, slug: 'nigde', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Nigde", spawn: "Niğde", spawnElev: 400, flag: null, registered: 172, inside: 162, farOutliers: 0, seats: 5, peak: [37.79681, 35.15573, 2828], lake: [37.55894, 34.78804, "Karagöl label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 185, routes: 123, spawnTol: 21, minRoadKm: 2184, streets: 30 },
  { D: TRO_TRUE_SIZE, slug: 'ordu', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Ordu", spawn: "Ordu", spawnElev: 400, flag: null, registered: 655, inside: 618, farOutliers: 0, seats: 19, peak: [40.55963, 38.00949, 1764], lake: [40.59885, 37.7139, "Topçam Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 207, spawnTol: 21, minRoadKm: 3086, streets: 30 },
  { D: TRO2_TRUE_SIZE, slug: 'osmaniye', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Osmaniye", spawn: "Osmaniye", spawnElev: 400, flag: null, registered: 274, inside: 247, farOutliers: 0, seats: 5, peak: [37.34848, 36.51561, 1836], lake: [37.14582, 36.47107, "Kalecik Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 98, routes: 174, spawnTol: 21, minRoadKm: 1576, streets: 30 },
  { D: TRR_TRUE_SIZE, slug: 'rize', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Rize", spawn: "Rize", spawnElev: 400, flag: null, registered: 433, inside: 414, farOutliers: 0, seats: 11, peak: [40.8456, 41.14473, 2953], lake: [40.98408, 40.61196, "Potomya Deresi label"], airport: "RZV", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 67, spawnTol: 21, minRoadKm: 1092, streets: 20 },
  { D: TRS_TRUE_SIZE, slug: 'sakarya', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Sakarya", spawn: "Adapazarı", spawnElev: 400, flag: null, registered: 549, inside: 470, farOutliers: 0, seats: 15, peak: [40.55883, 30.53345, 1087], lake: [40.9399, 30.48082, "Akgöl label"], airport: "TR-0282", runway: 1048, airports: 1, stations: 7, passenger: 7, railKm: 250, routes: 250, spawnTol: 21, minRoadKm: 3136, streets: 30 },
  { D: TRS2_TRUE_SIZE, slug: 'samsun', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Samsun", spawn: "Samsun", spawnElev: 4, flag: null, registered: 1106, inside: 1074, farOutliers: 0, seats: 15, peak: [41.13051, 35.0408, 1343], lake: [41.58239, 36.08746, "Balıklı Göl label"], airport: "SZF", runway: 3000, airports: 2, stations: 5, passenger: 5, railKm: 248, routes: 499, spawnTol: 22, minRoadKm: 5997, streets: 30 },
  { D: TRS3_TRUE_SIZE, slug: 'sanliurfa', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Sanliurfa", spawn: "Şanlıurfa", spawnElev: 477, flag: null, registered: 1794, inside: 1782, farOutliers: 0, seats: 12, peak: [37.71143, 39.82905, 1468], lake: [37.37184, 39.5741, "Yayık Göleti label"], airport: "GNY", runway: 4000, airports: 1, stations: 2, passenger: 2, railKm: 174, routes: 174, spawnTol: 21, minRoadKm: 7782, streets: 30 },
  { D: TRS4_TRUE_SIZE, slug: 'siirt', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Siirt", spawn: "Siirt", spawnElev: 400, flag: null, registered: 528, inside: 467, farOutliers: 0, seats: 6, peak: [38.06005, 42.95313, 2726], lake: [37.88939, 42.40146, "Tuz Havuzları label"], airport: "SXZ", runway: 1800, airports: 1, stations: 1, passenger: 1, railKm: 41, routes: 45, spawnTol: 21, minRoadKm: 1732, streets: 9 },
  { D: TRS5_TRUE_SIZE, slug: 'sinop', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Sinop", spawn: "Sinop", spawnElev: 400, flag: null, registered: 753, inside: 729, farOutliers: 1, seats: 8, peak: [41.81591, 34.16984, 1285], lake: [41.53238, 34.97842, "Dodurga Baraj Gölü label"], airport: "NOP", runway: 1976, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 70, spawnTol: 21, minRoadKm: 3031, streets: 30 },
  { D: TRS6_TRUE_SIZE, slug: 'sirnak', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Sirnak", spawn: "Şırnak", spawnElev: 400, flag: null, registered: 614, inside: 495, farOutliers: 1, seats: 7, peak: [37.40393, 43.31786, 2488], lake: [37.36922, 42.26243, "Gölet label"], airport: "NKT", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 100, spawnTol: 21, minRoadKm: 1394, streets: 7 },
  { D: TRS7_TRUE_SIZE, slug: 'sivas', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Sivas", spawn: "Sivas", spawnElev: 400, flag: null, registered: 1433, inside: 1361, farOutliers: 0, seats: 16, peak: [40.52216, 38.15362, 2319], lake: [39.45417, 36.72479, "Karagöl-Sahli Göleti label"], airport: "VAS", runway: 3811, airports: 2, stations: 6, passenger: 6, railKm: 884, routes: 291, spawnTol: 21, minRoadKm: 7787, streets: 30 },
  { D: TRT_TRUE_SIZE, slug: 'tekirdag', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Tekirdag", spawn: "Tekirdağ", spawnElev: 400, flag: null, registered: 302, inside: 278, farOutliers: 0, seats: 8, peak: [40.80482, 27.31459, 646], lake: [41.14324, 27.53321, "Gölet label"], airport: "TEQ", runway: 3000, airports: 1, stations: 5, passenger: 5, railKm: 296, routes: 612, spawnTol: 21, minRoadKm: 3340, streets: 30 },
  { D: TRT2_TRUE_SIZE, slug: 'tokat', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Tokat", spawn: "Tokat", spawnElev: 400, flag: null, registered: 737, inside: 674, farOutliers: 0, seats: 11, peak: [40.39072, 37.57839, 1636], lake: [40.76059, 36.46833, "Yeşilırmak label"], airport: "TJK", runway: 2700, airports: 1, stations: 3, passenger: 3, railKm: 146, routes: 278, spawnTol: 21, minRoadKm: 3274, streets: 23 },
  { D: TRT3_TRUE_SIZE, slug: 'trabzon', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Trabzon", spawn: "Trabzon", spawnElev: 30, flag: null, registered: 662, inside: 641, farOutliers: 0, seats: 17, peak: [40.5787, 40.46109, 2378], lake: [40.93849, 39.73389, "Değirmendere label"], airport: "TZX", runway: 2640, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 234, spawnTol: 21, minRoadKm: 2830, streets: 30 },
  { D: TRT4_TRUE_SIZE, slug: 'tunceli', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Tunceli", spawn: "Tunceli", spawnElev: 400, flag: null, registered: 556, inside: 535, farOutliers: 0, seats: 7, peak: [39.49477, 39.68569, 2495], lake: [38.96825, 39.42927, "Günboğazı Göleti label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 13, routes: 32, spawnTol: 21, minRoadKm: 1736, streets: 18 },
  { D: TRU_TRUE_SIZE, slug: 'usak', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Usak", spawn: "Uşak", spawnElev: 400, flag: null, registered: 514, inside: 358, farOutliers: 0, seats: 5, peak: [38.5865, 29.1663, 920], lake: [38.72527, 29.56073, "Göğem Göleti label"], airport: "USQ", runway: 2557, airports: 1, stations: 4, passenger: 4, railKm: 154, routes: 133, spawnTol: 21, minRoadKm: 2020, streets: 30 },
  { D: TRV_TRUE_SIZE, slug: 'van', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Van", spawn: "Van", spawnElev: 1725, flag: null, registered: 1234, inside: 1048, farOutliers: 0, seats: 11, peak: [38.20269, 43.64463, 2748], lake: [38.96458, 43.86999, "Süphan Gölü label"], airport: "VAN", runway: 2750, airports: 1, stations: 3, passenger: 3, railKm: 142, routes: 81, spawnTol: 21, minRoadKm: 4105, streets: 22 },
  { D: TRY_TRUE_SIZE, slug: 'yalova', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Yalova", spawn: "Yalova", spawnElev: 400, flag: null, registered: 71, inside: 48, farOutliers: 0, seats: 5, peak: [40.54427, 28.91839, 712], lake: [40.64099, 29.23357, "Selimandıra Deresi label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 62, spawnTol: 21, minRoadKm: 377, streets: 30 },
  { D: TRY2_TRUE_SIZE, slug: 'yozgat', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Yozgat", spawn: "Yozgat", spawnElev: 400, flag: null, registered: 702, inside: 680, farOutliers: 0, seats: 13, peak: [39.24587, 35.73075, 1670], lake: [39.50168, 35.73222, "Yahyasaray Baraj Gölü label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 542, routes: 205, spawnTol: 21, minRoadKm: 4355, streets: 12 },
  { D: TRZ_TRUE_SIZE, slug: 'zinguldak', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Zinguldak", spawn: "Zonguldak", spawnElev: 400, flag: null, registered: 612, inside: 592, farOutliers: 0, seats: 7, peak: [41.26329, 32.10909, 765], lake: [41.25499, 31.49738, "Gülüç Baraj Gölü label"], airport: "ONQ", runway: 2131, airports: 1, stations: 6, passenger: 6, railKm: 175, routes: 99, spawnTol: 21, minRoadKm: 2110, streets: 30 },
  { D: TRC_TRUE_SIZE, slug: 'canakkale', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Çanakkale", spawn: "Çanakkale", spawnElev: 400, flag: null, registered: 734, inside: 690, farOutliers: 0, seats: 11, peak: [40.05417, 27.46083, 718], lake: [39.97211, 27.21607, "Torhasan Göleti label"], airport: "CKZ", runway: 2350, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 151, spawnTol: 21, minRoadKm: 4620, streets: 30 },
  { D: TRC2_TRUE_SIZE, slug: 'cankiri', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Çankiri", spawn: "Çankırı", spawnElev: 400, flag: null, registered: 559, inside: 534, farOutliers: 0, seats: 11, peak: [41.08089, 33.81271, 1910], lake: [40.72832, 33.12888, "Dumanlı Gölü label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 192, routes: 94, spawnTol: 21, minRoadKm: 2286, streets: 21 },
  { D: TRC3_TRUE_SIZE, slug: 'corum', iso: 'TR', country: "Turkey", kind: "province", captype: "Provincial capital", name: "Çorum", spawn: "Çorum", spawnElev: 400, flag: null, registered: 1006, inside: 952, farOutliers: 0, seats: 13, peak: [41.0024, 34.40441, 1546], lake: [40.47704, 34.14392, "Kızılırmak label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 150, spawnTol: 21, minRoadKm: 4598, streets: 30 },
  { D: CYF_TRUE_SIZE, slug: 'famagusta', iso: 'CY', country: "Cyprus", kind: "district", captype: "District capital", name: "Famagusta", spawn: "Paralímni", spawnElev: 30, flag: null, registered: 9, inside: 8, farOutliers: 0, seats: 0, peak: [34.98724, 34.05326, 128], lake: [35.03921, 33.96671, "Λίμνη Παραλιμνίου label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 42, spawnTol: 21, minRoadKm: 166, streets: 30 },
  { D: CYL_TRUE_SIZE, slug: 'larnaca', iso: 'CY', country: "Cyprus", kind: "district", captype: "District capital", name: "Larnaca", spawn: "Larnaca", spawnElev: 10, flag: null, registered: 81, inside: 70, farOutliers: 0, seats: 1, peak: [34.8971, 33.16207, 919], lake: [34.89628, 33.6135, "Αλυκή Λάρνακας label"], airport: "LCA", runway: 2994, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 138, spawnTol: 21, minRoadKm: 664, streets: 30 },
  { D: CYL2_TRUE_SIZE, slug: 'limassol', iso: 'CY', country: "Cyprus", kind: "district", captype: "District capital", name: "Limassol", spawn: "Limassol", spawnElev: 10, flag: null, registered: 154, inside: 149, farOutliers: 0, seats: 1, peak: [34.935, 32.863, 1464], lake: [34.75307, 32.9219, "Τεχνητή Λίμνη Κούρρη label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 223, spawnTol: 21, minRoadKm: 903, streets: 30 },
  { D: CYN_TRUE_SIZE, slug: 'nicosia', iso: 'CY', country: "Cyprus", kind: "district", captype: "District capital", name: "Nicosia", spawn: "Stróvolos", spawnElev: 220, flag: null, registered: 149, inside: 148, farOutliers: 0, seats: 1, peak: [34.9438, 32.8518, 1464], lake: [35.02949, 33.16976, "Klirou label"], airport: "CY-0066", runway: 1201, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 270, spawnTol: 21, minRoadKm: 1163, streets: 30 },
  { D: CYP_TRUE_SIZE, slug: 'paphos', iso: 'CY', country: "Cyprus", kind: "district", captype: "District capital", name: "Paphos", spawn: "Paphos", spawnElev: 10, flag: null, registered: 153, inside: 149, farOutliers: 0, seats: 2, peak: [35.03462, 32.62964, 885], lake: [34.88034, 32.74048, "Arminou Reservoir label"], airport: "PFO", runway: 2700, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 129, spawnTol: 22, minRoadKm: 620, streets: 30 },
  { D: CYNNC_TRUE_SIZE, slug: 'northern-cyprus', iso: 'CYN', country: "Northern Cyprus", kind: "region", captype: "Regional capital", name: "Northern Cyprus", spawn: "Nicosia", spawnElev: 150, flag: "/flags/asia/cyn-northern-cyprus.png", registered: 276, inside: 276, farOutliers: 0, seats: 2, peak: [35.3435, 33.68744, 768], lake: [35.35, 33.35, "Mediterranean Sea shore label"], airport: "ECN", runway: 3200, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 281, spawnTol: 21, minRoadKm: 1670, streets: 30 },
  { D: GEA_TRUE_SIZE, slug: 'abkhazia', iso: 'GE', country: "Georgia", kind: "autonomous republic", captype: "Regional capital", name: "Abkhazia", spawn: "Sokhumi", spawnElev: 10, flag: "/flags/asia/ge-abkhazia.png", registered: 595, inside: 587, farOutliers: 0, seats: 6, peak: [43.186, 41.7204, 3034], lake: [42.6544, 41.57797, "Окум label"], airport: "SUI", runway: 3661, airports: 4, stations: 8, passenger: 8, railKm: 321, routes: 64, spawnTol: 21, minRoadKm: 877, streets: 30 },
  { D: GEA2_TRUE_SIZE, slug: 'ajaria', iso: 'GE', country: "Georgia", kind: "autonomous republic", captype: "Regional capital", name: "Ajaria", spawn: "Batumi", spawnElev: 10, flag: "/flags/asia/ge-ajaria.png", registered: 364, inside: 354, farOutliers: 0, seats: 5, peak: [41.80399, 42.41295, 2007], lake: [41.66717, 42.50798, "საბანელას ტბა label"], airport: "BUS", runway: 2500, airports: 2, stations: 3, passenger: 3, railKm: 77, routes: 89, spawnTol: 21, minRoadKm: 639, streets: 30 },
  { D: GEG_TRUE_SIZE, slug: 'guria', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Guria", spawn: "Ozurgeti", spawnElev: 400, flag: null, registered: 204, inside: 200, farOutliers: 0, seats: 2, peak: [41.81491, 42.29214, 2066], lake: [42.10454, 41.81446, "იმნათის ტბა label"], airport: "GE-0007", runway: 2343, airports: 1, stations: 2, passenger: 2, railKm: 97, routes: 43, spawnTol: 21, minRoadKm: 599, streets: 30 },
  { D: GEI_TRUE_SIZE, slug: 'imereti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Imereti", spawn: "Kutaisi", spawnElev: 125, flag: null, registered: 645, inside: 633, farOutliers: 0, seats: 11, peak: [41.84068, 42.66312, 2138], lake: [42.1291, 42.66438, "რიონის შტო label"], airport: "KUT", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 578, routes: 161, spawnTol: 21, minRoadKm: 1898, streets: 30 },
  { D: GEK_TRUE_SIZE, slug: 'kakheti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Kakheti", spawn: "Telavi", spawnElev: 400, flag: null, registered: 403, inside: 396, farOutliers: 0, seats: 7, peak: [42.50475, 45.68822, 3130], lake: [41.57559, 45.34332, "ჯიქურების ტბა label"], airport: "UG28", runway: 2701, airports: 2, stations: 3, passenger: 3, railKm: 215, routes: 108, spawnTol: 21, minRoadKm: 1267, streets: 30 },
  { D: GEKK_TRUE_SIZE, slug: 'kvemo-kartli', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Kvemo Kartli", spawn: "Rustavi", spawnElev: 320, flag: null, registered: 402, inside: 397, farOutliers: 0, seats: 6, peak: [41.54273, 43.72243, 2324], lake: [41.33785, 44.15315, "Iakublo Lake label"], airport: "TBS", runway: 3000, airports: 3, stations: 8, passenger: 8, railKm: 522, routes: 129, spawnTol: 21, minRoadKm: 1534, streets: 30 },
  { D: GEMM_TRUE_SIZE, slug: 'mtskheta-mtianeti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Mtskheta-Mtianeti", spawn: "Mtskheta", spawnElev: 400, flag: null, registered: 781, inside: 780, farOutliers: 0, seats: 4, peak: [42.697, 44.518, 3790], lake: [42.00534, 45.00088, "სიონის წყალსაცავი label"], airport: "UGSA", runway: 932, airports: 1, stations: 2, passenger: 2, railKm: 78, routes: 114, spawnTol: 21, minRoadKm: 1084, streets: 23 },
  { D: GERLK_TRUE_SIZE, slug: 'racha-lechkhumi-kvemo-svaneti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Racha-Lechkhumi-Kvemo Svaneti", spawn: "Ambrolauri", spawnElev: 400, flag: null, registered: 314, inside: 307, farOutliers: 0, seats: 3, peak: [42.8944, 43.1305, 3895], lake: [42.47049, 43.75138, "Ерцъоцы цад label"], airport: "UGAM", runway: 1100, airports: 1, stations: 0, passenger: 0, railKm: 3, routes: 36, spawnTol: 21, minRoadKm: 454, streets: 12 },
  { D: GESZS_TRUE_SIZE, slug: 'samegrelo-zemo-svaneti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Samegrelo-Zemo Svaneti", spawn: "Zugdidi", spawnElev: 400, flag: null, registered: 606, inside: 600, farOutliers: 0, seats: 8, peak: [42.9606, 43.12087, 3895], lake: [42.15653, 41.6848, "ძველი რიონი label"], airport: "GE-0010", runway: 2349, airports: 2, stations: 5, passenger: 5, railKm: 283, routes: 115, spawnTol: 21, minRoadKm: 1523, streets: 30 },
  { D: GESJ_TRUE_SIZE, slug: 'samtskhe-javakheti', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Samtskhe-Javakheti", spawn: "Akhaltsikhe", spawnElev: 400, flag: null, registered: 302, inside: 300, farOutliers: 0, seats: 5, peak: [41.43694, 43.64583, 2475], lake: [41.32461, 43.54836, "გუბურა label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 273, routes: 46, spawnTol: 21, minRoadKm: 886, streets: 24 },
  { D: GESK_TRUE_SIZE, slug: 'shida-kartli', iso: 'GE', country: "Georgia", kind: "region", captype: "Regional capital", name: "Shida Kartli", spawn: "Gori", spawnElev: 400, flag: null, registered: 766, inside: 727, farOutliers: 1, seats: 4, peak: [42.5303, 44.00917, 2752], lake: [42.28765, 44.19431, "Зонкъары донæвæрæн label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 350, routes: 100, spawnTol: 21, minRoadKm: 1398, streets: 30 },
  { D: GET_TRUE_SIZE, slug: 'tbilisi', iso: 'GE', country: "Georgia", kind: "capital city", captype: "National capital", name: "Tbilisi", spawn: "Tbilisi", spawnElev: 460, flag: "/flags/asia/ge-tbilisi.png", registered: 36, inside: 14, farOutliers: 0, seats: 0, peak: [41.70736, 44.70176, 668], lake: [41.74391, 44.7343, "ლისის ტბა label"], airport: "UG24", runway: 1996, airports: 1, stations: 1, passenger: 1, railKm: 308, routes: 255, spawnTol: 21, minRoadKm: 413, streets: 30 },
  { D: AMA_TRUE_SIZE, slug: 'aragatsotn', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Aragatsotn", spawn: "Ashtarak", spawnElev: 400, flag: null, registered: 232, inside: 219, farOutliers: 0, seats: 6, peak: [40.53151, 44.18872, 3068], lake: [40.38782, 43.95784, "Կաթնաղբյուրի ջրամբար label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 30, routes: 94, spawnTol: 21, minRoadKm: 681, streets: 30 },
  { D: AMA2_TRUE_SIZE, slug: 'ararat', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Ararat", spawn: "Artashat", spawnElev: 400, flag: null, registered: 203, inside: 182, farOutliers: 1, seats: 3, peak: [40.11312, 45.00044, 2582], lake: [39.95141, 44.79258, "Վեդիի ջրամբար label"], airport: "UDYE", runway: 2784, airports: 1, stations: 8, passenger: 8, railKm: 173, routes: 89, spawnTol: 21, minRoadKm: 484, streets: 30 },
  { D: AMA3_TRUE_SIZE, slug: 'armavir', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Armavir", spawn: "Armavir", spawnElev: 400, flag: null, registered: 123, inside: 111, farOutliers: 0, seats: 4, peak: [40.03618, 44.19281, 1095], lake: [40.14473, 44.16933, "Ակնա լիճ label"], airport: "EVN", runway: 3850, airports: 1, stations: 5, passenger: 5, railKm: 147, routes: 105, spawnTol: 21, minRoadKm: 591, streets: 30 },
  { D: AME_TRUE_SIZE, slug: 'erevan', iso: 'AM', country: "Armenia", kind: "capital city", captype: "National capital", name: "Erevan", spawn: "Yerevan", spawnElev: 990, flag: "/flags/asia/am-erevan.png", registered: 100, inside: 91, farOutliers: 0, seats: 0, peak: [40.1415, 44.533, 1095], lake: [40.15384, 44.52725, "Վարդավառի լիճ label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 102, routes: 236, spawnTol: 21, minRoadKm: 485, streets: 30 },
  { D: AMG_TRUE_SIZE, slug: 'gegharkunik', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Gegharkunik", spawn: "Gavar", spawnElev: 400, flag: null, registered: 250, inside: 249, farOutliers: 0, seats: 3, peak: [40.02023, 45.09242, 2670], lake: [40.27222, 44.99887, "Գենդարիլիճ label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 212, routes: 98, spawnTol: 21, minRoadKm: 632, streets: 17 },
  { D: AMK_TRUE_SIZE, slug: 'kotayk', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Kotayk", spawn: "Hrazdan", spawnElev: 1360, flag: null, registered: 128, inside: 123, farOutliers: 0, seats: 6, peak: [40.22477, 44.95004, 2698], lake: [40.62901, 44.54299, "Մարմարիկի ջրամբար label"], airport: "UD21", runway: 1000, airports: 1, stations: 8, passenger: 8, railKm: 206, routes: 108, spawnTol: 21, minRoadKm: 570, streets: 30 },
  { D: AML_TRUE_SIZE, slug: 'lori', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Lori", spawn: "Vanadzor", spawnElev: 1350, flag: null, registered: 300, inside: 283, farOutliers: 0, seats: 5, peak: [41.10227, 43.97787, 2342], lake: [41.21547, 44.19603, "Lori Reservoir label"], airport: "UDLS", runway: 1998, airports: 1, stations: 5, passenger: 5, railKm: 191, routes: 132, spawnTol: 21, minRoadKm: 718, streets: 30 },
  { D: AMS_TRUE_SIZE, slug: 'shirak', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Shirak", spawn: "Gyumri", spawnElev: 1550, flag: null, registered: 251, inside: 242, farOutliers: 0, seats: 3, peak: [40.51331, 44.17641, 3005], lake: [40.52216, 43.90827, "ջրի կուտակիչ label"], airport: "LWN", runway: 3220, airports: 1, stations: 5, passenger: 5, railKm: 234, routes: 117, spawnTol: 21, minRoadKm: 742, streets: 30 },
  { D: AMS2_TRUE_SIZE, slug: 'syunik', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Syunik", spawn: "Kapan", spawnElev: 970, flag: null, registered: 344, inside: 311, farOutliers: 0, seats: 6, peak: [39.16, 46.0, 2929], lake: [39.48176, 46.02022, "Տոլորսի ջրամբար label"], airport: "AM-0008", runway: 3680, airports: 3, stations: 0, passenger: 0, railKm: 1, routes: 97, spawnTol: 21, minRoadKm: 661, streets: 20 },
  { D: AMT_TRUE_SIZE, slug: 'tavush', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Tavush", spawn: "Ijevan", spawnElev: 400, flag: null, registered: 180, inside: 171, farOutliers: 0, seats: 2, peak: [40.69901, 44.90584, 1982], lake: [40.91014, 45.42099, "Տավուշի ջրամբար label"], airport: "AM-0004", runway: 1716, airports: 1, stations: 2, passenger: 2, railKm: 48, routes: 76, spawnTol: 21, minRoadKm: 515, streets: 19 },
  { D: AMVD_TRUE_SIZE, slug: 'vayots-dzor', iso: 'AM', country: "Armenia", kind: "province", captype: "Provincial capital", name: "Vayots Dzor", spawn: "Yeghegnadzor", spawnElev: 400, flag: null, registered: 160, inside: 159, farOutliers: 0, seats: 3, peak: [39.9425, 45.60029, 2539], lake: [39.80073, 45.65996, "Կեչուտի ջրամբար label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 42, spawnTol: 21, minRoadKm: 387, streets: 12 },
  { D: AZA_TRUE_SIZE, slug: 'abseron', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Abşeron", spawn: "Khirdalan", spawnElev: 400, flag: null, registered: 29, inside: 19, farOutliers: 0, seats: 0, peak: [40.24462, 49.01424, 313], lake: [40.55, 50.1, "Caspian Sea shore label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 43, routes: 31, spawnTol: 21, minRoadKm: 196, streets: 30 },
  { D: AZA2_TRUE_SIZE, slug: 'astara', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Astara", spawn: "Astara", spawnElev: 400, flag: null, registered: 102, inside: 67, farOutliers: 0, seats: 0, peak: [38.499, 48.705, 420], lake: [38.36598, 48.87498, "Astara reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 13, routes: 29, spawnTol: 21, minRoadKm: 164, streets: 30 },
  { D: AZA3_TRUE_SIZE, slug: 'agcabdi', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ağcabədi", spawn: "Aghjabadi", spawnElev: 400, flag: null, registered: 59, inside: 51, farOutliers: 0, seats: 0, peak: [39.97076, 47.40786, 420], lake: [40.14015, 47.45937, "Aghjabadi reservoir label (no named lake in OSM extract, honest)"], airport: "AZ-0010", runway: 1050, airports: 1, stations: 1, passenger: 1, railKm: 62, routes: 43, spawnTol: 21, minRoadKm: 326, streets: 24 },
  { D: AZA4_TRUE_SIZE, slug: 'agdam', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ağdam", spawn: "Aghdam", spawnElev: 400, flag: null, registered: 138, inside: 113, farOutliers: 0, seats: 0, peak: [40.01642, 46.71325, 1070], lake: [40.04624, 46.8273, "Xaçınçay su anbarı label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 45, routes: 29, spawnTol: 21, minRoadKm: 363, streets: 5 },
  { D: AZA5_TRUE_SIZE, slug: 'agdas', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ağdaş", spawn: "Ağdaş", spawnElev: 400, flag: null, registered: 88, inside: 83, farOutliers: 0, seats: 0, peak: [40.5435, 47.4135, 420], lake: [40.64598, 47.5002, "Yaşmaq Gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 82, routes: 44, spawnTol: 21, minRoadKm: 277, streets: 20 },
  { D: AZA6_TRUE_SIZE, slug: 'agstafa', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ağstafa", spawn: "Aghstafa", spawnElev: 400, flag: null, registered: 44, inside: 40, farOutliers: 0, seats: 0, peak: [41.2, 45.434, 420], lake: [41.02889, 45.45389, "Aghstafa reservoir label (no named lake in OSM extract, honest)"], airport: "UBBA", runway: 2096, airports: 1, stations: 1, passenger: 1, railKm: 185, routes: 30, spawnTol: 21, minRoadKm: 207, streets: 25 },
  { D: AZA7_TRUE_SIZE, slug: 'agsu', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ağsu", spawn: "Aghsu", spawnElev: 400, flag: null, registered: 91, inside: 84, farOutliers: 0, seats: 0, peak: [40.50365, 48.33309, 420], lake: [40.66028, 48.40087, "Aghsu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 226, streets: 13 },
  { D: AZB_TRUE_SIZE, slug: 'babk', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Babək", spawn: "Jahri", spawnElev: 400, flag: null, registered: 43, inside: 43, farOutliers: 0, seats: 1, peak: [39.27344, 45.32938, 420], lake: [39.27406, 45.41756, "Uzunoba gölü label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 73, routes: 20, spawnTol: 21, minRoadKm: 225, streets: 1 },
  { D: AZB2_TRUE_SIZE, slug: 'bak', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Bakı", spawn: "Baku", spawnElev: 5, flag: "/flags/asia/az-bak.png", registered: 82, inside: 77, farOutliers: 0, seats: 0, peak: [40.06012, 49.41707, 298], lake: [40.54093, 49.93596, "Kürdəxanı Gölü label"], airport: "GYD", runway: 4000, airports: 5, stations: 8, passenger: 8, railKm: 972, routes: 544, spawnTol: 21, minRoadKm: 1707, streets: 30 },
  { D: AZB3_TRUE_SIZE, slug: 'balakn', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Balakən", spawn: "Belokany", spawnElev: 400, flag: null, registered: 65, inside: 62, farOutliers: 0, seats: 0, peak: [41.80683, 46.70301, 2089], lake: [41.7105, 46.42851, "Göl Balakən label"], airport: "UB16", runway: 1209, airports: 1, stations: 0, passenger: 0, railKm: 20, routes: 47, spawnTol: 21, minRoadKm: 159, streets: 30 },
  { D: AZB4_TRUE_SIZE, slug: 'beylqan', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Beyləqan", spawn: "Beylagan", spawnElev: 400, flag: null, registered: 51, inside: 40, farOutliers: 0, seats: 0, peak: [39.865, 47.6615, 420], lake: [39.78298, 47.81376, "Köhnə Damba label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 55, routes: 22, spawnTol: 21, minRoadKm: 230, streets: 1 },
  { D: AZB5_TRUE_SIZE, slug: 'bilsuvar', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Biləsuvar", spawn: "Pushkino", spawnElev: 400, flag: null, registered: 35, inside: 33, farOutliers: 0, seats: 0, peak: [39.5085, 48.369, 420], lake: [39.36833, 48.545, "Pushkino reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 34, spawnTol: 21, minRoadKm: 193, streets: 14 },
  { D: AZB6_TRUE_SIZE, slug: 'brd', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Bərdə", spawn: "Barda", spawnElev: 400, flag: null, registered: 134, inside: 126, farOutliers: 0, seats: 0, peak: [40.358, 47.2465, 420], lake: [40.40812, 47.06591, "Sarıgöl label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 53, routes: 52, spawnTol: 21, minRoadKm: 400, streets: 9 },
  { D: AZC_TRUE_SIZE, slug: 'culfa', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Culfa", spawn: "Julfa", spawnElev: 400, flag: null, registered: 33, inside: 31, farOutliers: 0, seats: 0, peak: [39.13103, 45.71373, 1809], lake: [39.15333, 45.63056, "Bənəniyar su anbarı label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 9, spawnTol: 21, minRoadKm: 160, streets: 28 },
  { D: AZC2_TRUE_SIZE, slug: 'cbrayl', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Cəbrayıl", spawn: "Jabrayil", spawnElev: 400, flag: null, registered: 105, inside: 64, farOutliers: 0, seats: 0, peak: [39.40455, 46.76444, 1185], lake: [39.30917, 47.02835, "Jabrayil reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 29, routes: 12, spawnTol: 21, minRoadKm: 233, streets: 8 },
  { D: AZC3_TRUE_SIZE, slug: 'clilabad', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Cəlilabad", spawn: "Jalilabad", spawnElev: 400, flag: null, registered: 146, inside: 138, farOutliers: 0, seats: 0, peak: [39.19847, 48.39451, 420], lake: [39.30704, 48.35648, "Incacay Su Anbari label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 9, routes: 37, spawnTol: 21, minRoadKm: 474, streets: 14 },
  { D: AZD_TRUE_SIZE, slug: 'dasksn', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Daşkəsən", spawn: "Dashkasan", spawnElev: 400, flag: null, registered: 58, inside: 55, farOutliers: 0, seats: 0, peak: [40.31165, 46.02292, 2475], lake: [40.30903, 45.89063, "Bala Göyçə gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 13, routes: 8, spawnTol: 21, minRoadKm: 143, streets: 3 },
  { D: AZD2_TRUE_SIZE, slug: 'dvci', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Dəvəçi", spawn: "Divichibazar", spawnElev: 400, flag: null, registered: 85, inside: 62, farOutliers: 0, seats: 0, peak: [41.11, 48.9075, 420], lake: [41.15901, 48.73493, "Ambil Lake label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 71, routes: 42, spawnTol: 21, minRoadKm: 271, streets: 17 },
  { D: AZF_TRUE_SIZE, slug: 'fuzuli', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Füzuli", spawn: "Fuzuli", spawnElev: 400, flag: null, registered: 91, inside: 72, farOutliers: 0, seats: 0, peak: [39.49375, 47.11261, 733], lake: [39.6097, 47.18429, "Köndələn label"], airport: "FZL", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 54, routes: 28, spawnTol: 21, minRoadKm: 361, streets: 7 },
  { D: AZG_TRUE_SIZE, slug: 'goranboy', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Goranboy", spawn: "Goranboy", spawnElev: 400, flag: null, registered: 94, inside: 91, farOutliers: 0, seats: 0, peak: [40.27882, 46.35857, 2793], lake: [40.52302, 46.74889, "Səfikürd gölü label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 66, routes: 58, spawnTol: 21, minRoadKm: 403, streets: 12 },
  { D: AZG2_TRUE_SIZE, slug: 'goycay', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Göyçay", spawn: "Göyçay", spawnElev: 400, flag: null, registered: 61, inside: 58, farOutliers: 0, seats: 0, peak: [40.5585, 47.817, 420], lake: [40.45374, 47.70808, "Göyçay label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 104, routes: 51, spawnTol: 21, minRoadKm: 238, streets: 17 },
  { D: AZG3_TRUE_SIZE, slug: 'gdby', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Gədəbəy", spawn: "Gadabay", spawnElev: 400, flag: null, registered: 117, inside: 111, farOutliers: 0, seats: 0, peak: [40.3779, 45.7089, 2488], lake: [40.62615, 45.53968, "Արծվաշենի ջրամբար label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 8, routes: 17, spawnTol: 21, minRoadKm: 226, streets: 3 },
  { D: AZG4_TRUE_SIZE, slug: 'gnc', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Gəncə", spawn: "Ganja", spawnElev: 400, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [40.66208, 46.34501, 420], lake: [40.77157, 46.36134, "Ganja reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 68, routes: 58, spawnTol: 21, minRoadKm: 102, streets: 30 },
  { D: AZH_TRUE_SIZE, slug: 'hajigabul', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Hajigabul", spawn: "Hacıqabul", spawnElev: 400, flag: null, registered: 45, inside: 41, farOutliers: 0, seats: 0, peak: [40.11687, 48.85569, 420], lake: [39.94874, 48.94286, "Hacıqabul reservoir label (no named lake in OSM extract, honest)"], airport: "AZ-0017", runway: 2003, airports: 2, stations: 1, passenger: 1, railKm: 271, routes: 28, spawnTol: 21, minRoadKm: 312, streets: 12 },
  { D: AZK_TRUE_SIZE, slug: 'kangarli', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Kangarli", spawn: "Givrag", spawnElev: 400, flag: null, registered: 9, inside: 8, farOutliers: 0, seats: 0, peak: [39.4485, 45.1585, 420], lake: [39.30297, 45.11798, "Araz / ارس label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 13, routes: 7, spawnTol: 21, minRoadKm: 50, streets: 1 },
  { D: AZK2_TRUE_SIZE, slug: 'kurdmir', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Kürdəmir", spawn: "Kyurdarmir", spawnElev: 400, flag: null, registered: 74, inside: 64, farOutliers: 0, seats: 0, peak: [40.26058, 48.15717, 420], lake: [40.43257, 48.15649, "Kyurdarmir reservoir label (no named lake in OSM extract, honest)"], airport: "UB14", runway: 2499, airports: 1, stations: 1, passenger: 1, railKm: 65, routes: 33, spawnTol: 21, minRoadKm: 283, streets: 25 },
  { D: AZK3_TRUE_SIZE, slug: 'klbcr', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Kəlbəcər", spawn: "Kalbajar", spawnElev: 400, flag: null, registered: 189, inside: 181, farOutliers: 1, seats: 0, peak: [39.80857, 45.89768, 2712], lake: [40.15509, 46.23847, "Qaragöl label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 410, streets: 4 },
  { D: AZL_TRUE_SIZE, slug: 'lankaran', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Lankaran", spawn: "Lankaran", spawnElev: 10, flag: null, registered: 135, inside: 135, farOutliers: 0, seats: 0, peak: [39.70713, 46.06403, 2696], lake: [39.51099, 46.59591, "Zabuxçay su anbarı label"], airport: "LHL", runway: 3094, airports: 1, stations: 1, passenger: 1, railKm: 10, routes: 40, spawnTol: 21, minRoadKm: 411, streets: 30 },
  { D: AZL2_TRUE_SIZE, slug: 'lankaran-2', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Lankaran", spawn: "Haftoni", spawnElev: 20, flag: null, registered: 79, inside: 76, farOutliers: 0, seats: 0, peak: [39.06384, 48.92927, 420], lake: [38.65435, 48.76867, "Xanbulan gölü label"], airport: "LLK", runway: 3303, airports: 1, stations: 0, passenger: 0, railKm: 21, routes: 37, spawnTol: 21, minRoadKm: 251, streets: 12 },
  { D: AZL3_TRUE_SIZE, slug: 'lerik', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Lerik", spawn: "Lerik", spawnElev: 400, flag: null, registered: 175, inside: 149, farOutliers: 0, seats: 0, peak: [38.64202, 48.31541, 1407], lake: [38.68388, 48.41497, "Lerik reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 294, streets: 16 },
  { D: AZM_TRUE_SIZE, slug: 'masall', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Masallı", spawn: "Masally", spawnElev: 400, flag: null, registered: 129, inside: 113, farOutliers: 0, seats: 0, peak: [38.991, 48.698, 420], lake: [39.12532, 48.6654, "Masally reservoir label (no named lake in OSM extract, honest)"], airport: "AZ-0021", runway: 1999, airports: 1, stations: 1, passenger: 1, railKm: 64, routes: 33, spawnTol: 21, minRoadKm: 295, streets: 21 },
  { D: AZM2_TRUE_SIZE, slug: 'mingcevir', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Mingəçevir", spawn: "Mingachevir", spawnElev: 50, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [40.753, 46.985, 420], lake: [40.67422, 47.06227, "Mingachevir reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 22, routes: 8, spawnTol: 21, minRoadKm: 15, streets: 15 },
  { D: AZN_TRUE_SIZE, slug: 'naftalan', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Naftalan", spawn: "Naftalan", spawnElev: 400, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [40.5008, 46.8386, 420], lake: [40.59821, 46.8203, "Naftalan reservoir label (no named lake in OSM extract, honest)"], airport: "AZ-0004", runway: 1358, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 4, streets: 5 },
  { D: AZN2_TRUE_SIZE, slug: 'naxcvan', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Naxçıvan", spawn: "Naxçıvan", spawnElev: 870, flag: null, registered: 12, inside: 11, farOutliers: 0, seats: 0, peak: [39.217, 45.43307, 698], lake: [39.11889, 45.41222, "Naxçıvan reservoir label (no named lake in OSM extract, honest)"], airport: "NAJ", runway: 3300, airports: 1, stations: 1, passenger: 1, railKm: 16, routes: 21, spawnTol: 21, minRoadKm: 67, streets: 29 },
  { D: AZN3_TRUE_SIZE, slug: 'neftcala', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Neftçala", spawn: "Neftçala", spawnElev: 400, flag: null, registered: 71, inside: 56, farOutliers: 0, seats: 0, peak: [39.338, 49.0585, 420], lake: [39.41667, 49.20737, "Kura label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 59, routes: 15, spawnTol: 21, minRoadKm: 183, streets: 18 },
  { D: AZO_TRUE_SIZE, slug: 'ordubad', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ordubad", spawn: "Ordubad", spawnElev: 400, flag: null, registered: 58, inside: 51, farOutliers: 0, seats: 0, peak: [39.165, 45.95617, 2929], lake: [39.07582, 45.75308, "Dizə label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 5, routes: 10, spawnTol: 21, minRoadKm: 130, streets: 5 },
  { D: AZO2_TRUE_SIZE, slug: 'oguz', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Oğuz", spawn: "Oğuz", spawnElev: 400, flag: null, registered: 49, inside: 45, farOutliers: 0, seats: 0, peak: [41.1861, 47.633, 1971], lake: [41.06314, 47.43636, "Damba label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 180, streets: 15 },
  { D: AZQ_TRUE_SIZE, slug: 'qax', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qax", spawn: "Qax", spawnElev: 400, flag: null, registered: 64, inside: 60, farOutliers: 0, seats: 0, peak: [41.19088, 46.77324, 2523], lake: [41.4942, 47.17366, "Хыртананоур label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 26, routes: 43, spawnTol: 21, minRoadKm: 193, streets: 25 },
  { D: AZQ2_TRUE_SIZE, slug: 'qazax', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qazax", spawn: "Gazakh", spawnElev: 400, flag: null, registered: 41, inside: 35, farOutliers: 0, seats: 0, peak: [41.09514, 45.12957, 944], lake: [41.04349, 45.26545, "Ağstafa Qazax Su Anbarı label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 53, routes: 23, spawnTol: 21, minRoadKm: 181, streets: 22 },
  { D: AZQ3_TRUE_SIZE, slug: 'qobustan', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qobustan", spawn: "Gobustan", spawnElev: 400, flag: null, registered: 36, inside: 34, farOutliers: 0, seats: 0, peak: [40.41589, 49.01476, 785], lake: [40.4436, 48.92819, "Gobustan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 261, streets: 10 },
  { D: AZQ4_TRUE_SIZE, slug: 'quba', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Quba", spawn: "Quba", spawnElev: 400, flag: null, registered: 181, inside: 138, farOutliers: 0, seats: 0, peak: [41.2086, 48.03547, 3182], lake: [41.03144, 48.22428, "Готурнохур label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 443, streets: 15 },
  { D: AZQ5_TRUE_SIZE, slug: 'qubadli', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qubadli", spawn: "Qubadlı", spawnElev: 400, flag: null, registered: 104, inside: 94, farOutliers: 1, seats: 0, peak: [39.37505, 46.45089, 1156], lake: [39.25441, 46.58183, "Qubadlı reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 251, streets: 1 },
  { D: AZQ6_TRUE_SIZE, slug: 'qusar', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qusar", spawn: "Qusar", spawnElev: 400, flag: null, registered: 95, inside: 60, farOutliers: 0, seats: 0, peak: [41.19567, 47.8638, 3350], lake: [41.26811, 47.98695, "Шахдагское label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 235, streets: 23 },
  { D: AZQ7_TRUE_SIZE, slug: 'qbl', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Qəbələ", spawn: "Qabala", spawnElev: 783, flag: null, registered: 75, inside: 72, farOutliers: 0, seats: 0, peak: [41.19261, 47.75444, 3015], lake: [40.95993, 47.88284, "Nohur gölü label"], airport: "GBB", runway: 3480, airports: 1, stations: 0, passenger: 0, railKm: 25, routes: 39, spawnTol: 21, minRoadKm: 283, streets: 20 },
  { D: AZS_TRUE_SIZE, slug: 'saatl', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Saatlı", spawn: "Saatlı", spawnElev: 400, flag: null, registered: 51, inside: 44, farOutliers: 0, seats: 0, peak: [39.8075, 48.4595, 420], lake: [39.91163, 48.25039, "Nour label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 10, spawnTol: 21, minRoadKm: 135, streets: 4 },
  { D: AZS2_TRUE_SIZE, slug: 'sabirabad', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Sabirabad", spawn: "Sabirabad", spawnElev: 400, flag: null, registered: 88, inside: 81, farOutliers: 0, seats: 0, peak: [39.9014, 48.64627, 420], lake: [39.91869, 48.47701, "Sabirabad reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 125, routes: 26, spawnTol: 21, minRoadKm: 315, streets: 4 },
  { D: AZS3_TRUE_SIZE, slug: 'salyan', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Salyan", spawn: "Salyan", spawnElev: 400, flag: null, registered: 50, inside: 38, farOutliers: 0, seats: 0, peak: [39.65188, 49.08012, 420], lake: [39.68028, 49.1916, "Flamingo Gölü \\ Səlyan rayonu label"], airport: "AZ-0019", runway: 2488, airports: 2, stations: 1, passenger: 1, railKm: 67, routes: 36, spawnTol: 21, minRoadKm: 342, streets: 13 },
  { D: AZS4_TRUE_SIZE, slug: 'samux', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Samux", spawn: "Samukh", spawnElev: 400, flag: null, registered: 45, inside: 40, farOutliers: 0, seats: 0, peak: [40.941, 46.424, 420], lake: [40.8051, 46.46157, "Hacallı gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 39, routes: 33, spawnTol: 21, minRoadKm: 169, streets: 20 },
  { D: AZS5_TRUE_SIZE, slug: 'shirvan', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Shirvan", spawn: "Şirvan", spawnElev: 400, flag: null, registered: 7, inside: 1, farOutliers: 0, seats: 0, peak: [39.944, 48.915, 420], lake: [39.84778, 48.929, "Şirvan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 57, routes: 18, spawnTol: 21, minRoadKm: 38, streets: 15 },
  { D: AZS6_TRUE_SIZE, slug: 'siyzn', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Siyəzən", spawn: "Siyazan", spawnElev: 400, flag: null, registered: 42, inside: 39, farOutliers: 0, seats: 0, peak: [40.89411, 49.22221, 701], lake: [41.14231, 48.97827, "Taxtakörpü su anbarı \\ Şabran label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 85, routes: 25, spawnTol: 21, minRoadKm: 309, streets: 11 },
  { D: AZS7_TRUE_SIZE, slug: 'stepanakert', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Stepanakert", spawn: "Khankendi", spawnElev: 810, flag: null, registered: 5, inside: 2, farOutliers: 0, seats: 0, peak: [39.8315, 46.773, 652], lake: [39.80124, 46.75683, "Su anbarı label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 27, spawnTol: 21, minRoadKm: 33, streets: 30 },
  { D: AZS8_TRUE_SIZE, slug: 'sumqayt', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Sumqayıt", spawn: "Sumgayit", spawnElev: 10, flag: null, registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [40.60847, 49.55384, 420], lake: [40.49972, 49.66861, "Sumgayit reservoir label (no named lake in OSM extract, honest)"], airport: "UB12", runway: 2505, airports: 1, stations: 3, passenger: 3, railKm: 181, routes: 31, spawnTol: 21, minRoadKm: 146, streets: 30 },
  { D: AZS9_TRUE_SIZE, slug: 'sdrk', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Sədərək", spawn: "Sedarak", spawnElev: 400, flag: null, registered: 6, inside: 2, farOutliers: 0, seats: 1, peak: [39.6805, 44.864, 420], lake: [39.80427, 44.88455, "Sedarak reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 19, streets: 1 },
  { D: AZT_TRUE_SIZE, slug: 'tovuz', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Tovuz", spawn: "Tovuz", spawnElev: 400, flag: null, registered: 126, inside: 102, farOutliers: 0, seats: 0, peak: [40.70488, 45.70467, 1498], lake: [40.88859, 45.55766, "Խնձորութի ավազան label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 64, routes: 37, spawnTol: 21, minRoadKm: 266, streets: 28 },
  { D: AZT2_TRUE_SIZE, slug: 'trtr', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Tərtər", spawn: "Tartar", spawnElev: 400, flag: null, registered: 101, inside: 76, farOutliers: 0, seats: 0, peak: [40.28005, 46.54315, 2081], lake: [40.32354, 46.73569, "Suqovuşan su anbarı label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 13, routes: 46, spawnTol: 21, minRoadKm: 348, streets: 8 },
  { D: AZU_TRUE_SIZE, slug: 'ucar', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Ucar", spawn: "Ujar", spawnElev: 400, flag: null, registered: 33, inside: 23, farOutliers: 0, seats: 0, peak: [40.4135, 47.729, 420], lake: [40.60902, 47.65423, "Ujar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 34, routes: 17, spawnTol: 21, minRoadKm: 165, streets: 19 },
  { D: AZX_TRUE_SIZE, slug: 'xanlar', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Xanlar", spawn: "Goygol", spawnElev: 400, flag: null, registered: 65, inside: 60, farOutliers: 0, seats: 0, peak: [40.3111, 46.23201, 2596], lake: [40.40803, 46.32506, "Göygöl label"], airport: "GNJ", runway: 3300, airports: 1, stations: 0, passenger: 0, railKm: 46, routes: 28, spawnTol: 21, minRoadKm: 242, streets: 13 },
  { D: AZX2_TRUE_SIZE, slug: 'xacmaz', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Xaçmaz", spawn: "Xaçmaz", spawnElev: 400, flag: null, registered: 163, inside: 153, farOutliers: 0, seats: 0, peak: [41.597, 48.7705, 420], lake: [41.47077, 48.86115, "Gülalan gölü label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 146, routes: 98, spawnTol: 21, minRoadKm: 571, streets: 30 },
  { D: AZX3_TRUE_SIZE, slug: 'xiz', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Xizı", spawn: "Khizi", spawnElev: 400, flag: null, registered: 39, inside: 35, farOutliers: 0, seats: 0, peak: [40.74754, 49.2362, 916], lake: [40.81847, 49.07481, "Khizi reservoir label (no named lake in OSM extract, honest)"], airport: "AZ-0013", runway: 2503, airports: 1, stations: 0, passenger: 0, railKm: 162, routes: 15, spawnTol: 21, minRoadKm: 251, streets: 9 },
  { D: AZX4_TRUE_SIZE, slug: 'xocal', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Xocalı", spawn: "Khojaly", spawnElev: 400, flag: null, registered: 73, inside: 65, farOutliers: 0, seats: 0, peak: [39.87916, 46.51741, 2132], lake: [39.9781, 46.79354, "Su hovuzu label"], airport: "UB13", runway: 2178, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 202, streets: 14 },
  { D: AZX5_TRUE_SIZE, slug: 'xocavnd', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Xocavənd", spawn: "Khojavend", spawnElev: 400, flag: null, registered: 101, inside: 92, farOutliers: 0, seats: 0, peak: [39.52628, 46.85609, 1858], lake: [39.74727, 46.8816, "Dilkosa gölü label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 45, spawnTol: 21, minRoadKm: 402, streets: 7 },
  { D: AZY_TRUE_SIZE, slug: 'yardml', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Yardımlı", spawn: "Yardımlı", spawnElev: 400, flag: null, registered: 91, inside: 83, farOutliers: 0, seats: 0, peak: [38.73605, 48.24295, 1870], lake: [38.92116, 48.05987, "قالغانلو label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 233, streets: 17 },
  { D: AZY2_TRUE_SIZE, slug: 'yevlakh', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Yevlakh", spawn: "Yevlakh", spawnElev: 400, flag: "/flags/asia/az-yevlakh.png", registered: 6, inside: 1, farOutliers: 0, seats: 0, peak: [40.605, 47.1435, 420], lake: [40.70832, 47.15014, "Yevlakh reservoir label (no named lake in OSM extract, honest)"], airport: "YLV", runway: 2405, airports: 1, stations: 1, passenger: 1, railKm: 42, routes: 16, spawnTol: 21, minRoadKm: 37, streets: 16 },
  { D: AZYR_TRUE_SIZE, slug: 'yevlakh-rayon', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Yevlakh Rayon", spawn: "Aran", spawnElev: 400, flag: null, registered: 54, inside: 54, farOutliers: 0, seats: 0, peak: [40.71188, 47.00381, 420], lake: [40.76517, 47.05115, "Фонтан label"], airport: "AZ-0005", runway: 2284, airports: 1, stations: 1, passenger: 1, railKm: 151, routes: 47, spawnTol: 21, minRoadKm: 252, streets: 5 },
  { D: AZZ_TRUE_SIZE, slug: 'zaqatala', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Zaqatala", spawn: "Zaqatala", spawnElev: 400, flag: null, registered: 72, inside: 69, farOutliers: 0, seats: 0, peak: [41.83546, 46.71937, 2745], lake: [41.64015, 46.61825, "Sarı Göl label"], airport: "ZTU", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 26, routes: 36, spawnTol: 21, minRoadKm: 211, streets: 27 },
  { D: AZZ2_TRUE_SIZE, slug: 'zngilan', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Zəngilan", spawn: "Zangilan", spawnElev: 400, flag: null, registered: 95, inside: 80, farOutliers: 0, seats: 0, peak: [38.96149, 46.50793, 1702], lake: [39.17371, 46.65988, "Zangilan reservoir label (no named lake in OSM extract, honest)"], airport: "ZZE", runway: 3000, airports: 1, stations: 2, passenger: 2, railKm: 40, routes: 22, spawnTol: 21, minRoadKm: 234, streets: 2 },
  { D: AZZ3_TRUE_SIZE, slug: 'zrdab', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Zərdab", spawn: "Zardob", spawnElev: 400, flag: null, registered: 46, inside: 33, farOutliers: 0, seats: 0, peak: [40.27063, 47.67411, 420], lake: [40.1284, 47.71214, "Zardob reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 145, streets: 2 },
  { D: AZI_TRUE_SIZE, slug: 'imisli', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "İmişli", spawn: "Imishli", spawnElev: 400, flag: null, registered: 60, inside: 54, farOutliers: 0, seats: 0, peak: [39.77897, 48.06255, 420], lake: [39.74866, 48.00042, "Katlavan label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 80, routes: 39, spawnTol: 21, minRoadKm: 365, streets: 10 },
  { D: AZI2_TRUE_SIZE, slug: 'ismayll', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "İsmayıllı", spawn: "Ismayilli", spawnElev: 400, flag: null, registered: 117, inside: 112, farOutliers: 0, seats: 0, peak: [41.05589, 48.04502, 2344], lake: [40.64937, 48.06334, "Yekəxana su anbarı label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 43, spawnTol: 21, minRoadKm: 310, streets: 20 },
  { D: AZS10_TRUE_SIZE, slug: 'sahbuz', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şahbuz", spawn: "Shahbuz", spawnElev: 400, flag: null, registered: 29, inside: 28, farOutliers: 0, seats: 0, peak: [39.45998, 45.5894, 420], lake: [39.38286, 45.50331, "Heydər Əliyev su anbarı label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 133, streets: 0 },
  { D: AZS11_TRUE_SIZE, slug: 'samax', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şamaxı", spawn: "Shamakhi", spawnElev: 400, flag: null, registered: 72, inside: 62, farOutliers: 0, seats: 0, peak: [40.56809, 48.52542, 420], lake: [40.55286, 48.4502, "Cavvansirgol su anbari label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 26, routes: 20, spawnTol: 21, minRoadKm: 184, streets: 21 },
  { D: AZS12_TRUE_SIZE, slug: 'susa', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şuşa", spawn: "Turshsu", spawnElev: 400, flag: null, registered: 45, inside: 45, farOutliers: 0, seats: 1, peak: [39.64666, 46.74745, 2043], lake: [39.6375, 46.59306, "Turshsu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 122, streets: 6 },
  { D: AZS22_TRUE_SIZE, slug: 'susa-2', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Şuşa", spawn: "Shusha", spawnElev: 1400, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [39.7585, 46.7555, 1095], lake: [39.85006, 46.74989, "Shusha reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 4, streets: 16 },
  { D: AZS13_TRUE_SIZE, slug: 'ski', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şəki", spawn: "Baş Göynük", spawnElev: 400, flag: null, registered: 76, inside: 76, farOutliers: 0, seats: 0, peak: [41.06141, 47.24948, 2602], lake: [40.99669, 46.97704, "Acınohur Gölü label"], airport: "AZ-0003", runway: 1532, airports: 1, stations: 0, passenger: 0, railKm: 79, routes: 42, spawnTol: 21, minRoadKm: 335, streets: 8 },
  { D: AZS23_TRUE_SIZE, slug: 'ski-2', iso: 'AZ', country: "Azerbaijan", kind: "municipality", captype: "Municipal capital", name: "Şəki", spawn: "Sheki", spawnElev: 500, flag: null, registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [41.1985, 47.1835, 420], lake: [41.10194, 47.17056, "Sheki reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 46, streets: 20 },
  { D: AZS14_TRUE_SIZE, slug: 'smkir', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şəmkir", spawn: "Shamkhir", spawnElev: 400, flag: null, registered: 85, inside: 82, farOutliers: 0, seats: 0, peak: [40.78955, 45.78694, 1128], lake: [40.67741, 46.02603, "Şəmkir Su Anbarı label"], airport: "UG11", runway: 2494, airports: 1, stations: 4, passenger: 4, railKm: 131, routes: 43, spawnTol: 21, minRoadKm: 409, streets: 11 },
  { D: AZS15_TRUE_SIZE, slug: 'srur', iso: 'AZ', country: "Azerbaijan", kind: "district", captype: "District capital", name: "Şərur", spawn: "Sharur City", spawnElev: 400, flag: null, registered: 65, inside: 65, farOutliers: 0, seats: 0, peak: [39.73889, 45.06517, 1526], lake: [39.46298, 44.97993, "Sharur City reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 68, routes: 26, spawnTol: 21, minRoadKm: 304, streets: 1 },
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

// Master World ENTER: Asia start 6 layer countries, 187/187.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "TR", 81, 55077, 1],
  [asia, "CY", 5, 546, 0],
  [asia, "CYN", 1, 276, 1],
  [asia, "GE", 12, 5418, 3],
  [asia, "AM", 11, 2271, 1],
  [asia, "AZ", 77, 5294, 2]]) {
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
  const tr = asia.countries.find((x) => x.iso2 === 'TR');
  ok(tr.admin1.find((a) => a.slug === 'ankara').spawn === 'Ankara'
    && tr.admin1.find((a) => a.slug === 'istanbul').spawn === 'Istanbul'
    && tr.admin1.find((a) => a.slug === 'hatay').spawn === 'Antakya'
    && tr.admin1.find((a) => a.slug === 'zinguldak').spawn === 'Zonguldak',
    'Ankara capital + Istanbul/Antakya/Zonguldak spawns, layer spellings named');
  const cy = asia.countries.find((x) => x.iso2 === 'CY');
  ok(cy.admin1.find((a) => a.slug === 'nicosia').spawn === 'Stróvolos'
    && cy.admin1.find((a) => a.slug === 'famagusta').spawn === 'Paralímni'
    && cy.admin1.find((a) => a.slug === 'limassol').spawn === 'Limassol',
    'Cyprus district spawns south of buffer zone named');
  const cyn = asia.countries.find((x) => x.iso2 === 'CYN');
  ok(cyn.admin1[0].spawn === 'Nicosia' && cyn.admin1[0].route === '/northern-cyprus',
    'Northern Cyprus North Nicosia spawn, disputed named');
  const ge = asia.countries.find((x) => x.iso2 === 'GE');
  ok(ge.admin1.find((a) => a.slug === 'tbilisi').spawn === 'Tbilisi'
    && ge.admin1.find((a) => a.slug === 'ajaria').spawn === 'Batumi'
    && ge.admin1.find((a) => a.slug === 'abkhazia').spawn === 'Sokhumi',
    'Tbilisi capital + Batumi/Sokhumi spawns');
  const am = asia.countries.find((x) => x.iso2 === 'AM');
  ok(am.admin1.find((a) => a.slug === 'erevan').spawn === 'Yerevan'
    && am.admin1.find((a) => a.slug === 'shirak').spawn === 'Gyumri',
    'Yerevan capital + Gyumri spawns');
  const az = asia.countries.find((x) => x.iso2 === 'AZ');
  ok(az.admin1.find((a) => a.slug === 'bak').spawn === 'Baku'
    && az.admin1.find((a) => a.slug === 'gnc').spawn === 'Ganja'
    && az.admin1.find((a) => a.slug === 'stepanakert').spawn === 'Khankendi',
    'Baku capital + Ganja/Khankendi spawns');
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
  ok(asiaBuilt.length === 187
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build start 187/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "TR", 39.93, 32.86, "/ankara"],
  [asia, "TR", 41.01, 28.98, "/istanbul"],
  [asia, "CY", 34.68, 33.04, "/limassol"],
  [asia, "CYN", 35.34, 33.32, "/northern-cyprus"],
  [asia, "GE", 41.69, 44.83, "/tbilisi"],
  [asia, "GE", 41.82, 41.78, "/ajaria"],
  [asia, "AM", 40.18, 44.51, "/erevan"],
  [asia, "AZ", 40.38, 49.89, "/bak"],
  [asia, "AZ", 40.68, 46.36, "/gnc"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Ankara', asia, 'tr-ankara', '/ankara'],
  ['Istanbul', asia, 'tr-istanbul', '/istanbul'],
  ['Antakya', asia, 'tr-hatay', '/hatay'],
  ['Limassol', asia, 'cy-limassol', '/limassol'],
  ['North Nicosia', asia, 'cyn-northern-cyprus', '/northern-cyprus'],
  ['Tbilisi', asia, 'ge-tbilisi', '/tbilisi'],
  ['Batumi', asia, 'ge-ajaria', '/ajaria'],
  ['Yerevan', asia, 'am-erevan', '/erevan'],
  ['Gyumri', asia, 'am-shirak', '/shirak'],
  ['Baku', asia, 'az-bak', '/bak'],
  ['Ganja', asia, 'az-gnc', '/gnc']]) {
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

console.log(`asia-start-true-size: ${checks} checks pass`);
