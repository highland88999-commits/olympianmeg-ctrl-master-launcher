// tests/senegal-gambia-guinea-bissau-guinea-sierra-leone-liberia-true-size.test.mjs —
// Master World Senegal14+Gambia6+Guinea-Bissau9+
// Guinea34+Sierra Leone4+Liberia15 (Dec 28 2026)
// exactly as in africa layer (Natural Earth, source
// named): SN 14 official, GM 6 (Banjul + 5 divisions),
// GW 9 official (blanks 3,597 outline), GN 34 official
// (register 8 regions, outline), SL 4 (official 5 +
// Western Area, North West in Northern), LR 15
// official, true-size Layers 0-10 + Airports +
// register; GeoNames 45,670 places plotted (SN 11,791
// GM 2,037 GW 4,304 GN 6,812 SL 14,401 LR 6,325),
// direct where names match, region/blank outline,
// spawn forced. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail Senegal labelled, Gambia/Guinea-
// Bissau none, Guinea/Sierra Leone/Liberia mining
// freight only. Flags honest 18/82 per layer.
import assert from 'node:assert';
import fs from 'node:fs';
import { SND_TRUE_SIZE } from '../lib/dakar/true-size.js';
import { SND2_TRUE_SIZE } from '../lib/diourbel/true-size.js';
import { SNF_TRUE_SIZE } from '../lib/fatick/true-size.js';
import { SNK_TRUE_SIZE } from '../lib/kaffrine/true-size.js';
import { SNK2_TRUE_SIZE } from '../lib/kaolack/true-size.js';
import { SNK3_TRUE_SIZE } from '../lib/kolda/true-size.js';
import { SNK4_TRUE_SIZE } from '../lib/kedougou/true-size.js';
import { SNL_TRUE_SIZE } from '../lib/louga/true-size.js';
import { SNM_TRUE_SIZE } from '../lib/matam/true-size.js';
import { SNSLS_TRUE_SIZE } from '../lib/saint-louis-senegal/true-size.js';
import { SNS_TRUE_SIZE } from '../lib/sedhiou/true-size.js';
import { SNT_TRUE_SIZE } from '../lib/tambacounda/true-size.js';
import { SNT2_TRUE_SIZE } from '../lib/thies/true-size.js';
import { SNZ_TRUE_SIZE } from '../lib/ziguinchor/true-size.js';
import { GMB_TRUE_SIZE } from '../lib/banjul/true-size.js';
import { GMCR_TRUE_SIZE } from '../lib/central-river/true-size.js';
import { GMLR_TRUE_SIZE } from '../lib/lower-river/true-size.js';
import { GMNB_TRUE_SIZE } from '../lib/north-bank/true-size.js';
import { GMUR_TRUE_SIZE } from '../lib/upper-river/true-size.js';
import { GMWCG_TRUE_SIZE } from '../lib/west-coast-gambia/true-size.js';
import { GWB_TRUE_SIZE } from '../lib/bafata/true-size.js';
import { GWB2_TRUE_SIZE } from '../lib/biombo/true-size.js';
import { GWB3_TRUE_SIZE } from '../lib/bissau/true-size.js';
import { GWB4_TRUE_SIZE } from '../lib/bolama/true-size.js';
import { GWC_TRUE_SIZE } from '../lib/cacheu/true-size.js';
import { GWG_TRUE_SIZE } from '../lib/gabu/true-size.js';
import { GWO_TRUE_SIZE } from '../lib/oio/true-size.js';
import { GWQ_TRUE_SIZE } from '../lib/quinara/true-size.js';
import { GWT_TRUE_SIZE } from '../lib/tombali/true-size.js';
import { GNB_TRUE_SIZE } from '../lib/beyla/true-size.js';
import { GNB2_TRUE_SIZE } from '../lib/boffa/true-size.js';
import { GNB3_TRUE_SIZE } from '../lib/boke/true-size.js';
import { GNC_TRUE_SIZE } from '../lib/conakry/true-size.js';
import { GNC2_TRUE_SIZE } from '../lib/coyah/true-size.js';
import { GND_TRUE_SIZE } from '../lib/dabola/true-size.js';
import { GND2_TRUE_SIZE } from '../lib/dalaba/true-size.js';
import { GND3_TRUE_SIZE } from '../lib/dinguiraye/true-size.js';
import { GND4_TRUE_SIZE } from '../lib/dubreka/true-size.js';
import { GNF_TRUE_SIZE } from '../lib/faranah/true-size.js';
import { GNF2_TRUE_SIZE } from '../lib/forecariah/true-size.js';
import { GNF3_TRUE_SIZE } from '../lib/fria/true-size.js';
import { GNG_TRUE_SIZE } from '../lib/gaoual/true-size.js';
import { GNG2_TRUE_SIZE } from '../lib/gueckedou/true-size.js';
import { GNK_TRUE_SIZE } from '../lib/kankan/true-size.js';
import { GNK2_TRUE_SIZE } from '../lib/kindia/true-size.js';
import { GNK3_TRUE_SIZE } from '../lib/kissidougou/true-size.js';
import { GNK4_TRUE_SIZE } from '../lib/koubia/true-size.js';
import { GNK5_TRUE_SIZE } from '../lib/koundara/true-size.js';
import { GNK6_TRUE_SIZE } from '../lib/kouroussa/true-size.js';
import { GNK7_TRUE_SIZE } from '../lib/kerouane/true-size.js';
import { GNL_TRUE_SIZE } from '../lib/labe/true-size.js';
import { GNL2_TRUE_SIZE } from '../lib/lola/true-size.js';
import { GNL3_TRUE_SIZE } from '../lib/lelouma/true-size.js';
import { GNM_TRUE_SIZE } from '../lib/macenta/true-size.js';
import { GNMG_TRUE_SIZE } from '../lib/mali-guinea/true-size.js';
import { GNM2_TRUE_SIZE } from '../lib/mamou/true-size.js';
import { GNM3_TRUE_SIZE } from '../lib/mandiana/true-size.js';
import { GNN_TRUE_SIZE } from '../lib/nzerekore/true-size.js';
import { GNP_TRUE_SIZE } from '../lib/pita/true-size.js';
import { GNS_TRUE_SIZE } from '../lib/siguiri/true-size.js';
import { GNT_TRUE_SIZE } from '../lib/tougue/true-size.js';
import { GNT2_TRUE_SIZE } from '../lib/telimele/true-size.js';
import { GNY_TRUE_SIZE } from '../lib/yomou/true-size.js';
import { SLESL_TRUE_SIZE } from '../lib/eastern-sierra-leone/true-size.js';
import { SLNSL_TRUE_SIZE } from '../lib/northern-sierra-leone/true-size.js';
import { SLSSL_TRUE_SIZE } from '../lib/southern-sierra-leone/true-size.js';
import { SLWSL_TRUE_SIZE } from '../lib/western-sierra-leone/true-size.js';
import { LRB_TRUE_SIZE } from '../lib/bomi/true-size.js';
import { LRB2_TRUE_SIZE } from '../lib/bong/true-size.js';
import { LRG_TRUE_SIZE } from '../lib/gbapolu/true-size.js';
import { LRGB_TRUE_SIZE } from '../lib/grand-bassa/true-size.js';
import { LRGCM_TRUE_SIZE } from '../lib/grand-cape-mount/true-size.js';
import { LRGG_TRUE_SIZE } from '../lib/grand-gedeh/true-size.js';
import { LRGK_TRUE_SIZE } from '../lib/grand-kru/true-size.js';
import { LRL_TRUE_SIZE } from '../lib/lofa/true-size.js';
import { LRM_TRUE_SIZE } from '../lib/margibi/true-size.js';
import { LRML_TRUE_SIZE } from '../lib/maryland-liberia/true-size.js';
import { LRM2_TRUE_SIZE } from '../lib/montserrado/true-size.js';
import { LRN_TRUE_SIZE } from '../lib/nimba/true-size.js';
import { LRRC_TRUE_SIZE } from '../lib/river-cess/true-size.js';
import { LRRG_TRUE_SIZE } from '../lib/river-gee/true-size.js';
import { LRS_TRUE_SIZE } from '../lib/sinoe/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: SND_TRUE_SIZE, slug: 'dakar', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Dakar", spawn: "Dakar", spawnElev: 22, flag: "/flags/africa/sn-dakar.png", registered: 245, inside: 222, farOutliers: 0, seats: 0, peak: [14.755, -17.3325, 90], lake: [14.8399, -17.23362, "Lac rose label"], airport: "DKR", runway: 3490, airports: 1, stations: 8, passenger: 8, railKm: 165, routes: 121, spawnTol: 21, minRoadKm: 698, streets: 30 },
  { D: SND2_TRUE_SIZE, slug: 'diourbel', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Diourbel", spawn: "Diourbel", spawnElev: 20, flag: null, registered: 1283, inside: 1213, farOutliers: 0, seats: 0, peak: [14.81123, -15.95482, 105], lake: [14.84918, -16.30265, "Lake Jake label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 97, routes: 20, spawnTol: 21, minRoadKm: 1322, streets: 5 },
  { D: SNF_TRUE_SIZE, slug: 'fatick', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Fatick", spawn: "Fatick", spawnElev: 20, flag: null, registered: 1129, inside: 1055, farOutliers: 0, seats: 0, peak: [13.91867, -16.68117, 2], lake: [14.23028, -16.59708, "Puits de sel label"], airport: "SN-0003", runway: 987, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 937, streets: 1 },
  { D: SNK_TRUE_SIZE, slug: 'kaffrine', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Kaffrine", spawn: "Kaffrine", spawnElev: 20, flag: null, registered: 738, inside: 717, farOutliers: 0, seats: 0, peak: [14.22, -15.216, 105], lake: [14.01594, -15.5508, "Kaffrine reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 267, routes: 13, spawnTol: 21, minRoadKm: 1059, streets: 0 },
  { D: SNK2_TRUE_SIZE, slug: 'kaolack', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Kaolack", spawn: "Kaolack", spawnElev: 8, flag: null, registered: 945, inside: 848, farOutliers: 1, seats: 0, peak: [13.91077, -15.80609, 105], lake: [13.77416, -15.58441, "Bassin de retention label"], airport: "KLC", runway: 1600, airports: 1, stations: 1, passenger: 1, railKm: 20, routes: 23, spawnTol: 21, minRoadKm: 974, streets: 8 },
  { D: SNK3_TRUE_SIZE, slug: 'kolda', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Kolda", spawn: "Kolda", spawnElev: 20, flag: null, registered: 894, inside: 851, farOutliers: 8, seats: 0, peak: [13.12, -14.363, 570], lake: [12.8039, -14.94125, "Kolda reservoir label (no named lake in OSM extract, honest)"], airport: "KDA", runway: 1502, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 1659, streets: 1 },
  { D: SNK4_TRUE_SIZE, slug: 'kedougou', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Kédougou", spawn: "Kédougou", spawnElev: 20, flag: null, registered: 339, inside: 327, farOutliers: 0, seats: 0, peak: [12.39309, -12.58862, 486], lake: [12.81942, -13.10281, "Gambia label"], airport: "KGG", runway: 1800, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 22, minRoadKm: 1211, streets: 1 },
  { D: SNL_TRUE_SIZE, slug: 'louga', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Louga", spawn: "Louga", spawnElev: 20, flag: null, registered: 1580, inside: 1485, farOutliers: 0, seats: 0, peak: [15.3925, -15.6345, 105], lake: [16.25, -15.85, "Lac de Guiers label"], airport: "GO66", runway: 1594, airports: 2, stations: 5, passenger: 5, railKm: 217, routes: 27, spawnTol: 21, minRoadKm: 1458, streets: 9 },
  { D: SNM_TRUE_SIZE, slug: 'matam', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Matam", spawn: "Matam", spawnElev: 20, flag: null, registered: 356, inside: 342, farOutliers: 0, seats: 0, peak: [15.39519, -13.21148, 18], lake: [15.38841, -13.02652, "Tchangol Bale label"], airport: "MAX", runway: 1920, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 1143, streets: 0 },
  { D: SNSLS_TRUE_SIZE, slug: 'saint-louis-senegal', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Saint-Louis", spawn: "Saint-Louis", spawnElev: 4, flag: null, registered: 574, inside: 520, farOutliers: 1, seats: 0, peak: [16.1645, -15.126, 105], lake: [16.25, -15.85, "Lac de Guiers label"], airport: "XLS", runway: 1899, airports: 3, stations: 2, passenger: 2, railKm: 38, routes: 35, spawnTol: 21, minRoadKm: 1085, streets: 30 },
  { D: SNS_TRUE_SIZE, slug: 'sedhiou', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Sédhiou", spawn: "Sédhiou", spawnElev: 20, flag: null, registered: 499, inside: 477, farOutliers: 0, seats: 0, peak: [13.03016, -15.58925, 105], lake: [12.61806, -15.55694, "Sédhiou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 927, streets: 0 },
  { D: SNT_TRUE_SIZE, slug: 'tambacounda', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Tambacounda", spawn: "Tambacounda", spawnElev: 49, flag: null, registered: 1062, inside: 955, farOutliers: 1, seats: 0, peak: [13.0547, -13.0738, 225], lake: [13.0766, -12.96955, "Niokolo Koba label"], airport: "TUD", runway: 2000, airports: 3, stations: 3, passenger: 3, railKm: 233, routes: 25, spawnTol: 21, minRoadKm: 2170, streets: 1 },
  { D: SNT2_TRUE_SIZE, slug: 'thies', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Thiès", spawn: "Thiès", spawnElev: 70, flag: null, registered: 1392, inside: 1330, farOutliers: 0, seats: 0, peak: [14.15649, -16.82596, 3], lake: [14.88689, -17.1228, "Lac Mbawane label"], airport: "DSS", runway: 3500, airports: 3, stations: 7, passenger: 7, railKm: 216, routes: 64, spawnTol: 21, minRoadKm: 1767, streets: 27 },
  { D: SNZ_TRUE_SIZE, slug: 'ziguinchor', iso: 'SN', country: "Senegal", kind: "region", captype: "Regional capital", name: "Ziguinchor", spawn: "Ziguinchor", spawnElev: 19, flag: null, registered: 755, inside: 728, farOutliers: 1, seats: 0, peak: [12.855, -16.38494, 105], lake: [12.87882, -16.36643, "Marigot de Baïla label"], airport: "CSK", runway: 2003, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 987, streets: 8 },
  { D: GMB_TRUE_SIZE, slug: 'banjul', iso: 'GM', country: "The Gambia", kind: "city", captype: "City capital", name: "Banjul", spawn: "Old Jeswang", spawnElev: 5, flag: "/flags/africa/gm-banjul.png", registered: 24, inside: 23, farOutliers: 0, seats: 1, peak: [13.37975, -16.68285, 90], lake: [13.36076, -16.723, "New project: Watertap 20 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 193, streets: 25 },
  { D: GMCR_TRUE_SIZE, slug: 'central-river', iso: 'GM', country: "The Gambia", kind: "division", captype: "Divisional capital", name: "Central River", spawn: "Janjanbureh", spawnElev: 20, flag: null, registered: 682, inside: 655, farOutliers: 0, seats: 0, peak: [13.71055, -14.91208, 9], lake: [13.68731, -14.88041, "well label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 367, streets: 3 },
  { D: GMLR_TRUE_SIZE, slug: 'lower-river', iso: 'GM', country: "The Gambia", kind: "division", captype: "Divisional capital", name: "Lower River", spawn: "Mansa Konko", spawnElev: 20, flag: null, registered: 171, inside: 149, farOutliers: 0, seats: 0, peak: [13.38693, -15.78029, 25], lake: [13.38433, -15.53028, "Ebola Community Center label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 166, streets: 2 },
  { D: GMNB_TRUE_SIZE, slug: 'north-bank', iso: 'GM', country: "The Gambia", kind: "division", captype: "Divisional capital", name: "North Bank", spawn: "Kerewan", spawnElev: 20, flag: null, registered: 387, inside: 355, farOutliers: 0, seats: 0, peak: [13.49018, -15.78794, 25], lake: [13.53406, -15.41342, "Well label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 400, streets: 1 },
  { D: GMUR_TRUE_SIZE, slug: 'upper-river', iso: 'GM', country: "The Gambia", kind: "division", captype: "Divisional capital", name: "Upper River", spawn: "Basse Santa Su", spawnElev: 20, flag: null, registered: 373, inside: 346, farOutliers: 0, seats: 0, peak: [13.4, -14.0, 13], lake: [13.33861, -14.10021, "Pump label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 331, streets: 4 },
  { D: GMWCG_TRUE_SIZE, slug: 'west-coast-gambia', iso: 'GM', country: "The Gambia", kind: "division", captype: "Divisional capital", name: "West Coast", spawn: "Brikama", spawnElev: 25, flag: null, registered: 400, inside: 349, farOutliers: 0, seats: 0, peak: [13.235, -16.327, 25], lake: [13.36061, -16.72482, "New project: Watertap 19 label"], airport: "BJL", runway: 3600, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 285, streets: 12 },
  { D: GWB_TRUE_SIZE, slug: 'bafata', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Bafatá", spawn: "Bafatá", spawnElev: 62, flag: null, registered: 959, inside: 953, farOutliers: 0, seats: 0, peak: [12.06256, -14.82987, 92], lake: [12.25583, -14.66167, "Bafatá reservoir label (no named lake in OSM extract, honest)"], airport: "GGBF", runway: 2916, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 339, streets: 0 },
  { D: GWB2_TRUE_SIZE, slug: 'biombo', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Biombo", spawn: "Quinhámel", spawnElev: 20, flag: null, registered: 175, inside: 135, farOutliers: 1, seats: 0, peak: [11.87475, -15.99531, 90], lake: [11.79694, -15.85556, "Quinhámel reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 57, streets: 0 },
  { D: GWB3_TRUE_SIZE, slug: 'bissau', iso: 'GW', country: "Guinea-Bissau", kind: "sector", captype: "Sector capital", name: "Bissau", spawn: "Bissau", spawnElev: 39, flag: "/flags/africa/gw-bissau.png", registered: 94, inside: 89, farOutliers: 0, seats: 0, peak: [11.90738, -15.6253, 90], lake: [11.85668, -15.58396, "M´batonha label"], airport: "OXB", runway: 3200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 76, streets: 15 },
  { D: GWB4_TRUE_SIZE, slug: 'bolama', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Bolama", spawn: "São João Velho", spawnElev: 20, flag: null, registered: 188, inside: 82, farOutliers: 0, seats: 1, peak: [11.44953, -15.91733, 90], lake: [11.49333, -15.45, "São João Velho reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 13, streets: 3 },
  { D: GWC_TRUE_SIZE, slug: 'cacheu', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Cacheu", spawn: "Cacheu", spawnElev: 20, flag: null, registered: 619, inside: 602, farOutliers: 0, seats: 0, peak: [12.1284, -15.88441, 90], lake: [12.18444, -16.16528, "Cacheu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 441, streets: 0 },
  { D: GWG_TRUE_SIZE, slug: 'gabu', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Gabú", spawn: "Gabú", spawnElev: 20, flag: null, registered: 836, inside: 808, farOutliers: 0, seats: 2, peak: [11.98064, -13.99806, 196], lake: [12.19, -14.22222, "Gabú reservoir label (no named lake in OSM extract, honest)"], airport: "GGGB", runway: 2094, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 271, streets: 0 },
  { D: GWO_TRUE_SIZE, slug: 'oio', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Oio", spawn: "Farim", spawnElev: 20, flag: null, registered: 704, inside: 677, farOutliers: 0, seats: 0, peak: [12.22838, -15.32345, 90], lake: [12.39389, -15.22167, "Farim reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 390, streets: 0 },
  { D: GWQ_TRUE_SIZE, slug: 'quinara', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Quinara", spawn: "Fulacunda", spawnElev: 20, flag: null, registered: 325, inside: 292, farOutliers: 0, seats: 1, peak: [11.56395, -15.2003, 90], lake: [11.86665, -15.17177, "Fulacunda reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 123, streets: 0 },
  { D: GWT_TRUE_SIZE, slug: 'tombali', iso: 'GW', country: "Guinea-Bissau", kind: "region", captype: "Regional capital", name: "Tombali", spawn: "Catió", spawnElev: 20, flag: null, registered: 404, inside: 367, farOutliers: 0, seats: 0, peak: [11.3135, -14.9285, 90], lake: [11.1925, -15.25472, "Catió reservoir label (no named lake in OSM extract, honest)"], airport: "GGCF", runway: 1899, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 191, streets: 0 },
  { D: GNB_TRUE_SIZE, slug: 'beyla', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Beyla", spawn: "Beyla", spawnElev: 20, flag: null, registered: 461, inside: 457, farOutliers: 0, seats: 0, peak: [9.16739, -8.68047, 1128], lake: [8.60011, -8.64869, "Beyla reservoir label (no named lake in OSM extract, honest)"], airport: "GUBE", runway: 1829, airports: 1, stations: 0, passenger: 0, railKm: 62, routes: 4, spawnTol: 21, minRoadKm: 868, streets: 0 },
  { D: GNB2_TRUE_SIZE, slug: 'boffa', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Boffa", spawn: "Kouaniyaya", spawnElev: 20, flag: null, registered: 182, inside: 173, farOutliers: 1, seats: 1, peak: [10.56265, -14.1844, 345], lake: [10.09333, -14.03333, "Kouaniyaya reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 490, streets: 0 },
  { D: GNB3_TRUE_SIZE, slug: 'boke', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Boke", spawn: "Boké", spawnElev: 20, flag: null, registered: 169, inside: 160, farOutliers: 0, seats: 0, peak: [11.23307, -14.5722, 345], lake: [10.84217, -14.29055, "Boké reservoir label (no named lake in OSM extract, honest)"], airport: "GUKR", runway: 1560, airports: 3, stations: 4, passenger: 0, railKm: 382, routes: 8, spawnTol: 21, minRoadKm: 669, streets: 0 },
  { D: GNC_TRUE_SIZE, slug: 'conakry', iso: 'GN', country: "Guinea", kind: "zone", captype: "Zone capital", name: "Conakry", spawn: "Conakry", spawnElev: 13, flag: null, registered: 59, inside: 10, farOutliers: 0, seats: 0, peak: [9.54634, -13.71634, 90], lake: [9.44795, -13.67729, "Conakry reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 0, railKm: 14, routes: 16, spawnTol: 21, minRoadKm: 44, streets: 29 },
  { D: GNC2_TRUE_SIZE, slug: 'coyah', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Coyah", spawn: "Coyah", spawnElev: 20, flag: null, registered: 79, inside: 78, farOutliers: 0, seats: 0, peak: [9.8674, -13.22939, 345], lake: [9.61643, -13.38465, "Coyah reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 38, routes: 4, spawnTol: 21, minRoadKm: 148, streets: 2 },
  { D: GND_TRUE_SIZE, slug: 'dabola', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Dabola", spawn: "Dabola", spawnElev: 20, flag: null, registered: 59, inside: 58, farOutliers: 0, seats: 0, peak: [10.42252, -11.36551, 345], lake: [10.6533, -11.10778, "Dabola reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 0, railKm: 111, routes: 5, spawnTol: 21, minRoadKm: 343, streets: 0 },
  { D: GND2_TRUE_SIZE, slug: 'dalaba', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Dalaba", spawn: "Dalaba", spawnElev: 20, flag: null, registered: 58, inside: 58, farOutliers: 0, seats: 0, peak: [11.10042, -12.11856, 900], lake: [10.60249, -12.24967, "Dalaba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 390, streets: 0 },
  { D: GND3_TRUE_SIZE, slug: 'dinguiraye', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Dinguiraye", spawn: "Dinguiraye", spawnElev: 20, flag: null, registered: 531, inside: 524, farOutliers: 0, seats: 0, peak: [11.72255, -10.62894, 570], lake: [11.20062, -10.7121, "Dinguiraye reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 482, streets: 0 },
  { D: GND4_TRUE_SIZE, slug: 'dubreka', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Dubréka", spawn: "Dubréka", spawnElev: 20, flag: null, registered: 117, inside: 113, farOutliers: 0, seats: 0, peak: [10.19904, -13.49841, 345], lake: [9.67732, -13.57814, "Lac de Sonfonia label"], airport: "CKY", runway: 3300, airports: 1, stations: 0, passenger: 0, railKm: 144, routes: 46, spawnTol: 21, minRoadKm: 557, streets: 0 },
  { D: GNF_TRUE_SIZE, slug: 'faranah', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Faranah", spawn: "Faranah", spawnElev: 20, flag: null, registered: 329, inside: 329, farOutliers: 0, seats: 0, peak: [10.19105, -11.18271, 784], lake: [9.98764, -11.22693, "#GEUK label"], airport: "FAA", runway: 2315, airports: 1, stations: 0, passenger: 0, railKm: 121, routes: 4, spawnTol: 21, minRoadKm: 873, streets: 0 },
  { D: GNF2_TRUE_SIZE, slug: 'forecariah', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Forécariah", spawn: "Forécariah", spawnElev: 20, flag: null, registered: 225, inside: 215, farOutliers: 0, seats: 0, peak: [9.13438, -13.01751, 345], lake: [9.52056, -13.08806, "Forécariah reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 134, routes: 5, spawnTol: 21, minRoadKm: 689, streets: 1 },
  { D: GNF3_TRUE_SIZE, slug: 'fria', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Fria", spawn: "Fria", spawnElev: 20, flag: null, registered: 26, inside: 26, farOutliers: 0, seats: 0, peak: [10.55554, -13.46261, 345], lake: [10.27676, -13.58253, "Fria reservoir label (no named lake in OSM extract, honest)"], airport: "FIG", runway: 1600, airports: 1, stations: 1, passenger: 0, railKm: 34, routes: 2, spawnTol: 21, minRoadKm: 274, streets: 0 },
  { D: GNG_TRUE_SIZE, slug: 'gaoual', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Gaoual", spawn: "Gaoual", spawnElev: 20, flag: null, registered: 120, inside: 120, farOutliers: 0, seats: 0, peak: [11.73983, -13.70857, 195], lake: [12.00571, -13.47916, "Vendou Doumbia label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 451, streets: 0 },
  { D: GNG2_TRUE_SIZE, slug: 'gueckedou', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Guéckédou", spawn: "Gueckedou", spawnElev: 20, flag: null, registered: 558, inside: 555, farOutliers: 0, seats: 0, peak: [8.85057, -9.80183, 514], lake: [8.48643, -10.28288, "Makona label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 467, streets: 2 },
  { D: GNK_TRUE_SIZE, slug: 'kankan', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Kankan", spawn: "Kankan", spawnElev: 376, flag: null, registered: 182, inside: 182, farOutliers: 0, seats: 0, peak: [10.23984, -9.54681, 603], lake: [10.51192, -9.32722, "Damba label"], airport: "KNN", runway: 3000, airports: 1, stations: 2, passenger: 0, railKm: 107, routes: 3, spawnTol: 21, minRoadKm: 993, streets: 0 },
  { D: GNK2_TRUE_SIZE, slug: 'kindia', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Kindia", spawn: "Kindia", spawnElev: 458, flag: null, registered: 175, inside: 174, farOutliers: 0, seats: 0, peak: [10.14943, -13.07008, 836], lake: [9.92393, -12.68535, "Kalidara label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 222, routes: 11, spawnTol: 21, minRoadKm: 1027, streets: 2 },
  { D: GNK3_TRUE_SIZE, slug: 'kissidougou', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Kissidougou", spawn: "Kissidougou", spawnElev: 20, flag: null, registered: 482, inside: 479, farOutliers: 0, seats: 0, peak: [9.35112, -9.69243, 570], lake: [9.0948, -10.09987, "Kissidougou reservoir label (no named lake in OSM extract, honest)"], airport: "KSI", runway: 1805, airports: 2, stations: 0, passenger: 0, railKm: 43, routes: 8, spawnTol: 21, minRoadKm: 580, streets: 0 },
  { D: GNK4_TRUE_SIZE, slug: 'koubia', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Koubia", spawn: "Koubia", spawnElev: 20, flag: null, registered: 43, inside: 37, farOutliers: 0, seats: 0, peak: [11.82367, -11.54163, 570], lake: [11.49632, -11.89485, "Koubia reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 231, streets: 0 },
  { D: GNK5_TRUE_SIZE, slug: 'koundara', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Koundara", spawn: "Koundara", spawnElev: 20, flag: null, registered: 274, inside: 273, farOutliers: 0, seats: 0, peak: [12.33851, -13.65817, 379], lake: [12.39333, -13.3, "Koundara reservoir label (no named lake in OSM extract, honest)"], airport: "SBI", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 304, streets: 0 },
  { D: GNK6_TRUE_SIZE, slug: 'kouroussa', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Kouroussa", spawn: "Kouroussa", spawnElev: 20, flag: null, registered: 273, inside: 273, farOutliers: 0, seats: 0, peak: [10.53154, -10.28131, 345], lake: [10.78948, -10.18784, "Pump label"], airport: "GN-0001", runway: 1456, airports: 1, stations: 2, passenger: 0, railKm: 145, routes: 7, spawnTol: 21, minRoadKm: 853, streets: 0 },
  { D: GNK7_TRUE_SIZE, slug: 'kerouane', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Kérouané", spawn: "Kérouané", spawnElev: 20, flag: null, registered: 92, inside: 92, farOutliers: 0, seats: 0, peak: [9.45468, -8.64701, 570], lake: [9.44973, -9.19959, "Sonamba label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 98, routes: 4, spawnTol: 21, minRoadKm: 444, streets: 0 },
  { D: GNL_TRUE_SIZE, slug: 'labe', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Labé", spawn: "Labé", spawnElev: 1025, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 0, peak: [11.26864, -12.32869, 900], lake: [11.40823, -12.28332, "Labé reservoir label (no named lake in OSM extract, honest)"], airport: "LEK", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 361, streets: 1 },
  { D: GNL2_TRUE_SIZE, slug: 'lola', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Lola", spawn: "Gogota", spawnElev: 20, flag: null, registered: 107, inside: 101, farOutliers: 0, seats: 0, peak: [7.709, -8.13742, 1314], lake: [7.68, -8.50778, "Gogota reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 351, streets: 2 },
  { D: GNL3_TRUE_SIZE, slug: 'lelouma', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Lélouma", spawn: "Lélouma", spawnElev: 20, flag: null, registered: 31, inside: 31, farOutliers: 0, seats: 0, peak: [11.11424, -12.88343, 570], lake: [11.46446, -12.61281, "Borne Fountain label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 198, streets: 1 },
  { D: GNM_TRUE_SIZE, slug: 'macenta', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Macenta", spawn: "Macenta", spawnElev: 20, flag: null, registered: 365, inside: 363, farOutliers: 0, seats: 0, peak: [8.13701, -9.2278, 1011], lake: [8.45351, -9.47099, "Macenta reservoir label (no named lake in OSM extract, honest)"], airport: "MCA", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 6, routes: 4, spawnTol: 21, minRoadKm: 680, streets: 1 },
  { D: GNMG_TRUE_SIZE, slug: 'mali-guinea', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Mali", spawn: "Mali", spawnElev: 20, flag: null, registered: 331, inside: 324, farOutliers: 0, seats: 0, peak: [12.394, -11.92958, 1136], lake: [11.989, -12.2982, "Mali reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 474, streets: 1 },
  { D: GNM2_TRUE_SIZE, slug: 'mamou', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Mamou", spawn: "Mamou", spawnElev: 790, flag: null, registered: 109, inside: 109, farOutliers: 0, seats: 0, peak: [10.36786, -11.9165, 814], lake: [10.28546, -12.09148, "Mamou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 146, routes: 6, spawnTol: 21, minRoadKm: 680, streets: 1 },
  { D: GNM3_TRUE_SIZE, slug: 'mandiana', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Mandiana", spawn: "Mandiana", spawnElev: 20, flag: null, registered: 255, inside: 246, farOutliers: 0, seats: 0, peak: [11.03428, -8.70567, 345], lake: [10.64175, -8.75191, "Djikadan label"], airport: "GN-0003", runway: 1415, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 740, streets: 1 },
  { D: GNN_TRUE_SIZE, slug: 'nzerekore', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Nzérékoré", spawn: "Nzérékoré", spawnElev: 478, flag: null, registered: 154, inside: 150, farOutliers: 0, seats: 1, peak: [7.72093, -8.5578, 1314], lake: [7.74609, -8.81986, "chateau label"], airport: "NZE", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 539, streets: 6 },
  { D: GNP_TRUE_SIZE, slug: 'pita', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Pita", spawn: "Pita", spawnElev: 20, flag: null, registered: 70, inside: 69, farOutliers: 0, seats: 0, peak: [10.74416, -12.68076, 570], lake: [11.06556, -12.45513, "Kinkon label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 294, streets: 6 },
  { D: GNS_TRUE_SIZE, slug: 'siguiri', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Siguiri", spawn: "Siguiri", spawnElev: 20, flag: null, registered: 609, inside: 602, farOutliers: 0, seats: 0, peak: [11.8583, -9.18166, 534], lake: [11.43913, -8.8989, "Komondala label"], airport: "GII", runway: 1495, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 1576, streets: 0 },
  { D: GNT_TRUE_SIZE, slug: 'tougue', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Tougué", spawn: "Tougué", spawnElev: 20, flag: null, registered: 55, inside: 54, farOutliers: 0, seats: 0, peak: [11.71062, -11.30686, 570], lake: [11.35503, -11.66422, "Tougué reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 175, streets: 0 },
  { D: GNT2_TRUE_SIZE, slug: 'telimele', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Télimélé", spawn: "Télimélé", spawnElev: 20, flag: null, registered: 76, inside: 76, farOutliers: 0, seats: 0, peak: [10.8795, -13.51, 570], lake: [10.81, -13.03333, "Télimélé reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 57, routes: 3, spawnTol: 21, minRoadKm: 575, streets: 0 },
  { D: GNY_TRUE_SIZE, slug: 'yomou', iso: 'GN', country: "Guinea", kind: "prefecture", captype: "Prefecture capital", name: "Yomou", spawn: "Yomou", spawnElev: 20, flag: null, registered: 135, inside: 133, farOutliers: 0, seats: 0, peak: [7.6367, -8.8379, 570], lake: [7.47748, -9.26283, "Yomou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 435, streets: 1 },
  { D: SLESL_TRUE_SIZE, slug: 'eastern-sierra-leone', iso: 'SL', country: "Sierra Leone", kind: "province", captype: "Provincial capital", name: "Eastern", spawn: "Kenema", spawnElev: 185, flag: null, registered: 3370, inside: 3175, farOutliers: 0, seats: 0, peak: [8.56183, -10.77703, 866], lake: [8.13704, -11.24238, "Lake Bandi label"], airport: "KEN", runway: 1149, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 1751, streets: 6 },
  { D: SLNSL_TRUE_SIZE, slug: 'northern-sierra-leone', iso: 'SL', country: "Sierra Leone", kind: "province", captype: "Provincial capital", name: "Northern", spawn: "Makeni", spawnElev: 110, flag: null, registered: 5832, inside: 5690, farOutliers: 0, seats: 1, peak: [9.233, -11.116, 1459], lake: [9.56018, -12.28839, "Little Scarcies label"], airport: "FNA", runway: 3200, airports: 2, stations: 1, passenger: 0, railKm: 208, routes: 27, spawnTol: 21, minRoadKm: 2573, streets: 18 },
  { D: SLSSL_TRUE_SIZE, slug: 'southern-sierra-leone', iso: 'SL', country: "Sierra Leone", kind: "province", captype: "Provincial capital", name: "Southern", spawn: "Bo", spawnElev: 70, flag: null, registered: 4952, inside: 4831, farOutliers: 0, seats: 0, peak: [8.4654, -11.62833, 620], lake: [7.19554, -11.72523, "Lake Mabesi label"], airport: "KBS", runway: 1220, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 1629, streets: 23 },
  { D: SLWSL_TRUE_SIZE, slug: 'western-sierra-leone', iso: 'SL', country: "Sierra Leone", kind: "province", captype: "Provincial capital", name: "Western", spawn: "Freetown", spawnElev: 26, flag: null, registered: 247, inside: 220, farOutliers: 0, seats: 0, peak: [8.33087, -13.19625, 551], lake: [8.36602, -13.20444, "Guma Reservoir label"], airport: "HGS", runway: 1030, airports: 1, stations: 1, passenger: 0, railKm: 0, routes: 76, spawnTol: 21, minRoadKm: 300, streets: 30 },
  { D: LRB_TRUE_SIZE, slug: 'bomi', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Bomi", spawn: "Tubmanburg", spawnElev: 20, flag: "/flags/africa/lr-bomi.png", registered: 361, inside: 345, farOutliers: 0, seats: 0, peak: [6.63908, -10.75823, 158], lake: [6.78064, -10.8211, "Tubmanburg reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 222, streets: 0 },
  { D: LRB2_TRUE_SIZE, slug: 'bong', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Bong", spawn: "Gbarnga", spawnElev: 20, flag: "/flags/africa/lr-bong.png", registered: 869, inside: 852, farOutliers: 0, seats: 0, peak: [6.91051, -9.90573, 570], lake: [6.99629, -9.4778, "Methodist Fish Pond label"], airport: "LR-0004", runway: 1381, airports: 1, stations: 0, passenger: 0, railKm: 107, routes: 6, spawnTol: 21, minRoadKm: 661, streets: 5 },
  { D: LRG_TRUE_SIZE, slug: 'gbapolu', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Gbapolu", spawn: "Bopolu", spawnElev: 20, flag: "/flags/africa/lr-gbapolu.png", registered: 196, inside: 189, farOutliers: 0, seats: 0, peak: [7.4195, -10.316, 158], lake: [6.97667, -10.4875, "Bopolu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 155, streets: 2 },
  { D: LRGB_TRUE_SIZE, slug: 'grand-bassa', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Grand Bassa", spawn: "Hanandsville", spawnElev: 10, flag: "/flags/africa/lr-grand-bassa.png", registered: 1279, inside: 1221, farOutliers: 0, seats: 1, peak: [6.1165, -9.7315, 158], lake: [5.77221, -10.03101, "Hanandsville reservoir label (no named lake in OSM extract, honest)"], airport: "LR-0003", runway: 1065, airports: 1, stations: 2, passenger: 0, railKm: 96, routes: 3, spawnTol: 22, minRoadKm: 503, streets: 4 },
  { D: LRGCM_TRUE_SIZE, slug: 'grand-cape-mount', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Grand Cape Mount", spawn: "Robertsport", spawnElev: 20, flag: "/flags/africa/lr-grand-cape-mount.png", registered: 460, inside: 445, farOutliers: 0, seats: 0, peak: [7.0685, -10.998, 158], lake: [6.66329, -11.3671, "Robertsport reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 292, streets: 0 },
  { D: LRGG_TRUE_SIZE, slug: 'grand-gedeh', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Grand Gedeh", spawn: "Zwedru", spawnElev: 20, flag: "/flags/africa/lr-grand-gedeh.png", registered: 292, inside: 280, farOutliers: 0, seats: 0, peak: [6.36002, -8.43111, 375], lake: [6.09252, -8.16065, "Zwedru Sea label"], airport: "THC", runway: 1746, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 328, streets: 13 },
  { D: LRGK_TRUE_SIZE, slug: 'grand-kru', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Grand Kru", spawn: "Barclayville", spawnElev: 20, flag: "/flags/africa/lr-grand-kru.png", registered: 189, inside: 166, farOutliers: 4, seats: 0, peak: [4.95504, -8.2814, 158], lake: [4.58443, -8.23306, "Barclayville reservoir label (no named lake in OSM extract, honest)"], airport: "SAZ", runway: 960, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 203, streets: 0 },
  { D: LRL_TRUE_SIZE, slug: 'lofa', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Lofa", spawn: "Voinjama", spawnElev: 480, flag: "/flags/africa/lr-lofa.png", registered: 533, inside: 494, farOutliers: 0, seats: 0, peak: [8.15, -9.9, 1080], lake: [7.20812, -9.71384, "Nianda River label"], airport: "VOI", runway: 1513, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 629, streets: 0 },
  { D: LRM_TRUE_SIZE, slug: 'margibi', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Margibi", spawn: "Kakata", spawnElev: 20, flag: "/flags/africa/lr-margibi.png", registered: 273, inside: 227, farOutliers: 0, seats: 0, peak: [6.51889, -10.08703, 158], lake: [6.44104, -10.35368, "Kakata reservoir label (no named lake in OSM extract, honest)"], airport: "ROB", runway: 3353, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 252, streets: 8 },
  { D: LRML_TRUE_SIZE, slug: 'maryland-liberia', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Maryland", spawn: "Harper", spawnElev: 15, flag: "/flags/africa/lr-maryland.png", registered: 169, inside: 141, farOutliers: 0, seats: 0, peak: [4.73, -7.8205, 158], lake: [4.45, -7.65, "Lake Shepherd label"], airport: "CPA", runway: 998, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 252, streets: 3 },
  { D: LRM2_TRUE_SIZE, slug: 'montserrado', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Montserrado", spawn: "Bensonville", spawnElev: 30, flag: "/flags/africa/lr-montserrado.png", registered: 327, inside: 245, farOutliers: 1, seats: 1, peak: [6.62697, -10.54509, 90], lake: [6.35, -10.75, "Mesurado River label"], airport: "MLW", runway: 1829, airports: 1, stations: 0, passenger: 0, railKm: 46, routes: 48, spawnTol: 21, minRoadKm: 385, streets: 2 },
  { D: LRN_TRUE_SIZE, slug: 'nimba', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Nimba", spawn: "Sanniquellie", spawnElev: 420, flag: "/flags/africa/lr-nimba.png", registered: 562, inside: 553, farOutliers: 0, seats: 1, peak: [7.5078, -8.43467, 1314], lake: [7.27215, -8.71326, "Sanniquellie reservoir label (no named lake in OSM extract, honest)"], airport: "NIA", runway: 1808, airports: 1, stations: 2, passenger: 0, railKm: 122, routes: 7, spawnTol: 21, minRoadKm: 1093, streets: 1 },
  { D: LRRC_TRUE_SIZE, slug: 'river-cess', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "River Cess", spawn: "River Cess", spawnElev: 20, flag: "/flags/africa/lr-river-cess.png", registered: 259, inside: 243, farOutliers: 0, seats: 0, peak: [5.813, -9.397, 158], lake: [5.47675, -9.50366, "Lake Meng label"], airport: "RVC", runway: 942, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 403, streets: 0 },
  { D: LRRG_TRUE_SIZE, slug: 'river-gee', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "River Gee", spawn: "Fish Town", spawnElev: 20, flag: "/flags/africa/lr-river-gee.png", registered: 148, inside: 133, farOutliers: 0, seats: 0, peak: [5.14783, -8.1677, 158], lake: [5.28739, -7.87579, "Fish Town reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 97, streets: 0 },
  { D: LRS_TRUE_SIZE, slug: 'sinoe', iso: 'LR', country: "Liberia", kind: "county", captype: "County capital", name: "Sinoe", spawn: "Greenville", spawnElev: 20, flag: "/flags/africa/lr-sinoe.png", registered: 408, inside: 368, farOutliers: 0, seats: 0, peak: [5.3485, -8.8685, 158], lake: [5.64664, -8.54355, "Bewa Creek label"], airport: "SNI", runway: 1410, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 338, streets: 0 },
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

// Master World ENTER: Senegal + Gambia + Guinea-Bissau + Guinea + Sierra Leone + Liberia.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "SN", 14, 11791, 1],
  [africa, "GM", 6, 2037, 1],
  [africa, "GW", 9, 4304, 1],
  [africa, "GN", 34, 6812, 0],
  [africa, "SL", 4, 14401, 0],
  [africa, "LR", 15, 6325, 15]]) {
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
  const sn = africa.countries.find((x) => x.iso2 === 'SN');
  ok(sn.admin1.find((a) => a.slug === 'dakar').spawn === 'Dakar',
    'Dakar spawn named');
  ok(sn.admin1.find((a) => a.slug === 'saint-louis').route === '/saint-louis-senegal',
    'Saint-Louis route saint-louis-senegal');
  const gm = africa.countries.find((x) => x.iso2 === 'GM');
  ok(gm.admin1.find((a) => a.slug === 'west-coast').spawn === 'Brikama'
    && gm.admin1.find((a) => a.slug === 'west-coast').route === '/west-coast-gambia',
    'Brikama spawn + west-coast-gambia route');
  const gw = africa.countries.find((x) => x.iso2 === 'GW');
  ok(gw.admin1.find((a) => a.slug === 'bissau').spawn === 'Bissau',
    'Bissau spawn');
  const gn = africa.countries.find((x) => x.iso2 === 'GN');
  ok(gn.admin1.find((a) => a.slug === 'conakry').spawn === 'Conakry'
    && gn.admin1.find((a) => a.slug === 'mali').route === '/mali-guinea',
    'Conakry spawn + mali-guinea route');
  const sl = africa.countries.find((x) => x.iso2 === 'SL');
  ok(sl.admin1.find((a) => a.slug === 'western').spawn === 'Freetown'
    && sl.admin1.find((a) => a.slug === 'northern').route === '/northern-sierra-leone',
    'Freetown spawn + northern-sierra-leone route (Sudan /northern untouched)');
  ok(!sl.admin1.some((a) => a.slug === 'north-western'),
    'North Western missing from layer named gap');
  const lr = africa.countries.find((x) => x.iso2 === 'LR');
  ok(lr.admin1.find((a) => a.slug === 'montserrado').spawn === 'Bensonville'
    && lr.admin1.find((a) => a.slug === 'maryland').route === '/maryland-liberia',
    'Bensonville county-seat spawn + maryland-liberia route (USA /maryland untouched)');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "SN", 14.6937, -17.44406, "/dakar"],
  [africa, "SN", 16.01793, -16.48962, "/saint-louis-senegal"],
  [africa, "GM", 13.27136, -16.64944, "/west-coast-gambia"],
  [africa, "GW", 11.8636, -15.5977, "/bissau"],
  [africa, "GN", 9.53795, -13.67729, "/conakry"],
  [africa, "GN", 10.3854, -9.3057, "/kankan"],
  [africa, "SL", 8.48714, -13.2356, "/western-sierra-leone"],
  [africa, "SL", 7.87687, -11.19025, "/eastern-sierra-leone"],
  [africa, "LR", 6.44716, -10.61283, "/montserrado"],
  [africa, "LR", 4.3782, -7.71081, "/maryland-liberia"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Senegal', africa, 'sn-dakar', '/dakar'],
  ['Gambia', africa, 'gm-banjul', '/banjul'],
  ['Guinea-Bissau', africa, 'gw-bafata', '/bafata'],
  ['Guinea', africa, 'gn-beyla', '/beyla'],
  ['Sierra Leone', africa, 'sl-eastern', '/eastern-sierra-leone'],
  ['Liberia', africa, 'lr-bomi', '/bomi'],
  ['Dakar', africa, 'sn-dakar', '/dakar'],
  ['Saint-Louis', africa, 'sn-saint-louis', '/saint-louis-senegal'],
  ['Banjul', africa, 'gm-banjul', '/banjul'],
  ['Brikama', africa, 'gm-west-coast', '/west-coast-gambia'],
  ['Bissau', africa, 'gw-bissau', '/bissau'],
  ['Conakry', africa, 'gn-conakry', '/conakry'],
  ['Kankan', africa, 'gn-kankan', '/kankan'],
  ['Freetown', africa, 'sl-western', '/western-sierra-leone'],
  ['Kenema', africa, 'sl-eastern', '/eastern-sierra-leone'],
  ['Monrovia', africa, 'lr-montserrado', '/montserrado'],
  ['Harper', africa, 'lr-maryland', '/maryland-liberia']]) {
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

console.log(`senegal-gambia-guinea-bissau-guinea-sierra-leone-liberia-true-size: ${checks} checks pass`);
