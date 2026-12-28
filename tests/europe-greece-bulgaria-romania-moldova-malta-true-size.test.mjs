// tests/europe-greece-bulgaria-romania-moldova-malta-true-size.test.mjs —
// Master World Europe Greece+Bulgaria+Romania+Moldova+
// Malta 192 units (Dec 28 2026): GR14, BG28, RO42,
// MD40, MT68 exactly as in europe layer (Cyprus Asia
// layer, not europe; MT local councils typed Region,
// MD duplicate Rezina/Transnistria units named),
// true-size Layers 0-10 + Airports + register; GeoNames
// ALL 43,145 places plotted, GR/BG/RO admin1 direct,
// MD direct + Transnistria/Dubasari outline, MT council
// direct + region names outline, blanks outline/
// nearest, spawn forced; route overrides montana-
// bulgaria/ruse-bulgaria/pembroke-malta/calarasi-
// moldova. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating rail
// GR/BG/RO/MD labelled, MT none. Flags honest GR 1/14
// BG 18/28 RO 12/42 MD 34/40 MT 64/68.
import assert from 'node:assert';
import fs from 'node:fs';
import { BGB_TRUE_SIZE } from '../lib/blagoevgrad/true-size.js';
import { BGB2_TRUE_SIZE } from '../lib/burgas/true-size.js';
import { BGD_TRUE_SIZE } from '../lib/dobrich/true-size.js';
import { BGG_TRUE_SIZE } from '../lib/gabrovo/true-size.js';
import { BGGS_TRUE_SIZE } from '../lib/grad-sofiya/true-size.js';
import { BGH_TRUE_SIZE } from '../lib/haskovo/true-size.js';
import { BGK_TRUE_SIZE } from '../lib/kardzhali/true-size.js';
import { BGK2_TRUE_SIZE } from '../lib/kyustendil/true-size.js';
import { BGL_TRUE_SIZE } from '../lib/lovech/true-size.js';
import { BGMB_TRUE_SIZE } from '../lib/montana-bulgaria/true-size.js';
import { BGP_TRUE_SIZE } from '../lib/pazardzhik/true-size.js';
import { BGP2_TRUE_SIZE } from '../lib/pernik/true-size.js';
import { BGP3_TRUE_SIZE } from '../lib/pleven/true-size.js';
import { BGP4_TRUE_SIZE } from '../lib/plovdiv/true-size.js';
import { BGR_TRUE_SIZE } from '../lib/razgrad/true-size.js';
import { BGRB_TRUE_SIZE } from '../lib/ruse-bulgaria/true-size.js';
import { BGS_TRUE_SIZE } from '../lib/shumen/true-size.js';
import { BGS2_TRUE_SIZE } from '../lib/silistra/true-size.js';
import { BGS3_TRUE_SIZE } from '../lib/sliven/true-size.js';
import { BGS4_TRUE_SIZE } from '../lib/smolyan/true-size.js';
import { BGS5_TRUE_SIZE } from '../lib/sofia/true-size.js';
import { BGSZ_TRUE_SIZE } from '../lib/stara-zagora/true-size.js';
import { BGT_TRUE_SIZE } from '../lib/targovishte/true-size.js';
import { BGV_TRUE_SIZE } from '../lib/varna/true-size.js';
import { BGVT_TRUE_SIZE } from '../lib/veliko-tarnovo/true-size.js';
import { BGV2_TRUE_SIZE } from '../lib/vidin/true-size.js';
import { BGV3_TRUE_SIZE } from '../lib/vratsa/true-size.js';
import { BGY_TRUE_SIZE } from '../lib/yambol/true-size.js';
import { GRAMK_TRUE_SIZE } from '../lib/anatoliki-makedonia-kai-thraki/true-size.js';
import { GRA_TRUE_SIZE } from '../lib/attiki/true-size.js';
import { GRAO_TRUE_SIZE } from '../lib/ayion-oros/true-size.js';
import { GRDE_TRUE_SIZE } from '../lib/dytiki-ellada/true-size.js';
import { GRDM_TRUE_SIZE } from '../lib/dytiki-makedonia/true-size.js';
import { GRIN_TRUE_SIZE } from '../lib/ionioi-nisoi/true-size.js';
import { GRI_TRUE_SIZE } from '../lib/ipeiros/true-size.js';
import { GRKM_TRUE_SIZE } from '../lib/kentriki-makedonia/true-size.js';
import { GRK_TRUE_SIZE } from '../lib/kriti/true-size.js';
import { GRNA_TRUE_SIZE } from '../lib/notio-aigaio/true-size.js';
import { GRP_TRUE_SIZE } from '../lib/peloponnisos/true-size.js';
import { GRSE_TRUE_SIZE } from '../lib/sterea-ellada/true-size.js';
import { GRT_TRUE_SIZE } from '../lib/thessalia/true-size.js';
import { GRVA_TRUE_SIZE } from '../lib/voreio-aigaio/true-size.js';
import { MTA_TRUE_SIZE } from '../lib/attard/true-size.js';
import { MTB_TRUE_SIZE } from '../lib/balzan/true-size.js';
import { MTB2_TRUE_SIZE } from '../lib/birgu/true-size.js';
import { MTB3_TRUE_SIZE } from '../lib/birkirkara/true-size.js';
import { MTB4_TRUE_SIZE } from '../lib/birzebbuga/true-size.js';
import { MTC_TRUE_SIZE } from '../lib/cospicua/true-size.js';
import { MTD_TRUE_SIZE } from '../lib/dingli/true-size.js';
import { MTF_TRUE_SIZE } from '../lib/fgura/true-size.js';
import { MTF2_TRUE_SIZE } from '../lib/floriana/true-size.js';
import { MTFG_TRUE_SIZE } from '../lib/fontana-gozo/true-size.js';
import { MTG_TRUE_SIZE } from '../lib/gudja/true-size.js';
import { MTG2_TRUE_SIZE } from '../lib/gajnsielem/true-size.js';
import { MTG3_TRUE_SIZE } from '../lib/garb/true-size.js';
import { MTG4_TRUE_SIZE } from '../lib/gargur/true-size.js';
import { MTG5_TRUE_SIZE } from '../lib/gasri/true-size.js';
import { MTG6_TRUE_SIZE } from '../lib/gaxaq/true-size.js';
import { MTG7_TRUE_SIZE } from '../lib/gzira/true-size.js';
import { MTI_TRUE_SIZE } from '../lib/iklin/true-size.js';
import { MTI2_TRUE_SIZE } from '../lib/isla/true-size.js';
import { MTK_TRUE_SIZE } from '../lib/kalkara/true-size.js';
import { MTK2_TRUE_SIZE } from '../lib/kercem/true-size.js';
import { MTK3_TRUE_SIZE } from '../lib/kirkop/true-size.js';
import { MTL_TRUE_SIZE } from '../lib/lija/true-size.js';
import { MTL2_TRUE_SIZE } from '../lib/luqa/true-size.js';
import { MTM_TRUE_SIZE } from '../lib/marsa/true-size.js';
import { MTM2_TRUE_SIZE } from '../lib/marsaskala/true-size.js';
import { MTM3_TRUE_SIZE } from '../lib/marsaxlokk/true-size.js';
import { MTM4_TRUE_SIZE } from '../lib/mdina/true-size.js';
import { MTM5_TRUE_SIZE } from '../lib/melliea/true-size.js';
import { MTM6_TRUE_SIZE } from '../lib/mosta/true-size.js';
import { MTM7_TRUE_SIZE } from '../lib/mqabba/true-size.js';
import { MTM8_TRUE_SIZE } from '../lib/msida/true-size.js';
import { MTM9_TRUE_SIZE } from '../lib/mtarfa/true-size.js';
import { MTM10_TRUE_SIZE } from '../lib/munxar/true-size.js';
import { MTM11_TRUE_SIZE } from '../lib/mgarr/true-size.js';
import { MTN_TRUE_SIZE } from '../lib/nadur/true-size.js';
import { MTN2_TRUE_SIZE } from '../lib/naxxar/true-size.js';
import { MTP_TRUE_SIZE } from '../lib/paola/true-size.js';
import { MTPM_TRUE_SIZE } from '../lib/pembroke-malta/true-size.js';
import { MTP2_TRUE_SIZE } from '../lib/pieta/true-size.js';
import { MTQ_TRUE_SIZE } from '../lib/qala/true-size.js';
import { MTQ2_TRUE_SIZE } from '../lib/qormi/true-size.js';
import { MTQ3_TRUE_SIZE } from '../lib/qrendi/true-size.js';
import { MTR_TRUE_SIZE } from '../lib/rabat/true-size.js';
import { MTS_TRUE_SIZE } from '../lib/safi/true-size.js';
import { MTSG_TRUE_SIZE } from '../lib/san-giljan/true-size.js';
import { MTSL_TRUE_SIZE } from '../lib/san-lawrenz/true-size.js';
import { MTSPI_TRUE_SIZE } from '../lib/san-pawl-il-bahar/true-size.js';
import { MTSG2_TRUE_SIZE } from '../lib/san-gwann/true-size.js';
import { MTS2_TRUE_SIZE } from '../lib/sannat/true-size.js';
import { MTSL2_TRUE_SIZE } from '../lib/santa-lucija/true-size.js';
import { MTSV_TRUE_SIZE } from '../lib/santa-venera/true-size.js';
import { MTS3_TRUE_SIZE } from '../lib/siggiewi/true-size.js';
import { MTS4_TRUE_SIZE } from '../lib/sliema/true-size.js';
import { MTS5_TRUE_SIZE } from '../lib/swieqi/true-size.js';
import { MTTX_TRUE_SIZE } from '../lib/ta-xbiex/true-size.js';
import { MTT_TRUE_SIZE } from '../lib/tarxien/true-size.js';
import { MTV_TRUE_SIZE } from '../lib/valletta/true-size.js';
import { MTV2_TRUE_SIZE } from '../lib/victoria/true-size.js';
import { MTX_TRUE_SIZE } from '../lib/xagra/true-size.js';
import { MTX2_TRUE_SIZE } from '../lib/xewkija/true-size.js';
import { MTX3_TRUE_SIZE } from '../lib/xgajra/true-size.js';
import { MTA2_TRUE_SIZE } from '../lib/amrun/true-size.js';
import { MTZ_TRUE_SIZE } from '../lib/zabbar/true-size.js';
import { MTZ2_TRUE_SIZE } from '../lib/zebbug/true-size.js';
import { MTZ22_TRUE_SIZE } from '../lib/zebbug-2/true-size.js';
import { MTZ3_TRUE_SIZE } from '../lib/zejtun/true-size.js';
import { MTZ4_TRUE_SIZE } from '../lib/zurrieq/true-size.js';
import { MDAN_TRUE_SIZE } from '../lib/anenii-noi/true-size.js';
import { MDB_TRUE_SIZE } from '../lib/basarabeasca/true-size.js';
import { MDB2_TRUE_SIZE } from '../lib/bender/true-size.js';
import { MDB3_TRUE_SIZE } from '../lib/briceni/true-size.js';
import { MDB4_TRUE_SIZE } from '../lib/balti/true-size.js';
import { MDC_TRUE_SIZE } from '../lib/cahul/true-size.js';
import { MDC2_TRUE_SIZE } from '../lib/camenca/true-size.js';
import { MDC3_TRUE_SIZE } from '../lib/cantemir/true-size.js';
import { MDC4_TRUE_SIZE } from '../lib/causeni/true-size.js';
import { MDC5_TRUE_SIZE } from '../lib/chisinau/true-size.js';
import { MDC6_TRUE_SIZE } from '../lib/cimislia/true-size.js';
import { MDC7_TRUE_SIZE } from '../lib/comrat/true-size.js';
import { MDC8_TRUE_SIZE } from '../lib/criuleni/true-size.js';
import { MDCM_TRUE_SIZE } from '../lib/calarasi-moldova/true-size.js';
import { MDD_TRUE_SIZE } from '../lib/donduseni/true-size.js';
import { MDD2_TRUE_SIZE } from '../lib/drochia/true-size.js';
import { MDE_TRUE_SIZE } from '../lib/edinet/true-size.js';
import { MDF_TRUE_SIZE } from '../lib/floresti/true-size.js';
import { MDF2_TRUE_SIZE } from '../lib/falesti/true-size.js';
import { MDG_TRUE_SIZE } from '../lib/glodeni/true-size.js';
import { MDG2_TRUE_SIZE } from '../lib/grigoriopol/true-size.js';
import { MDH_TRUE_SIZE } from '../lib/hincesti/true-size.js';
import { MDI_TRUE_SIZE } from '../lib/ialoveni/true-size.js';
import { MDL_TRUE_SIZE } from '../lib/leova/true-size.js';
import { MDN_TRUE_SIZE } from '../lib/nisporeni/true-size.js';
import { MDO_TRUE_SIZE } from '../lib/ocnita/true-size.js';
import { MDO2_TRUE_SIZE } from '../lib/orhei/true-size.js';
import { MDR_TRUE_SIZE } from '../lib/rezina/true-size.js';
import { MDR2_TRUE_SIZE } from '../lib/rezina-2/true-size.js';
import { MDR3_TRUE_SIZE } from '../lib/riscani/true-size.js';
import { MDS_TRUE_SIZE } from '../lib/soroca/true-size.js';
import { MDS2_TRUE_SIZE } from '../lib/straseni/true-size.js';
import { MDSN_TRUE_SIZE } from '../lib/stinga-nistrului/true-size.js';
import { MDS3_TRUE_SIZE } from '../lib/singerei/true-size.js';
import { MDT_TRUE_SIZE } from '../lib/taraclia/true-size.js';
import { MDT2_TRUE_SIZE } from '../lib/telenesti/true-size.js';
import { MDT3_TRUE_SIZE } from '../lib/transnistria/true-size.js';
import { MDU_TRUE_SIZE } from '../lib/ungheni/true-size.js';
import { MDS4_TRUE_SIZE } from '../lib/soldanesti/true-size.js';
import { MDSV_TRUE_SIZE } from '../lib/stefan-voda/true-size.js';
import { ROA_TRUE_SIZE } from '../lib/alba/true-size.js';
import { ROA2_TRUE_SIZE } from '../lib/arad/true-size.js';
import { ROA3_TRUE_SIZE } from '../lib/arges/true-size.js';
import { ROB_TRUE_SIZE } from '../lib/bacau/true-size.js';
import { ROB2_TRUE_SIZE } from '../lib/bihor/true-size.js';
import { ROBN_TRUE_SIZE } from '../lib/bistrita-nasaud/true-size.js';
import { ROB3_TRUE_SIZE } from '../lib/botosani/true-size.js';
import { ROB4_TRUE_SIZE } from '../lib/braila/true-size.js';
import { ROB5_TRUE_SIZE } from '../lib/brasov/true-size.js';
import { ROB6_TRUE_SIZE } from '../lib/bucharest/true-size.js';
import { ROB7_TRUE_SIZE } from '../lib/buzau/true-size.js';
import { ROC_TRUE_SIZE } from '../lib/calarasi/true-size.js';
import { ROCS_TRUE_SIZE } from '../lib/caras-severin/true-size.js';
import { ROC2_TRUE_SIZE } from '../lib/cluj/true-size.js';
import { ROC3_TRUE_SIZE } from '../lib/constanta/true-size.js';
import { ROC4_TRUE_SIZE } from '../lib/covasna/true-size.js';
import { ROD_TRUE_SIZE } from '../lib/dolj/true-size.js';
import { ROD2_TRUE_SIZE } from '../lib/dambovita/true-size.js';
import { ROG_TRUE_SIZE } from '../lib/galati/true-size.js';
import { ROG2_TRUE_SIZE } from '../lib/giurgiu/true-size.js';
import { ROG3_TRUE_SIZE } from '../lib/gorj/true-size.js';
import { ROH_TRUE_SIZE } from '../lib/harghita/true-size.js';
import { ROH2_TRUE_SIZE } from '../lib/hunedoara/true-size.js';
import { ROI_TRUE_SIZE } from '../lib/ialomita/true-size.js';
import { ROI2_TRUE_SIZE } from '../lib/iasi/true-size.js';
import { ROI3_TRUE_SIZE } from '../lib/ilfov/true-size.js';
import { ROM_TRUE_SIZE } from '../lib/maramures/true-size.js';
import { ROM2_TRUE_SIZE } from '../lib/mehedinti/true-size.js';
import { ROM3_TRUE_SIZE } from '../lib/mures/true-size.js';
import { RON_TRUE_SIZE } from '../lib/neamt/true-size.js';
import { ROO_TRUE_SIZE } from '../lib/olt/true-size.js';
import { ROP_TRUE_SIZE } from '../lib/prahova/true-size.js';
import { ROS_TRUE_SIZE } from '../lib/salaj/true-size.js';
import { ROSM_TRUE_SIZE } from '../lib/satu-mare/true-size.js';
import { ROS2_TRUE_SIZE } from '../lib/sibiu/true-size.js';
import { ROS3_TRUE_SIZE } from '../lib/suceava/true-size.js';
import { ROT_TRUE_SIZE } from '../lib/teleorman/true-size.js';
import { ROT2_TRUE_SIZE } from '../lib/timis/true-size.js';
import { ROT3_TRUE_SIZE } from '../lib/tulcea/true-size.js';
import { ROV_TRUE_SIZE } from '../lib/vaslui/true-size.js';
import { ROV2_TRUE_SIZE } from '../lib/vrancea/true-size.js';
import { ROV3_TRUE_SIZE } from '../lib/valcea/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BGB_TRUE_SIZE, slug: 'blagoevgrad', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Blagoevgrad", spawn: "Blagoevgrad", spawnElev: 20, flag: "/flags/europe/bg-blagoevgrad.png", registered: 433, inside: 429, farOutliers: 0, seats: 0, peak: [41.63651, 23.56481, 2186], lake: [41.73029, 23.3909, "Спанополско езеро label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 205, routes: 76, spawnTol: 21, minRoadKm: 736, streets: 30 },
  { D: BGB2_TRUE_SIZE, slug: 'burgas', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Burgas", spawn: "Burgas", spawnElev: 3, flag: null, registered: 298, inside: 276, farOutliers: 1, seats: 3, peak: [42.91818, 26.78544, 592], lake: [42.49377, 27.39533, "Бургаско езеро (Вая) label"], airport: "BOJ", runway: 3200, airports: 8, stations: 4, passenger: 4, railKm: 659, routes: 108, spawnTol: 23, minRoadKm: 1310, streets: 30 },
  { D: BGD_TRUE_SIZE, slug: 'dobrich', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Dobrich", spawn: "Dobrich", spawnElev: 20, flag: "/flags/europe/bg-dobrich.png", registered: 252, inside: 248, farOutliers: 0, seats: 7, peak: [43.46134, 28.31938, 190], lake: [43.51527, 27.71425, "яз. Одринци label"], airport: "LBWB", runway: 2467, airports: 7, stations: 2, passenger: 2, railKm: 98, routes: 69, spawnTol: 21, minRoadKm: 860, streets: 19 },
  { D: BGG_TRUE_SIZE, slug: 'gabrovo', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Gabrovo", spawn: "Gabrovo", spawnElev: 20, flag: null, registered: 474, inside: 466, farOutliers: 0, seats: 0, peak: [42.90179, 24.91246, 1481], lake: [42.80791, 25.25206, "яз. Христо Смирненски label"], airport: "BG-0031", runway: 835, airports: 2, stations: 3, passenger: 3, railKm: 89, routes: 75, spawnTol: 21, minRoadKm: 600, streets: 30 },
  { D: BGGS_TRUE_SIZE, slug: 'grad-sofiya', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Grad Sofiya", spawn: "Sofia", spawnElev: 550, flag: null, registered: 91, inside: 84, farOutliers: 0, seats: 0, peak: [42.54773, 23.27387, 1718], lake: [42.54956, 23.48017, "яз. Пасарел label"], airport: "SOF", runway: 3600, airports: 1, stations: 1, passenger: 1, railKm: 825, routes: 272, spawnTol: 21, minRoadKm: 957, streets: 30 },
  { D: BGH_TRUE_SIZE, slug: 'haskovo', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Haskovo", spawn: "Haskovo", spawnElev: 20, flag: "/flags/europe/bg-haskovo.png", registered: 301, inside: 202, farOutliers: 1, seats: 0, peak: [41.9925, 26.3275, 642], lake: [41.9561, 25.47698, "Клокотница label"], airport: "BG-HKV", runway: 2190, airports: 3, stations: 6, passenger: 6, railKm: 369, routes: 66, spawnTol: 21, minRoadKm: 1058, streets: 25 },
  { D: BGK_TRUE_SIZE, slug: 'kardzhali', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Kardzhali", spawn: "Kardzhali", spawnElev: 20, flag: null, registered: 811, inside: 806, farOutliers: 0, seats: 3, peak: [41.58493, 25.95545, 1094], lake: [41.76312, 25.13162, "яз. Боровица label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 92, routes: 40, spawnTol: 21, minRoadKm: 636, streets: 13 },
  { D: BGK2_TRUE_SIZE, slug: 'kyustendil', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Kyustendil", spawn: "Kyustendil", spawnElev: 20, flag: "/flags/europe/bg-kyustendil.png", registered: 309, inside: 307, farOutliers: 0, seats: 2, peak: [42.17457, 23.39733, 2049], lake: [42.35455, 23.09103, "яз. Дяково label"], airport: "BG-0170", runway: 2554, airports: 3, stations: 3, passenger: 3, railKm: 170, routes: 49, spawnTol: 21, minRoadKm: 551, streets: 16 },
  { D: BGL_TRUE_SIZE, slug: 'lovech', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Lovech", spawn: "Lovech", spawnElev: 20, flag: "/flags/europe/bg-lovech.png", registered: 226, inside: 224, farOutliers: 0, seats: 0, peak: [42.78379, 24.30765, 1782], lake: [42.99768, 24.44924, "яз. Сопот label"], airport: "BG-0072", runway: 442, airports: 2, stations: 3, passenger: 3, railKm: 129, routes: 49, spawnTol: 21, minRoadKm: 789, streets: 15 },
  { D: BGMB_TRUE_SIZE, slug: 'montana-bulgaria', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Montana", spawn: "Montana", spawnElev: 20, flag: "/flags/europe/bg-montana.png", registered: 152, inside: 149, farOutliers: 0, seats: 7, peak: [43.83184, 23.07562, 1508], lake: [43.83061, 23.16986, "Lacul Tarova label"], airport: "LBMO", runway: 1496, airports: 2, stations: 6, passenger: 6, railKm: 151, routes: 37, spawnTol: 21, minRoadKm: 608, streets: 11 },
  { D: BGP_TRUE_SIZE, slug: 'pazardzhik', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Pazardzhik", spawn: "Pazardzhik", spawnElev: 20, flag: "/flags/europe/bg-pazardzhik.png", registered: 136, inside: 133, farOutliers: 0, seats: 7, peak: [41.85581, 23.82852, 1970], lake: [42.16028, 23.79601, "Белмекен label"], airport: "BG-0048", runway: 434, airports: 1, stations: 5, passenger: 5, railKm: 319, routes: 68, spawnTol: 21, minRoadKm: 803, streets: 30 },
  { D: BGP2_TRUE_SIZE, slug: 'pernik', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Pernik", spawn: "Pernik", spawnElev: 20, flag: "/flags/europe/bg-pernik.png", registered: 412, inside: 405, farOutliers: 0, seats: 1, peak: [42.86291, 22.57543, 1280], lake: [42.53061, 23.15299, "яз. Студена label"], airport: "LB13", runway: 2495, airports: 2, stations: 2, passenger: 2, railKm: 247, routes: 38, spawnTol: 21, minRoadKm: 526, streets: 14 },
  { D: BGP3_TRUE_SIZE, slug: 'pleven', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Pleven", spawn: "Pleven", spawnElev: 20, flag: "/flags/europe/bg-pleven.png", registered: 125, inside: 118, farOutliers: 0, seats: 5, peak: [43.28865, 24.0139, 226], lake: [43.35053, 25.0225, "яз.Каменец label"], airport: "LBPL", runway: 2186, airports: 7, stations: 8, passenger: 8, railKm: 482, routes: 82, spawnTol: 21, minRoadKm: 755, streets: 30 },
  { D: BGP4_TRUE_SIZE, slug: 'plovdiv', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Plovdiv", spawn: "Plovdiv", spawnElev: 20, flag: null, registered: 253, inside: 221, farOutliers: 0, seats: 1, peak: [42.6921, 24.90967, 1782], lake: [42.41919, 24.56046, "яз. Пясъчник label"], airport: "PDV", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 634, routes: 141, spawnTol: 21, minRoadKm: 1224, streets: 30 },
  { D: BGR_TRUE_SIZE, slug: 'razgrad', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Razgrad", spawn: "Razgrad", spawnElev: 20, flag: "/flags/europe/bg-razgrad.png", registered: 128, inside: 108, farOutliers: 3, seats: 2, peak: [43.65654, 26.17939, 295], lake: [43.6782, 26.81981, "яз. Исперих label"], airport: "BG-0023", runway: 2187, airports: 5, stations: 1, passenger: 1, railKm: 108, routes: 40, spawnTol: 21, minRoadKm: 527, streets: 18 },
  { D: BGRB_TRUE_SIZE, slug: 'ruse-bulgaria', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Ruse", spawn: "Ruse", spawnElev: 20, flag: "/flags/europe/bg-ruse.png", registered: 92, inside: 84, farOutliers: 0, seats: 5, peak: [43.57311, 26.00177, 119], lake: [43.42538, 25.89332, "Язовир Копривец label"], airport: "ROU", runway: 2502, airports: 8, stations: 5, passenger: 5, railKm: 331, routes: 74, spawnTol: 21, minRoadKm: 511, streets: 30 },
  { D: BGS_TRUE_SIZE, slug: 'shumen', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Shumen", spawn: "Shumen", spawnElev: 20, flag: "/flags/europe/bg-shumen.png", registered: 165, inside: 161, farOutliers: 0, seats: 0, peak: [42.8954, 26.67226, 623], lake: [43.31408, 26.89848, "Лозевският язовир label"], airport: "BG-0055", runway: 647, airports: 7, stations: 3, passenger: 3, railKm: 291, routes: 49, spawnTol: 21, minRoadKm: 618, streets: 28 },
  { D: BGS2_TRUE_SIZE, slug: 'silistra', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Silistra", spawn: "Dulovo", spawnElev: 20, flag: "/flags/europe/bg-silistra.png", registered: 145, inside: 143, farOutliers: 0, seats: 5, peak: [44.04772, 26.83592, 105], lake: [44.09415, 26.83458, "езеро Малък Преславец label"], airport: "BG-0159", runway: 420, airports: 2, stations: 4, passenger: 4, railKm: 102, routes: 40, spawnTol: 21, minRoadKm: 513, streets: 8 },
  { D: BGS3_TRUE_SIZE, slug: 'sliven', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Sliven", spawn: "Sliven", spawnElev: 20, flag: "/flags/europe/bg-sliven.png", registered: 126, inside: 119, farOutliers: 0, seats: 0, peak: [42.27211, 25.9965, 1152], lake: [42.72857, 26.24878, "яз. Асеновец label"], airport: "LBSL", runway: 2486, airports: 3, stations: 3, passenger: 3, railKm: 280, routes: 46, spawnTol: 21, minRoadKm: 715, streets: 29 },
  { D: BGS4_TRUE_SIZE, slug: 'smolyan', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Smolyan", spawn: "Smolyan", spawnElev: 921, flag: "/flags/europe/bg-smolyan.png", registered: 353, inside: 341, farOutliers: 0, seats: 6, peak: [41.63983, 24.4748, 1643], lake: [41.69, 24.1, "Dospat Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 486, streets: 11 },
  { D: BGS5_TRUE_SIZE, slug: 'sofia', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Sofia", spawn: "Bozhurishte", spawnElev: 20, flag: null, registered: 509, inside: 486, farOutliers: 1, seats: 3, peak: [42.179, 23.585, 2194], lake: [42.43, 23.58, "Iskar Reservoir label"], airport: "LBLS", runway: 1221, airports: 5, stations: 8, passenger: 8, railKm: 536, routes: 96, spawnTol: 21, minRoadKm: 1313, streets: 23 },
  { D: BGSZ_TRUE_SIZE, slug: 'stara-zagora', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Stara Zagora", spawn: "Stara Zagora", spawnElev: 20, flag: null, registered: 228, inside: 214, farOutliers: 0, seats: 0, peak: [42.72762, 25.05663, 1706], lake: [42.2171, 25.33407, "Гьола label"], airport: "LBSZ", runway: 2499, airports: 3, stations: 5, passenger: 5, railKm: 564, routes: 136, spawnTol: 21, minRoadKm: 1205, streets: 30 },
  { D: BGT_TRUE_SIZE, slug: 'targovishte', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Targovishte", spawn: "Targovishte", spawnElev: 20, flag: null, registered: 214, inside: 211, farOutliers: 0, seats: 0, peak: [43.05137, 26.27455, 517], lake: [43.14204, 26.29986, "яз. Ястребино label"], airport: "BG-0089", runway: 396, airports: 1, stations: 2, passenger: 2, railKm: 175, routes: 41, spawnTol: 21, minRoadKm: 470, streets: 10 },
  { D: BGV_TRUE_SIZE, slug: 'varna', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Varna", spawn: "Varna", spawnElev: 3, flag: null, registered: 190, inside: 188, farOutliers: 0, seats: 2, peak: [43.46719, 27.47946, 273], lake: [43.36149, 27.68227, "Язовир Николаевка label"], airport: "VAR", runway: 2517, airports: 2, stations: 7, passenger: 7, railKm: 672, routes: 86, spawnTol: 23, minRoadKm: 868, streets: 30 },
  { D: BGVT_TRUE_SIZE, slug: 'veliko-tarnovo', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Veliko Tarnovo", spawn: "Veliko Tŭrnovo", spawnElev: 20, flag: "/flags/europe/bg-veliko-tarnovo.png", registered: 406, inside: 390, farOutliers: 0, seats: 0, peak: [43.52975, 25.4225, 1028], lake: [43.65888, 25.42596, "Râul Pasărea label"], airport: "GOZ", runway: 2450, airports: 3, stations: 8, passenger: 8, railKm: 447, routes: 78, spawnTol: 21, minRoadKm: 933, streets: 30 },
  { D: BGV2_TRUE_SIZE, slug: 'vidin', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Vidin", spawn: "Vidin", spawnElev: 20, flag: "/flags/europe/bg-vidin.png", registered: 167, inside: 167, farOutliers: 0, seats: 10, peak: [43.39525, 22.67757, 1627], lake: [44.14342, 22.71821, "Изравнител label"], airport: "LBVD", runway: 2099, airports: 2, stations: 2, passenger: 2, railKm: 142, routes: 33, spawnTol: 21, minRoadKm: 592, streets: 16 },
  { D: BGV3_TRUE_SIZE, slug: 'vratsa', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Vratsa", spawn: "Vratsa", spawnElev: 20, flag: "/flags/europe/bg-vratsa.png", registered: 133, inside: 131, farOutliers: 0, seats: 4, peak: [43.36335, 24.14154, 1111], lake: [43.43088, 23.86729, "язовир label"], airport: "BG-0123", runway: 2003, airports: 7, stations: 5, passenger: 5, railKm: 350, routes: 46, spawnTol: 21, minRoadKm: 758, streets: 15 },
  { D: BGY_TRUE_SIZE, slug: 'yambol', iso: 'BG', country: "Bulgaria", kind: "province", captype: "Provincial capital", name: "Yambol", spawn: "Yambol", spawnElev: 20, flag: null, registered: 110, inside: 110, farOutliers: 0, seats: 0, peak: [42.32523, 26.97809, 386], lake: [42.11141, 26.87462, "яз. Малко Шарково label"], airport: "JAM", runway: 2497, airports: 2, stations: 3, passenger: 3, railKm: 144, routes: 45, spawnTol: 21, minRoadKm: 793, streets: 30 },
  { D: GRAMK_TRUE_SIZE, slug: 'anatoliki-makedonia-kai-thraki', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Anatoliki Makedonia kai Thraki", spawn: "Komotiní", spawnElev: 20, flag: null, registered: 951, inside: 914, farOutliers: 1, seats: 5, peak: [41.29363, 24.09411, 1674], lake: [40.87306, 26.2249, "Έβρος/Meriç/Марица label"], airport: "KVA", runway: 3000, airports: 5, stations: 8, passenger: 8, railKm: 467, routes: 418, spawnTol: 21, minRoadKm: 4890, streets: 30 },
  { D: GRA_TRUE_SIZE, slug: 'attiki', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Attiki", spawn: "Athens", spawnElev: 70, flag: null, registered: 964, inside: 855, farOutliers: 0, seats: 1, peak: [38.2275, 23.32506, 1060], lake: [36.30706, 23.00318, "λίμνη Κακή Λαγκάδα label"], airport: "ATH", runway: 4000, airports: 5, stations: 8, passenger: 8, railKm: 767, routes: 1181, spawnTol: 21, minRoadKm: 4097, streets: 30 },
  { D: GRAO_TRUE_SIZE, slug: 'ayion-oros', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Ayion Oros", spawn: "Karyes", spawnElev: 20, flag: null, registered: 16, inside: 10, farOutliers: 0, seats: 0, peak: [40.32234, 24.03851, 782], lake: [40.34715, 24.24498, "Karyes reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: GRDE_TRUE_SIZE, slug: 'dytiki-ellada', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Dytiki Ellada", spawn: "Pátra", spawnElev: 3, flag: null, registered: 1731, inside: 1639, farOutliers: 0, seats: 2, peak: [37.67769, 21.77481, 1766], lake: [38.57, 21.55, "Lake Trichonida label"], airport: "GPA", runway: 3352, airports: 5, stations: 8, passenger: 8, railKm: 396, routes: 589, spawnTol: 23, minRoadKm: 6349, streets: 30 },
  { D: GRDM_TRUE_SIZE, slug: 'dytiki-makedonia', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Dytiki Makedonia", spawn: "Kozáni", spawnElev: 20, flag: null, registered: 598, inside: 588, farOutliers: 0, seats: 3, peak: [40.08532, 20.95005, 1934], lake: [40.88, 21.05, "Lake Prespa label"], airport: "KZI", runway: 1822, airports: 4, stations: 3, passenger: 3, railKm: 228, routes: 352, spawnTol: 21, minRoadKm: 3950, streets: 30 },
  { D: GRIN_TRUE_SIZE, slug: 'ionioi-nisoi', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Ionioi Nisoi", spawn: "Corfu", spawnElev: 3, flag: null, registered: 771, inside: 656, farOutliers: 0, seats: 3, peak: [38.14001, 20.65776, 1221], lake: [38.80412, 20.72383, "Αλυκές Αλεξάνδρου label"], airport: "ZTH", runway: 2228, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 206, spawnTol: 21, minRoadKm: 1616, streets: 30 },
  { D: GRI_TRUE_SIZE, slug: 'ipeiros', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Ipeiros", spawn: "Ioánnina", spawnElev: 20, flag: null, registered: 1258, inside: 1196, farOutliers: 0, seats: 3, peak: [40.16685, 20.93956, 1978], lake: [40.04208, 20.84773, "Δρακόλιμνη label"], airport: "IOA", runway: 2400, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 394, spawnTol: 21, minRoadKm: 4462, streets: 30 },
  { D: GRKM_TRUE_SIZE, slug: 'kentriki-makedonia', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Kentriki Makedonia", spawn: "Thessaloníki", spawnElev: 7, flag: "/flags/europe/gr-kentriki-makedonia.png", registered: 1208, inside: 1141, farOutliers: 0, seats: 6, peak: [40.086, 22.358, 2188], lake: [41.2, 23.15, "Lake Kerkini label"], airport: "SKG", runway: 3440, airports: 8, stations: 8, passenger: 8, railKm: 1272, routes: 1083, spawnTol: 21, minRoadKm: 8733, streets: 30 },
  { D: GRK_TRUE_SIZE, slug: 'kriti', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Kriti", spawn: "Irákleion", spawnElev: 39, flag: null, registered: 2050, inside: 1983, farOutliers: 0, seats: 3, peak: [35.17952, 24.59865, 1842], lake: [35.24331, 25.41085, "Τεχνητή λίμνη Αποσελέμη label"], airport: "CHQ", runway: 3347, airports: 5, stations: 3, passenger: 3, railKm: 0, routes: 541, spawnTol: 21, minRoadKm: 4555, streets: 30 },
  { D: GRNA_TRUE_SIZE, slug: 'notio-aigaio', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Notio Aigaio", spawn: "Órmos Korthíou", spawnElev: 7, flag: null, registered: 836, inside: 280, farOutliers: 1, seats: 2, peak: [35.58959, 27.12531, 911], lake: [36.10631, 27.79573, "Ταμιευτήτας Φράγματος Απολακκιάς label"], airport: "RHO", runway: 3306, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 193, spawnTol: 21, minRoadKm: 1126, streets: 2 },
  { D: GRP_TRUE_SIZE, slug: 'peloponnisos', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Peloponnisos", spawn: "Trípoli", spawnElev: 20, flag: null, registered: 2105, inside: 1991, farOutliers: 0, seats: 4, peak: [36.955, 22.348, 1805], lake: [37.1458, 22.17619, "Δεξαμενή label"], airport: "KLX", runway: 3000, airports: 5, stations: 8, passenger: 8, railKm: 562, routes: 665, spawnTol: 21, minRoadKm: 7943, streets: 30 },
  { D: GRSE_TRUE_SIZE, slug: 'sterea-ellada', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Stereá Elláda", spawn: "Lamía", spawnElev: 20, flag: null, registered: 1344, inside: 1255, farOutliers: 1, seats: 4, peak: [38.4583, 22.11676, 1881], lake: [38.26587, 23.41247, "Ασωπός label"], airport: "LGTG", runway: 2990, airports: 5, stations: 5, passenger: 5, railKm: 658, routes: 733, spawnTol: 21, minRoadKm: 6588, streets: 30 },
  { D: GRT_TRUE_SIZE, slug: 'thessalia', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Thessalia", spawn: "Lárisa", spawnElev: 20, flag: null, registered: 1140, inside: 1075, farOutliers: 0, seats: 3, peak: [40.12153, 22.23676, 2188], lake: [39.39534, 22.86537, "Σουβάλα label"], airport: "VOL", runway: 2759, airports: 4, stations: 8, passenger: 8, railKm: 500, routes: 684, spawnTol: 21, minRoadKm: 6368, streets: 30 },
  { D: GRVA_TRUE_SIZE, slug: 'voreio-aigaio', iso: 'GR', country: "Greece", kind: "region", captype: "Regional capital", name: "Voreio Aigaio", spawn: "Mytilene", spawnElev: 3, flag: null, registered: 586, inside: 508, farOutliers: 0, seats: 2, peak: [37.72637, 26.62206, 1082], lake: [39.94314, 25.37268, "Λίμνη Αλυκή label"], airport: "MJT", runway: 2406, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 195, spawnTol: 23, minRoadKm: 1495, streets: 30 },
  { D: MTA_TRUE_SIZE, slug: 'attard', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Attard", spawn: "Attard", spawnElev: 20, flag: "/flags/europe/mt-attard.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.88005, 14.413, 22], lake: [35.89281, 14.42799, "Ġibjun ta' Santa Marija label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 9, streets: 19 },
  { D: MTB_TRUE_SIZE, slug: 'balzan', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Balzan", spawn: "Balzan", spawnElev: 20, flag: "/flags/europe/mt-balzan.png", registered: 5, inside: 5, farOutliers: 0, seats: 1, peak: [35.877, 14.45, 22], lake: [35.99215, 14.45213, "Balzan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 14, streets: 30 },
  { D: MTB2_TRUE_SIZE, slug: 'birgu', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Birgu", spawn: "Vittoriosa", spawnElev: 20, flag: "/flags/europe/mt-birgu.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [35.886, 14.54, 22], lake: [35.87899, 14.52036, "St Helen's Naval Reservoirs label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 29, minRoadKm: 5, streets: 30 },
  { D: MTB3_TRUE_SIZE, slug: 'birkirkara', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Birkirkara", spawn: "Birkirkara", spawnElev: 20, flag: "/flags/europe/mt-birkirkara.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.87405, 14.468, 22], lake: [35.98706, 14.46115, "Birkirkara reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 30 },
  { D: MTB4_TRUE_SIZE, slug: 'birzebbuga', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Birżebbuġa", spawn: "Birżebbuġa", spawnElev: 20, flag: "/flags/europe/mt-birzebbuga.png", registered: 8, inside: 7, farOutliers: 0, seats: 1, peak: [35.8088, 14.5001, 22], lake: [35.91546, 14.52685, "Birżebbuġa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 10, streets: 23 },
  { D: MTC_TRUE_SIZE, slug: 'cospicua', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Cospicua", spawn: "Cospicua", spawnElev: 20, flag: "/flags/europe/mt-cospicua.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.87845, 14.502, 22], lake: [35.97556, 14.5275, "Cospicua reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 30 },
  { D: MTD_TRUE_SIZE, slug: 'dingli', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Dingli", spawn: "Dingli", spawnElev: 20, flag: "/flags/europe/mt-dingli.png", registered: 4, inside: 3, farOutliers: 0, seats: 1, peak: [35.8414, 14.3888, 22], lake: [35.85625, 14.38338, "Ġibjun label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 8, streets: 17 },
  { D: MTF_TRUE_SIZE, slug: 'fgura', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Fgura", spawn: "Fgura", spawnElev: 20, flag: "/flags/europe/mt-fgura.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.865, 14.536, 22], lake: [35.96028, 14.51333, "Fgura reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 28, minRoadKm: 4, streets: 30 },
  { D: MTF2_TRUE_SIZE, slug: 'floriana', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Floriana", spawn: "Floriana", spawnElev: 20, flag: "/flags/europe/mt-floriana.png", registered: 1, inside: 0, farOutliers: 0, seats: 1, peak: [35.88075, 14.50125, 22], lake: [35.98583, 14.50833, "Floriana reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 43, minRoadKm: 3, streets: 30 },
  { D: MTFG_TRUE_SIZE, slug: 'fontana-gozo', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Fontana, Gozo", spawn: "Fontana", spawnElev: 20, flag: "/flags/europe/mt-fontana-gozo.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [36.015, 14.242, 22], lake: [36.12804, 14.23595, "Fontana reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 1, streets: 30 },
  { D: MTG_TRUE_SIZE, slug: 'gudja', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Gudja", spawn: "Gudja", spawnElev: 20, flag: "/flags/europe/mt-gudja.png", registered: 1, inside: 0, farOutliers: 0, seats: 1, peak: [35.8377, 14.5028, 22], lake: [35.94055, 14.50593, "Gudja reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 60, minRoadKm: 2, streets: 26 },
  { D: MTG2_TRUE_SIZE, slug: 'gajnsielem', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Għajnsielem", spawn: "Għajnsielem", spawnElev: 20, flag: "/flags/europe/mt-gajnsielem.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [36.025000000000006, 14.286, 22], lake: [36.11572, 14.2864, "Għajnsielem reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 30, minRoadKm: 7, streets: 22 },
  { D: MTG3_TRUE_SIZE, slug: 'garb', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Għarb", spawn: "Għarb", spawnElev: 20, flag: "/flags/europe/mt-garb.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [36.061, 14.181, 22], lake: [35.96966, 14.20917, "Għarb reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 2, streets: 23 },
  { D: MTG4_TRUE_SIZE, slug: 'gargur', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Għargħur", spawn: "Hal Gharghur", spawnElev: 20, flag: "/flags/europe/mt-gargur.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.901, 14.458, 22], lake: [36.01409, 14.45118, "Hal Gharghur reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 3, streets: 30 },
  { D: MTG5_TRUE_SIZE, slug: 'gasri', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Għasri", spawn: "Għasri", spawnElev: 20, flag: "/flags/europe/mt-gasri.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [36.0694, 14.2143, 142], lake: [35.96778, 14.22639, "Għasri reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 106, minRoadKm: 4, streets: 15 },
  { D: MTG6_TRUE_SIZE, slug: 'gaxaq', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Għaxaq", spawn: "Għaxaq", spawnElev: 20, flag: "/flags/europe/mt-gaxaq.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.83135, 14.5118, 22], lake: [35.93931, 14.51695, "Għaxaq reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 31, minRoadKm: 3, streets: 20 },
  { D: MTG7_TRUE_SIZE, slug: 'gzira', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Gżira", spawn: "Gżira", spawnElev: 20, flag: "/flags/europe/mt-gzira.png", registered: 2, inside: 1, farOutliers: 0, seats: 1, peak: [35.901, 14.515, 22], lake: [35.99583, 14.48806, "Gżira reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 1, streets: 30 },
  { D: MTI_TRUE_SIZE, slug: 'iklin', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Iklin", spawn: "L-Iklin", spawnElev: 20, flag: "/flags/europe/mt-iklin.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.924, 14.457, 22], lake: [35.81414, 14.45415, "L-Iklin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 24, minRoadKm: 6, streets: 30 },
  { D: MTI2_TRUE_SIZE, slug: 'isla', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Isla", spawn: "Senglea", spawnElev: 20, flag: "/flags/europe/mt-isla.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.88055, 14.514, 22], lake: [35.97777, 14.51588, "Senglea reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 92, minRoadKm: 1, streets: 30 },
  { D: MTK_TRUE_SIZE, slug: 'kalkara', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Kalkara", spawn: "Kalkara", spawnElev: 20, flag: null, registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [35.908, 14.53545, 22], lake: [35.89447, 14.53389, "Tank Marittimu Baxx label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 29, minRoadKm: 8, streets: 30 },
  { D: MTK2_TRUE_SIZE, slug: 'kercem', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Kerċem", spawn: "Kerċem", spawnElev: 20, flag: "/flags/europe/mt-kercem.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [36.0288, 14.197, 22], lake: [36.13162, 14.22694, "Kerċem reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 5, streets: 30 },
  { D: MTK3_TRUE_SIZE, slug: 'kirkop', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Kirkop", spawn: "Kirkop", spawnElev: 20, flag: "/flags/europe/mt-kirkop.png", registered: 5, inside: 5, farOutliers: 0, seats: 1, peak: [35.841, 14.465, 22], lake: [35.93233, 14.48557, "Kirkop reservoir label (no named lake in OSM extract, honest)"], airport: "MLA", runway: 3350, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 40, minRoadKm: 12, streets: 30 },
  { D: MTL_TRUE_SIZE, slug: 'lija', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Lija", spawn: "Lija", spawnElev: 20, flag: "/flags/europe/mt-lija.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.90255, 14.423, 22], lake: [35.81048, 14.44628, "Lija reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 29, minRoadKm: 3, streets: 30 },
  { D: MTL2_TRUE_SIZE, slug: 'luqa', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Luqa", spawn: "Luqa", spawnElev: 20, flag: "/flags/europe/mt-luqa.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.8321, 14.5064, 22], lake: [35.86154, 14.4816, "Ġibjun Navali ta' Ħal Farruġ label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 1, streets: 30 },
  { D: MTM_TRUE_SIZE, slug: 'marsa', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Marsa", spawn: "Marsa", spawnElev: 20, flag: "/flags/europe/mt-marsa.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.85505, 14.489, 22], lake: [35.86231, 14.48218, "Ġibjun ta' Schinas label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 30 },
  { D: MTM2_TRUE_SIZE, slug: 'marsaskala', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Marsaskala", spawn: "Tas-Sienja", spawnElev: 20, flag: "/flags/europe/mt-marsaskala.png", registered: 11, inside: 2, farOutliers: 0, seats: 2, peak: [35.84355, 14.56485, 22], lake: [35.95056, 14.55972, "Tas-Sienja reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 36, minRoadKm: 8, streets: 25 },
  { D: MTM3_TRUE_SIZE, slug: 'marsaxlokk', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Marsaxlokk", spawn: "Marsaxlokk", spawnElev: 20, flag: "/flags/europe/mt-marsaxlokk.png", registered: 5, inside: 1, farOutliers: 0, seats: 1, peak: [35.8306, 14.5619, 22], lake: [35.93214, 14.54296, "Marsaxlokk reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 28, minRoadKm: 7, streets: 26 },
  { D: MTM4_TRUE_SIZE, slug: 'mdina', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mdina", spawn: "Imdina", spawnElev: 20, flag: "/flags/europe/mt-mdina.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.86305, 14.407, 22], lake: [35.97636, 14.40312, "Imdina reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 2, streets: 30 },
  { D: MTM5_TRUE_SIZE, slug: 'melliea', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mellieħa", spawn: "Mellieħa", spawnElev: 20, flag: "/flags/europe/mt-melliea.png", registered: 17, inside: 15, farOutliers: 0, seats: 1, peak: [35.98578, 14.36178, 22], lake: [35.96716, 14.34991, "Tortoise Pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 36, streets: 30 },
  { D: MTM6_TRUE_SIZE, slug: 'mosta', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mosta", spawn: "Mosta", spawnElev: 20, flag: "/flags/europe/mt-mosta.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.9216, 14.3981, 22], lake: [35.81942, 14.42566, "Mosta reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 14, streets: 30 },
  { D: MTM7_TRUE_SIZE, slug: 'mqabba', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mqabba", spawn: "Mqabba", spawnElev: 20, flag: "/flags/europe/mt-mqabba.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [35.825, 14.464, 22], lake: [35.93763, 14.46824, "Mqabba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 4, streets: 25 },
  { D: MTM8_TRUE_SIZE, slug: 'msida', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Msida", spawn: "Imsida", spawnElev: 20, flag: "/flags/europe/mt-msida.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.893, 14.46, 22], lake: [35.8025, 14.48278, "Imsida reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 31, minRoadKm: 0, streets: 30 },
  { D: MTM9_TRUE_SIZE, slug: 'mtarfa', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mtarfa", spawn: "Imtarfa", spawnElev: 20, flag: "/flags/europe/mt-mtarfa.png", registered: 6, inside: 5, farOutliers: 0, seats: 1, peak: [35.86805, 14.406, 22], lake: [35.98243, 14.39819, "Imtarfa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 1, routes: 12, spawnTol: 21, minRoadKm: 17, streets: 30 },
  { D: MTM10_TRUE_SIZE, slug: 'munxar', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Munxar", spawn: "Munxar", spawnElev: 20, flag: "/flags/europe/mt-munxar.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [36.023, 14.21, 26], lake: [36.12048, 14.23469, "Munxar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 24, minRoadKm: 0, streets: 30 },
  { D: MTM11_TRUE_SIZE, slug: 'mgarr', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Mġarr", spawn: "Imġarr", spawnElev: 20, flag: "/flags/europe/mt-mgarr.png", registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [35.90716, 14.39587, 22], lake: [36.01148, 14.365, "Imġarr reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 15, streets: 16 },
  { D: MTN_TRUE_SIZE, slug: 'nadur', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Nadur", spawn: "Nadur", spawnElev: 20, flag: "/flags/europe/mt-nadur.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [36.04585, 14.31805, 22], lake: [35.9479, 14.29382, "Nadur reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 8, streets: 25 },
  { D: MTN2_TRUE_SIZE, slug: 'naxxar', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Naxxar", spawn: "Naxxar", spawnElev: 20, flag: "/flags/europe/mt-naxxar.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [35.94245, 14.44185, 22], lake: [35.82368, 14.44382, "Naxxar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 14, streets: 30 },
  { D: MTP_TRUE_SIZE, slug: 'paola', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Paola", spawn: "Ħal Saflieni", spawnElev: 20, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 2, peak: [35.8591, 14.49595, 22], lake: [35.95944, 14.50528, "Ħal Saflieni reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 61, minRoadKm: 5, streets: 30 },
  { D: MTPM_TRUE_SIZE, slug: 'pembroke-malta', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Pembroke", spawn: "Pembroke", spawnElev: 20, flag: "/flags/europe/mt-pembroke.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.92945, 14.4992, 22], lake: [35.84024, 14.47793, "Pembroke reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 37, minRoadKm: 4, streets: 8 },
  { D: MTP2_TRUE_SIZE, slug: 'pieta', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Pietà", spawn: "Pietà", spawnElev: 20, flag: "/flags/europe/mt-pieta.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.87105, 14.49055, 22], lake: [35.98297, 14.49362, "Pietà reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 12, streets: 30 },
  { D: MTQ_TRUE_SIZE, slug: 'qala', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Qala", spawn: "Qala", spawnElev: 20, flag: "/flags/europe/mt-qala.png", registered: 2, inside: 1, farOutliers: 0, seats: 1, peak: [36.03345, 14.33305, 22], lake: [36.12611, 14.30944, "Qala reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 27, minRoadKm: 1, streets: 17 },
  { D: MTQ2_TRUE_SIZE, slug: 'qormi', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Qormi", spawn: "Qormi", spawnElev: 20, flag: "/flags/europe/mt-qormi.png", registered: 5, inside: 5, farOutliers: 0, seats: 1, peak: [35.8734, 14.4536, 22], lake: [35.78601, 14.472, "Qormi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 48, minRoadKm: 7, streets: 24 },
  { D: MTQ3_TRUE_SIZE, slug: 'qrendi', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Qrendi", spawn: "Qrendi", spawnElev: 20, flag: "/flags/europe/mt-qrendi.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.8226, 14.4309, 22], lake: [35.8373, 14.4478, "Ġibjun San Niklaw label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 4, streets: 26 },
  { D: MTR_TRUE_SIZE, slug: 'rabat', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Rabat", spawn: "Rabat", spawnElev: 20, flag: "/flags/europe/mt-rabat.png", registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [35.8854, 14.34887, 158], lake: [35.88833, 14.37664, "Il-Ġibjun tas-Sentini label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 12, streets: 30 },
  { D: MTS_TRUE_SIZE, slug: 'safi', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Safi", spawn: "Safi", spawnElev: 20, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.82875, 14.50275, 22], lake: [35.92306, 14.48486, "Safi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 48, minRoadKm: 1, streets: 20 },
  { D: MTSG_TRUE_SIZE, slug: 'san-giljan', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "San Giljan", spawn: "San Ġiljan", spawnElev: 20, flag: "/flags/europe/mt-san-giljan.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.925, 14.5087, 22], lake: [36.00839, 14.48977, "San Ġiljan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 40, minRoadKm: 4, streets: 30 },
  { D: MTSL_TRUE_SIZE, slug: 'san-lawrenz', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "San Lawrenz", spawn: "San Lawrenz", spawnElev: 20, flag: "/flags/europe/mt-san-lawrenz.png", registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [36.029, 14.196, 22], lake: [36.05384, 14.19119, "Qawra tad-Dwejra label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 4, streets: 26 },
  { D: MTSPI_TRUE_SIZE, slug: 'san-pawl-il-bahar', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "San Pawl il-Bahar", spawn: "San Pawl il-Baħar", spawnElev: 20, flag: "/flags/europe/mt-san-pawl-il-bahar.png", registered: 13, inside: 13, farOutliers: 0, seats: 1, peak: [35.92681, 14.39561, 22], lake: [35.94797, 14.42403, "Salinas label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 30, streets: 27 },
  { D: MTSG2_TRUE_SIZE, slug: 'san-gwann', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "San Ġwann", spawn: "San Ġwann", spawnElev: 20, flag: "/flags/europe/mt-san-gwann.png", registered: 5, inside: 5, farOutliers: 0, seats: 1, peak: [35.9119, 14.46415, 22], lake: [35.81556, 14.47611, "San Ġwann reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 69, minRoadKm: 9, streets: 29 },
  { D: MTS2_TRUE_SIZE, slug: 'sannat', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Sannat", spawn: "Sannat", spawnElev: 20, flag: "/flags/europe/mt-sannat.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [36.0195, 14.27195, 94], lake: [36.11451, 14.24283, "Sannat reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 24 },
  { D: MTSL2_TRUE_SIZE, slug: 'santa-lucija', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Santa Luċija", spawn: "Santa Luċija", spawnElev: 20, flag: "/flags/europe/mt-santa-lucija.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.854, 14.501999999999999, 22], lake: [35.95278, 14.5075, "Santa Luċija reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 2, streets: 30 },
  { D: MTSV_TRUE_SIZE, slug: 'santa-venera', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Santa Venera", spawn: "Santa Venera", spawnElev: 20, flag: "/flags/europe/mt-santa-venera.png", registered: 13, inside: 13, farOutliers: 0, seats: 1, peak: [35.885, 14.49605, 22], lake: [35.97998, 14.47291, "Santa Venera reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 27, minRoadKm: 23, streets: 30 },
  { D: MTS3_TRUE_SIZE, slug: 'siggiewi', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Siġġiewi", spawn: "Siġġiewi", spawnElev: 20, flag: "/flags/europe/mt-siggiewi.png", registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [35.8457, 14.39701, 190], lake: [35.94547, 14.43611, "Siġġiewi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 18, streets: 30 },
  { D: MTS4_TRUE_SIZE, slug: 'sliema', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Sliema", spawn: "Sliema", spawnElev: 20, flag: "/flags/europe/mt-sliema.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [35.912000000000006, 14.503, 22], lake: [36.00247, 14.50175, "Sliema reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 45, minRoadKm: 2, streets: 30 },
  { D: MTS5_TRUE_SIZE, slug: 'swieqi', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Swieqi", spawn: "Swieqi", spawnElev: 20, flag: "/flags/europe/mt-swieqi.png", registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [35.92, 14.451, 22], lake: [36.01154, 14.47998, "Swieqi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 4, streets: 26 },
  { D: MTTX_TRUE_SIZE, slug: 'ta-xbiex', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Ta' Xbiex", spawn: "Ta’ Xbiex", spawnElev: 20, flag: "/flags/europe/mt-ta-xbiex.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.87605, 14.49355, 22], lake: [35.98907, 14.49456, "Ta’ Xbiex reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 3, streets: 30 },
  { D: MTT_TRUE_SIZE, slug: 'tarxien', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Tarxien", spawn: "Tarxien", spawnElev: 20, flag: "/flags/europe/mt-tarxien.png", registered: 6, inside: 6, farOutliers: 0, seats: 1, peak: [35.86, 14.48795, 22], lake: [35.9556, 14.51506, "Tarxien reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 13, streets: 30 },
  { D: MTV_TRUE_SIZE, slug: 'valletta', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Valletta", spawn: "Valletta", spawnElev: 56, flag: "/flags/europe/mt-valletta.png", registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [35.895, 14.502, 29], lake: [35.89561, 14.50827, "Il-Funtana tat-Tritoni label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 45, minRoadKm: 2, streets: 30 },
  { D: MTV2_TRUE_SIZE, slug: 'victoria', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Victoria", spawn: "Victoria", spawnElev: 20, flag: "/flags/europe/mt-victoria.png", registered: 6, inside: 6, farOutliers: 0, seats: 1, peak: [36.022, 14.2425, 110], lake: [36.04532, 14.24985, "Victoria Duck Pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 27, minRoadKm: 14, streets: 30 },
  { D: MTX_TRUE_SIZE, slug: 'xagra', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Xagħra", spawn: "Xagħra", spawnElev: 20, flag: "/flags/europe/mt-xagra.png", registered: 3, inside: 3, farOutliers: 0, seats: 1, peak: [36.0634, 14.2871, 108], lake: [36.14003, 14.26421, "Xagħra reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 26, minRoadKm: 6, streets: 16 },
  { D: MTX2_TRUE_SIZE, slug: 'xewkija', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Xewkija", spawn: "Xewkija", spawnElev: 20, flag: "/flags/europe/mt-xewkija.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [36.01005, 14.26255, 22], lake: [36.12413, 14.25591, "Xewkija reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 4, streets: 30 },
  { D: MTX3_TRUE_SIZE, slug: 'xgajra', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Xgħajra", spawn: "Xgħajra", spawnElev: 20, flag: "/flags/europe/mt-xgajra.png", registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [35.86505, 14.55, 22], lake: [35.97556, 14.5475, "Xgħajra reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 22, minRoadKm: 2, streets: 25 },
  { D: MTA2_TRUE_SIZE, slug: 'amrun', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Ħamrun", spawn: "Ħamrun", spawnElev: 20, flag: "/flags/europe/mt-amrun.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [35.88, 14.506, 22], lake: [35.97452, 14.48498, "Ħamrun reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 35, minRoadKm: 0, streets: 30 },
  { D: MTZ_TRUE_SIZE, slug: 'zabbar', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Żabbar", spawn: "Żabbar", spawnElev: 20, flag: "/flags/europe/mt-zabbar.png", registered: 6, inside: 6, farOutliers: 0, seats: 1, peak: [35.87915, 14.55445, 22], lake: [35.96687, 14.53592, "Żabbar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 48, minRoadKm: 8, streets: 30 },
  { D: MTZ2_TRUE_SIZE, slug: 'zebbug', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Żebbuġ", spawn: "Żebbuġ", spawnElev: 20, flag: null, registered: 4, inside: 2, farOutliers: 0, seats: 1, peak: [36.07, 14.26995, 125], lake: [36.16187, 14.23705, "Żebbuġ reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 4, streets: 10 },
  { D: MTZ22_TRUE_SIZE, slug: 'zebbug-2', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Żebbuġ", spawn: "Haz-Zebbug", spawnElev: 20, flag: "/flags/europe/mt-zebbug-2.png", registered: 8, inside: 7, farOutliers: 0, seats: 1, peak: [35.8792, 14.41835, 22], lake: [35.78194, 14.44111, "Haz-Zebbug reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 25, minRoadKm: 8, streets: 10 },
  { D: MTZ3_TRUE_SIZE, slug: 'zejtun', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Żejtun", spawn: "Żejtun", spawnElev: 20, flag: "/flags/europe/mt-zejtun.png", registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [35.85655, 14.511, 22], lake: [35.94547, 14.53341, "Żejtun reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 32, minRoadKm: 10, streets: 30 },
  { D: MTZ4_TRUE_SIZE, slug: 'zurrieq', iso: 'MT', country: "Malta", kind: "municipality", captype: "Municipal seat", name: "Żurrieq", spawn: "Żurrieq", spawnElev: 20, flag: "/flags/europe/mt-zurrieq.png", registered: 6, inside: 6, farOutliers: 0, seats: 1, peak: [35.82495, 14.50625, 22], lake: [35.9196, 14.47588, "Żurrieq reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 5, streets: 21 },
  { D: MDAN_TRUE_SIZE, slug: 'anenii-noi', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Anenii Noi", spawn: "Anenii Noi", spawnElev: 20, flag: "/flags/europe/md-anenii-noi.png", registered: 54, inside: 44, farOutliers: 0, seats: 0, peak: [46.97373, 28.95505, 134], lake: [46.91493, 29.41327, "Lacul „Sălaș” label"], airport: "RMO", runway: 3590, airports: 1, stations: 1, passenger: 1, railKm: 96, routes: 43, spawnTol: 21, minRoadKm: 256, streets: 16 },
  { D: MDB_TRUE_SIZE, slug: 'basarabeasca', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Basarabeasca", spawn: "Iordanovca", spawnElev: 20, flag: "/flags/europe/md-basarabeasca.png", registered: 13, inside: 10, farOutliers: 0, seats: 1, peak: [46.26229, 28.81037, 105], lake: [46.34072, 28.75603, "Чок-Майданское озеро label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 89, routes: 13, spawnTol: 21, minRoadKm: 104, streets: 11 },
  { D: MDB2_TRUE_SIZE, slug: 'bender', iso: 'MD', country: "Moldova", kind: "city", captype: "Capital", name: "Bender", spawn: "Bender", spawnElev: 20, flag: "/flags/europe/md-bender.png", registered: 34, inside: 27, farOutliers: 0, seats: 1, peak: [46.757, 29.697, 22], lake: [46.65193, 29.84159, "озеро Красное label"], airport: "LUTR", runway: 2477, airports: 1, stations: 4, passenger: 4, railKm: 234, routes: 74, spawnTol: 21, minRoadKm: 301, streets: 30 },
  { D: MDB3_TRUE_SIZE, slug: 'briceni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Briceni", spawn: "Briceni", spawnElev: 20, flag: "/flags/europe/md-briceni.png", registered: 46, inside: 39, farOutliers: 0, seats: 0, peak: [48.15547, 27.09477, 205], lake: [48.45302, 27.07847, "Briceni reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 42, routes: 44, spawnTol: 21, minRoadKm: 288, streets: 19 },
  { D: MDB4_TRUE_SIZE, slug: 'balti', iso: 'MD', country: "Moldova", kind: "city", captype: "Capital", name: "Bălţi", spawn: "Bălţi", spawnElev: 20, flag: "/flags/europe/md-balti.png", registered: 6, inside: 6, farOutliers: 0, seats: 0, peak: [47.7615, 28.00776, 22], lake: [47.7463, 27.91289, "Lacul orăşenesc label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 85, routes: 34, spawnTol: 21, minRoadKm: 62, streets: 30 },
  { D: MDC_TRUE_SIZE, slug: 'cahul', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Cahul", spawn: "Cahul", spawnElev: 20, flag: "/flags/europe/md-cahul.png", registered: 71, inside: 57, farOutliers: 0, seats: 0, peak: [45.65105, 28.22746, 144], lake: [45.59862, 28.12442, "Lacul Beleu label"], airport: "LUCH", runway: 1697, airports: 1, stations: 1, passenger: 1, railKm: 169, routes: 46, spawnTol: 21, minRoadKm: 317, streets: 24 },
  { D: MDC2_TRUE_SIZE, slug: 'camenca', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Camenca", spawn: "Camenca", spawnElev: 20, flag: null, registered: 18, inside: 15, farOutliers: 0, seats: 0, peak: [47.90975, 28.65433, 105], lake: [48.12148, 28.71862, "Мафтейка label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 29, routes: 25, spawnTol: 21, minRoadKm: 170, streets: 13 },
  { D: MDC3_TRUE_SIZE, slug: 'cantemir', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Cantemir", spawn: "Cantemir", spawnElev: 20, flag: "/flags/europe/md-cantemir.png", registered: 72, inside: 66, farOutliers: 0, seats: 0, peak: [46.36152, 28.39458, 208], lake: [46.29944, 28.45555, "Iazul Vișniovca label"], airport: "MD-0006", runway: 680, airports: 1, stations: 2, passenger: 2, railKm: 101, routes: 51, spawnTol: 21, minRoadKm: 243, streets: 24 },
  { D: MDC4_TRUE_SIZE, slug: 'causeni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Causeni", spawn: "Căuşeni", spawnElev: 20, flag: "/flags/europe/md-causeni.png", registered: 48, inside: 39, farOutliers: 0, seats: 0, peak: [46.44405, 29.35769, 146], lake: [46.80819, 29.38433, "Iazul „Hîrbovăț” label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 103, routes: 53, spawnTol: 21, minRoadKm: 338, streets: 14 },
  { D: MDC5_TRUE_SIZE, slug: 'chisinau', iso: 'MD', country: "Moldova", kind: "city", captype: "Capital", name: "Chişinău", spawn: "Chisinau", spawnElev: 85, flag: "/flags/europe/md-chisinau.png", registered: 46, inside: 9, farOutliers: 0, seats: 0, peak: [47.05897, 28.88856, 122], lake: [47.04733, 28.81646, "Lacul nr. 4 (Traktornîi) label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 188, routes: 126, spawnTol: 21, minRoadKm: 291, streets: 30 },
  { D: MDC6_TRUE_SIZE, slug: 'cimislia', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Cimişlia", spawn: "Cimişlia", spawnElev: 20, flag: "/flags/europe/md-cimislia.png", registered: 46, inside: 45, farOutliers: 0, seats: 0, peak: [46.68521, 28.60144, 221], lake: [46.79487, 28.92849, "Lacul de acumulare „Țipala” label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 75, routes: 47, spawnTol: 21, minRoadKm: 337, streets: 25 },
  { D: MDC7_TRUE_SIZE, slug: 'comrat', iso: 'MD', country: "Moldova", kind: "region", captype: "Regional capital", name: "Comrat", spawn: "Comrat", spawnElev: 20, flag: null, registered: 37, inside: 25, farOutliers: 0, seats: 0, peak: [45.81026, 28.43248, 177], lake: [46.13337, 28.62212, "Lacul Congaz label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 89, routes: 45, spawnTol: 21, minRoadKm: 332, streets: 21 },
  { D: MDC8_TRUE_SIZE, slug: 'criuleni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Criuleni", spawn: "Criuleni", spawnElev: 20, flag: "/flags/europe/md-criuleni.png", registered: 41, inside: 41, farOutliers: 0, seats: 0, peak: [47.11829, 28.82709, 180], lake: [47.03447, 29.12217, "Iazul „Cimișeni” label"], airport: "MD-0002", runway: 1477, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 59, spawnTol: 21, minRoadKm: 309, streets: 22 },
  { D: MDCM_TRUE_SIZE, slug: 'calarasi-moldova', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Călărași", spawn: "Călăraşi", spawnElev: 20, flag: null, registered: 48, inside: 46, farOutliers: 0, seats: 0, peak: [47.37669, 28.38833, 105], lake: [47.32358, 28.23531, "Iazul Hîrjăuca label"], airport: "MD-0004", runway: 763, airports: 1, stations: 1, passenger: 1, railKm: 49, routes: 51, spawnTol: 21, minRoadKm: 235, streets: 30 },
  { D: MDD_TRUE_SIZE, slug: 'donduseni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Donduseni", spawn: "Donduşeni", spawnElev: 20, flag: "/flags/europe/md-donduseni.png", registered: 40, inside: 39, farOutliers: 0, seats: 0, peak: [48.23825, 27.95391, 232], lake: [48.24379, 27.5892, "Piscină cumulativă label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 50, routes: 38, spawnTol: 21, minRoadKm: 234, streets: 20 },
  { D: MDD2_TRUE_SIZE, slug: 'drochia', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Drochia", spawn: "Drochia", spawnElev: 20, flag: "/flags/europe/md-drochia.png", registered: 39, inside: 35, farOutliers: 0, seats: 0, peak: [48.02205, 28.01228, 105], lake: [47.94686, 27.81242, "Drochia reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 43, routes: 33, spawnTol: 21, minRoadKm: 191, streets: 17 },
  { D: MDE_TRUE_SIZE, slug: 'edinet', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Edineţ", spawn: "Edineţ", spawnElev: 20, flag: "/flags/europe/md-edinet.png", registered: 45, inside: 43, farOutliers: 0, seats: 0, peak: [48.13211, 27.07015, 199], lake: [48.17711, 27.32737, "Lacul Berchino label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 47, routes: 59, spawnTol: 21, minRoadKm: 280, streets: 27 },
  { D: MDF_TRUE_SIZE, slug: 'floresti', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Floreşti", spawn: "Floreşti", spawnElev: 20, flag: "/flags/europe/md-floresti.png", registered: 74, inside: 49, farOutliers: 0, seats: 0, peak: [47.76773, 28.31224, 105], lake: [47.93983, 28.44297, "Iazul Coșernița label"], airport: "LUBM", runway: 2510, airports: 1, stations: 1, passenger: 1, railKm: 58, routes: 41, spawnTol: 21, minRoadKm: 211, streets: 14 },
  { D: MDF2_TRUE_SIZE, slug: 'falesti', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Făleşti", spawn: "Fălești", spawnElev: 20, flag: "/flags/europe/md-falesti.png", registered: 85, inside: 83, farOutliers: 0, seats: 0, peak: [47.49234, 27.96125, 291], lake: [47.73316, 27.87295, "Lacul Vînătorilor și pescarilor label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 131, routes: 54, spawnTol: 21, minRoadKm: 342, streets: 24 },
  { D: MDG_TRUE_SIZE, slug: 'glodeni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Glodeni", spawn: "Glodeni", spawnElev: 20, flag: "/flags/europe/md-glodeni.png", registered: 37, inside: 36, farOutliers: 0, seats: 0, peak: [47.72697, 27.7357, 105], lake: [47.79739, 27.82352, "Lacul Strâmba label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 27, routes: 28, spawnTol: 21, minRoadKm: 185, streets: 20 },
  { D: MDG2_TRUE_SIZE, slug: 'grigoriopol', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Grigoriopol", spawn: "Hryhoriopol", spawnElev: 20, flag: null, registered: 26, inside: 22, farOutliers: 0, seats: 0, peak: [47.2453, 29.55387, 166], lake: [47.06413, 29.30008, "Hryhoriopol reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 158, streets: 8 },
  { D: MDH_TRUE_SIZE, slug: 'hincesti', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Hîncesti", spawn: "Hînceşti", spawnElev: 20, flag: "/flags/europe/md-hincesti.png", registered: 69, inside: 58, farOutliers: 0, seats: 0, peak: [47.01228, 28.4928, 212], lake: [46.6948, 28.30838, "Lacul de acumulare „Mingir” label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 54, spawnTol: 21, minRoadKm: 287, streets: 22 },
  { D: MDI_TRUE_SIZE, slug: 'ialoveni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Ialoveni", spawn: "Ialoveni", spawnElev: 20, flag: "/flags/europe/md-ialoveni.png", registered: 36, inside: 23, farOutliers: 0, seats: 0, peak: [47.03132, 28.55974, 171], lake: [47.00781, 28.66782, "Lacul de acumulare „Nimoreni” label"], airport: "MD-0003", runway: 683, airports: 1, stations: 0, passenger: 0, railKm: 50, routes: 79, spawnTol: 21, minRoadKm: 284, streets: 30 },
  { D: MDL_TRUE_SIZE, slug: 'leova', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Leova", spawn: "Leova", spawnElev: 20, flag: "/flags/europe/md-leova.png", registered: 44, inside: 43, farOutliers: 0, seats: 0, peak: [46.44669, 28.44688, 154], lake: [46.48932, 28.39541, "Sărata Nouă label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 31, routes: 34, spawnTol: 21, minRoadKm: 194, streets: 11 },
  { D: MDN_TRUE_SIZE, slug: 'nisporeni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Nisporeni", spawn: "Nisporeni", spawnElev: 20, flag: "/flags/europe/md-nisporeni.png", registered: 41, inside: 41, farOutliers: 0, seats: 0, peak: [47.24075, 28.06805, 322], lake: [47.14711, 27.98795, "Iazul Brătuleni label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 51, spawnTol: 21, minRoadKm: 254, streets: 25 },
  { D: MDO_TRUE_SIZE, slug: 'ocnita', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Ocniţa", spawn: "Ocniţa", spawnElev: 20, flag: "/flags/europe/md-ocnita.png", registered: 35, inside: 32, farOutliers: 0, seats: 0, peak: [48.37202, 27.68724, 105], lake: [48.38799, 27.76747, "Лесник label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 118, routes: 33, spawnTol: 21, minRoadKm: 193, streets: 13 },
  { D: MDO2_TRUE_SIZE, slug: 'orhei', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Orhei", spawn: "Orhei", spawnElev: 20, flag: "/flags/europe/md-orhei.png", registered: 73, inside: 68, farOutliers: 0, seats: 0, peak: [47.52873, 28.74122, 105], lake: [47.26567, 28.86312, "lacu Roșu label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 51, spawnTol: 21, minRoadKm: 289, streets: 29 },
  { D: MDR_TRUE_SIZE, slug: 'rezina', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Rezina", spawn: "Rîbniţa", spawnElev: 20, flag: null, registered: 46, inside: 37, farOutliers: 0, seats: 0, peak: [47.5999, 29.14282, 105], lake: [47.73717, 29.1971, "Гершуновский пруд label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 93, routes: 43, spawnTol: 21, minRoadKm: 266, streets: 30 },
  { D: MDR2_TRUE_SIZE, slug: 'rezina-2', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Rezina", spawn: "Rezina", spawnElev: 20, flag: "/flags/europe/md-rezina-2.png", registered: 50, inside: 48, farOutliers: 0, seats: 0, peak: [47.6962, 28.78479, 105], lake: [47.77327, 28.98844, "Вячик label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 38, routes: 39, spawnTol: 21, minRoadKm: 210, streets: 30 },
  { D: MDR3_TRUE_SIZE, slug: 'riscani', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Rîşcani", spawn: "Rîşcani", spawnElev: 20, flag: "/flags/europe/md-riscani.png", registered: 67, inside: 63, farOutliers: 0, seats: 0, peak: [47.80831, 27.34332, 105], lake: [48.03829, 27.56669, "Rîşcani reservoir label (no named lake in OSM extract, honest)"], airport: "BZY", runway: 2210, airports: 1, stations: 0, passenger: 0, railKm: 19, routes: 61, spawnTol: 21, minRoadKm: 317, streets: 15 },
  { D: MDS_TRUE_SIZE, slug: 'soroca', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Soroca", spawn: "Soroca", spawnElev: 20, flag: "/flags/europe/md-soroca.png", registered: 55, inside: 53, farOutliers: 0, seats: 0, peak: [48.22337, 28.03192, 226], lake: [48.06659, 28.28489, "Soroca reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 46, spawnTol: 21, minRoadKm: 273, streets: 26 },
  { D: MDS2_TRUE_SIZE, slug: 'straseni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Străşeni", spawn: "Strășeni", spawnElev: 20, flag: "/flags/europe/md-straseni.png", registered: 39, inside: 35, farOutliers: 0, seats: 0, peak: [47.09647, 28.83248, 227], lake: [47.23513, 28.70757, "Lacul Romănești label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 48, routes: 55, spawnTol: 21, minRoadKm: 301, streets: 18 },
  { D: MDSN_TRUE_SIZE, slug: 'stinga-nistrului', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Stîngă Nistrului", spawn: "Lunga", spawnElev: 20, flag: null, registered: 33, inside: 33, farOutliers: 0, seats: 1, peak: [47.39356, 29.14237, 105], lake: [47.15302, 29.18722, "Lunga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 193, streets: 29 },
  { D: MDS3_TRUE_SIZE, slug: 'singerei', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Sîngerei", spawn: "Sîngerei", spawnElev: 20, flag: "/flags/europe/md-singerei.png", registered: 70, inside: 68, farOutliers: 0, seats: 0, peak: [47.80517, 28.18896, 105], lake: [47.49239, 28.17573, "Lacul de acumulare „Ghiliceni” label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 28, routes: 50, spawnTol: 21, minRoadKm: 280, streets: 10 },
  { D: MDT_TRUE_SIZE, slug: 'taraclia', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Taraclia", spawn: "Taraclia", spawnElev: 20, flag: "/flags/europe/md-taraclia.png", registered: 29, inside: 26, farOutliers: 0, seats: 0, peak: [46.02146, 28.86247, 105], lake: [45.96792, 28.59969, "Lacul Taraclia label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 41, routes: 32, spawnTol: 21, minRoadKm: 190, streets: 18 },
  { D: MDT2_TRUE_SIZE, slug: 'telenesti', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Teleneşti", spawn: "Teleneşti", spawnElev: 20, flag: "/flags/europe/md-telenesti.png", registered: 56, inside: 50, farOutliers: 2, seats: 0, peak: [47.63095, 28.47432, 105], lake: [47.54967, 28.46206, "Lacul de acumulare „Verejeni” label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 220, streets: 22 },
  { D: MDT3_TRUE_SIZE, slug: 'transnistria', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Transnistria", spawn: "Bol'shoy Fontan", spawnElev: 20, flag: "/flags/europe/md-transnistria.png", registered: 5, inside: 3, farOutliers: 0, seats: 0, peak: [47.26015, 29.14057, 105], lake: [47.17111, 29.18722, "Bol'shoy Fontan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 17, streets: 7 },
  { D: MDU_TRUE_SIZE, slug: 'ungheni', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Ungheni", spawn: "Ungheni", spawnElev: 20, flag: "/flags/europe/md-ungheni.png", registered: 77, inside: 76, farOutliers: 0, seats: 0, peak: [47.34825, 28.1171, 306], lake: [47.26722, 27.79446, "Lacul de acumulare „Zagarancea” label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 192, routes: 65, spawnTol: 21, minRoadKm: 347, streets: 19 },
  { D: MDS4_TRUE_SIZE, slug: 'soldanesti', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Şoldăneşti", spawn: "Şoldăneşti", spawnElev: 20, flag: "/flags/europe/md-soldanesti.png", registered: 31, inside: 28, farOutliers: 0, seats: 0, peak: [47.85501, 28.59631, 105], lake: [47.8885, 28.80445, "Iazu lu' Pechea Roma label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 59, routes: 25, spawnTol: 21, minRoadKm: 154, streets: 19 },
  { D: MDSV_TRUE_SIZE, slug: 'stefan-voda', iso: 'MD', country: "Moldova", kind: "district", captype: "District seat", name: "Ștefan Vodă", spawn: "Ştefan Vodă", spawnElev: 20, flag: "/flags/europe/md-stefan-voda.png", registered: 34, inside: 31, farOutliers: 0, seats: 0, peak: [46.49194, 29.9304, 105], lake: [46.63785, 29.7364, "Lacul putred label"], airport: "MD-0007", runway: 872, airports: 1, stations: 1, passenger: 1, railKm: 0, routes: 37, spawnTol: 21, minRoadKm: 271, streets: 12 },
  { D: ROA_TRUE_SIZE, slug: 'alba', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Alba", spawn: "Alba Iulia", spawnElev: 20, flag: "/flags/europe/ro-alba.png", registered: 872, inside: 864, farOutliers: 0, seats: 72, peak: [45.54969, 23.53671, 1598], lake: [46.00627, 23.55749, "Sebeș label"], airport: "RO-0026", runway: 327, airports: 1, stations: 8, passenger: 8, railKm: 632, routes: 205, spawnTol: 21, minRoadKm: 1675, streets: 30 },
  { D: ROA2_TRUE_SIZE, slug: 'arad', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Arad", spawn: "Arad", spawnElev: 20, flag: null, registered: 306, inside: 297, farOutliers: 0, seats: 76, peak: [46.36338, 22.7096, 1057], lake: [45.91227, 21.68666, "Repaș label"], airport: "ARW", runway: 2000, airports: 2, stations: 8, passenger: 8, railKm: 1003, routes: 241, spawnTol: 21, minRoadKm: 1957, streets: 30 },
  { D: ROA3_TRUE_SIZE, slug: 'arges', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Arges", spawn: "Piteşti", spawnElev: 20, flag: null, registered: 847, inside: 815, farOutliers: 0, seats: 97, peak: [45.5625, 24.73667, 1908], lake: [45.39, 24.63, "Lake Vidraru label"], airport: "RO-0025", runway: 925, airports: 2, stations: 8, passenger: 8, railKm: 413, routes: 312, spawnTol: 21, minRoadKm: 2144, streets: 30 },
  { D: ROB_TRUE_SIZE, slug: 'bacau', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Bacau", spawn: "Bacău", spawnElev: 20, flag: null, registered: 787, inside: 766, farOutliers: 0, seats: 90, peak: [46.63839, 26.1577, 1248], lake: [46.25049, 27.12895, "Lacul Berești label"], airport: "BCM", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 590, routes: 255, spawnTol: 21, minRoadKm: 1878, streets: 30 },
  { D: ROB2_TRUE_SIZE, slug: 'bihor', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Bihor", spawn: "Oradea", spawnElev: 126, flag: "/flags/europe/ro-bihor.png", registered: 514, inside: 506, farOutliers: 0, seats: 93, peak: [46.44084, 22.68889, 1387], lake: [46.72144, 22.3614, "Baltă label"], airport: "OMR", runway: 2520, airports: 3, stations: 8, passenger: 8, railKm: 777, routes: 358, spawnTol: 21, minRoadKm: 2373, streets: 30 },
  { D: ROBN_TRUE_SIZE, slug: 'bistrita-nasaud', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Bistrita-Nasaud", spawn: "Bistriţa", spawnElev: 20, flag: null, registered: 300, inside: 294, farOutliers: 0, seats: 56, peak: [47.52097, 24.89588, 1666], lake: [46.91857, 24.44477, "Acumularea Piscicolă Budurleni label"], airport: "LRBN", runway: 779, airports: 1, stations: 8, passenger: 8, railKm: 465, routes: 119, spawnTol: 21, minRoadKm: 1116, streets: 30 },
  { D: ROB3_TRUE_SIZE, slug: 'botosani', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Botosani", spawn: "Botoşani", spawnElev: 20, flag: null, registered: 455, inside: 454, farOutliers: 0, seats: 76, peak: [47.50391, 27.18182, 447], lake: [47.85, 27.23, "Stanca-Costesti Reservoir label"], airport: "RO-0081", runway: 772, airports: 1, stations: 8, passenger: 8, railKm: 266, routes: 226, spawnTol: 21, minRoadKm: 1717, streets: 30 },
  { D: ROB4_TRUE_SIZE, slug: 'braila', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Braila", spawn: "Brăila", spawnElev: 20, flag: null, registered: 192, inside: 187, farOutliers: 0, seats: 42, peak: [45.25434, 27.45701, 13], lake: [45.21525, 27.84727, "Lacul Sărat label"], airport: "LR79", runway: 1000, airports: 2, stations: 8, passenger: 8, railKm: 542, routes: 100, spawnTol: 21, minRoadKm: 966, streets: 30 },
  { D: ROB5_TRUE_SIZE, slug: 'brasov', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Brasov", spawn: "Braşov", spawnElev: 20, flag: "/flags/europe/ro-brasov.png", registered: 208, inside: 202, farOutliers: 0, seats: 52, peak: [45.59956, 24.73617, 1908], lake: [45.76059, 25.47597, "Dumbrăvița label"], airport: "GHV", runway: 2820, airports: 7, stations: 8, passenger: 8, railKm: 683, routes: 219, spawnTol: 21, minRoadKm: 1458, streets: 30 },
  { D: ROB6_TRUE_SIZE, slug: 'bucharest', iso: 'RO', country: "Romania", kind: "city", captype: "Capital", name: "Bucharest", spawn: "Bucharest", spawnElev: 82, flag: "/flags/europe/ro-bucharest.png", registered: 41, inside: 37, farOutliers: 0, seats: 0, peak: [44.41882, 26.09301, 21], lake: [44.45299, 26.02447, "Dâmbovița label"], airport: "OTP", runway: 3500, airports: 2, stations: 8, passenger: 8, railKm: 656, routes: 389, spawnTol: 21, minRoadKm: 741, streets: 30 },
  { D: ROB7_TRUE_SIZE, slug: 'buzau', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Buzau", spawn: "Buzău", spawnElev: 20, flag: null, registered: 792, inside: 782, farOutliers: 0, seats: 84, peak: [45.60275, 26.41689, 1329], lake: [45.50501, 26.22736, "Lacul Siriu label"], airport: "LR82", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 557, routes: 235, spawnTol: 21, minRoadKm: 1696, streets: 30 },
  { D: ROC_TRUE_SIZE, slug: 'calarasi', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Calarasi", spawn: "Călăraşi", spawnElev: 20, flag: null, registered: 241, inside: 227, farOutliers: 0, seats: 52, peak: [44.4259, 26.98346, 105], lake: [44.27437, 26.8772, "Acumularea Iezerul Mostiștei label"], airport: "LR80", runway: 2500, airports: 3, stations: 8, passenger: 8, railKm: 408, routes: 81, spawnTol: 21, minRoadKm: 1077, streets: 14 },
  { D: ROCS_TRUE_SIZE, slug: 'caras-severin', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Caras-Severin", spawn: "Reşiţa", spawnElev: 20, flag: "/flags/europe/ro-caras-severin.png", registered: 401, inside: 385, farOutliers: 0, seats: 74, peak: [45.23199, 22.64723, 1672], lake: [45.2122, 21.74706, "Lacul Mic label"], airport: "CSB", runway: 2000, airports: 1, stations: 8, passenger: 8, railKm: 520, routes: 142, spawnTol: 21, minRoadKm: 1400, streets: 30 },
  { D: ROC2_TRUE_SIZE, slug: 'cluj', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Cluj", spawn: "Cluj-Napoca", spawnElev: 20, flag: null, registered: 541, inside: 511, farOutliers: 0, seats: 74, peak: [46.75919, 22.79391, 1377], lake: [46.77625, 22.7082, "Lacul de acumulare Floroiu label"], airport: "CLJ", runway: 2040, airports: 5, stations: 8, passenger: 8, railKm: 691, routes: 300, spawnTol: 21, minRoadKm: 2210, streets: 30 },
  { D: ROC3_TRUE_SIZE, slug: 'constanta', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Constanta", spawn: "Constanţa", spawnElev: 3, flag: "/flags/europe/ro-constanta.png", registered: 256, inside: 255, farOutliers: 0, seats: 69, peak: [44.72022, 28.34099, 190], lake: [44.57, 28.85, "Lake Sinoe label"], airport: "CND", runway: 3500, airports: 4, stations: 8, passenger: 8, railKm: 810, routes: 265, spawnTol: 23, minRoadKm: 1928, streets: 30 },
  { D: ROC4_TRUE_SIZE, slug: 'covasna', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Covasna", spawn: "Sfântu Gheorghe", spawnElev: 20, flag: "/flags/europe/ro-covasna.png", registered: 165, inside: 156, farOutliers: 0, seats: 43, peak: [45.82334, 26.37581, 1333], lake: [45.83052, 25.95791, "Lacul Reci label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 224, routes: 92, spawnTol: 21, minRoadKm: 694, streets: 30 },
  { D: ROD_TRUE_SIZE, slug: 'dolj', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Dolj", spawn: "Craiova", spawnElev: 20, flag: null, registered: 513, inside: 502, farOutliers: 0, seats: 107, peak: [44.01497, 23.60199, 118], lake: [43.87184, 23.58084, "Bistreț label"], airport: "CRA", runway: 2500, airports: 5, stations: 8, passenger: 8, railKm: 593, routes: 267, spawnTol: 21, minRoadKm: 2081, streets: 30 },
  { D: ROD2_TRUE_SIZE, slug: 'dambovita', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Dâmbovita", spawn: "Târgovişte", spawnElev: 20, flag: null, registered: 501, inside: 484, farOutliers: 0, seats: 82, peak: [45.43204, 25.42083, 1684], lake: [44.96565, 25.66156, "Cricov label"], airport: "RO-0032", runway: 2122, airports: 2, stations: 8, passenger: 8, railKm: 375, routes: 207, spawnTol: 36, minRoadKm: 1490, streets: 30 },
  { D: ROG_TRUE_SIZE, slug: 'galati', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Galati", spawn: "Galaţi", spawnElev: 20, flag: null, registered: 255, inside: 235, farOutliers: 0, seats: 63, peak: [45.88265, 27.84503, 166], lake: [45.46572, 28.07547, "Lacul Brateș label"], airport: "RO-0080", runway: 733, airports: 1, stations: 8, passenger: 8, railKm: 926, routes: 189, spawnTol: 21, minRoadKm: 1109, streets: 30 },
  { D: ROG2_TRUE_SIZE, slug: 'giurgiu', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Giurgiu", spawn: "Giurgiu", spawnElev: 20, flag: "/flags/europe/ro-giurgiu.png", registered: 242, inside: 224, farOutliers: 0, seats: 49, peak: [44.19524, 25.97995, 105], lake: [44.34485, 25.89338, "Mihăilești label"], airport: "RO-0047", runway: 663, airports: 4, stations: 8, passenger: 8, railKm: 238, routes: 121, spawnTol: 21, minRoadKm: 1102, streets: 30 },
  { D: ROG3_TRUE_SIZE, slug: 'gorj', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Gorj", spawn: "Târgu Jiu", spawnElev: 20, flag: null, registered: 634, inside: 602, farOutliers: 0, seats: 67, peak: [44.62315, 23.6582, 1774], lake: [44.70664, 23.50195, "Râul Gilort label"], airport: "RO-0045", runway: 613, airports: 1, stations: 8, passenger: 8, railKm: 435, routes: 183, spawnTol: 21, minRoadKm: 1615, streets: 30 },
  { D: ROH_TRUE_SIZE, slug: 'harghita', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Harghita", spawn: "Miercurea-Ciuc", spawnElev: 20, flag: "/flags/europe/ro-harghita.png", registered: 346, inside: 336, farOutliers: 0, seats: 61, peak: [46.55183, 25.15628, 1351], lake: [46.47676, 25.40924, "Lacul Zetea label"], airport: "RO-0067", runway: 1623, airports: 6, stations: 8, passenger: 8, railKm: 333, routes: 121, spawnTol: 21, minRoadKm: 1086, streets: 30 },
  { D: ROH2_TRUE_SIZE, slug: 'hunedoara', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Hunedoara", spawn: "Deva", spawnElev: 20, flag: null, registered: 695, inside: 687, farOutliers: 0, seats: 59, peak: [45.34016, 23.53931, 1889], lake: [45.36678, 23.28839, "Lacul Verde label"], airport: "RO-0007", runway: 700, airports: 1, stations: 8, passenger: 8, railKm: 732, routes: 323, spawnTol: 21, minRoadKm: 2153, streets: 29 },
  { D: ROI_TRUE_SIZE, slug: 'ialomita', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Ialomita", spawn: "Slobozia", spawnElev: 20, flag: "/flags/europe/ro-ialomita.png", registered: 196, inside: 184, farOutliers: 0, seats: 63, peak: [44.68962, 27.93, 22], lake: [44.67549, 27.57984, "Lacul Strachina label"], airport: "RO-0014", runway: 2470, airports: 1, stations: 8, passenger: 8, railKm: 365, routes: 96, spawnTol: 21, minRoadKm: 850, streets: 20 },
  { D: ROI2_TRUE_SIZE, slug: 'iasi', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Iasi", spawn: "Iaşi", spawnElev: 20, flag: null, registered: 515, inside: 494, farOutliers: 0, seats: 95, peak: [47.43534, 26.75362, 414], lake: [47.36251, 27.35171, "Eleșteele Jijiei și Miletinului label"], airport: "IAS", runway: 2400, airports: 2, stations: 8, passenger: 8, railKm: 828, routes: 275, spawnTol: 21, minRoadKm: 1903, streets: 30 },
  { D: ROI3_TRUE_SIZE, slug: 'ilfov', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Ilfov", spawn: "Buftea", spawnElev: 20, flag: null, registered: 183, inside: 160, farOutliers: 0, seats: 35, peak: [44.62028, 26.25635, 21], lake: [44.71517, 26.03993, "Lacul Mănăstirii label"], airport: "LRCN", runway: 1000, airports: 3, stations: 8, passenger: 8, railKm: 691, routes: 172, spawnTol: 21, minRoadKm: 979, streets: 21 },
  { D: ROM_TRUE_SIZE, slug: 'maramures', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Maramures", spawn: "Baia Mare", spawnElev: 20, flag: "/flags/europe/ro-maramures.png", registered: 341, inside: 333, farOutliers: 0, seats: 71, peak: [47.597, 24.633, 1727], lake: [47.47573, 23.20501, "Balta Arinis label"], airport: "BAY", runway: 2150, airports: 5, stations: 8, passenger: 8, railKm: 462, routes: 149, spawnTol: 21, minRoadKm: 1294, streets: 30 },
  { D: ROM2_TRUE_SIZE, slug: 'mehedinti', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Mehedinti", spawn: "Cerneți", spawnElev: 20, flag: null, registered: 445, inside: 425, farOutliers: 0, seats: 59, peak: [44.56443, 23.37218, 1100], lake: [44.51463, 23.10449, "Lacul Dumbrava de Sus label"], airport: "RO-0023", runway: 1500, airports: 1, stations: 8, passenger: 8, railKm: 207, routes: 174, spawnTol: 21, minRoadKm: 1472, streets: 24 },
  { D: ROM3_TRUE_SIZE, slug: 'mures', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Mures", spawn: "Târgu Mureş", spawnElev: 20, flag: null, registered: 580, inside: 557, farOutliers: 0, seats: 97, peak: [46.68365, 25.228, 1332], lake: [46.67978, 24.58043, "Ferma Piscicolă Glodeni label"], airport: "TGM", runway: 2000, airports: 4, stations: 8, passenger: 8, railKm: 658, routes: 270, spawnTol: 21, minRoadKm: 1735, streets: 30 },
  { D: RON_TRUE_SIZE, slug: 'neamt', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Neamt", spawn: "Piatra Neamţ", spawnElev: 20, flag: null, registered: 526, inside: 496, farOutliers: 0, seats: 77, peak: [47.02075, 27.03591, 1430], lake: [46.93, 26.08, "Lake Bicaz label"], airport: "RO-0001", runway: 899, airports: 4, stations: 8, passenger: 8, railKm: 274, routes: 206, spawnTol: 21, minRoadKm: 1420, streets: 30 },
  { D: ROO_TRUE_SIZE, slug: 'olt', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Olt", spawn: "Slatina", spawnElev: 20, flag: null, registered: 507, inside: 476, farOutliers: 0, seats: 105, peak: [44.72178, 24.68708, 189], lake: [44.05351, 24.26067, "Acumularea Redea label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 425, routes: 179, spawnTol: 21, minRoadKm: 1657, streets: 30 },
  { D: ROP_TRUE_SIZE, slug: 'prahova', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Prahova", spawn: "Ploieşti", spawnElev: 20, flag: null, registered: 555, inside: 541, farOutliers: 0, seats: 94, peak: [45.446, 25.457, 1879], lake: [45.33822, 25.98324, "Lacul Măneciu label"], airport: "LRPV", runway: 790, airports: 5, stations: 8, passenger: 8, railKm: 1011, routes: 306, spawnTol: 21, minRoadKm: 1774, streets: 30 },
  { D: ROS_TRUE_SIZE, slug: 'salaj', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Salaj", spawn: "Zalău", spawnElev: 20, flag: null, registered: 316, inside: 300, farOutliers: 0, seats: 58, peak: [47.22914, 23.71876, 747], lake: [47.18254, 22.91459, "Lacul Vârșolț label"], airport: "RO-0031", runway: 271, airports: 1, stations: 8, passenger: 8, railKm: 291, routes: 159, spawnTol: 21, minRoadKm: 1353, streets: 20 },
  { D: ROSM_TRUE_SIZE, slug: 'satu-mare', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Satu Mare", spawn: "Satu Mare", spawnElev: 20, flag: "/flags/europe/ro-satu-mare.png", registered: 255, inside: 247, farOutliers: 0, seats: 59, peak: [47.7959, 23.55605, 900], lake: [47.8945, 23.29756, "Lacul Călinești label"], airport: "SUJ", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 393, routes: 162, spawnTol: 21, minRoadKm: 1316, streets: 30 },
  { D: ROS2_TRUE_SIZE, slug: 'sibiu', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Sibiu", spawn: "Sibiu", spawnElev: 20, flag: null, registered: 267, inside: 261, farOutliers: 0, seats: 62, peak: [45.99589, 24.81907, 1901], lake: [45.7965, 24.64268, "Acumularea Arpaș label"], airport: "SBZ", runway: 2630, airports: 3, stations: 8, passenger: 8, railKm: 526, routes: 183, spawnTol: 21, minRoadKm: 1331, streets: 30 },
  { D: ROS3_TRUE_SIZE, slug: 'suceava', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Suceava", spawn: "Suceava", spawnElev: 20, flag: null, registered: 576, inside: 552, farOutliers: 0, seats: 110, peak: [47.12505, 25.18558, 1575], lake: [47.70526, 26.23232, "Iaz Lipoveni label"], airport: "SCV", runway: 2460, airports: 3, stations: 8, passenger: 8, railKm: 749, routes: 259, spawnTol: 21, minRoadKm: 2159, streets: 30 },
  { D: ROT_TRUE_SIZE, slug: 'teleorman', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Teleorman", spawn: "Alexandria", spawnElev: 20, flag: null, registered: 316, inside: 309, farOutliers: 0, seats: 89, peak: [43.77813, 24.82913, 12], lake: [43.74426, 25.1969, "Lacul Suhaia label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 419, routes: 96, spawnTol: 21, minRoadKm: 1226, streets: 9 },
  { D: ROT2_TRUE_SIZE, slug: 'timis', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Timis", spawn: "Timişoara", spawnElev: 20, flag: null, registered: 378, inside: 372, farOutliers: 0, seats: 97, peak: [45.66236, 22.32187, 1036], lake: [45.69244, 21.04367, "Canalul Bega label"], airport: "TSR", runway: 3500, airports: 6, stations: 8, passenger: 8, railKm: 1185, routes: 342, spawnTol: 21, minRoadKm: 2529, streets: 30 },
  { D: ROT3_TRUE_SIZE, slug: 'tulcea', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Tulcea", spawn: "Tulcea", spawnElev: 3, flag: null, registered: 188, inside: 179, farOutliers: 0, seats: 49, peak: [45.21242, 28.11157, 350], lake: [44.78, 28.92, "Lake Razelm label"], airport: "TCE", runway: 2060, airports: 3, stations: 8, passenger: 8, railKm: 186, routes: 90, spawnTol: 23, minRoadKm: 984, streets: 30 },
  { D: ROV_TRUE_SIZE, slug: 'vaslui', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Vaslui", spawn: "Vaslui", spawnElev: 20, flag: null, registered: 570, inside: 530, farOutliers: 0, seats: 81, peak: [46.84905, 27.22208, 364], lake: [46.58599, 27.8439, "Acumularea Miriești label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 386, routes: 196, spawnTol: 21, minRoadKm: 1466, streets: 22 },
  { D: ROV2_TRUE_SIZE, slug: 'vrancea', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Vrancea", spawn: "Focșani", spawnElev: 20, flag: null, registered: 479, inside: 460, farOutliers: 0, seats: 68, peak: [45.75751, 26.44402, 1291], lake: [45.98407, 27.23699, "Siret label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 343, routes: 184, spawnTol: 21, minRoadKm: 1324, streets: 30 },
  { D: ROV3_TRUE_SIZE, slug: 'valcea', iso: 'RO', country: "Romania", kind: "county", captype: "County seat", name: "Vâlcea", spawn: "Râmnicu Vâlcea", spawnElev: 20, flag: null, registered: 948, inside: 930, farOutliers: 0, seats: 80, peak: [45.49054, 23.92173, 1734], lake: [45.4322, 23.73293, "Lacul Vidra label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 401, routes: 342, spawnTol: 21, minRoadKm: 1832, streets: 30 },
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
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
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

// Master World ENTER: Europe GR/BG/RO/MD/MT.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["GR", 14, 15558, 1], ["BG", 28, 7239, 18], ["RO", 42, 18245, 12], ["MD", 40, 1816, 34], ["MT", 68, 287, 64]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && c.registerCount === total,
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
for (const [iso, n] of [['IS', 9], ['IE', 34], ['NO', 21], ['SE', 21],
  ['FI', 18], ['DK', 5], ['FO', 1], ['AX', 11], ['GB', 232],
  ['IM', 1], ['JE', 1], ['GG', 1], ['GI', 1], ['DE', 16],
  ['NL', 15], ['BE', 11], ['LU', 3], ['FR', 101], ['MC', 1],
  ['AD', 7], ['ES', 52], ['PT', 20], ['IT', 110], ['CH', 26],
  ['AT', 9], ['LI', 11], ['SM', 9], ['VA', 1], ['PL', 16],
  ['CZ', 14], ['SK', 8], ['HU', 43], ['SI', 193],
  ['HR', 21], ['BA', 18], ['RS', 25], ['ME', 21],
  ['AL', 12], ['MK', 84]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const gr = europe.countries.find((x) => x.iso2 === 'GR');
  ok(gr.admin1.length === 14, 'Greece 14 layer units exact');
  ok(gr.admin1.find((a) => a.slug === 'attiki').route === '/attiki'
    && gr.admin1.find((a) => a.slug === 'attiki').spawn === 'Athens',
    'Athens ENTER spawn');
  ok(gr.admin1.find((a) => a.slug === 'ayion-oros').spawn === 'Karyes',
    'Mount Athos Karyes spawn');
  const bg = europe.countries.find((x) => x.iso2 === 'BG');
  ok(bg.admin1.length === 28, 'Bulgaria 28 provinces exact');
  ok(bg.admin1.find((a) => a.slug === 'grad-sofiya').spawn === 'Sofia'
    && bg.admin1.find((a) => a.slug === 'sofia').spawn === 'Bozhurishte',
    'Sofia spawn + Sofia province Bozhurishte inside spawn named');
  ok(bg.admin1.find((a) => a.slug === 'montana').route === '/montana-bulgaria'
    && bg.admin1.find((a) => a.slug === 'ruse').route === '/ruse-bulgaria',
    'montana/ruse layer slugs, bulgaria routes (collisions named)');
  const ro = europe.countries.find((x) => x.iso2 === 'RO');
  ok(ro.admin1.length === 42, 'Romania 42 units exact');
  ok(ro.admin1.find((a) => a.slug === 'bucharest').spawn === 'Bucharest'
    && ro.admin1.find((a) => a.slug === 'ilfov').spawn === 'Buftea',
    'Bucharest spawn + Ilfov Buftea seat');
  const md = europe.countries.find((x) => x.iso2 === 'MD');
  ok(md.admin1.length === 40, 'Moldova 40 layer units exact');
  ok(md.admin1.find((a) => a.slug === 'chisinau').spawn === 'Chisinau'
    && md.admin1.find((a) => a.slug === 'calarasi').route === '/calarasi-moldova',
    'Chisinau register name + calarasi-moldova route named');
  ok(md.admin1.find((a) => a.slug === 'rezina').spawn === 'Rîbniţa'
    && md.admin1.find((a) => a.slug === 'rezina-2').spawn === 'Rezina',
    'duplicate Rezina: east Ribnita outline, west Rezina district');
  const mt = europe.countries.find((x) => x.iso2 === 'MT');
  ok(mt.admin1.length === 68, 'Malta 68 local councils exact');
  ok(mt.admin1.find((a) => a.slug === 'valletta').spawn === 'Valletta'
    && mt.admin1.find((a) => a.slug === 'pembroke').route === '/pembroke-malta',
    'Valletta spawn + pembroke-malta route named');
  ok(!europe.countries.some((x) => x.iso2 === 'CY'),
    'Cyprus not in europe layer (Asia batch, named)');
}
for (const [iso, lat, lon, route] of [["GR", 37.98376, 23.72784, "/attiki"], ["GR", 40.64072, 22.93493, "/kentriki-makedonia"], ["GR", 35.32787, 25.14341, "/kriti"], ["GR", 39.62441, 19.92016, "/ionioi-nisoi"], ["BG", 42.69751, 23.32415, "/grad-sofiya"], ["BG", 42.15387, 24.75001, "/plovdiv"], ["BG", 43.21912, 27.91024, "/varna"], ["BG", 42.50651, 27.46886, "/burgas"], ["RO", 44.43225, 26.10626, "/bucharest"], ["RO", 46.76667, 23.6, "/cluj"], ["RO", 45.75372, 21.22571, "/timis"], ["RO", 47.16667, 27.6, "/iasi"], ["RO", 44.18073, 28.63432, "/constanta"], ["MD", 47.00902, 28.85938, "/chisinau"], ["MD", 47.76291, 27.92854, "/balti"], ["MD", 46.29488, 28.65713, "/comrat"], ["MT", 35.89968, 14.5148, "/valletta"], ["MT", 35.90942, 14.42566, "/mosta"], ["MT", 36.04473, 14.24118, "/victoria"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Greece', 'gr-anatoliki-makedonia-kai-thraki', '/anatoliki-makedonia-kai-thraki'],
  ['Athens', 'gr-attiki', '/attiki'],
  ['Thessaloniki', 'gr-kentriki-makedonia', '/kentriki-makedonia'],
  ['Crete', 'gr-kriti', '/kriti'],
  ['Bulgaria', 'bg-blagoevgrad', '/blagoevgrad'],
  ['Sofia', 'bg-grad-sofiya', '/grad-sofiya'],
  ['Plovdiv', 'bg-plovdiv', '/plovdiv'],
  ['Varna', 'bg-varna', '/varna'],
  ['Romania', 'ro-alba', '/alba'],
  ['Bucharest', 'ro-bucharest', '/bucharest'],
  ['Cluj', 'ro-cluj', '/cluj'],
  ['Constanta', 'ro-constanta', '/constanta'],
  ['Moldova', 'md-anenii-noi', '/anenii-noi'],
  ['Chisinau', 'md-chisinau', '/chisinau'],
  ['Balti', 'md-balti', '/balti'],
  ['Malta', 'mt-attard', '/attard'],
  ['Valletta', 'mt-valletta', '/valletta'],
  ['Gozo', 'mt-victoria', '/victoria']]) {
  const hit = searchMasterWorld(q, europe.countries).find((r) => r.slug === slug);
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

console.log(`europe-greece-bulgaria-romania-moldova-malta-true-size: ${checks} checks pass`);
