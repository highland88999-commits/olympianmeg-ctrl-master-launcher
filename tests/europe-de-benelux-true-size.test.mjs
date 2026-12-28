// tests/europe-de-benelux-true-size.test.mjs —
// Master World Europe DE+Benelux 42 new units (Dec 28 2026):
// Germany 16 Laender, Netherlands 12 provinces (Caribbean
// special municipalities already built), Belgium 10 provinces
// + Brussels-Capital, Luxembourg 3 former districts (abolished
// 2015, 12 cantons today), admin1 as in europe layer,
// true-size Layers 0-10 + Airports + register; GeoNames ALL
// 103,733 places plotted, DE/NL English admin1 direct, BE
// region rows by province outline/nearest capital, LU canton
// rows mapped to district, capital row forced named, blank
// rows named; verified admin1 ISO/official + register scan
// (Brandenburg layer code BE vs ISO DE-BB, NL/BE blank codes,
// limburg-2/luxembourg-2 slug collisions, Grevenmacher seat
// outside outline spawn Mertert named); OSM per-unit bbox tile
// extracts deduped clipped; OurAirports outline containment
// wins, coastal overrides named; operating rail DE/NL/BE/LU
// national networks labelled, no modelled trains; flags
// honest per unit; ENTER from Master World; prior countries
// unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { BEA_TRUE_SIZE } from '../lib/antwerp/true-size.js';
import { BEB_TRUE_SIZE } from '../lib/brussels/true-size.js';
import { BEEF_TRUE_SIZE } from '../lib/east-flanders/true-size.js';
import { BEFB_TRUE_SIZE } from '../lib/flemish-brabant/true-size.js';
import { BEH_TRUE_SIZE } from '../lib/hainaut/true-size.js';
import { BEL_TRUE_SIZE } from '../lib/liege/true-size.js';
import { BEL2_TRUE_SIZE } from '../lib/limburg-2/true-size.js';
import { BEL22_TRUE_SIZE } from '../lib/luxembourg-2/true-size.js';
import { BEN_TRUE_SIZE } from '../lib/namur/true-size.js';
import { BEWB_TRUE_SIZE } from '../lib/walloon-brabant/true-size.js';
import { BEWF_TRUE_SIZE } from '../lib/west-flanders/true-size.js';
import { DEBW_TRUE_SIZE } from '../lib/baden-wurttemberg/true-size.js';
import { DEB_TRUE_SIZE } from '../lib/bayern/true-size.js';
import { DEB2_TRUE_SIZE } from '../lib/berlin/true-size.js';
import { DEB3_TRUE_SIZE } from '../lib/brandenburg/true-size.js';
import { DEB4_TRUE_SIZE } from '../lib/bremen/true-size.js';
import { DEH_TRUE_SIZE } from '../lib/hamburg/true-size.js';
import { DEH2_TRUE_SIZE } from '../lib/hessen/true-size.js';
import { DEMV_TRUE_SIZE } from '../lib/mecklenburg-vorpommern/true-size.js';
import { DEN_TRUE_SIZE } from '../lib/niedersachsen/true-size.js';
import { DENW_TRUE_SIZE } from '../lib/nordrhein-westfalen/true-size.js';
import { DERP_TRUE_SIZE } from '../lib/rheinland-pfalz/true-size.js';
import { DES_TRUE_SIZE } from '../lib/saarland/true-size.js';
import { DES2_TRUE_SIZE } from '../lib/sachsen/true-size.js';
import { DESA_TRUE_SIZE } from '../lib/sachsen-anhalt/true-size.js';
import { DESH_TRUE_SIZE } from '../lib/schleswig-holstein/true-size.js';
import { DET_TRUE_SIZE } from '../lib/thuringen/true-size.js';
import { LUD_TRUE_SIZE } from '../lib/diekirch/true-size.js';
import { LUG_TRUE_SIZE } from '../lib/grevenmacher/true-size.js';
import { LUL_TRUE_SIZE } from '../lib/luxembourg/true-size.js';
import { NLD_TRUE_SIZE } from '../lib/drenthe/true-size.js';
import { NLF_TRUE_SIZE } from '../lib/flevoland/true-size.js';
import { NLF2_TRUE_SIZE } from '../lib/friesland/true-size.js';
import { NLG_TRUE_SIZE } from '../lib/gelderland/true-size.js';
import { NLG2_TRUE_SIZE } from '../lib/groningen/true-size.js';
import { NLL_TRUE_SIZE } from '../lib/limburg/true-size.js';
import { NLNB_TRUE_SIZE } from '../lib/noord-brabant/true-size.js';
import { NLNH_TRUE_SIZE } from '../lib/noord-holland/true-size.js';
import { NLO_TRUE_SIZE } from '../lib/overijssel/true-size.js';
import { NLU_TRUE_SIZE } from '../lib/utrecht/true-size.js';
import { NLZ_TRUE_SIZE } from '../lib/zeeland/true-size.js';
import { NLZH_TRUE_SIZE } from '../lib/zuid-holland/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BEA_TRUE_SIZE, slug: 'antwerp', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Antwerp", spawn: "Antwerp", spawnElev: 20, flag: "/flags/europe/be-antwerp.png", registered: 1292, inside: 1260, farOutliers: 0, seats: 0, peak: [51.46035, 4.45797, 19], lake: [51.20989, 4.9868, "Duivelskuil label"], airport: "ANR", runway: 1510, airports: 6, stations: 8, railKm: 1774, routes: 146, spawnTol: 1, minRoadKm: 1585, streets: 30 },
  { D: BEB_TRUE_SIZE, slug: 'brussels', iso: 'BE', country: "Belgium", kind: "capital region", captype: "Capital", name: "Brussels", spawn: "Brussels", spawnElev: 13, flag: "/flags/europe/be-brussels.png", registered: 56, inside: 55, farOutliers: 0, seats: 0, peak: [50.7966, 4.4683, 15], lake: [50.82676, 4.43248, "Petit étang Mellaerts - Kleine Mellaertsvijver label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 922, routes: 302, spawnTol: 24, minRoadKm: 499, streets: 30 },
  { D: BEEF_TRUE_SIZE, slug: 'east-flanders', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "East Flanders", spawn: "Gent", spawnElev: 20, flag: "/flags/europe/be-east-flanders.png", registered: 2089, inside: 2049, farOutliers: 0, seats: 0, peak: [50.73959, 3.92423, 113], lake: [50.99468, 3.78892, "Rootput label"], airport: "EBUL", runway: 2980, airports: 2, stations: 8, railKm: 1481, routes: 194, spawnTol: 1, minRoadKm: 1789, streets: 30 },
  { D: BEFB_TRUE_SIZE, slug: 'flemish-brabant', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Flemish Brabant", spawn: "Leuven", spawnElev: 20, flag: "/flags/europe/be-flemish-brabant.png", registered: 1034, inside: 1030, farOutliers: 0, seats: 0, peak: [50.70438, 4.25723, 95], lake: [50.76466, 4.45713, "Molenvijver label"], airport: "BRU", runway: 3638, airports: 5, stations: 8, railKm: 879, routes: 363, spawnTol: 1, minRoadKm: 1372, streets: 30 },
  { D: BEH_TRUE_SIZE, slug: 'hainaut', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Hainaut", spawn: "Mons", spawnElev: 20, flag: "/flags/europe/be-hainaut.png", registered: 1729, inside: 1670, farOutliers: 0, seats: 0, peak: [50.39006, 4.53856, 199], lake: [50.17424, 4.06049, "Étang label"], airport: "CRL", runway: 3055, airports: 7, stations: 8, railKm: 1733, routes: 318, spawnTol: 1, minRoadKm: 2360, streets: 30 },
  { D: BEL_TRUE_SIZE, slug: 'liege', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Liège", spawn: "Liège", spawnElev: 20, flag: "/flags/europe/be-liege.png", registered: 1499, inside: 1444, farOutliers: 0, seats: 0, peak: [50.47053, 6.21364, 520], lake: [50.59, 5.98, "Lac de la Gileppe label"], airport: "LGG", runway: 3690, airports: 5, stations: 8, railKm: 1079, routes: 252, spawnTol: 1, minRoadKm: 2163, streets: 30 },
  { D: BEL2_TRUE_SIZE, slug: 'limburg-2', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Limburg", spawn: "Hasselt", spawnElev: 20, flag: "/flags/europe/be-limburg.png", registered: 961, inside: 931, farOutliers: 0, seats: 0, peak: [50.71276, 5.87793, 216], lake: [50.97624, 5.16302, "Kweekvijver label"], airport: "EBBL", runway: 3096, airports: 6, stations: 8, railKm: 466, routes: 151, spawnTol: 1, minRoadKm: 1421, streets: 30 },
  { D: BEL22_TRUE_SIZE, slug: 'luxembourg-2', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Luxembourg", spawn: "Arlon", spawnElev: 20, flag: null, registered: 1317, inside: 1277, farOutliers: 0, seats: 0, peak: [50.25, 5.75, 489], lake: [49.91, 5.85, "Lac de la Haute-Sûre label"], airport: "EBSU", runway: 2599, airports: 3, stations: 8, railKm: 685, routes: 392, spawnTol: 1, minRoadKm: 2464, streets: 29 },
  { D: BEN_TRUE_SIZE, slug: 'namur', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Namur", spawn: "Namur", spawnElev: 20, flag: "/flags/europe/be-namur.png", registered: 1092, inside: 1080, farOutliers: 0, seats: 0, peak: [49.95123, 4.8449, 379], lake: [50.13788, 4.73299, "Mare label"], airport: "EBFS", runway: 3385, airports: 5, stations: 8, railKm: 779, routes: 183, spawnTol: 1, minRoadKm: 1886, streets: 30 },
  { D: BEWB_TRUE_SIZE, slug: 'walloon-brabant', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "Walloon Brabant", spawn: "Wavre", spawnElev: 20, flag: "/flags/europe/be-walloon-brabant.png", registered: 551, inside: 466, farOutliers: 0, seats: 0, peak: [50.6398, 4.13645, 18], lake: [50.72957, 4.50021, "Le Grand Étang label"], airport: "EBBE", runway: 3074, airports: 2, stations: 8, railKm: 353, routes: 108, spawnTol: 1, minRoadKm: 706, streets: 29 },
  { D: BEWF_TRUE_SIZE, slug: 'west-flanders', iso: 'BE', country: "Belgium", kind: "province", captype: "Provincial capital", name: "West Flanders", spawn: "Brugge", spawnElev: 20, flag: "/flags/europe/be-west-flanders.png", registered: 1058, inside: 1042, farOutliers: 0, seats: 0, peak: [50.77901, 2.81298, 116], lake: [51.17378, 2.90508, "Kanaal Plassendale-Nieuwpoort label"], airport: "OST", runway: 3200, airports: 5, stations: 8, railKm: 1039, routes: 201, spawnTol: 1, minRoadKm: 1888, streets: 30 },
  { D: DEBW_TRUE_SIZE, slug: 'baden-wurttemberg', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Baden-Württemberg", spawn: "Stuttgart", spawnElev: 247, flag: "/flags/europe/de-baden-wurttemberg.png", registered: 8313, inside: 8217, farOutliers: 0, seats: 3, peak: [47.874, 8.004, 1120], lake: [47.63, 9.35, "Bodensee label"], airport: "STR", runway: 3345, airports: 8, stations: 8, railKm: 10412, routes: 1320, spawnTol: 1, minRoadKm: 15869, streets: 30 },
  { D: DEB_TRUE_SIZE, slug: 'bayern', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Bayern", spawn: "Munich", spawnElev: 519, flag: "/flags/europe/de-bayern.png", registered: 22334, inside: 22112, farOutliers: 0, seats: 6, peak: [47.421, 10.985, 2222], lake: [47.89, 12.47, "Chiemsee label"], airport: "MUC", runway: 4000, airports: 8, stations: 8, railKm: 14514, routes: 1358, spawnTol: 1, minRoadKm: 24425, streets: 30 },
  { D: DEB2_TRUE_SIZE, slug: 'berlin', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Berlin", spawn: "Berlin", spawnElev: 74, flag: "/flags/europe/de-berlin.png", registered: 204, inside: 193, farOutliers: 0, seats: 0, peak: [52.45951, 13.1434, 92], lake: [52.6206, 13.50536, "Bogensee label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 2568, routes: 841, spawnTol: 1, minRoadKm: 1801, streets: 30 },
  { D: DEB3_TRUE_SIZE, slug: 'brandenburg', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Brandenburg", spawn: "Potsdam", spawnElev: 20, flag: "/flags/europe/de-brandenburg.png", registered: 4271, inside: 4229, farOutliers: 0, seats: 0, peak: [51.36111, 13.71466, 159], lake: [53.72, 11.45, "Schweriner See label"], airport: "BER", runway: 4000, airports: 8, stations: 8, railKm: 8579, routes: 719, spawnTol: 1, minRoadKm: 9410, streets: 30 },
  { D: DEB4_TRUE_SIZE, slug: 'bremen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Bremen", spawn: "Bremen", spawnElev: 11, flag: "/flags/europe/de-bremen.png", registered: 109, inside: 97, farOutliers: 0, seats: 0, peak: [53.58585, 8.60979, 9], lake: [53.13366, 8.83524, "Semkenfahrt label"], airport: "BRE", runway: 2634, airports: 1, stations: 4, railKm: 1013, routes: 294, spawnTol: 1, minRoadKm: 593, streets: 30 },
  { D: DEH_TRUE_SIZE, slug: 'hamburg', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Hamburg", spawn: "Hamburg", spawnElev: 6, flag: "/flags/europe/de-hamburg.png", registered: 223, inside: 206, farOutliers: 1, seats: 0, peak: [53.4363, 10.29865, 13], lake: [53.47816, 10.08116, "Brack label"], airport: "HAM", runway: 3666, airports: 4, stations: 8, railKm: 1602, routes: 692, spawnTol: 10, minRoadKm: 1340, streets: 30 },
  { D: DEH2_TRUE_SIZE, slug: 'hessen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Hessen", spawn: "Wiesbaden", spawnElev: 20, flag: "/flags/europe/de-hessen.png", registered: 3420, inside: 3376, farOutliers: 0, seats: 3, peak: [50.498, 9.937, 712], lake: [50.69857, 8.88619, "Silbersee label"], airport: "FRA", runway: 4000, airports: 8, stations: 8, railKm: 7265, routes: 891, spawnTol: 1, minRoadKm: 11452, streets: 30 },
  { D: DEMV_TRUE_SIZE, slug: 'mecklenburg-vorpommern', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Mecklenburg-Vorpommern", spawn: "Schwerin", spawnElev: 20, flag: "/flags/europe/de-mecklenburg-vorpommern.png", registered: 4808, inside: 4628, farOutliers: 0, seats: 0, peak: [53.48666, 13.60916, 134], lake: [53.42, 12.72, "Müritz label"], airport: "RLG", runway: 2500, airports: 8, stations: 8, railKm: 3972, routes: 235, spawnTol: 1, minRoadKm: 6084, streets: 30 },
  { D: DEN_TRUE_SIZE, slug: 'niedersachsen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Niedersachsen", spawn: "Hannover", spawnElev: 20, flag: "/flags/europe/de-niedersachsen.png", registered: 9505, inside: 9333, farOutliers: 0, seats: 0, peak: [51.755, 10.518, 728], lake: [52.47, 9.38, "Steinhuder Meer label"], airport: "HAJ", runway: 3790, airports: 8, stations: 8, railKm: 11919, routes: 1167, spawnTol: 1, minRoadKm: 16308, streets: 30 },
  { D: DENW_TRUE_SIZE, slug: 'nordrhein-westfalen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Nordrhein-Westfalen", spawn: "Düsseldorf", spawnElev: 20, flag: "/flags/europe/de-nordrhein-westfalen.png", registered: 9343, inside: 9265, farOutliers: 2, seats: 4, peak: [51.277, 8.557, 632], lake: [50.8676, 6.68941, "Entenweiher label"], airport: "CGN", runway: 3815, airports: 8, stations: 8, railKm: 18052, routes: 1646, spawnTol: 1, minRoadKm: 22165, streets: 30 },
  { D: DERP_TRUE_SIZE, slug: 'rheinland-pfalz', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Rheinland-Pfalz", spawn: "Mainz", spawnElev: 20, flag: "/flags/europe/de-rheinland-pfalz.png", registered: 4054, inside: 3998, farOutliers: 0, seats: 0, peak: [49.728, 7.089, 612], lake: [49.85584, 8.08549, "Silbersee label"], airport: "HHN", runway: 3800, airports: 8, stations: 8, railKm: 5146, routes: 800, spawnTol: 1, minRoadKm: 11236, streets: 30 },
  { D: DES_TRUE_SIZE, slug: 'saarland', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Saarland", spawn: "Saarbrücken", spawnElev: 20, flag: "/flags/europe/de-saarland.png", registered: 552, inside: 539, farOutliers: 0, seats: 0, peak: [49.52532, 6.50421, 521], lake: [49.39329, 6.95522, "Fischweiher label"], airport: "SCN", runway: 2000, airports: 6, stations: 8, railKm: 1328, routes: 211, spawnTol: 1, minRoadKm: 1735, streets: 30 },
  { D: DES2_TRUE_SIZE, slug: 'sachsen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Sachsen", spawn: "Dresden", spawnElev: 20, flag: "/flags/europe/de-sachsen.png", registered: 4885, inside: 4730, farOutliers: 0, seats: 0, peak: [50.428, 12.954, 911], lake: [51.5, 14.02, "Senftenberger See label"], airport: "LEJ", runway: 3600, airports: 8, stations: 8, railKm: 8701, routes: 705, spawnTol: 1, minRoadKm: 7989, streets: 30 },
  { D: DESA_TRUE_SIZE, slug: 'sachsen-anhalt', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Sachsen-Anhalt", spawn: "Magdeburg", spawnElev: 20, flag: "/flags/europe/de-sachsen-anhalt.png", registered: 3182, inside: 3114, farOutliers: 0, seats: 0, peak: [51.8, 10.617, 856], lake: [51.69687, 11.65575, "Bruchsee label"], airport: "EDUZ", runway: 766, airports: 8, stations: 8, railKm: 7825, routes: 460, spawnTol: 1, minRoadKm: 6733, streets: 30 },
  { D: DESH_TRUE_SIZE, slug: 'schleswig-holstein', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Schleswig-Holstein", spawn: "Kiel", spawnElev: 20, flag: "/flags/europe/de-schleswig-holstein.png", registered: 4192, inside: 3944, farOutliers: 0, seats: 0, peak: [54.211, 10.725, 126], lake: [54.14, 10.43, "Plöner See label"], airport: "GWT", runway: 2120, airports: 8, stations: 8, railKm: 2954, routes: 541, spawnTol: 1, minRoadKm: 6250, streets: 30 },
  { D: DET_TRUE_SIZE, slug: 'thuringen', iso: 'DE', country: "Germany", kind: "state", captype: "State capital", name: "Thüringen", spawn: "Erfurt", spawnElev: 20, flag: "/flags/europe/de-thuringen.png", registered: 3162, inside: 3053, farOutliers: 0, seats: 0, peak: [50.57914, 10.66466, 737], lake: [50.84397, 11.14845, "Seerosenteich label"], airport: "ERF", runway: 2600, airports: 8, stations: 8, railKm: 4450, routes: 491, spawnTol: 1, minRoadKm: 6109, streets: 30 },
  { D: LUD_TRUE_SIZE, slug: 'diekirch', iso: 'LU', country: "Luxembourg", kind: "former district", captype: "District seat", name: "Diekirch", spawn: "Diekirch", spawnElev: 200, flag: "/flags/europe/lu-diekirch.png", registered: 305, inside: 281, farOutliers: 0, seats: 4, peak: [50.155, 6.02, 420], lake: [49.91, 5.85, "Lac de la Haute-Sûre label"], airport: "ELUS", runway: 800, airports: 2, stations: 5, railKm: 106, routes: 223, spawnTol: 1, minRoadKm: 1027, streets: 30 },
  { D: LUG_TRUE_SIZE, slug: 'grevenmacher', iso: 'LU', country: "Luxembourg", kind: "former district", captype: "District seat", name: "Grevenmacher", spawn: "Mertert", spawnElev: 200, flag: null, registered: 132, inside: 101, farOutliers: 0, seats: 3, peak: [49.56416, 6.2493, 300], lake: [49.83971, 6.28182, "Ale Weier label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 52, routes: 92, spawnTol: 1, minRoadKm: 489, streets: 30 },
  { D: LUL_TRUE_SIZE, slug: 'luxembourg', iso: 'LU', country: "Luxembourg", kind: "former district", captype: "District seat", name: "Luxembourg", spawn: "Luxembourg", spawnElev: 300, flag: null, registered: 255, inside: 254, farOutliers: 0, seats: 3, peak: [49.4487, 5.9696, 338], lake: [49.91, 5.85, "Lac de la Haute-Sûre label"], airport: "LUX", runway: 4000, airports: 1, stations: 8, railKm: 734, routes: 283, spawnTol: 1, minRoadKm: 1261, streets: 30 },
  { D: NLD_TRUE_SIZE, slug: 'drenthe', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Drenthe", spawn: "Assen", spawnElev: 20, flag: "/flags/europe/nl-drenthe.png", registered: 442, inside: 310, farOutliers: 0, seats: 0, peak: [52.741, 6.51334, 22], lake: [52.85674, 6.71859, "Meeuwenveen label"], airport: "GRQ", runway: 2500, airports: 2, stations: 8, railKm: 135, routes: 112, spawnTol: 1, minRoadKm: 796, streets: 30 },
  { D: NLF_TRUE_SIZE, slug: 'flevoland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Flevoland", spawn: "Lelystad", spawnElev: 2, flag: "/flags/europe/nl-flevoland.png", registered: 33, inside: 30, farOutliers: 0, seats: 0, peak: [52.60573, 5.94477, 9], lake: [52.75, 5.4, "IJsselmeer label"], airport: "LEY", runway: 2700, airports: 3, stations: 4, railKm: 178, routes: 132, spawnTol: 3, minRoadKm: 986, streets: 30 },
  { D: NLF2_TRUE_SIZE, slug: 'friesland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Friesland", spawn: "Leeuwarden", spawnElev: 20, flag: "/flags/europe/nl-friesland.png", registered: 785, inside: 712, farOutliers: 0, seats: 6, peak: [53.29592, 5.05683, 16], lake: [52.95, 5.35, "IJsselmeer label"], airport: "LWR", runway: 2452, airports: 3, stations: 8, railKm: 218, routes: 272, spawnTol: 1, minRoadKm: 1263, streets: 30 },
  { D: NLG_TRUE_SIZE, slug: 'gelderland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Gelderland", spawn: "Arnhem", spawnElev: 20, flag: "/flags/europe/nl-gelderland.png", registered: 952, inside: 803, farOutliers: 0, seats: 0, peak: [52.25478, 6.14563, 38], lake: [51.94958, 6.16097, "Gat van Roelofs label"], airport: "EHDL", runway: 1046, airports: 4, stations: 8, railKm: 1052, routes: 406, spawnTol: 1, minRoadKm: 2459, streets: 30 },
  { D: NLG2_TRUE_SIZE, slug: 'groningen', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Groningen", spawn: "Groningen", spawnElev: 20, flag: "/flags/europe/nl-groningen.png", registered: 620, inside: 547, farOutliers: 0, seats: 1, peak: [53.35454, 6.73876, 11], lake: [53.22095, 6.28956, "Grootegaster Tocht label"], airport: "NL-0036", runway: 1114, airports: 3, stations: 8, railKm: 346, routes: 175, spawnTol: 1, minRoadKm: 934, streets: 30 },
  { D: NLL_TRUE_SIZE, slug: 'limburg', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Limburg", spawn: "Maastricht", spawnElev: 20, flag: "/flags/europe/nl-limburg.png", registered: 882, inside: 793, farOutliers: 0, seats: 1, peak: [51.1735, 6.03619, 242], lake: [51.28121, 5.91397, "Visvijver label"], airport: "MST", runway: 2750, airports: 1, stations: 8, railKm: 632, routes: 312, spawnTol: 1, minRoadKm: 1310, streets: 30 },
  { D: NLNB_TRUE_SIZE, slug: 'noord-brabant', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Noord-Brabant", spawn: "'s-Hertogenbosch", spawnElev: 20, flag: "/flags/europe/nl-noord-brabant.png", registered: 1606, inside: 1551, farOutliers: 0, seats: 2, peak: [51.45042, 5.57514, 21], lake: [51.50567, 4.62456, "Lelievijver label"], airport: "EIN", runway: 3000, airports: 7, stations: 8, railKm: 1002, routes: 602, spawnTol: 1, minRoadKm: 2858, streets: 30 },
  { D: NLNH_TRUE_SIZE, slug: 'noord-holland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Noord-Holland", spawn: "Haarlem", spawnElev: 5, flag: "/flags/europe/nl-noord-holland.png", registered: 631, inside: 579, farOutliers: 0, seats: 4, peak: [52.7451, 4.68389, 19], lake: [52.75, 5.2, "IJsselmeer label"], airport: "AMS", runway: 3800, airports: 7, stations: 8, railKm: 1419, routes: 359, spawnTol: 1, minRoadKm: 1984, streets: 30 },
  { D: NLO_TRUE_SIZE, slug: 'overijssel', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Overijssel", spawn: "Zwolle", spawnElev: 20, flag: "/flags/europe/nl-overijssel.png", registered: 534, inside: 469, farOutliers: 0, seats: 2, peak: [52.32336, 6.95585, 30], lake: [52.79929, 5.98669, "Kanaal Steenwijk-Ossenzijl label"], airport: "ENS", runway: 2406, airports: 2, stations: 8, railKm: 544, routes: 253, spawnTol: 1, minRoadKm: 1395, streets: 30 },
  { D: NLU_TRUE_SIZE, slug: 'utrecht', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Utrecht", spawn: "Utrecht", spawnElev: 20, flag: "/flags/europe/nl-utrecht.png", registered: 339, inside: 266, farOutliers: 0, seats: 0, peak: [51.99749, 5.52902, 24], lake: [52.2, 5.08, "Loosdrechtse Plassen label"], airport: "NL-0050", runway: 998, airports: 2, stations: 8, railKm: 699, routes: 283, spawnTol: 1, minRoadKm: 1154, streets: 30 },
  { D: NLZ_TRUE_SIZE, slug: 'zeeland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Zeeland", spawn: "Middelburg", spawnElev: 5, flag: "/flags/europe/nl-zeeland.png", registered: 379, inside: 361, farOutliers: 1, seats: 0, peak: [51.83093, 3.83476, 18], lake: [51.55, 3.75, "Veerse Meer label"], airport: "EHMZ", runway: 1000, airports: 3, stations: 8, railKm: 300, routes: 189, spawnTol: 1, minRoadKm: 854, streets: 30 },
  { D: NLZH_TRUE_SIZE, slug: 'zuid-holland', iso: 'NL', country: "Netherlands", kind: "province", captype: "Provincial capital", name: "Zuid-Holland", spawn: "The Hague", spawnElev: 5, flag: "/flags/europe/nl-zuid-holland.png", registered: 603, inside: 539, farOutliers: 0, seats: 0, peak: [52.14095, 4.83374, 13], lake: [51.91276, 4.65313, "Eendenkooi label"], airport: "RTM", runway: 2200, airports: 2, stations: 8, railKm: 1989, routes: 504, spawnTol: 1, minRoadKm: 2370, streets: 30 },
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || [].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || [].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['antwerp', 'baden-wurttemberg', 'bayern', 'berlin', 'brandenburg', 'bremen', 'brussels', 'diekirch', 'drenthe', 'east-flanders', 'flemish-brabant', 'flevoland', 'friesland', 'gelderland', 'grevenmacher', 'groningen', 'hainaut', 'hamburg', 'hessen', 'liege', 'limburg', 'limburg-2', 'luxembourg', 'luxembourg-2', 'mecklenburg-vorpommern', 'namur', 'niedersachsen', 'noord-brabant', 'noord-holland', 'nordrhein-westfalen', 'overijssel', 'rheinland-pfalz', 'saarland', 'sachsen', 'sachsen-anhalt', 'schleswig-holstein', 'thuringen', 'utrecht', 'walloon-brabant', 'west-flanders', 'zeeland', 'zuid-holland'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Europe DE/NL/BE/LU europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["DE", 16, 82557, 16], ["NL", 15, 7925, 15], ["BE", 11, 12678, 10], ["LU", 3, 692, 1]]) {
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
  ['IM', 1], ['JE', 1], ['GG', 1], ['GI', 1]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const de = europe.countries.find((x) => x.iso2 === 'DE');
  ok(de.admin1.length === 16, 'Germany 16 Laender exact');
  ok(de.admin1.find((a) => a.slug === 'berlin').spawn === 'Berlin',
    'Berlin spawn Berlin');
  ok(de.admin1.find((a) => a.slug === 'bayern').spawn === 'Munich',
    'Bayern spawn Munich register name');
  const nl = europe.countries.find((x) => x.iso2 === 'NL');
  ok(nl.admin1.length === 15, 'Netherlands 12 provinces + 3 Caribbean special municipalities');
  ok(nl.admin1.find((a) => a.slug === 'bonaire').route === '/bonaire',
    'Bonaire already built, ENTER untouched');
  ok(nl.admin1.find((a) => a.slug === 'noord-holland').spawn === 'Haarlem',
    'Noord-Holland spawn Haarlem provincial capital, Amsterdam in register');
  ok(nl.admin1.find((a) => a.slug === 'limburg').route === '/limburg',
    'Netherlands Limburg keeps slug');
  const be = europe.countries.find((x) => x.iso2 === 'BE');
  ok(be.admin1.length === 11, 'Belgium 10 provinces + Brussels-Capital exact');
  ok(be.admin1.find((a) => a.slug === 'limburg').route === '/limburg-2',
    'Belgium Limburg route limburg-2 slug collision named');
  ok(be.admin1.find((a) => a.slug === 'luxembourg').route === '/luxembourg-2',
    'Belgium Luxembourg province route luxembourg-2 slug collision named');
  ok(be.admin1.find((a) => a.slug === 'brussels').spawn === 'Brussels',
    'Brussels-Capital spawn Brussels');
  const lu = europe.countries.find((x) => x.iso2 === 'LU');
  ok(lu.admin1.length === 3, 'Luxembourg 3 former districts, 12 cantons today named');
  ok(lu.admin1.find((a) => a.slug === 'luxembourg').route === '/luxembourg'
    && lu.admin1.find((a) => a.slug === 'luxembourg').spawn === 'Luxembourg',
    'Luxembourg capital district keeps slug, spawn Luxembourg');
  ok(lu.admin1.find((a) => a.slug === 'grevenmacher').spawn === 'Mertert',
    'Grevenmacher seat outside simplified outline, spawn Mertert named');
}
for (const [iso, lat, lon, route] of [["DE", 52.52437, 13.41053, "/berlin"], ["DE", 48.13743, 11.57549, "/bayern"], ["DE", 53.55073, 9.99302, "/hamburg"], ["DE", 51.22319, 6.77927, "/nordrhein-westfalen"], ["NL", 52.38084, 4.63683, "/noord-holland"], ["NL", 52.07667, 4.29861, "/zuid-holland"], ["NL", 52.09083, 5.12222, "/utrecht"], ["NL", 50.84833, 5.68889, "/limburg"], ["BE", 50.85045, 4.34878, "/brussels"], ["BE", 51.22047, 4.40026, "/antwerp"], ["BE", 50.63373, 5.56749, "/liege"], ["LU", 49.60982, 6.13268, "/luxembourg"], ["LU", 49.86687, 6.15451, "/diekirch"], ["DE", 54.32133, 10.13489, "/schleswig-holstein"], ["NL", 51.5, 3.61389, "/zeeland"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Germany', 'de-baden-wurttemberg', '/baden-wurttemberg'],
  ['Berlin', 'de-berlin', '/berlin'],
  ['Munich', 'de-bayern', '/bayern'],
  ['Netherlands', 'nl-drenthe', '/drenthe'],
  ['Amsterdam', 'nl-noord-holland', '/noord-holland'],
  ['Belgium', 'be-antwerp', '/antwerp'],
  ['Brussels', 'be-brussels', '/brussels'],
  ['Luxembourg', 'lu-luxembourg', '/luxembourg']]) {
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

console.log(`europe-de-benelux-true-size: ${checks} checks pass`);
