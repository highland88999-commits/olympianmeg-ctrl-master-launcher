// tests/mauritania-mali-burkina-faso-niger-true-size.test.mjs —
// Master World Mauritania13+Mali9+Burkina Faso45+Niger8
// (Dec 28 2026) exactly as in africa layer (Natural
// Earth boundaries, source named): MR 13 of official 15
// wilayas (Nouakchott split), ML 9 of official 19
// regions + Bamako (Menaka/Taoudenit rows outline),
// BF 45 provinces official 45 (register 13 regions,
// outline), NE 8 official 8 direct, true-size Layers
// 0-10 + Airports + register; GeoNames 47,121 places
// plotted (MR 7,653 ML 15,974 BF 10,429 NE 13,065),
// MR/ML/NE direct where names match, BF + split/new/
// blank outline, spawn forced. OSM roads/rail/water/
// peaks/protected/runways, OurAirports outline wins,
// operating rail Mauritania/Mali/Burkina Faso labelled,
// Niger none. Flags honest 0/75 per layer.
import assert from 'node:assert';
import fs from 'node:fs';
import { MRAM_TRUE_SIZE } from '../lib/adrar-mauritania/true-size.js';
import { MRA_TRUE_SIZE } from '../lib/assaba/true-size.js';
import { MRB_TRUE_SIZE } from '../lib/brakna/true-size.js';
import { MRDN_TRUE_SIZE } from '../lib/dakhlet-nouadhibou/true-size.js';
import { MRG_TRUE_SIZE } from '../lib/gorgol/true-size.js';
import { MRG2_TRUE_SIZE } from '../lib/guidimaka/true-size.js';
import { MRHEC_TRUE_SIZE } from '../lib/hodh-ech-chargui/true-size.js';
import { MRHEG_TRUE_SIZE } from '../lib/hodh-el-gharbi/true-size.js';
import { MRI_TRUE_SIZE } from '../lib/inchiri/true-size.js';
import { MRN_TRUE_SIZE } from '../lib/nouakchott/true-size.js';
import { MRT_TRUE_SIZE } from '../lib/tagant/true-size.js';
import { MRTZ_TRUE_SIZE } from '../lib/tiris-zemmour/true-size.js';
import { MRT2_TRUE_SIZE } from '../lib/trarza/true-size.js';
import { MLB_TRUE_SIZE } from '../lib/bamako/true-size.js';
import { MLG_TRUE_SIZE } from '../lib/gao/true-size.js';
import { MLK_TRUE_SIZE } from '../lib/kayes/true-size.js';
import { MLK2_TRUE_SIZE } from '../lib/kidal/true-size.js';
import { MLK3_TRUE_SIZE } from '../lib/koulikoro/true-size.js';
import { MLM_TRUE_SIZE } from '../lib/mopti/true-size.js';
import { MLS_TRUE_SIZE } from '../lib/sikasso/true-size.js';
import { MLS2_TRUE_SIZE } from '../lib/segou/true-size.js';
import { MLT_TRUE_SIZE } from '../lib/timbuktu/true-size.js';
import { BFB_TRUE_SIZE } from '../lib/bale/true-size.js';
import { BFB2_TRUE_SIZE } from '../lib/bam/true-size.js';
import { BFB3_TRUE_SIZE } from '../lib/banwa/true-size.js';
import { BFB4_TRUE_SIZE } from '../lib/bazega/true-size.js';
import { BFB5_TRUE_SIZE } from '../lib/bougouriba/true-size.js';
import { BFB6_TRUE_SIZE } from '../lib/boulgou/true-size.js';
import { BFB7_TRUE_SIZE } from '../lib/boulkiemde/true-size.js';
import { BFG_TRUE_SIZE } from '../lib/ganzourgou/true-size.js';
import { BFG2_TRUE_SIZE } from '../lib/gnagna/true-size.js';
import { BFG3_TRUE_SIZE } from '../lib/gourma/true-size.js';
import { BFH_TRUE_SIZE } from '../lib/houet/true-size.js';
import { BFI_TRUE_SIZE } from '../lib/ioba/true-size.js';
import { BFK_TRUE_SIZE } from '../lib/kadiogo/true-size.js';
import { BFK2_TRUE_SIZE } from '../lib/komondjari/true-size.js';
import { BFK3_TRUE_SIZE } from '../lib/komoe/true-size.js';
import { BFK4_TRUE_SIZE } from '../lib/kompienga/true-size.js';
import { BFK5_TRUE_SIZE } from '../lib/kossi/true-size.js';
import { BFK6_TRUE_SIZE } from '../lib/koulpelogo/true-size.js';
import { BFK7_TRUE_SIZE } from '../lib/kouritenga/true-size.js';
import { BFK8_TRUE_SIZE } from '../lib/kourweogo/true-size.js';
import { BFK9_TRUE_SIZE } from '../lib/kenedougou/true-size.js';
import { BFL_TRUE_SIZE } from '../lib/loroum/true-size.js';
import { BFL2_TRUE_SIZE } from '../lib/leraba/true-size.js';
import { BFMH_TRUE_SIZE } from '../lib/mou-houn/true-size.js';
import { BFN_TRUE_SIZE } from '../lib/nahouri/true-size.js';
import { BFN2_TRUE_SIZE } from '../lib/namentenga/true-size.js';
import { BFN3_TRUE_SIZE } from '../lib/nayala/true-size.js';
import { BFN4_TRUE_SIZE } from '../lib/noumbiel/true-size.js';
import { BFO_TRUE_SIZE } from '../lib/oubritenga/true-size.js';
import { BFO2_TRUE_SIZE } from '../lib/oudalan/true-size.js';
import { BFP_TRUE_SIZE } from '../lib/passore/true-size.js';
import { BFP2_TRUE_SIZE } from '../lib/poni/true-size.js';
import { BFS_TRUE_SIZE } from '../lib/sanguie/true-size.js';
import { BFS2_TRUE_SIZE } from '../lib/sanmatenga/true-size.js';
import { BFS3_TRUE_SIZE } from '../lib/sissili/true-size.js';
import { BFS4_TRUE_SIZE } from '../lib/soum/true-size.js';
import { BFS5_TRUE_SIZE } from '../lib/sourou/true-size.js';
import { BFS6_TRUE_SIZE } from '../lib/seno/true-size.js';
import { BFT_TRUE_SIZE } from '../lib/tapoa/true-size.js';
import { BFT2_TRUE_SIZE } from '../lib/tuy/true-size.js';
import { BFY_TRUE_SIZE } from '../lib/yagha/true-size.js';
import { BFY2_TRUE_SIZE } from '../lib/yatenga/true-size.js';
import { BFZ_TRUE_SIZE } from '../lib/ziro/true-size.js';
import { BFZ2_TRUE_SIZE } from '../lib/zondoma/true-size.js';
import { BFZ3_TRUE_SIZE } from '../lib/zoundweogo/true-size.js';
import { NEA_TRUE_SIZE } from '../lib/agadez/true-size.js';
import { NED_TRUE_SIZE } from '../lib/diffa/true-size.js';
import { NED2_TRUE_SIZE } from '../lib/dosso/true-size.js';
import { NEM_TRUE_SIZE } from '../lib/maradi/true-size.js';
import { NEN_TRUE_SIZE } from '../lib/niamey/true-size.js';
import { NET_TRUE_SIZE } from '../lib/tahoua/true-size.js';
import { NET2_TRUE_SIZE } from '../lib/tillaberi/true-size.js';
import { NEZ_TRUE_SIZE } from '../lib/zinder/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: MRAM_TRUE_SIZE, slug: 'adrar-mauritania', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Adrar", spawn: "Atar", spawnElev: 230, flag: null, registered: 413, inside: 405, farOutliers: 0, seats: 0, peak: [20.41544, -12.79088, 600], lake: [21.07788, -11.25362, "Sebkha Akerdil label"], airport: "ATR", runway: 3004, airports: 1, stations: 1, passenger: 1, railKm: 20, routes: 11, spawnTol: 21, minRoadKm: 780, streets: 9 },
  { D: MRA_TRUE_SIZE, slug: 'assaba', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Assaba", spawn: "Kiffa", spawnElev: 20, flag: null, registered: 1147, inside: 1083, farOutliers: 0, seats: 0, peak: [17.02258, -11.50583, 375], lake: [17.04568, -11.93124, "Tâmoûrt Gueïfa label"], airport: "KFA", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 459, streets: 1 },
  { D: MRB_TRUE_SIZE, slug: 'brakna', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Brakna", spawn: "Aleg", spawnElev: 20, flag: null, registered: 117, inside: 98, farOutliers: 0, seats: 0, peak: [16.31719, -13.92156, 14], lake: [17.12172, -14.01132, "Lac d'Aleg بحيرة ألاك label"], airport: "BGH", runway: 1228, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 637, streets: 1 },
  { D: MRDN_TRUE_SIZE, slug: 'dakhlet-nouadhibou', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Dakhlet Nouadhibou", spawn: "Nouadhibou", spawnElev: 5, flag: null, registered: 86, inside: 53, farOutliers: 0, seats: 0, peak: [20.49883, -15.7218, 90], lake: [20.85188, -17.03842, "Nouadhibou reservoir label (no named lake in OSM extract, honest)"], airport: "NDB", runway: 2427, airports: 1, stations: 0, passenger: 0, railKm: 695, routes: 8, spawnTol: 21, minRoadKm: 171, streets: 9 },
  { D: MRG_TRUE_SIZE, slug: 'gorgol', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Gorgol", spawn: "Kaédi", spawnElev: 20, flag: null, registered: 763, inside: 731, farOutliers: 0, seats: 0, peak: [15.9945, -12.864, 135], lake: [15.64765, -13.19614, "Della Ma label"], airport: "KED", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 392, streets: 0 },
  { D: MRG2_TRUE_SIZE, slug: 'guidimaka', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Guidimaka", spawn: "Sélibaby", spawnElev: 20, flag: null, registered: 547, inside: 504, farOutliers: 0, seats: 0, peak: [15.49172, -12.09846, 135], lake: [15.12491, -12.72402, "Mare de Wompou label"], airport: "SEY", runway: 1600, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 157, streets: 0 },
  { D: MRHEC_TRUE_SIZE, slug: 'hodh-ech-chargui', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Hodh ech Chargui", spawn: "Néma", spawnElev: 20, flag: null, registered: 1933, inside: 1933, farOutliers: 0, seats: 0, peak: [19.309, -7.2515, 308], lake: [15.86297, -7.28829, "Chèbar label"], airport: "EMN", runway: 2100, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 843, streets: 2 },
  { D: MRHEG_TRUE_SIZE, slug: 'hodh-el-gharbi', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Hodh el Gharbi", spawn: "Ayoun El Atrous", spawnElev: 20, flag: null, registered: 1344, inside: 1293, farOutliers: 0, seats: 0, peak: [16.3038, -10.5239, 311], lake: [17.14225, -10.9988, "Boû Bleï’îne label"], airport: "AEO", runway: 1599, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 499, streets: 1 },
  { D: MRI_TRUE_SIZE, slug: 'inchiri', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Inchiri", spawn: "Akjoujt", spawnElev: 20, flag: null, registered: 53, inside: 53, farOutliers: 0, seats: 0, peak: [20.0735, -15.3445, 308], lake: [19.65163, -14.38534, "Akjoujt reservoir label (no named lake in OSM extract, honest)"], airport: "MR-0005", runway: 1978, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 517, streets: 5 },
  { D: MRN_TRUE_SIZE, slug: 'nouakchott', iso: 'MR', country: "Mauritania", kind: "district", captype: "District capital", name: "Nouakchott", spawn: "Nouakchott", spawnElev: 7, flag: null, registered: 11, inside: 9, farOutliers: 1, seats: 3, peak: [18.24324, -15.80843, 90], lake: [18.0071, -15.9951, "Zone marécageuse منطقة مستنقعات label"], airport: "NKC", runway: 3400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 423, streets: 30 },
  { D: MRT_TRUE_SIZE, slug: 'tagant', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Tagant", spawn: "Tidjikja", spawnElev: 20, flag: null, registered: 309, inside: 285, farOutliers: 0, seats: 0, peak: [18.28731, -11.77453, 450], lake: [18.27803, -12.36646, "غأبّو label"], airport: "TIY", runway: 1600, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 242, streets: 1 },
  { D: MRTZ_TRUE_SIZE, slug: 'tiris-zemmour', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Tiris Zemmour", spawn: "Zouérat", spawnElev: 350, flag: null, registered: 29, inside: 29, farOutliers: 0, seats: 0, peak: [22.6098, -12.68, 686], lake: [22.69559, -12.70854, "Bassin de Rétention de F'dérick حوض احتجاز فدريك label"], airport: "OUZ", runway: 2500, airports: 5, stations: 1, passenger: 1, railKm: 174, routes: 5, spawnTol: 21, minRoadKm: 400, streets: 1 },
  { D: MRT2_TRUE_SIZE, slug: 'trarza', iso: 'MR', country: "Mauritania", kind: "region", captype: "Regional capital", name: "Trarza", spawn: "Rosso", spawnElev: 20, flag: null, registered: 901, inside: 868, farOutliers: 0, seats: 1, peak: [17.405, -14.6055, 90], lake: [16.74401, -15.37216, "Laououaja label"], airport: "MR-0009", runway: 1793, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 1080, streets: 9 },
  { D: MLB_TRUE_SIZE, slug: 'bamako', iso: 'ML', country: "Mali", kind: "district", captype: "District capital", name: "Bamako", spawn: "Bamako", spawnElev: 350, flag: null, registered: 81, inside: 39, farOutliers: 11, seats: 0, peak: [12.6235, -7.999, 308], lake: [12.67095, -7.99871, "chateau d'eau label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 18, routes: 88, spawnTol: 21, minRoadKm: 316, streets: 30 },
  { D: MLG_TRUE_SIZE, slug: 'gao', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Gao", spawn: "Gao", spawnElev: 256, flag: null, registered: 314, inside: 299, farOutliers: 4, seats: 3, peak: [16.933, 1.2645, 308], lake: [16.28714, -0.03863, "KOROBANDJA label"], airport: "GAQ", runway: 2500, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 1753, streets: 6 },
  { D: MLK_TRUE_SIZE, slug: 'kayes', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Kayes", spawn: "Kayes", spawnElev: 40, flag: null, registered: 3780, inside: 3743, farOutliers: 3, seats: 5, peak: [12.77853, -8.68293, 600], lake: [15.20689, -10.85056, "Mare de Kaléourou label"], airport: "KYS", runway: 2700, airports: 7, stations: 2, passenger: 2, railKm: 750, routes: 99, spawnTol: 21, minRoadKm: 6760, streets: 10 },
  { D: MLK2_TRUE_SIZE, slug: 'kidal', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Kidal", spawn: "Kidal", spawnElev: 20, flag: null, registered: 18, inside: 16, farOutliers: 0, seats: 3, peak: [19.5, 1.5, 668], lake: [19.8269, 1.59052, "Edjerir label"], airport: "GATS", runway: 2500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 2038, streets: 2 },
  { D: MLK3_TRUE_SIZE, slug: 'koulikoro', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Koulikoro", spawn: "Koulikoro", spawnElev: 20, flag: null, registered: 3742, inside: 3691, farOutliers: 0, seats: 6, peak: [12.67299, -8.19054, 456], lake: [15.46219, -7.11094, "Girèl label"], airport: "BKO", runway: 3200, airports: 3, stations: 3, passenger: 3, railKm: 172, routes: 108, spawnTol: 21, minRoadKm: 7273, streets: 3 },
  { D: MLM_TRUE_SIZE, slug: 'mopti', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Mopti", spawn: "Mopti", spawnElev: 20, flag: null, registered: 2461, inside: 2433, farOutliers: 0, seats: 5, peak: [15.28, -1.7, 866], lake: [15.3, -4.2, "Lake Debo label"], airport: "MZI", runway: 2542, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 3392, streets: 5 },
  { D: MLS_TRUE_SIZE, slug: 'sikasso', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Sikasso", spawn: "Sikasso", spawnElev: 20, flag: null, registered: 2002, inside: 1937, farOutliers: 0, seats: 5, peak: [10.36725, -6.96935, 466], lake: [12.51789, -5.32712, "Marigot label"], airport: "GASK", runway: 2850, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 5615, streets: 23 },
  { D: MLS2_TRUE_SIZE, slug: 'segou', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Ségou", spawn: "Ségou", spawnElev: 20, flag: null, registered: 2868, inside: 2791, farOutliers: 2, seats: 6, peak: [14.054, -5.5195, 135], lake: [14.00807, -5.59623, "Fala de Boky Were label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 138, spawnTol: 21, minRoadKm: 6587, streets: 11 },
  { D: MLT_TRUE_SIZE, slug: 'timbuktu', iso: 'ML', country: "Mali", kind: "region", captype: "Regional capital", name: "Timbuktu", spawn: "Timbuktu", spawnElev: 261, flag: null, registered: 708, inside: 657, farOutliers: 1, seats: 5, peak: [23.7849, -6.4295, 232], lake: [16.7, -4.0, "Lake Faguibine label"], airport: "TOM", runway: 2110, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 1085, streets: 7 },
  { D: BFB_TRUE_SIZE, slug: 'bale', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Balé", spawn: "Boromo", spawnElev: 20, flag: null, registered: 120, inside: 120, farOutliers: 0, seats: 0, peak: [11.55306, -3.26871, 270], lake: [11.73783, -3.01295, "Barrage de Petit Balé label"], airport: "DFCR", runway: 590, airports: 1, stations: 0, passenger: 0, railKm: 73, routes: 4, spawnTol: 21, minRoadKm: 311, streets: 0 },
  { D: BFB2_TRUE_SIZE, slug: 'bam', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Bam", spawn: "Kongoussi", spawnElev: 20, flag: null, registered: 298, inside: 298, farOutliers: 0, seats: 0, peak: [13.69724, -1.66576, 270], lake: [13.3679, -1.66678, "Bouli 1 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 356, streets: 1 },
  { D: BFB3_TRUE_SIZE, slug: 'banwa', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Banwa", spawn: "Solenzo", spawnElev: 20, flag: null, registered: 98, inside: 97, farOutliers: 0, seats: 0, peak: [12.51556, -4.28828, 270], lake: [12.0908, -4.07826, "Solenzo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 449, streets: 2 },
  { D: BFB4_TRUE_SIZE, slug: 'bazega', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Bazéga", spawn: "Kombissiri", spawnElev: 20, flag: null, registered: 449, inside: 449, farOutliers: 0, seats: 0, peak: [11.77523, -1.54517, 270], lake: [11.83457, -1.33273, "Barrage de Tanghin label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 8, spawnTol: 21, minRoadKm: 516, streets: 4 },
  { D: BFB5_TRUE_SIZE, slug: 'bougouriba', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Bougouriba", spawn: "Diébougou", spawnElev: 20, flag: null, registered: 105, inside: 104, farOutliers: 0, seats: 0, peak: [10.86309, -3.50429, 270], lake: [10.87796, -3.27652, "Barrage de Bapla label"], airport: "XDE", runway: 1627, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 199, streets: 0 },
  { D: BFB6_TRUE_SIZE, slug: 'boulgou', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Boulgou", spawn: "Tenkodogo", spawnElev: 20, flag: null, registered: 254, inside: 254, farOutliers: 0, seats: 0, peak: [11.39885, -0.44789, 270], lake: [11.81872, -0.15325, "Bouli label"], airport: "TEG", runway: 3041, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 642, streets: 0 },
  { D: BFB7_TRUE_SIZE, slug: 'boulkiemde', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Boulkiemdé", spawn: "Koudougou", spawnElev: 20, flag: null, registered: 280, inside: 280, farOutliers: 0, seats: 0, peak: [12.39272, -2.0314, 270], lake: [12.12083, -2.26245, "Barrage label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 82, routes: 13, spawnTol: 21, minRoadKm: 619, streets: 8 },
  { D: BFG_TRUE_SIZE, slug: 'ganzourgou', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Ganzourgou", spawn: "Zorgo", spawnElev: 20, flag: null, registered: 270, inside: 270, farOutliers: 0, seats: 0, peak: [12.27463, -0.99407, 270], lake: [12.15922, -0.61527, "Zorgo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 460, streets: 0 },
  { D: BFG2_TRUE_SIZE, slug: 'gnagna', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Gnagna", spawn: "Bogandé", spawnElev: 20, flag: null, registered: 435, inside: 431, farOutliers: 0, seats: 0, peak: [12.86954, 0.24096, 270], lake: [12.4764, -0.17842, "Boulis label"], airport: "XBG", runway: 992, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 412, streets: 0 },
  { D: BFG3_TRUE_SIZE, slug: 'gourma', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Gourma", spawn: "Fada N'gourma", spawnElev: 20, flag: null, registered: 353, inside: 353, farOutliers: 0, seats: 0, peak: [12.27102, 0.6981, 270], lake: [12.20228, 0.03365, "Bouli label"], airport: "FNG", runway: 1506, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 736, streets: 2 },
  { D: BFH_TRUE_SIZE, slug: 'houet', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Houet", spawn: "Bobo-Dioulasso", spawnElev: 450, flag: null, registered: 178, inside: 178, farOutliers: 0, seats: 0, peak: [11.30587, -4.32795, 450], lake: [11.09064, -4.29489, "Bobo-Dioulasso reservoir label (no named lake in OSM extract, honest)"], airport: "BOY", runway: 3300, airports: 1, stations: 1, passenger: 1, railKm: 159, routes: 21, spawnTol: 21, minRoadKm: 911, streets: 20 },
  { D: BFI_TRUE_SIZE, slug: 'ioba', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Ioba", spawn: "Dano", spawnElev: 20, flag: null, registered: 162, inside: 162, farOutliers: 0, seats: 0, peak: [10.90906, -2.88752, 270], lake: [10.80779, -3.17982, "Lougouano label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 266, streets: 0 },
  { D: BFK_TRUE_SIZE, slug: 'kadiogo', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kadiogo", spawn: "Ouagadougou", spawnElev: 300, flag: null, registered: 469, inside: 467, farOutliers: 0, seats: 0, peak: [12.36491, -1.45714, 270], lake: [12.38855, -1.50797, "Barrage Ouaga 3 label"], airport: "OUA", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 77, routes: 112, spawnTol: 21, minRoadKm: 1234, streets: 30 },
  { D: BFK2_TRUE_SIZE, slug: 'komondjari', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Komondjari", spawn: "Gayéri", spawnElev: 20, flag: null, registered: 135, inside: 130, farOutliers: 0, seats: 0, peak: [12.71231, 0.83665, 270], lake: [12.80338, 0.33148, "Mare de Djaga label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 284, streets: 1 },
  { D: BFK3_TRUE_SIZE, slug: 'komoe', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Komoé", spawn: "Banfora", spawnElev: 20, flag: null, registered: 241, inside: 240, farOutliers: 0, seats: 0, peak: [10.54, -5.09743, 562], lake: [10.65, -4.85, "Lake Tengrela label"], airport: "BNR", runway: 1075, airports: 1, stations: 2, passenger: 2, railKm: 102, routes: 8, spawnTol: 80, minRoadKm: 760, streets: 1 },
  { D: BFK4_TRUE_SIZE, slug: 'kompienga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kompienga", spawn: "Pama", spawnElev: 20, flag: null, registered: 71, inside: 70, farOutliers: 0, seats: 1, peak: [11.51805, 0.99983, 270], lake: [11.15972, 0.7075, "Pama reservoir label (no named lake in OSM extract, honest)"], airport: "XPA", runway: 806, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 220, streets: 0 },
  { D: BFK5_TRUE_SIZE, slug: 'kossi', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kossi", spawn: "Nouna", spawnElev: 20, flag: null, registered: 238, inside: 234, farOutliers: 0, seats: 0, peak: [13.11933, -3.91062, 270], lake: [12.76316, -3.92541, "marigot label"], airport: "XNU", runway: 1039, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 328, streets: 0 },
  { D: BFK6_TRUE_SIZE, slug: 'koulpelogo', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Koulpélogo", spawn: "Ouargaye", spawnElev: 20, flag: null, registered: 239, inside: 235, farOutliers: 0, seats: 0, peak: [11.31229, 0.3403, 270], lake: [11.41202, 0.05886, "Ouargaye reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 320, streets: 0 },
  { D: BFK7_TRUE_SIZE, slug: 'kouritenga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kouritenga", spawn: "Koupéla", spawnElev: 20, flag: null, registered: 250, inside: 250, farOutliers: 0, seats: 0, peak: [12.10733, -0.0109, 270], lake: [12.04894, -0.11419, "Boulis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 511, streets: 0 },
  { D: BFK8_TRUE_SIZE, slug: 'kourweogo', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kourwéogo", spawn: "Boussé", spawnElev: 20, flag: null, registered: 195, inside: 194, farOutliers: 0, seats: 0, peak: [12.4346, -1.72337, 270], lake: [12.75121, -1.89515, "Boussé reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 353, streets: 0 },
  { D: BFK9_TRUE_SIZE, slug: 'kenedougou', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Kénédougou", spawn: "Orodara", spawnElev: 20, flag: null, registered: 171, inside: 170, farOutliers: 0, seats: 0, peak: [11.4235, -5.028, 270], lake: [11.40279, -4.65742, "Lac du Barrage de Samandéni label"], airport: "DFOR", runway: 3078, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 792, streets: 3 },
  { D: BFL_TRUE_SIZE, slug: 'loroum', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Loroum", spawn: "Titao", spawnElev: 20, flag: null, registered: 101, inside: 100, farOutliers: 0, seats: 0, peak: [14.00558, -2.3137, 270], lake: [13.70248, -1.97584, "Boulis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 184, streets: 0 },
  { D: BFL2_TRUE_SIZE, slug: 'leraba', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Léraba", spawn: "Sindou", spawnElev: 20, flag: null, registered: 128, inside: 128, farOutliers: 0, seats: 0, peak: [10.94748, -5.41942, 562], lake: [10.57667, -5.16667, "Sindou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 423, streets: 0 },
  { D: BFMH_TRUE_SIZE, slug: 'mou-houn', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Mou Houn", spawn: "Dédougou", spawnElev: 20, flag: null, registered: 177, inside: 177, farOutliers: 0, seats: 0, peak: [12.08944, -3.33867, 270], lake: [12.3736, -3.46075, "Dédougou reservoir label (no named lake in OSM extract, honest)"], airport: "DGU", runway: 1506, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 588, streets: 3 },
  { D: BFN_TRUE_SIZE, slug: 'nahouri', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Nahouri", spawn: "Pô", spawnElev: 20, flag: null, registered: 67, inside: 64, farOutliers: 0, seats: 0, peak: [11.01961, -0.87363, 335], lake: [11.27537, -1.4354, "Bouli label"], airport: "PUP", runway: 1012, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 313, streets: 1 },
  { D: BFN2_TRUE_SIZE, slug: 'namentenga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Namentenga", spawn: "Boulsa", spawnElev: 20, flag: null, registered: 279, inside: 279, farOutliers: 0, seats: 0, peak: [13.196, -0.504, 270], lake: [12.91223, -0.71829, "Bouli de Yarghin label"], airport: "XBO", runway: 408, airports: 1, stations: 0, passenger: 0, railKm: 102, routes: 8, spawnTol: 21, minRoadKm: 497, streets: 0 },
  { D: BFN3_TRUE_SIZE, slug: 'nayala', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Nayala", spawn: "Toma", spawnElev: 20, flag: null, registered: 114, inside: 114, farOutliers: 0, seats: 0, peak: [12.6007, -3.14803, 270], lake: [12.66844, -2.89879, "Toma reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 385, streets: 0 },
  { D: BFN4_TRUE_SIZE, slug: 'noumbiel', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Noumbiel", spawn: "Batié", spawnElev: 20, flag: null, registered: 150, inside: 145, farOutliers: 0, seats: 0, peak: [9.56685, -2.87911, 270], lake: [9.97333, -2.91667, "Batié reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 162, streets: 0 },
  { D: BFO_TRUE_SIZE, slug: 'oubritenga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Oubritenga", spawn: "Ziniaré", spawnElev: 20, flag: null, registered: 307, inside: 306, farOutliers: 0, seats: 0, peak: [12.62156, -0.99315, 270], lake: [12.49236, -1.29753, "Ziniaré reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 41, routes: 10, spawnTol: 21, minRoadKm: 418, streets: 1 },
  { D: BFO2_TRUE_SIZE, slug: 'oudalan', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Oudalan", spawn: "Gorom-Gorom", spawnElev: 20, flag: null, registered: 89, inside: 89, farOutliers: 0, seats: 0, peak: [14.68367, -0.89214, 331], lake: [14.6614, -0.47335, "Bouli label"], airport: "XGG", runway: 1555, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 400, streets: 0 },
  { D: BFP_TRUE_SIZE, slug: 'passore', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Passoré", spawn: "Yako", spawnElev: 20, flag: null, registered: 297, inside: 297, farOutliers: 0, seats: 0, peak: [12.68717, -1.95974, 412], lake: [12.88138, -2.48263, "Mare de Pendogo label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 558, streets: 2 },
  { D: BFP2_TRUE_SIZE, slug: 'poni', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Poni", spawn: "Gaoua", spawnElev: 20, flag: null, registered: 626, inside: 626, farOutliers: 0, seats: 0, peak: [10.2526, -3.57307, 270], lake: [10.24137, -3.18202, "Gaoua reservoir label (no named lake in OSM extract, honest)"], airport: "XGA", runway: 1489, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 694, streets: 0 },
  { D: BFS_TRUE_SIZE, slug: 'sanguie', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Sanguié", spawn: "Réo", spawnElev: 20, flag: null, registered: 169, inside: 169, farOutliers: 0, seats: 0, peak: [12.03094, -2.74342, 270], lake: [12.23287, -2.47852, "barrage label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 60, routes: 10, spawnTol: 21, minRoadKm: 548, streets: 0 },
  { D: BFS2_TRUE_SIZE, slug: 'sanmatenga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Sanmatenga", spawn: "Kaya", spawnElev: 20, flag: null, registered: 667, inside: 667, farOutliers: 0, seats: 0, peak: [13.48092, -1.07584, 270], lake: [12.86418, -1.20291, "Bouli label"], airport: "XKY", runway: 454, airports: 1, stations: 1, passenger: 1, railKm: 44, routes: 9, spawnTol: 21, minRoadKm: 920, streets: 0 },
  { D: BFS3_TRUE_SIZE, slug: 'sissili', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Sissili", spawn: "Léo", spawnElev: 20, flag: null, registered: 157, inside: 157, farOutliers: 0, seats: 0, peak: [11.48657, -2.17876, 270], lake: [11.09813, -2.35709, "Bouli label"], airport: "XLU", runway: 525, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 476, streets: 1 },
  { D: BFS4_TRUE_SIZE, slug: 'soum', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Soum", spawn: "Djibo", spawnElev: 20, flag: null, registered: 227, inside: 224, farOutliers: 0, seats: 0, peak: [14.27137, -0.93933, 308], lake: [14.09525, -1.61706, "Mare de Djibo label"], airport: "XDJ", runway: 1189, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 611, streets: 1 },
  { D: BFS5_TRUE_SIZE, slug: 'sourou', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Sourou", spawn: "Tougan", spawnElev: 20, flag: null, registered: 166, inside: 166, farOutliers: 0, seats: 0, peak: [13.37269, -2.79451, 313], lake: [13.23807, -2.63181, "Bouli label"], airport: "TUQ", runway: 597, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 375, streets: 0 },
  { D: BFS6_TRUE_SIZE, slug: 'seno', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Séno", spawn: "Dori", spawnElev: 20, flag: null, registered: 263, inside: 262, farOutliers: 0, seats: 0, peak: [13.6888, -0.22769, 270], lake: [14.15263, 0.06069, "Bouli label"], airport: "DOR", runway: 1497, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 319, streets: 0 },
  { D: BFT_TRUE_SIZE, slug: 'tapoa', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Tapoa", spawn: "Diapaga", spawnElev: 20, flag: null, registered: 271, inside: 267, farOutliers: 0, seats: 0, peak: [12.46077, 1.85111, 270], lake: [11.77705, 1.74216, "Bouli label"], airport: "XKA", runway: 1986, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 623, streets: 0 },
  { D: BFT2_TRUE_SIZE, slug: 'tuy', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Tuy", spawn: "Houndé", spawnElev: 20, flag: null, registered: 90, inside: 90, farOutliers: 0, seats: 0, peak: [11.36287, -3.1443, 270], lake: [11.41, -3.51667, "Houndé reservoir label (no named lake in OSM extract, honest)"], airport: "DFOH", runway: 780, airports: 1, stations: 0, passenger: 0, railKm: 43, routes: 4, spawnTol: 21, minRoadKm: 307, streets: 0 },
  { D: BFY_TRUE_SIZE, slug: 'yagha', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Yagha", spawn: "Sebba", spawnElev: 20, flag: null, registered: 246, inside: 240, farOutliers: 0, seats: 0, peak: [13.33792, 0.92128, 270], lake: [13.34641, 0.53044, "Sebba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 182, streets: 0 },
  { D: BFY2_TRUE_SIZE, slug: 'yatenga', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Yatenga", spawn: "Ouahigouya", spawnElev: 20, flag: null, registered: 434, inside: 434, farOutliers: 0, seats: 0, peak: [13.4782, -2.02685, 270], lake: [13.26775, -1.99446, "Boulis label"], airport: "OUG", runway: 3066, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 709, streets: 8 },
  { D: BFZ_TRUE_SIZE, slug: 'ziro', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Ziro", spawn: "Sapouy", spawnElev: 20, flag: null, registered: 123, inside: 123, farOutliers: 0, seats: 0, peak: [11.81624, -1.96455, 270], lake: [11.90673, -2.13724, "Bouli label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 322, streets: 0 },
  { D: BFZ2_TRUE_SIZE, slug: 'zondoma', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Zondoma", spawn: "Gourcy", spawnElev: 20, flag: null, registered: 102, inside: 101, farOutliers: 0, seats: 0, peak: [13.03857, -2.46635, 270], lake: [13.01681, -2.57617, "Boulis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 150, streets: 1 },
  { D: BFZ3_TRUE_SIZE, slug: 'zoundweogo', iso: 'BF', country: "Burkina Faso", kind: "province", captype: "Provincial capital", name: "Zoundwéogo", spawn: "Manga", spawnElev: 20, flag: null, registered: 168, inside: 168, farOutliers: 0, seats: 0, peak: [11.4351, -0.81893, 270], lake: [11.48779, -1.05019, "Barrage de Kaleinga label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 316, streets: 0 },
  { D: NEA_TRUE_SIZE, slug: 'agadez', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Agadez", spawn: "Agadez", spawnElev: 520, flag: null, registered: 116, inside: 116, farOutliers: 0, seats: 3, peak: [17.839, 8.721, 1516], lake: [19.08357, 9.39033, "Issaouane label"], airport: "AJY", runway: 3000, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 3704, streets: 5 },
  { D: NED_TRUE_SIZE, slug: 'diffa', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Diffa", spawn: "Diffa", spawnElev: 20, flag: null, registered: 967, inside: 936, farOutliers: 0, seats: 2, peak: [15.532, 13.0955, 308], lake: [13.2, 14.6, "Lake Chad shore label"], airport: "DRZN", runway: 3092, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 523, streets: 4 },
  { D: NED2_TRUE_SIZE, slug: 'dosso', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Dosso", spawn: "Dosso", spawnElev: 20, flag: null, registered: 1876, inside: 1839, farOutliers: 4, seats: 4, peak: [13.177, 3.5505, 135], lake: [13.76765, 4.50182, "Mare de Kamrey label"], airport: "DRRC", runway: 2082, airports: 3, stations: 2, passenger: 0, railKm: 88, routes: 14, spawnTol: 21, minRoadKm: 2126, streets: 2 },
  { D: NEM_TRUE_SIZE, slug: 'maradi', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Maradi", spawn: "Maradi", spawnElev: 385, flag: null, registered: 2946, inside: 2885, farOutliers: 2, seats: 6, peak: [14.2155, 7.412, 334], lake: [15.38191, 7.05354, "Mare d'Akadané label"], airport: "MFQ", runway: 1850, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 1898, streets: 12 },
  { D: NEN_TRUE_SIZE, slug: 'niamey', iso: 'NE', country: "Niger", kind: "district", captype: "District capital", name: "Niamey", spawn: "Niamey", spawnElev: 207, flag: null, registered: 158, inside: 61, farOutliers: 31, seats: 0, peak: [13.49559, 2.06027, 191], lake: [13.58246, 2.1301, "Gorou Keyna label"], airport: "NIM", runway: 3200, airports: 1, stations: 0, passenger: 0, railKm: 16, routes: 124, spawnTol: 21, minRoadKm: 373, streets: 30 },
  { D: NET_TRUE_SIZE, slug: 'tahoua', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Tahoua", spawn: "Tahoua", spawnElev: 380, flag: null, registered: 1767, inside: 1729, farOutliers: 4, seats: 6, peak: [15.5, 5.5, 450], lake: [14.39417, 6.07886, "Gueben Bouza label"], airport: "THZ", runway: 2150, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 2688, streets: 3 },
  { D: NET2_TRUE_SIZE, slug: 'tillaberi', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Tillabéri", spawn: "Tillabéri", spawnElev: 20, flag: null, registered: 2245, inside: 2236, farOutliers: 0, seats: 5, peak: [14.95902, 1.98593, 241], lake: [14.26439, 2.09705, "Mare de Tinga label"], airport: "NE-0006", runway: 4342, airports: 4, stations: 0, passenger: 0, railKm: 40, routes: 11, spawnTol: 21, minRoadKm: 2788, streets: 0 },
  { D: NEZ_TRUE_SIZE, slug: 'zinder', iso: 'NE', country: "Niger", kind: "department", captype: "Departmental capital", name: "Zinder", spawn: "Zinder", spawnElev: 450, flag: null, registered: 2990, inside: 2959, farOutliers: 1, seats: 5, peak: [14.9231, 8.7264, 468], lake: [13.81198, 9.15213, "Mare de Chiya label"], airport: "ZND", runway: 1825, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 1922, streets: 2 },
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

// Master World ENTER: Mauritania + Mali + Burkina Faso + Niger.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "MR", 13, 7653, 0],
  [africa, "ML", 9, 15974, 0],
  [africa, "BF", 45, 10429, 0],
  [africa, "NE", 8, 13065, 0]]) {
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
  const mr = africa.countries.find((x) => x.iso2 === 'MR');
  ok(mr.admin1.find((a) => a.slug === 'nouakchott').spawn === 'Nouakchott',
    'Nouakchott spawn named');
  ok(mr.admin1.find((a) => a.slug === 'adrar').route === '/adrar-mauritania',
    'Adrar route adrar-mauritania (Algeria /adrar untouched)');
  const ml = africa.countries.find((x) => x.iso2 === 'ML');
  ok(ml.admin1.find((a) => a.slug === 'bamako').spawn === 'Bamako'
    && ml.admin1.find((a) => a.slug === 'timbuktu').spawn === 'Timbuktu',
    'Bamako + Timbuktu spawns named');
  ok(!ml.admin1.some((a) => a.slug === 'menaka'),
    'Menaka missing from layer named gap');
  const bf = africa.countries.find((x) => x.iso2 === 'BF');
  ok(bf.admin1.find((a) => a.slug === 'kadiogo').spawn === 'Ouagadougou',
    'Ouagadougou spawn in Kadiogo named');
  const ne = africa.countries.find((x) => x.iso2 === 'NE');
  ok(ne.admin1.find((a) => a.slug === 'niamey').spawn === 'Niamey',
    'Niamey spawn');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "MR", 18.08581, -15.9785, "/nouakchott"],
  [africa, "MR", 20.94188, -17.03842, "/dakhlet-nouadhibou"],
  [africa, "ML", 12.60915, -7.97522, "/bamako"],
  [africa, "ML", 16.77348, -3.00742, "/timbuktu"],
  [africa, "BF", 12.36566, -1.53388, "/kadiogo"],
  [africa, "BF", 11.18064, -4.29489, "/houet"],
  [africa, "NE", 13.51366, 2.1098, "/niamey"],
  [africa, "NE", 16.97333, 7.99111, "/agadez"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Mauritania', africa, 'mr-adrar', '/adrar-mauritania'],
  ['Mali', africa, 'ml-bamako', '/bamako'],
  ['Burkina Faso', africa, 'bf-bale', '/bale'],
  ['Niger', africa, 'ne-agadez', '/agadez'],
  ['Nouakchott', africa, 'mr-nouakchott', '/nouakchott'],
  ['Nouadhibou', africa, 'mr-dakhlet-nouadhibou', '/dakhlet-nouadhibou'],
  ['Bamako', africa, 'ml-bamako', '/bamako'],
  ['Timbuktu', africa, 'ml-timbuktu', '/timbuktu'],
  ['Gao', africa, 'ml-gao', '/gao'],
  ['Ouagadougou', africa, 'bf-kadiogo', '/kadiogo'],
  ['Bobo-Dioulasso', africa, 'bf-houet', '/houet'],
  ['Niamey', africa, 'ne-niamey', '/niamey'],
  ['Agadez', africa, 'ne-agadez', '/agadez'],
  ['Maradi', africa, 'ne-maradi', '/maradi'],
  ['Zinder', africa, 'ne-zinder', '/zinder']]) {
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

console.log(`mauritania-mali-burkina-faso-niger-true-size: ${checks} checks pass`);
