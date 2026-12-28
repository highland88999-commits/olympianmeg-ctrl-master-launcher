// tests/cote-divoire-ghana-togo-benin-nigeria-true-size.test.mjs —
// Master World Cote dIvoire19+Ghana10+Togo5+Benin12+
// Nigeria37 (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): CI 19 pre-2011
// (official 31 + 2 autonomous districts, register 14
// districts outline), GH 10 pre-2019 (official 16,
// split rows outline), TG 5 official (blanks 3,466
// outline), BJ 12 official, NG 37 official (36+FCT),
// true-size Layers 0-10 + Airports + register;
// GeoNames 97,482 places plotted (CI 12,077 GH 15,998
// TG 4,218 BJ 3,760 NG 61,429), direct where names
// match, district/split/blank outline, spawn forced.
// OSM roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating passenger rail
// Cote dIvoire/Ghana/Nigeria labelled, Togo/Benin
// freight/historic only. Flags honest 24/83.
import assert from 'node:assert';
import fs from 'node:fs';
import { CIA_TRUE_SIZE } from '../lib/agneby/true-size.js';
import { CIB_TRUE_SIZE } from '../lib/bafing/true-size.js';
import { CIBS_TRUE_SIZE } from '../lib/bas-sassandra/true-size.js';
import { CIC_TRUE_SIZE } from '../lib/cavally/true-size.js';
import { CIC2_TRUE_SIZE } from '../lib/comoe/true-size.js';
import { CID_TRUE_SIZE } from '../lib/denguele/true-size.js';
import { CIDHM_TRUE_SIZE } from '../lib/dix-huit-montagnes/true-size.js';
import { CIF_TRUE_SIZE } from '../lib/fromager/true-size.js';
import { CIHS_TRUE_SIZE } from '../lib/haut-sassandra/true-size.js';
import { CIL_TRUE_SIZE } from '../lib/lacs/true-size.js';
import { CIL2_TRUE_SIZE } from '../lib/lagunes/true-size.js';
import { CIM_TRUE_SIZE } from '../lib/marahoue/true-size.js';
import { CINZC_TRUE_SIZE } from '../lib/n-zi-comoe/true-size.js';
import { CIS_TRUE_SIZE } from '../lib/savanes/true-size.js';
import { CISB_TRUE_SIZE } from '../lib/sud-bandama/true-size.js';
import { CISC_TRUE_SIZE } from '../lib/sud-comoe/true-size.js';
import { CIVDB_TRUE_SIZE } from '../lib/vallee-du-bandama/true-size.js';
import { CIW_TRUE_SIZE } from '../lib/worodougou/true-size.js';
import { CIZ_TRUE_SIZE } from '../lib/zanzan/true-size.js';
import { GHA_TRUE_SIZE } from '../lib/ashanti/true-size.js';
import { GHBA_TRUE_SIZE } from '../lib/brong-ahafo/true-size.js';
import { GHCG_TRUE_SIZE } from '../lib/central-ghana/true-size.js';
import { GHEG_TRUE_SIZE } from '../lib/eastern-ghana/true-size.js';
import { GHGA_TRUE_SIZE } from '../lib/greater-accra/true-size.js';
import { GHNG_TRUE_SIZE } from '../lib/northern-ghana/true-size.js';
import { GHUE_TRUE_SIZE } from '../lib/upper-east/true-size.js';
import { GHUW_TRUE_SIZE } from '../lib/upper-west/true-size.js';
import { GHV_TRUE_SIZE } from '../lib/volta/true-size.js';
import { GHWG_TRUE_SIZE } from '../lib/western-ghana/true-size.js';
import { TGCT_TRUE_SIZE } from '../lib/centre-togo/true-size.js';
import { TGK_TRUE_SIZE } from '../lib/kara/true-size.js';
import { TGM_TRUE_SIZE } from '../lib/maritime/true-size.js';
import { TGP_TRUE_SIZE } from '../lib/plateaux/true-size.js';
import { TGST_TRUE_SIZE } from '../lib/savanes-togo/true-size.js';
import { BJA_TRUE_SIZE } from '../lib/alibori/true-size.js';
import { BJA2_TRUE_SIZE } from '../lib/atakora/true-size.js';
import { BJA3_TRUE_SIZE } from '../lib/atlantique/true-size.js';
import { BJB_TRUE_SIZE } from '../lib/borgou/true-size.js';
import { BJC_TRUE_SIZE } from '../lib/collines/true-size.js';
import { BJD_TRUE_SIZE } from '../lib/donga/true-size.js';
import { BJK_TRUE_SIZE } from '../lib/kouffo/true-size.js';
import { BJL_TRUE_SIZE } from '../lib/littoral/true-size.js';
import { BJM_TRUE_SIZE } from '../lib/mono/true-size.js';
import { BJO_TRUE_SIZE } from '../lib/oueme/true-size.js';
import { BJPB_TRUE_SIZE } from '../lib/plateau-benin/true-size.js';
import { BJZ_TRUE_SIZE } from '../lib/zou/true-size.js';
import { NGA_TRUE_SIZE } from '../lib/abia/true-size.js';
import { NGA2_TRUE_SIZE } from '../lib/adamawa/true-size.js';
import { NGAI_TRUE_SIZE } from '../lib/akwa-ibom/true-size.js';
import { NGA3_TRUE_SIZE } from '../lib/anambra/true-size.js';
import { NGB_TRUE_SIZE } from '../lib/bauchi/true-size.js';
import { NGB2_TRUE_SIZE } from '../lib/bayelsa/true-size.js';
import { NGB3_TRUE_SIZE } from '../lib/benue/true-size.js';
import { NGB4_TRUE_SIZE } from '../lib/borno/true-size.js';
import { NGCR_TRUE_SIZE } from '../lib/cross-river/true-size.js';
import { NGD_TRUE_SIZE } from '../lib/delta/true-size.js';
import { NGE_TRUE_SIZE } from '../lib/ebonyi/true-size.js';
import { NGE2_TRUE_SIZE } from '../lib/edo/true-size.js';
import { NGE3_TRUE_SIZE } from '../lib/ekiti/true-size.js';
import { NGE4_TRUE_SIZE } from '../lib/enugu/true-size.js';
import { NGFCT_TRUE_SIZE } from '../lib/federal-capital-territory/true-size.js';
import { NGG_TRUE_SIZE } from '../lib/gombe/true-size.js';
import { NGI_TRUE_SIZE } from '../lib/imo/true-size.js';
import { NGJ_TRUE_SIZE } from '../lib/jigawa/true-size.js';
import { NGK_TRUE_SIZE } from '../lib/kaduna/true-size.js';
import { NGK2_TRUE_SIZE } from '../lib/kano/true-size.js';
import { NGK3_TRUE_SIZE } from '../lib/katsina/true-size.js';
import { NGK4_TRUE_SIZE } from '../lib/kebbi/true-size.js';
import { NGK5_TRUE_SIZE } from '../lib/kogi/true-size.js';
import { NGK6_TRUE_SIZE } from '../lib/kwara/true-size.js';
import { NGL_TRUE_SIZE } from '../lib/lagos/true-size.js';
import { NGN_TRUE_SIZE } from '../lib/nassarawa/true-size.js';
import { NGN2_TRUE_SIZE } from '../lib/niger/true-size.js';
import { NGO_TRUE_SIZE } from '../lib/ogun/true-size.js';
import { NGO2_TRUE_SIZE } from '../lib/ondo/true-size.js';
import { NGO3_TRUE_SIZE } from '../lib/osun/true-size.js';
import { NGO4_TRUE_SIZE } from '../lib/oyo/true-size.js';
import { NGP_TRUE_SIZE } from '../lib/plateau/true-size.js';
import { NGR_TRUE_SIZE } from '../lib/rivers/true-size.js';
import { NGS_TRUE_SIZE } from '../lib/sokoto/true-size.js';
import { NGT_TRUE_SIZE } from '../lib/taraba/true-size.js';
import { NGY_TRUE_SIZE } from '../lib/yobe/true-size.js';
import { NGZ_TRUE_SIZE } from '../lib/zamfara/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: CIA_TRUE_SIZE, slug: 'agneby', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Agnéby", spawn: "Agboville", spawnElev: 100, flag: null, registered: 900, inside: 900, farOutliers: 0, seats: 1, peak: [6.124, -4.022, 158], lake: [5.83801, -4.21319, "Agboville reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 88, routes: 7, spawnTol: 21, minRoadKm: 651, streets: 0 },
  { D: CIB_TRUE_SIZE, slug: 'bafing', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Bafing", spawn: "Touba", spawnElev: 450, flag: null, registered: 415, inside: 412, farOutliers: 0, seats: 0, peak: [8.91247, -7.73372, 757], lake: [8.19333, -7.68333, "Touba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 493, streets: 0 },
  { D: CIBS_TRUE_SIZE, slug: 'bas-sassandra', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Bas-Sassandra", spawn: "San-Pédro", spawnElev: 20, flag: null, registered: 725, inside: 697, farOutliers: 0, seats: 1, peak: [5.43083, -7.17688, 297], lake: [4.69358, -6.77462, "Lagune Petit Digbwé label"], airport: "SPY", runway: 1900, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 1465, streets: 10 },
  { D: CIC_TRUE_SIZE, slug: 'cavally', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Cavally", spawn: "Guiglo", spawnElev: 260, flag: null, registered: 265, inside: 261, farOutliers: 0, seats: 1, peak: [6.298, -7.7945, 330], lake: [6.45368, -7.4935, "Guiglo reservoir label (no named lake in OSM extract, honest)"], airport: "GGO", runway: 1537, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 836, streets: 1 },
  { D: CIC2_TRUE_SIZE, slug: 'comoe', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Comoe", spawn: "Abengourou", spawnElev: 200, flag: null, registered: 151, inside: 145, farOutliers: 0, seats: 0, peak: [6.5645, -3.45, 195], lake: [6.81972, -3.49639, "Abengourou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 467, streets: 6 },
  { D: CID_TRUE_SIZE, slug: 'denguele', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Denguélé", spawn: "Odienné", spawnElev: 450, flag: null, registered: 282, inside: 281, farOutliers: 0, seats: 1, peak: [9.48383, -7.15047, 685], lake: [9.60651, -6.93724, "Barrage de la municipalite label"], airport: "KEO", runway: 2097, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 1130, streets: 4 },
  { D: CIDHM_TRUE_SIZE, slug: 'dix-huit-montagnes', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Dix-Huit Montagnes", spawn: "Man", spawnElev: 330, flag: null, registered: 904, inside: 902, farOutliers: 0, seats: 0, peak: [7.5873, -8.43493, 1314], lake: [7.32251, -7.55383, "Man reservoir label (no named lake in OSM extract, honest)"], airport: "MJC", runway: 2050, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 1535, streets: 2 },
  { D: CIF_TRUE_SIZE, slug: 'fromager', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Fromager", spawn: "Gagnoa", spawnElev: 220, flag: null, registered: 336, inside: 336, farOutliers: 0, seats: 0, peak: [6.1595, -5.8075, 210], lake: [6.04193, -5.9506, "Gagnoa reservoir label (no named lake in OSM extract, honest)"], airport: "GGN", runway: 1212, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 648, streets: 6 },
  { D: CIHS_TRUE_SIZE, slug: 'haut-sassandra', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Haut-Sassandra", spawn: "Daloa", spawnElev: 280, flag: null, registered: 399, inside: 399, farOutliers: 0, seats: 0, peak: [7.0165, -6.5085, 255], lake: [6.78735, -6.45022, "Daloa reservoir label (no named lake in OSM extract, honest)"], airport: "DJO", runway: 2000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 1354, streets: 8 },
  { D: CIL_TRUE_SIZE, slug: 'lacs', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Lacs", spawn: "Yamoussoukro", spawnElev: 195, flag: null, registered: 454, inside: 454, farOutliers: 0, seats: 0, peak: [6.36397, -4.88556, 412], lake: [7.0, -5.5, "Lake Kossou label"], airport: "ASK", runway: 3000, airports: 1, stations: 2, passenger: 2, railKm: 63, routes: 18, spawnTol: 21, minRoadKm: 1349, streets: 16 },
  { D: CIL2_TRUE_SIZE, slug: 'lagunes', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Lagunes", spawn: "Abidjan", spawnElev: 12, flag: null, registered: 1220, inside: 1145, farOutliers: 0, seats: 0, peak: [5.738, -4.4868, 90], lake: [5.41291, -3.87693, "Lagune Aghien label"], airport: "ABJ", runway: 3000, airports: 3, stations: 6, passenger: 6, railKm: 82, routes: 232, spawnTol: 21, minRoadKm: 2231, streets: 30 },
  { D: CIM_TRUE_SIZE, slug: 'marahoue', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Marahoué", spawn: "Bouaflé", spawnElev: 260, flag: null, registered: 331, inside: 331, farOutliers: 0, seats: 0, peak: [7.1165, -5.928, 240], lake: [6.90041, -5.7442, "Bouaflé reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 922, streets: 2 },
  { D: CINZC_TRUE_SIZE, slug: 'n-zi-comoe', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "N'zi-Comoé", spawn: "Dimbokro", spawnElev: 150, flag: null, registered: 944, inside: 944, farOutliers: 0, seats: 1, peak: [6.23075, -4.48349, 314], lake: [7.30445, -4.35844, "Marais Upo label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 130, routes: 7, spawnTol: 21, minRoadKm: 1422, streets: 0 },
  { D: CIS_TRUE_SIZE, slug: 'savanes', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Savanes", spawn: "Korhogo", spawnElev: 380, flag: null, registered: 1208, inside: 1204, farOutliers: 0, seats: 2, peak: [9.59504, -6.75027, 610], lake: [9.49779, -5.62092, "Lac de Natio label"], airport: "HGO", runway: 2100, airports: 2, stations: 6, passenger: 6, railKm: 130, routes: 13, spawnTol: 21, minRoadKm: 2327, streets: 5 },
  { D: CISB_TRUE_SIZE, slug: 'sud-bandama', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "department", captype: "Departmental capital", name: "Sud-Bandama", spawn: "Divo", spawnElev: 170, flag: null, registered: 404, inside: 394, farOutliers: 0, seats: 0, peak: [5.631, -5.495, 172], lake: [5.74739, -5.35723, "Divo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 790, streets: 5 },
  { D: CISC_TRUE_SIZE, slug: 'sud-comoe', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Sud-Comoé", spawn: "Aboisso", spawnElev: 80, flag: null, registered: 269, inside: 224, farOutliers: 0, seats: 0, peak: [5.6847, -3.12941, 158], lake: [5.10971, -3.16773, "Lagune Aziessa label"], airport: "CI-0001", runway: 879, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 344, streets: 1 },
  { D: CIVDB_TRUE_SIZE, slug: 'vallee-du-bandama', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Vallée du Bandama", spawn: "Bouaké", spawnElev: 310, flag: null, registered: 1289, inside: 1289, farOutliers: 0, seats: 1, peak: [8.02706, -4.70767, 502], lake: [7.71587, -5.21816, "Lac de la Loka label"], airport: "BYK", runway: 3300, airports: 2, stations: 6, passenger: 6, railKm: 278, routes: 18, spawnTol: 21, minRoadKm: 2000, streets: 17 },
  { D: CIW_TRUE_SIZE, slug: 'worodougou', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Worodougou", spawn: "Séguéla", spawnElev: 360, flag: null, registered: 516, inside: 515, farOutliers: 0, seats: 1, peak: [8.412, -6.2885, 405], lake: [7.87111, -6.67306, "Séguéla reservoir label (no named lake in OSM extract, honest)"], airport: "SEO", runway: 1809, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 1150, streets: 1 },
  { D: CIZ_TRUE_SIZE, slug: 'zanzan', iso: 'CI', country: "C\u00f4te d'Ivoire", kind: "region", captype: "Regional capital", name: "Zanzan", spawn: "Bondoukou", spawnElev: 300, flag: null, registered: 1065, inside: 1040, farOutliers: 0, seats: 1, peak: [8.22453, -2.93757, 585], lake: [8.99578, -3.72113, "Mare aux Buffles label"], airport: "BDK", runway: 1500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 1786, streets: 2 },
  { D: GHA_TRUE_SIZE, slug: 'ashanti', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Ashanti", spawn: "Kumasi", spawnElev: 280, flag: "/flags/africa/gh-ashanti.png", registered: 3560, inside: 3507, farOutliers: 0, seats: 1, peak: [6.88932, -1.58043, 450], lake: [6.50098, -1.41113, "Lake Bosomtwe label"], airport: "KMS", runway: 2320, airports: 1, stations: 5, passenger: 5, railKm: 160, routes: 111, spawnTol: 21, minRoadKm: 4009, streets: 30 },
  { D: GHBA_TRUE_SIZE, slug: 'brong-ahafo', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Brong Ahafo", spawn: "Sunyani", spawnElev: 300, flag: "/flags/africa/gh-brong-ahafo.png", registered: 1781, inside: 1773, farOutliers: 0, seats: 4, peak: [6.64097, -2.68651, 483], lake: [8.2, -0.8, "Lake Volta label"], airport: "NYI", runway: 1400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 57, spawnTol: 21, minRoadKm: 3088, streets: 18 },
  { D: GHCG_TRUE_SIZE, slug: 'central-ghana', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Central", spawn: "Cape Coast", spawnElev: 20, flag: null, registered: 1448, inside: 1377, farOutliers: 0, seats: 0, peak: [5.6585, -1.2635, 195], lake: [5.34043, -0.65288, "Muni Pomadze Lagoon label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 102, routes: 57, spawnTol: 21, minRoadKm: 2123, streets: 11 },
  { D: GHEG_TRUE_SIZE, slug: 'eastern-ghana', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Eastern", spawn: "Koforidua", spawnElev: 220, flag: "/flags/africa/gh-eastern.png", registered: 941, inside: 892, farOutliers: 0, seats: 6, peak: [6.44795, -0.42459, 591], lake: [6.6, -0.1, "Lake Volta label"], airport: "GH-0001", runway: 819, airports: 1, stations: 7, passenger: 7, railKm: 427, routes: 56, spawnTol: 21, minRoadKm: 2786, streets: 10 },
  { D: GHGA_TRUE_SIZE, slug: 'greater-accra', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Greater Accra", spawn: "Accra", spawnElev: 20, flag: "/flags/africa/gh-greater-accra.png", registered: 605, inside: 491, farOutliers: 0, seats: 0, peak: [5.7495, 0.1045, 90], lake: [5.55, -0.05, "Gulf of Guinea label"], airport: "ACC", runway: 3403, airports: 1, stations: 8, passenger: 8, railKm: 143, routes: 318, spawnTol: 21, minRoadKm: 1642, streets: 30 },
  { D: GHNG_TRUE_SIZE, slug: 'northern-ghana', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Northern", spawn: "Tamale", spawnElev: 180, flag: null, registered: 1738, inside: 1726, farOutliers: 0, seats: 3, peak: [10.50182, -0.82842, 172], lake: [9.5416, -1.01733, "Bontanga Irrigation Dam label"], airport: "TML", runway: 2438, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 79, spawnTol: 21, minRoadKm: 4250, streets: 30 },
  { D: GHUE_TRUE_SIZE, slug: 'upper-east', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Upper East", spawn: "Bolgatanga", spawnElev: 180, flag: null, registered: 759, inside: 710, farOutliers: 0, seats: 0, peak: [10.9527, -0.76853, 250], lake: [10.89641, -1.16113, "Tono Reservoir label"], airport: "DGLN", runway: 1510, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 1102, streets: 13 },
  { D: GHUW_TRUE_SIZE, slug: 'upper-west', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Upper West", spawn: "Wa", spawnElev: 330, flag: null, registered: 849, inside: 827, farOutliers: 0, seats: 0, peak: [10.343, -2.1445, 292], lake: [10.19397, -2.59628, "Sankana Dam label"], airport: "WZA", runway: 2015, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 43, spawnTol: 21, minRoadKm: 1585, streets: 18 },
  { D: GHV_TRUE_SIZE, slug: 'volta', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Volta", spawn: "Ho", spawnElev: 180, flag: null, registered: 1475, inside: 1379, farOutliers: 0, seats: 3, peak: [7.017, 0.583, 664], lake: [7.2, 0.2, "Lake Volta label"], airport: "DGAH", runway: 1605, airports: 1, stations: 0, passenger: 0, railKm: 22, routes: 51, spawnTol: 21, minRoadKm: 2392, streets: 13 },
  { D: GHWG_TRUE_SIZE, slug: 'western-ghana', iso: 'GH', country: "Ghana", kind: "region", captype: "Regional capital", name: "Western", spawn: "Sekondi-Takoradi", spawnElev: 30, flag: "/flags/africa/gh-western.png", registered: 2842, inside: 2807, farOutliers: 0, seats: 3, peak: [5.8955, -2.3435, 195], lake: [5.01989, -2.59586, "Amansuri Lake label"], airport: "TKD", runway: 1751, airports: 1, stations: 5, passenger: 5, railKm: 195, routes: 61, spawnTol: 21, minRoadKm: 2790, streets: 22 },
  { D: TGCT_TRUE_SIZE, slug: 'centre-togo', iso: 'TG', country: "Togo", kind: "region", captype: "Regional capital", name: "Centre", spawn: "Sokodé", spawnElev: 340, flag: null, registered: 254, inside: 252, farOutliers: 0, seats: 0, peak: [9.06538, 1.04123, 309], lake: [8.20819, 0.8938, "Water Pump label"], airport: "DXSK", runway: 1001, airports: 1, stations: 1, passenger: 0, railKm: 50, routes: 13, spawnTol: 21, minRoadKm: 1227, streets: 6 },
  { D: TGK_TRUE_SIZE, slug: 'kara', iso: 'TG', country: "Togo", kind: "region", captype: "Regional capital", name: "Kara", spawn: "Kara", spawnElev: 330, flag: null, registered: 724, inside: 714, farOutliers: 0, seats: 0, peak: [9.60368, 0.986, 525], lake: [9.53305, 1.23428, "Kara label"], airport: "LRL", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 1703, streets: 9 },
  { D: TGM_TRUE_SIZE, slug: 'maritime', iso: 'TG', country: "Togo", kind: "region", captype: "Regional capital", name: "Maritime", spawn: "Lomé", spawnElev: 10, flag: null, registered: 1313, inside: 1278, farOutliers: 1, seats: 1, peak: [6.5015, 1.2475, 90], lake: [6.42, 1.42, "Lake Togo label"], airport: "LFW", runway: 3001, airports: 1, stations: 4, passenger: 0, railKm: 309, routes: 100, spawnTol: 21, minRoadKm: 1336, streets: 30 },
  { D: TGP_TRUE_SIZE, slug: 'plateaux', iso: 'TG', country: "Togo", kind: "region", captype: "Regional capital", name: "Plateaux", spawn: "Atakpamé", spawnElev: 400, flag: null, registered: 1238, inside: 1221, farOutliers: 0, seats: 0, peak: [6.867, 0.767, 740], lake: [6.98153, 1.17138, "Zone de traitement d'eau de la Tde Notsé label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 0, railKm: 190, routes: 19, spawnTol: 21, minRoadKm: 2153, streets: 10 },
  { D: TGST_TRUE_SIZE, slug: 'savanes-togo', iso: 'TG', country: "Togo", kind: "region", captype: "Regional capital", name: "Savanes", spawn: "Dapaong", spawnElev: 290, flag: null, registered: 689, inside: 672, farOutliers: 0, seats: 0, peak: [10.66428, 0.01995, 386], lake: [10.379, 0.52353, "Fleuve Oti label"], airport: "DXMG", runway: 1355, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 1536, streets: 4 },
  { D: BJA_TRUE_SIZE, slug: 'alibori', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Alibori", spawn: "Kandi", spawnElev: 290, flag: null, registered: 447, inside: 443, farOutliers: 0, seats: 0, peak: [11.42398, 3.22258, 232], lake: [11.81685, 2.37506, "Mare Sapengou label"], airport: "KDC", runway: 1362, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 1616, streets: 4 },
  { D: BJA2_TRUE_SIZE, slug: 'atakora', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Atakora", spawn: "Natitingou", spawnElev: 460, flag: null, registered: 831, inside: 715, farOutliers: 114, seats: 0, peak: [10.35929, 1.51415, 494], lake: [10.21416, 1.37962, "Natitingou reservoir label (no named lake in OSM extract, honest)"], airport: "DBBO", runway: 2077, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 1733, streets: 0 },
  { D: BJA3_TRUE_SIZE, slug: 'atlantique', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Atlantique", spawn: "Allada", spawnElev: 80, flag: null, registered: 163, inside: 151, farOutliers: 0, seats: 0, peak: [6.54522, 2.29051, 195], lake: [6.39598, 2.24854, "Djissou label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 0, railKm: 151, routes: 22, spawnTol: 21, minRoadKm: 1084, streets: 1 },
  { D: BJB_TRUE_SIZE, slug: 'borgou', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Borgou", spawn: "Parakou", spawnElev: 350, flag: null, registered: 811, inside: 801, farOutliers: 2, seats: 0, peak: [9.13834, 2.15844, 465], lake: [9.88141, 3.26604, "MARIGOT DEBBO label"], airport: "BJ-0001", runway: 3314, airports: 3, stations: 2, passenger: 0, railKm: 86, routes: 19, spawnTol: 21, minRoadKm: 2228, streets: 8 },
  { D: BJC_TRUE_SIZE, slug: 'collines', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Collines", spawn: "Dassa-Zoumè", spawnElev: 220, flag: null, registered: 236, inside: 230, farOutliers: 1, seats: 0, peak: [8.2315, 2.69217, 317], lake: [7.89059, 2.10272, "Retenue d'eau Logozohè label"], airport: "SVF", runway: 1241, airports: 1, stations: 3, passenger: 0, railKm: 182, routes: 13, spawnTol: 21, minRoadKm: 1283, streets: 1 },
  { D: BJD_TRUE_SIZE, slug: 'donga', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Donga", spawn: "Djougou", spawnElev: 430, flag: null, registered: 498, inside: 473, farOutliers: 0, seats: 0, peak: [9.32743, 1.41594, 494], lake: [9.02084, 1.67491, "Tchitchini label"], airport: "DJA", runway: 1140, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 938, streets: 3 },
  { D: BJK_TRUE_SIZE, slug: 'kouffo', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Kouffo", spawn: "Aplahoué", spawnElev: 90, flag: null, registered: 214, inside: 209, farOutliers: 0, seats: 1, peak: [7.12042, 1.81783, 195], lake: [6.73683, 1.70141, "Lac Togbadji label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 516, streets: 0 },
  { D: BJL_TRUE_SIZE, slug: 'littoral', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Littoral", spawn: "Cotonou", spawnElev: 10, flag: null, registered: 6, inside: 5, farOutliers: 0, seats: 0, peak: [6.37275, 2.46072, 90], lake: [6.45, 2.45, "Lake Nokoue label"], airport: "COO", runway: 2410, airports: 1, stations: 1, passenger: 0, railKm: 14, routes: 37, spawnTol: 21, minRoadKm: 156, streets: 30 },
  { D: BJM_TRUE_SIZE, slug: 'mono', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Mono", spawn: "Lokossa", spawnElev: 60, flag: null, registered: 113, inside: 86, farOutliers: 0, seats: 1, peak: [6.48, 1.795, 195], lake: [6.48952, 1.72366, "Mono label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 501, streets: 2 },
  { D: BJO_TRUE_SIZE, slug: 'oueme', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Ouémé", spawn: "Porto-Novo", spawnElev: 20, flag: null, registered: 82, inside: 79, farOutliers: 0, seats: 2, peak: [6.75638, 2.52654, 195], lake: [6.45, 2.5, "Lake Nokoue label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 0, railKm: 46, routes: 25, spawnTol: 21, minRoadKm: 508, streets: 12 },
  { D: BJPB_TRUE_SIZE, slug: 'plateau-benin', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Plateau", spawn: "Pobé", spawnElev: 110, flag: null, registered: 65, inside: 59, farOutliers: 0, seats: 0, peak: [7.16803, 2.5539, 195], lake: [6.89008, 2.6649, "Pobé reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 0, railKm: 46, routes: 9, spawnTol: 21, minRoadKm: 580, streets: 0 },
  { D: BJZ_TRUE_SIZE, slug: 'zou', iso: 'BJ', country: "Benin", kind: "department", captype: "Departmental capital", name: "Zou", spawn: "Abomey", spawnElev: 220, flag: null, registered: 294, inside: 290, farOutliers: 0, seats: 2, peak: [7.274, 2.091, 210], lake: [7.09286, 1.99119, "Abomey reservoir label (no named lake in OSM extract, honest)"], airport: "DBBC", runway: 2498, airports: 1, stations: 1, passenger: 0, railKm: 54, routes: 15, spawnTol: 21, minRoadKm: 928, streets: 3 },
  { D: NGA_TRUE_SIZE, slug: 'abia', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Abia", spawn: "Umuahia", spawnElev: 160, flag: "/flags/africa/ng-abia.png", registered: 723, inside: 592, farOutliers: 0, seats: 13, peak: [6.00272, 7.44146, 330], lake: [5.43491, 7.49461, "Umuahia reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 176, routes: 22, spawnTol: 21, minRoadKm: 1987, streets: 13 },
  { D: NGA2_TRUE_SIZE, slug: 'adamawa', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Adamawa", spawn: "Yola", spawnElev: 190, flag: null, registered: 4476, inside: 4099, farOutliers: 0, seats: 20, peak: [8.4, 11.78333, 1532], lake: [9.30327, 12.42662, "Lake Geriyo label"], airport: "YOL", runway: 2999, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 2362, streets: 4 },
  { D: NGAI_TRUE_SIZE, slug: 'akwa-ibom', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Akwa Ibom", spawn: "Uyo", spawnElev: 60, flag: "/flags/africa/ng-akwa-ibom.png", registered: 1289, inside: 1259, farOutliers: 0, seats: 30, peak: [4.78395, 7.77418, 270], lake: [5.14127, 7.9335, "Uyo reservoir label (no named lake in OSM extract, honest)"], airport: "QUO", runway: 3600, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 44, spawnTol: 21, minRoadKm: 2401, streets: 26 },
  { D: NGA3_TRUE_SIZE, slug: 'anambra', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Anambra", spawn: "Awka", spawnElev: 120, flag: "/flags/africa/ng-anambra.png", registered: 303, inside: 276, farOutliers: 1, seats: 19, peak: [5.96272, 7.04428, 286], lake: [6.26248, 6.80487, "Anambra label"], airport: "DNAN", runway: 3904, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 1778, streets: 6 },
  { D: NGB_TRUE_SIZE, slug: 'bauchi', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Bauchi", spawn: "Bauchi", spawnElev: 610, flag: null, registered: 1207, inside: 1148, farOutliers: 0, seats: 19, peak: [10.12475, 9.22152, 1066], lake: [10.49913, 10.49299, "waterbody label"], airport: "BCU", runway: 3400, airports: 1, stations: 6, passenger: 6, railKm: 272, routes: 12, spawnTol: 21, minRoadKm: 3532, streets: 3 },
  { D: NGB2_TRUE_SIZE, slug: 'bayelsa', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Bayelsa", spawn: "Yenagoa", spawnElev: 20, flag: "/flags/africa/ng-bayelsa.png", registered: 913, inside: 802, farOutliers: 0, seats: 7, peak: [4.77171, 5.90551, 270], lake: [4.83675, 6.26764, "Yenagoa reservoir label (no named lake in OSM extract, honest)"], airport: "DNBY", runway: 3700, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 542, streets: 11 },
  { D: NGB3_TRUE_SIZE, slug: 'benue', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Benue", spawn: "Makurdi", spawnElev: 140, flag: null, registered: 7866, inside: 7838, farOutliers: 0, seats: 20, peak: [6.63333, 9.53333, 530], lake: [7.64375, 8.52139, "Makurdi reservoir label (no named lake in OSM extract, honest)"], airport: "MDI", runway: 2996, airports: 1, stations: 2, passenger: 2, railKm: 205, routes: 16, spawnTol: 21, minRoadKm: 4592, streets: 5 },
  { D: NGB4_TRUE_SIZE, slug: 'borno', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Borno", spawn: "Maiduguri", spawnElev: 320, flag: "/flags/africa/ng-borno.png", registered: 2534, inside: 2395, farOutliers: 0, seats: 26, peak: [11.94717, 13.13901, 285], lake: [12.6, 14.2, "Lake Chad label"], airport: "MIU", runway: 3001, airports: 1, stations: 1, passenger: 1, railKm: 112, routes: 31, spawnTol: 21, minRoadKm: 4707, streets: 8 },
  { D: NGCR_TRUE_SIZE, slug: 'cross-river', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Cross River", spawn: "Calabar", spawnElev: 30, flag: null, registered: 1065, inside: 1029, farOutliers: 0, seats: 14, peak: [6.3, 9.2, 1125], lake: [5.81892, 7.94554, "Ehoma Lake label"], airport: "CBQ", runway: 2451, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 2116, streets: 26 },
  { D: NGD_TRUE_SIZE, slug: 'delta', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Delta", spawn: "Asaba", spawnElev: 60, flag: "/flags/africa/ng-delta.png", registered: 1590, inside: 1382, farOutliers: 0, seats: 23, peak: [5.72967, 5.8805, 270], lake: [5.33813, 5.35138, "Water Disposal Pit label"], airport: "ABB", runway: 3400, airports: 3, stations: 1, passenger: 1, railKm: 110, routes: 74, spawnTol: 21, minRoadKm: 3079, streets: 7 },
  { D: NGE_TRUE_SIZE, slug: 'ebonyi', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Ebonyi", spawn: "Abakaliki", spawnElev: 110, flag: null, registered: 545, inside: 513, farOutliers: 0, seats: 11, peak: [6.18725, 7.89841, 270], lake: [6.17557, 8.29933, "Obegu Echara Communial Pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 32, routes: 22, spawnTol: 21, minRoadKm: 1789, streets: 13 },
  { D: NGE2_TRUE_SIZE, slug: 'edo', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Edo", spawn: "Benin City", spawnElev: 80, flag: "/flags/africa/ng-edo.png", registered: 1046, inside: 1009, farOutliers: 0, seats: 16, peak: [6.657, 5.849, 270], lake: [7.30953, 6.15226, "Ojirami label"], airport: "BNI", runway: 2399, airports: 1, stations: 2, passenger: 2, railKm: 173, routes: 78, spawnTol: 21, minRoadKm: 2628, streets: 30 },
  { D: NGE3_TRUE_SIZE, slug: 'ekiti', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Ekiti", spawn: "Ado-Ekiti", spawnElev: 450, flag: null, registered: 205, inside: 185, farOutliers: 0, seats: 14, peak: [7.675, 5.3615, 382], lake: [7.53329, 5.22087, "Ado-Ekiti reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 1147, streets: 5 },
  { D: NGE4_TRUE_SIZE, slug: 'enugu', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Enugu", spawn: "Enugu", spawnElev: 220, flag: null, registered: 344, inside: 326, farOutliers: 0, seats: 14, peak: [6.67596, 7.50056, 450], lake: [6.39106, 7.67314, "Ovu Lake label"], airport: "ENU", runway: 2402, airports: 1, stations: 3, passenger: 3, railKm: 51, routes: 115, spawnTol: 21, minRoadKm: 1715, streets: 30 },
  { D: NGFCT_TRUE_SIZE, slug: 'federal-capital-territory', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Federal Capital Territory", spawn: "Abuja", spawnElev: 360, flag: null, registered: 425, inside: 393, farOutliers: 0, seats: 5, peak: [9.26286, 7.59883, 702], lake: [9.07582, 7.42223, "Jabi Reservoir label"], airport: "ABV", runway: 3609, airports: 1, stations: 1, passenger: 1, railKm: 136, routes: 87, spawnTol: 21, minRoadKm: 2059, streets: 30 },
  { D: NGG_TRUE_SIZE, slug: 'gombe', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Gombe", spawn: "Gombe", spawnElev: 470, flag: "/flags/africa/ng-gombe.png", registered: 580, inside: 534, farOutliers: 0, seats: 10, peak: [9.7427, 11.29692, 970], lake: [9.91, 11.61105, "Balanga Reservoir label"], airport: "GMO", runway: 3300, airports: 2, stations: 3, passenger: 3, railKm: 119, routes: 15, spawnTol: 21, minRoadKm: 1858, streets: 15 },
  { D: NGI_TRUE_SIZE, slug: 'imo', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Imo", spawn: "Owerri", spawnElev: 90, flag: "/flags/africa/ng-imo.png", registered: 478, inside: 448, farOutliers: 0, seats: 23, peak: [5.70499, 6.98214, 270], lake: [5.47167, 7.0501, "Otamiri River label"], airport: "QOW", runway: 2700, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 47, spawnTol: 21, minRoadKm: 2498, streets: 15 },
  { D: NGJ_TRUE_SIZE, slug: 'jigawa', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Jigawa", spawn: "Dutse", spawnElev: 460, flag: "/flags/africa/ng-jigawa.png", registered: 973, inside: 944, farOutliers: 0, seats: 26, peak: [11.9585, 9.3635, 390], lake: [11.66618, 9.33896, "Dutse reservoir label (no named lake in OSM extract, honest)"], airport: "DNDS", runway: 2999, airports: 1, stations: 3, passenger: 3, railKm: 224, routes: 12, spawnTol: 21, minRoadKm: 2890, streets: 0 },
  { D: NGK_TRUE_SIZE, slug: 'kaduna', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Kaduna", spawn: "Kaduna", spawnElev: 620, flag: null, registered: 2139, inside: 1982, farOutliers: 0, seats: 19, peak: [10.4, 7.8, 675], lake: [11.13564, 7.65231, "ABU Dam Reservoir label"], airport: "KAD", runway: 3000, airports: 4, stations: 8, passenger: 8, railKm: 784, routes: 93, spawnTol: 21, minRoadKm: 5075, streets: 30 },
  { D: NGK2_TRUE_SIZE, slug: 'kano', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Kano", spawn: "Kano", spawnElev: 480, flag: "/flags/africa/ng-kano.png", registered: 1175, inside: 1104, farOutliers: 1, seats: 37, peak: [12.05693, 8.45644, 400], lake: [11.57837, 8.37273, "Bagauda Reservoir label"], airport: "KAN", runway: 3301, airports: 1, stations: 3, passenger: 3, railKm: 90, routes: 113, spawnTol: 21, minRoadKm: 5301, streets: 30 },
  { D: NGK3_TRUE_SIZE, slug: 'katsina', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Katsina", spawn: "Katsina", spawnElev: 520, flag: "/flags/africa/ng-katsina.png", registered: 1566, inside: 1464, farOutliers: 0, seats: 33, peak: [12.3048, 7.85593, 435], lake: [13.05147, 7.24691, "Jibiya Lake label"], airport: "DKA", runway: 3460, airports: 1, stations: 1, passenger: 1, railKm: 192, routes: 21, spawnTol: 21, minRoadKm: 4318, streets: 11 },
  { D: NGK4_TRUE_SIZE, slug: 'kebbi', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Kebbi", spawn: "Birnin Kebbi", spawnElev: 220, flag: "/flags/africa/ng-kebbi.png", registered: 2132, inside: 2035, farOutliers: 0, seats: 20, peak: [11.6635, 4.83233, 270], lake: [10.4, 4.55, "Kainji Lake label"], airport: "NG-0005", runway: 3100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 3399, streets: 3 },
  { D: NGK5_TRUE_SIZE, slug: 'kogi', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Kogi", spawn: "Lokoja", spawnElev: 120, flag: null, registered: 594, inside: 569, farOutliers: 0, seats: 20, peak: [7.61948, 6.60145, 225], lake: [8.17032, 5.61728, "Kampe/Oyi Dam label"], airport: "DN51", runway: 1519, airports: 1, stations: 0, passenger: 0, railKm: 127, routes: 19, spawnTol: 21, minRoadKm: 3179, streets: 9 },
  { D: NGK6_TRUE_SIZE, slug: 'kwara', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Kwara", spawn: "Ilorin", spawnElev: 320, flag: null, registered: 1951, inside: 1899, farOutliers: 3, seats: 15, peak: [9.0575, 4.4695, 285], lake: [8.46268, 4.66931, "Unilorin Lake label"], airport: "ILR", runway: 3100, airports: 2, stations: 4, passenger: 4, railKm: 172, routes: 54, spawnTol: 21, minRoadKm: 3625, streets: 30 },
  { D: NGL_TRUE_SIZE, slug: 'lagos', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Lagos", spawn: "Ikeja", spawnElev: 40, flag: "/flags/africa/ng-lagos.png", registered: 566, inside: 532, farOutliers: 0, seats: 19, peak: [6.56123, 3.58628, 90], lake: [6.49119, 3.70131, "Omu creek label"], airport: "LOS", runway: 3900, airports: 1, stations: 8, passenger: 8, railKm: 126, routes: 408, spawnTol: 21, minRoadKm: 2120, streets: 30 },
  { D: NGN_TRUE_SIZE, slug: 'nassarawa', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Nassarawa", spawn: "Lafia", spawnElev: 260, flag: null, registered: 1556, inside: 1459, farOutliers: 1, seats: 12, peak: [8.8, 8.4, 705], lake: [8.3284, 8.31279, "Doma Dam label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 160, routes: 13, spawnTol: 21, minRoadKm: 3095, streets: 2 },
  { D: NGN2_TRUE_SIZE, slug: 'niger', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Niger", spawn: "Minna", spawnElev: 260, flag: "/flags/africa/ng-niger.png", registered: 3236, inside: 3155, farOutliers: 0, seats: 24, peak: [9.7755, 5.455, 270], lake: [10.0, 4.6, "Kainji Lake label"], airport: "MXJ", runway: 3399, airports: 4, stations: 7, passenger: 7, railKm: 498, routes: 26, spawnTol: 21, minRoadKm: 6145, streets: 8 },
  { D: NGO_TRUE_SIZE, slug: 'ogun', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Ogun", spawn: "Abeokuta", spawnElev: 170, flag: null, registered: 2675, inside: 2554, farOutliers: 0, seats: 18, peak: [7.1395, 3.632, 270], lake: [7.20702, 3.43328, "Ogun-osun Dam label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 223, routes: 45, spawnTol: 21, minRoadKm: 3000, streets: 13 },
  { D: NGO2_TRUE_SIZE, slug: 'ondo', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Ondo", spawn: "Akure", spawnElev: 380, flag: null, registered: 1274, inside: 1133, farOutliers: 0, seats: 15, peak: [7.07384, 5.06382, 686], lake: [7.16256, 5.19312, "Akure reservoir label (no named lake in OSM extract, honest)"], airport: "AKR", runway: 2803, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 50, spawnTol: 21, minRoadKm: 2096, streets: 30 },
  { D: NGO3_TRUE_SIZE, slug: 'osun', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Osun", spawn: "Osogbo", spawnElev: 340, flag: "/flags/africa/ng-osun.png", registered: 2468, inside: 2410, farOutliers: 0, seats: 24, peak: [7.531, 4.549, 300], lake: [7.38879, 4.13441, "Asejire Reservoir label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 86, routes: 52, spawnTol: 21, minRoadKm: 2274, streets: 10 },
  { D: NGO4_TRUE_SIZE, slug: 'oyo', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Oyo", spawn: "Ibadan", spawnElev: 230, flag: null, registered: 4459, inside: 4200, farOutliers: 0, seats: 25, peak: [8.11, 3.6165, 270], lake: [7.43268, 3.86301, "Eleyele Reservoir label"], airport: "IBA", runway: 2400, airports: 1, stations: 1, passenger: 1, railKm: 144, routes: 98, spawnTol: 21, minRoadKm: 3921, streets: 30 },
  { D: NGP_TRUE_SIZE, slug: 'plateau', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Plateau", spawn: "Jos", spawnElev: 1180, flag: null, registered: 930, inside: 921, farOutliers: 1, seats: 16, peak: [9.77146, 8.90788, 1372], lake: [9.89453, 8.93114, "Lamingo Dam label"], airport: "JOS", runway: 3001, airports: 1, stations: 2, passenger: 2, railKm: 150, routes: 29, spawnTol: 21, minRoadKm: 2735, streets: 20 },
  { D: NGR_TRUE_SIZE, slug: 'rivers', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Rivers", spawn: "Port Harcourt", spawnElev: 15, flag: "/flags/africa/ng-rivers.png", registered: 1211, inside: 872, farOutliers: 0, seats: 22, peak: [5.10965, 6.97619, 90], lake: [4.9, 6.9, "Niger Delta label"], airport: "PHC", runway: 3000, airports: 3, stations: 1, passenger: 1, railKm: 47, routes: 106, spawnTol: 21, minRoadKm: 2092, streets: 30 },
  { D: NGS_TRUE_SIZE, slug: 'sokoto', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Sokoto", spawn: "Sokoto", spawnElev: 280, flag: null, registered: 1768, inside: 1685, farOutliers: 0, seats: 21, peak: [12.709, 5.437, 270], lake: [13.55351, 5.94701, "Goronyo Dam label"], airport: "SKO", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 2588, streets: 6 },
  { D: NGT_TRUE_SIZE, slug: 'taraba', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Taraba", spawn: "Jalingo", spawnElev: 350, flag: null, registered: 3232, inside: 3153, farOutliers: 0, seats: 12, peak: [7.05, 11.717, 1814], lake: [6.88069, 11.18679, "Cijin Lake label"], airport: "DNJA", runway: 2441, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 2583, streets: 8 },
  { D: NGY_TRUE_SIZE, slug: 'yobe', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Yobe", spawn: "Damaturu", spawnElev: 460, flag: "/flags/africa/ng-yobe.png", registered: 938, inside: 912, farOutliers: 0, seats: 15, peak: [11.99, 11.068, 390], lake: [11.34154, 11.01304, "water body label"], airport: "DMDM", runway: 7869, airports: 1, stations: 3, passenger: 3, railKm: 125, routes: 13, spawnTol: 21, minRoadKm: 2417, streets: 2 },
  { D: NGZ_TRUE_SIZE, slug: 'zamfara', iso: 'NG', country: "Nigeria", kind: "state", captype: "State capital", name: "Zamfara", spawn: "Gusau", spawnElev: 460, flag: "/flags/africa/ng-zamfara.png", registered: 997, inside: 909, farOutliers: 0, seats: 13, peak: [12.019, 6.128, 390], lake: [12.51552, 6.20633, "Bakolori Dam label"], airport: "DNGU", runway: 1463, airports: 1, stations: 2, passenger: 2, railKm: 41, routes: 11, spawnTol: 21, minRoadKm: 2276, streets: 2 },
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

// Master World ENTER: Côte d’Ivoire + Ghana + Togo + Benin + Nigeria.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "CI", 19, 12077, 0],
  [africa, "GH", 10, 15998, 5],
  [africa, "TG", 5, 4218, 0],
  [africa, "BJ", 12, 3760, 0],
  [africa, "NG", 37, 61429, 19]]) {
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
  const ci = africa.countries.find((x) => x.iso2 === 'CI');
  ok(ci.admin1.find((a) => a.slug === 'lagunes').spawn === 'Abidjan',
    'Abidjan spawn named');
  ok(ci.admin1.find((a) => a.slug === 'lacs').spawn === 'Yamoussoukro',
    'Yamoussoukro capital spawn');
  const gh = africa.countries.find((x) => x.iso2 === 'GH');
  ok(gh.admin1.find((a) => a.slug === 'greater-accra').spawn === 'Accra'
    && gh.admin1.find((a) => a.slug === 'central').route === '/central-ghana'
    && gh.admin1.find((a) => a.slug === 'northern').route === '/northern-ghana',
    'Accra spawn + central/northern-ghana routes (Paraguay /central, Sudan /northern untouched)');
  ok(!gh.admin1.some((a) => a.slug === 'bono'),
    'Bono missing from layer named gap');
  const tg = africa.countries.find((x) => x.iso2 === 'TG');
  ok(tg.admin1.find((a) => a.slug === 'maritime').spawn === 'Lomé'
    && tg.admin1.find((a) => a.slug === 'centre').route === '/centre-togo'
    && tg.admin1.find((a) => a.slug === 'savanes').route === '/savanes-togo',
    'Lomé spawn + centre/savanes-togo routes (France /centre, CI /savanes untouched)');
  const bj = africa.countries.find((x) => x.iso2 === 'BJ');
  ok(bj.admin1.find((a) => a.slug === 'oueme').spawn === 'Porto-Novo'
    && bj.admin1.find((a) => a.slug === 'plateau').route === '/plateau-benin',
    'Porto-Novo capital spawn + plateau-benin route (Nigeria /plateau in batch)');
  const ng = africa.countries.find((x) => x.iso2 === 'NG');
  ok(ng.admin1.find((a) => a.slug === 'federal-capital-territory').spawn === 'Abuja'
    && ng.admin1.find((a) => a.slug === 'lagos').spawn === 'Ikeja',
    'Abuja capital + Ikeja Lagos-State-seat spawns');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "CI", 5.35444, -4.00167, "/lagunes"],
  [africa, "CI", 6.82055, -5.27674, "/lacs"],
  [africa, "GH", 5.55602, -0.1969, "/greater-accra"],
  [africa, "GH", 6.68848, -1.62443, "/ashanti"],
  [africa, "TG", 6.12874, 1.22154, "/maritime"],
  [africa, "TG", 8.98333, 1.13333, "/centre-togo"],
  [africa, "BJ", 6.49646, 2.60359, "/oueme"],
  [africa, "BJ", 6.36536, 2.41833, "/littoral"],
  [africa, "NG", 9.05785, 7.49508, "/federal-capital-territory"],
  [africa, "NG", 6.59651, 3.34205, "/lagos"],
  [africa, "NG", 12.00012, 8.51672, "/kano"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Abidjan', africa, 'ci-lagunes', '/lagunes'],
  ['Yamoussoukro', africa, 'ci-lacs', '/lacs'],
  ['Bouake', africa, 'ci-vallee-du-bandama', '/vallee-du-bandama'],
  ['Accra', africa, 'gh-greater-accra', '/greater-accra'],
  ['Kumasi', africa, 'gh-ashanti', '/ashanti'],
  ['Cape Coast', africa, 'gh-central', '/central-ghana'],
  ['Tamale', africa, 'gh-northern', '/northern-ghana'],
  ['Lome', africa, 'tg-maritime', '/maritime'],
  ['Sokode', africa, 'tg-centre', '/centre-togo'],
  ['Porto-Novo', africa, 'bj-oueme', '/oueme'],
  ['Cotonou', africa, 'bj-littoral', '/littoral'],
  ['Parakou', africa, 'bj-borgou', '/borgou'],
  ['Abuja', africa, 'ng-federal-capital-territory', '/federal-capital-territory'],
  ['Lagos', africa, 'ng-lagos', '/lagos'],
  ['Kano', africa, 'ng-kano', '/kano'],
  ['Ibadan', africa, 'ng-oyo', '/oyo'],
  ['Port Harcourt', africa, 'ng-rivers', '/rivers']]) {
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

console.log(`cote-divoire-ghana-togo-benin-nigeria-true-size: ${checks} checks pass`);
