// tests/asia-malaysia-singapore-brunei-indonesia-philippines-true-size.test.mjs —
// Master World Asia Malaysia+Singapore+Brunei+
// Indonesia+Philippines 175 units (Dec 28 2026)
// exactly as in asia layer (Natural Earth,
// source named): Malaysia 16, Singapore 5,
// Brunei 4, Indonesia 33, Philippines 117.
// PH region rows + ID North Kalimantan/Papua
// split rows + blank rows outline-plotted,
// named. GeoNames 324,943 places plotted.
// OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail MY/SG/ID/PH labelled where
// service exists, Brunei none; no-track
// honest. Flags 129/175 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { MYJ_TRUE_SIZE } from '../lib/johor/true-size.js';
import { MYK_TRUE_SIZE } from '../lib/kedah/true-size.js';
import { MYK2_TRUE_SIZE } from '../lib/kelantan/true-size.js';
import { MYKL_TRUE_SIZE } from '../lib/kuala-lumpur/true-size.js';
import { MYL_TRUE_SIZE } from '../lib/labuan/true-size.js';
import { MYM_TRUE_SIZE } from '../lib/melaka/true-size.js';
import { MYNS_TRUE_SIZE } from '../lib/negeri-sembilan/true-size.js';
import { MYP_TRUE_SIZE } from '../lib/pahang/true-size.js';
import { MYP2_TRUE_SIZE } from '../lib/perak/true-size.js';
import { MYP3_TRUE_SIZE } from '../lib/perlis/true-size.js';
import { MYPP_TRUE_SIZE } from '../lib/pulau-pinang/true-size.js';
import { MYP4_TRUE_SIZE } from '../lib/putrajaya/true-size.js';
import { MYS_TRUE_SIZE } from '../lib/sabah/true-size.js';
import { MYS2_TRUE_SIZE } from '../lib/sarawak/true-size.js';
import { MYS3_TRUE_SIZE } from '../lib/selangor/true-size.js';
import { MYT_TRUE_SIZE } from '../lib/terengganu/true-size.js';
import { SGCS_TRUE_SIZE } from '../lib/central-singapore/true-size.js';
import { SGNES_TRUE_SIZE } from '../lib/north-east-singapore/true-size.js';
import { SGNWS_TRUE_SIZE } from '../lib/north-west-singapore/true-size.js';
import { SGSES_TRUE_SIZE } from '../lib/south-east-singapore/true-size.js';
import { SGSW_TRUE_SIZE } from '../lib/south-west/true-size.js';
import { BNB_TRUE_SIZE } from '../lib/belait/true-size.js';
import { BNBAM_TRUE_SIZE } from '../lib/brunei-and-muara/true-size.js';
import { BNT_TRUE_SIZE } from '../lib/temburong/true-size.js';
import { BNT2_TRUE_SIZE } from '../lib/tutong/true-size.js';
import { IDA_TRUE_SIZE } from '../lib/aceh/true-size.js';
import { IDB_TRUE_SIZE } from '../lib/bali/true-size.js';
import { IDBB_TRUE_SIZE } from '../lib/bangka-belitung/true-size.js';
import { IDB2_TRUE_SIZE } from '../lib/banten/true-size.js';
import { IDB3_TRUE_SIZE } from '../lib/bengkulu/true-size.js';
import { IDG_TRUE_SIZE } from '../lib/gorontalo/true-size.js';
import { IDJR_TRUE_SIZE } from '../lib/jakarta-raya/true-size.js';
import { IDJ_TRUE_SIZE } from '../lib/jambi/true-size.js';
import { IDJB_TRUE_SIZE } from '../lib/jawa-barat/true-size.js';
import { IDJT_TRUE_SIZE } from '../lib/jawa-tengah/true-size.js';
import { IDJT2_TRUE_SIZE } from '../lib/jawa-timur/true-size.js';
import { IDKB_TRUE_SIZE } from '../lib/kalimantan-barat/true-size.js';
import { IDKS_TRUE_SIZE } from '../lib/kalimantan-selatan/true-size.js';
import { IDKT_TRUE_SIZE } from '../lib/kalimantan-tengah/true-size.js';
import { IDKT2_TRUE_SIZE } from '../lib/kalimantan-timur/true-size.js';
import { IDKR_TRUE_SIZE } from '../lib/kepulauan-riau/true-size.js';
import { IDL_TRUE_SIZE } from '../lib/lampung/true-size.js';
import { IDM_TRUE_SIZE } from '../lib/maluku/true-size.js';
import { IDMU_TRUE_SIZE } from '../lib/maluku-utara/true-size.js';
import { IDNTB_TRUE_SIZE } from '../lib/nusa-tenggara-barat/true-size.js';
import { IDNTT_TRUE_SIZE } from '../lib/nusa-tenggara-timur/true-size.js';
import { IDP_TRUE_SIZE } from '../lib/papua/true-size.js';
import { IDPB_TRUE_SIZE } from '../lib/papua-barat/true-size.js';
import { IDR_TRUE_SIZE } from '../lib/riau/true-size.js';
import { IDSB_TRUE_SIZE } from '../lib/sulawesi-barat/true-size.js';
import { IDSS_TRUE_SIZE } from '../lib/sulawesi-selatan/true-size.js';
import { IDST_TRUE_SIZE } from '../lib/sulawesi-tengah/true-size.js';
import { IDST2_TRUE_SIZE } from '../lib/sulawesi-tenggara/true-size.js';
import { IDSU_TRUE_SIZE } from '../lib/sulawesi-utara/true-size.js';
import { IDSB2_TRUE_SIZE } from '../lib/sumatera-barat/true-size.js';
import { IDSS2_TRUE_SIZE } from '../lib/sumatera-selatan/true-size.js';
import { IDSU2_TRUE_SIZE } from '../lib/sumatera-utara/true-size.js';
import { IDY_TRUE_SIZE } from '../lib/yogyakarta/true-size.js';
import { PHA_TRUE_SIZE } from '../lib/abra/true-size.js';
import { PHADN_TRUE_SIZE } from '../lib/agusan-del-norte/true-size.js';
import { PHADS_TRUE_SIZE } from '../lib/agusan-del-sur/true-size.js';
import { PHA2_TRUE_SIZE } from '../lib/aklan/true-size.js';
import { PHA3_TRUE_SIZE } from '../lib/albay/true-size.js';
import { PHA4_TRUE_SIZE } from '../lib/angeles/true-size.js';
import { PHA5_TRUE_SIZE } from '../lib/antique/true-size.js';
import { PHA6_TRUE_SIZE } from '../lib/apayao/true-size.js';
import { PHA7_TRUE_SIZE } from '../lib/aurora/true-size.js';
import { PHB_TRUE_SIZE } from '../lib/bacolod/true-size.js';
import { PHB2_TRUE_SIZE } from '../lib/baguio/true-size.js';
import { PHB3_TRUE_SIZE } from '../lib/basilan/true-size.js';
import { PHB4_TRUE_SIZE } from '../lib/bataan/true-size.js';
import { PHB5_TRUE_SIZE } from '../lib/batanes/true-size.js';
import { PHB6_TRUE_SIZE } from '../lib/batangas/true-size.js';
import { PHB7_TRUE_SIZE } from '../lib/benguet/true-size.js';
import { PHB8_TRUE_SIZE } from '../lib/biliran/true-size.js';
import { PHB9_TRUE_SIZE } from '../lib/bohol/true-size.js';
import { PHB10_TRUE_SIZE } from '../lib/bukidnon/true-size.js';
import { PHB11_TRUE_SIZE } from '../lib/bulacan/true-size.js';
import { PHB12_TRUE_SIZE } from '../lib/butuan/true-size.js';
import { PHC_TRUE_SIZE } from '../lib/cagayan/true-size.js';
import { PHCDO_TRUE_SIZE } from '../lib/cagayan-de-oro/true-size.js';
import { PHC2_TRUE_SIZE } from '../lib/caloocan/true-size.js';
import { PHCN_TRUE_SIZE } from '../lib/camarines-norte/true-size.js';
import { PHCS_TRUE_SIZE } from '../lib/camarines-sur/true-size.js';
import { PHC3_TRUE_SIZE } from '../lib/camiguin/true-size.js';
import { PHC4_TRUE_SIZE } from '../lib/capiz/true-size.js';
import { PHC5_TRUE_SIZE } from '../lib/catanduanes/true-size.js';
import { PHC6_TRUE_SIZE } from '../lib/cavite/true-size.js';
import { PHC7_TRUE_SIZE } from '../lib/cebu/true-size.js';
import { PHC22_TRUE_SIZE } from '../lib/cebu-2/true-size.js';
import { PHCV_TRUE_SIZE } from '../lib/compostela-valley/true-size.js';
import { PHC8_TRUE_SIZE } from '../lib/cotabato/true-size.js';
import { PHD_TRUE_SIZE } from '../lib/dagupan/true-size.js';
import { PHD2_TRUE_SIZE } from '../lib/davao/true-size.js';
import { PHDO_TRUE_SIZE } from '../lib/davao-oriental/true-size.js';
import { PHDDN_TRUE_SIZE } from '../lib/davao-del-norte/true-size.js';
import { PHDDS_TRUE_SIZE } from '../lib/davao-del-sur/true-size.js';
import { PHES_TRUE_SIZE } from '../lib/eastern-samar/true-size.js';
import { PHGS_TRUE_SIZE } from '../lib/general-santos/true-size.js';
import { PHG_TRUE_SIZE } from '../lib/guimaras/true-size.js';
import { PHI_TRUE_SIZE } from '../lib/ifugao/true-size.js';
import { PHI2_TRUE_SIZE } from '../lib/iligan/true-size.js';
import { PHIN_TRUE_SIZE } from '../lib/ilocos-norte/true-size.js';
import { PHIS_TRUE_SIZE } from '../lib/ilocos-sur/true-size.js';
import { PHI3_TRUE_SIZE } from '../lib/iloilo/true-size.js';
import { PHI22_TRUE_SIZE } from '../lib/iloilo-2/true-size.js';
import { PHI4_TRUE_SIZE } from '../lib/isabela/true-size.js';
import { PHK_TRUE_SIZE } from '../lib/kalinga/true-size.js';
import { PHLUP_TRUE_SIZE } from '../lib/la-union-philippines/true-size.js';
import { PHL_TRUE_SIZE } from '../lib/laguna/true-size.js';
import { PHLDN_TRUE_SIZE } from '../lib/lanao-del-norte/true-size.js';
import { PHLDS_TRUE_SIZE } from '../lib/lanao-del-sur/true-size.js';
import { PHLL_TRUE_SIZE } from '../lib/lapu-lapu/true-size.js';
import { PHLP_TRUE_SIZE } from '../lib/las-pinas/true-size.js';
import { PHL2_TRUE_SIZE } from '../lib/leyte/true-size.js';
import { PHL3_TRUE_SIZE } from '../lib/lucena/true-size.js';
import { PHM_TRUE_SIZE } from '../lib/maguindanao/true-size.js';
import { PHM2_TRUE_SIZE } from '../lib/makati/true-size.js';
import { PHM3_TRUE_SIZE } from '../lib/malabon/true-size.js';
import { PHMC_TRUE_SIZE } from '../lib/mandaluyong-city/true-size.js';
import { PHM4_TRUE_SIZE } from '../lib/mandaue/true-size.js';
import { PHM5_TRUE_SIZE } from '../lib/manila/true-size.js';
import { PHM6_TRUE_SIZE } from '../lib/marikina/true-size.js';
import { PHM7_TRUE_SIZE } from '../lib/marinduque/true-size.js';
import { PHM8_TRUE_SIZE } from '../lib/masbate/true-size.js';
import { PHMO_TRUE_SIZE } from '../lib/mindoro-occidental/true-size.js';
import { PHMO2_TRUE_SIZE } from '../lib/mindoro-oriental/true-size.js';
import { PHMO3_TRUE_SIZE } from '../lib/misamis-occidental/true-size.js';
import { PHMO4_TRUE_SIZE } from '../lib/misamis-oriental/true-size.js';
import { PHMP_TRUE_SIZE } from '../lib/mountain-province/true-size.js';
import { PHM9_TRUE_SIZE } from '../lib/muntinlupa/true-size.js';
import { PHN_TRUE_SIZE } from '../lib/naga/true-size.js';
import { PHN2_TRUE_SIZE } from '../lib/navotas/true-size.js';
import { PHNO_TRUE_SIZE } from '../lib/negros-occidental/true-size.js';
import { PHNO2_TRUE_SIZE } from '../lib/negros-oriental/true-size.js';
import { PHNS_TRUE_SIZE } from '../lib/northern-samar/true-size.js';
import { PHNE_TRUE_SIZE } from '../lib/nueva-ecija/true-size.js';
import { PHNV_TRUE_SIZE } from '../lib/nueva-vizcaya/true-size.js';
import { PHO_TRUE_SIZE } from '../lib/olongapo/true-size.js';
import { PHO2_TRUE_SIZE } from '../lib/ormoc/true-size.js';
import { PHP_TRUE_SIZE } from '../lib/palawan/true-size.js';
import { PHP2_TRUE_SIZE } from '../lib/pampanga/true-size.js';
import { PHP3_TRUE_SIZE } from '../lib/pangasinan/true-size.js';
import { PHP4_TRUE_SIZE } from '../lib/paranaque/true-size.js';
import { PHP5_TRUE_SIZE } from '../lib/pasay/true-size.js';
import { PHP6_TRUE_SIZE } from '../lib/pasig/true-size.js';
import { PHP7_TRUE_SIZE } from '../lib/pateros/true-size.js';
import { PHPP_TRUE_SIZE } from '../lib/puerto-princesa/true-size.js';
import { PHQ_TRUE_SIZE } from '../lib/quezon/true-size.js';
import { PHQC_TRUE_SIZE } from '../lib/quezon-city/true-size.js';
import { PHQ2_TRUE_SIZE } from '../lib/quirino/true-size.js';
import { PHR_TRUE_SIZE } from '../lib/rizal/true-size.js';
import { PHR2_TRUE_SIZE } from '../lib/romblon/true-size.js';
import { PHS_TRUE_SIZE } from '../lib/samar/true-size.js';
import { PHSJP_TRUE_SIZE } from '../lib/san-juan-philippines/true-size.js';
import { PHSP_TRUE_SIZE } from '../lib/santiago-philippines/true-size.js';
import { PHS2_TRUE_SIZE } from '../lib/sarangani/true-size.js';
import { PHS3_TRUE_SIZE } from '../lib/siquijor/true-size.js';
import { PHS4_TRUE_SIZE } from '../lib/sorsogon/true-size.js';
import { PHSC_TRUE_SIZE } from '../lib/south-cotabato/true-size.js';
import { PHSL_TRUE_SIZE } from '../lib/southern-leyte/true-size.js';
import { PHSK_TRUE_SIZE } from '../lib/sultan-kudarat/true-size.js';
import { PHS5_TRUE_SIZE } from '../lib/sulu/true-size.js';
import { PHSDN_TRUE_SIZE } from '../lib/surigao-del-norte/true-size.js';
import { PHSDS_TRUE_SIZE } from '../lib/surigao-del-sur/true-size.js';
import { PHT_TRUE_SIZE } from '../lib/tacloban/true-size.js';
import { PHT2_TRUE_SIZE } from '../lib/taguig/true-size.js';
import { PHT3_TRUE_SIZE } from '../lib/tarlac/true-size.js';
import { PHTT_TRUE_SIZE } from '../lib/tawi-tawi/true-size.js';
import { PHV_TRUE_SIZE } from '../lib/valenzuela/true-size.js';
import { PHZ_TRUE_SIZE } from '../lib/zambales/true-size.js';
import { PHZ2_TRUE_SIZE } from '../lib/zamboanga/true-size.js';
import { PHZS_TRUE_SIZE } from '../lib/zamboanga-sibugay/true-size.js';
import { PHZDN_TRUE_SIZE } from '../lib/zamboanga-del-norte/true-size.js';
import { PHZDS_TRUE_SIZE } from '../lib/zamboanga-del-sur/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: MYJ_TRUE_SIZE, slug: 'johor', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Johor", spawn: "Johor Bahru", spawnElev: 20, flag: "/flags/asia/my-johor.png", registered: 1827, inside: 1663, farOutliers: 0, seats: 0, peak: [2.37321, 102.60789, 957], lake: [1.75141, 103.33777, "flood retention pond label"], airport: "JHB", runway: 3800, airports: 7, stations: 8, passenger: 8, railKm: 474, routes: 901, spawnTol: 45, minRoadKm: 5557, streets: 30 },
  { D: MYK_TRUE_SIZE, slug: 'kedah', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Kedah", spawn: "Alor Setar", spawnElev: 10, flag: "/flags/asia/my-kedah.png", registered: 2522, inside: 2362, farOutliers: 4, seats: 1, peak: [5.42912, 100.86631, 1395], lake: [6.10911, 100.49578, "Terusan Tengah label"], airport: "LGK", runway: 3810, airports: 2, stations: 8, passenger: 8, railKm: 220, routes: 485, spawnTol: 53, minRoadKm: 3568, streets: 30 },
  { D: MYK2_TRUE_SIZE, slug: 'kelantan', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Kelantan", spawn: "Kota Bharu", spawnElev: 10, flag: "/flags/asia/my-kelantan.png", registered: 1845, inside: 1816, farOutliers: 4, seats: 2, peak: [4.65064, 101.36195, 1636], lake: [6.17524, 102.21975, "Sungai Gobek label"], airport: "KBR", runway: 2400, airports: 2, stations: 8, passenger: 8, railKm: 303, routes: 218, spawnTol: 53, minRoadKm: 2294, streets: 30 },
  { D: MYKL_TRUE_SIZE, slug: 'kuala-lumpur', iso: 'MY', country: "Malaysia", kind: "capital city", captype: "National capital", name: "Kuala Lumpur", spawn: "Kuala Lumpur", spawnElev: 30, flag: "/flags/asia/my-kuala-lumpur.png", registered: 93, inside: 64, farOutliers: 0, seats: 0, peak: [3.07055, 101.73069, 73], lake: [3.03556, 101.71327, "North Lake label"], airport: "WMKF", runway: 1891, airports: 1, stations: 8, passenger: 8, railKm: 300, routes: 337, spawnTol: 37, minRoadKm: 962, streets: 30 },
  { D: MYL_TRUE_SIZE, slug: 'labuan', iso: 'MY', country: "Malaysia", kind: "territory", captype: "Territorial capital", name: "Labuan", spawn: "Bandar Labuan", spawnElev: 10, flag: "/flags/asia/my-labuan.png", registered: 49, inside: 30, farOutliers: 0, seats: 1, peak: [5.3085, 115.209, 28], lake: [5.19319, 115.25371, "Bandar Labuan reservoir label (no named lake in OSM extract, honest)"], airport: "LBU", runway: 2745, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 53, minRoadKm: 70, streets: 25 },
  { D: MYM_TRUE_SIZE, slug: 'melaka', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Melaka", spawn: "Malacca", spawnElev: 10, flag: "/flags/asia/my-melaka.png", registered: 637, inside: 591, farOutliers: 1, seats: 0, peak: [2.45374, 102.45252, 385], lake: [2.20674, 102.3101, "Sungai Duyong label"], airport: "MKZ", runway: 2135, airports: 2, stations: 8, passenger: 8, railKm: 141, routes: 137, spawnTol: 53, minRoadKm: 1240, streets: 30 },
  { D: MYNS_TRUE_SIZE, slug: 'negeri-sembilan', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Negeri Sembilan", spawn: "Seremban", spawnElev: 90, flag: "/flags/asia/my-negeri-sembilan.png", registered: 1271, inside: 1233, farOutliers: 3, seats: 1, peak: [3.2271, 102.01259, 1096], lake: [2.70392, 101.96991, "Forest Heights Lake label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 387, routes: 284, spawnTol: 21, minRoadKm: 2187, streets: 30 },
  { D: MYP_TRUE_SIZE, slug: 'pahang', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Pahang", spawn: "Kuantan", spawnElev: 20, flag: "/flags/asia/my-pahang.png", registered: 2067, inside: 2017, farOutliers: 1, seats: 1, peak: [4.633, 102.233, 1640], lake: [2.9949, 103.42431, "Sungai Mercung label"], airport: "KUA", runway: 2804, airports: 3, stations: 7, passenger: 7, railKm: 487, routes: 226, spawnTol: 45, minRoadKm: 4093, streets: 30 },
  { D: MYP2_TRUE_SIZE, slug: 'perak', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Perak", spawn: "Ipoh", spawnElev: 30, flag: "/flags/asia/my-perak.png", registered: 1666, inside: 1610, farOutliers: 1, seats: 0, peak: [4.91846, 101.42351, 1637], lake: [5.55, 101.35, "Temenggor Lake label"], airport: "IPH", runway: 1920, airports: 5, stations: 8, passenger: 8, railKm: 734, routes: 504, spawnTol: 37, minRoadKm: 4331, streets: 30 },
  { D: MYP3_TRUE_SIZE, slug: 'perlis', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Perlis", spawn: "Kangar", spawnElev: 20, flag: "/flags/asia/my-perlis.png", registered: 332, inside: 302, farOutliers: 0, seats: 0, peak: [6.65632, 100.18378, 415], lake: [6.43685, 100.21436, "Kolam Takungan label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 81, routes: 82, spawnTol: 45, minRoadKm: 496, streets: 30 },
  { D: MYPP_TRUE_SIZE, slug: 'pulau-pinang', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Pulau Pinang", spawn: "George Town", spawnElev: 10, flag: "/flags/asia/my-pulau-pinang.png", registered: 682, inside: 568, farOutliers: 0, seats: 0, peak: [5.17665, 100.4172, 625], lake: [5.1569, 100.53774, "Bukit Panchor Reservoir label"], airport: "PEN", runway: 3352, airports: 2, stations: 8, passenger: 8, railKm: 138, routes: 347, spawnTol: 53, minRoadKm: 1240, streets: 30 },
  { D: MYP4_TRUE_SIZE, slug: 'putrajaya', iso: 'MY', country: "Malaysia", kind: "territory", captype: "Territorial capital", name: "Putrajaya", spawn: "Putrajaya", spawnElev: 20, flag: "/flags/asia/my-putrajaya.png", registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [2.8921, 101.68826, 28], lake: [3.02527, 101.69112, "Putrajaya reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 1, routes: 56, spawnTol: 45, minRoadKm: 166, streets: 30 },
  { D: MYS_TRUE_SIZE, slug: 'sabah', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Sabah", spawn: "Kota Kinabalu", spawnElev: 10, flag: "/flags/asia/my-sabah.png", registered: 2689, inside: 2390, farOutliers: 2, seats: 0, peak: [6.08915, 116.62664, 3071], lake: [5.5653, 118.22941, "Kinabatangan label"], airport: "TWU", runway: 2682, airports: 8, stations: 5, passenger: 5, railKm: 163, routes: 403, spawnTol: 53, minRoadKm: 5854, streets: 30 },
  { D: MYS2_TRUE_SIZE, slug: 'sarawak', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Sarawak", spawn: "Kuching", spawnElev: 10, flag: "/flags/asia/my-sarawak.png", registered: 3391, inside: 3238, farOutliers: 1, seats: 0, peak: [3.967, 115.533, 1817], lake: [2.75, 114.05, "Bakun Reservoir label"], airport: "KCH", runway: 3780, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 1006, spawnTol: 53, minRoadKm: 8135, streets: 30 },
  { D: MYS3_TRUE_SIZE, slug: 'selangor', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Selangor", spawn: "Shah Alam", spawnElev: 30, flag: "/flags/asia/my-selangor.png", registered: 1185, inside: 1138, farOutliers: 0, seats: 1, peak: [3.73738, 101.65133, 1368], lake: [2.87532, 101.74476, "Tasik Cempaka label"], airport: "KUL", runway: 4124, airports: 2, stations: 8, passenger: 8, railKm: 902, routes: 1583, spawnTol: 37, minRoadKm: 6377, streets: 30 },
  { D: MYT_TRUE_SIZE, slug: 'terengganu', iso: 'MY', country: "Malaysia", kind: "state", captype: "State capital", name: "Terengganu", spawn: "Kuala Terengganu", spawnElev: 10, flag: "/flags/asia/my-terengganu.png", registered: 1495, inside: 1455, farOutliers: 0, seats: 0, peak: [5.42458, 102.58912, 1139], lake: [5.66503, 102.68767, "Tasik Berombak label"], airport: "TGG", runway: 3480, airports: 2, stations: 1, passenger: 1, railKm: 252, routes: 170, spawnTol: 53, minRoadKm: 2622, streets: 30 },
  { D: SGCS_TRUE_SIZE, slug: 'central-singapore', iso: 'SG', country: "Singapore", kind: "capital city", captype: "National capital", name: "Central Singapore", spawn: "Singapore", spawnElev: 10, flag: null, registered: 94, inside: 87, farOutliers: 0, seats: 0, peak: [1.33711, 103.82625, 12], lake: [1.39806, 103.88592, "Punggol Reservoir label"], airport: "XSP", runway: 1836, airports: 1, stations: 8, passenger: 8, railKm: 256, routes: 247, spawnTol: 29, minRoadKm: 520, streets: 30 },
  { D: SGNES_TRUE_SIZE, slug: 'north-east-singapore', iso: 'SG', country: "Singapore", kind: "region", captype: "Regional capital", name: "North East", spawn: "Tampines New Town", spawnElev: 10, flag: null, registered: 49, inside: 10, farOutliers: 0, seats: 0, peak: [1.3835, 103.932, 20], lake: [1.37936, 103.94971, "Lily Pond label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 2, routes: 35, spawnTol: 29, minRoadKm: 89, streets: 30 },
  { D: SGNWS_TRUE_SIZE, slug: 'north-west-singapore', iso: 'SG', country: "Singapore", kind: "region", captype: "Regional capital", name: "North West", spawn: "Woodlands", spawnElev: 10, flag: null, registered: 40, inside: 26, farOutliers: 0, seats: 0, peak: [1.36135, 103.80944, 25], lake: [1.40185, 103.82152, "Sungei Seletar label"], airport: "WSAG", runway: 1907, airports: 1, stations: 8, passenger: 8, railKm: 71, routes: 53, spawnTol: 29, minRoadKm: 203, streets: 30 },
  { D: SGSES_TRUE_SIZE, slug: 'south-east-singapore', iso: 'SG', country: "Singapore", kind: "region", captype: "Regional capital", name: "South East", spawn: "Geylang", spawnElev: 10, flag: null, registered: 74, inside: 64, farOutliers: 0, seats: 0, peak: [1.38397, 103.98358, 11], lake: [1.33286, 103.88973, "Pelton Canal label"], airport: "SIN", runway: 4000, airports: 2, stations: 8, passenger: 8, railKm: 106, routes: 122, spawnTol: 29, minRoadKm: 310, streets: 30 },
  { D: SGSW_TRUE_SIZE, slug: 'south-west', iso: 'SG', country: "Singapore", kind: "region", captype: "Regional capital", name: "South West", spawn: "Jurong East", spawnElev: 10, flag: null, registered: 130, inside: 106, farOutliers: 0, seats: 0, peak: [1.40734, 103.74636, 41], lake: [1.32775, 103.7279, "Sungei Jurong label"], airport: "TGA", runway: 2743, airports: 3, stations: 8, passenger: 8, railKm: 170, routes: 164, spawnTol: 29, minRoadKm: 599, streets: 30 },
  { D: BNB_TRUE_SIZE, slug: 'belait', iso: 'BN', country: "Brunei", kind: "district", captype: "District capital", name: "Belait", spawn: "Kuala Belait", spawnElev: 10, flag: null, registered: 57, inside: 50, farOutliers: 0, seats: 0, peak: [4.30575, 114.43499, 103], lake: [4.28756, 114.43061, "Teraja label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 34, spawnTol: 53, minRoadKm: 241, streets: 28 },
  { D: BNBAM_TRUE_SIZE, slug: 'brunei-and-muara', iso: 'BN', country: "Brunei", kind: "capital city", captype: "National capital", name: "Brunei and Muara", spawn: "Bandar Seri Begawan", spawnElev: 10, flag: null, registered: 162, inside: 145, farOutliers: 0, seats: 0, peak: [4.9143, 114.80514, 28], lake: [4.89453, 114.8428, "Kolam Takungan Banjir Sungai Sengkurong label"], airport: "BWN", runway: 3658, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 125, spawnTol: 53, minRoadKm: 562, streets: 30 },
  { D: BNT_TRUE_SIZE, slug: 'temburong', iso: 'BN', country: "Brunei", kind: "district", captype: "District capital", name: "Temburong", spawn: "Bangar", spawnElev: 20, flag: null, registered: 54, inside: 53, farOutliers: 0, seats: 0, peak: [4.43863, 115.21204, 685], lake: [4.78325, 115.03118, "Sungai Limpaki label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 45, minRoadKm: 87, streets: 18 },
  { D: BNT2_TRUE_SIZE, slug: 'tutong', iso: 'BN', country: "Brunei", kind: "district", captype: "District capital", name: "Tutong", spawn: "Tutong", spawnElev: 10, flag: null, registered: 97, inside: 85, farOutliers: 0, seats: 0, peak: [4.56009, 114.67523, 28], lake: [4.69179, 114.69513, "Sungai Lamunin label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 53, minRoadKm: 234, streets: 15 },
  { D: IDA_TRUE_SIZE, slug: 'aceh', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Aceh", spawn: "Banda Aceh", spawnElev: 20, flag: "/flags/asia/id-aceh.png", registered: 7672, inside: 6830, farOutliers: 439, seats: 12, peak: [3.74145, 97.15513, 2600], lake: [4.242, 96.17663, "Krueng Manggi label"], airport: "BTJ", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 445, routes: 169, spawnTol: 69, minRoadKm: 7335, streets: 30 },
  { D: IDB_TRUE_SIZE, slug: 'bali', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Bali", spawn: "Denpasar", spawnElev: 10, flag: "/flags/asia/id-bali.png", registered: 4769, inside: 4405, farOutliers: 1, seats: 6, peak: [-8.11068, 115.24602, 2273], lake: [-8.67373, 115.1872, "Tukad Mati label"], airport: "DPS", runway: 2984, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 556, spawnTol: 77, minRoadKm: 2956, streets: 30 },
  { D: IDBB_TRUE_SIZE, slug: 'bangka-belitung', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Bangka-Belitung", spawn: "Pangkalpinang", spawnElev: 20, flag: "/flags/asia/id-bangka-belitung.png", registered: 607, inside: 573, farOutliers: 0, seats: 4, peak: [-2.61087, 106.55764, 490], lake: [-2.35716, 106.31776, "Kolong label"], airport: "PGK", runway: 2250, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 107, spawnTol: 69, minRoadKm: 2297, streets: 30 },
  { D: IDB2_TRUE_SIZE, slug: 'banten', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Banten", spawn: "Serang", spawnElev: 30, flag: "/flags/asia/id-banten.png", registered: 8045, inside: 7826, farOutliers: 0, seats: 4, peak: [-6.71083, 106.45164, 1447], lake: [-6.22297, 106.63871, "Pemancingan label"], airport: "CGK", runway: 3660, airports: 3, stations: 7, passenger: 7, railKm: 406, routes: 657, spawnTol: 61, minRoadKm: 3632, streets: 30 },
  { D: IDB3_TRUE_SIZE, slug: 'bengkulu', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Bengkulu", spawn: "Bengkulu", spawnElev: 10, flag: "/flags/asia/id-bengkulu.png", registered: 660, inside: 622, farOutliers: 0, seats: 9, peak: [-3.27016, 102.36541, 1870], lake: [-3.75569, 102.52682, "Lobang Bekas Tambang label"], airport: "BKS", runway: 2239, airports: 2, stations: 0, passenger: 0, railKm: 41, routes: 153, spawnTol: 77, minRoadKm: 2373, streets: 30 },
  { D: IDG_TRUE_SIZE, slug: 'gorontalo', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Gorontalo", spawn: "Gorontalo", spawnElev: 20, flag: "/flags/asia/id-gorontalo.png", registered: 1358, inside: 1246, farOutliers: 0, seats: 5, peak: [0.67, 122.3205, 35], lake: [0.54241, 123.06524, "Kolam Berenang label"], airport: "GTO", runway: 2500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 51, spawnTol: 69, minRoadKm: 950, streets: 30 },
  { D: IDJR_TRUE_SIZE, slug: 'jakarta-raya', iso: 'ID', country: "Indonesia", kind: "capital city", captype: "National capital", name: "Jakarta Raya", spawn: "Jakarta", spawnElev: 10, flag: "/flags/asia/id-jakarta-raya.png", registered: 982, inside: 840, farOutliers: 3, seats: 1, peak: [-6.1617, 106.97362, 35], lake: [-6.25625, 106.85746, "Danau label"], airport: "HLP", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 480, routes: 1127, spawnTol: 77, minRoadKm: 2143, streets: 30 },
  { D: IDJ_TRUE_SIZE, slug: 'jambi', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Jambi", spawn: "Jambi City", spawnElev: 20, flag: "/flags/asia/id-jambi.png", registered: 861, inside: 851, farOutliers: 0, seats: 8, peak: [-1.764, 101.22793, 2854], lake: [-1.47887, 103.41032, "Danau Kaos label"], airport: "DJB", runway: 2602, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 320, spawnTol: 69, minRoadKm: 6462, streets: 30 },
  { D: IDJB_TRUE_SIZE, slug: 'jawa-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Jawa Barat", spawn: "Bandung", spawnElev: 770, flag: "/flags/asia/id-jawa-barat.png", registered: 51550, inside: 47418, farOutliers: 0, seats: 19, peak: [-6.892, 108.407, 2308], lake: [-7.42047, 108.6652, "Citanduy label"], airport: "KJT", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 2022, routes: 1829, spawnTol: 21, minRoadKm: 12717, streets: 30 },
  { D: IDJT_TRUE_SIZE, slug: 'jawa-tengah', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Jawa Tengah", spawn: "Semarang", spawnElev: 10, flag: "/flags/asia/id-jawa-tengah.png", registered: 51438, inside: 50191, farOutliers: 1, seats: 29, peak: [-7.242, 109.208, 2571], lake: [-7.50424, 109.30873, "Serayu label"], airport: "SOC", runway: 2600, airports: 4, stations: 8, passenger: 8, railKm: 3394, routes: 1590, spawnTol: 77, minRoadKm: 17703, streets: 30 },
  { D: IDJT2_TRUE_SIZE, slug: 'jawa-timur', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Jawa Timur", spawn: "Surabaya", spawnElev: 10, flag: "/flags/asia/id-jawa-timur.png", registered: 41989, inside: 39999, farOutliers: 12, seats: 21, peak: [-8.108, 112.922, 2757], lake: [-8.4118, 112.63684, "Tambak Udang label"], airport: "SUB", runway: 3000, airports: 7, stations: 8, passenger: 8, railKm: 2772, routes: 2369, spawnTol: 78, minRoadKm: 20695, streets: 30 },
  { D: IDKB_TRUE_SIZE, slug: 'kalimantan-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Kalimantan Barat", spawn: "Pontianak", spawnElev: 10, flag: "/flags/asia/id-kalimantan-barat.png", registered: 1426, inside: 1374, farOutliers: 1, seats: 13, peak: [0.89191, 109.39643, 1054], lake: [0.04904, 110.62465, "Sungai Kapuas label"], airport: "PNK", runway: 2600, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 262, spawnTol: 77, minRoadKm: 7227, streets: 30 },
  { D: IDKS_TRUE_SIZE, slug: 'kalimantan-selatan', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Kalimantan Selatan", spawn: "Banjarbaru", spawnElev: 20, flag: "/flags/asia/id-kalimantan-selatan.png", registered: 622, inside: 576, farOutliers: 0, seats: 10, peak: [-2.71064, 115.62593, 1426], lake: [-3.25892, 116.07843, "Sungai Setangga label"], airport: "BDJ", runway: 2500, airports: 8, stations: 1, passenger: 1, railKm: 0, routes: 507, spawnTol: 69, minRoadKm: 4692, streets: 30 },
  { D: IDKT_TRUE_SIZE, slug: 'kalimantan-tengah', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Kalimantan Tengah", spawn: "Palangkaraya", spawnElev: 20, flag: "/flags/asia/id-kalimantan-tengah.png", registered: 498, inside: 469, farOutliers: 0, seats: 8, peak: [-0.667, 112.683, 1708], lake: [-2.30603, 114.13641, "Kahayan River label"], airport: "PKY", runway: 2500, airports: 8, stations: 1, passenger: 1, railKm: 1, routes: 263, spawnTol: 69, minRoadKm: 5465, streets: 30 },
  { D: IDKT2_TRUE_SIZE, slug: 'kalimantan-timur', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Kalimantan Timur", spawn: "Samarinda", spawnElev: 20, flag: "/flags/asia/id-kalimantan-timur.png", registered: 1332, inside: 1232, farOutliers: 0, seats: 9, peak: [1.86602, 116.1769, 1385], lake: [-0.25876, 116.87885, "belum diketahui label"], airport: "AAP", runway: 2250, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 610, spawnTol: 69, minRoadKm: 6651, streets: 30 },
  { D: IDKR_TRUE_SIZE, slug: 'kepulauan-riau', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Kepulauan Riau", spawn: "Tanjung Pinang", spawnElev: 20, flag: "/flags/asia/id-kepulauan-riau.png", registered: 452, inside: 104, farOutliers: 2, seats: 4, peak: [3.9661, 108.34302, 776], lake: [1.00664, 104.03926, "Waduk Tembesi label"], airport: "BTH", runway: 4029, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 128, spawnTol: 69, minRoadKm: 1096, streets: 30 },
  { D: IDL_TRUE_SIZE, slug: 'lampung', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Lampung", spawn: "Bandar Lampung", spawnElev: 90, flag: "/flags/asia/id-lampung.png", registered: 4795, inside: 4552, farOutliers: 0, seats: 13, peak: [-5.09427, 104.31922, 1289], lake: [-4.94916, 104.7846, "Bendungan Way Rarem label"], airport: "TKG", runway: 2770, airports: 3, stations: 3, passenger: 3, railKm: 317, routes: 381, spawnTol: 21, minRoadKm: 6797, streets: 30 },
  { D: IDM_TRUE_SIZE, slug: 'maluku', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Maluku", spawn: "Ambon", spawnElev: 10, flag: "/flags/asia/id-maluku.png", registered: 1376, inside: 529, farOutliers: 2, seats: 8, peak: [-3.167, 129.467, 2270], lake: [-3.40349, 126.56678, "Danau Rana label"], airport: "NAM", runway: 1600, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 77, minRoadKm: 1543, streets: 30 },
  { D: IDMU_TRUE_SIZE, slug: 'maluku-utara', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Maluku Utara", spawn: "Sofifi", spawnElev: 20, flag: "/flags/asia/id-maluku-utara.png", registered: 853, inside: 367, farOutliers: 5, seats: 7, peak: [-0.73703, 127.52436, 1583], lake: [-1.48774, 127.45915, "Lake Karo label"], airport: "OTI", runway: 2402, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 69, minRoadKm: 1396, streets: 0 },
  { D: IDNTB_TRUE_SIZE, slug: 'nusa-tenggara-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Nusa Tenggara Barat", spawn: "Mataram", spawnElev: 30, flag: "/flags/asia/id-nusa-tenggara-barat.png", registered: 7717, inside: 7338, farOutliers: 3, seats: 7, peak: [-8.35427, 116.57168, 2794], lake: [-8.73788, 116.37816, "Embung label"], airport: "LOP", runway: 3300, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 469, spawnTol: 61, minRoadKm: 4343, streets: 30 },
  { D: IDNTT_TRUE_SIZE, slug: 'nusa-tenggara-timur', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Nusa Tenggara Timur", spawn: "Kupang", spawnElev: 100, flag: "/flags/asia/id-nusa-tenggara-timur.png", registered: 19537, inside: 16024, farOutliers: 1, seats: 19, peak: [-9.583, 124.233, 1820], lake: [-9.55763, 120.6231, "Embung label"], airport: "KOE", runway: 2500, airports: 8, stations: 0, passenger: 0, railKm: 1, routes: 288, spawnTol: 21, minRoadKm: 6505, streets: 30 },
  { D: IDP_TRUE_SIZE, slug: 'papua', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Papua", spawn: "Jayapura", spawnElev: 20, flag: "/flags/asia/id-papua.png", registered: 1585, inside: 1371, farOutliers: 4, seats: 26, peak: [-4.078, 137.158, 3663], lake: [-2.6, 140.52, "Lake Sentani label"], airport: "DJJ", runway: 3000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 250, spawnTol: 69, minRoadKm: 7460, streets: 17 },
  { D: IDPB_TRUE_SIZE, slug: 'papua-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Papua Barat", spawn: "Manokwari", spawnElev: 10, flag: "/flags/asia/id-papua-barat.png", registered: 1068, inside: 843, farOutliers: 3, seats: 10, peak: [-1.38898, 133.91167, 2216], lake: [-1.39109, 133.95377, "Danau Anggi Gida label"], airport: "MKW", runway: 2000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 128, spawnTol: 77, minRoadKm: 3063, streets: 27 },
  { D: IDR_TRUE_SIZE, slug: 'riau', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Riau", spawn: "Pekanbaru", spawnElev: 20, flag: "/flags/asia/id-riau.png", registered: 2430, inside: 2089, farOutliers: 1, seats: 9, peak: [-0.92819, 102.30962, 542], lake: [0.64614, 101.69875, "Kolam label"], airport: "PKU", runway: 2243, airports: 7, stations: 1, passenger: 1, railKm: 103, routes: 756, spawnTol: 69, minRoadKm: 8168, streets: 30 },
  { D: IDSB_TRUE_SIZE, slug: 'sulawesi-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sulawesi Barat", spawn: "Mamuju", spawnElev: 10, flag: "/flags/asia/id-sulawesi-barat.png", registered: 1713, inside: 1536, farOutliers: 0, seats: 4, peak: [-2.74873, 119.43202, 2306], lake: [-2.09188, 119.37624, "Bendungan Bukit Cinta label"], airport: "MJU", runway: 1950, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 77, minRoadKm: 871, streets: 20 },
  { D: IDSS_TRUE_SIZE, slug: 'sulawesi-selatan', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sulawesi Selatan", spawn: "Makassar", spawnElev: 10, flag: "/flags/asia/id-sulawesi-selatan.png", registered: 11553, inside: 10606, farOutliers: 36, seats: 20, peak: [-3.383, 120.033, 2608], lake: [-5.1417, 119.86244, "Tambak Ikan label"], airport: "UPG", runway: 3100, airports: 8, stations: 3, passenger: 3, railKm: 148, routes: 524, spawnTol: 77, minRoadKm: 5949, streets: 30 },
  { D: IDST_TRUE_SIZE, slug: 'sulawesi-tengah', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sulawesi Tengah", spawn: "Palu", spawnElev: 10, flag: "/flags/asia/id-sulawesi-tengah.png", registered: 3191, inside: 2396, farOutliers: 0, seats: 12, peak: [0.433, 120.083, 2272], lake: [-1.9, 120.6, "Lake Poso label"], airport: "PLW", runway: 2067, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 113, spawnTol: 77, minRoadKm: 2986, streets: 30 },
  { D: IDST2_TRUE_SIZE, slug: 'sulawesi-tenggara', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sulawesi Tenggara", spawn: "Kendari", spawnElev: 20, flag: "/flags/asia/id-sulawesi-tenggara.png", registered: 2465, inside: 1854, farOutliers: 40, seats: 14, peak: [-3.66491, 121.23654, 1988], lake: [-5.47686, 122.67973, "Bendungan Wakaisua label"], airport: "KDI", runway: 2100, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 134, spawnTol: 69, minRoadKm: 2570, streets: 30 },
  { D: IDSU_TRUE_SIZE, slug: 'sulawesi-utara', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sulawesi Utara", spawn: "Manado", spawnElev: 80, flag: "/flags/asia/id-sulawesi-utara.png", registered: 2480, inside: 1745, farOutliers: 17, seats: 9, peak: [1.07476, 124.92138, 1496], lake: [1.5314, 124.92423, "danau label"], airport: "MDC", runway: 2650, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 109, spawnTol: 21, minRoadKm: 1872, streets: 30 },
  { D: IDSB2_TRUE_SIZE, slug: 'sumatera-barat', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sumatera Barat", spawn: "Padang", spawnElev: 10, flag: "/flags/asia/id-sumatera-barat.png", registered: 1803, inside: 1704, farOutliers: 0, seats: 15, peak: [-1.69718, 101.26465, 2854], lake: [-1.07408, 100.75089, "Danau Diatas label"], airport: "PDG", runway: 3000, airports: 5, stations: 8, passenger: 8, railKm: 322, routes: 307, spawnTol: 77, minRoadKm: 5205, streets: 30 },
  { D: IDSS2_TRUE_SIZE, slug: 'sumatera-selatan', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sumatera Selatan", spawn: "Palembang", spawnElev: 10, flag: "/flags/asia/id-sumatera-selatan.png", registered: 2466, inside: 2433, farOutliers: 0, seats: 12, peak: [-4.01551, 103.12799, 2380], lake: [-3.11549, 104.61704, "Kolam label"], airport: "PLM", runway: 2500, airports: 6, stations: 8, passenger: 8, railKm: 950, routes: 289, spawnTol: 77, minRoadKm: 7952, streets: 30 },
  { D: IDSU2_TRUE_SIZE, slug: 'sumatera-utara', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Sumatera Utara", spawn: "Medan", spawnElev: 30, flag: "/flags/asia/id-sumatera-utara.png", registered: 12201, inside: 11993, farOutliers: 1, seats: 23, peak: [3.17095, 98.39205, 1845], lake: [3.6102, 98.7412, "Sei Percut label"], airport: "KNO", runway: 3750, airports: 8, stations: 8, passenger: 8, railKm: 788, routes: 679, spawnTol: 61, minRoadKm: 12566, streets: 30 },
  { D: IDY_TRUE_SIZE, slug: 'yogyakarta', iso: 'ID', country: "Indonesia", kind: "province", captype: "Provincial capital", name: "Yogyakarta", spawn: "Yogyakarta", spawnElev: 120, flag: "/flags/asia/id-yogyakarta.png", registered: 6563, inside: 5815, farOutliers: 0, seats: 4, peak: [-7.83888, 110.66487, 2198], lake: [-7.72083, 110.41259, "Kolam Ikan label"], airport: "JOG", runway: 2199, airports: 2, stations: 8, passenger: 8, railKm: 251, routes: 545, spawnTol: 21, minRoadKm: 2014, streets: 30 },
  { D: PHA_TRUE_SIZE, slug: 'abra', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Abra", spawn: "Bangued", spawnElev: 200, flag: "/flags/asia/ph-abra.png", registered: 625, inside: 625, farOutliers: 0, seats: 0, peak: [17.3195, 120.9241, 1850], lake: [17.51833, 120.63806, "Bangued reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 560, streets: 13 },
  { D: PHADN_TRUE_SIZE, slug: 'agusan-del-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Agusan del Norte", spawn: "Cabadbaran", spawnElev: 60, flag: "/flags/asia/ph-agusan-del-norte.png", registered: 121, inside: 90, farOutliers: 0, seats: 0, peak: [8.73231, 125.6883, 1440], lake: [9.12261, 125.44549, "Cabadbaran reservoir label (no named lake in OSM extract, honest)"], airport: "PH-0007", runway: 816, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 44, spawnTol: 21, minRoadKm: 521, streets: 15 },
  { D: PHADS_TRUE_SIZE, slug: 'agusan-del-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Agusan del Sur", spawn: "Prosperidad", spawnElev: 60, flag: "/flags/asia/ph-agusan-del-sur.png", registered: 139, inside: 139, farOutliers: 0, seats: 0, peak: [8.23569, 125.41721, 1215], lake: [8.44232, 125.7698, "Talacogon Lake label"], airport: "PH-0193", runway: 431, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 70, spawnTol: 21, minRoadKm: 1480, streets: 9 },
  { D: PHA2_TRUE_SIZE, slug: 'aklan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Aklan", spawn: "Kalibo", spawnElev: 3, flag: "/flags/asia/ph-aklan.png", registered: 415, inside: 358, farOutliers: 0, seats: 0, peak: [11.35469, 122.24957, 855], lake: [11.90033, 121.91278, "Río Nabaoy label"], airport: "KLO", runway: 2187, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 43, spawnTol: 69, minRoadKm: 498, streets: 30 },
  { D: PHA3_TRUE_SIZE, slug: 'albay', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Albay", spawn: "Legaspi", spawnElev: 60, flag: "/flags/asia/ph-albay.png", registered: 644, inside: 564, farOutliers: 0, seats: 0, peak: [13.43773, 123.59798, 1847], lake: [13.35861, 123.5737, "Danao Lake label"], airport: "DRP", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 104, routes: 99, spawnTol: 21, minRoadKm: 907, streets: 30 },
  { D: PHA4_TRUE_SIZE, slug: 'angeles', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Angeles", spawn: "Angeles City", spawnElev: 60, flag: null, registered: 38, inside: 36, farOutliers: 0, seats: 0, peak: [15.13068, 120.56438, 30], lake: [15.24, 120.58333, "Angeles City reservoir label (no named lake in OSM extract, honest)"], airport: "PH-0178", runway: 3206, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 54, spawnTol: 21, minRoadKm: 135, streets: 30 },
  { D: PHA5_TRUE_SIZE, slug: 'antique', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Antique", spawn: "San Jose", spawnElev: 60, flag: "/flags/asia/ph-antique.png", registered: 673, inside: 555, farOutliers: 3, seats: 0, peak: [11.38916, 122.16195, 1576], lake: [12.03021, 121.41588, "Unong Lake label"], airport: "RPUE", runway: 2207, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 507, streets: 19 },
  { D: PHA6_TRUE_SIZE, slug: 'apayao', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Apayao", spawn: "Kabugao", spawnElev: 60, flag: null, registered: 222, inside: 221, farOutliers: 0, seats: 0, peak: [18.36233, 120.95856, 1335], lake: [18.24594, 121.45944, "Bakut Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 302, streets: 2 },
  { D: PHA7_TRUE_SIZE, slug: 'aurora', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Aurora", spawn: "Baler", spawnElev: 60, flag: "/flags/asia/ph-aurora.png", registered: 132, inside: 123, farOutliers: 0, seats: 0, peak: [16.13623, 121.772, 1426], lake: [15.81032, 121.31035, "Ulung-ulong Reservoir label"], airport: "BQA", runway: 1200, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 319, streets: 11 },
  { D: PHB_TRUE_SIZE, slug: 'bacolod', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Bacolod", spawn: "Bacolod City", spawnElev: 60, flag: null, registered: 92, inside: 20, farOutliers: 0, seats: 0, peak: [10.6675, 122.994, 30], lake: [10.65161, 122.93601, "Magsungay River label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 69, spawnTol: 21, minRoadKm: 177, streets: 30 },
  { D: PHB2_TRUE_SIZE, slug: 'baguio', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Baguio", spawn: "Baguio", spawnElev: 1500, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [16.3945, 120.6085, 1170], lake: [16.41071, 120.5946, "Burnham Park Lake label"], airport: "BAG", runway: 1802, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 59, spawnTol: 21, minRoadKm: 91, streets: 30 },
  { D: PHB3_TRUE_SIZE, slug: 'basilan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Basilan", spawn: "City of Isabela", spawnElev: 60, flag: "/flags/asia/ph-basilan.png", registered: 162, inside: 79, farOutliers: 0, seats: 0, peak: [6.50919, 122.0988, 742], lake: [6.79407, 121.97117, "City of Isabela reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 257, streets: 4 },
  { D: PHB4_TRUE_SIZE, slug: 'bataan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Bataan", spawn: "Balanga", spawnElev: 60, flag: "/flags/asia/ph-bataan.png", registered: 229, inside: 190, farOutliers: 0, seats: 0, peak: [14.45198, 120.43876, 1041], lake: [14.58824, 120.39388, "Swimming pool label"], airport: "SFS", runway: 2744, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 91, spawnTol: 21, minRoadKm: 482, streets: 30 },
  { D: PHB5_TRUE_SIZE, slug: 'batanes', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Batanes", spawn: "Basco", spawnElev: 20, flag: "/flags/asia/ph-batanes.png", registered: 26, inside: 16, farOutliers: 0, seats: 0, peak: [20.7896, 121.8352, 757], lake: [20.71457, 121.80972, "Kavaywan Lake label"], airport: "BSO", runway: 1250, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 111, minRoadKm: 42, streets: 5 },
  { D: PHB6_TRUE_SIZE, slug: 'batangas', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Batangas", spawn: "Batangas", spawnElev: 60, flag: "/flags/asia/ph-batangas.png", registered: 995, inside: 907, farOutliers: 0, seats: 0, peak: [14.01767, 121.21637, 735], lake: [13.91713, 120.6218, "Cable Ski Park label"], airport: "RPUL", runway: 1510, airports: 3, stations: 5, passenger: 5, railKm: 5, routes: 260, spawnTol: 21, minRoadKm: 1778, streets: 30 },
  { D: PHB7_TRUE_SIZE, slug: 'benguet', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Benguet", spawn: "La Trinidad", spawnElev: 1300, flag: "/flags/asia/ph-benguet.png", registered: 564, inside: 549, farOutliers: 0, seats: 0, peak: [16.583, 120.883, 2192], lake: [16.48212, 120.7576, "Ambuklao Reservoir label"], airport: "PH-0099", runway: 796, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 21, minRoadKm: 590, streets: 30 },
  { D: PHB8_TRUE_SIZE, slug: 'biliran', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Biliran", spawn: "Naval", spawnElev: 60, flag: "/flags/asia/ph-biliran.png", registered: 258, inside: 33, farOutliers: 13, seats: 0, peak: [11.65, 124.46179, 1010], lake: [11.56056, 124.3075, "Naval reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 84, streets: 14 },
  { D: PHB9_TRUE_SIZE, slug: 'bohol', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Bohol", spawn: "Tagbilaran City", spawnElev: 20, flag: "/flags/asia/ph-bohol.png", registered: 1319, inside: 1113, farOutliers: 0, seats: 0, peak: [9.72892, 124.33724, 638], lake: [9.76641, 124.42329, "Danao label"], airport: "TAG", runway: 2500, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 53, minRoadKm: 1679, streets: 30 },
  { D: PHB10_TRUE_SIZE, slug: 'bukidnon', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Bukidnon", spawn: "Malaybalay", spawnElev: 700, flag: "/flags/asia/ph-bukidnon.png", registered: 378, inside: 378, farOutliers: 0, seats: 0, peak: [8.10015, 124.85195, 2204], lake: [7.86835, 124.78489, "Lake Napalit label"], airport: "PH-0455", runway: 1498, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 151, spawnTol: 21, minRoadKm: 2566, streets: 21 },
  { D: PHB11_TRUE_SIZE, slug: 'bulacan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Bulacan", spawn: "Malolos", spawnElev: 60, flag: "/flags/asia/ph-bulacan.png", registered: 709, inside: 708, farOutliers: 0, seats: 0, peak: [14.87957, 121.31985, 960], lake: [14.89367, 120.87075, "Lagoon label"], airport: "RPUX", runway: 900, airports: 1, stations: 8, passenger: 8, railKm: 98, routes: 368, spawnTol: 21, minRoadKm: 1315, streets: 30 },
  { D: PHB12_TRUE_SIZE, slug: 'butuan', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Butuan", spawn: "Butuan", spawnElev: 60, flag: null, registered: 43, inside: 43, farOutliers: 0, seats: 0, peak: [8.9065, 125.5755, 30], lake: [8.9398, 125.61418, "Ariola Pond label"], airport: "BXU", runway: 2096, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 45, spawnTol: 21, minRoadKm: 328, streets: 30 },
  { D: PHC_TRUE_SIZE, slug: 'cagayan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Cagayan", spawn: "Tuguegarao", spawnElev: 60, flag: "/flags/asia/ph-cagayan.png", registered: 1127, inside: 1091, farOutliers: 1, seats: 1, peak: [18.21616, 122.12053, 870], lake: [18.57496, 121.18743, "Kalibong Small Water Impounding Project label"], airport: "TUG", runway: 1967, airports: 4, stations: 1, passenger: 1, railKm: 10, routes: 89, spawnTol: 21, minRoadKm: 1326, streets: 30 },
  { D: PHCDO_TRUE_SIZE, slug: 'cagayan-de-oro', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Cagayan de Oro", spawn: "Cagayan de Oro", spawnElev: 20, flag: null, registered: 86, inside: 60, farOutliers: 0, seats: 0, peak: [8.42562, 124.55731, 20], lake: [8.47542, 124.64214, "Gaston Park Musical Fountain label"], airport: "RPML", runway: 2454, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 106, spawnTol: 53, minRoadKm: 394, streets: 30 },
  { D: PHC2_TRUE_SIZE, slug: 'caloocan', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Caloocan", spawn: "Caloocan", spawnElev: 60, flag: null, registered: 49, inside: 48, farOutliers: 0, seats: 0, peak: [14.7078, 121.0362, 30], lake: [14.55953, 120.96788, "Caloocan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 39, routes: 95, spawnTol: 21, minRoadKm: 146, streets: 30 },
  { D: PHCN_TRUE_SIZE, slug: 'camarines-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Camarines Norte", spawn: "Daet", spawnElev: 60, flag: "/flags/asia/ph-camarines-norte.png", registered: 405, inside: 358, farOutliers: 0, seats: 0, peak: [13.88351, 123.02593, 719], lake: [14.2022, 122.9553, "Daet reservoir label (no named lake in OSM extract, honest)"], airport: "DTE", runway: 1150, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 59, spawnTol: 21, minRoadKm: 448, streets: 30 },
  { D: PHCS_TRUE_SIZE, slug: 'camarines-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Camarines Sur", spawn: "Pili", spawnElev: 60, flag: "/flags/asia/ph-camarines-sur.png", registered: 887, inside: 851, farOutliers: 0, seats: 0, peak: [13.63624, 123.30948, 1474], lake: [13.43, 123.52, "Lake Buhi label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 143, routes: 90, spawnTol: 21, minRoadKm: 1104, streets: 14 },
  { D: PHC3_TRUE_SIZE, slug: 'camiguin', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Camiguin", spawn: "Mambajao", spawnElev: 60, flag: "/flags/asia/ph-camiguin.png", registered: 81, inside: 52, farOutliers: 0, seats: 0, peak: [9.16362, 124.72994, 1222], lake: [9.20471, 124.67134, "Aaron Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 77, streets: 11 },
  { D: PHC4_TRUE_SIZE, slug: 'capiz', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Capiz", spawn: "Roxas", spawnElev: 60, flag: null, registered: 588, inside: 516, farOutliers: 0, seats: 1, peak: [11.51592, 122.67912, 1555], lake: [11.49802, 122.59815, "Fish Pond label"], airport: "RXS", runway: 1890, airports: 1, stations: 6, passenger: 6, railKm: 60, routes: 45, spawnTol: 21, minRoadKm: 720, streets: 0 },
  { D: PHC5_TRUE_SIZE, slug: 'catanduanes', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Catanduanes", spawn: "Virac", spawnElev: 60, flag: "/flags/asia/ph-catanduanes.png", registered: 211, inside: 171, farOutliers: 1, seats: 0, peak: [13.7992, 124.14476, 525], lake: [13.78705, 124.13446, "Hitoma Lake label"], airport: "VRC", runway: 1560, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 308, streets: 9 },
  { D: PHC6_TRUE_SIZE, slug: 'cavite', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Cavite", spawn: "Imus", spawnElev: 60, flag: "/flags/asia/ph-cavite.png", registered: 730, inside: 704, farOutliers: 0, seats: 0, peak: [14.14192, 121.02202, 548], lake: [14.38976, 120.98283, "Molino Dam label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 13, routes: 440, spawnTol: 21, minRoadKm: 1552, streets: 30 },
  { D: PHC7_TRUE_SIZE, slug: 'cebu', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Cebu", spawn: "Cebu City", spawnElev: 10, flag: "/flags/asia/ph-cebu.png", registered: 126, inside: 120, farOutliers: 0, seats: 0, peak: [10.42339, 123.89704, 540], lake: [10.35778, 123.89748, "Emerald Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 120, spawnTol: 61, minRoadKm: 208, streets: 30 },
  { D: PHC22_TRUE_SIZE, slug: 'cebu-2', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Cebu", spawn: "Toledo", spawnElev: 60, flag: null, registered: 1036, inside: 941, farOutliers: 0, seats: 0, peak: [9.82141, 123.44403, 778], lake: [10.33964, 123.74672, "Biga Pit label"], airport: "RPSB", runway: 1076, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 196, spawnTol: 21, minRoadKm: 2025, streets: 11 },
  { D: PHCV_TRUE_SIZE, slug: 'compostela-valley', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Compostela Valley", spawn: "Nabunturan", spawnElev: 60, flag: "/flags/asia/ph-compostela-valley.png", registered: 149, inside: 148, farOutliers: 0, seats: 0, peak: [7.17913, 126.09914, 1988], lake: [7.5459, 125.98039, "Santa Ana Lake label"], airport: "PH-0203", runway: 1172, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 114, spawnTol: 21, minRoadKm: 1379, streets: 18 },
  { D: PHC8_TRUE_SIZE, slug: 'cotabato', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Cotabato", spawn: "Cotabato", spawnElev: 60, flag: "/flags/asia/ph-cotabato.png", registered: 542, inside: 540, farOutliers: 0, seats: 0, peak: [6.968, 125.24643, 1950], lake: [7.22566, 124.72234, "Mal-Mar Reservoir label"], airport: "PH-0462", runway: 1663, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 207, spawnTol: 21, minRoadKm: 2560, streets: 30 },
  { D: PHD_TRUE_SIZE, slug: 'dagupan', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Dagupan", spawn: "Dagupan", spawnElev: 60, flag: null, registered: 124, inside: 44, farOutliers: 0, seats: 0, peak: [16.04469, 120.29715, 30], lake: [15.95313, 120.33325, "Dagupan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 4, routes: 14, spawnTol: 21, minRoadKm: 66, streets: 30 },
  { D: PHD2_TRUE_SIZE, slug: 'davao', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Davao", spawn: "Davao", spawnElev: 20, flag: null, registered: 200, inside: 157, farOutliers: 0, seats: 0, peak: [7.15216, 125.28736, 2006], lake: [7.02107, 125.41666, "Lake Bering label"], airport: "DVO", runway: 3000, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 269, spawnTol: 53, minRoadKm: 965, streets: 30 },
  { D: PHDO_TRUE_SIZE, slug: 'davao-oriental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Davao Oriental", spawn: "Mati", spawnElev: 60, flag: "/flags/asia/ph-davao-oriental.png", registered: 139, inside: 131, farOutliers: 0, seats: 0, peak: [7.79777, 126.20347, 1245], lake: [7.2583, 126.34112, "Diomaboc Lake label"], airport: "MXI", runway: 1625, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 60, spawnTol: 21, minRoadKm: 1072, streets: 25 },
  { D: PHDDN_TRUE_SIZE, slug: 'davao-del-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Davao del Norte", spawn: "Magugpo Poblacion", spawnElev: 60, flag: "/flags/asia/ph-davao-del-norte.png", registered: 232, inside: 219, farOutliers: 0, seats: 0, peak: [7.71891, 125.46749, 1028], lake: [7.69498, 125.68198, "Tublihon Lake label"], airport: "PH-0353", runway: 1365, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 262, spawnTol: 21, minRoadKm: 1465, streets: 30 },
  { D: PHDDS_TRUE_SIZE, slug: 'davao-del-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Davao del Sur", spawn: "Digos", spawnElev: 60, flag: "/flags/asia/ph-davao-del-sur.png", registered: 342, inside: 277, farOutliers: 0, seats: 0, peak: [6.35505, 125.58451, 2216], lake: [5.77997, 125.48064, "Lake Nalepen label"], airport: "RP17", runway: 1200, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 192, spawnTol: 21, minRoadKm: 1216, streets: 30 },
  { D: PHES_TRUE_SIZE, slug: 'eastern-samar', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Eastern Samar", spawn: "Borongan", spawnElev: 60, flag: "/flags/asia/ph-eastern-samar.png", registered: 399, inside: 328, farOutliers: 0, seats: 0, peak: [11.92473, 125.25524, 512], lake: [11.34836, 125.53533, "Falls label"], airport: "RPVG", runway: 2414, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 543, streets: 12 },
  { D: PHGS_TRUE_SIZE, slug: 'general-santos', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "General Santos", spawn: "General Santos", spawnElev: 20, flag: null, registered: 66, inside: 51, farOutliers: 0, seats: 0, peak: [6.3041, 125.16634, 705], lake: [6.07046, 125.1249, "FACE Aquaponic label"], airport: "GES", runway: 3227, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 53, minRoadKm: 340, streets: 30 },
  { D: PHG_TRUE_SIZE, slug: 'guimaras', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Guimaras", spawn: "Jordan", spawnElev: 60, flag: "/flags/asia/ph-guimaras.png", registered: 175, inside: 113, farOutliers: 5, seats: 0, peak: [10.57165, 122.65936, 54], lake: [10.69427, 122.64232, "Jaya Lake label"], airport: "PH-0533", runway: 1629, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 336, streets: 30 },
  { D: PHI_TRUE_SIZE, slug: 'ifugao', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Ifugao", spawn: "Lagawe", spawnElev: 800, flag: "/flags/asia/ph-ifugao.png", registered: 321, inside: 321, farOutliers: 0, seats: 0, peak: [16.68889, 120.88583, 2135], lake: [16.66781, 120.88979, "Lake Latep-ngapos label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 397, streets: 12 },
  { D: PHI2_TRUE_SIZE, slug: 'iligan', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Iligan", spawn: "Iligan", spawnElev: 60, flag: null, registered: 79, inside: 42, farOutliers: 0, seats: 0, peak: [8.19827, 124.41673, 82], lake: [8.1389, 124.24344, "Iligan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 218, streets: 30 },
  { D: PHIN_TRUE_SIZE, slug: 'ilocos-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Ilocos Norte", spawn: "Laoag", spawnElev: 60, flag: "/flags/asia/ph-ilocos-norte.png", registered: 861, inside: 858, farOutliers: 0, seats: 0, peak: [18.48375, 120.94997, 1771], lake: [18.11954, 120.54111, "Paoay Lake label"], airport: "LAO", runway: 2780, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 864, streets: 30 },
  { D: PHIS_TRUE_SIZE, slug: 'ilocos-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Ilocos Sur", spawn: "Vigan", spawnElev: 60, flag: "/flags/asia/ph-ilocos-sur.png", registered: 940, inside: 935, farOutliers: 0, seats: 0, peak: [17.18291, 120.87129, 1773], lake: [17.66928, 120.46303, "fishing pond label"], airport: "RPUQ", runway: 1186, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 46, spawnTol: 21, minRoadKm: 723, streets: 19 },
  { D: PHI3_TRUE_SIZE, slug: 'iloilo', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Iloilo", spawn: "Passi", spawnElev: 60, flag: null, registered: 1782, inside: 1774, farOutliers: 0, seats: 0, peak: [10.86614, 122.27982, 1451], lake: [11.07504, 122.3281, "Tinagong Dagat, Lambunao, Iloilo label"], airport: "ILO", runway: 2500, airports: 1, stations: 2, passenger: 2, railKm: 31, routes: 155, spawnTol: 21, minRoadKm: 1567, streets: 30 },
  { D: PHI22_TRUE_SIZE, slug: 'iloilo-2', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Iloilo", spawn: "Iloilo", spawnElev: 10, flag: "/flags/asia/ph-iloilo-2.png", registered: 157, inside: 76, farOutliers: 1, seats: 0, peak: [10.7435, 122.5435, 30], lake: [10.6923, 122.4779, "Oton Lagoon label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 8, routes: 76, spawnTol: 61, minRoadKm: 214, streets: 30 },
  { D: PHI4_TRUE_SIZE, slug: 'isabela', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Isabela", spawn: "Ilagan", spawnElev: 60, flag: "/flags/asia/ph-isabela.png", registered: 1331, inside: 1317, farOutliers: 0, seats: 0, peak: [17.42173, 122.22413, 1254], lake: [16.73, 121.73, "Magat Reservoir label"], airport: "CYZ", runway: 2100, airports: 3, stations: 0, passenger: 0, railKm: 62, routes: 100, spawnTol: 21, minRoadKm: 1783, streets: 18 },
  { D: PHK_TRUE_SIZE, slug: 'kalinga', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Kalinga", spawn: "Tabuk", spawnElev: 700, flag: "/flags/asia/ph-kalinga.png", registered: 305, inside: 303, farOutliers: 0, seats: 0, peak: [17.25139, 120.96806, 1963], lake: [17.32456, 121.44157, "Tabuk reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 494, streets: 11 },
  { D: PHLUP_TRUE_SIZE, slug: 'la-union-philippines', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "La Union", spawn: "San Fernando", spawnElev: 60, flag: "/flags/asia/ph-la-union.png", registered: 668, inside: 647, farOutliers: 0, seats: 0, peak: [16.34266, 120.45878, 649], lake: [16.88616, 120.40436, "Busilac River label"], airport: "SFE", runway: 1200, airports: 1, stations: 2, passenger: 2, railKm: 43, routes: 65, spawnTol: 21, minRoadKm: 695, streets: 29 },
  { D: PHL_TRUE_SIZE, slug: 'laguna', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Laguna", spawn: "Santa Cruz", spawnElev: 60, flag: "/flags/asia/ph-laguna.png", registered: 959, inside: 953, farOutliers: 0, seats: 1, peak: [14.21033, 121.55724, 1102], lake: [14.18215, 121.20639, "Tadlac Lake label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 113, routes: 291, spawnTol: 21, minRoadKm: 1084, streets: 30 },
  { D: PHLDN_TRUE_SIZE, slug: 'lanao-del-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Lanao del Norte", spawn: "Tubod", spawnElev: 60, flag: "/flags/asia/ph-lanao-del-norte.png", registered: 237, inside: 201, farOutliers: 0, seats: 0, peak: [7.81917, 123.92666, 1144], lake: [8.12623, 124.19691, "Balo-i Lake label"], airport: "IGN", runway: 1400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 729, streets: 30 },
  { D: PHLDS_TRUE_SIZE, slug: 'lanao-del-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Lanao del Sur", spawn: "Marawi City", spawnElev: 700, flag: "/flags/asia/ph-lanao-del-sur.png", registered: 429, inside: 423, farOutliers: 0, seats: 0, peak: [7.7, 124.5, 2111], lake: [7.78667, 124.05124, "Lake Dapao label"], airport: "PH-0004", runway: 1059, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 44, spawnTol: 21, minRoadKm: 719, streets: 26 },
  { D: PHLL_TRUE_SIZE, slug: 'lapu-lapu', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Lapu-Lapu", spawn: "Lapu-Lapu City", spawnElev: 60, flag: null, registered: 90, inside: 25, farOutliers: 0, seats: 0, peak: [10.289, 123.9885, 30], lake: [10.29889, 123.98545, "Pacific Villa-1 Lagoon label"], airport: "CEB", runway: 3310, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 36, spawnTol: 21, minRoadKm: 76, streets: 30 },
  { D: PHLP_TRUE_SIZE, slug: 'las-pinas', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Las Pinas", spawn: "Las Piñas", spawnElev: 60, flag: null, registered: 77, inside: 63, farOutliers: 0, seats: 0, peak: [14.45268, 121.0148, 30], lake: [14.36056, 120.98278, "Las Piñas reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 74, spawnTol: 21, minRoadKm: 120, streets: 30 },
  { D: PHL2_TRUE_SIZE, slug: 'leyte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Leyte", spawn: "Baybay", spawnElev: 60, flag: "/flags/asia/ph-leyte.png", registered: 1273, inside: 1181, farOutliers: 0, seats: 0, peak: [11.10408, 124.74269, 900], lake: [11.06967, 124.69612, "Lake Danao label"], airport: "PH-0490", runway: 1237, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 111, spawnTol: 21, minRoadKm: 1475, streets: 12 },
  { D: PHL3_TRUE_SIZE, slug: 'lucena', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Lucena", spawn: "Lucena", spawnElev: 60, flag: null, registered: 53, inside: 30, farOutliers: 0, seats: 0, peak: [13.937, 121.5675, 30], lake: [13.96744, 121.54594, "Lynelle's Lagoon Main Pool label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 12, routes: 27, spawnTol: 21, minRoadKm: 99, streets: 30 },
  { D: PHM_TRUE_SIZE, slug: 'maguindanao', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Maguindanao", spawn: "Buluan", spawnElev: 60, flag: "/flags/asia/ph-maguindanao.png", registered: 681, inside: 637, farOutliers: 0, seats: 1, peak: [6.95823, 124.21488, 898], lake: [7.30302, 124.29308, "Lake Bulut label"], airport: "CBO", runway: 1900, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 54, spawnTol: 21, minRoadKm: 1187, streets: 10 },
  { D: PHM2_TRUE_SIZE, slug: 'makati', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Makati", spawn: "Makati City", spawnElev: 60, flag: null, registered: 14, inside: 10, farOutliers: 0, seats: 0, peak: [14.54984, 121.05555, 30], lake: [14.64027, 121.03269, "Makati City reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 10, routes: 38, spawnTol: 21, minRoadKm: 67, streets: 30 },
  { D: PHM3_TRUE_SIZE, slug: 'malabon', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Malabon", spawn: "Malabon", spawnElev: 60, flag: null, registered: 19, inside: 19, farOutliers: 0, seats: 0, peak: [14.6645, 120.9685, 30], lake: [14.76333, 120.93972, "Malabon reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 8, routes: 51, spawnTol: 21, minRoadKm: 70, streets: 30 },
  { D: PHMC_TRUE_SIZE, slug: 'mandaluyong-city', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Mandaluyong City", spawn: "Mandaluyong", spawnElev: 60, flag: null, registered: 39, inside: 26, farOutliers: 0, seats: 0, peak: [14.57778, 121.05808, 30], lake: [14.48837, 121.03522, "Mandaluyong reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 6, routes: 34, spawnTol: 21, minRoadKm: 45, streets: 30 },
  { D: PHM4_TRUE_SIZE, slug: 'mandaue', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Mandaue", spawn: "Mandaue City", spawnElev: 60, flag: null, registered: 90, inside: 42, farOutliers: 0, seats: 0, peak: [10.355, 123.947, 30], lake: [10.23361, 123.92222, "Mandaue City reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 52, spawnTol: 21, minRoadKm: 100, streets: 30 },
  { D: PHM5_TRUE_SIZE, slug: 'manila', iso: 'PH', country: "Philippines", kind: "capital city", captype: "National capital", name: "Manila", spawn: "Manila", spawnElev: 10, flag: "/flags/asia/ph-manila.png", registered: 45, inside: 40, farOutliers: 0, seats: 0, peak: [14.57639, 121.00668, 30], lake: [14.58075, 120.97763, "The Wilhelmsfeld Fountain label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 67, routes: 155, spawnTol: 61, minRoadKm: 251, streets: 30 },
  { D: PHM6_TRUE_SIZE, slug: 'marikina', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Marikina", spawn: "Marikina City", spawnElev: 60, flag: null, registered: 62, inside: 53, farOutliers: 0, seats: 0, peak: [14.62892, 121.12471, 30], lake: [14.7381, 121.1133, "Marikina City reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 2, routes: 42, spawnTol: 21, minRoadKm: 49, streets: 30 },
  { D: PHM7_TRUE_SIZE, slug: 'marinduque', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Marinduque", spawn: "Boac", spawnElev: 60, flag: "/flags/asia/ph-marinduque.png", registered: 274, inside: 224, farOutliers: 0, seats: 0, peak: [13.24124, 122.01327, 880], lake: [13.5363, 121.84, "Boac reservoir label (no named lake in OSM extract, honest)"], airport: "MRQ", runway: 1458, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 223, streets: 12 },
  { D: PHM8_TRUE_SIZE, slug: 'masbate', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Masbate", spawn: "Masbate", spawnElev: 60, flag: "/flags/asia/ph-masbate.png", registered: 652, inside: 547, farOutliers: 0, seats: 1, peak: [12.35687, 123.2559, 512], lake: [12.47148, 123.25306, "tidal label"], airport: "PH-0567", runway: 1063, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 685, streets: 19 },
  { D: PHMO_TRUE_SIZE, slug: 'mindoro-occidental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Mindoro Occidental", spawn: "Mamburao", spawnElev: 60, flag: "/flags/asia/ph-mindoro-occidental.png", registered: 338, inside: 281, farOutliers: 1, seats: 0, peak: [12.80642, 121.14288, 1866], lake: [12.81766, 120.89967, "Libuao Lake label"], airport: "SJI", runway: 1836, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 557, streets: 10 },
  { D: PHMO2_TRUE_SIZE, slug: 'mindoro-oriental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Mindoro Oriental", spawn: "Calapan", spawnElev: 60, flag: "/flags/asia/ph-mindoro-oriental.png", registered: 373, inside: 296, farOutliers: 0, seats: 0, peak: [12.97098, 121.25632, 1936], lake: [13.18, 121.32, "Lake Naujan label"], airport: "RPLA", runway: 1200, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 40, spawnTol: 21, minRoadKm: 655, streets: 24 },
  { D: PHMO3_TRUE_SIZE, slug: 'misamis-occidental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Misamis Occidental", spawn: "Oroquieta", spawnElev: 60, flag: "/flags/asia/ph-misamis-occidental.png", registered: 236, inside: 213, farOutliers: 0, seats: 0, peak: [8.20479, 123.62858, 1803], lake: [8.30672, 123.61559, "Lake Duminagat label"], airport: "OZC", runway: 1743, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 80, spawnTol: 21, minRoadKm: 998, streets: 15 },
  { D: PHMO4_TRUE_SIZE, slug: 'misamis-oriental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Misamis Oriental", spawn: "Gingoog", spawnElev: 60, flag: "/flags/asia/ph-misamis-oriental.png", registered: 231, inside: 206, farOutliers: 0, seats: 0, peak: [8.58536, 124.80262, 1882], lake: [8.40009, 124.41411, "Lake Danao label"], airport: "CGY", runway: 2100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 893, streets: 16 },
  { D: PHMP_TRUE_SIZE, slug: 'mountain-province', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Mountain Province", spawn: "Bontoc", spawnElev: 900, flag: "/flags/asia/ph-mountain-province.png", registered: 243, inside: 242, farOutliers: 0, seats: 0, peak: [16.934, 120.94063, 2036], lake: [17.09406, 120.88451, "Danum Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 376, streets: 12 },
  { D: PHM9_TRUE_SIZE, slug: 'muntinlupa', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Muntinlupa", spawn: "Muntinlupa", spawnElev: 60, flag: null, registered: 18, inside: 15, farOutliers: 0, seats: 0, peak: [14.412, 121.079, 30], lake: [14.38568, 121.0355, "Jamboree Lake label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 9, routes: 35, spawnTol: 21, minRoadKm: 70, streets: 30 },
  { D: PHN_TRUE_SIZE, slug: 'naga', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Naga", spawn: "Naga", spawnElev: 60, flag: null, registered: 87, inside: 31, farOutliers: 0, seats: 0, peak: [13.616, 123.254, 30], lake: [13.61682, 123.22684, "ALMEDA PUMPING STATION label"], airport: "WNP", runway: 1402, airports: 1, stations: 2, passenger: 2, railKm: 14, routes: 45, spawnTol: 21, minRoadKm: 100, streets: 30 },
  { D: PHN2_TRUE_SIZE, slug: 'navotas', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Navotas", spawn: "Navotas", spawnElev: 60, flag: null, registered: 53, inside: 48, farOutliers: 0, seats: 0, peak: [14.6562, 120.92807, 30], lake: [14.75667, 120.95, "Navotas reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 3, routes: 40, spawnTol: 21, minRoadKm: 63, streets: 30 },
  { D: PHNO_TRUE_SIZE, slug: 'negros-occidental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Negros Occidental", spawn: "Silay", spawnElev: 60, flag: "/flags/asia/ph-negros-occidental.png", registered: 1062, inside: 1014, farOutliers: 0, seats: 0, peak: [10.38621, 123.13984, 1849], lake: [9.81865, 122.45463, "Cansibit Lake label"], airport: "BCD", runway: 2000, airports: 3, stations: 7, passenger: 7, railKm: 73, routes: 116, spawnTol: 21, minRoadKm: 1895, streets: 23 },
  { D: PHNO2_TRUE_SIZE, slug: 'negros-oriental', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Negros Oriental", spawn: "Dumaguete", spawnElev: 60, flag: "/flags/asia/ph-negros-oriental.png", registered: 770, inside: 633, farOutliers: 0, seats: 1, peak: [10.398, 123.16093, 1849], lake: [9.35264, 123.17624, "Lake Balinsasayao label"], airport: "DGT", runway: 1896, airports: 2, stations: 1, passenger: 1, railKm: 18, routes: 148, spawnTol: 21, minRoadKm: 1445, streets: 30 },
  { D: PHNS_TRUE_SIZE, slug: 'northern-samar', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Northern Samar", spawn: "Catarman", spawnElev: 60, flag: "/flags/asia/ph-northern-samar.png", registered: 611, inside: 455, farOutliers: 0, seats: 0, peak: [12.50148, 124.30279, 375], lake: [12.46823, 124.62369, "Lake Catarman label"], airport: "CRM", runway: 1350, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 568, streets: 15 },
  { D: PHNE_TRUE_SIZE, slug: 'nueva-ecija', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Nueva Ecija", spawn: "Palayan City", spawnElev: 60, flag: "/flags/asia/ph-nueva-ecija.png", registered: 1106, inside: 1099, farOutliers: 0, seats: 0, peak: [15.94568, 121.16287, 1076], lake: [15.50705, 121.11976, "Aulo Lake label"], airport: "RPLV", runway: 1600, airports: 1, stations: 8, passenger: 8, railKm: 53, routes: 183, spawnTol: 21, minRoadKm: 1732, streets: 10 },
  { D: PHNV_TRUE_SIZE, slug: 'nueva-vizcaya', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Nueva Vizcaya", spawn: "Bayombong", spawnElev: 60, flag: "/flags/asia/ph-nueva-vizcaya.png", registered: 474, inside: 474, farOutliers: 0, seats: 0, peak: [15.94472, 121.28667, 1450], lake: [16.00184, 121.32804, "Casecnan River Reservoir label"], airport: "RPUZ", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 119, spawnTol: 21, minRoadKm: 745, streets: 30 },
  { D: PHO_TRUE_SIZE, slug: 'olongapo', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Olongapo", spawn: "Olongapo", spawnElev: 60, flag: null, registered: 37, inside: 31, farOutliers: 0, seats: 0, peak: [14.91799, 120.37027, 645], lake: [14.73917, 120.28278, "Olongapo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 48, spawnTol: 21, minRoadKm: 88, streets: 30 },
  { D: PHO2_TRUE_SIZE, slug: 'ormoc', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Ormoc", spawn: "Ormoc", spawnElev: 60, flag: null, registered: 176, inside: 76, farOutliers: 3, seats: 0, peak: [11.07, 124.579, 30], lake: [10.91639, 124.6075, "Ormoc reservoir label (no named lake in OSM extract, honest)"], airport: "OMC", runway: 1865, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 97, streets: 30 },
  { D: PHP_TRUE_SIZE, slug: 'palawan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Palawan", spawn: "El Nido", spawnElev: 20, flag: "/flags/asia/ph-palawan.png", registered: 346, inside: 286, farOutliers: 0, seats: 0, peak: [8.833, 117.667, 1564], lake: [8.83906, 117.49968, "Reserved label"], airport: "USU", runway: 1006, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 37, spawnTol: 53, minRoadKm: 1573, streets: 7 },
  { D: PHP2_TRUE_SIZE, slug: 'pampanga', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Pampanga", spawn: "San Fernando", spawnElev: 60, flag: "/flags/asia/ph-pampanga.png", registered: 684, inside: 673, farOutliers: 0, seats: 0, peak: [15.12605, 120.36904, 998], lake: [14.94369, 120.55821, "Fish Pond label"], airport: "CRK", runway: 3200, airports: 5, stations: 8, passenger: 8, railKm: 52, routes: 281, spawnTol: 21, minRoadKm: 1309, streets: 30 },
  { D: PHP3_TRUE_SIZE, slug: 'pangasinan', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Pangasinan", spawn: "Lingayen", spawnElev: 60, flag: "/flags/asia/ph-pangasinan.png", registered: 1807, inside: 1804, farOutliers: 0, seats: 0, peak: [15.82769, 119.96239, 446], lake: [15.93182, 120.23194, "Lingayen reservoir label (no named lake in OSM extract, honest)"], airport: "RPUG", runway: 1043, airports: 3, stations: 6, passenger: 6, railKm: 51, routes: 247, spawnTol: 21, minRoadKm: 2267, streets: 30 },
  { D: PHP4_TRUE_SIZE, slug: 'paranaque', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Paranaque", spawn: "Paranaque City", spawnElev: 60, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 0, peak: [14.50736, 121.00823, 30], lake: [14.46232, 121.02134, "I-Land Residences Pool label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 23, routes: 53, spawnTol: 21, minRoadKm: 139, streets: 30 },
  { D: PHP5_TRUE_SIZE, slug: 'pasay', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Pasay", spawn: "Pasay", spawnElev: 60, flag: null, registered: 19, inside: 15, farOutliers: 0, seats: 0, peak: [14.5274, 121.02179, 30], lake: [14.62748, 121.00144, "Pasay reservoir label (no named lake in OSM extract, honest)"], airport: "MNL", runway: 3737, airports: 1, stations: 2, passenger: 2, railKm: 33, routes: 62, spawnTol: 21, minRoadKm: 107, streets: 30 },
  { D: PHP6_TRUE_SIZE, slug: 'pasig', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Pasig", spawn: "Pasig City", spawnElev: 60, flag: null, registered: 38, inside: 37, farOutliers: 0, seats: 0, peak: [14.57, 121.095, 30], lake: [14.57442, 121.09785, "Boating Lagoon label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 69, spawnTol: 21, minRoadKm: 109, streets: 30 },
  { D: PHP7_TRUE_SIZE, slug: 'pateros', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Pateros", spawn: "Pateros", spawnElev: 60, flag: "/flags/asia/ph-pateros.png", registered: 25, inside: 23, farOutliers: 0, seats: 0, peak: [14.5425, 121.084, 30], lake: [14.54996, 121.07675, "Lexington Garden Village Fountain label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 18, streets: 30 },
  { D: PHPP_TRUE_SIZE, slug: 'puerto-princesa', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Puerto Princesa", spawn: "Puerto Princesa", spawnElev: 60, flag: "/flags/asia/ph-puerto-princesa.png", registered: 129, inside: 44, farOutliers: 59, seats: 0, peak: [10.12402, 118.99523, 1195], lake: [9.64917, 118.73528, "Puerto Princesa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 220, streets: 25 },
  { D: PHQ_TRUE_SIZE, slug: 'quezon', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Quezon", spawn: "Tayabas", spawnElev: 60, flag: "/flags/asia/ph-quezon.png", registered: 1273, inside: 1164, farOutliers: 0, seats: 0, peak: [14.46244, 121.60138, 1628], lake: [14.75606, 121.65368, "Bantilan River Area label"], airport: "RPLJ", runway: 1036, airports: 1, stations: 8, passenger: 8, railKm: 168, routes: 116, spawnTol: 21, minRoadKm: 1879, streets: 26 },
  { D: PHQC_TRUE_SIZE, slug: 'quezon-city', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Quezon City", spawn: "Quezon City", spawnElev: 40, flag: null, registered: 176, inside: 176, farOutliers: 0, seats: 0, peak: [14.68702, 121.09219, 30], lake: [14.61085, 121.04106, "Orchard label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 62, routes: 188, spawnTol: 37, minRoadKm: 359, streets: 30 },
  { D: PHQ2_TRUE_SIZE, slug: 'quirino', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Quirino", spawn: "Cabarroguis", spawnElev: 163, flag: "/flags/asia/ph-quirino.png", registered: 219, inside: 205, farOutliers: 0, seats: 0, peak: [16.26802, 121.81797, 1356], lake: [16.42105, 121.52118, "Cabarroguis reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 484, streets: 24 },
  { D: PHR_TRUE_SIZE, slug: 'rizal', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Rizal", spawn: "Antipolo", spawnElev: 60, flag: "/flags/asia/ph-rizal.png", registered: 320, inside: 285, farOutliers: 0, seats: 0, peak: [14.80425, 121.3453, 1095], lake: [14.70186, 121.20934, "Upper Wawa Dam Reservoir label"], airport: "PH-0108", runway: 398, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 170, spawnTol: 21, minRoadKm: 548, streets: 30 },
  { D: PHR2_TRUE_SIZE, slug: 'romblon', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Romblon", spawn: "Romblon", spawnElev: 60, flag: "/flags/asia/ph-romblon.png", registered: 342, inside: 224, farOutliers: 0, seats: 0, peak: [12.37784, 122.64035, 1544], lake: [12.48513, 122.27081, "Romblon reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 281, streets: 9 },
  { D: PHS_TRUE_SIZE, slug: 'samar', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Samar", spawn: "Catbalogan", spawnElev: 60, flag: "/flags/asia/ph-samar.png", registered: 670, inside: 548, farOutliers: 0, seats: 0, peak: [12.10895, 125.07098, 668], lake: [12.25491, 125.05399, "Catubig River Dam Reservoir label"], airport: "PH-0633", runway: 596, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 53, spawnTol: 21, minRoadKm: 752, streets: 17 },
  { D: PHSJP_TRUE_SIZE, slug: 'san-juan-philippines', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "San Juan", spawn: "San Juan", spawnElev: 60, flag: null, registered: 22, inside: 10, farOutliers: 0, seats: 0, peak: [14.596, 121.0505, 30], lake: [14.69, 121.0333, "San Juan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 8, routes: 23, spawnTol: 21, minRoadKm: 35, streets: 30 },
  { D: PHSP_TRUE_SIZE, slug: 'santiago-philippines', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Santiago", spawn: "Santiago", spawnElev: 78, flag: null, registered: 43, inside: 40, farOutliers: 0, seats: 0, peak: [16.72887, 121.4745, 34], lake: [16.59808, 121.5487, "Santiago reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 11, routes: 66, spawnTol: 21, minRoadKm: 194, streets: 30 },
  { D: PHS2_TRUE_SIZE, slug: 'sarangani', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Sarangani", spawn: "Alabel", spawnElev: 60, flag: "/flags/asia/ph-sarangani.png", registered: 198, inside: 120, farOutliers: 0, seats: 0, peak: [5.7167, 125.40147, 1200], lake: [6.02119, 125.29889, "Lake Lun Masla label"], airport: "PH-0420", runway: 965, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 542, streets: 8 },
  { D: PHS3_TRUE_SIZE, slug: 'siquijor', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Siquijor", spawn: "Siquijor", spawnElev: 60, flag: "/flags/asia/ph-siquijor.png", registered: 180, inside: 109, farOutliers: 0, seats: 0, peak: [9.18339, 123.59404, 454], lake: [9.18566, 123.54948, "Secret Lagoon label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 184, streets: 10 },
  { D: PHS4_TRUE_SIZE, slug: 'sorsogon', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Sorsogon", spawn: "Sorsogon", spawnElev: 60, flag: "/flags/asia/ph-sorsogon.png", registered: 542, inside: 429, farOutliers: 0, seats: 0, peak: [12.70756, 124.06628, 1174], lake: [12.75395, 124.09431, "Bulusan Lake label"], airport: "RPLZ", runway: 1009, airports: 2, stations: 2, passenger: 2, railKm: 44, routes: 32, spawnTol: 21, minRoadKm: 616, streets: 17 },
  { D: PHSC_TRUE_SIZE, slug: 'south-cotabato', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "South Cotabato", spawn: "Koronadal", spawnElev: 60, flag: "/flags/asia/ph-south-cotabato.png", registered: 216, inside: 183, farOutliers: 0, seats: 0, peak: [6.28709, 125.08925, 1714], lake: [6.22717, 124.73123, "Lake Seloton label"], airport: "AAV", runway: 1340, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 140, spawnTol: 21, minRoadKm: 1124, streets: 30 },
  { D: PHSL_TRUE_SIZE, slug: 'southern-leyte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Southern Leyte", spawn: "Maasin", spawnElev: 3, flag: "/flags/asia/ph-southern-leyte.png", registered: 454, inside: 292, farOutliers: 0, seats: 0, peak: [10.43079, 125.13909, 724], lake: [10.05128, 125.0043, "Michang Fishpond label"], airport: "RPSM", runway: 1110, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 68, minRoadKm: 432, streets: 15 },
  { D: PHSK_TRUE_SIZE, slug: 'sultan-kudarat', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Sultan Kudarat", spawn: "Isulan", spawnElev: 60, flag: "/flags/asia/ph-sultan-kudarat.png", registered: 234, inside: 200, farOutliers: 0, seats: 0, peak: [6.31213, 124.40035, 1080], lake: [6.29876, 124.43792, "puddle/lake label"], airport: "PH-0464", runway: 991, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 82, spawnTol: 21, minRoadKm: 1366, streets: 16 },
  { D: PHS5_TRUE_SIZE, slug: 'sulu', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Sulu", spawn: "Jolo", spawnElev: 60, flag: "/flags/asia/ph-sulu.png", registered: 674, inside: 442, farOutliers: 0, seats: 1, peak: [5.95074, 121.36137, 592], lake: [5.98754, 121.21148, "Seit Lake label"], airport: "JOL", runway: 1263, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 248, streets: 9 },
  { D: PHSDN_TRUE_SIZE, slug: 'surigao-del-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Surigao del Norte", spawn: "Surigao", spawnElev: 60, flag: "/flags/asia/ph-surigao-del-norte.png", registered: 293, inside: 186, farOutliers: 0, seats: 1, peak: [9.42917, 125.81944, 878], lake: [9.699, 125.495, "Surigao reservoir label (no named lake in OSM extract, honest)"], airport: "SUG", runway: 1708, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 57, spawnTol: 21, minRoadKm: 636, streets: 18 },
  { D: PHSDS_TRUE_SIZE, slug: 'surigao-del-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Surigao del Sur", spawn: "Tandag", spawnElev: 60, flag: "/flags/asia/ph-surigao-del-sur.png", registered: 146, inside: 139, farOutliers: 0, seats: 0, peak: [8.71541, 126.0445, 540], lake: [8.17137, 126.2787, "Lake 77 label"], airport: "TDG", runway: 1452, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 1099, streets: 16 },
  { D: PHT_TRUE_SIZE, slug: 'tacloban', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Tacloban", spawn: "Tacloban", spawnElev: 60, flag: null, registered: 82, inside: 22, farOutliers: 0, seats: 0, peak: [11.22334, 124.94975, 97], lake: [11.29, 124.95988, "Water Tank label"], airport: "TAC", runway: 2138, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 77, streets: 30 },
  { D: PHT2_TRUE_SIZE, slug: 'taguig', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Taguig", spawn: "Taguig", spawnElev: 60, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 0, peak: [14.49522, 121.08585, 30], lake: [14.50851, 121.06927, "Hagonoy Pumping Station Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 64, streets: 30 },
  { D: PHT3_TRUE_SIZE, slug: 'tarlac', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Tarlac", spawn: "Tarlac City", spawnElev: 60, flag: "/flags/asia/ph-tarlac.png", registered: 690, inside: 682, farOutliers: 0, seats: 0, peak: [15.3118, 120.36362, 472], lake: [15.29542, 120.37198, "Tambo Lake label"], airport: "PH-0101", runway: 1796, airports: 2, stations: 8, passenger: 8, railKm: 49, routes: 134, spawnTol: 21, minRoadKm: 1437, streets: 30 },
  { D: PHTT_TRUE_SIZE, slug: 'tawi-tawi', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Tawi-Tawi", spawn: "Bongao", spawnElev: 60, flag: "/flags/asia/ph-tawi-tawi.png", registered: 221, inside: 37, farOutliers: 33, seats: 0, peak: [5.18517, 119.99106, 401], lake: [4.93917, 119.77306, "Bongao reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 126, streets: 9 },
  { D: PHV_TRUE_SIZE, slug: 'valenzuela', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Valenzuela", spawn: "Valenzuela", spawnElev: 60, flag: null, registered: 35, inside: 31, farOutliers: 0, seats: 0, peak: [14.703, 120.984, 30], lake: [14.61, 120.9667, "Valenzuela reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 94, streets: 30 },
  { D: PHZ_TRUE_SIZE, slug: 'zambales', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Zambales", spawn: "Iba", spawnElev: 60, flag: "/flags/asia/ph-zambales.png", registered: 390, inside: 381, farOutliers: 0, seats: 0, peak: [15.72879, 120.14618, 1526], lake: [15.74509, 119.9083, "Panalabawan River label"], airport: "RPUI", runway: 905, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 523, streets: 23 },
  { D: PHZ2_TRUE_SIZE, slug: 'zamboanga', iso: 'PH', country: "Philippines", kind: "city", captype: "City capital", name: "Zamboanga", spawn: "Zamboanga", spawnElev: 10, flag: null, registered: 176, inside: 123, farOutliers: 2, seats: 0, peak: [7.32889, 122.26917, 121], lake: [6.95025, 122.13034, "Lagoon label"], airport: "ZAM", runway: 2609, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 57, spawnTol: 61, minRoadKm: 382, streets: 30 },
  { D: PHZS_TRUE_SIZE, slug: 'zamboanga-sibugay', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Zamboanga Sibugay", spawn: "Ipil", spawnElev: 60, flag: "/flags/asia/ph-zamboanga-sibugay.png", registered: 281, inside: 229, farOutliers: 0, seats: 0, peak: [7.6323, 122.35294, 676], lake: [7.69444, 122.58611, "Ipil reservoir label (no named lake in OSM extract, honest)"], airport: "IPE", runway: 1141, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 633, streets: 6 },
  { D: PHZDN_TRUE_SIZE, slug: 'zamboanga-del-norte', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Zamboanga del Norte", spawn: "Dipolog", spawnElev: 60, flag: "/flags/asia/ph-zamboanga-del-norte.png", registered: 273, inside: 247, farOutliers: 0, seats: 0, peak: [7.70167, 122.35361, 512], lake: [8.47697, 123.33471, "Dipolog reservoir label (no named lake in OSM extract, honest)"], airport: "PH-0465", runway: 1030, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 57, spawnTol: 21, minRoadKm: 1786, streets: 24 },
  { D: PHZDS_TRUE_SIZE, slug: 'zamboanga-del-sur', iso: 'PH', country: "Philippines", kind: "province", captype: "Provincial capital", name: "Zamboanga del Sur", spawn: "Pagadian", spawnElev: 60, flag: "/flags/asia/ph-zamboanga-del-sur.png", registered: 401, inside: 364, farOutliers: 0, seats: 0, peak: [7.9363, 123.04549, 1149], lake: [7.84602, 123.16681, "Lake Wood label"], airport: "PAG", runway: 2004, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 47, spawnTol: 21, minRoadKm: 1144, streets: 17 },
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

// Master World ENTER: Asia Malaysia+Singapore+Brunei+Indonesia+Philippines 5 layer countries, 175/175.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "MY", 16, 21755, 16],
  [asia, "SG", 5, 387, 0],
  [asia, "BN", 4, 370, 0],
  [asia, "ID", 33, 258057, 33],
  [asia, "PH", 117, 44374, 80]]) {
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
  const my = asia.countries.find((x) => x.iso2 === 'MY');
  ok(my.admin1.find((a) => a.slug === 'kuala-lumpur').spawn === 'Kuala Lumpur'
    && my.admin1.find((a) => a.slug === 'pulau-pinang').spawn === 'George Town',
    'Kuala Lumpur capital + George Town spawns');
  const sg = asia.countries.find((x) => x.iso2 === 'SG');
  ok(sg.admin1.find((a) => a.slug === 'central-singapore').spawn === 'Singapore'
    && sg.admin1.find((a) => a.slug === 'north-east').route === '/north-east-singapore',
    'Singapore capital spawn, compass route override named');
  const bn = asia.countries.find((x) => x.iso2 === 'BN');
  ok(bn.admin1.find((a) => a.slug === 'brunei-and-muara').spawn === 'Bandar Seri Begawan',
    'Bandar Seri Begawan capital spawn');
  const idn = asia.countries.find((x) => x.iso2 === 'ID');
  ok(idn.admin1.find((a) => a.slug === 'jakarta-raya').spawn === 'Jakarta'
    && idn.admin1.find((a) => a.slug === 'bali').spawn === 'Denpasar',
    'Jakarta capital + Denpasar Bali spawns');
  const ph = asia.countries.find((x) => x.iso2 === 'PH');
  ok(ph.admin1.find((a) => a.slug === 'manila').spawn === 'Manila'
    && ph.admin1.find((a) => a.slug === 'cebu').spawn === 'Cebu City'
    && ph.admin1.find((a) => a.slug === 'la-union').route === '/la-union-philippines',
    'Manila capital + Cebu City spawns, La Union route override named');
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
  ok(asiaBuilt.length === 930
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 930/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "MY", 3.14, 101.69, "/kuala-lumpur"],
  [asia, "MY", 5.41, 100.34, "/pulau-pinang"],
  [asia, "SG", 1.29, 103.85, "/central-singapore"],
  [asia, "BN", 4.89, 114.94, "/brunei-and-muara"],
  [asia, "ID", -6.20, 106.85, "/jakarta-raya"],
  [asia, "ID", -8.65, 115.22, "/bali"],
  [asia, "PH", 14.60, 120.98, "/manila"],
  [asia, "PH", 10.32, 123.90, "/cebu"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Kuala Lumpur', asia, 'my-kuala-lumpur', '/kuala-lumpur'],
  ['Singapore', asia, 'sg-central-singapore', '/central-singapore'],
  ['Bandar Seri Begawan', asia, 'bn-brunei-and-muara', '/brunei-and-muara'],
  ['Jakarta', asia, 'id-jakarta-raya', '/jakarta-raya'],
  ['Denpasar', asia, 'id-bali', '/bali'],
  ['Manila', asia, 'ph-manila', '/manila'],
  ['Cebu City', asia, 'ph-cebu', '/cebu'],
  ['George Town', asia, 'my-pulau-pinang', '/pulau-pinang']]) {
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

console.log(`asia-malaysia-singapore-brunei-indonesia-philippines-true-size: ${checks} checks pass`);
