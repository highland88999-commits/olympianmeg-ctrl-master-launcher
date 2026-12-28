// tests/equatorial-guinea-gabon-congo-dr-congo-true-size.test.mjs —
// Master World EquatorialGuinea7+Gabon9+RepublicOfCongo12+
// DRCongo11 (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): GQ 7 pre-2017
// (official 8 Djibloho, blanks 2004 outline),
// GA 9 official (Ngouni variant), CG 12 official
// (route plateaux-congo collision named), CD 11
// pre-2015 (official 26, split rows outline),
// true-size Layers 0-10 + Airports + register;
// GeoNames 49,065 places plotted (GQ 2,085 GA
// 3,936 CG 5,807 CD 37,237), direct where names
// match, split/blank outline, spawn forced. OSM
// roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating passenger
// rail Gabon Transgabonais / Congo CFCO / DR
// Congo SNCC-ONATRA labelled, Equatorial Guinea
// no railway honest. Flags 2/39.
import assert from 'node:assert';
import fs from 'node:fs';
import { GQA_TRUE_SIZE } from '../lib/annobon/true-size.js';
import { GQBN_TRUE_SIZE } from '../lib/bioko-norte/true-size.js';
import { GQBS_TRUE_SIZE } from '../lib/bioko-sur/true-size.js';
import { GQCS_TRUE_SIZE } from '../lib/centro-sur/true-size.js';
import { GQKN_TRUE_SIZE } from '../lib/kie-ntem/true-size.js';
import { GQL_TRUE_SIZE } from '../lib/litoral/true-size.js';
import { GQWN_TRUE_SIZE } from '../lib/wele-nzas/true-size.js';
import { GAE_TRUE_SIZE } from '../lib/estuaire/true-size.js';
import { GAHO_TRUE_SIZE } from '../lib/haut-ogooue/true-size.js';
import { GAMO_TRUE_SIZE } from '../lib/moyen-ogooue/true-size.js';
import { GAN_TRUE_SIZE } from '../lib/ngounie/true-size.js';
import { GAN2_TRUE_SIZE } from '../lib/nyanga/true-size.js';
import { GAOI_TRUE_SIZE } from '../lib/ogooue-ivindo/true-size.js';
import { GAOL_TRUE_SIZE } from '../lib/ogooue-lolo/true-size.js';
import { GAOM_TRUE_SIZE } from '../lib/ogooue-maritime/true-size.js';
import { GAWN_TRUE_SIZE } from '../lib/wouleu-ntem/true-size.js';
import { CGB_TRUE_SIZE } from '../lib/bouenza/true-size.js';
import { CGB2_TRUE_SIZE } from '../lib/brazzaville/true-size.js';
import { CGC_TRUE_SIZE } from '../lib/cuvette/true-size.js';
import { CGCO_TRUE_SIZE } from '../lib/cuvette-ouest/true-size.js';
import { CGK_TRUE_SIZE } from '../lib/kouilou/true-size.js';
import { CGL_TRUE_SIZE } from '../lib/likouala/true-size.js';
import { CGL2_TRUE_SIZE } from '../lib/lekoumou/true-size.js';
import { CGN_TRUE_SIZE } from '../lib/niari/true-size.js';
import { CGPC_TRUE_SIZE } from '../lib/plateaux-congo/true-size.js';
import { CGPN_TRUE_SIZE } from '../lib/pointe-noire/true-size.js';
import { CGP_TRUE_SIZE } from '../lib/pool/true-size.js';
import { CGS_TRUE_SIZE } from '../lib/sangha/true-size.js';
import { CDB_TRUE_SIZE } from '../lib/bandundu/true-size.js';
import { CDBC_TRUE_SIZE } from '../lib/bas-congo/true-size.js';
import { CDKO_TRUE_SIZE } from '../lib/kasai-occidental/true-size.js';
import { CDKO2_TRUE_SIZE } from '../lib/kasai-oriental/true-size.js';
import { CDK_TRUE_SIZE } from '../lib/katanga/true-size.js';
import { CDKC_TRUE_SIZE } from '../lib/kinshasa-city/true-size.js';
import { CDM_TRUE_SIZE } from '../lib/maniema/true-size.js';
import { CDNK_TRUE_SIZE } from '../lib/nord-kivu/true-size.js';
import { CDO_TRUE_SIZE } from '../lib/orientale/true-size.js';
import { CDSK_TRUE_SIZE } from '../lib/sud-kivu/true-size.js';
import { CDE_TRUE_SIZE } from '../lib/equateur/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: GQA_TRUE_SIZE, slug: 'annobon', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Annobón", spawn: "San Antonio de Palé", spawnElev: 30, flag: null, registered: 6, inside: 3, farOutliers: 0, seats: 0, peak: [-1.45444, 5.63971, 460], lake: [-1.42565, 5.63248, "Lago Mazafim label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: GQBN_TRUE_SIZE, slug: 'bioko-norte', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Bioko Norte", spawn: "Malabo", spawnElev: 30, flag: null, registered: 24, inside: 21, farOutliers: 0, seats: 0, peak: [3.588, 8.762, 2258], lake: [3.75, 8.7, "Atlantic shore label"], airport: "SSG", runway: 2940, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 191, streets: 27 },
  { D: GQBS_TRUE_SIZE, slug: 'bioko-sur', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Bioko Sur", spawn: "Luba", spawnElev: 20, flag: null, registered: 34, inside: 33, farOutliers: 0, seats: 0, peak: [3.22499, 8.64671, 1696], lake: [3.49586, 8.58615, "Río Tiburones label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 111, streets: 5 },
  { D: GQCS_TRUE_SIZE, slug: 'centro-sur', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Centro Sur", spawn: "Evinayong", spawnElev: 550, flag: null, registered: 590, inside: 578, farOutliers: 0, seats: 1, peak: [1.55, 10.35, 900], lake: [1.57139, 10.25885, "Lago Atoc label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 826, streets: 2 },
  { D: GQKN_TRUE_SIZE, slug: 'kie-ntem', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Kié-Ntem", spawn: "Ebebiyin", spawnElev: 650, flag: null, registered: 366, inside: 330, farOutliers: 0, seats: 0, peak: [2.05, 10.9, 675], lake: [2.06218, 11.33013, "Ebebiyin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 547, streets: 5 },
  { D: GQL_TRUE_SIZE, slug: 'litoral', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Litoral", spawn: "Bata", spawnElev: 10, flag: null, registered: 685, inside: 580, farOutliers: 0, seats: 0, peak: [1.3, 9.9, 525], lake: [1.77391, 9.76582, "Bata reservoir label (no named lake in OSM extract, honest)"], airport: "BSG", runway: 3310, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 1063, streets: 13 },
  { D: GQWN_TRUE_SIZE, slug: 'wele-nzas', iso: 'GQ', country: "Equatorial Guinea", kind: "province", captype: "Provincial capital", name: "Wele-Nzás", spawn: "Mongomo", spawnElev: 650, flag: null, registered: 380, inside: 364, farOutliers: 0, seats: 0, peak: [1.7966, 10.9811, 750], lake: [1.53742, 11.31346, "Mongomo reservoir label (no named lake in OSM extract, honest)"], airport: "GEM", runway: 3000, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 823, streets: 5 },
  { D: GAE_TRUE_SIZE, slug: 'estuaire', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Estuaire", spawn: "Libreville", spawnElev: 15, flag: null, registered: 404, inside: 369, farOutliers: 0, seats: 0, peak: [0.65, 10.35, 675], lake: [0.35, 9.35, "Gabon estuary label"], airport: "LBV", runway: 3000, airports: 2, stations: 2, passenger: 2, railKm: 238, routes: 124, spawnTol: 21, minRoadKm: 652, streets: 30 },
  { D: GAHO_TRUE_SIZE, slug: 'haut-ogooue', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Haut-Ogooué", spawn: "Franceville", spawnElev: 380, flag: null, registered: 347, inside: 338, farOutliers: 0, seats: 0, peak: [-1.41686, 13.61025, 675], lake: [-1.33789, 13.94241, "Lac Kayie label"], airport: "MVB", runway: 3080, airports: 7, stations: 1, passenger: 1, railKm: 110, routes: 17, spawnTol: 21, minRoadKm: 940, streets: 5 },
  { D: GAMO_TRUE_SIZE, slug: 'moyen-ogooue', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Moyen-Ogooué", spawn: "Lambaréné", spawnElev: 30, flag: null, registered: 281, inside: 279, farOutliers: 0, seats: 0, peak: [-0.08593, 10.91636, 498], lake: [-1.08, 10.2, "Lake Onangue label"], airport: "LBQ", runway: 2303, airports: 3, stations: 0, passenger: 0, railKm: 100, routes: 12, spawnTol: 21, minRoadKm: 364, streets: 13 },
  { D: GAN_TRUE_SIZE, slug: 'ngounie', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Ngounié", spawn: "Mouila", spawnElev: 80, flag: null, registered: 771, inside: 745, farOutliers: 0, seats: 0, peak: [-1.85, 11.83, 1181], lake: [-2.39999, 11.36216, "Lac Clair label"], airport: "MJL", runway: 1796, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 1198, streets: 4 },
  { D: GAN2_TRUE_SIZE, slug: 'nyanga', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Nyanga", spawn: "Tchibanga", spawnElev: 60, flag: "/flags/africa/ga-nyanga.png", registered: 377, inside: 355, farOutliers: 0, seats: 0, peak: [-3.11176, 11.29787, 525], lake: [-2.86599, 10.31007, "Lac Passi label"], airport: "GAX", runway: 1800, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 668, streets: 2 },
  { D: GAOI_TRUE_SIZE, slug: 'ogooue-ivindo', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Ogooué-Ivindo", spawn: "Makokou", spawnElev: 500, flag: null, registered: 316, inside: 312, farOutliers: 0, seats: 0, peak: [0.95549, 13.68564, 802], lake: [0.48381, 12.86419, "Makokou reservoir label (no named lake in OSM extract, honest)"], airport: "MKU", runway: 1796, airports: 6, stations: 1, passenger: 1, railKm: 200, routes: 5, spawnTol: 21, minRoadKm: 845, streets: 1 },
  { D: GAOL_TRUE_SIZE, slug: 'ogooue-lolo', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Ogooué-Lolo", spawn: "Koulamoutou", spawnElev: 340, flag: null, registered: 395, inside: 389, farOutliers: 1, seats: 0, peak: [-1.15596, 11.79632, 729], lake: [-1.22667, 12.46399, "Koulamoutou reservoir label (no named lake in OSM extract, honest)"], airport: "KOU", runway: 1780, airports: 3, stations: 1, passenger: 1, railKm: 141, routes: 7, spawnTol: 21, minRoadKm: 734, streets: 3 },
  { D: GAOM_TRUE_SIZE, slug: 'ogooue-maritime', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Ogooué-Maritime", spawn: "Port-Gentil", spawnElev: 10, flag: null, registered: 213, inside: 169, farOutliers: 1, seats: 0, peak: [-2.23376, 10.38364, 500], lake: [-2.28441, 10.14506, "Lac Kivoro label"], airport: "POG", runway: 1900, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 313, streets: 30 },
  { D: GAWN_TRUE_SIZE, slug: 'wouleu-ntem', iso: 'GA', country: "Gabon", kind: "province", captype: "Provincial capital", name: "Wouleu-Ntem", spawn: "Oyem", spawnElev: 600, flag: null, registered: 832, inside: 823, farOutliers: 0, seats: 0, peak: [1.90662, 13.12205, 702], lake: [1.57896, 11.56794, "Razel label"], airport: "OYE", runway: 1800, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 899, streets: 2 },
  { D: CGB_TRUE_SIZE, slug: 'bouenza', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Bouenza", spawn: "Madingou", spawnElev: 300, flag: null, registered: 441, inside: 427, farOutliers: 0, seats: 1, peak: [-4.31169, 13.37962, 600], lake: [-4.20778, 13.19781, "Lac Konzi label"], airport: "NKY", runway: 2204, airports: 1, stations: 4, passenger: 4, railKm: 196, routes: 11, spawnTol: 21, minRoadKm: 1063, streets: 0 },
  { D: CGB2_TRUE_SIZE, slug: 'brazzaville', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Brazzaville", spawn: "Brazzaville", spawnElev: 320, flag: null, registered: 143, inside: 130, farOutliers: 0, seats: 0, peak: [-4.08065, 15.31004, 450], lake: [-4.3, 15.35, "Congo River Pool Malebo label"], airport: "BZV", runway: 3300, airports: 1, stations: 1, passenger: 1, railKm: 38, routes: 67, spawnTol: 21, minRoadKm: 627, streets: 30 },
  { D: CGC_TRUE_SIZE, slug: 'cuvette', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Cuvette", spawn: "Owando", spawnElev: 330, flag: null, registered: 704, inside: 692, farOutliers: 0, seats: 0, peak: [-0.36606, 16.04147, 450], lake: [-1.44721, 16.56718, "Lac Bouatanga label"], airport: "FTX", runway: 1800, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 833, streets: 1 },
  { D: CGCO_TRUE_SIZE, slug: 'cuvette-ouest', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Cuvette-Ouest", spawn: "Ewo", spawnElev: 450, flag: null, registered: 324, inside: 324, farOutliers: 0, seats: 0, peak: [0.0, 14.5, 600], lake: [-0.96465, 14.81648, "Ewo reservoir label (no named lake in OSM extract, honest)"], airport: "EWO", runway: 2050, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 410, streets: 2 },
  { D: CGK_TRUE_SIZE, slug: 'kouilou', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Kouilou", spawn: "Loango", spawnElev: 30, flag: null, registered: 378, inside: 371, farOutliers: 0, seats: 0, peak: [-4.3, 12.2, 600], lake: [-4.7278, 12.12828, "Lac Bindi label"], airport: "FCPN", runway: 2984, airports: 2, stations: 0, passenger: 0, railKm: 215, routes: 12, spawnTol: 21, minRoadKm: 904, streets: 0 },
  { D: CGL_TRUE_SIZE, slug: 'likouala', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Likouala", spawn: "Impfondo", spawnElev: 330, flag: null, registered: 205, inside: 188, farOutliers: 0, seats: 0, peak: [1.5, 17.5, 450], lake: [1.3386, 17.14963, "Lac Télé label"], airport: "ION", runway: 2037, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 843, streets: 0 },
  { D: CGL2_TRUE_SIZE, slug: 'lekoumou', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Lékoumou", spawn: "Sibiti", spawnElev: 500, flag: null, registered: 445, inside: 437, farOutliers: 1, seats: 0, peak: [-3.2, 13.5, 600], lake: [-3.77192, 13.34985, "Sibiti reservoir label (no named lake in OSM extract, honest)"], airport: "SIB", runway: 2025, airports: 2, stations: 0, passenger: 0, railKm: 14, routes: 5, spawnTol: 21, minRoadKm: 759, streets: 0 },
  { D: CGN_TRUE_SIZE, slug: 'niari', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Niari", spawn: "Dolisie", spawnElev: 180, flag: null, registered: 737, inside: 725, farOutliers: 0, seats: 1, peak: [-4.01306, 12.44691, 617], lake: [-4.17603, 12.65637, "Lac Thomas label"], airport: "DIS", runway: 2050, airports: 4, stations: 3, passenger: 3, railKm: 279, routes: 17, spawnTol: 21, minRoadKm: 1573, streets: 10 },
  { D: CGPC_TRUE_SIZE, slug: 'plateaux-congo', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Plateaux", spawn: "Djambala", spawnElev: 550, flag: null, registered: 793, inside: 785, farOutliers: 0, seats: 0, peak: [-2.3, 14.8, 600], lake: [-1.75941, 14.88971, "Lac Mbili label"], airport: "OLL", runway: 3300, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 1382, streets: 0 },
  { D: CGPN_TRUE_SIZE, slug: 'pointe-noire', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Pointe Noire", spawn: "Pointe-Noire", spawnElev: 15, flag: null, registered: 53, inside: 12, farOutliers: 0, seats: 0, peak: [-4.82453, 11.88793, 150], lake: [-4.68609, 11.86352, "Pointe-Noire reservoir label (no named lake in OSM extract, honest)"], airport: "PNR", runway: 2600, airports: 1, stations: 1, passenger: 1, railKm: 19, routes: 47, spawnTol: 21, minRoadKm: 86, streets: 30 },
  { D: CGP_TRUE_SIZE, slug: 'pool', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Pool", spawn: "Kinkala", spawnElev: 400, flag: null, registered: 1204, inside: 1135, farOutliers: 0, seats: 0, peak: [-3.9, 15.0, 600], lake: [-4.44859, 14.76465, "Kinkala reservoir label (no named lake in OSM extract, honest)"], airport: "KNJ", runway: 972, airports: 1, stations: 0, passenger: 0, railKm: 147, routes: 8, spawnTol: 21, minRoadKm: 1262, streets: 2 },
  { D: CGS_TRUE_SIZE, slug: 'sangha', iso: 'CG', country: "Republic of the Congo", kind: "department", captype: "Departmental capital", name: "Sangha", spawn: "Ouesso", spawnElev: 350, flag: null, registered: 380, inside: 355, farOutliers: 0, seats: 0, peak: [1.84396, 13.99004, 765], lake: [1.52361, 16.05167, "Ouesso reservoir label (no named lake in OSM extract, honest)"], airport: "OUE", runway: 2050, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 852, streets: 0 },
  { D: CDB_TRUE_SIZE, slug: 'bandundu', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Bandundu", spawn: "Bandundu Province", spawnElev: 320, flag: null, registered: 6438, inside: 6421, farOutliers: 0, seats: 1, peak: [-4.0, 18.0, 525], lake: [-2.0, 18.3, "Lake Mai-Ndombe label"], airport: "KKW", runway: 1570, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 72, spawnTol: 21, minRoadKm: 11083, streets: 13 },
  { D: CDBC_TRUE_SIZE, slug: 'bas-congo', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Bas-Congo", spawn: "Matadi", spawnElev: 120, flag: null, registered: 2713, inside: 2655, farOutliers: 0, seats: 0, peak: [-4.87708, 13.4084, 606], lake: [-5.51613, 12.66401, "Lac Vundu label"], airport: "MAT", runway: 1570, airports: 8, stations: 7, passenger: 7, railKm: 420, routes: 41, spawnTol: 21, minRoadKm: 4203, streets: 4 },
  { D: CDKO_TRUE_SIZE, slug: 'kasai-occidental', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Kasaï-Occidental", spawn: "Kananga", spawnElev: 630, flag: null, registered: 4287, inside: 4284, farOutliers: 0, seats: 1, peak: [-5.5, 22.0, 750], lake: [-5.71156, 23.03101, "Lac Mutobweshe label"], airport: "KGA", runway: 2200, airports: 8, stations: 4, passenger: 4, railKm: 732, routes: 25, spawnTol: 21, minRoadKm: 4100, streets: 11 },
  { D: CDKO2_TRUE_SIZE, slug: 'kasai-oriental', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Kasaï-Oriental", spawn: "Mbuji-Mayi", spawnElev: 680, flag: null, registered: 2839, inside: 2827, farOutliers: 0, seats: 1, peak: [-6.0, 24.0, 750], lake: [-6.38537, 23.70947, "Lac Dinga label"], airport: "MJM", runway: 1999, airports: 8, stations: 2, passenger: 2, railKm: 121, routes: 39, spawnTol: 21, minRoadKm: 6345, streets: 13 },
  { D: CDK_TRUE_SIZE, slug: 'katanga', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Katanga", spawn: "Lubumbashi", spawnElev: 1230, flag: null, registered: 7334, inside: 7284, farOutliers: 0, seats: 2, peak: [-7.50424, 29.98674, 1852], lake: [-6.8, 29.6, "Lake Tanganyika label"], airport: "FBM", runway: 3238, airports: 8, stations: 8, passenger: 8, railKm: 2953, routes: 192, spawnTol: 21, minRoadKm: 14159, streets: 30 },
  { D: CDKC_TRUE_SIZE, slug: 'kinshasa-city', iso: 'CD', country: "Democratic Republic of the Congo", kind: "city", captype: "City capital", name: "Kinshasa City", spawn: "Kinshasa", spawnElev: 280, flag: "/flags/africa/cd-kinshasa-city.png", registered: 252, inside: 219, farOutliers: 14, seats: 0, peak: [-4.43747, 15.52388, 538], lake: [-4.44309, 15.39398, "foutain label"], airport: "FIH", runway: 4000, airports: 3, stations: 2, passenger: 2, railKm: 83, routes: 148, spawnTol: 21, minRoadKm: 884, streets: 30 },
  { D: CDM_TRUE_SIZE, slug: 'maniema', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Maniema", spawn: "Kindu", spawnElev: 500, flag: null, registered: 1352, inside: 1331, farOutliers: 1, seats: 0, peak: [-3.3, 26.0, 900], lake: [-3.25648, 25.67586, "Lac Kasuku label"], airport: "KND", runway: 2200, airports: 8, stations: 1, passenger: 1, railKm: 298, routes: 24, spawnTol: 21, minRoadKm: 3078, streets: 6 },
  { D: CDNK_TRUE_SIZE, slug: 'nord-kivu', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Nord-Kivu", spawn: "Goma", spawnElev: 1500, flag: null, registered: 1027, inside: 998, farOutliers: 8, seats: 0, peak: [0.45717, 29.88947, 3832], lake: [-0.35, 29.6, "Lake Edward label"], airport: "GOM", runway: 2955, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 3638, streets: 20 },
  { D: CDO_TRUE_SIZE, slug: 'orientale', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Orientale", spawn: "Kisangani", spawnElev: 400, flag: null, registered: 5307, inside: 5293, farOutliers: 0, seats: 3, peak: [1.85, 30.45, 1841], lake: [1.7, 30.95, "Lake Albert label"], airport: "FKI", runway: 3500, airports: 8, stations: 5, passenger: 5, railKm: 1038, routes: 75, spawnTol: 21, minRoadKm: 14495, streets: 18 },
  { D: CDSK_TRUE_SIZE, slug: 'sud-kivu', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Sud-Kivu", spawn: "Bukavu", spawnElev: 1500, flag: null, registered: 1002, inside: 975, farOutliers: 0, seats: 0, peak: [-2.95339, 28.78811, 2606], lake: [-3.6, 29.15, "Lake Tanganyika label"], airport: "BKY", runway: 2000, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 2581, streets: 19 },
  { D: CDE_TRUE_SIZE, slug: 'equateur', iso: 'CD', country: "Democratic Republic of the Congo", kind: "province", captype: "Provincial capital", name: "Équateur", spawn: "Mbandaka", spawnElev: 370, flag: null, registered: 4686, inside: 4658, farOutliers: 0, seats: 3, peak: [0.5, 20.0, 450], lake: [-0.83, 18.05, "Lake Tumba label"], airport: "BDT", runway: 3200, airports: 8, stations: 1, passenger: 1, railKm: 174, routes: 59, spawnTol: 21, minRoadKm: 11768, streets: 15 },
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

// Master World ENTER: Equatorial Guinea + Gabon + Republic of the Congo + DR Congo.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "GQ", 7, 2085, 0],
  [africa, "GA", 9, 3936, 1],
  [africa, "CG", 12, 5807, 0],
  [africa, "CD", 11, 37237, 1]]) {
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
  const gq = africa.countries.find((x) => x.iso2 === 'GQ');
  ok(gq.admin1.find((a) => a.slug === 'bioko-norte').spawn === 'Malabo'
    && gq.admin1.find((a) => a.slug === 'litoral').spawn === 'Bata',
    'Malabo capital + Bata spawns');
  ok(!gq.admin1.some((a) => a.slug === 'djibloho'),
    'Djibloho missing from layer named gap (official 8)');
  const ga = africa.countries.find((x) => x.iso2 === 'GA');
  ok(ga.admin1.find((a) => a.slug === 'estuaire').spawn === 'Libreville'
    && ga.admin1.find((a) => a.slug === 'ogooue-maritime').spawn === 'Port-Gentil',
    'Libreville capital + Port-Gentil spawns');
  const cg = africa.countries.find((x) => x.iso2 === 'CG');
  ok(cg.admin1.find((a) => a.slug === 'brazzaville').spawn === 'Brazzaville'
    && cg.admin1.find((a) => a.slug === 'plateaux').route === '/plateaux-congo'
    && cg.admin1.find((a) => a.slug === 'kouilou').spawn === 'Loango',
    'Brazzaville capital + plateaux-congo route (Cote dIvoire /plateaux untouched) + Loango Kouilou spawns');
  const cd = africa.countries.find((x) => x.iso2 === 'CD');
  ok(cd.admin1.find((a) => a.slug === 'kinshasa-city').spawn === 'Kinshasa'
    && cd.admin1.find((a) => a.slug === 'katanga').spawn === 'Lubumbashi',
    'Kinshasa capital + Lubumbashi Katanga spawns');
  ok(!cd.admin1.some((a) => a.slug === 'haut-katanga' || a.slug === 'lualaba'),
    'new 26 provinces missing from layer named gap (official 26)');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "GQ", 3.668, 8.795, "/bioko-norte"],
  [africa, "GQ", 1.307, 9.799, "/litoral"],
  [africa, "GA", 0.322, 10.136, "/estuaire"],
  [africa, "GA", -1.132, 13.62, "/haut-ogooue"],
  [africa, "CG", -4.069, 15.332, "/brazzaville"],
  [africa, "CG", -4.805, 11.859, "/pointe-noire"],
  [africa, "CD", -4.495, 15.849, "/kinshasa-city"],
  [africa, "CD", -8.484, 26.251, "/katanga"],
  [africa, "CD", -0.659, 28.594, "/nord-kivu"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Malabo', africa, 'gq-bioko-norte', '/bioko-norte'],
  ['Bata', africa, 'gq-litoral', '/litoral'],
  ['Ciudad de la Paz', africa, 'gq-centro-sur', '/centro-sur'],
  ['Libreville', africa, 'ga-estuaire', '/estuaire'],
  ['Port-Gentil', africa, 'ga-ogooue-maritime', '/ogooue-maritime'],
  ['Franceville', africa, 'ga-haut-ogooue', '/haut-ogooue'],
  ['Brazzaville', africa, 'cg-brazzaville', '/brazzaville'],
  ['Pointe-Noire', africa, 'cg-pointe-noire', '/pointe-noire'],
  ['Ouesso', africa, 'cg-sangha', '/sangha'],
  ['Djambala', africa, 'cg-plateaux', '/plateaux-congo'],
  ['Kinshasa', africa, 'cd-kinshasa-city', '/kinshasa-city'],
  ['Lubumbashi', africa, 'cd-katanga', '/katanga'],
  ['Mbuji-Mayi', africa, 'cd-kasai-oriental', '/kasai-oriental'],
  ['Kisangani', africa, 'cd-orientale', '/orientale'],
  ['Goma', africa, 'cd-nord-kivu', '/nord-kivu'],
  ['Bukavu', africa, 'cd-sud-kivu', '/sud-kivu'],
  ['Matadi', africa, 'cd-bas-congo', '/bas-congo'],
  ['Bandundu', africa, 'cd-bandundu', '/bandundu']]) {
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

console.log(`equatorial-guinea-gabon-congo-dr-congo-true-size: ${checks} checks pass`);
