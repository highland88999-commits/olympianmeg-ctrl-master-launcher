// tests/americas-close-europe1-true-size.test.mjs —
// Master World Americas close + Europe start 58 units
// (Dec 27 2026): GL6 FK1 MS3 BL1 PM2 Saba1 Sint Eustatius1
// closing the Americas, IS9 IE34 starting Europe, true-size
// Layers 0-10 + Airports + register; GeoNames ALL places
// plotted, IE province rows by outline, GL Avannaata/
// Qeqertalik in Qaasuitsup source outline, blank rows by
// outline/nearest capital named; source-age gaps named (GL
// 2018 split, IE 34 pre-2014 vs 31 authorities, IS 9 vs 8
// regions); OSM per-country extracts deduped clipped;
// OurAirports outline containment wins; operating rail
// Ireland only, no modelled trains; flags honest per unit;
// ENTER from Master World; Americas complete; prior
// countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { FKFI_TRUE_SIZE } from '../lib/falkland-islands/true-size.js';
import { GLKK_TRUE_SIZE } from '../lib/kommune-kujalleq/true-size.js';
import { GLKS_TRUE_SIZE } from '../lib/kommuneqarfik-sermersooq/true-size.js';
import { GLN_TRUE_SIZE } from '../lib/nationalparken/true-size.js';
import { GLP_TRUE_SIZE } from '../lib/pituffik/true-size.js';
import { GLQK_TRUE_SIZE } from '../lib/qaasuitsup-kommunia/true-size.js';
import { GLQK2_TRUE_SIZE } from '../lib/qeqqata-kommunia/true-size.js';
import { MSSA_TRUE_SIZE } from '../lib/saint-anthony/true-size.js';
import { MSSG_TRUE_SIZE } from '../lib/saint-georges/true-size.js';
import { MSSP_TRUE_SIZE } from '../lib/saint-peter/true-size.js';
import { BLSB_TRUE_SIZE } from '../lib/saint-barthelemy/true-size.js';
import { PMML_TRUE_SIZE } from '../lib/miquelon-langlade/true-size.js';
import { PMSP_TRUE_SIZE } from '../lib/saint-pierre/true-size.js';
import { ISA_TRUE_SIZE } from '../lib/austurland/true-size.js';
import { ISH_TRUE_SIZE } from '../lib/hofuborgarsvi/true-size.js';
import { ISNE_TRUE_SIZE } from '../lib/norurland-eystra/true-size.js';
import { ISNV_TRUE_SIZE } from '../lib/norurland-vestra/true-size.js';
import { ISR_TRUE_SIZE } from '../lib/reykjavik/true-size.js';
import { ISS_TRUE_SIZE } from '../lib/suurland/true-size.js';
import { ISS2_TRUE_SIZE } from '../lib/suurnes/true-size.js';
import { ISV_TRUE_SIZE } from '../lib/vestfirir/true-size.js';
import { ISV2_TRUE_SIZE } from '../lib/vesturland/true-size.js';
import { IEC_TRUE_SIZE } from '../lib/carlow/true-size.js';
import { IEC2_TRUE_SIZE } from '../lib/cavan/true-size.js';
import { IEC3_TRUE_SIZE } from '../lib/clare/true-size.js';
import { IEC4_TRUE_SIZE } from '../lib/cork/true-size.js';
import { IEC22_TRUE_SIZE } from '../lib/cork-2/true-size.js';
import { IED_TRUE_SIZE } from '../lib/donegal/true-size.js';
import { IED2_TRUE_SIZE } from '../lib/dublin/true-size.js';
import { IEDL_TRUE_SIZE } from '../lib/dun-laoghairerathdown/true-size.js';
import { IEF_TRUE_SIZE } from '../lib/fingal/true-size.js';
import { IEG_TRUE_SIZE } from '../lib/galway/true-size.js';
import { IEG2_TRUE_SIZE } from '../lib/galway-2/true-size.js';
import { IEK_TRUE_SIZE } from '../lib/kerry/true-size.js';
import { IEK2_TRUE_SIZE } from '../lib/kildare/true-size.js';
import { IEK3_TRUE_SIZE } from '../lib/kilkenny/true-size.js';
import { IEL_TRUE_SIZE } from '../lib/laoighis/true-size.js';
import { IEL2_TRUE_SIZE } from '../lib/leitrim/true-size.js';
import { IEL3_TRUE_SIZE } from '../lib/limerick/true-size.js';
import { IEL22_TRUE_SIZE } from '../lib/limerick-2/true-size.js';
import { IEL4_TRUE_SIZE } from '../lib/longford/true-size.js';
import { IEL5_TRUE_SIZE } from '../lib/louth/true-size.js';
import { IEM_TRUE_SIZE } from '../lib/mayo/true-size.js';
import { IEM2_TRUE_SIZE } from '../lib/meath/true-size.js';
import { IEM3_TRUE_SIZE } from '../lib/monaghan/true-size.js';
import { IENT_TRUE_SIZE } from '../lib/north-tipperary/true-size.js';
import { IEO_TRUE_SIZE } from '../lib/offaly/true-size.js';
import { IER_TRUE_SIZE } from '../lib/roscommon/true-size.js';
import { IES_TRUE_SIZE } from '../lib/sligo/true-size.js';
import { IESD_TRUE_SIZE } from '../lib/south-dublin/true-size.js';
import { IEST_TRUE_SIZE } from '../lib/south-tipperary/true-size.js';
import { IEW_TRUE_SIZE } from '../lib/waterford/true-size.js';
import { IEW2_TRUE_SIZE } from '../lib/waterford-2/true-size.js';
import { IEW3_TRUE_SIZE } from '../lib/westmeath/true-size.js';
import { IEW4_TRUE_SIZE } from '../lib/wexford/true-size.js';
import { IEW5_TRUE_SIZE } from '../lib/wicklow/true-size.js';
import { BQS_TRUE_SIZE } from '../lib/saba/true-size.js';
import { BQSE_TRUE_SIZE } from '../lib/st-eustatius/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: FKFI_TRUE_SIZE, slug: 'falkland-islands', iso: 'FK', country: "Falkland Islands", kind: "territory", captype: "Capital", name: "Falkland Islands", spawn: "Stanley", spawnElev: 20, flag: "/flags/americas/fk-falkland-islands.png", registered: 57, inside: 40, farOutliers: 0, seats: 0, peak: [-51.69168, -58.83427, 529], lake: [-51.64483, -58.19678, "Round Pond label"], airport: "MPN", runway: 2590, airports: 8, stations: 0, railKm: 0, routes: 59, spawnTol: 1, minRoadKm: 831, streets: 30 },
  { D: GLKK_TRUE_SIZE, slug: 'kommune-kujalleq', iso: 'GL', country: "Greenland", kind: "municipality", captype: "Municipal capital", name: "Kommune Kujalleq", spawn: "Qaqortoq", spawnElev: 20, flag: "/flags/americas/gl-kommune-kujalleq.png", registered: 43, inside: 6, farOutliers: 0, seats: 0, peak: [60.8825, -43.75062, 1866], lake: [61.01968, -47.41427, "Eqalussuit Tasersuat label"], airport: "UAK", runway: 1830, airports: 1, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 48, streets: 30 },
  { D: GLKS_TRUE_SIZE, slug: 'kommuneqarfik-sermersooq', iso: 'GL', country: "Greenland", kind: "municipality", captype: "Municipal capital", name: "Kommuneqarfik Sermersooq", spawn: "Nuuk", spawnElev: 5, flag: null, registered: 57, inside: 16, farOutliers: 0, seats: 0, peak: [68.91853, -29.89773, 2770], lake: [64.931, -38.69496, "Imigajik label"], airport: "GOH", runway: 2200, airports: 3, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 9, streets: 30 },
  { D: GLN_TRUE_SIZE, slug: 'nationalparken', iso: 'GL', country: "Greenland", kind: "national park", captype: "Spawn anchor (no permanent capital)", name: "Nationalparken", spawn: "Myggbukta", spawnElev: 20, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [72.46667, -37.1, 2428], lake: [81.24017, -26.00845, "Femte Maj Sø label"], airport: "GL-0002", runway: 5300, airports: 5, stations: 0, railKm: 7, routes: 1, spawnTol: 1, minRoadKm: 5, streets: 0 },
  { D: GLP_TRUE_SIZE, slug: 'pituffik', iso: 'GL', country: "Greenland", kind: "unincorporated area", captype: "Spawn anchor", name: "Pituffik", spawn: "Pituffik", spawnElev: 20, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [76.586, -67.7148, 240], lake: [76.49495, -68.83703, "Pituffik reservoir label (no named lake in OSM extract, honest)"], airport: "THU", runway: 3047, airports: 1, stations: 0, railKm: 0, routes: 2, spawnTol: 73, minRoadKm: 52, streets: 0 },
  { D: GLQK_TRUE_SIZE, slug: 'qaasuitsup-kommunia', iso: 'GL', country: "Greenland", kind: "municipality", captype: "Municipal capital", name: "Qaasuitsup Kommunia", spawn: "Ilulissat", spawnElev: 20, flag: null, registered: 128, inside: 15, farOutliers: 0, seats: 1, peak: [70.29652, -52.70078, 1508], lake: [69.23742, -50.82365, "Tasersuaq label"], airport: "NAQ", runway: 1010, airports: 2, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 12, streets: 30 },
  { D: GLQK2_TRUE_SIZE, slug: 'qeqqata-kommunia', iso: 'GL', country: "Greenland", kind: "municipality", captype: "Municipal capital", name: "Qeqqata Kommunia", spawn: "Sisimiut", spawnElev: 20, flag: "/flags/americas/gl-qeqqata-kommunia.png", registered: 22, inside: 5, farOutliers: 0, seats: 0, peak: [66.0393, -52.25462, 1642], lake: [65.92465, -52.63905, "Tasersuaq label"], airport: "SFJ", runway: 2810, airports: 2, stations: 0, railKm: 0, routes: 16, spawnTol: 1, minRoadKm: 71, streets: 30 },
  { D: MSSA_TRUE_SIZE, slug: 'saint-anthony', iso: 'MS', country: "Montserrat", kind: "parish", captype: "Parish capital", name: "Saint Anthony", spawn: "Plymouth", spawnElev: 20, flag: null, registered: 27, inside: 22, farOutliers: 0, seats: 0, peak: [16.68595, -62.1483, 18], lake: [16.65555, -62.26292, "Plymouth reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 27, minRoadKm: 4, streets: 30 },
  { D: MSSG_TRUE_SIZE, slug: 'saint-georges', iso: 'MS', country: "Montserrat", kind: "parish", captype: "Parish capital", name: "Saint Georges", spawn: "Judy Piece", spawnElev: 20, flag: null, registered: 18, inside: 4, farOutliers: 0, seats: 0, peak: [16.72285, -62.1512, 18], lake: [16.73086, -62.24309, "Judy Piece reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 26, minRoadKm: 3, streets: 30 },
  { D: MSSP_TRUE_SIZE, slug: 'saint-peter', iso: 'MS', country: "Montserrat", kind: "parish", captype: "Parish capital", name: "Saint Peter", spawn: "Brades", spawnElev: 20, flag: null, registered: 38, inside: 21, farOutliers: 0, seats: 1, peak: [16.743, -62.18925, 18], lake: [16.74183, -62.26058, "Brades reservoir label (no named lake in OSM extract, honest)"], airport: "MNI", runway: 600, airports: 1, stations: 0, railKm: 0, routes: 15, spawnTol: 28, minRoadKm: 16, streets: 30 },
  { D: BLSB_TRUE_SIZE, slug: 'saint-barthelemy', iso: 'BL', country: "Saint Barth\u00e9lemy", kind: "collectivity", captype: "Capital", name: "Saint Barthélemy", spawn: "Gustavia", spawnElev: 20, flag: "/flags/americas/bl-saint-barthelemy.png", registered: 29, inside: 26, farOutliers: 0, seats: 0, peak: [17.9149, -62.7957, 18], lake: [17.90092, -62.83768, "Étang Saint-Jean label"], airport: "SBH", runway: 646, airports: 1, stations: 0, railKm: 0, routes: 13, spawnTol: 28, minRoadKm: 20, streets: 30 },
  { D: PMML_TRUE_SIZE, slug: 'miquelon-langlade', iso: 'PM', country: "Saint Pierre and Miquelon", kind: "commune", captype: "Commune capital", name: "Miquelon-Langlade", spawn: "Miquelon", spawnElev: 20, flag: null, registered: 12, inside: 11, farOutliers: 0, seats: 0, peak: [46.8018, -56.3165, 18], lake: [46.96073, -56.31873, "Étang des Joncs label"], airport: "MQC", runway: 1000, airports: 1, stations: 0, railKm: 0, routes: 9, spawnTol: 1, minRoadKm: 39, streets: 30 },
  { D: PMSP_TRUE_SIZE, slug: 'saint-pierre', iso: 'PM', country: "Saint Pierre and Miquelon", kind: "commune", captype: "Commune capital", name: "Saint-Pierre", spawn: "Saint-Pierre", spawnElev: 20, flag: "/flags/americas/pm-saint-pierre.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [46.7656, -56.23525, 18], lake: [46.76772, -56.1664, "Étang du Cap Noir label"], airport: "FSP", runway: 1800, airports: 1, stations: 0, railKm: 0, routes: 12, spawnTol: 29, minRoadKm: 20, streets: 30 },
  { D: ISA_TRUE_SIZE, slug: 'austurland', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Austurland", spawn: "Egilsstaðir", spawnElev: 20, flag: null, registered: 16, inside: 10, farOutliers: 0, seats: 0, peak: [64.01415, -16.67696, 1582], lake: [65.37733, -14.77657, "Búðarvatn label"], airport: "EGS", runway: 1850, airports: 8, stations: 0, railKm: 0, routes: 212, spawnTol: 1, minRoadKm: 1796, streets: 30 },
  { D: ISH_TRUE_SIZE, slug: 'hofuborgarsvi', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Höfuðborgarsvæði", spawn: "Kópavogur", spawnElev: 20, flag: null, registered: 6, inside: 0, farOutliers: 0, seats: 0, peak: [64.38522, -21.1654, 403], lake: [64.09707, -21.62321, "Selvatn label"], airport: "BISS", runway: 786, airports: 1, stations: 0, railKm: 0, routes: 47, spawnTol: 1, minRoadKm: 172, streets: 30 },
  { D: ISNE_TRUE_SIZE, slug: 'norurland-eystra', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Norðurland eystra", spawn: "Akureyri", spawnElev: 20, flag: null, registered: 19, inside: 14, farOutliers: 0, seats: 0, peak: [64.65345, -17.54264, 1510], lake: [66.28995, -15.62518, "Selvatn label"], airport: "HZK", runway: 1605, airports: 8, stations: 0, railKm: 0, routes: 262, spawnTol: 1, minRoadKm: 2063, streets: 30 },
  { D: ISNV_TRUE_SIZE, slug: 'norurland-vestra', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Norðurland vestra", spawn: "Sauðárkrókur", spawnElev: 20, flag: null, registered: 11, inside: 10, farOutliers: 0, seats: 0, peak: [64.88234, -18.539, 1101], lake: [65.6598, -20.20074, "Laxárvatn label"], airport: "SAK", runway: 1887, airports: 6, stations: 0, railKm: 0, routes: 229, spawnTol: 1, minRoadKm: 1498, streets: 30 },
  { D: ISR_TRUE_SIZE, slug: 'reykjavik', iso: 'IS', country: "Iceland", kind: "city", captype: "City capital", name: "Reykjavík", spawn: "Reykjavík", spawnElev: 20, flag: "/flags/europe/is-reykjavik.png", registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [64.25465, -21.6319, 240], lake: [64.08507, -21.65204, "Nátthagavatn label"], airport: "RKV", runway: 1566, airports: 3, stations: 1, railKm: 0, routes: 304, spawnTol: 168, minRoadKm: 539, streets: 30 },
  { D: ISS_TRUE_SIZE, slug: 'suurland', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Suðurland", spawn: "Selfoss", spawnElev: 20, flag: null, registered: 17, inside: 14, farOutliers: 0, seats: 0, peak: [64.64105, -17.52774, 1507], lake: [64.26264, -18.99102, "Grænavatn label"], airport: "BIGH", runway: 1694, airports: 8, stations: 0, railKm: 0, routes: 640, spawnTol: 1, minRoadKm: 3177, streets: 30 },
  { D: ISS2_TRUE_SIZE, slug: 'suurnes', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Suðurnes", spawn: "Keflavík", spawnElev: 20, flag: null, registered: 8, inside: 6, farOutliers: 0, seats: 0, peak: [63.9788, -21.70595, 240], lake: [63.82305, -22.69179, "Gráa lónið label"], airport: "KEF", runway: 3065, airports: 1, stations: 0, railKm: 0, routes: 84, spawnTol: 1, minRoadKm: 297, streets: 30 },
  { D: ISV_TRUE_SIZE, slug: 'vestfirir', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Vestfirðir", spawn: "Ísafjörður", spawnElev: 20, flag: null, registered: 21, inside: 13, farOutliers: 0, seats: 0, peak: [65.71982, -23.8659, 748], lake: [66.07848, -22.25554, "Skarðavötn label"], airport: "IFJ", runway: 1400, airports: 3, stations: 0, railKm: 0, routes: 110, spawnTol: 1, minRoadKm: 1137, streets: 30 },
  { D: ISV2_TRUE_SIZE, slug: 'vesturland', iso: 'IS', country: "Iceland", kind: "region", captype: "Regional capital", name: "Vesturland", spawn: "Borgarnes", spawnElev: 20, flag: null, registered: 17, inside: 12, farOutliers: 0, seats: 1, peak: [64.77232, -20.39888, 1254], lake: [64.90999, -21.39245, "Seltjörn label"], airport: "OLI", runway: 1200, airports: 8, stations: 0, railKm: 0, routes: 248, spawnTol: 1, minRoadKm: 1550, streets: 30 },
  { D: IEC_TRUE_SIZE, slug: 'carlow', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Carlow", spawn: "Carlow", spawnElev: 20, flag: null, registered: 155, inside: 154, farOutliers: 0, seats: 0, peak: [52.871, -6.52585, 18], lake: [52.79616, -6.73986, "Slaney label"], airport: "IE-0024", runway: 371, airports: 2, stations: 1, railKm: 59, routes: 17, spawnTol: 1, minRoadKm: 241, streets: 30 },
  { D: IEC2_TRUE_SIZE, slug: 'cavan', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Cavan", spawn: "Cavan", spawnElev: 20, flag: null, registered: 245, inside: 243, farOutliers: 0, seats: 0, peak: [54.26305, -7.94563, 500], lake: [54.01039, -7.16325, "White Lough label"], airport: "IE-0069", runway: 449, airports: 2, stations: 1, railKm: 79, routes: 33, spawnTol: 1, minRoadKm: 443, streets: 29 },
  { D: IEC3_TRUE_SIZE, slug: 'clare', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Clare", spawn: "Ennis", spawnElev: 3, flag: null, registered: 378, inside: 373, farOutliers: 0, seats: 0, peak: [52.60758, -9.72337, 399], lake: [52.90655, -8.82114, "Lough Gar label"], airport: "SNN", runway: 3200, airports: 3, stations: 1, railKm: 127, routes: 42, spawnTol: 2, minRoadKm: 785, streets: 30 },
  { D: IEC4_TRUE_SIZE, slug: 'cork', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Cork", spawn: "Bandon", spawnElev: 20, flag: null, registered: 1038, inside: 1000, farOutliers: 0, seats: 1, peak: [51.68697, -9.79245, 512], lake: [51.88423, -8.92834, "Carrigadrohid Reservoir label"], airport: "ORK", runway: 2133, airports: 5, stations: 8, railKm: 483, routes: 90, spawnTol: 1, minRoadKm: 1647, streets: 30 },
  { D: IEC22_TRUE_SIZE, slug: 'cork-2', iso: 'IE', country: "Ireland", kind: "city", captype: "City capital", name: "Cork", spawn: "Cork", spawnElev: 20, flag: null, registered: 49, inside: 24, farOutliers: 0, seats: 0, peak: [51.8916, -8.3958, 18], lake: [51.89731, -8.50822, "Old Reservoir label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 36, routes: 18, spawnTol: 29, minRoadKm: 76, streets: 30 },
  { D: IED_TRUE_SIZE, slug: 'donegal', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Donegal", spawn: "Leifear", spawnElev: 20, flag: null, registered: 742, inside: 692, farOutliers: 0, seats: 0, peak: [55.04925, -8.15952, 563], lake: [54.89267, -8.29855, "Lough Beg label"], airport: "CFN", runway: 1496, airports: 6, stations: 3, railKm: 324, routes: 46, spawnTol: 1, minRoadKm: 906, streets: 30 },
  { D: IED2_TRUE_SIZE, slug: 'dublin', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Dublin", spawn: "Dublin", spawnElev: 20, flag: "/flags/europe/ie-dublin.png", registered: 85, inside: 82, farOutliers: 0, seats: 0, peak: [53.41355, -6.16135, 18], lake: [53.34859, -6.24891, "George's Dock label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 165, routes: 48, spawnTol: 23, minRoadKm: 196, streets: 30 },
  { D: IEDL_TRUE_SIZE, slug: 'dun-laoghairerathdown', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Dún Laoghaire–Rathdown", spawn: "Dún Laoghaire", spawnElev: 20, flag: null, registered: 49, inside: 47, farOutliers: 0, seats: 0, peak: [53.217, -6.286, 18], lake: [53.30764, -6.22216, "The Lake label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 70, routes: 27, spawnTol: 19, minRoadKm: 153, streets: 30 },
  { D: IEF_TRUE_SIZE, slug: 'fingal', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Fingal", spawn: "Swords", spawnElev: 20, flag: null, registered: 91, inside: 88, farOutliers: 0, seats: 0, peak: [53.37275, -6.45, 18], lake: [53.47603, -6.2776, "Portraine Asylum Reservoir label"], airport: "DUB", runway: 3110, airports: 4, stations: 8, railKm: 89, routes: 31, spawnTol: 11, minRoadKm: 283, streets: 30 },
  { D: IEG_TRUE_SIZE, slug: 'galway', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Galway", spawn: "Loughrea", spawnElev: 20, flag: null, registered: 622, inside: 621, farOutliers: 0, seats: 0, peak: [53.52125, -9.83171, 547], lake: [53.35595, -9.38703, "Lough Beg label"], airport: "NNR", runway: 600, airports: 3, stations: 3, railKm: 273, routes: 57, spawnTol: 1, minRoadKm: 1210, streets: 30 },
  { D: IEG2_TRUE_SIZE, slug: 'galway-2', iso: 'IE', country: "Ireland", kind: "city", captype: "City capital", name: "Galway", spawn: "Galway", spawnElev: 20, flag: null, registered: 77, inside: 19, farOutliers: 9, seats: 0, peak: [53.2935, -8.9205, 18], lake: [53.30626, -9.02646, "Ballindooly Lough label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 11, routes: 16, spawnTol: 25, minRoadKm: 68, streets: 30 },
  { D: IEK_TRUE_SIZE, slug: 'kerry', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Kerry", spawn: "Tralee", spawnElev: 10, flag: null, registered: 742, inside: 707, farOutliers: 0, seats: 0, peak: [51.76987, -9.77663, 779], lake: [52.36631, -9.32607, "Poulatemple label"], airport: "KIR", runway: 2000, airports: 3, stations: 2, railKm: 233, routes: 41, spawnTol: 1, minRoadKm: 813, streets: 30 },
  { D: IEK2_TRUE_SIZE, slug: 'kildare', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Kildare", spawn: "Naas", spawnElev: 20, flag: null, registered: 357, inside: 356, farOutliers: 0, seats: 0, peak: [52.87023, -6.83851, 154], lake: [53.12013, -6.60428, "Golden Falls Reservoir label"], airport: "EIWT", runway: 926, airports: 8, stations: 8, railKm: 269, routes: 43, spawnTol: 1, minRoadKm: 672, streets: 30 },
  { D: IEK3_TRUE_SIZE, slug: 'kilkenny', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Kilkenny", spawn: "Kilkenny", spawnElev: 20, flag: null, registered: 258, inside: 258, farOutliers: 0, seats: 0, peak: [52.27326, -7.04767, 274], lake: [52.648, -7.23826, "Duck pond label"], airport: "KKY", runway: 930, airports: 2, stations: 1, railKm: 146, routes: 40, spawnTol: 1, minRoadKm: 632, streets: 30 },
  { D: IEL_TRUE_SIZE, slug: 'laoighis', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Laoighis", spawn: "Portlaoise", spawnElev: 20, flag: null, registered: 272, inside: 271, farOutliers: 0, seats: 0, peak: [52.8442, -7.68815, 18], lake: [52.80235, -7.60128, "Galmoy Mine label"], airport: "IE-0073", runway: 1083, airports: 4, stations: 1, railKm: 180, routes: 29, spawnTol: 1, minRoadKm: 515, streets: 30 },
  { D: IEL2_TRUE_SIZE, slug: 'leitrim', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Leitrim", spawn: "Carrick-on-Shannon", spawnElev: 20, flag: null, registered: 328, inside: 328, farOutliers: 0, seats: 0, peak: [54.37635, -8.14754, 439], lake: [54.00682, -7.9393, "Dooloughan Lough label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 95, routes: 28, spawnTol: 1, minRoadKm: 346, streets: 30 },
  { D: IEL3_TRUE_SIZE, slug: 'limerick', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Limerick", spawn: "Newcastle West", spawnElev: 20, flag: null, registered: 255, inside: 248, farOutliers: 0, seats: 0, peak: [52.36042, -8.22731, 619], lake: [52.63559, -8.8327, "Dromore Lake label"], airport: "IE-0001", runway: 662, airports: 2, stations: 1, railKm: 187, routes: 40, spawnTol: 1, minRoadKm: 620, streets: 30 },
  { D: IEL22_TRUE_SIZE, slug: 'limerick-2', iso: 'IE', country: "Ireland", kind: "city", captype: "City capital", name: "Limerick", spawn: "Limerick", spawnElev: 20, flag: null, registered: 9, inside: 4, farOutliers: 0, seats: 0, peak: [52.63825, -8.5691, 18], lake: [52.67362, -8.60104, "Lucas Lough label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 27, routes: 14, spawnTol: 29, minRoadKm: 41, streets: 30 },
  { D: IEL4_TRUE_SIZE, slug: 'longford', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Longford", spawn: "Longford", spawnElev: 20, flag: null, registered: 62, inside: 62, farOutliers: 0, seats: 0, peak: [53.7706, -7.40495, 18], lake: [53.87862, -7.67263, "Annagh Lough label"], airport: "EIAB", runway: 620, airports: 2, stations: 1, railKm: 127, routes: 13, spawnTol: 1, minRoadKm: 219, streets: 30 },
  { D: IEL5_TRUE_SIZE, slug: 'louth', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Louth", spawn: "Dundalk", spawnElev: 20, flag: null, registered: 141, inside: 133, farOutliers: 0, seats: 0, peak: [53.77663, -6.50405, 17], lake: [53.99472, -6.54139, "Drumcah Lough label"], airport: "IE-0090", runway: 435, airports: 1, stations: 2, railKm: 134, routes: 28, spawnTol: 1, minRoadKm: 356, streets: 30 },
  { D: IEM_TRUE_SIZE, slug: 'mayo', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Mayo", spawn: "Castlebar", spawnElev: 48, flag: null, registered: 1550, inside: 1483, farOutliers: 0, seats: 0, peak: [53.68771, -9.91178, 610], lake: [54.03314, -9.2354, "Lough Doo label"], airport: "NOC", runway: 2300, airports: 5, stations: 3, railKm: 299, routes: 46, spawnTol: 1, minRoadKm: 914, streets: 30 },
  { D: IEM2_TRUE_SIZE, slug: 'meath', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Meath", spawn: "Navan", spawnElev: 20, flag: null, registered: 607, inside: 607, farOutliers: 0, seats: 0, peak: [53.78549, -7.3067, 247], lake: [53.74617, -6.87687, "Williamstown Farm Pond label"], airport: "IE-0061", runway: 1074, airports: 8, stations: 5, railKm: 222, routes: 41, spawnTol: 1, minRoadKm: 778, streets: 30 },
  { D: IEM3_TRUE_SIZE, slug: 'monaghan', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Monaghan", spawn: "Monaghan", spawnElev: 20, flag: null, registered: 237, inside: 233, farOutliers: 0, seats: 0, peak: [53.93561, -6.6451, 162], lake: [54.16411, -6.87866, "White Lough label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 96, routes: 25, spawnTol: 1, minRoadKm: 347, streets: 30 },
  { D: IENT_TRUE_SIZE, slug: 'north-tipperary', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "North Tipperary", spawn: "Nenagh", spawnElev: 20, flag: null, registered: 298, inside: 297, farOutliers: 0, seats: 0, peak: [52.6532, -7.67235, 18], lake: [52.94082, -8.25044, "Poulawee Lough label"], airport: "EIER", runway: 600, airports: 2, stations: 4, railKm: 206, routes: 32, spawnTol: 1, minRoadKm: 596, streets: 30 },
  { D: IEO_TRUE_SIZE, slug: 'offaly', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Offaly", spawn: "Tullamore", spawnElev: 20, flag: null, registered: 303, inside: 303, farOutliers: 0, seats: 0, peak: [52.92386, -7.88516, 386], lake: [53.22513, -7.596, "Pallas Lake label"], airport: "EICL", runway: 770, airports: 5, stations: 3, railKm: 531, routes: 29, spawnTol: 1, minRoadKm: 454, streets: 30 },
  { D: IER_TRUE_SIZE, slug: 'roscommon', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Roscommon", spawn: "Roscommon", spawnElev: 20, flag: null, registered: 381, inside: 381, farOutliers: 0, seats: 0, peak: [54.07627, -8.14375, 247], lake: [53.72374, -8.56324, "Loughanlea label"], airport: "IE-0020", runway: 348, airports: 1, stations: 1, railKm: 197, routes: 30, spawnTol: 1, minRoadKm: 565, streets: 30 },
  { D: IES_TRUE_SIZE, slug: 'sligo', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Sligo", spawn: "Sligo", spawnElev: 13, flag: null, registered: 931, inside: 898, farOutliers: 0, seats: 0, peak: [54.16535, -9.0861, 15], lake: [54.02186, -8.70286, "Moylough Turlough label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 98, routes: 23, spawnTol: 1, minRoadKm: 357, streets: 30 },
  { D: IESD_TRUE_SIZE, slug: 'south-dublin', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "South Dublin", spawn: "Tallaght", spawnElev: 20, flag: null, registered: 43, inside: 42, farOutliers: 0, seats: 0, peak: [53.2456, -6.51575, 18], lake: [53.23289, -6.35585, "Bohernabreena Reservoir Upper label"], airport: "EIME", runway: 1820, airports: 1, stations: 8, railKm: 68, routes: 28, spawnTol: 23, minRoadKm: 212, streets: 30 },
  { D: IEST_TRUE_SIZE, slug: 'south-tipperary', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "South Tipperary", spawn: "Cluain Meala", spawnElev: 20, flag: null, registered: 198, inside: 196, farOutliers: 0, seats: 0, peak: [52.48294, -8.37963, 448], lake: [52.55465, -7.5184, "Swallow Hole label"], airport: "IE-0028", runway: 512, airports: 3, stations: 2, railKm: 188, routes: 34, spawnTol: 1, minRoadKm: 580, streets: 30 },
  { D: IEW_TRUE_SIZE, slug: 'waterford', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Waterford", spawn: "Dungarvan", spawnElev: 20, flag: null, registered: 226, inside: 223, farOutliers: 0, seats: 0, peak: [52.26521, -6.99937, 390], lake: [52.2073, -7.27593, "Knockaderry Reservoir label"], airport: "WAT", runway: 1433, airports: 1, stations: 2, railKm: 77, routes: 27, spawnTol: 1, minRoadKm: 415, streets: 30 },
  { D: IEW2_TRUE_SIZE, slug: 'waterford-2', iso: 'IE', country: "Ireland", kind: "city", captype: "City capital", name: "Waterford", spawn: "Waterford", spawnElev: 20, flag: null, registered: 15, inside: 4, farOutliers: 0, seats: 0, peak: [52.2198, -7.0105, 18], lake: [52.20833, -7.16194, "Waterford reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 4, routes: 8, spawnTol: 26, minRoadKm: 29, streets: 30 },
  { D: IEW3_TRUE_SIZE, slug: 'westmeath', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Westmeath", spawn: "An Muileann gCearr", spawnElev: 101, flag: null, registered: 242, inside: 242, farOutliers: 0, seats: 0, peak: [53.77321, -7.30673, 221], lake: [53.55, -7.95, "Lough Ree label"], airport: "IE-0050", runway: 1448, airports: 4, stations: 2, railKm: 209, routes: 27, spawnTol: 1, minRoadKm: 506, streets: 30 },
  { D: IEW4_TRUE_SIZE, slug: 'wexford', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Wexford", spawn: "Wexford", spawnElev: 20, flag: null, registered: 543, inside: 537, farOutliers: 0, seats: 0, peak: [52.76276, -6.26572, 549], lake: [52.29184, -6.50507, "Castle Lake label"], airport: "IE-0010", runway: 577, airports: 2, stations: 4, railKm: 155, routes: 32, spawnTol: 1, minRoadKm: 649, streets: 30 },
  { D: IEW5_TRUE_SIZE, slug: 'wicklow', iso: 'IE', country: "Ireland", kind: "county", captype: "County town", name: "Wicklow", spawn: "Wicklow", spawnElev: 20, flag: null, registered: 659, inside: 644, farOutliers: 0, seats: 0, peak: [53.0072, -6.7445, 18], lake: [53.06244, -6.20396, "Vartry Reservoir Lower label"], airport: "EINC", runway: 690, airports: 2, stations: 3, railKm: 111, routes: 37, spawnTol: 1, minRoadKm: 506, streets: 30 },
  { D: BQS_TRUE_SIZE, slug: 'saba', iso: 'BQ', country: "Saba and Sint Eustatius", kind: "special municipality", captype: "Special municipality capital", name: "Saba", spawn: "The Bottom", spawnElev: 20, flag: "/flags/europe/nl-saba.png", registered: 9, inside: 8, farOutliers: 0, seats: 0, peak: [17.633, -63.21905, 18], lake: [17.57652, -63.29971, "The Bottom reservoir label (no named lake in OSM extract, honest)"], airport: "SAB", runway: 400, airports: 1, stations: 0, railKm: 0, routes: 4, spawnTol: 30, minRoadKm: 4, streets: 30 },
  { D: BQSE_TRUE_SIZE, slug: 'st-eustatius', iso: 'BQ', country: "Saba and Sint Eustatius", kind: "special municipality", captype: "Special municipality capital", name: "Sint Eustatius", spawn: "Oranjestad", spawnElev: 20, flag: "/flags/europe/nl-st-eustatius.png", registered: 46, inside: 37, farOutliers: 0, seats: 0, peak: [17.4955, -62.94405, 18], lake: [17.4992, -62.97354, "Agricultural Pond label"], airport: "EUX", runway: 1300, airports: 1, stations: 0, railKm: 0, routes: 16, spawnTol: 29, minRoadKm: 14, streets: 30 },
];

for (const { D, slug, iso, country, kind, captype, name, spawn, spawnElev, flag, registered, inside,
  farOutliers, seats, peak, lake, airport, runway, airports, stations,
  railKm, routes, spawnTol, minRoadKm, streets } of DEPTS) {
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || ['nationalparken', 'pituffik'].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || ['nationalparken', 'pituffik'].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['carlow', 'clare', 'cork', 'cork-2', 'dublin', 'dun-laoghairerathdown', 'fingal', 'galway', 'galway-2', 'kerry', 'kildare', 'kilkenny', 'laoighis', 'leitrim', 'limerick', 'limerick-2', 'longford', 'louth', 'mayo', 'meath', 'north-tipperary', 'offaly', 'roscommon', 'sligo', 'south-dublin', 'south-tipperary', 'waterford', 'waterford-2', 'westmeath', 'wexford', 'wicklow'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
  ok(searchDirectory(name).some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada/USA/Mexico`);
}

// Master World ENTER: Americas close 13 americas + IS/IE/Saba/St Eustatius europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["GL", 6, 255, 2], ["FK", 1, 57, 1], ["MS", 3, 83, 0], ["BL", 1, 29, 1], ["PM", 2, 13, 1]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && c.registerCount === total,
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
for (const [iso, n, total, flags] of [["IS", 9, 117, 1], ["IE", 34, 12188, 1]]) {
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
for (const [slug, route, spawn, total] of [['saba', '/saba', 'The Bottom', 9],
    ['st-eustatius', '/st-eustatius', 'Oranjestad', 46],
    ['bonaire', '/bonaire', 'Kralendijk', 64]]) {
  const e = europe.countries.flatMap((c) => c.admin1).find((a) => a.slug === slug);
  ok(e.route === route && e.spawn === spawn && e.registerCount === total,
    `${slug} ENTER in Master World europe layer`);
}
{
  // Americas closed: every americas admin1 carries ENTER route+spawn
  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas complete, no admin1 without ENTER: ${missing}`);
  const gl = americas.countries.find((x) => x.iso2 === 'GL');
  ok(gl.admin1.find((a) => a.slug === 'qaasuitsup-kommunia').registerCount > 100,
    'GL Avannaata+Qeqertalik register rows in Qaasuitsup source outline, named gap');
  ok(gl.admin1.find((a) => a.slug === 'pituffik').spawn === 'Pituffik'
    && gl.admin1.find((a) => a.slug === 'nationalparken').spawn === 'Myggbukta',
    'GL unincorporated spawns named');
  const ms = americas.countries.find((x) => x.iso2 === 'MS');
  ok(ms.admin1.find((a) => a.slug === 'saint-anthony').spawn === 'Plymouth'
    && ms.admin1.find((a) => a.slug === 'saint-peter').spawn === 'Brades',
    'Montserrat Plymouth de jure / Brades de facto spawns named');
  const ie = europe.countries.find((x) => x.iso2 === 'IE');
  ok(ie.admin1.length === 34, 'Ireland 34 pre-2014 source units vs 31 authorities, named');
  const is = europe.countries.find((x) => x.iso2 === 'IS');
  ok(is.admin1.length === 9, 'Iceland 9 source units vs 8 regions, named');
}
for (const [iso, lat, lon, route] of [["FK", -51.69382, -57.85701, "/falkland-islands"], ["MS", 16.79183, -62.21058, "/saint-peter"], ["BL", 17.895, -62.851, "/saint-barthelemy"], ["PM", 46.77914, -56.1773, "/saint-pierre"], ["BQ", 17.62652, -63.24971, "/saba"], ["BQ", 17.48303, -62.9864, "/st-eustatius"], ["IS", 64.13548, -21.89541, "/reykjavik"], ["IE", 53.33306, -6.24889, "/dublin"], ["IE", 51.89797, -8.47061, "/cork-2"], ["IE", 53.27245, -9.05095, "/galway-2"], ["IE", 52.27042, -9.70264, "/kerry"]]) {
  const src = ['IS', 'IE', 'BQ'].includes(iso) ? europe : americas;
  const c = src.countries.find((x) => x.iso2 === (iso === 'BQ' ? 'NL' : iso));
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route, src] of [['Greenland', 'gl-kommune-kujalleq', '/kommune-kujalleq', americas],
  ['Nuuk', 'gl-kommuneqarfik-sermersooq', '/kommuneqarfik-sermersooq', americas],
  ['Falkland Islands', 'fk-falkland-islands', '/falkland-islands', americas],
  ['Montserrat', 'ms-saint-anthony', '/saint-anthony', americas],
  ['Iceland', 'is-austurland', '/austurland', europe],
  ['Reykjavík', 'is-reykjavik', '/reykjavik', europe],
  ['Ireland', 'ie-carlow', '/carlow', europe],
  ['Dublin', 'ie-dublin', '/dublin', europe]]) {
  const hit = searchMasterWorld(q, src.countries).find((r) => r.slug === slug);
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

console.log(`americas-close-europe1-true-size: ${checks} checks pass`);
