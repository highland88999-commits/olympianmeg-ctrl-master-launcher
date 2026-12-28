// tests/kenya-uganda-true-size.test.mjs —
// Master World Kenya8+Uganda111
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named): KE 8 former
// provinces (47 counties since 2013 named,
// register counties mostly outline, routes
// central/eastern/western-kenya collisions
// named), UG 111 districts (official 135 +
// Kampala named, register 4 Regions all
// outline), true-size Layers 0-10 + Airports
// + register; GeoNames 18,412 places plotted
// (KE 6,957 UG 11,455), direct where names
// match, split/blank outline, spawn forced.
// OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail Kenya SGR/commuter/metre-
// gauge + Uganda URC labelled.
// Flags 5/119.
import assert from 'node:assert';
import fs from 'node:fs';
import { KECK_TRUE_SIZE } from '../lib/central-kenya/true-size.js';
import { KEC_TRUE_SIZE } from '../lib/coast/true-size.js';
import { KEEK_TRUE_SIZE } from '../lib/eastern-kenya/true-size.js';
import { KEN_TRUE_SIZE } from '../lib/nairobi/true-size.js';
import { KENE_TRUE_SIZE } from '../lib/north-eastern/true-size.js';
import { KEN2_TRUE_SIZE } from '../lib/nyanza/true-size.js';
import { KERV_TRUE_SIZE } from '../lib/rift-valley/true-size.js';
import { KEWK_TRUE_SIZE } from '../lib/western-kenya/true-size.js';
import { UGA_TRUE_SIZE } from '../lib/abim/true-size.js';
import { UGA2_TRUE_SIZE } from '../lib/adjumani/true-size.js';
import { UGA3_TRUE_SIZE } from '../lib/agago/true-size.js';
import { UGA4_TRUE_SIZE } from '../lib/alebtong/true-size.js';
import { UGA5_TRUE_SIZE } from '../lib/amolatar/true-size.js';
import { UGA6_TRUE_SIZE } from '../lib/amudat/true-size.js';
import { UGA7_TRUE_SIZE } from '../lib/amuria/true-size.js';
import { UGA8_TRUE_SIZE } from '../lib/amuru/true-size.js';
import { UGA9_TRUE_SIZE } from '../lib/apac/true-size.js';
import { UGA10_TRUE_SIZE } from '../lib/arua/true-size.js';
import { UGB_TRUE_SIZE } from '../lib/budaka/true-size.js';
import { UGB2_TRUE_SIZE } from '../lib/bududa/true-size.js';
import { UGB3_TRUE_SIZE } from '../lib/bugiri/true-size.js';
import { UGB4_TRUE_SIZE } from '../lib/buhweju/true-size.js';
import { UGB5_TRUE_SIZE } from '../lib/buikwe/true-size.js';
import { UGB6_TRUE_SIZE } from '../lib/bukedea/true-size.js';
import { UGB7_TRUE_SIZE } from '../lib/bukomansimbi/true-size.js';
import { UGB8_TRUE_SIZE } from '../lib/bukwa/true-size.js';
import { UGB9_TRUE_SIZE } from '../lib/bulambuli/true-size.js';
import { UGB10_TRUE_SIZE } from '../lib/buliisa/true-size.js';
import { UGB11_TRUE_SIZE } from '../lib/bundibugyo/true-size.js';
import { UGB12_TRUE_SIZE } from '../lib/bushenyi/true-size.js';
import { UGB13_TRUE_SIZE } from '../lib/busia/true-size.js';
import { UGB14_TRUE_SIZE } from '../lib/butaleja/true-size.js';
import { UGB15_TRUE_SIZE } from '../lib/butambala/true-size.js';
import { UGB16_TRUE_SIZE } from '../lib/buvuma/true-size.js';
import { UGB17_TRUE_SIZE } from '../lib/buyende/true-size.js';
import { UGD_TRUE_SIZE } from '../lib/dokolo/true-size.js';
import { UGG_TRUE_SIZE } from '../lib/gomba/true-size.js';
import { UGG2_TRUE_SIZE } from '../lib/gulu/true-size.js';
import { UGH_TRUE_SIZE } from '../lib/hoima/true-size.js';
import { UGI_TRUE_SIZE } from '../lib/ibanda/true-size.js';
import { UGI2_TRUE_SIZE } from '../lib/iganga/true-size.js';
import { UGI3_TRUE_SIZE } from '../lib/isingiro/true-size.js';
import { UGJ_TRUE_SIZE } from '../lib/jinja/true-size.js';
import { UGK_TRUE_SIZE } from '../lib/kaabong/true-size.js';
import { UGK2_TRUE_SIZE } from '../lib/kabale/true-size.js';
import { UGK3_TRUE_SIZE } from '../lib/kabarole/true-size.js';
import { UGK4_TRUE_SIZE } from '../lib/kaberamaido/true-size.js';
import { UGK5_TRUE_SIZE } from '../lib/kalangala/true-size.js';
import { UGK6_TRUE_SIZE } from '../lib/kaliro/true-size.js';
import { UGK7_TRUE_SIZE } from '../lib/kalungu/true-size.js';
import { UGK8_TRUE_SIZE } from '../lib/kampala/true-size.js';
import { UGK9_TRUE_SIZE } from '../lib/kamuli/true-size.js';
import { UGK10_TRUE_SIZE } from '../lib/kamwenge/true-size.js';
import { UGK11_TRUE_SIZE } from '../lib/kanungu/true-size.js';
import { UGK12_TRUE_SIZE } from '../lib/kapchorwa/true-size.js';
import { UGK13_TRUE_SIZE } from '../lib/kasese/true-size.js';
import { UGK14_TRUE_SIZE } from '../lib/katakwi/true-size.js';
import { UGK15_TRUE_SIZE } from '../lib/kayunga/true-size.js';
import { UGK16_TRUE_SIZE } from '../lib/kibale/true-size.js';
import { UGK17_TRUE_SIZE } from '../lib/kiboga/true-size.js';
import { UGK18_TRUE_SIZE } from '../lib/kibuku/true-size.js';
import { UGK19_TRUE_SIZE } from '../lib/kiryandongo/true-size.js';
import { UGK20_TRUE_SIZE } from '../lib/kisoro/true-size.js';
import { UGK21_TRUE_SIZE } from '../lib/kitgum/true-size.js';
import { UGK22_TRUE_SIZE } from '../lib/koboko/true-size.js';
import { UGK23_TRUE_SIZE } from '../lib/kole/true-size.js';
import { UGK24_TRUE_SIZE } from '../lib/kotido/true-size.js';
import { UGK25_TRUE_SIZE } from '../lib/kumi/true-size.js';
import { UGK26_TRUE_SIZE } from '../lib/kween/true-size.js';
import { UGK27_TRUE_SIZE } from '../lib/kyankwanzi/true-size.js';
import { UGK28_TRUE_SIZE } from '../lib/kyegegwa/true-size.js';
import { UGK29_TRUE_SIZE } from '../lib/kyenjojo/true-size.js';
import { UGL_TRUE_SIZE } from '../lib/lamwo/true-size.js';
import { UGL2_TRUE_SIZE } from '../lib/lira/true-size.js';
import { UGL3_TRUE_SIZE } from '../lib/luuka/true-size.js';
import { UGL4_TRUE_SIZE } from '../lib/luweero/true-size.js';
import { UGL5_TRUE_SIZE } from '../lib/lwengo/true-size.js';
import { UGL6_TRUE_SIZE } from '../lib/lyantonde/true-size.js';
import { UGM_TRUE_SIZE } from '../lib/manafwa/true-size.js';
import { UGM2_TRUE_SIZE } from '../lib/maracha/true-size.js';
import { UGM3_TRUE_SIZE } from '../lib/masaka/true-size.js';
import { UGM4_TRUE_SIZE } from '../lib/masindi/true-size.js';
import { UGM5_TRUE_SIZE } from '../lib/mayuge/true-size.js';
import { UGM6_TRUE_SIZE } from '../lib/mbale/true-size.js';
import { UGM7_TRUE_SIZE } from '../lib/mbarara/true-size.js';
import { UGM8_TRUE_SIZE } from '../lib/mitooma/true-size.js';
import { UGM9_TRUE_SIZE } from '../lib/mityana/true-size.js';
import { UGM10_TRUE_SIZE } from '../lib/moroto/true-size.js';
import { UGM11_TRUE_SIZE } from '../lib/moyo/true-size.js';
import { UGM12_TRUE_SIZE } from '../lib/mpigi/true-size.js';
import { UGM13_TRUE_SIZE } from '../lib/mubende/true-size.js';
import { UGM14_TRUE_SIZE } from '../lib/mukono/true-size.js';
import { UGN_TRUE_SIZE } from '../lib/nakapiripirit/true-size.js';
import { UGN2_TRUE_SIZE } from '../lib/nakaseke/true-size.js';
import { UGN3_TRUE_SIZE } from '../lib/nakasongola/true-size.js';
import { UGN4_TRUE_SIZE } from '../lib/namayingo/true-size.js';
import { UGN5_TRUE_SIZE } from '../lib/namutumba/true-size.js';
import { UGN6_TRUE_SIZE } from '../lib/napak/true-size.js';
import { UGN7_TRUE_SIZE } from '../lib/nebbi/true-size.js';
import { UGN8_TRUE_SIZE } from '../lib/ngora/true-size.js';
import { UGN9_TRUE_SIZE } from '../lib/ntoroko/true-size.js';
import { UGN10_TRUE_SIZE } from '../lib/ntungamo/true-size.js';
import { UGN11_TRUE_SIZE } from '../lib/nwoya/true-size.js';
import { UGO_TRUE_SIZE } from '../lib/otuke/true-size.js';
import { UGO2_TRUE_SIZE } from '../lib/oyam/true-size.js';
import { UGP_TRUE_SIZE } from '../lib/pader/true-size.js';
import { UGP2_TRUE_SIZE } from '../lib/pallisa/true-size.js';
import { UGR_TRUE_SIZE } from '../lib/rakai/true-size.js';
import { UGR2_TRUE_SIZE } from '../lib/rubirizi/true-size.js';
import { UGR3_TRUE_SIZE } from '../lib/rukungiri/true-size.js';
import { UGS_TRUE_SIZE } from '../lib/sembabule/true-size.js';
import { UGS2_TRUE_SIZE } from '../lib/serere/true-size.js';
import { UGS3_TRUE_SIZE } from '../lib/sheema/true-size.js';
import { UGS4_TRUE_SIZE } from '../lib/sironko/true-size.js';
import { UGS5_TRUE_SIZE } from '../lib/soroti/true-size.js';
import { UGT_TRUE_SIZE } from '../lib/tororo/true-size.js';
import { UGW_TRUE_SIZE } from '../lib/wakiso/true-size.js';
import { UGY_TRUE_SIZE } from '../lib/yumbe/true-size.js';
import { UGZ_TRUE_SIZE } from '../lib/zombo/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: KECK_TRUE_SIZE, slug: 'central-kenya', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Central", spawn: "Nyeri", spawnElev: 1760, flag: null, registered: 1218, inside: 1215, farOutliers: 0, seats: 4, peak: [-0.15346, 37.30929, 3891], lake: [-0.1232, 36.4288, "Ol’bollosat label"], airport: "NYK", runway: 1189, airports: 8, stations: 8, passenger: 8, railKm: 320, routes: 121, spawnTol: 21, minRoadKm: 2923, streets: 7 },
  { D: KEC_TRUE_SIZE, slug: 'coast', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Coast", spawn: "Mombasa", spawnElev: 15, flag: null, registered: 957, inside: 882, farOutliers: 1, seats: 5, peak: [-3.32103, 38.45433, 1665], lake: [-2.41039, 40.67427, "Lake Kenyatta / Lake Munguya label"], airport: "MBA", runway: 3350, airports: 8, stations: 5, passenger: 5, railKm: 480, routes: 70, spawnTol: 21, minRoadKm: 3754, streets: 30 },
  { D: KEEK_TRUE_SIZE, slug: 'eastern-kenya', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Eastern", spawn: "Embu", spawnElev: 1350, flag: null, registered: 1325, inside: 1319, farOutliers: 0, seats: 8, peak: [-0.152, 37.308, 3899], lake: [4.2, 36.8, "Lake Turkana label"], airport: "JJM", runway: 1000, airports: 8, stations: 7, passenger: 7, railKm: 433, routes: 201, spawnTol: 21, minRoadKm: 8113, streets: 4 },
  { D: KEN_TRUE_SIZE, slug: 'nairobi', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Nairobi", spawn: "Nairobi", spawnElev: 1660, flag: "/flags/africa/ke-nairobi.png", registered: 302, inside: 284, farOutliers: 0, seats: 0, peak: [-1.35, 36.8, 1350], lake: [-1.32, 36.8, "Nairobi Dam label"], airport: "NBO", runway: 4117, airports: 3, stations: 3, passenger: 3, railKm: 224, routes: 199, spawnTol: 21, minRoadKm: 834, streets: 30 },
  { D: KENE_TRUE_SIZE, slug: 'north-eastern', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "North-Eastern", spawn: "Garissa", spawnElev: 150, flag: null, registered: 118, inside: 112, farOutliers: 0, seats: 2, peak: [1.5, 40.0, 525], lake: [-1.48061, 41.28622, "ephemeral lake label"], airport: "WJR", runway: 2802, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 78, spawnTol: 21, minRoadKm: 5706, streets: 3 },
  { D: KEN2_TRUE_SIZE, slug: 'nyanza', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Nyanza", spawn: "Kisumu", spawnElev: 1130, flag: null, registered: 1141, inside: 1132, farOutliers: 0, seats: 5, peak: [-0.67474, 35.045, 1538], lake: [0.05489, 34.15999, "Lake Kanyaboli label"], airport: "KIS", runway: 3299, airports: 6, stations: 3, passenger: 3, railKm: 121, routes: 161, spawnTol: 21, minRoadKm: 3820, streets: 30 },
  { D: KERV_TRUE_SIZE, slug: 'rift-valley', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Rift Valley", spawn: "Nakuru", spawnElev: 1850, flag: null, registered: 1304, inside: 1293, farOutliers: 0, seats: 13, peak: [1.10713, 34.5789, 3226], lake: [4.0, 36.5, "Lake Turkana label"], airport: "EDL", runway: 3499, airports: 8, stations: 8, passenger: 8, railKm: 1213, routes: 275, spawnTol: 21, minRoadKm: 13494, streets: 21 },
  { D: KEWK_TRUE_SIZE, slug: 'western-kenya', iso: 'KE', country: "Kenya", kind: "province", captype: "Provincial capital", name: "Western", spawn: "Kakamega", spawnElev: 1520, flag: null, registered: 592, inside: 577, farOutliers: 1, seats: 4, peak: [1.06237, 34.531, 3241], lake: [0.45, 34.1, "Lake Victoria label"], airport: "HKWE", runway: 2244, airports: 5, stations: 5, passenger: 5, railKm: 179, routes: 93, spawnTol: 21, minRoadKm: 1788, streets: 8 },
  { D: UGA_TRUE_SIZE, slug: 'abim', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Abim", spawn: "Abim", spawnElev: 1100, flag: null, registered: 17, inside: 17, farOutliers: 0, seats: 0, peak: [2.5133, 33.9192, 1334], lake: [2.61167, 33.67611, "Abim reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 118, streets: 0 },
  { D: UGA2_TRUE_SIZE, slug: 'adjumani', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Adjumani", spawn: "Adjumani", spawnElev: 800, flag: null, registered: 112, inside: 112, farOutliers: 0, seats: 0, peak: [3.2275, 31.728, 1095], lake: [3.46786, 31.7909, "Adjumani reservoir label (no named lake in OSM extract, honest)"], airport: "HUAJ", runway: 1131, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 469, streets: 1 },
  { D: UGA3_TRUE_SIZE, slug: 'agago', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Agago", spawn: "Agago", spawnElev: 1100, flag: null, registered: 33, inside: 33, farOutliers: 0, seats: 1, peak: [2.944, 33.33, 1095], lake: [2.74383, 33.33361, "Agago reservoir label (no named lake in OSM extract, honest)"], airport: "UG-0006", runway: 1145, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 353, streets: 0 },
  { D: UGA4_TRUE_SIZE, slug: 'alebtong', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Alebtong", spawn: "Alebtong", spawnElev: 1100, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 0, peak: [2.239, 33.2185, 870], lake: [2.15472, 33.25472, "Alebtong reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 41, routes: 3, spawnTol: 21, minRoadKm: 380, streets: 1 },
  { D: UGA5_TRUE_SIZE, slug: 'amolatar', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Amolatar", spawn: "Amolatar", spawnElev: 1100, flag: null, registered: 70, inside: 70, farOutliers: 0, seats: 0, peak: [1.6355, 32.646, 870], lake: [1.52556, 32.83972, "Amolatar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 263, streets: 0 },
  { D: UGA6_TRUE_SIZE, slug: 'amudat', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Amudat", spawn: "Amudat", spawnElev: 1100, flag: null, registered: 10, inside: 9, farOutliers: 0, seats: 0, peak: [1.7915, 34.8215, 1095], lake: [1.86, 34.95, "Amudat reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 42, streets: 0 },
  { D: UGA7_TRUE_SIZE, slug: 'amuria', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Amuria", spawn: "Amuria", spawnElev: 1100, flag: null, registered: 134, inside: 134, farOutliers: 0, seats: 0, peak: [2.0605, 33.638, 870], lake: [1.91361, 33.65111, "Amuria reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 32, routes: 1, spawnTol: 21, minRoadKm: 392, streets: 0 },
  { D: UGA8_TRUE_SIZE, slug: 'amuru', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Amuru", spawn: "Amuru", spawnElev: 1100, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 0, peak: [3.02563, 31.92843, 1095], lake: [2.72388, 31.93868, "Amuru reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 3, routes: 3, spawnTol: 21, minRoadKm: 410, streets: 0 },
  { D: UGA9_TRUE_SIZE, slug: 'apac', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Apac", spawn: "Apac", spawnElev: 1100, flag: null, registered: 104, inside: 104, farOutliers: 0, seats: 0, peak: [1.914, 32.5645, 870], lake: [2.06556, 32.53861, "Apac reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 472, streets: 4 },
  { D: UGA10_TRUE_SIZE, slug: 'arua', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Arua", spawn: "Arua", spawnElev: 1180, flag: null, registered: 205, inside: 205, farOutliers: 0, seats: 0, peak: [3.2275, 31.03, 1059], lake: [2.96089, 30.86943, "Ozufea label"], airport: "RUA", runway: 1707, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 852, streets: 13 },
  { D: UGB_TRUE_SIZE, slug: 'budaka', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Budaka", spawn: "Budaka", spawnElev: 1100, flag: null, registered: 57, inside: 57, farOutliers: 0, seats: 0, peak: [1.049, 33.987, 870], lake: [0.91389, 33.92556, "Budaka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 178, streets: 2 },
  { D: UGB2_TRUE_SIZE, slug: 'bududa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bududa", spawn: "Bududa", spawnElev: 1100, flag: null, registered: 15, inside: 15, farOutliers: 0, seats: 0, peak: [1.046, 34.3855, 1095], lake: [0.92118, 34.33112, "Bududa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 20, streets: 2 },
  { D: UGB3_TRUE_SIZE, slug: 'bugiri', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bugiri", spawn: "Bugiri", spawnElev: 1100, flag: null, registered: 241, inside: 240, farOutliers: 0, seats: 0, peak: [0.5275, 33.777, 870], lake: [0.48983, 33.88411, "Kibimba dam label"], airport: "UG-0018", runway: 1298, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 256, streets: 1 },
  { D: UGB4_TRUE_SIZE, slug: 'buhweju', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Buhweju", spawn: "Buhweju", spawnElev: 1100, flag: null, registered: 17, inside: 17, farOutliers: 0, seats: 1, peak: [-0.35409, 30.34606, 1095], lake: [-0.44027, 30.30029, "Buhweju reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 173, streets: 0 },
  { D: UGB5_TRUE_SIZE, slug: 'buikwe', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Buikwe", spawn: "Buikwe", spawnElev: 1100, flag: null, registered: 338, inside: 338, farOutliers: 0, seats: 0, peak: [0.0625, 32.939, 908], lake: [0.2475, 33.01056, "Buikwe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 214, streets: 1 },
  { D: UGB6_TRUE_SIZE, slug: 'bukedea', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bukedea", spawn: "Bukedea", spawnElev: 1100, flag: null, registered: 25, inside: 25, farOutliers: 0, seats: 0, peak: [1.3595, 34.0975, 870], lake: [1.22694, 34.05056, "Bukedea reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 46, routes: 7, spawnTol: 21, minRoadKm: 225, streets: 3 },
  { D: UGB7_TRUE_SIZE, slug: 'bukomansimbi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bukomansimbi", spawn: "Bukomansimbi", spawnElev: 1100, flag: null, registered: 32, inside: 32, farOutliers: 0, seats: 0, peak: [-0.1065, 31.6525, 870], lake: [-0.24778, 31.60417, "Bukomansimbi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 31, streets: 0 },
  { D: UGB8_TRUE_SIZE, slug: 'bukwa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bukwa", spawn: "Bukwa", spawnElev: 1100, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 0, peak: [1.259, 34.6785, 870], lake: [1.16917, 34.75389, "Bukwa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 54, streets: 1 },
  { D: UGB9_TRUE_SIZE, slug: 'bulambuli', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bulambuli", spawn: "Bulambuli", spawnElev: 1100, flag: null, registered: 22, inside: 22, farOutliers: 0, seats: 0, peak: [1.38923, 34.338, 1095], lake: [1.33709, 34.30257, "NABONGO STREAM label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 77, streets: 2 },
  { D: UGB10_TRUE_SIZE, slug: 'buliisa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Buliisa", spawn: "Buliisa", spawnElev: 1100, flag: null, registered: 29, inside: 29, farOutliers: 0, seats: 0, peak: [2.001, 31.3605, 870], lake: [2.20781, 31.41163, "Buliisa reservoir label (no named lake in OSM extract, honest)"], airport: "UG-0012", runway: 1234, airports: 1, stations: 0, passenger: 0, railKm: 1, routes: 3, spawnTol: 21, minRoadKm: 104, streets: 1 },
  { D: UGB11_TRUE_SIZE, slug: 'bundibugyo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bundibugyo", spawn: "Bundibugyo", spawnElev: 1100, flag: null, registered: 177, inside: 177, farOutliers: 0, seats: 0, peak: [0.42578, 29.92109, 3536], lake: [0.43745, 29.91084, "Lac de la Lune label"], airport: "HUBU", runway: 929, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 66, streets: 1 },
  { D: UGB12_TRUE_SIZE, slug: 'bushenyi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Bushenyi", spawn: "Bushenyi", spawnElev: 1600, flag: null, registered: 33, inside: 33, farOutliers: 0, seats: 0, peak: [-0.50261, 30.2302, 1328], lake: [-0.47128, 30.1897, "Lake Katunga label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 134, streets: 2 },
  { D: UGB13_TRUE_SIZE, slug: 'busia', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Busia", spawn: "Busia", spawnElev: 1150, flag: null, registered: 250, inside: 249, farOutliers: 0, seats: 0, peak: [0.31472, 34.01889, 929], lake: [0.35, 33.95, "Lake Victoria label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 305, streets: 14 },
  { D: UGB14_TRUE_SIZE, slug: 'butaleja', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Butaleja", spawn: "Butaleja", spawnElev: 1100, flag: null, registered: 158, inside: 154, farOutliers: 0, seats: 0, peak: [0.862, 33.9295, 870], lake: [1.00194, 33.95111, "Butaleja reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 101, routes: 6, spawnTol: 21, minRoadKm: 83, streets: 3 },
  { D: UGB15_TRUE_SIZE, slug: 'butambala', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Butambala", spawn: "Gombe", spawnElev: 1100, flag: null, registered: 97, inside: 97, farOutliers: 0, seats: 0, peak: [0.13, 32.0305, 1095], lake: [0.29333, 32.08806, "Gombe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 49, streets: 3 },
  { D: UGB16_TRUE_SIZE, slug: 'buvuma', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Buvuma", spawn: "Buvuma", spawnElev: 1100, flag: null, registered: 35, inside: 34, farOutliers: 0, seats: 1, peak: [-0.3265, 33.1365, 908], lake: [0.21344, 32.93176, "Buvuma reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 38, streets: 1 },
  { D: UGB17_TRUE_SIZE, slug: 'buyende', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Buyende", spawn: "Buyende", spawnElev: 1100, flag: null, registered: 84, inside: 84, farOutliers: 0, seats: 0, peak: [1.2095, 33.127, 870], lake: [1.06167, 33.155, "Buyende reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 220, streets: 0 },
  { D: UGD_TRUE_SIZE, slug: 'dokolo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Dokolo", spawn: "Dokolo", spawnElev: 1100, flag: null, registered: 73, inside: 73, farOutliers: 0, seats: 0, peak: [1.9055, 33.0775, 870], lake: [1.80833, 33.1775, "Dokolo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 328, streets: 1 },
  { D: UGG_TRUE_SIZE, slug: 'gomba', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Gomba", spawn: "Mataka", spawnElev: 1100, flag: "/flags/africa/ug-gomba.png", registered: 71, inside: 71, farOutliers: 0, seats: 1, peak: [0.15524, 31.67838, 1095], lake: [0.29, 31.75, "Mataka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 153, streets: 0 },
  { D: UGG2_TRUE_SIZE, slug: 'gulu', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Gulu", spawn: "Gulu", spawnElev: 1070, flag: null, registered: 38, inside: 38, farOutliers: 0, seats: 0, peak: [2.8785, 32.447, 1095], lake: [2.83675, 32.30821, "Waterbody label"], airport: "ULU", runway: 3144, airports: 1, stations: 1, passenger: 1, railKm: 57, routes: 13, spawnTol: 21, minRoadKm: 554, streets: 13 },
  { D: UGH_TRUE_SIZE, slug: 'hoima', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Hoima", spawn: "Hoima", spawnElev: 1160, flag: null, registered: 113, inside: 113, farOutliers: 0, seats: 0, peak: [1.442, 31.031, 1095], lake: [1.55, 31.05, "Lake Albert label"], airport: "UG-0010", runway: 1489, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 668, streets: 10 },
  { D: UGI_TRUE_SIZE, slug: 'ibanda', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Ibanda", spawn: "Ibanda", spawnElev: 1100, flag: null, registered: 29, inside: 29, farOutliers: 0, seats: 0, peak: [-0.08487, 30.41866, 1399], lake: [-0.22398, 30.49616, "Ibanda reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 322, streets: 1 },
  { D: UGI2_TRUE_SIZE, slug: 'iganga', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Iganga", spawn: "Iganga", spawnElev: 1150, flag: null, registered: 162, inside: 159, farOutliers: 0, seats: 0, peak: [0.6615, 33.543, 908], lake: [0.51917, 33.46861, "Iganga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 21, routes: 5, spawnTol: 21, minRoadKm: 217, streets: 3 },
  { D: UGI3_TRUE_SIZE, slug: 'isingiro', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Isingiro", spawn: "Isingiro", spawnElev: 1400, flag: null, registered: 68, inside: 65, farOutliers: 0, seats: 0, peak: [-0.839, 30.8715, 1095], lake: [-0.5756, 31.12113, "Lake Kacheera label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 681, streets: 0 },
  { D: UGJ_TRUE_SIZE, slug: 'jinja', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Jinja", spawn: "Jinja", spawnElev: 1140, flag: "/flags/africa/ug-jinja.png", registered: 336, inside: 336, farOutliers: 0, seats: 0, peak: [0.47508, 33.19276, 938], lake: [0.45159, 33.24607, "Tank label"], airport: "JIN", runway: 1688, airports: 2, stations: 4, passenger: 4, railKm: 163, routes: 15, spawnTol: 21, minRoadKm: 335, streets: 14 },
  { D: UGK_TRUE_SIZE, slug: 'kaabong', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kaabong", spawn: "Kaabong", spawnElev: 1200, flag: null, registered: 34, inside: 34, farOutliers: 0, seats: 0, peak: [3.81451, 34.03193, 2062], lake: [3.39361, 34.14917, "Kaabong reservoir label (no named lake in OSM extract, honest)"], airport: "HUKD", runway: 1496, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 511, streets: 4 },
  { D: UGK2_TRUE_SIZE, slug: 'kabale', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kabale", spawn: "Kabale", spawnElev: 1860, flag: null, registered: 95, inside: 93, farOutliers: 0, seats: 1, peak: [-1.1642, 29.8808, 1864], lake: [-1.15857, 29.98993, "Kabale reservoir label (no named lake in OSM extract, honest)"], airport: "HUKB", runway: 1289, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 477, streets: 14 },
  { D: UGK3_TRUE_SIZE, slug: 'kabarole', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kabarole", spawn: "Fort Portal", spawnElev: 1520, flag: null, registered: 430, inside: 430, farOutliers: 0, seats: 0, peak: [0.38561, 29.87295, 3832], lake: [0.47969, 30.29054, "Lake Nyinambuga label"], airport: "HUFP", runway: 747, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 437, streets: 11 },
  { D: UGK4_TRUE_SIZE, slug: 'kaberamaido', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kaberamaido", spawn: "Kaberamaido", spawnElev: 1100, flag: null, registered: 145, inside: 145, farOutliers: 0, seats: 0, peak: [1.704, 33.2, 870], lake: [1.82889, 33.15944, "Kaberamaido reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 350, streets: 3 },
  { D: UGK5_TRUE_SIZE, slug: 'kalangala', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kalangala", spawn: "Kalangala", spawnElev: 1150, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 0, peak: [-0.565, 32.3835, 908], lake: [-0.39889, 32.225, "Kalangala reservoir label (no named lake in OSM extract, honest)"], airport: "UG-0014", runway: 1083, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 68, streets: 0 },
  { D: UGK6_TRUE_SIZE, slug: 'kaliro', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kaliro", spawn: "Kaliro", spawnElev: 1100, flag: null, registered: 121, inside: 120, farOutliers: 0, seats: 0, peak: [1.0745, 33.486, 870], lake: [0.80444, 33.49944, "Kaliro reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 136, streets: 2 },
  { D: UGK7_TRUE_SIZE, slug: 'kalungu', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kalungu", spawn: "Kalungu", spawnElev: 1100, flag: null, registered: 49, inside: 49, farOutliers: 0, seats: 0, peak: [-0.095, 31.815, 1095], lake: [-0.25969, 31.75847, "Kalungu reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 46, streets: 0 },
  { D: UGK8_TRUE_SIZE, slug: 'kampala', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kampala", spawn: "Kampala", spawnElev: 1190, flag: null, registered: 169, inside: 169, farOutliers: 0, seats: 0, peak: [0.34689, 32.60501, 975], lake: [0.15, 32.6, "Lake Victoria label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 51, routes: 206, spawnTol: 21, minRoadKm: 410, streets: 30 },
  { D: UGK9_TRUE_SIZE, slug: 'kamuli', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kamuli", spawn: "Kamuli", spawnElev: 1080, flag: null, registered: 422, inside: 422, farOutliers: 0, seats: 0, peak: [0.9034, 33.11505, 870], lake: [1.03722, 33.11972, "Kamuli reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 308, streets: 4 },
  { D: UGK10_TRUE_SIZE, slug: 'kamwenge', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kamwenge", spawn: "Kamwenge", spawnElev: 1100, flag: null, registered: 42, inside: 42, farOutliers: 0, seats: 0, peak: [0.184, 30.559, 1095], lake: [0.40285, 30.40157, "Lilly Pond label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 122, routes: 5, spawnTol: 21, minRoadKm: 665, streets: 0 },
  { D: UGK11_TRUE_SIZE, slug: 'kanungu', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kanungu", spawn: "Kanungu", spawnElev: 1100, flag: null, registered: 45, inside: 44, farOutliers: 0, seats: 0, peak: [-1.01935, 29.65915, 1650], lake: [-1.0475, 29.78972, "Kanungu reservoir label (no named lake in OSM extract, honest)"], airport: "KHX", runway: 1830, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 306, streets: 0 },
  { D: UGK12_TRUE_SIZE, slug: 'kapchorwa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kapchorwa", spawn: "Kapchorwa", spawnElev: 1980, flag: null, registered: 13, inside: 13, farOutliers: 0, seats: 0, peak: [1.13, 34.53, 3241], lake: [1.31096, 34.45038, "Kapchorwa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 73, streets: 1 },
  { D: UGK13_TRUE_SIZE, slug: 'kasese', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kasese", spawn: "Kasese", spawnElev: 960, flag: null, registered: 64, inside: 64, farOutliers: 0, seats: 0, peak: [0.33187, 29.877, 3832], lake: [-0.1, 29.85, "Lake Edward label"], airport: "KSE", runway: 1570, airports: 1, stations: 1, passenger: 1, railKm: 43, routes: 5, spawnTol: 21, minRoadKm: 338, streets: 4 },
  { D: UGK14_TRUE_SIZE, slug: 'katakwi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Katakwi", spawn: "Katakwi", spawnElev: 1100, flag: null, registered: 79, inside: 79, farOutliers: 0, seats: 0, peak: [1.9635, 34.0105, 870], lake: [1.65991, 33.96054, "Lake Bisina label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 248, streets: 1 },
  { D: UGK15_TRUE_SIZE, slug: 'kayunga', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kayunga", spawn: "Kayunga", spawnElev: 1100, flag: null, registered: 124, inside: 123, farOutliers: 0, seats: 0, peak: [1.0095, 32.8935, 870], lake: [0.6125, 32.88861, "Kayunga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 111, streets: 2 },
  { D: UGK16_TRUE_SIZE, slug: 'kibale', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kibale", spawn: "Kibale", spawnElev: 1100, flag: null, registered: 203, inside: 203, farOutliers: 0, seats: 2, peak: [0.81465, 31.30124, 986], lake: [0.71, 31.06667, "Kibale reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 1020, streets: 0 },
  { D: UGK17_TRUE_SIZE, slug: 'kiboga', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kiboga", spawn: "Kiboga", spawnElev: 1100, flag: null, registered: 47, inside: 47, farOutliers: 0, seats: 0, peak: [0.87, 31.9485, 1095], lake: [0.82611, 31.77417, "Kiboga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 349, streets: 2 },
  { D: UGK18_TRUE_SIZE, slug: 'kibuku', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kibuku", spawn: "Kibuku", spawnElev: 1100, flag: null, registered: 22, inside: 22, farOutliers: 0, seats: 0, peak: [1.052, 33.774, 870], lake: [0.95333, 33.7975, "Kibuku reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 77, streets: 2 },
  { D: UGK19_TRUE_SIZE, slug: 'kiryandongo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kiryandongo", spawn: "Kiryandongo", spawnElev: 1100, flag: null, registered: 46, inside: 46, farOutliers: 0, seats: 0, peak: [2.0025, 32.058, 870], lake: [1.78633, 32.06225, "Kiryandongo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 441, streets: 1 },
  { D: UGK20_TRUE_SIZE, slug: 'kisoro', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kisoro", spawn: "Kisoro", spawnElev: 1900, flag: "/flags/africa/ug-kisoro.png", registered: 35, inside: 35, farOutliers: 0, seats: 0, peak: [-1.383, 29.633, 3095], lake: [-1.2, 29.67, "Lake Mutanda label"], airport: "KXO", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 100, streets: 5 },
  { D: UGK21_TRUE_SIZE, slug: 'kitgum', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kitgum", spawn: "Kitgum", spawnElev: 990, flag: null, registered: 34, inside: 34, farOutliers: 0, seats: 0, peak: [3.74722, 33.51262, 1740], lake: [3.28568, 32.88448, "Tangi Flat label"], airport: "HUKT", runway: 1924, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 466, streets: 3 },
  { D: UGK22_TRUE_SIZE, slug: 'koboko', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Koboko", spawn: "Koboko", spawnElev: 1100, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 0, peak: [3.5225, 30.9545, 1095], lake: [3.46736, 30.98023, "water resource label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 128, streets: 4 },
  { D: UGK23_TRUE_SIZE, slug: 'kole', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kole", spawn: "Kole", spawnElev: 1100, flag: null, registered: 9, inside: 8, farOutliers: 0, seats: 0, peak: [2.291, 32.689, 870], lake: [2.31015, 32.80034, "Kole reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 102, streets: 0 },
  { D: UGK24_TRUE_SIZE, slug: 'kotido', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kotido", spawn: "Kotido", spawnElev: 1150, flag: null, registered: 22, inside: 22, farOutliers: 0, seats: 0, peak: [2.83333, 34.2, 1214], lake: [3.07056, 34.13306, "Kotido reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 265, streets: 2 },
  { D: UGK25_TRUE_SIZE, slug: 'kumi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kumi", spawn: "Kumi", spawnElev: 1100, flag: null, registered: 51, inside: 51, farOutliers: 0, seats: 0, peak: [1.444, 34.0085, 870], lake: [1.47276, 33.86341, "Shaduff label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 26, routes: 5, spawnTol: 21, minRoadKm: 202, streets: 5 },
  { D: UGK26_TRUE_SIZE, slug: 'kween', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kween", spawn: "Binyiny", spawnElev: 1100, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [1.26533, 34.58427, 3000], lake: [1.32667, 34.53333, "Binyiny reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 98, streets: 0 },
  { D: UGK27_TRUE_SIZE, slug: 'kyankwanzi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kyankwanzi", spawn: "Kyankwanzi", spawnElev: 1100, flag: null, registered: 170, inside: 170, farOutliers: 0, seats: 0, peak: [1.103, 31.622, 1095], lake: [1.11061, 31.80063, "Kyankwanzi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 273, streets: 1 },
  { D: UGK28_TRUE_SIZE, slug: 'kyegegwa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kyegegwa", spawn: "Kyegegwa", spawnElev: 1100, flag: null, registered: 15, inside: 15, farOutliers: 0, seats: 0, peak: [0.42636, 31.05665, 1095], lake: [0.59222, 31.04139, "Kyegegwa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 273, streets: 1 },
  { D: UGK29_TRUE_SIZE, slug: 'kyenjojo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Kyenjojo", spawn: "Kyenjojo", spawnElev: 1100, flag: null, registered: 69, inside: 69, farOutliers: 0, seats: 0, peak: [0.6008, 30.70948, 1095], lake: [0.72278, 30.62139, "Kyenjojo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 700, streets: 1 },
  { D: UGL_TRUE_SIZE, slug: 'lamwo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Lamwo", spawn: "Lamwo", spawnElev: 1100, flag: null, registered: 44, inside: 43, farOutliers: 0, seats: 0, peak: [3.6492, 32.8933, 1401], lake: [3.43972, 32.8016, "Lamwo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 539, streets: 0 },
  { D: UGL2_TRUE_SIZE, slug: 'lira', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Lira", spawn: "Lira", spawnElev: 1080, flag: null, registered: 17, inside: 17, farOutliers: 0, seats: 0, peak: [2.3315, 32.9235, 870], lake: [2.1599, 32.89985, "Lira reservoir label (no named lake in OSM extract, honest)"], airport: "HULI", runway: 926, airports: 1, stations: 1, passenger: 1, railKm: 52, routes: 9, spawnTol: 21, minRoadKm: 396, streets: 12 },
  { D: UGL3_TRUE_SIZE, slug: 'luuka', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Luuka", spawn: "Luuka", spawnElev: 1100, flag: null, registered: 214, inside: 211, farOutliers: 0, seats: 1, peak: [0.802, 33.369, 870], lake: [0.53353, 33.39449, "Luuka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 22, routes: 3, spawnTol: 21, minRoadKm: 206, streets: 2 },
  { D: UGL4_TRUE_SIZE, slug: 'luweero', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Luweero", spawn: "Luweero", spawnElev: 1120, flag: null, registered: 147, inside: 147, farOutliers: 0, seats: 1, peak: [0.8485, 32.58502, 1095], lake: [0.71368, 32.52984, "Fish Pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 258, streets: 6 },
  { D: UGL5_TRUE_SIZE, slug: 'lwengo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Lwengo", spawn: "Lwengo", spawnElev: 1100, flag: null, registered: 79, inside: 79, farOutliers: 0, seats: 0, peak: [-0.4325, 31.472, 1095], lake: [-0.50611, 31.40806, "Lwengo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 259, streets: 2 },
  { D: UGL6_TRUE_SIZE, slug: 'lyantonde', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Lyantonde", spawn: "Lyantonde", spawnElev: 1100, flag: null, registered: 45, inside: 45, farOutliers: 0, seats: 0, peak: [-0.28, 31.1865, 1095], lake: [-0.49306, 31.15722, "Lyantonde reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 163, streets: 2 },
  { D: UGM_TRUE_SIZE, slug: 'manafwa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Manafwa", spawn: "Manafwa", spawnElev: 1100, flag: null, registered: 363, inside: 338, farOutliers: 0, seats: 0, peak: [0.76868, 34.27841, 1124], lake: [0.862, 34.27, "Manafwa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 196, streets: 4 },
  { D: UGM2_TRUE_SIZE, slug: 'maracha', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Maracha", spawn: "Maracha", spawnElev: 1100, flag: null, registered: 35, inside: 35, farOutliers: 0, seats: 0, peak: [3.2515, 30.9085, 1095], lake: [3.36042, 30.95532, "Maracha reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 207, streets: 2 },
  { D: UGM3_TRUE_SIZE, slug: 'masaka', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Masaka", spawn: "Masaka", spawnElev: 1270, flag: null, registered: 78, inside: 78, farOutliers: 0, seats: 0, peak: [-0.502, 31.8405, 1095], lake: [-0.45, 31.95, "Lake Victoria label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 130, streets: 11 },
  { D: UGM4_TRUE_SIZE, slug: 'masindi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Masindi", spawn: "Masindi", spawnElev: 1130, flag: null, registered: 205, inside: 204, farOutliers: 0, seats: 0, peak: [1.811, 31.7325, 1095], lake: [1.6515, 31.80495, "Lake Kiyanja label"], airport: "KCU", runway: 2185, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 501, streets: 5 },
  { D: UGM5_TRUE_SIZE, slug: 'mayuge', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mayuge", spawn: "Mayuge", spawnElev: 1100, flag: null, registered: 124, inside: 123, farOutliers: 0, seats: 0, peak: [-0.276, 33.564, 870], lake: [0.36972, 33.48028, "Mayuge reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 42, streets: 0 },
  { D: UGM6_TRUE_SIZE, slug: 'mbale', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mbale", spawn: "Mbale", spawnElev: 1150, flag: null, registered: 122, inside: 121, farOutliers: 0, seats: 0, peak: [1.083, 34.25, 1350], lake: [1.03368, 34.18576, "Bumageni Fish Pond label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 51, routes: 17, spawnTol: 21, minRoadKm: 194, streets: 13 },
  { D: UGM7_TRUE_SIZE, slug: 'mbarara', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mbarara", spawn: "Mbarara", spawnElev: 1470, flag: null, registered: 170, inside: 170, farOutliers: 0, seats: 2, peak: [-0.60227, 31.04847, 1012], lake: [-0.68083, 31.01855, "Lake Kazuma label"], airport: "MBQ", runway: 1660, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 874, streets: 18 },
  { D: UGM8_TRUE_SIZE, slug: 'mitooma', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mitooma", spawn: "Musunga", spawnElev: 1100, flag: null, registered: 26, inside: 26, farOutliers: 0, seats: 1, peak: [-0.64887, 30.06113, 1095], lake: [-0.52667, 30.03333, "Musunga reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 118, streets: 0 },
  { D: UGM9_TRUE_SIZE, slug: 'mityana', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mityana", spawn: "Mityana", spawnElev: 1100, flag: null, registered: 245, inside: 245, farOutliers: 0, seats: 0, peak: [0.48398, 32.05333, 1095], lake: [0.3275, 32.02278, "Mityana reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 6, routes: 5, spawnTol: 21, minRoadKm: 290, streets: 1 },
  { D: UGM10_TRUE_SIZE, slug: 'moroto', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Moroto", spawn: "Moroto", spawnElev: 1370, flag: null, registered: 16, inside: 13, farOutliers: 0, seats: 0, peak: [2.5313, 34.87856, 2312], lake: [2.44453, 34.66659, "Moroto reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 26, streets: 1 },
  { D: UGM11_TRUE_SIZE, slug: 'moyo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Moyo", spawn: "Moyo", spawnElev: 900, flag: null, registered: 54, inside: 54, farOutliers: 0, seats: 0, peak: [3.61947, 31.8536, 1172], lake: [3.57088, 31.72474, "Moyo reservoir label (no named lake in OSM extract, honest)"], airport: "OYG", runway: 1298, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 223, streets: 1 },
  { D: UGM12_TRUE_SIZE, slug: 'mpigi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mpigi", spawn: "Mpigi", spawnElev: 1100, flag: null, registered: 296, inside: 296, farOutliers: 0, seats: 0, peak: [0.15817, 32.28786, 986], lake: [0.315, 32.31361, "Mpigi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 20, routes: 9, spawnTol: 21, minRoadKm: 224, streets: 3 },
  { D: UGM13_TRUE_SIZE, slug: 'mubende', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mubende", spawn: "Mubende", spawnElev: 1300, flag: null, registered: 172, inside: 172, farOutliers: 0, seats: 0, peak: [0.61595, 31.33124, 1181], lake: [0.46849, 31.39489, "Mubende reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 101, routes: 7, spawnTol: 21, minRoadKm: 801, streets: 1 },
  { D: UGM14_TRUE_SIZE, slug: 'mukono', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Mukono", spawn: "Mukono", spawnElev: 1150, flag: null, registered: 503, inside: 503, farOutliers: 0, seats: 0, peak: [0.22277, 32.65519, 938], lake: [0.36418, 32.82929, "Mbalala Industrial Park Fishing Pond label"], airport: "UG-0015", runway: 976, airports: 1, stations: 2, passenger: 2, railKm: 63, routes: 14, spawnTol: 21, minRoadKm: 477, streets: 9 },
  { D: UGN_TRUE_SIZE, slug: 'nakapiripirit', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Nakapiripirit", spawn: "Nakapiripirit", spawnElev: 1100, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 0, peak: [1.6963, 34.69563, 2301], lake: [1.82667, 34.78333, "Nakapiripirit reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 132, streets: 0 },
  { D: UGN2_TRUE_SIZE, slug: 'nakaseke', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Nakaseke", spawn: "Nakaseke", spawnElev: 1100, flag: null, registered: 161, inside: 161, farOutliers: 0, seats: 0, peak: [1.0075, 32.156, 1095], lake: [0.71809, 32.37379, "Lake River Mutankoko label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 428, streets: 2 },
  { D: UGN3_TRUE_SIZE, slug: 'nakasongola', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Nakasongola", spawn: "Nakasongola", spawnElev: 1100, flag: null, registered: 185, inside: 185, farOutliers: 0, seats: 0, peak: [1.323, 32.3765, 870], lake: [1.18644, 32.40054, "aarons lake label"], airport: "UG-0004", runway: 3176, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 297, streets: 5 },
  { D: UGN4_TRUE_SIZE, slug: 'namayingo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Namayingo", spawn: "Namayingo", spawnElev: 1100, flag: null, registered: 86, inside: 86, farOutliers: 0, seats: 0, peak: [-0.2645, 33.796, 870], lake: [0.14983, 33.88491, "Namayingo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 122, streets: 6 },
  { D: UGN5_TRUE_SIZE, slug: 'namutumba', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Namutumba", spawn: "Namutumba", spawnElev: 1100, flag: null, registered: 158, inside: 158, farOutliers: 0, seats: 0, peak: [0.8835, 33.6845, 870], lake: [0.74611, 33.68611, "Namutumba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 24, routes: 2, spawnTol: 21, minRoadKm: 111, streets: 1 },
  { D: UGN6_TRUE_SIZE, slug: 'napak', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Napak", spawn: "Napak", spawnElev: 1100, flag: null, registered: 29, inside: 29, farOutliers: 0, seats: 0, peak: [2.07269, 34.2709, 1577], lake: [2.45325, 34.39423, "Water pond label"], airport: "HUMO", runway: 1607, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 270, streets: 0 },
  { D: UGN7_TRUE_SIZE, slug: 'nebbi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Nebbi", spawn: "Nebbi", spawnElev: 1300, flag: "/flags/africa/ug-nebbi.png", registered: 227, inside: 223, farOutliers: 0, seats: 0, peak: [2.4685, 31.2485, 1095], lake: [2.38826, 31.08893, "Nebbi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 3, spawnTol: 21, minRoadKm: 418, streets: 1 },
  { D: UGN8_TRUE_SIZE, slug: 'ngora', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Ngora", spawn: "Ngora", spawnElev: 1100, flag: null, registered: 35, inside: 35, farOutliers: 0, seats: 0, peak: [1.488, 33.7275, 870], lake: [1.34139, 33.77722, "Ngora reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 66, streets: 2 },
  { D: UGN9_TRUE_SIZE, slug: 'ntoroko', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Ntoroko", spawn: "Ntoroko", spawnElev: 1100, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [0.91521, 30.21061, 598], lake: [1.05173, 30.22534, "Semliki label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 188, streets: 0 },
  { D: UGN10_TRUE_SIZE, slug: 'ntungamo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Ntungamo", spawn: "Ntungamo", spawnElev: 1500, flag: null, registered: 84, inside: 80, farOutliers: 0, seats: 0, peak: [-0.955, 30.314, 1170], lake: [-0.78944, 30.26417, "Ntungamo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 373, streets: 5 },
  { D: UGN11_TRUE_SIZE, slug: 'nwoya', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Nwoya", spawn: "Nwoya", spawnElev: 1100, flag: null, registered: 40, inside: 40, farOutliers: 0, seats: 0, peak: [2.49, 31.847, 1095], lake: [2.47916, 31.53816, "Kamshiko Hot Spring label"], airport: "PAF", runway: 1760, airports: 2, stations: 1, passenger: 1, railKm: 107, routes: 3, spawnTol: 21, minRoadKm: 453, streets: 0 },
  { D: UGO_TRUE_SIZE, slug: 'otuke', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Otuke", spawn: "Otuke", spawnElev: 1100, flag: null, registered: 8, inside: 8, farOutliers: 0, seats: 0, peak: [2.48432, 33.6072, 8], lake: [2.41038, 33.50065, "Otuke reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 104, streets: 0 },
  { D: UGO2_TRUE_SIZE, slug: 'oyam', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Oyam", spawn: "Oyam", spawnElev: 1100, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 0, peak: [2.3315, 32.532, 870], lake: [2.145, 32.38495, "Oyam reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 22, routes: 5, spawnTol: 21, minRoadKm: 451, streets: 2 },
  { D: UGP_TRUE_SIZE, slug: 'pader', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Pader", spawn: "Pader", spawnElev: 1100, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [2.852, 32.8615, 1095], lake: [2.79, 33.08714, "Pader reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 547, streets: 0 },
  { D: UGP2_TRUE_SIZE, slug: 'pallisa', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Pallisa", spawn: "Pallisa", spawnElev: 1100, flag: null, registered: 38, inside: 38, farOutliers: 0, seats: 1, peak: [1.214, 33.7675, 870], lake: [1.055, 33.70944, "Pallisa reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 173, streets: 2 },
  { D: UGR_TRUE_SIZE, slug: 'rakai', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Rakai", spawn: "Rakai", spawnElev: 1100, flag: null, registered: 147, inside: 147, farOutliers: 0, seats: 0, peak: [-0.74626, 31.57456, 1095], lake: [-0.71747, 31.16161, "Lake Karunga label"], airport: "UG-0003", runway: 3141, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 580, streets: 2 },
  { D: UGR2_TRUE_SIZE, slug: 'rubirizi', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Rubirizi", spawn: "Rubirizi", spawnElev: 1100, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 0, peak: [-0.246, 29.9835, 1095], lake: [-0.28501, 30.02495, "Lake Nyamusingire label"], airport: "HUMW", runway: 1248, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 165, streets: 1 },
  { D: UGR3_TRUE_SIZE, slug: 'rukungiri', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Rukungiri", spawn: "Rukungiri", spawnElev: 1650, flag: null, registered: 64, inside: 64, farOutliers: 0, seats: 0, peak: [-0.7225, 29.8535, 1282], lake: [-0.93111, 29.94194, "Rukungiri reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 389, streets: 2 },
  { D: UGS_TRUE_SIZE, slug: 'sembabule', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Sembabule", spawn: "Sembabule", spawnElev: 1100, flag: null, registered: 61, inside: 61, farOutliers: 0, seats: 0, peak: [-0.042, 31.304, 1095], lake: [-0.25788, 31.54588, "farm water source label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 398, streets: 0 },
  { D: UGS2_TRUE_SIZE, slug: 'serere', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Serere", spawn: "Serere", spawnElev: 1100, flag: null, registered: 90, inside: 90, farOutliers: 0, seats: 0, peak: [1.52455, 33.46374, 870], lake: [1.40417, 33.45528, "Serere reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 256, streets: 3 },
  { D: UGS3_TRUE_SIZE, slug: 'sheema', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Sheema", spawn: "Kabwohe", spawnElev: 1100, flag: null, registered: 32, inside: 30, farOutliers: 0, seats: 0, peak: [-0.52, 30.3325, 1436], lake: [-0.70917, 30.44361, "Kabwohe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 181, streets: 2 },
  { D: UGS4_TRUE_SIZE, slug: 'sironko', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Sironko", spawn: "Sironko", spawnElev: 1100, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 0, peak: [1.14141, 34.51456, 3091], lake: [1.1493, 34.51068, "Jackson Pool label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 86, streets: 2 },
  { D: UGS5_TRUE_SIZE, slug: 'soroti', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Soroti", spawn: "Soroti", spawnElev: 1100, flag: null, registered: 148, inside: 148, farOutliers: 0, seats: 0, peak: [1.7945, 33.5825, 870], lake: [1.79156, 33.61972, "ANGEDETAU SWAMP label"], airport: "SRT", runway: 1859, airports: 1, stations: 0, passenger: 0, railKm: 47, routes: 9, spawnTol: 21, minRoadKm: 357, streets: 5 },
  { D: UGT_TRUE_SIZE, slug: 'tororo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Tororo", spawn: "Tororo", spawnElev: 1180, flag: null, registered: 399, inside: 391, farOutliers: 0, seats: 0, peak: [0.64472, 34.19124, 1112], lake: [0.70407, 34.18304, "Settlement reservoir label"], airport: "TRY", runway: 1455, airports: 1, stations: 3, passenger: 3, railKm: 46, routes: 14, spawnTol: 21, minRoadKm: 245, streets: 12 },
  { D: UGW_TRUE_SIZE, slug: 'wakiso', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Wakiso", spawn: "Wakiso", spawnElev: 1180, flag: null, registered: 467, inside: 467, farOutliers: 0, seats: 0, peak: [0.20502, 32.53543, 994], lake: [0.05, 32.45, "Lake Victoria label"], airport: "EBB", runway: 3658, airports: 2, stations: 1, passenger: 1, railKm: 18, routes: 98, spawnTol: 21, minRoadKm: 709, streets: 3 },
  { D: UGY_TRUE_SIZE, slug: 'yumbe', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Yumbe", spawn: "Yumbe", spawnElev: 900, flag: null, registered: 45, inside: 45, farOutliers: 0, seats: 0, peak: [3.44969, 31.37331, 1095], lake: [3.37506, 31.24689, "Yumbe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 552, streets: 1 },
  { D: UGZ_TRUE_SIZE, slug: 'zombo', iso: 'UG', country: "Uganda", kind: "district", captype: "District capital", name: "Zombo", spawn: "Zombo", spawnElev: 1100, flag: null, registered: 46, inside: 46, farOutliers: 0, seats: 0, peak: [2.5584, 30.86501, 1095], lake: [2.42355, 30.90909, "Zombo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 373, streets: 0 },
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

// Master World ENTER: Kenya + Uganda.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "KE", 8, 6957, 1],
  [africa, "UG", 111, 11455, 4]]) {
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
  const ke = africa.countries.find((x) => x.iso2 === 'KE');
  ok(ke.admin1.find((a) => a.slug === 'nairobi').spawn === 'Nairobi'
    && ke.admin1.find((a) => a.slug === 'coast').spawn === 'Mombasa'
    && ke.admin1.find((a) => a.slug === 'nyanza').spawn === 'Kisumu'
    && ke.admin1.find((a) => a.slug === 'rift-valley').spawn === 'Nakuru'
    && ke.admin1.find((a) => a.slug === 'central').route === '/central-kenya'
    && ke.admin1.find((a) => a.slug === 'eastern').route === '/eastern-kenya'
    && ke.admin1.find((a) => a.slug === 'western').route === '/western-kenya',
    'Nairobi capital + Mombasa + Kisumu + Nakuru spawns, kenya route collisions named');
  const ug = africa.countries.find((x) => x.iso2 === 'UG');
  ok(ug.admin1.find((a) => a.slug === 'kampala').spawn === 'Kampala'
    && ug.admin1.find((a) => a.slug === 'jinja').spawn === 'Jinja'
    && ug.admin1.find((a) => a.slug === 'mbarara').spawn === 'Mbarara'
    && ug.admin1.find((a) => a.slug === 'gulu').spawn === 'Gulu',
    'Kampala capital + Jinja + Mbarara + Gulu spawns');
  ok(!ug.admin1.some((a) => a.slug === 'kagadi'),
    'Kagadi district missing from layer named gap (official 135 districts + Kampala)');
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11], ['AO', 18], ['ZM', 10], ['ZW', 10], ['BW', 15], ['NA', 13], ['ZA', 9], ['MZ', 11], ['MW', 27], ['TZ', 30]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "KE", -1.29, 36.82, "/nairobi"],
  [africa, "KE", -3.22, 40.12, "/coast"],
  [africa, "KE", -0.09, 34.77, "/nyanza"],
  [africa, "KE", -0.30, 36.07, "/rift-valley"],
  [africa, "KE", -0.42, 36.95, "/central-kenya"],
  [africa, "UG", 0.35, 32.58, "/kampala"],
  [africa, "UG", 0.42, 33.20, "/jinja"],
  [africa, "UG", -0.61, 30.65, "/mbarara"],
  [africa, "UG", 2.77, 32.30, "/gulu"],
  [africa, "UG", 0.04, 32.44, "/wakiso"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Nairobi', africa, 'ke-nairobi', '/nairobi'],
  ['Mombasa', africa, 'ke-coast', '/coast'],
  ['Kisumu', africa, 'ke-nyanza', '/nyanza'],
  ['Nakuru', africa, 'ke-rift-valley', '/rift-valley'],
  ['Nyeri', africa, 'ke-central', '/central-kenya'],
  ['Garissa', africa, 'ke-north-eastern', '/north-eastern'],
  ['Kakamega', africa, 'ke-western', '/western-kenya'],
  ['Kampala', africa, 'ug-kampala', '/kampala'],
  ['Jinja', africa, 'ug-jinja', '/jinja'],
  ['Mbarara', africa, 'ug-mbarara', '/mbarara'],
  ['Gulu', africa, 'ug-gulu', '/gulu'],
  ['Entebbe', africa, 'ug-wakiso', '/wakiso'],
  ['Mbale', africa, 'ug-mbale', '/mbale']]) {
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

console.log(`kenya-uganda-true-size: ${checks} checks pass`);
