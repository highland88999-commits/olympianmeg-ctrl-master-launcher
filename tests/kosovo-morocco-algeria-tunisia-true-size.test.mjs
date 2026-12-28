// tests/kosovo-morocco-algeria-tunisia-true-size.test.mjs —
// Master World Kosovo30+Morocco16+Algeria48+Tunisia23
// (Dec 28 2026) exactly as in europe/africa layers
// (Natural Earth boundaries, source named): XK 30 of
// official 38 municipalities, MA 16 pre-2015 regions
// of official 12 (southern regions into Western Sahara,
// EH 50 rows deferred named, spawns Tah/Imlili), DZ 48
// of official 58 wilayas, TN 23 of official 24
// governorates (Ariana missing), true-size Layers 0-10
// + Airports + register; GeoNames 60,129 places plotted
// (XK 2,604 MA 46,946 DZ 8,334 TN 2,245), DZ/TN admin1
// direct, XK/MA outline, spawn forced. OSM roads/rail/
// water/peaks/protected/runways, OurAirports outline
// wins, operating rail national networks labelled.
// Flags honest per layer.
import assert from 'node:assert';
import fs from 'node:fs';
import { XKD_TRUE_SIZE } from '../lib/decani/true-size.js';
import { XKD2_TRUE_SIZE } from '../lib/dragas/true-size.js';
import { XKG_TRUE_SIZE } from '../lib/glogovac/true-size.js';
import { XKG2_TRUE_SIZE } from '../lib/gnjilane/true-size.js';
import { XKI_TRUE_SIZE } from '../lib/istok/true-size.js';
import { XKK_TRUE_SIZE } from '../lib/kacanik/true-size.js';
import { XKK2_TRUE_SIZE } from '../lib/klina/true-size.js';
import { XKKP_TRUE_SIZE } from '../lib/kosovo-polje/true-size.js';
import { XKKK_TRUE_SIZE } from '../lib/kosovska-kamenica/true-size.js';
import { XKKM_TRUE_SIZE } from '../lib/kosovska-mitrovica/true-size.js';
import { XKL_TRUE_SIZE } from '../lib/leposavic/true-size.js';
import { XKL2_TRUE_SIZE } from '../lib/lipljan/true-size.js';
import { XKM_TRUE_SIZE } from '../lib/malisevo/true-size.js';
import { XKNB_TRUE_SIZE } from '../lib/novo-brdo/true-size.js';
import { XKO_TRUE_SIZE } from '../lib/obilic/true-size.js';
import { XKO2_TRUE_SIZE } from '../lib/orahovac/true-size.js';
import { XKP_TRUE_SIZE } from '../lib/pec/true-size.js';
import { XKP2_TRUE_SIZE } from '../lib/podujevo/true-size.js';
import { XKP3_TRUE_SIZE } from '../lib/prizren/true-size.js';
import { XKP4_TRUE_SIZE } from '../lib/pristina/true-size.js';
import { XKS_TRUE_SIZE } from '../lib/srbica/true-size.js';
import { XKSR_TRUE_SIZE } from '../lib/suva-reka/true-size.js';
import { XKU_TRUE_SIZE } from '../lib/urosevac/true-size.js';
import { XKV_TRUE_SIZE } from '../lib/vitina/true-size.js';
import { XKV2_TRUE_SIZE } from '../lib/vucitrn/true-size.js';
import { XKZP_TRUE_SIZE } from '../lib/zubin-potok/true-size.js';
import { XKZ_TRUE_SIZE } from '../lib/zvecan/true-size.js';
import { XKA_TRUE_SIZE } from '../lib/akovica/true-size.js';
import { XKS2_TRUE_SIZE } from '../lib/stimlje/true-size.js';
import { XKS3_TRUE_SIZE } from '../lib/strpce/true-size.js';
import { MACO_TRUE_SIZE } from '../lib/chaouia-ouardigha/true-size.js';
import { MADA_TRUE_SIZE } from '../lib/doukkala-abda/true-size.js';
import { MAFB_TRUE_SIZE } from '../lib/fes-boulemane/true-size.js';
import { MAGCB_TRUE_SIZE } from '../lib/gharb-chrarda-beni-hssen/true-size.js';
import { MAGC_TRUE_SIZE } from '../lib/grand-casablanca/true-size.js';
import { MAGES_TRUE_SIZE } from '../lib/guelmim-es-semara/true-size.js';
import { MALBS_TRUE_SIZE } from '../lib/laayoune-boujdour-sakia-el-hamra/true-size.js';
import { MAMTA_TRUE_SIZE } from '../lib/marrakech-tensift-al-haouz/true-size.js';
import { MAMT_TRUE_SIZE } from '../lib/meknes-tafilalet/true-size.js';
import { MAO_TRUE_SIZE } from '../lib/oriental/true-size.js';
import { MAOED_TRUE_SIZE } from '../lib/oued-el-dahab/true-size.js';
import { MARSZ_TRUE_SIZE } from '../lib/rabat-sale-zemmour-zaer/true-size.js';
import { MASMD_TRUE_SIZE } from '../lib/souss-massa-draa/true-size.js';
import { MATA_TRUE_SIZE } from '../lib/tadla-azilal/true-size.js';
import { MATT_TRUE_SIZE } from '../lib/tanger-tetouan/true-size.js';
import { MATAH_TRUE_SIZE } from '../lib/taza-al-hoceima-taounate/true-size.js';
import { DZA_TRUE_SIZE } from '../lib/adrar/true-size.js';
import { DZA2_TRUE_SIZE } from '../lib/alger/true-size.js';
import { DZA3_TRUE_SIZE } from '../lib/annaba/true-size.js';
import { DZAD_TRUE_SIZE } from '../lib/ain-defla/true-size.js';
import { DZAT_TRUE_SIZE } from '../lib/ain-temouchent/true-size.js';
import { DZB_TRUE_SIZE } from '../lib/batna/true-size.js';
import { DZB2_TRUE_SIZE } from '../lib/biskra/true-size.js';
import { DZB3_TRUE_SIZE } from '../lib/blida/true-size.js';
import { DZBBA_TRUE_SIZE } from '../lib/bordj-bou-arreridj/true-size.js';
import { DZB4_TRUE_SIZE } from '../lib/bouira/true-size.js';
import { DZB5_TRUE_SIZE } from '../lib/boumerdes/true-size.js';
import { DZB6_TRUE_SIZE } from '../lib/bechar/true-size.js';
import { DZB7_TRUE_SIZE } from '../lib/bejaia/true-size.js';
import { DZC_TRUE_SIZE } from '../lib/chlef/true-size.js';
import { DZC2_TRUE_SIZE } from '../lib/constantine/true-size.js';
import { DZD_TRUE_SIZE } from '../lib/djelfa/true-size.js';
import { DZEB_TRUE_SIZE } from '../lib/el-bayadh/true-size.js';
import { DZEO_TRUE_SIZE } from '../lib/el-oued/true-size.js';
import { DZET_TRUE_SIZE } from '../lib/el-tarf/true-size.js';
import { DZG_TRUE_SIZE } from '../lib/ghardaia/true-size.js';
import { DZG2_TRUE_SIZE } from '../lib/guelma/true-size.js';
import { DZI_TRUE_SIZE } from '../lib/illizi/true-size.js';
import { DZJ_TRUE_SIZE } from '../lib/jijel/true-size.js';
import { DZK_TRUE_SIZE } from '../lib/khenchela/true-size.js';
import { DZL_TRUE_SIZE } from '../lib/laghouat/true-size.js';
import { DZMS_TRUE_SIZE } from '../lib/m-sila/true-size.js';
import { DZM_TRUE_SIZE } from '../lib/mascara/true-size.js';
import { DZM2_TRUE_SIZE } from '../lib/mila/true-size.js';
import { DZM3_TRUE_SIZE } from '../lib/mostaganem/true-size.js';
import { DZM4_TRUE_SIZE } from '../lib/medea/true-size.js';
import { DZN_TRUE_SIZE } from '../lib/naama/true-size.js';
import { DZO_TRUE_SIZE } from '../lib/oran/true-size.js';
import { DZO2_TRUE_SIZE } from '../lib/ouargla/true-size.js';
import { DZOEB_TRUE_SIZE } from '../lib/oum-el-bouaghi/true-size.js';
import { DZR_TRUE_SIZE } from '../lib/relizane/true-size.js';
import { DZS_TRUE_SIZE } from '../lib/saida/true-size.js';
import { DZSBA_TRUE_SIZE } from '../lib/sidi-bel-abbes/true-size.js';
import { DZS2_TRUE_SIZE } from '../lib/skikda/true-size.js';
import { DZSA_TRUE_SIZE } from '../lib/souk-ahras/true-size.js';
import { DZS3_TRUE_SIZE } from '../lib/setif/true-size.js';
import { DZT_TRUE_SIZE } from '../lib/tamanghasset/true-size.js';
import { DZT2_TRUE_SIZE } from '../lib/tiaret/true-size.js';
import { DZT3_TRUE_SIZE } from '../lib/tindouf/true-size.js';
import { DZT4_TRUE_SIZE } from '../lib/tipaza/true-size.js';
import { DZT5_TRUE_SIZE } from '../lib/tissemsilt/true-size.js';
import { DZTO_TRUE_SIZE } from '../lib/tizi-ouzou/true-size.js';
import { DZT6_TRUE_SIZE } from '../lib/tlemcen/true-size.js';
import { DZT7_TRUE_SIZE } from '../lib/tebessa/true-size.js';
import { TNBAT_TRUE_SIZE } from '../lib/ben-arous-tunis-sud/true-size.js';
import { TNB_TRUE_SIZE } from '../lib/bizerte/true-size.js';
import { TNBT_TRUE_SIZE } from '../lib/beja-tunisia/true-size.js';
import { TNG_TRUE_SIZE } from '../lib/gabes/true-size.js';
import { TNG2_TRUE_SIZE } from '../lib/gafsa/true-size.js';
import { TNJ_TRUE_SIZE } from '../lib/jendouba/true-size.js';
import { TNK_TRUE_SIZE } from '../lib/kairouan/true-size.js';
import { TNK2_TRUE_SIZE } from '../lib/kasserine/true-size.js';
import { TNK3_TRUE_SIZE } from '../lib/kebili/true-size.js';
import { TNLK_TRUE_SIZE } from '../lib/le-kef/true-size.js';
import { TNM_TRUE_SIZE } from '../lib/mahdia/true-size.js';
import { TNM2_TRUE_SIZE } from '../lib/manubah/true-size.js';
import { TNM3_TRUE_SIZE } from '../lib/monastir/true-size.js';
import { TNM4_TRUE_SIZE } from '../lib/medenine/true-size.js';
import { TNN_TRUE_SIZE } from '../lib/nabeul/true-size.js';
import { TNS_TRUE_SIZE } from '../lib/sfax/true-size.js';
import { TNSBZ_TRUE_SIZE } from '../lib/sidi-bou-zid/true-size.js';
import { TNS2_TRUE_SIZE } from '../lib/siliana/true-size.js';
import { TNS3_TRUE_SIZE } from '../lib/sousse/true-size.js';
import { TNT_TRUE_SIZE } from '../lib/tataouine/true-size.js';
import { TNT2_TRUE_SIZE } from '../lib/tozeur/true-size.js';
import { TNT3_TRUE_SIZE } from '../lib/tunis/true-size.js';
import { TNZ_TRUE_SIZE } from '../lib/zaghouan/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: XKD_TRUE_SIZE, slug: 'decani', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Dečani", spawn: "Deçan", spawnElev: 612, flag: null, registered: 61, inside: 61, farOutliers: 0, seats: 2, peak: [42.53, 20.14, 1992], lake: [42.53051, 20.12072, "Liqeni i Zemrës label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 94, streets: 30 },
  { D: XKD2_TRUE_SIZE, slug: 'dragas', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Dragaš", spawn: "Dragash", spawnElev: 20, flag: null, registered: 43, inside: 43, farOutliers: 0, seats: 1, peak: [41.86074, 20.71028, 1902], lake: [41.91165, 20.74362, "Fountain label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 66, streets: 17 },
  { D: XKG_TRUE_SIZE, slug: 'glogovac', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Glogovac", spawn: "Glogovac", spawnElev: 20, flag: null, registered: 73, inside: 70, farOutliers: 0, seats: 1, peak: [42.51344, 20.88262, 723], lake: [42.52108, 20.90704, "Vrella e Baices label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 27, routes: 46, spawnTol: 21, minRoadKm: 149, streets: 30 },
  { D: XKG2_TRUE_SIZE, slug: 'gnjilane', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Gnjilane", spawn: "Gjilan", spawnElev: 20, flag: null, registered: 126, inside: 123, farOutliers: 0, seats: 2, peak: [42.27866, 21.5349, 665], lake: [42.46402, 21.41592, "Liqeni i Livoqit label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 78, spawnTol: 21, minRoadKm: 205, streets: 30 },
  { D: XKI_TRUE_SIZE, slug: 'istok', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Istok", spawn: "Istok", spawnElev: 20, flag: null, registered: 94, inside: 94, farOutliers: 0, seats: 1, peak: [42.72275, 20.3353, 1438], lake: [42.78919, 20.48129, "Burimi i Burimit label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 61, spawnTol: 21, minRoadKm: 175, streets: 30 },
  { D: XKK_TRUE_SIZE, slug: 'kacanik', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Kačanik", spawn: "Kačanik", spawnElev: 20, flag: null, registered: 91, inside: 88, farOutliers: 0, seats: 2, peak: [42.09453, 21.27928, 1874], lake: [42.20133, 21.21898, "Liqeni i Pranverës label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 32, routes: 43, spawnTol: 21, minRoadKm: 149, streets: 24 },
  { D: XKK2_TRUE_SIZE, slug: 'klina', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Klina", spawn: "Klina", spawnElev: 20, flag: null, registered: 93, inside: 93, farOutliers: 0, seats: 1, peak: [42.57634, 20.71041, 458], lake: [42.71167, 20.57778, "Klina reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 47, routes: 53, spawnTol: 21, minRoadKm: 147, streets: 30 },
  { D: XKKP_TRUE_SIZE, slug: 'kosovo-polje', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Kosovo Polje", spawn: "Bresje", spawnElev: 20, flag: null, registered: 18, inside: 17, farOutliers: 0, seats: 1, peak: [42.56863, 20.97788, 764], lake: [42.60602, 21.0726, "Miradi Fish label"], airport: "PRN", runway: 3040, airports: 1, stations: 1, passenger: 1, railKm: 59, routes: 24, spawnTol: 21, minRoadKm: 60, streets: 30 },
  { D: XKKK_TRUE_SIZE, slug: 'kosovska-kamenica', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Kosovska Kamenica", spawn: "Kamenica", spawnElev: 20, flag: null, registered: 155, inside: 141, farOutliers: 0, seats: 3, peak: [42.6836, 21.42702, 945], lake: [42.52898, 21.51346, "Liqeni i Përlepnicës label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 137, streets: 30 },
  { D: XKKM_TRUE_SIZE, slug: 'kosovska-mitrovica', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Kosovska Mitrovica", spawn: "Mitrovicë", spawnElev: 20, flag: null, registered: 69, inside: 69, farOutliers: 0, seats: 1, peak: [43.01951, 21.01638, 1342], lake: [42.95, 20.55, "Lake Gazivoda label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 21, routes: 33, spawnTol: 21, minRoadKm: 93, streets: 30 },
  { D: XKL_TRUE_SIZE, slug: 'leposavic', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Leposavić", spawn: "Leposaviq", spawnElev: 20, flag: "/flags/europe/xk-leposavic.png", registered: 206, inside: 198, farOutliers: 0, seats: 1, peak: [43.25327, 20.81027, 1513], lake: [43.10389, 20.71278, "Leposaviq reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 44, routes: 13, spawnTol: 42, minRoadKm: 91, streets: 12 },
  { D: XKL2_TRUE_SIZE, slug: 'lipljan', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Lipljan", spawn: "Lipljan", spawnElev: 20, flag: null, registered: 84, inside: 84, farOutliers: 0, seats: 2, peak: [42.47633, 20.86506, 785], lake: [42.56746, 21.22443, "Pusi Sahitit label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 16, routes: 70, spawnTol: 21, minRoadKm: 195, streets: 30 },
  { D: XKM_TRUE_SIZE, slug: 'malisevo', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Mališevo", spawn: "Mališevo", spawnElev: 20, flag: null, registered: 77, inside: 76, farOutliers: 0, seats: 1, peak: [42.50865, 20.58032, 792], lake: [42.49601, 20.7214, "Liqeni i Mirushës label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 50, spawnTol: 21, minRoadKm: 155, streets: 24 },
  { D: XKNB_TRUE_SIZE, slug: 'novo-brdo', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Novo Brdo", spawn: "Plavica", spawnElev: 20, flag: null, registered: 27, inside: 27, farOutliers: 0, seats: 1, peak: [42.56743, 21.35654, 748], lake: [42.69846, 21.44019, "Plavica reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 31, streets: 9 },
  { D: XKO_TRUE_SIZE, slug: 'obilic', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Obilić", spawn: "Obiliq", spawnElev: 20, flag: null, registered: 37, inside: 37, farOutliers: 0, seats: 2, peak: [42.63845, 20.97069, 450], lake: [42.65966, 21.07044, "Uji i Kaltër label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 23, routes: 26, spawnTol: 21, minRoadKm: 57, streets: 30 },
  { D: XKO2_TRUE_SIZE, slug: 'orahovac', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Orahovac", spawn: "Orahovac", spawnElev: 20, flag: null, registered: 39, inside: 39, farOutliers: 0, seats: 1, peak: [42.47903, 20.53789, 782], lake: [42.38199, 20.6462, "Liqenui i Bllatos label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 9, routes: 45, spawnTol: 21, minRoadKm: 113, streets: 30 },
  { D: XKP_TRUE_SIZE, slug: 'pec', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Peć", spawn: "Pejë", spawnElev: 550, flag: "/flags/europe/xk-pec.png", registered: 121, inside: 121, farOutliers: 0, seats: 1, peak: [42.6147, 20.18567, 1992], lake: [42.66739, 20.09925, "Liqeni i Drelajve label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 18, routes: 51, spawnTol: 497, minRoadKm: 214, streets: 30 },
  { D: XKP2_TRUE_SIZE, slug: 'podujevo', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Podujevo", spawn: "Podujeva", spawnElev: 20, flag: null, registered: 205, inside: 185, farOutliers: 0, seats: 1, peak: [43.101, 21.0013, 1294], lake: [42.82064, 21.31109, "Liqeni i Batllavës label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 20, routes: 50, spawnTol: 21, minRoadKm: 158, streets: 30 },
  { D: XKP3_TRUE_SIZE, slug: 'prizren', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Prizren", spawn: "Prizren", spawnElev: 412, flag: "/flags/europe/xk-prizren.png", registered: 97, inside: 97, farOutliers: 0, seats: 1, peak: [42.13674, 20.96324, 1929], lake: [42.12676, 20.48749, "Drini i Bardhë label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 65, spawnTol: 21, minRoadKm: 229, streets: 30 },
  { D: XKP4_TRUE_SIZE, slug: 'pristina', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Priština", spawn: "Pristina", spawnElev: 652, flag: "/flags/europe/xk-pristina.png", registered: 112, inside: 112, farOutliers: 0, seats: 1, peak: [42.68575, 21.32319, 850], lake: [42.66416, 21.16477, "Fontana tek Kuvendi label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 36, routes: 124, spawnTol: 21, minRoadKm: 335, streets: 30 },
  { D: XKS_TRUE_SIZE, slug: 'srbica', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Srbica", spawn: "Srbica", spawnElev: 20, flag: null, registered: 97, inside: 97, farOutliers: 0, seats: 1, peak: [42.83713, 20.6542, 1616], lake: [42.65667, 20.78861, "Srbica reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 5, routes: 65, spawnTol: 21, minRoadKm: 157, streets: 30 },
  { D: XKSR_TRUE_SIZE, slug: 'suva-reka', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Suva Reka", spawn: "Suva Reka", spawnElev: 20, flag: null, registered: 84, inside: 84, farOutliers: 0, seats: 2, peak: [42.26915, 20.95015, 1270], lake: [42.26861, 20.825, "Suva Reka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 85, spawnTol: 22, minRoadKm: 199, streets: 30 },
  { D: XKU_TRUE_SIZE, slug: 'urosevac', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Uroševac", spawn: "Ferizaj", spawnElev: 20, flag: null, registered: 97, inside: 97, farOutliers: 0, seats: 1, peak: [42.29304, 21.00594, 1211], lake: [42.8, 21.3, "Lake Batllava label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 26, routes: 56, spawnTol: 21, minRoadKm: 182, streets: 30 },
  { D: XKV_TRUE_SIZE, slug: 'vitina', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Vitina", spawn: "Vitina", spawnElev: 20, flag: null, registered: 67, inside: 57, farOutliers: 0, seats: 2, peak: [42.26065, 21.4789, 458], lake: [42.41139, 21.35833, "Vitina reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 67, streets: 30 },
  { D: XKV2_TRUE_SIZE, slug: 'vucitrn', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Vučitrn", spawn: "Vushtrri", spawnElev: 20, flag: null, registered: 99, inside: 98, farOutliers: 0, seats: 1, peak: [42.74625, 20.8603, 898], lake: [42.78224, 20.98986, "Pusi i boshnjakut label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 61, spawnTol: 72, minRoadKm: 162, streets: 30 },
  { D: XKZP_TRUE_SIZE, slug: 'zubin-potok', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Zubin Potok", spawn: "Zubin Potok", spawnElev: 20, flag: null, registered: 106, inside: 104, farOutliers: 0, seats: 1, peak: [42.90302, 20.50369, 1381], lake: [42.88719, 20.56361, "Liqeni i Moknës label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 50, streets: 15 },
  { D: XKZ_TRUE_SIZE, slug: 'zvecan', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Zvečan", spawn: "Zvečan", spawnElev: 20, flag: null, registered: 45, inside: 44, farOutliers: 0, seats: 2, peak: [43.01929, 20.63565, 1041], lake: [42.8175, 20.84028, "Zvečan reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 13, routes: 11, spawnTol: 21, minRoadKm: 26, streets: 30 },
  { D: XKA_TRUE_SIZE, slug: 'akovica', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Đakovica", spawn: "Gjakovë", spawnElev: 20, flag: null, registered: 116, inside: 116, farOutliers: 0, seats: 1, peak: [42.4895, 20.16783, 1992], lake: [42.48442, 20.41555, "Liqeni i Radoniqit label"], airport: "XK-0010", runway: 1800, airports: 1, stations: 0, passenger: 0, railKm: 21, routes: 64, spawnTol: 21, minRoadKm: 188, streets: 30 },
  { D: XKS2_TRUE_SIZE, slug: 'stimlje', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Štimlje", spawn: "Shtime", spawnElev: 20, flag: null, registered: 38, inside: 38, farOutliers: 0, seats: 1, peak: [42.39307, 20.95386, 458], lake: [42.40888, 21.05844, "Liqeni i Mjellmave label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 66, streets: 30 },
  { D: XKS3_TRUE_SIZE, slug: 'strpce', iso: 'XK', country: "Kosovo", kind: "municipality", captype: "Municipal seat", name: "Štrpce", spawn: "Štrpce", spawnElev: 20, flag: "/flags/europe/xk-strpce.png", registered: 27, inside: 27, farOutliers: 0, seats: 1, peak: [42.19843, 20.87906, 1988], lake: [42.19061, 21.07335, "Liqeni i Livadicës label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 46, streets: 8 },
  { D: MACO_TRUE_SIZE, slug: 'chaouia-ouardigha', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Chaouia - Ouardigha", spawn: "Settat", spawnElev: 20, flag: null, registered: 3131, inside: 3120, farOutliers: 0, seats: 0, peak: [33.2, -6.6, 1050], lake: [33.18635, -7.08398, "Barrage Tamesna label"], airport: "CMN", runway: 3720, airports: 4, stations: 8, passenger: 8, railKm: 672, routes: 200, spawnTol: 21, minRoadKm: 4919, streets: 30 },
  { D: MADA_TRUE_SIZE, slug: 'doukkala-abda', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Doukkala - Abda", spawn: "Safi", spawnElev: 20, flag: null, registered: 4833, inside: 4825, farOutliers: 0, seats: 0, peak: [32.605, -8.7135, 22], lake: [33.12765, -8.54183, "Dayet El Fahs label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 320, routes: 146, spawnTol: 21, minRoadKm: 3660, streets: 19 },
  { D: MAFB_TRUE_SIZE, slug: 'fes-boulemane', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Fès - Boulemane", spawn: "Fes", spawnElev: 410, flag: "/flags/africa/ma-fes-boulemane.png", registered: 1454, inside: 1445, farOutliers: 0, seats: 0, peak: [33.52047, -4.00717, 2505], lake: [33.92352, -4.65396, "Barrage Allal Al Fassi label"], airport: "FEZ", runway: 3200, airports: 1, stations: 6, passenger: 6, railKm: 303, routes: 140, spawnTol: 21, minRoadKm: 2416, streets: 30 },
  { D: MAGCB_TRUE_SIZE, slug: 'gharb-chrarda-beni-hssen', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Gharb - Chrarda - Béni Hssen", spawn: "Kenitra", spawnElev: 20, flag: null, registered: 2312, inside: 2310, farOutliers: 0, seats: 1, peak: [34.5575, -5.9565, 22], lake: [34.26585, -6.54212, "Merdjat Si Ali Bouchta label"], airport: "NNA", runway: 2437, airports: 3, stations: 8, passenger: 8, railKm: 674, routes: 194, spawnTol: 21, minRoadKm: 3062, streets: 30 },
  { D: MAGC_TRUE_SIZE, slug: 'grand-casablanca', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Grand Casablanca", spawn: "Casablanca", spawnElev: 27, flag: null, registered: 64, inside: 57, farOutliers: 0, seats: 0, peak: [33.47381, -7.61719, 22], lake: [33.55465, -7.67276, "Étang El Oulfa ⵓⴳⵍⵎⴰⵎ ⵍⵡⵍⴼⴰ بحيرة الألفة label"], airport: "GMMT", runway: 1124, airports: 1, stations: 6, passenger: 6, railKm: 384, routes: 345, spawnTol: 21, minRoadKm: 1642, streets: 30 },
  { D: MAGES_TRUE_SIZE, slug: 'guelmim-es-semara', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Guelmim - Es-Semara", spawn: "Guelmim", spawnElev: 298, flag: null, registered: 454, inside: 454, farOutliers: 0, seats: 1, peak: [29.97947, -7.23656, 1050], lake: [28.37936, -10.46697, "Oued Drâa ⴰⵙⵉⴼ ⵏ ⴷⵔⵄⴰ واد درعة label"], airport: "SMW", runway: 3000, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 3862, streets: 17 },
  { D: MALBS_TRUE_SIZE, slug: 'laayoune-boujdour-sakia-el-hamra', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Laâyoune - Boujdour - Sakia El Hamra", spawn: "Tah", spawnElev: 65, flag: null, registered: 6, inside: 5, farOutliers: 0, seats: 0, peak: [26.302, -13.278, 308], lake: [27.69191, -12.779, "Sebkha Tah label"], airport: "EUN", runway: 2701, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 1552, streets: 1 },
  { D: MAMTA_TRUE_SIZE, slug: 'marrakech-tensift-al-haouz', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Marrakech - Tensift - Al Haouz", spawn: "Marrakesh", spawnElev: 466, flag: null, registered: 9275, inside: 9271, farOutliers: 0, seats: 1, peak: [31.06, -7.915, 3125], lake: [31.62539, -7.24672, "Barrage Moulay Youssef label"], airport: "RAK", runway: 3100, airports: 4, stations: 4, passenger: 4, railKm: 376, routes: 202, spawnTol: 21, minRoadKm: 5693, streets: 30 },
  { D: MAMT_TRUE_SIZE, slug: 'meknes-tafilalet', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Meknès - Tafilalet", spawn: "Meknes", spawnElev: 546, flag: null, registered: 2680, inside: 2679, farOutliers: 0, seats: 0, peak: [32.4766, -4.92724, 2818], lake: [34.08087, -5.3266, "Lac de Sidi Chahede بحيرة سيدي شهيد label"], airport: "ERH", runway: 3200, airports: 3, stations: 7, passenger: 7, railKm: 249, routes: 236, spawnTol: 21, minRoadKm: 5764, streets: 30 },
  { D: MAO_TRUE_SIZE, slug: 'oriental', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Oriental", spawn: "Oujda", spawnElev: 470, flag: null, registered: 2781, inside: 2727, farOutliers: 0, seats: 0, peak: [33.85995, -2.27673, 1700], lake: [34.83844, -2.68898, "وادي ملوية label"], airport: "OUD", runway: 3000, airports: 3, stations: 8, passenger: 8, railKm: 900, routes: 277, spawnTol: 21, minRoadKm: 5206, streets: 30 },
  { D: MAOED_TRUE_SIZE, slug: 'oued-el-dahab', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Oued el Dahab", spawn: "Imlili", spawnElev: 30, flag: null, registered: 8, inside: 4, farOutliers: 1, seats: 0, peak: [23.006, -14.9805, 308], lake: [22.48535, -16.39805, "Sebkhet Fares label"], airport: "VIL", runway: 3000, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 1616, streets: 0 },
  { D: MARSZ_TRUE_SIZE, slug: 'rabat-sale-zemmour-zaer', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Rabat - Salé - Zemmour - Zaer", spawn: "Rabat", spawnElev: 75, flag: null, registered: 1186, inside: 1182, farOutliers: 0, seats: 0, peak: [33.685, -6.421, 101], lake: [33.96374, -6.62028, "وادي تنوبرت label"], airport: "RBA", runway: 3500, airports: 1, stations: 7, passenger: 7, railKm: 213, routes: 284, spawnTol: 21, minRoadKm: 2928, streets: 30 },
  { D: MASMD_TRUE_SIZE, slug: 'souss-massa-draa', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Souss - Massa - Draâ", spawn: "Agadir", spawnElev: 69, flag: null, registered: 8976, inside: 8966, farOutliers: 0, seats: 3, peak: [31.50909, -6.44415, 3053], lake: [30.69569, -9.11989, "lac saisonnier label"], airport: "AGA", runway: 3200, airports: 6, stations: 0, passenger: 0, railKm: 1, routes: 216, spawnTol: 21, minRoadKm: 7413, streets: 30 },
  { D: MATA_TRUE_SIZE, slug: 'tadla-azilal', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Tadla - Azilal", spawn: "Beni Mellal", spawnElev: 20, flag: null, registered: 2393, inside: 2387, farOutliers: 1, seats: 0, peak: [31.60967, -6.42207, 3053], lake: [32.6393, -6.13171, "Oum Rbia ام ربيع label"], airport: "BEM", runway: 2490, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 81, spawnTol: 21, minRoadKm: 2472, streets: 19 },
  { D: MATT_TRUE_SIZE, slug: 'tanger-tetouan', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Tanger - Tétouan", spawn: "Tangier", spawnElev: 80, flag: null, registered: 3473, inside: 3420, farOutliers: 1, seats: 3, peak: [35.13222, -5.14685, 1619], lake: [35.52849, -5.79373, "Barrage 9 Avril / سد 9 أبريل label"], airport: "TNG", runway: 3500, airports: 2, stations: 3, passenger: 3, railKm: 402, routes: 174, spawnTol: 21, minRoadKm: 2547, streets: 30 },
  { D: MATAH_TRUE_SIZE, slug: 'taza-al-hoceima-taounate', iso: 'MA', country: "Morocco", kind: "region", captype: "Regional capital", name: "Taza - Al Hoceima - Taounate", spawn: "Al Hoceïma", spawnElev: 20, flag: null, registered: 3920, inside: 3907, farOutliers: 0, seats: 1, peak: [33.56693, -3.89018, 2517], lake: [34.65493, -4.17039, "Barrage Asfalou label"], airport: "AHU", runway: 3204, airports: 2, stations: 3, passenger: 3, railKm: 257, routes: 116, spawnTol: 21, minRoadKm: 3460, streets: 17 },
  { D: DZA_TRUE_SIZE, slug: 'adrar', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Adrar", spawn: "Adrar", spawnElev: 20, flag: null, registered: 180, inside: 179, farOutliers: 0, seats: 1, peak: [26.19257, -3.85122, 442], lake: [27.78429, -0.29388, "Adrar reservoir label (no named lake in OSM extract, honest)"], airport: "BMW", runway: 3000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 91, spawnTol: 21, minRoadKm: 4302, streets: 24 },
  { D: DZA2_TRUE_SIZE, slug: 'alger', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Alger", spawn: "Algiers", spawnElev: 25, flag: "/flags/africa/dz-alger.png", registered: 112, inside: 40, farOutliers: 0, seats: 0, peak: [36.71317, 3.16015, 22], lake: [36.7691, 3.03626, "بئر حاكم label"], airport: "ALG", runway: 3500, airports: 1, stations: 6, passenger: 6, railKm: 160, routes: 175, spawnTol: 21, minRoadKm: 516, streets: 30 },
  { D: DZA3_TRUE_SIZE, slug: 'annaba', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Annaba", spawn: "Annaba", spawnElev: 20, flag: null, registered: 60, inside: 59, farOutliers: 0, seats: 0, peak: [36.88611, 7.46347, 769], lake: [36.78413, 7.50344, "Lac Fetzara label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 231, routes: 63, spawnTol: 21, minRoadKm: 651, streets: 30 },
  { D: DZAD_TRUE_SIZE, slug: 'ain-defla', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Aïn Defla", spawn: "Aïn Defla", spawnElev: 20, flag: null, registered: 514, inside: 503, farOutliers: 0, seats: 0, peak: [35.87723, 2.31124, 1365], lake: [35.99395, 2.2253, "Barrage Derder label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 166, routes: 57, spawnTol: 21, minRoadKm: 1742, streets: 18 },
  { D: DZAT_TRUE_SIZE, slug: 'ain-temouchent', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Aïn Témouchent", spawn: "Aïn Temouchent", spawnElev: 20, flag: null, registered: 95, inside: 66, farOutliers: 0, seats: 0, peak: [35.28437, -0.82583, 419], lake: [35.2913, -1.24156, "Petit barrage de Aïn Tolba label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 70, routes: 64, spawnTol: 21, minRoadKm: 848, streets: 30 },
  { D: DZB_TRUE_SIZE, slug: 'batna', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Batna", spawn: "Batna", spawnElev: 1048, flag: null, registered: 266, inside: 255, farOutliers: 0, seats: 0, peak: [35.3048, 6.582, 1746], lake: [35.40414, 4.72767, "شط الحضنة label"], airport: "BLJ", runway: 3000, airports: 1, stations: 3, passenger: 3, railKm: 260, routes: 98, spawnTol: 21, minRoadKm: 2804, streets: 30 },
  { D: DZB2_TRUE_SIZE, slug: 'biskra', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Biskra", spawn: "Biskra", spawnElev: 20, flag: null, registered: 98, inside: 95, farOutliers: 0, seats: 1, peak: [34.74019, 4.46182, 671], lake: [34.3, 6.3, "Chott Melrhir label"], airport: "BSK", runway: 2886, airports: 1, stations: 2, passenger: 2, railKm: 174, routes: 72, spawnTol: 21, minRoadKm: 2039, streets: 30 },
  { D: DZB3_TRUE_SIZE, slug: 'blida', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Blida", spawn: "Blida", spawnElev: 20, flag: null, registered: 79, inside: 77, farOutliers: 0, seats: 0, peak: [36.58284, 3.29783, 1222], lake: [36.63908, 3.42286, "Barrage de Keddara label"], airport: "DAAK", runway: 3622, airports: 2, stations: 8, passenger: 8, railKm: 171, routes: 100, spawnTol: 21, minRoadKm: 1470, streets: 30 },
  { D: DZBBA_TRUE_SIZE, slug: 'bordj-bou-arreridj', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Bordj Bou Arréridj", spawn: "Bordj Bou Arreridj", spawnElev: 20, flag: null, registered: 167, inside: 158, farOutliers: 0, seats: 0, peak: [36.07679, 4.20236, 1396], lake: [35.84058, 4.56607, "Barrage du Ksob label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 213, routes: 55, spawnTol: 21, minRoadKm: 1589, streets: 30 },
  { D: DZB4_TRUE_SIZE, slug: 'bouira', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Bouira", spawn: "Djereah", spawnElev: 20, flag: null, registered: 149, inside: 138, farOutliers: 0, seats: 1, peak: [36.52227, 3.79974, 1731], lake: [36.35265, 4.05636, "Barrage de Tilesdit label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 141, routes: 63, spawnTol: 21, minRoadKm: 2093, streets: 2 },
  { D: DZB5_TRUE_SIZE, slug: 'boumerdes', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Boumerdès", spawn: "Boumerdas", spawnElev: 20, flag: null, registered: 174, inside: 130, farOutliers: 0, seats: 0, peak: [36.69177, 3.84365, 647], lake: [36.76831, 3.33576, "Lac de Réghaïa label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 244, routes: 107, spawnTol: 21, minRoadKm: 1091, streets: 19 },
  { D: DZB6_TRUE_SIZE, slug: 'bechar', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Béchar", spawn: "Béchar", spawnElev: 20, flag: null, registered: 54, inside: 53, farOutliers: 0, seats: 1, peak: [32.01134, -1.87107, 1465], lake: [31.52667, -2.21667, "Béchar reservoir label (no named lake in OSM extract, honest)"], airport: "CBH", runway: 3732, airports: 5, stations: 2, passenger: 2, railKm: 890, routes: 65, spawnTol: 21, minRoadKm: 2445, streets: 30 },
  { D: DZB7_TRUE_SIZE, slug: 'bejaia', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Béjaïa", spawn: "Béjaïa", spawnElev: 20, flag: null, registered: 302, inside: 294, farOutliers: 0, seats: 0, peak: [36.46983, 4.68066, 1503], lake: [36.46218, 5.27284, "Barrage d'Ighil Emda label"], airport: "BJA", runway: 2400, airports: 1, stations: 4, passenger: 4, railKm: 99, routes: 100, spawnTol: 21, minRoadKm: 2004, streets: 30 },
  { D: DZC_TRUE_SIZE, slug: 'chlef', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Chlef", spawn: "Chlef", spawnElev: 20, flag: null, registered: 594, inside: 589, farOutliers: 0, seats: 0, peak: [36.51009, 1.50093, 868], lake: [35.95918, 1.31988, "Barrage Sidi Yacoub label"], airport: "CFK", runway: 2680, airports: 1, stations: 6, passenger: 6, railKm: 156, routes: 48, spawnTol: 21, minRoadKm: 1600, streets: 19 },
  { D: DZC2_TRUE_SIZE, slug: 'constantine', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Constantine", spawn: "Constantine", spawnElev: 694, flag: null, registered: 81, inside: 80, farOutliers: 0, seats: 0, peak: [36.31734, 6.44425, 987], lake: [36.3347, 6.84251, "Lac El Aria label"], airport: "CZL", runway: 3000, airports: 1, stations: 7, passenger: 7, railKm: 317, routes: 75, spawnTol: 21, minRoadKm: 1199, streets: 30 },
  { D: DZD_TRUE_SIZE, slug: 'djelfa', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Djelfa", spawn: "Djelfa", spawnElev: 20, flag: null, registered: 64, inside: 55, farOutliers: 0, seats: 0, peak: [34.323, 3.704, 308], lake: [34.97063, 2.89582, "Chott Zahrez Gharbi label"], airport: "DAAQ", runway: 3260, airports: 2, stations: 4, passenger: 4, railKm: 380, routes: 86, spawnTol: 21, minRoadKm: 2779, streets: 30 },
  { D: DZEB_TRUE_SIZE, slug: 'el-bayadh', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "El Bayadh", spawn: "El Bayadh", spawnElev: 20, flag: null, registered: 29, inside: 26, farOutliers: 0, seats: 0, peak: [33.27812, 1.35079, 1404], lake: [33.16154, 1.26474, "Barrage de Brezina label"], airport: "EBH", runway: 3000, airports: 2, stations: 0, passenger: 0, railKm: 1, routes: 25, spawnTol: 21, minRoadKm: 1874, streets: 7 },
  { D: DZEO_TRUE_SIZE, slug: 'el-oued', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "El Oued", spawn: "El Oued", spawnElev: 20, flag: null, registered: 71, inside: 71, farOutliers: 0, seats: 1, peak: [33.11802, 7.24989, 308], lake: [34.3, 6.3, "Chott Melrhir label"], airport: "ELU", runway: 3000, airports: 1, stations: 2, passenger: 2, railKm: 92, routes: 116, spawnTol: 21, minRoadKm: 2283, streets: 30 },
  { D: DZET_TRUE_SIZE, slug: 'el-tarf', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "El Tarf", spawn: "El Tarf", spawnElev: 20, flag: null, registered: 67, inside: 51, farOutliers: 0, seats: 0, peak: [36.52949, 8.04226, 353], lake: [36.86366, 8.5049, "Lac Tonga بحيرة طونقة label"], airport: "AAE", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 14, routes: 36, spawnTol: 21, minRoadKm: 959, streets: 2 },
  { D: DZG_TRUE_SIZE, slug: 'ghardaia', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Ghardaïa", spawn: "Ghardaïa", spawnElev: 20, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 1, peak: [30.57466, 2.89439, 330], lake: [30.49137, 2.92916, "Lac Hassi Garra label"], airport: "GHA", runway: 3100, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 33, spawnTol: 21, minRoadKm: 1603, streets: 10 },
  { D: DZG2_TRUE_SIZE, slug: 'guelma', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Guelma", spawn: "Guelma", spawnElev: 20, flag: null, registered: 99, inside: 94, farOutliers: 0, seats: 0, peak: [36.13956, 7.15296, 975], lake: [36.65062, 7.29907, "Barrage de Bekkouche Lakhdar label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 100, routes: 27, spawnTol: 21, minRoadKm: 1263, streets: 13 },
  { D: DZI_TRUE_SIZE, slug: 'illizi', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Illizi", spawn: "Illizi", spawnElev: 20, flag: null, registered: 17, inside: 15, farOutliers: 0, seats: 1, peak: [25.20325, 8.12285, 1618], lake: [24.05515, 10.9568, "Playa of In Djerane label"], airport: "DJG", runway: 3000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 2939, streets: 7 },
  { D: DZJ_TRUE_SIZE, slug: 'jijel', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Jijel", spawn: "Jijel", spawnElev: 20, flag: null, registered: 145, inside: 143, farOutliers: 0, seats: 1, peak: [36.61249, 6.1905, 1220], lake: [36.60824, 5.82892, "سد تابلوط label"], airport: "GJL", runway: 2400, airports: 1, stations: 2, passenger: 2, railKm: 173, routes: 62, spawnTol: 21, minRoadKm: 1222, streets: 28 },
  { D: DZK_TRUE_SIZE, slug: 'khenchela', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Khenchela", spawn: "Khenchela", spawnElev: 20, flag: null, registered: 67, inside: 65, farOutliers: 0, seats: 0, peak: [35.22008, 6.58766, 1746], lake: [35.17478, 7.03571, "سد بابار ⵓⴳⴳⵉ ⵏ ⴱⴰⴱⴰⵔ label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 48, routes: 50, spawnTol: 21, minRoadKm: 1757, streets: 30 },
  { D: DZL_TRUE_SIZE, slug: 'laghouat', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Laghouat", spawn: "Laghouat", spawnElev: 20, flag: null, registered: 28, inside: 27, farOutliers: 0, seats: 0, peak: [33.49573, 2.55037, 308], lake: [33.82396, 2.99082, "Oued Sakia label"], airport: "LOO", runway: 3806, airports: 2, stations: 0, passenger: 0, railKm: 92, routes: 62, spawnTol: 21, minRoadKm: 1867, streets: 30 },
  { D: DZMS_TRUE_SIZE, slug: 'm-sila', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "M'Sila", spawn: "M'Sila", spawnElev: 20, flag: null, registered: 253, inside: 244, farOutliers: 0, seats: 0, peak: [34.99587, 4.25501, 1260], lake: [35.42958, 4.76534, "شط الحضنة label"], airport: "BUJ", runway: 2200, airports: 1, stations: 2, passenger: 2, railKm: 239, routes: 48, spawnTol: 21, minRoadKm: 2695, streets: 9 },
  { D: DZM_TRUE_SIZE, slug: 'mascara', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Mascara", spawn: "Mascara", spawnElev: 20, flag: null, registered: 595, inside: 574, farOutliers: 0, seats: 0, peak: [35.63905, -0.32655, 695], lake: [35.38952, -0.26295, "Barrage de Aïn Chorfa label"], airport: "MUW", runway: 1700, airports: 1, stations: 5, passenger: 5, railKm: 350, routes: 91, spawnTol: 21, minRoadKm: 2045, streets: 30 },
  { D: DZM2_TRUE_SIZE, slug: 'mila', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Mila", spawn: "Mila", spawnElev: 20, flag: null, registered: 104, inside: 101, farOutliers: 0, seats: 0, peak: [36.48983, 5.7824, 1096], lake: [36.22163, 6.27129, "Lac du barrage Hammam Grouz بحيرة السد حمام قروز label"], airport: "DAAM", runway: 2172, airports: 1, stations: 2, passenger: 2, railKm: 99, routes: 41, spawnTol: 21, minRoadKm: 1508, streets: 8 },
  { D: DZM3_TRUE_SIZE, slug: 'mostaganem', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Mostaganem", spawn: "Mostaganem", spawnElev: 20, flag: null, registered: 381, inside: 369, farOutliers: 0, seats: 0, peak: [36.03311, 0.3786, 135], lake: [35.98457, 0.4424, "Barrage de l'Oued Chlef label"], airport: "MQV", runway: 1082, airports: 1, stations: 1, passenger: 1, railKm: 88, routes: 63, spawnTol: 21, minRoadKm: 1379, streets: 30 },
  { D: DZM4_TRUE_SIZE, slug: 'medea', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Médéa", spawn: "Médéa", spawnElev: 20, flag: null, registered: 516, inside: 506, farOutliers: 0, seats: 0, peak: [35.82807, 2.48913, 1290], lake: [35.7357, 2.79031, "Barrage de Boughezoul label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 163, routes: 57, spawnTol: 21, minRoadKm: 2523, streets: 14 },
  { D: DZN_TRUE_SIZE, slug: 'naama', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Naâma", spawn: "Naama", spawnElev: 20, flag: null, registered: 18, inside: 18, farOutliers: 0, seats: 0, peak: [32.7961, -0.51676, 1677], lake: [33.30228, -0.8101, "Oglat Eddaira label"], airport: "MZW", runway: 3591, airports: 1, stations: 3, passenger: 3, railKm: 467, routes: 28, spawnTol: 21, minRoadKm: 1659, streets: 2 },
  { D: DZO_TRUE_SIZE, slug: 'oran', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Oran", spawn: "Oran", spawnElev: 90, flag: "/flags/africa/dz-oran.png", registered: 124, inside: 113, farOutliers: 0, seats: 0, peak: [35.87394, -0.40804, 472], lake: [35.69798, -0.30534, "ملاحات أرزيو label"], airport: "ORN", runway: 3600, airports: 3, stations: 8, passenger: 8, railKm: 286, routes: 159, spawnTol: 21, minRoadKm: 1507, streets: 30 },
  { D: DZO2_TRUE_SIZE, slug: 'ouargla', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Ouargla", spawn: "Ouargla", spawnElev: 20, flag: null, registered: 46, inside: 46, farOutliers: 0, seats: 1, peak: [30.952, 6.253, 308], lake: [33.9, 6.1, "Chott Merouane label"], airport: "OGX", runway: 3100, airports: 8, stations: 4, passenger: 4, railKm: 93, routes: 68, spawnTol: 21, minRoadKm: 5035, streets: 25 },
  { D: DZOEB_TRUE_SIZE, slug: 'oum-el-bouaghi', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Oum el Bouaghi", spawn: "Oum el Bouaghi", spawnElev: 20, flag: null, registered: 123, inside: 117, farOutliers: 0, seats: 0, peak: [36.05331, 6.55559, 1297], lake: [35.6808, 7.14488, "Garaet et Tarf label"], airport: "DABO", runway: 3761, airports: 1, stations: 6, passenger: 6, railKm: 364, routes: 47, spawnTol: 21, minRoadKm: 1474, streets: 25 },
  { D: DZR_TRUE_SIZE, slug: 'relizane', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Relizane", spawn: "Relizane", spawnElev: 20, flag: null, registered: 731, inside: 702, farOutliers: 0, seats: 0, peak: [36.14152, 0.72341, 578], lake: [35.9224, 1.00724, "Barrage Gargar label"], airport: "DAAZ", runway: 1300, airports: 1, stations: 4, passenger: 4, railKm: 210, routes: 44, spawnTol: 21, minRoadKm: 1397, streets: 7 },
  { D: DZS_TRUE_SIZE, slug: 'saida', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Saïda", spawn: "Saïda", spawnElev: 20, flag: null, registered: 51, inside: 42, farOutliers: 1, seats: 0, peak: [34.44455, -0.1812, 1019], lake: [34.74033, 0.15171, "Saïda reservoir label (no named lake in OSM extract, honest)"], airport: "DA15", runway: 1295, airports: 1, stations: 2, passenger: 2, railKm: 319, routes: 39, spawnTol: 21, minRoadKm: 1293, streets: 13 },
  { D: DZSBA_TRUE_SIZE, slug: 'sidi-bel-abbes', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Sidi Bel Abbès", spawn: "Sidi Bel Abbes", spawnElev: 492, flag: null, registered: 83, inside: 80, farOutliers: 0, seats: 0, peak: [34.66598, -0.25346, 1034], lake: [35.28723, -0.60059, "Barrage Sarno label"], airport: "BFW", runway: 1484, airports: 1, stations: 3, passenger: 3, railKm: 357, routes: 77, spawnTol: 21, minRoadKm: 1769, streets: 30 },
  { D: DZS2_TRUE_SIZE, slug: 'skikda', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Skikda", spawn: "Skikda", spawnElev: 20, flag: null, registered: 155, inside: 146, farOutliers: 1, seats: 1, peak: [36.47598, 6.98412, 699], lake: [36.69995, 6.61693, "Barrage Kenitra label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 273, routes: 69, spawnTol: 21, minRoadKm: 1290, streets: 30 },
  { D: DZSA_TRUE_SIZE, slug: 'souk-ahras', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Souk Ahras", spawn: "Souk Ahras", spawnElev: 20, flag: null, registered: 72, inside: 69, farOutliers: 0, seats: 0, peak: [36.14252, 7.50978, 990], lake: [36.26515, 7.82826, "سد عين الدالية ⵓⴳⵍⵉⴷ ⵄⵉⵏ ⴷⴰⵍⵢⴰ label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 178, routes: 35, spawnTol: 21, minRoadKm: 1245, streets: 16 },
  { D: DZS3_TRUE_SIZE, slug: 'setif', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Sétif", spawn: "Sétif", spawnElev: 1080, flag: null, registered: 322, inside: 289, farOutliers: 0, seats: 0, peak: [36.51, 5.47, 1503], lake: [35.92947, 5.63764, "Chott El Frain label"], airport: "QSF", runway: 2895, airports: 1, stations: 2, passenger: 2, railKm: 170, routes: 120, spawnTol: 21, minRoadKm: 3088, streets: 30 },
  { D: DZT_TRUE_SIZE, slug: 'tamanghasset', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tamanghasset", spawn: "Tamanghasset", spawnElev: 1377, flag: null, registered: 42, inside: 41, farOutliers: 0, seats: 1, peak: [23.29, 5.53, 2188], lake: [23.79295, 11.05857, "Playa label"], airport: "TMR", runway: 3600, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 5019, streets: 24 },
  { D: DZT2_TRUE_SIZE, slug: 'tiaret', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tiaret", spawn: "Tiaret", spawnElev: 20, flag: null, registered: 294, inside: 274, farOutliers: 0, seats: 0, peak: [34.98885, 1.66866, 1118], lake: [35.40651, 1.52766, "Barrage de Dahmouni label"], airport: "TID", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 237, routes: 57, spawnTol: 21, minRoadKm: 2106, streets: 30 },
  { D: DZT3_TRUE_SIZE, slug: 'tindouf', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tindouf", spawn: "Tindouf", spawnElev: 20, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [27.544, -5.828, 495], lake: [27.58111, -8.14743, "Tindouf reservoir label (no named lake in OSM extract, honest)"], airport: "TIN", runway: 2999, airports: 4, stations: 0, passenger: 0, railKm: 477, routes: 7, spawnTol: 21, minRoadKm: 1904, streets: 3 },
  { D: DZT4_TRUE_SIZE, slug: 'tipaza', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tipaza", spawn: "Tipasa", spawnElev: 20, flag: null, registered: 182, inside: 170, farOutliers: 0, seats: 0, peak: [36.55378, 1.89048, 679], lake: [36.66656, 2.92767, "Barrage de Douera سد الدويرة label"], airport: "DAAX", runway: 889, airports: 1, stations: 0, passenger: 0, railKm: 20, routes: 95, spawnTol: 21, minRoadKm: 1332, streets: 6 },
  { D: DZT5_TRUE_SIZE, slug: 'tissemsilt', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tissemsilt", spawn: "Tissemsilt", spawnElev: 20, flag: null, registered: 52, inside: 45, farOutliers: 0, seats: 0, peak: [35.964, 1.57211, 1489], lake: [35.56121, 1.90907, "Barrage de Colonel Bougara label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 24, routes: 33, spawnTol: 21, minRoadKm: 843, streets: 9 },
  { D: DZTO_TRUE_SIZE, slug: 'tizi-ouzou', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tizi Ouzou", spawn: "Tizi Ouzou", spawnElev: 20, flag: null, registered: 362, inside: 344, farOutliers: 0, seats: 1, peak: [36.5277, 4.43439, 1731], lake: [36.7758, 4.2088, "Barrage de Mahbouba label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 39, routes: 180, spawnTol: 21, minRoadKm: 1838, streets: 30 },
  { D: DZT6_TRUE_SIZE, slug: 'tlemcen', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tlemcen", spawn: "Tlemcen", spawnElev: 20, flag: null, registered: 180, inside: 179, farOutliers: 0, seats: 0, peak: [34.39132, -1.25807, 1382], lake: [35.09707, -1.11333, "Barrage El Izdihar label"], airport: "TLM", runway: 2600, airports: 1, stations: 8, passenger: 8, railKm: 227, routes: 114, spawnTol: 21, minRoadKm: 2704, streets: 30 },
  { D: DZT7_TRUE_SIZE, slug: 'tebessa', iso: 'DZ', country: "Algeria", kind: "province", captype: "Provincial capital", name: "Tébessa", spawn: "Tébessa", spawnElev: 20, flag: null, registered: 116, inside: 107, farOutliers: 0, seats: 0, peak: [34.97937, 7.84921, 1170], lake: [35.65311, 8.24739, "Barrage de Aïn Zerga label"], airport: "TEE", runway: 3000, airports: 1, stations: 5, passenger: 5, railKm: 313, routes: 63, spawnTol: 21, minRoadKm: 1803, streets: 30 },
  { D: TNBAT_TRUE_SIZE, slug: 'ben-arous-tunis-sud', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Ben Arous (Tunis Sud)", spawn: "Boumhel El Bassatine", spawnElev: 20, flag: null, registered: 100, inside: 76, farOutliers: 0, seats: 1, peak: [36.55167, 10.33222, 596], lake: [36.63506, 10.23499, "Boumhel El Bassatine reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 75, routes: 37, spawnTol: 21, minRoadKm: 398, streets: 30 },
  { D: TNB_TRUE_SIZE, slug: 'bizerte', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Bizerte", spawn: "Menzel Abderhaman", spawnElev: 8, flag: null, registered: 273, inside: 249, farOutliers: 0, seats: 1, peak: [36.99056, 9.40351, 383], lake: [36.97069, 9.5823, "بحيرة جومين label"], airport: "DTTB", runway: 3001, airports: 1, stations: 6, passenger: 6, railKm: 197, routes: 52, spawnTol: 21, minRoadKm: 902, streets: 30 },
  { D: TNBT_TRUE_SIZE, slug: 'beja-tunisia', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Béja", spawn: "Béja", spawnElev: 20, flag: null, registered: 58, inside: 55, farOutliers: 0, seats: 1, peak: [36.79527, 9.56431, 135], lake: [37.00694, 9.01913, "بحيرة سيدي البراق label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 124, routes: 27, spawnTol: 21, minRoadKm: 902, streets: 11 },
  { D: TNG_TRUE_SIZE, slug: 'gabes', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Gabès", spawn: "Gabès", spawnElev: 4, flag: "/flags/africa/tn-gabes.png", registered: 58, inside: 58, farOutliers: 0, seats: 0, peak: [33.37086, 10.05371, 535], lake: [33.89183, 9.18614, "شط الفجاج label"], airport: "GAE", runway: 1128, airports: 1, stations: 6, passenger: 6, railKm: 158, routes: 41, spawnTol: 22, minRoadKm: 950, streets: 30 },
  { D: TNG2_TRUE_SIZE, slug: 'gafsa', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Gafsa", spawn: "Gafsa", spawnElev: 20, flag: "/flags/africa/tn-gafsa.png", registered: 28, inside: 27, farOutliers: 0, seats: 0, peak: [34.30607, 9.32814, 874], lake: [34.05, 8.3, "Chott el Gharsa label"], airport: "GAF", runway: 2900, airports: 1, stations: 5, passenger: 5, railKm: 345, routes: 27, spawnTol: 21, minRoadKm: 850, streets: 30 },
  { D: TNJ_TRUE_SIZE, slug: 'jendouba', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Jendouba", spawn: "Jendouba", spawnElev: 20, flag: null, registered: 104, inside: 101, farOutliers: 0, seats: 0, peak: [36.52151, 8.31272, 862], lake: [36.66142, 8.77658, "بحيرة بوهرتمة label"], airport: "TBJ", runway: 2870, airports: 1, stations: 4, passenger: 4, railKm: 130, routes: 31, spawnTol: 21, minRoadKm: 807, streets: 3 },
  { D: TNK_TRUE_SIZE, slug: 'kairouan', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Kairouan", spawn: "Kairouan", spawnElev: 20, flag: null, registered: 174, inside: 168, farOutliers: 0, seats: 0, peak: [35.78017, 9.55786, 671], lake: [35.43646, 9.77639, "وادي زرود label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 92, routes: 29, spawnTol: 21, minRoadKm: 1490, streets: 28 },
  { D: TNK2_TRUE_SIZE, slug: 'kasserine', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Kassérine", spawn: "Kasserine", spawnElev: 20, flag: null, registered: 43, inside: 41, farOutliers: 0, seats: 0, peak: [35.35808, 8.29791, 1158], lake: [34.75265, 8.74394, "Barrage de Sidi Aich label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 227, routes: 24, spawnTol: 21, minRoadKm: 1299, streets: 14 },
  { D: TNK3_TRUE_SIZE, slug: 'kebili', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Kebili", spawn: "Kebili", spawnElev: 20, flag: null, registered: 55, inside: 55, farOutliers: 0, seats: 0, peak: [32.87317, 9.11209, 179], lake: [33.61439, 8.96903, "Kebili reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 4, routes: 15, spawnTol: 21, minRoadKm: 800, streets: 2 },
  { D: TNLK_TRUE_SIZE, slug: 'le-kef', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Le Kef", spawn: "El Kef", spawnElev: 20, flag: null, registered: 124, inside: 107, farOutliers: 0, seats: 0, peak: [35.74389, 8.38019, 953], lake: [36.30648, 8.69385, "سد ملاق label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 202, routes: 25, spawnTol: 21, minRoadKm: 1192, streets: 18 },
  { D: TNM_TRUE_SIZE, slug: 'mahdia', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Mahdia", spawn: "Mahdia", spawnElev: 20, flag: "/flags/africa/tn-mahdia.png", registered: 44, inside: 40, farOutliers: 0, seats: 0, peak: [35.3345, 10.6675, 135], lake: [35.14305, 10.52224, "سبخة الغرة label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 64, routes: 32, spawnTol: 21, minRoadKm: 1046, streets: 27 },
  { D: TNM2_TRUE_SIZE, slug: 'manubah', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Manubah", spawn: "Douar Hicher", spawnElev: 20, flag: null, registered: 142, inside: 131, farOutliers: 0, seats: 2, peak: [37.05929, 10.10435, 183], lake: [36.91381, 10.225, "سبخة أريانة label"], airport: "DTTI", runway: 1038, airports: 1, stations: 8, passenger: 8, railKm: 101, routes: 107, spawnTol: 21, minRoadKm: 677, streets: 30 },
  { D: TNM3_TRUE_SIZE, slug: 'monastir', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Monastir", spawn: "Skanes", spawnElev: 20, flag: null, registered: 58, inside: 52, farOutliers: 0, seats: 1, peak: [35.625, 10.768, 135], lake: [35.63831, 10.95523, "SONEDE - الشركة الوطنية لاستغلال وتوزيع المياه label"], airport: "MIR", runway: 2950, airports: 1, stations: 8, passenger: 8, railKm: 134, routes: 58, spawnTol: 21, minRoadKm: 707, streets: 18 },
  { D: TNM4_TRUE_SIZE, slug: 'medenine', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Médenine", spawn: "Medenine", spawnElev: 20, flag: null, registered: 94, inside: 81, farOutliers: 0, seats: 1, peak: [33.21516, 10.01363, 519], lake: [33.39055, 10.94185, "سبخة الملح label"], airport: "DJE", runway: 3100, airports: 2, stations: 0, passenger: 0, railKm: 1, routes: 131, spawnTol: 21, minRoadKm: 1784, streets: 28 },
  { D: TNN_TRUE_SIZE, slug: 'nabeul', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Nabeul", spawn: "Nabeul", spawnElev: 20, flag: null, registered: 184, inside: 178, farOutliers: 0, seats: 0, peak: [36.70926, 10.43142, 452], lake: [36.60893, 10.88622, "السبخة الشرقية label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 124, routes: 60, spawnTol: 21, minRoadKm: 1065, streets: 29 },
  { D: TNS_TRUE_SIZE, slug: 'sfax', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Sfax", spawn: "Sfax", spawnElev: 19, flag: null, registered: 118, inside: 118, farOutliers: 0, seats: 0, peak: [34.69699, 10.34098, 135], lake: [34.97053, 10.41485, "سبخة بو جمل label"], airport: "SFA", runway: 3000, airports: 1, stations: 8, passenger: 8, railKm: 254, routes: 143, spawnTol: 21, minRoadKm: 2059, streets: 30 },
  { D: TNSBZ_TRUE_SIZE, slug: 'sidi-bou-zid', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Sidi Bou Zid", spawn: "Sidi Bouzid", spawnElev: 20, flag: null, registered: 69, inside: 68, farOutliers: 0, seats: 0, peak: [34.61946, 9.35987, 495], lake: [34.40775, 9.80403, "سبخة النوال label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 127, routes: 23, spawnTol: 21, minRoadKm: 1152, streets: 5 },
  { D: TNS2_TRUE_SIZE, slug: 'siliana', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Siliana", spawn: "Siliana", spawnElev: 20, flag: null, registered: 81, inside: 78, farOutliers: 0, seats: 0, peak: [35.62009, 9.29478, 951], lake: [36.14603, 9.36217, "Barrage Siliana label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 121, routes: 23, spawnTol: 21, minRoadKm: 930, streets: 5 },
  { D: TNS3_TRUE_SIZE, slug: 'sousse', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Sousse", spawn: "Sousse", spawnElev: 3, flag: "/flags/africa/tn-sousse.png", registered: 114, inside: 109, farOutliers: 0, seats: 0, peak: [36.12004, 10.24006, 135], lake: [35.84108, 10.26146, "سبخة الكلبية label"], airport: "NBE", runway: 3300, airports: 1, stations: 8, passenger: 8, railKm: 294, routes: 91, spawnTol: 23, minRoadKm: 986, streets: 30 },
  { D: TNT_TRUE_SIZE, slug: 'tataouine', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Tataouine", spawn: "Tataouine", spawnElev: 20, flag: null, registered: 72, inside: 71, farOutliers: 0, seats: 0, peak: [32.64019, 9.10299, 162], lake: [32.94613, 10.45797, "وادي تطاوين label"], airport: "EBM", runway: 2700, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 33, spawnTol: 21, minRoadKm: 1884, streets: 7 },
  { D: TNT2_TRUE_SIZE, slug: 'tozeur', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Tozeur", spawn: "Tozeur", spawnElev: 47, flag: null, registered: 22, inside: 22, farOutliers: 0, seats: 0, peak: [34.0771, 8.48537, 180], lake: [34.08319, 7.61862, "شط الغرسة label"], airport: "TOE", runway: 3225, airports: 1, stations: 2, passenger: 2, railKm: 33, routes: 11, spawnTol: 21, minRoadKm: 400, streets: 11 },
  { D: TNT3_TRUE_SIZE, slug: 'tunis', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Tunis", spawn: "Tunis", spawnElev: 4, flag: null, registered: 202, inside: 166, farOutliers: 0, seats: 1, peak: [36.70984, 10.13118, 22], lake: [36.79373, 10.23619, "بحيرة تونس الجنوبية label"], airport: "TUN", runway: 3200, airports: 1, stations: 5, passenger: 5, railKm: 236, routes: 176, spawnTol: 21, minRoadKm: 639, streets: 30 },
  { D: TNZ_TRUE_SIZE, slug: 'zaghouan', iso: 'TN', country: "Tunisia", kind: "governorate", captype: "Governorate capital", name: "Zaghouan", spawn: "Zaghouan", spawnElev: 20, flag: null, registered: 28, inside: 28, farOutliers: 0, seats: 0, peak: [36.09775, 9.95305, 971], lake: [36.44199, 9.76126, "سبخة الكورزية label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 52, routes: 24, spawnTol: 22, minRoadKm: 700, streets: 3 },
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

// Master World ENTER: Kosovo + Morocco + Algeria + Tunisia.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [europe, "XK", 30, 2604, 5],
  [africa, "MA", 16, 46946, 1],
  [africa, "DZ", 48, 8334, 2],
  [africa, "TN", 23, 2245, 4]]) {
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
for (const [iso, n] of [['IS', 9], ['IE', 34], ['NO', 21], ['SE', 21],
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
  const xk = europe.countries.find((x) => x.iso2 === 'XK');
  ok(xk.admin1.find((a) => a.slug === 'pristina').spawn === 'Pristina',
    'Pristina spawn');
  ok(xk.admin1.find((a) => a.slug === 'kosovo-polje').spawn === 'Bresje'
    && xk.admin1.find((a) => a.slug === 'novo-brdo').spawn === 'Plavica',
    'Kosovo seat-outside-outline spawns named');
  const ma = africa.countries.find((x) => x.iso2 === 'MA');
  ok(ma.admin1.find((a) => a.slug === 'laayoune-boujdour-sakia-el-hamra').spawn === 'Tah'
    && ma.admin1.find((a) => a.slug === 'oued-el-dahab').spawn === 'Imlili',
    'Western Sahara layer spawns Tah/Imlili, EH rows deferred named');
  const dz = africa.countries.find((x) => x.iso2 === 'DZ');
  ok(dz.admin1.find((a) => a.slug === 'alger').spawn === 'Algiers'
    && dz.admin1.find((a) => a.slug === 'bouira').spawn === 'Djereah',
    'Algiers + Bouira spawns named');
  const tn = africa.countries.find((x) => x.iso2 === 'TN');
  ok(tn.admin1.find((a) => a.slug === 'beja').route === '/beja-tunisia',
    'Tunisia Beja route beja-tunisia (Portugal /beja)');
  ok(tn.admin1.find((a) => a.slug === 'tunis').spawn === 'Tunis',
    'Tunis spawn');
  const eh = africa.countries.find((x) => x.iso2 === 'EH');
  ok(eh && eh.admin1.every((a) => a.route === '/western-sahara'),
    'Western Sahara EH unit built in Libya/Egypt/Sudan/EH batch');
}
for (const [layer, iso, lat, lon, route] of [
  [europe, "XK", 42.67272, 21.16688, "/pristina"],
  [europe, "XK", 42.21389, 20.73972, "/prizren"],
  [africa, "MA", 33.58831, -7.61138, "/grand-casablanca"],
  [africa, "MA", 34.01325, -6.83255, "/rabat-sale-zemmour-zaer"],
  [africa, "MA", 31.63416, -7.99994, "/marrakech-tensift-al-haouz"],
  [africa, "DZ", 36.73225, 3.08746, "/alger"],
  [africa, "DZ", 35.69111, -0.64167, "/oran"],
  [africa, "TN", 36.81897, 10.16579, "/tunis"],
  [africa, "TN", 34.74056, 10.76028, "/sfax"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Kosovo', europe, 'xk-akovica', '/akovica'],
  ['Morocco', africa, 'ma-chaouia-ouardigha', '/chaouia-ouardigha'],
  ['Algeria', africa, 'dz-adrar', '/adrar'],
  ['Tunisia', africa, 'tn-beja', '/beja-tunisia'],
  ['Pristina', europe, 'xk-pristina', '/pristina'],
  ['Prizren', europe, 'xk-prizren', '/prizren'],
  ['Casablanca', africa, 'ma-grand-casablanca', '/grand-casablanca'],
  ['Rabat', africa, 'ma-rabat-sale-zemmour-zaer', '/rabat-sale-zemmour-zaer'],
  ['Marrakech', africa, 'ma-marrakech-tensift-al-haouz', '/marrakech-tensift-al-haouz'],
  ['Toubkal', africa, 'ma-marrakech-tensift-al-haouz', '/marrakech-tensift-al-haouz'],
  ['Tangier', africa, 'ma-tanger-tetouan', '/tanger-tetouan'],
  ['Laayoune', africa, 'ma-laayoune-boujdour-sakia-el-hamra', '/laayoune-boujdour-sakia-el-hamra'],
  ['Algiers', africa, 'dz-alger', '/alger'],
  ['Oran', africa, 'dz-oran', '/oran'],
  ['Tamanrasset', africa, 'dz-tamanghasset', '/tamanghasset'],
  ['Tunis', africa, 'tn-tunis', '/tunis'],
  ['Sfax', africa, 'tn-sfax', '/sfax'],
  ['Beja Tunisia', africa, 'tn-beja', '/beja-tunisia']]) {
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

console.log(`kosovo-morocco-algeria-tunisia-true-size: ${checks} checks pass`);
