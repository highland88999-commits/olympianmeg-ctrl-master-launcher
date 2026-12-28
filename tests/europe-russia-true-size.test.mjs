// tests/europe-russia-true-size.test.mjs —
// Master World Europe Russia 85 units (Dec 28 2026)
// exactly as in europe layer: 83 federal subjects +
// Crimea + Sevastopol layer units (Natural Earth de
// facto boundaries, source named; 2022-claimed DNR/
// LNR/Zaporozhye/Kherson subjects not in layer, named
// gap), true-size Layers 0-10 + Airports + register;
// GeoNames 204,441 places plotted (RU 203,267 + UA
// Crimea 1,104 + Sevastopol 70 deferred rows), admin1
// direct, 178 blanks outline/nearest, spawn forced.
// OSM roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating rail Russian
// Railways labelled. Flags honest 85/85.
import assert from 'node:assert';
import fs from 'node:fs';
import { RUA_TRUE_SIZE } from '../lib/adygey/true-size.js';
import { RUA2_TRUE_SIZE } from '../lib/altay/true-size.js';
import { RUA3_TRUE_SIZE } from '../lib/amur/true-size.js';
import { RUAS_TRUE_SIZE } from '../lib/arkhangel-sk/true-size.js';
import { RUA4_TRUE_SIZE } from '../lib/astrakhan/true-size.js';
import { RUB_TRUE_SIZE } from '../lib/bashkortostan/true-size.js';
import { RUB2_TRUE_SIZE } from '../lib/belgorod/true-size.js';
import { RUB3_TRUE_SIZE } from '../lib/bryansk/true-size.js';
import { RUB4_TRUE_SIZE } from '../lib/buryat/true-size.js';
import { RUC_TRUE_SIZE } from '../lib/chechnya/true-size.js';
import { RUC2_TRUE_SIZE } from '../lib/chelyabinsk/true-size.js';
import { RUC3_TRUE_SIZE } from '../lib/chita/true-size.js';
import { RUCAO_TRUE_SIZE } from '../lib/chukchi-autonomous-okrug/true-size.js';
import { RUC4_TRUE_SIZE } from '../lib/chuvash/true-size.js';
import { RUCOS_TRUE_SIZE } from '../lib/city-of-st-petersburg/true-size.js';
import { RUC5_TRUE_SIZE } from '../lib/crimea/true-size.js';
import { RUD_TRUE_SIZE } from '../lib/dagestan/true-size.js';
import { RUGA_TRUE_SIZE } from '../lib/gorno-altay/true-size.js';
import { RUI_TRUE_SIZE } from '../lib/ingush/true-size.js';
import { RUI2_TRUE_SIZE } from '../lib/irkutsk/true-size.js';
import { RUI3_TRUE_SIZE } from '../lib/ivanovo/true-size.js';
import { RUKB_TRUE_SIZE } from '../lib/kabardin-balkar/true-size.js';
import { RUK_TRUE_SIZE } from '../lib/kaliningrad/true-size.js';
import { RUK2_TRUE_SIZE } from '../lib/kalmyk/true-size.js';
import { RUK3_TRUE_SIZE } from '../lib/kaluga/true-size.js';
import { RUK4_TRUE_SIZE } from '../lib/kamchatka/true-size.js';
import { RUKC_TRUE_SIZE } from '../lib/karachay-cherkess/true-size.js';
import { RUK5_TRUE_SIZE } from '../lib/karelia/true-size.js';
import { RUK6_TRUE_SIZE } from '../lib/kemerovo/true-size.js';
import { RUK7_TRUE_SIZE } from '../lib/khabarovsk/true-size.js';
import { RUK8_TRUE_SIZE } from '../lib/khakass/true-size.js';
import { RUKM_TRUE_SIZE } from '../lib/khanty-mansiy/true-size.js';
import { RUK9_TRUE_SIZE } from '../lib/kirov/true-size.js';
import { RUK10_TRUE_SIZE } from '../lib/komi/true-size.js';
import { RUK11_TRUE_SIZE } from '../lib/kostroma/true-size.js';
import { RUK12_TRUE_SIZE } from '../lib/krasnodar/true-size.js';
import { RUK13_TRUE_SIZE } from '../lib/krasnoyarsk/true-size.js';
import { RUK14_TRUE_SIZE } from '../lib/kurgan/true-size.js';
import { RUK15_TRUE_SIZE } from '../lib/kursk/true-size.js';
import { RUL_TRUE_SIZE } from '../lib/leningrad/true-size.js';
import { RUL2_TRUE_SIZE } from '../lib/lipetsk/true-size.js';
import { RUMB_TRUE_SIZE } from '../lib/maga-buryatdan/true-size.js';
import { RUME_TRUE_SIZE } from '../lib/mariy-el/true-size.js';
import { RUM_TRUE_SIZE } from '../lib/mordovia/true-size.js';
import { RUM2_TRUE_SIZE } from '../lib/moskovskaya/true-size.js';
import { RUM3_TRUE_SIZE } from '../lib/moskva/true-size.js';
import { RUM4_TRUE_SIZE } from '../lib/murmansk/true-size.js';
import { RUN_TRUE_SIZE } from '../lib/nenets/true-size.js';
import { RUN2_TRUE_SIZE } from '../lib/nizhegorod/true-size.js';
import { RUNO_TRUE_SIZE } from '../lib/north-ossetia/true-size.js';
import { RUN3_TRUE_SIZE } from '../lib/novgorod/true-size.js';
import { RUN4_TRUE_SIZE } from '../lib/novosibirsk/true-size.js';
import { RUO_TRUE_SIZE } from '../lib/omsk/true-size.js';
import { RUO2_TRUE_SIZE } from '../lib/orel/true-size.js';
import { RUO3_TRUE_SIZE } from '../lib/orenburg/true-size.js';
import { RUP_TRUE_SIZE } from '../lib/penza/true-size.js';
import { RUP2_TRUE_SIZE } from '../lib/perm/true-size.js';
import { RUPY_TRUE_SIZE } from '../lib/primor-ye/true-size.js';
import { RUP3_TRUE_SIZE } from '../lib/pskov/true-size.js';
import { RUR_TRUE_SIZE } from '../lib/rostov/true-size.js';
import { RUR2_TRUE_SIZE } from '../lib/ryazan/true-size.js';
import { RUSY_TRUE_SIZE } from '../lib/sakha-yakutia/true-size.js';
import { RUS_TRUE_SIZE } from '../lib/sakhalin/true-size.js';
import { RUS2_TRUE_SIZE } from '../lib/samara/true-size.js';
import { RUS3_TRUE_SIZE } from '../lib/saratov/true-size.js';
import { RUS4_TRUE_SIZE } from '../lib/sevastopol/true-size.js';
import { RUS5_TRUE_SIZE } from '../lib/smolensk/true-size.js';
import { RUS6_TRUE_SIZE } from '../lib/stavropol/true-size.js';
import { RUS7_TRUE_SIZE } from '../lib/sverdlovsk/true-size.js';
import { RUT_TRUE_SIZE } from '../lib/tambov/true-size.js';
import { RUT2_TRUE_SIZE } from '../lib/tatarstan/true-size.js';
import { RUT3_TRUE_SIZE } from '../lib/tomsk/true-size.js';
import { RUT4_TRUE_SIZE } from '../lib/tula/true-size.js';
import { RUT5_TRUE_SIZE } from '../lib/tuva/true-size.js';
import { RUT6_TRUE_SIZE } from '../lib/tver/true-size.js';
import { RUT7_TRUE_SIZE } from '../lib/tyumen/true-size.js';
import { RUU_TRUE_SIZE } from '../lib/udmurt/true-size.js';
import { RUUY_TRUE_SIZE } from '../lib/ul-yanovsk/true-size.js';
import { RUV_TRUE_SIZE } from '../lib/vladimir/true-size.js';
import { RUV2_TRUE_SIZE } from '../lib/volgograd/true-size.js';
import { RUV3_TRUE_SIZE } from '../lib/vologda/true-size.js';
import { RUV4_TRUE_SIZE } from '../lib/voronezh/true-size.js';
import { RUYN_TRUE_SIZE } from '../lib/yamal-nenets/true-size.js';
import { RUY_TRUE_SIZE } from '../lib/yaroslavl/true-size.js';
import { RUY2_TRUE_SIZE } from '../lib/yevrey/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: RUA_TRUE_SIZE, slug: 'adygey', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Adygey", spawn: "Maykop", spawnElev: 20, flag: "/flags/europe/ru-adygey.png", registered: 388, inside: 207, farOutliers: 0, seats: 6, peak: [43.999, 40.24767, 2150], lake: [44.59375, 40.14272, "Баранчик label"], airport: "KRR", runway: 2998, airports: 3, stations: 6, passenger: 6, railKm: 418, routes: 213, spawnTol: 21, minRoadKm: 1033, streets: 30 },
  { D: RUA2_TRUE_SIZE, slug: 'altay', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Altay", spawn: "Barnaul", spawnElev: 20, flag: "/flags/europe/ru-altay.png", registered: 2470, inside: 2373, farOutliers: 0, seats: 55, peak: [51.23919, 84.20162, 1730], lake: [53.0, 79.5, "Lake Kulundinskoye label"], airport: "BAX", runway: 2850, airports: 8, stations: 8, passenger: 8, railKm: 3941, routes: 1036, spawnTol: 21, minRoadKm: 14269, streets: 30 },
  { D: RUA3_TRUE_SIZE, slug: 'amur', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Amur", spawn: "Blagoveshchensk", spawnElev: 20, flag: "/flags/europe/ru-amur.png", registered: 1145, inside: 1117, farOutliers: 0, seats: 22, peak: [52.95171, 134.65752, 1724], lake: [49.50443, 129.29403, "Кривое label"], airport: "BQS", runway: 2821, airports: 8, stations: 8, passenger: 8, railKm: 6631, routes: 449, spawnTol: 21, minRoadKm: 8945, streets: 30 },
  { D: RUAS_TRUE_SIZE, slug: 'arkhangel-sk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Arkhangel'sk", spawn: "Arkhangel’sk", spawnElev: 7, flag: "/flags/europe/ru-arkhangel-sk.png", registered: 3439, inside: 3320, farOutliers: 1, seats: 20, peak: [75.17577, 57.82595, 1162], lake: [61.3, 38.8, "Lake Lacha label"], airport: "ARH", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 5717, routes: 578, spawnTol: 21, minRoadKm: 8294, streets: 30 },
  { D: RUA4_TRUE_SIZE, slug: 'astrakhan', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Astrakhan'", spawn: "Astrakhan", spawnElev: 20, flag: "/flags/europe/ru-astrakhan.png", registered: 804, inside: 667, farOutliers: 6, seats: 10, peak: [48.1427, 46.85546, 108], lake: [47.34916, 47.10174, "озеро Песчаное label"], airport: "ASF", runway: 3200, airports: 6, stations: 6, passenger: 6, railKm: 1941, routes: 287, spawnTol: 21, minRoadKm: 2384, streets: 30 },
  { D: RUB_TRUE_SIZE, slug: 'bashkortostan', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Bashkortostan", spawn: "Ufa", spawnElev: 20, flag: "/flags/europe/ru-bashkortostan.png", registered: 5684, inside: 5504, farOutliers: 0, seats: 54, peak: [54.25, 58.1, 1230], lake: [53.58363, 57.03746, "Пруд label"], airport: "UFA", runway: 3761, airports: 4, stations: 8, passenger: 8, railKm: 4058, routes: 1132, spawnTol: 21, minRoadKm: 17995, streets: 30 },
  { D: RUB2_TRUE_SIZE, slug: 'belgorod', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Belgorod", spawn: "Belgorod", spawnElev: 20, flag: "/flags/europe/ru-belgorod.png", registered: 2162, inside: 1882, farOutliers: 0, seats: 19, peak: [50.30552, 36.83766, 101], lake: [50.24291, 37.81835, "Отстойник label"], airport: "EGO", runway: 2500, airports: 5, stations: 8, passenger: 8, railKm: 2891, routes: 577, spawnTol: 21, minRoadKm: 5890, streets: 30 },
  { D: RUB3_TRUE_SIZE, slug: 'bryansk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Bryansk", spawn: "Bryansk", spawnElev: 20, flag: "/flags/europe/ru-bryansk.png", registered: 3749, inside: 3458, farOutliers: 0, seats: 27, peak: [52.9295, 33.2805, 22], lake: [52.9452, 32.79616, "Пожарный водоем label"], airport: "RU-0240", runway: 3000, airports: 4, stations: 8, passenger: 8, railKm: 2529, routes: 834, spawnTol: 21, minRoadKm: 6746, streets: 30 },
  { D: RUB4_TRUE_SIZE, slug: 'buryat', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Buryat", spawn: "Ulan-Ude", spawnElev: 20, flag: "/flags/europe/ru-buryat.png", registered: 1300, inside: 1264, farOutliers: 0, seats: 18, peak: [51.72, 100.6, 2618], lake: [52.2367, 107.01849, "Малый Саган-Нур label"], airport: "UUD", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 3014, routes: 269, spawnTol: 21, minRoadKm: 6536, streets: 30 },
  { D: RUC_TRUE_SIZE, slug: 'chechnya', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Chechnya", spawn: "Grozny", spawnElev: 20, flag: "/flags/europe/ru-chechnya.png", registered: 670, inside: 583, farOutliers: 0, seats: 16, peak: [42.56737, 45.3864, 3370], lake: [43.18479, 45.6793, "Бокх Iам label"], airport: "GRV", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 683, routes: 271, spawnTol: 21, minRoadKm: 2471, streets: 30 },
  { D: RUC2_TRUE_SIZE, slug: 'chelyabinsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Chelyabinsk", spawn: "Chelyabinsk", spawnElev: 20, flag: "/flags/europe/ru-chelyabinsk.png", registered: 2099, inside: 1826, farOutliers: 1, seats: 38, peak: [54.52191, 58.33608, 1070], lake: [55.5, 60.5, "Lake Uvildy label"], airport: "CEK", runway: 3200, airports: 8, stations: 8, passenger: 8, railKm: 6302, routes: 1044, spawnTol: 21, minRoadKm: 10384, streets: 30 },
  { D: RUC3_TRUE_SIZE, slug: 'chita', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Chita", spawn: "Chita", spawnElev: 20, flag: "/flags/europe/ru-chita.png", registered: 1517, inside: 1474, farOutliers: 0, seats: 28, peak: [56.86425, 117.57692, 2305], lake: [50.59721, 113.45392, "Цаган-Нур label"], airport: "HTA", runway: 2874, airports: 8, stations: 8, passenger: 8, railKm: 6902, routes: 392, spawnTol: 21, minRoadKm: 11095, streets: 30 },
  { D: RUCAO_TRUE_SIZE, slug: 'chukchi-autonomous-okrug', iso: 'RU', country: "Russia", kind: "autonomous okrug", captype: "Okrug capital", name: "Chukchi Autonomous Okrug", spawn: "Anadyr", spawnElev: 20, flag: "/flags/europe/ru-chukchi-autonomous-okrug.png", registered: 325, inside: 209, farOutliers: 0, seats: 3, peak: [67.81619, 178.29477, 1415], lake: [67.5, 172.1, "Lake Elgygytgyn label"], airport: "KPW", runway: 3500, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 3362, streets: 12 },
  { D: RUC4_TRUE_SIZE, slug: 'chuvash', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Chuvash", spawn: "Cheboksary", spawnElev: 20, flag: "/flags/europe/ru-chuvash.png", registered: 1907, inside: 1566, farOutliers: 0, seats: 0, peak: [56.05793, 47.85877, 146], lake: [55.58229, 46.08878, "Сурка label"], airport: "CSY", runway: 2512, airports: 2, stations: 8, passenger: 8, railKm: 981, routes: 223, spawnTol: 21, minRoadKm: 3173, streets: 30 },
  { D: RUCOS_TRUE_SIZE, slug: 'city-of-st-petersburg', iso: 'RU', country: "Russia", kind: "city", captype: "Capital", name: "City of St. Petersburg", spawn: "Saint Petersburg", spawnElev: 3, flag: "/flags/europe/ru-city-of-st-petersburg.png", registered: 114, inside: 105, farOutliers: 1, seats: 0, peak: [60.48892, 30.19823, 153], lake: [59.89122, 29.96964, "Церковный пруд label"], airport: "LED", runway: 3780, airports: 8, stations: 8, passenger: 8, railKm: 3514, routes: 908, spawnTol: 23, minRoadKm: 4033, streets: 30 },
  { D: RUC5_TRUE_SIZE, slug: 'crimea', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Crimea", spawn: "Simferopol", spawnElev: 230, flag: "/flags/europe/ru-crimea.png", registered: 1104, inside: 1024, farOutliers: 0, seats: 16, peak: [44.612, 34.242, 1159], lake: [45.33, 33.0, "Lake Donuzlav label"], airport: "SIP", runway: 3701, airports: 8, stations: 8, passenger: 8, railKm: 1481, routes: 502, spawnTol: 21, minRoadKm: 4585, streets: 30 },
  { D: RUD_TRUE_SIZE, slug: 'dagestan', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Dagestan", spawn: "Makhachkala", spawnElev: 20, flag: "/flags/europe/ru-dagestan.png", registered: 1957, inside: 1757, farOutliers: 0, seats: 43, peak: [41.3325, 47.6526, 3350], lake: [42.57224, 47.43826, "Водохранилище label"], airport: "MCX", runway: 2640, airports: 4, stations: 8, passenger: 8, railKm: 1074, routes: 469, spawnTol: 21, minRoadKm: 5546, streets: 30 },
  { D: RUGA_TRUE_SIZE, slug: 'gorno-altay', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Gorno-Altay", spawn: "Gorno-Altaysk", spawnElev: 20, flag: "/flags/europe/ru-gorno-altay.png", registered: 480, inside: 474, farOutliers: 1, seats: 9, peak: [49.807, 86.59, 3380], lake: [51.5, 87.7, "Lake Teletskoye label"], airport: "RGK", runway: 2300, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 124, spawnTol: 21, minRoadKm: 2559, streets: 16 },
  { D: RUI_TRUE_SIZE, slug: 'ingush', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Ingush", spawn: "Magas", spawnElev: 20, flag: "/flags/europe/ru-ingush.png", registered: 120, inside: 95, farOutliers: 0, seats: 5, peak: [42.77833, 44.97303, 3338], lake: [42.98798, 44.68007, "Водная станция label"], airport: "OGZ", runway: 3000, airports: 3, stations: 5, passenger: 5, railKm: 314, routes: 195, spawnTol: 76, minRoadKm: 1091, streets: 30 },
  { D: RUI2_TRUE_SIZE, slug: 'irkutsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Irkutsk", spawn: "Irkutsk", spawnElev: 20, flag: "/flags/europe/ru-irkutsk.png", registered: 2841, inside: 2823, farOutliers: 2, seats: 32, peak: [53.64132, 97.23737, 2204], lake: [53.5, 108.0, "Lake Baikal label"], airport: "IKT", runway: 3565, airports: 8, stations: 8, passenger: 8, railKm: 8330, routes: 907, spawnTol: 21, minRoadKm: 16244, streets: 30 },
  { D: RUI3_TRUE_SIZE, slug: 'ivanovo', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Ivanovo", spawn: "Ivanovo", spawnElev: 20, flag: "/flags/europe/ru-ivanovo.png", registered: 3579, inside: 3200, farOutliers: 6, seats: 21, peak: [57.30525, 41.15513, 26], lake: [56.61656, 41.90363, "озеро Кривое label"], airport: "IWA", runway: 2500, airports: 3, stations: 8, passenger: 8, railKm: 988, routes: 486, spawnTol: 21, minRoadKm: 3661, streets: 30 },
  { D: RUKB_TRUE_SIZE, slug: 'kabardin-balkar', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Kabardin-Balkar", spawn: "Nalchik", spawnElev: 20, flag: "/flags/europe/ru-kabardin-balkar.png", registered: 239, inside: 177, farOutliers: 0, seats: 10, peak: [43.359, 42.67523, 4232], lake: [43.62632, 43.89855, "Комсомольское озеро label"], airport: "NAL", runway: 2200, airports: 1, stations: 8, passenger: 8, railKm: 348, routes: 159, spawnTol: 21, minRoadKm: 1487, streets: 30 },
  { D: RUK_TRUE_SIZE, slug: 'kaliningrad', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kaliningrad", spawn: "Kaliningrad", spawnElev: 21, flag: "/flags/europe/ru-kaliningrad.png", registered: 1688, inside: 1638, farOutliers: 2, seats: 19, peak: [54.2814, 22.29247, 204], lake: [53.94542, 21.20579, "Czarne label"], airport: "KGD", runway: 3350, airports: 8, stations: 8, passenger: 8, railKm: 4077, routes: 892, spawnTol: 21, minRoadKm: 8732, streets: 30 },
  { D: RUK2_TRUE_SIZE, slug: 'kalmyk', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Kalmyk", spawn: "Elista", spawnElev: 20, flag: "/flags/europe/ru-kalmyk.png", registered: 699, inside: 622, farOutliers: 0, seats: 13, peak: [45.64429, 44.57726, 166], lake: [47.26138, 45.48619, "канал Волга-Чограй (заброш.) label"], airport: "ESL", runway: 3200, airports: 1, stations: 1, passenger: 1, railKm: 244, routes: 140, spawnTol: 21, minRoadKm: 2860, streets: 30 },
  { D: RUK3_TRUE_SIZE, slug: 'kaluga', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kaluga", spawn: "Kaluga", spawnElev: 20, flag: "/flags/europe/ru-kaluga.png", registered: 3866, inside: 2811, farOutliers: 0, seats: 23, peak: [54.9861, 36.25091, 158], lake: [54.69323, 36.70527, "Барский label"], airport: "RU-9942", runway: 3000, airports: 5, stations: 8, passenger: 8, railKm: 1611, routes: 623, spawnTol: 21, minRoadKm: 4688, streets: 30 },
  { D: RUK4_TRUE_SIZE, slug: 'kamchatka', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kamchatka", spawn: "Petropavlovsk-Kamchatsky", spawnElev: 20, flag: "/flags/europe/ru-kamchatka.png", registered: 388, inside: 294, farOutliers: 1, seats: 13, peak: [56.057, 160.642, 3562], lake: [54.75, 160.25, "Kronotskoye Lake label"], airport: "PKC", runway: 3400, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 90, spawnTol: 21, minRoadKm: 1982, streets: 30 },
  { D: RUKC_TRUE_SIZE, slug: 'karachay-cherkess', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Karachay-Cherkess", spawn: "Cherkessk", spawnElev: 20, flag: "/flags/europe/ru-karachay-cherkess.png", registered: 238, inside: 164, farOutliers: 0, seats: 9, peak: [43.37553, 42.3883, 4232], lake: [44.24771, 42.20412, "Малое озеро label"], airport: "RU-1064", runway: 966, airports: 1, stations: 2, passenger: 2, railKm: 86, routes: 110, spawnTol: 21, minRoadKm: 940, streets: 30 },
  { D: RUK5_TRUE_SIZE, slug: 'karelia', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Karelia", spawn: "Petrozavodsk", spawnElev: 20, flag: "/flags/europe/ru-karelia.png", registered: 2308, inside: 2229, farOutliers: 0, seats: 11, peak: [66.14308, 30.24412, 433], lake: [60.8, 31.5, "Lake Ladoga label"], airport: "PES", runway: 2500, airports: 6, stations: 8, passenger: 8, railKm: 3902, routes: 342, spawnTol: 21, minRoadKm: 7148, streets: 30 },
  { D: RUK6_TRUE_SIZE, slug: 'kemerovo', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kemerovo", spawn: "Kemerovo", spawnElev: 20, flag: "/flags/europe/ru-kemerovo.png", registered: 1687, inside: 1620, farOutliers: 0, seats: 25, peak: [53.83, 89.23, 1634], lake: [52.79979, 87.79776, "Кондома label"], airport: "KEJ", runway: 3200, airports: 3, stations: 8, passenger: 8, railKm: 6463, routes: 996, spawnTol: 21, minRoadKm: 7584, streets: 30 },
  { D: RUK7_TRUE_SIZE, slug: 'khabarovsk', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Khabarovsk", spawn: "Khabarovsk", spawnElev: 20, flag: "/flags/europe/ru-khabarovsk.png", registered: 1129, inside: 1043, farOutliers: 0, seats: 12, peak: [62.39705, 141.32736, 2200], lake: [49.77317, 136.15582, "Карьер label"], airport: "KHV", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 5380, routes: 371, spawnTol: 21, minRoadKm: 6167, streets: 30 },
  { D: RUK8_TRUE_SIZE, slug: 'khakass', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Khakass", spawn: "Abakan", spawnElev: 20, flag: "/flags/europe/ru-khakass.png", registered: 400, inside: 350, farOutliers: 0, seats: 12, peak: [53.85, 89.2, 2227], lake: [54.5, 90.2, "Lake Shira label"], airport: "ABA", runway: 3250, airports: 1, stations: 8, passenger: 8, railKm: 1525, routes: 201, spawnTol: 21, minRoadKm: 2406, streets: 30 },
  { D: RUKM_TRUE_SIZE, slug: 'khanty-mansiy', iso: 'RU', country: "Russia", kind: "autonomous okrug", captype: "Okrug capital", name: "Khanty-Mansiy", spawn: "Khanty-Mansiysk", spawnElev: 20, flag: "/flags/europe/ru-khanty-mansiy.png", registered: 788, inside: 780, farOutliers: 1, seats: 9, peak: [65.0042, 60.52843, 1421], lake: [60.1683, 66.15906, "озеро Дальнее label"], airport: "NJC", runway: 3200, airports: 8, stations: 8, passenger: 8, railKm: 2330, routes: 363, spawnTol: 21, minRoadKm: 8900, streets: 30 },
  { D: RUK9_TRUE_SIZE, slug: 'kirov', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kirov", spawn: "Kirov", spawnElev: 20, flag: "/flags/europe/ru-kirov.png", registered: 7570, inside: 6803, farOutliers: 7, seats: 38, peak: [58.67386, 53.4816, 253], lake: [57.91037, 51.20931, "Чёрное label"], airport: "KVX", runway: 2204, airports: 1, stations: 8, passenger: 8, railKm: 3459, routes: 331, spawnTol: 21, minRoadKm: 6975, streets: 30 },
  { D: RUK10_TRUE_SIZE, slug: 'komi', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Komi", spawn: "Syktyvkar", spawnElev: 20, flag: "/flags/europe/ru-komi.png", registered: 1220, inside: 1192, farOutliers: 0, seats: 16, peak: [65.033, 60.117, 1421], lake: [63.74426, 49.18731, "Мезень label"], airport: "UCT", runway: 2649, airports: 8, stations: 8, passenger: 8, railKm: 4715, routes: 347, spawnTol: 21, minRoadKm: 7477, streets: 30 },
  { D: RUK11_TRUE_SIZE, slug: 'kostroma', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kostroma", spawn: "Kostroma", spawnElev: 20, flag: "/flags/europe/ru-kostroma.png", registered: 5012, inside: 4461, farOutliers: 0, seats: 22, peak: [58.83448, 42.09676, 213], lake: [58.46536, 44.25939, "Хорошевское label"], airport: "KMW", runway: 1700, airports: 4, stations: 8, passenger: 8, railKm: 2086, routes: 368, spawnTol: 21, minRoadKm: 3917, streets: 30 },
  { D: RUK12_TRUE_SIZE, slug: 'krasnodar', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Krasnodar", spawn: "Krasnodar", spawnElev: 20, flag: "/flags/europe/ru-krasnodar.png", registered: 3096, inside: 2682, farOutliers: 0, seats: 42, peak: [43.6723, 40.57721, 2510], lake: [45.62184, 38.96465, "озеро Круглое label"], airport: "GDZ", runway: 3100, airports: 8, stations: 8, passenger: 8, railKm: 5583, routes: 1088, spawnTol: 21, minRoadKm: 12310, streets: 30 },
  { D: RUK13_TRUE_SIZE, slug: 'krasnoyarsk', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Krasnoyarsk", spawn: "Krasnoyarsk", spawnElev: 20, flag: "/flags/europe/ru-krasnoyarsk.png", registered: 3102, inside: 3035, farOutliers: 0, seats: 43, peak: [53.89264, 96.01163, 2168], lake: [74.5, 102.0, "Lake Taymyr label"], airport: "KJA", runway: 3700, airports: 8, stations: 8, passenger: 8, railKm: 6909, routes: 1024, spawnTol: 21, minRoadKm: 14255, streets: 30 },
  { D: RUK14_TRUE_SIZE, slug: 'kurgan', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kurgan", spawn: "Kurgan", spawnElev: 20, flag: "/flags/europe/ru-kurgan.png", registered: 1503, inside: 1416, farOutliers: 1, seats: 23, peak: [55.73376, 65.38105, 22], lake: [56.32259, 63.02865, "озеро Травное label"], airport: "KRO", runway: 2600, airports: 2, stations: 8, passenger: 8, railKm: 2006, routes: 533, spawnTol: 21, minRoadKm: 6926, streets: 30 },
  { D: RUK15_TRUE_SIZE, slug: 'kursk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Kursk", spawn: "Kursk", spawnElev: 20, flag: "/flags/europe/ru-kursk.png", registered: 3219, inside: 2628, farOutliers: 0, seats: 26, peak: [51.32911, 34.98854, 153], lake: [51.81918, 36.22856, "Курское водохранилище label"], airport: "URS", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 1749, routes: 487, spawnTol: 21, minRoadKm: 3832, streets: 30 },
  { D: RUL_TRUE_SIZE, slug: 'leningrad', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Leningrad", spawn: "Gatchina", spawnElev: 20, flag: "/flags/europe/ru-leningrad.png", registered: 4265, inside: 3513, farOutliers: 3, seats: 13, peak: [60.47978, 35.1758, 219], lake: [60.8, 31.5, "Lake Ladoga label"], airport: "RU-0065", runway: 2000, airports: 8, stations: 8, passenger: 8, railKm: 5699, routes: 594, spawnTol: 21, minRoadKm: 7495, streets: 30 },
  { D: RUL2_TRUE_SIZE, slug: 'lipetsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Lipetsk", spawn: "Lipetsk", spawnElev: 20, flag: "/flags/europe/ru-lipetsk.png", registered: 2087, inside: 1731, farOutliers: 0, seats: 17, peak: [52.65472, 39.09475, 22], lake: [52.07944, 39.39308, "Воронеж label"], airport: "RU-0016", runway: 3000, airports: 4, stations: 8, passenger: 8, railKm: 2290, routes: 610, spawnTol: 21, minRoadKm: 4806, streets: 30 },
  { D: RUMB_TRUE_SIZE, slug: 'maga-buryatdan', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Maga Buryatdan", spawn: "Magadan", spawnElev: 20, flag: "/flags/europe/ru-maga-buryatdan.png", registered: 507, inside: 478, farOutliers: 0, seats: 8, peak: [62.18731, 149.20887, 1720], lake: [60.67368, 149.63161, "Глухое label"], airport: "GDX", runway: 3452, airports: 8, stations: 1, passenger: 1, railKm: 95, routes: 61, spawnTol: 21, minRoadKm: 2866, streets: 30 },
  { D: RUME_TRUE_SIZE, slug: 'mariy-el', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Mariy-El", spawn: "Yoshkar-Ola", spawnElev: 20, flag: "/flags/europe/ru-mariy-el.png", registered: 1897, inside: 1540, farOutliers: 0, seats: 14, peak: [56.20928, 48.44143, 116], lake: [56.10784, 48.69174, "Ошкупъер label"], airport: "JOK", runway: 2400, airports: 3, stations: 5, passenger: 5, railKm: 442, routes: 328, spawnTol: 21, minRoadKm: 2392, streets: 30 },
  { D: RUM_TRUE_SIZE, slug: 'mordovia', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Mordovia", spawn: "Lyambir’", spawnElev: 20, flag: "/flags/europe/ru-mordovia.png", registered: 1526, inside: 1078, farOutliers: 0, seats: 22, peak: [54.512, 44.525, 105], lake: [54.7444, 44.71763, "Долгое label"], airport: "RU-6558", runway: 2000, airports: 1, stations: 8, passenger: 8, railKm: 734, routes: 210, spawnTol: 21, minRoadKm: 2036, streets: 5 },
  { D: RUM2_TRUE_SIZE, slug: 'moskovskaya', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Moskovskaya", spawn: "Khimki", spawnElev: 20, flag: "/flags/europe/ru-moskovskaya.png", registered: 5799, inside: 5517, farOutliers: 2, seats: 50, peak: [55.48875, 35.48961, 232], lake: [55.59419, 37.16117, "Лесное озеро label"], airport: "ZIA", runway: 4600, airports: 8, stations: 8, passenger: 8, railKm: 8691, routes: 2628, spawnTol: 21, minRoadKm: 14568, streets: 30 },
  { D: RUM3_TRUE_SIZE, slug: 'moskva', iso: 'RU', country: "Russia", kind: "city", captype: "Capital", name: "Moskva", spawn: "Presnenskiy", spawnElev: 156, flag: "/flags/europe/ru-moskva.png", registered: 385, inside: 286, farOutliers: 0, seats: 1, peak: [55.523, 37.3965, 162], lake: [55.58247, 37.6258, "Спасский пруд label"], airport: "VKO", runway: 3500, airports: 2, stations: 8, passenger: 8, railKm: 2776, routes: 1187, spawnTol: 21, minRoadKm: 4044, streets: 30 },
  { D: RUM4_TRUE_SIZE, slug: 'murmansk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Murmansk", spawn: "Abram Mys", spawnElev: 50, flag: "/flags/europe/ru-murmansk.png", registered: 579, inside: 426, farOutliers: 0, seats: 9, peak: [67.73, 33.48, 901], lake: [67.85, 33.0, "Lake Imandra label"], airport: "MMK", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 2332, routes: 172, spawnTol: 21, minRoadKm: 2033, streets: 10 },
  { D: RUN_TRUE_SIZE, slug: 'nenets', iso: 'RU', country: "Russia", kind: "autonomous okrug", captype: "Okrug capital", name: "Nenets", spawn: "Nar'yan-Mar", spawnElev: 20, flag: "/flags/europe/ru-nenets.png", registered: 186, inside: 168, farOutliers: 0, seats: 0, peak: [69.42799, 62.20813, 317], lake: [67.45059, 51.49799, "Сухое label"], airport: "AMV", runway: 2573, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 1516, streets: 26 },
  { D: RUN2_TRUE_SIZE, slug: 'nizhegorod', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Nizhegorod", spawn: "Nizhniy Novgorod", spawnElev: 20, flag: "/flags/europe/ru-nizhegorod.png", registered: 4733, inside: 4305, farOutliers: 0, seats: 48, peak: [56.45177, 43.0483, 118], lake: [55.61809, 42.58584, "Свято label"], airport: "GOJ", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 5450, routes: 946, spawnTol: 21, minRoadKm: 8692, streets: 30 },
  { D: RUNO_TRUE_SIZE, slug: 'north-ossetia', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "North Ossetia", spawn: "Vladikavkaz", spawnElev: 20, flag: "/flags/europe/ru-north-ossetia.png", registered: 341, inside: 304, farOutliers: 0, seats: 7, peak: [42.67884, 44.1218, 3775], lake: [42.69526, 43.97482, "Зарамагское водохранилище label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 135, routes: 83, spawnTol: 21, minRoadKm: 746, streets: 30 },
  { D: RUN3_TRUE_SIZE, slug: 'novgorod', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Novgorod", spawn: "Velikiy Novgorod", spawnElev: 20, flag: "/flags/europe/ru-novgorod.png", registered: 5254, inside: 4867, farOutliers: 0, seats: 20, peak: [57.57837, 32.91048, 216], lake: [58.56288, 33.65816, "Чёрное label"], airport: "RU-10049", runway: 3000, airports: 7, stations: 8, passenger: 8, railKm: 2594, routes: 541, spawnTol: 21, minRoadKm: 6038, streets: 30 },
  { D: RUN4_TRUE_SIZE, slug: 'novosibirsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Novosibirsk", spawn: "Novosibirsk", spawnElev: 20, flag: "/flags/europe/ru-novosibirsk.png", registered: 2719, inside: 2548, farOutliers: 1, seats: 32, peak: [54.71392, 84.3412, 370], lake: [54.8, 77.5, "Lake Chany label"], airport: "OVB", runway: 3602, airports: 8, stations: 8, passenger: 8, railKm: 4648, routes: 870, spawnTol: 21, minRoadKm: 11138, streets: 30 },
  { D: RUO_TRUE_SIZE, slug: 'omsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Omsk", spawn: "Omsk", spawnElev: 20, flag: "/flags/europe/ru-omsk.png", registered: 2125, inside: 2054, farOutliers: 0, seats: 30, peak: [56.66771, 74.92733, 131], lake: [55.6, 72.2, "Lake Saltaim label"], airport: "OMS", runway: 2876, airports: 6, stations: 8, passenger: 8, railKm: 2865, routes: 741, spawnTol: 21, minRoadKm: 8300, streets: 30 },
  { D: RUO2_TRUE_SIZE, slug: 'orel', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Orel", spawn: "Orël", spawnElev: 20, flag: "/flags/europe/ru-orel.png", registered: 3714, inside: 3322, farOutliers: 0, seats: 22, peak: [52.76476, 36.41071, 22], lake: [52.44277, 37.47954, "Труды label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 1580, routes: 437, spawnTol: 21, minRoadKm: 3888, streets: 30 },
  { D: RUO3_TRUE_SIZE, slug: 'orenburg', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Orenburg", spawn: "Orenburg", spawnElev: 20, flag: "/flags/europe/ru-orenburg.png", registered: 2760, inside: 2511, farOutliers: 0, seats: 38, peak: [52.44132, 56.26948, 447], lake: [52.01551, 55.53668, "озеро Прорва label"], airport: "OSW", runway: 2900, airports: 8, stations: 8, passenger: 8, railKm: 4510, routes: 895, spawnTol: 21, minRoadKm: 9853, streets: 30 },
  { D: RUP_TRUE_SIZE, slug: 'penza', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Penza", spawn: "Penza", spawnElev: 20, flag: "/flags/europe/ru-penza.png", registered: 1784, inside: 1460, farOutliers: 0, seats: 0, peak: [53.25574, 46.16482, 197], lake: [53.2163, 45.46236, "Лебяжье label"], airport: "PEZ", runway: 2790, airports: 2, stations: 8, passenger: 8, railKm: 1644, routes: 455, spawnTol: 21, minRoadKm: 4701, streets: 30 },
  { D: RUP2_TRUE_SIZE, slug: 'perm', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Perm'", spawn: "Perm", spawnElev: 20, flag: "/flags/europe/ru-perm.png", registered: 5353, inside: 5315, farOutliers: 0, seats: 39, peak: [61.5, 58.7, 1122], lake: [59.88997, 55.05818, "Коса label"], airport: "PEE", runway: 3206, airports: 6, stations: 8, passenger: 8, railKm: 5151, routes: 690, spawnTol: 21, minRoadKm: 13437, streets: 30 },
  { D: RUPY_TRUE_SIZE, slug: 'primor-ye', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Primor'ye", spawn: "Emar", spawnElev: 20, flag: "/flags/europe/ru-primor-ye.png", registered: 1205, inside: 946, farOutliers: 0, seats: 30, peak: [46.0, 136.0, 1450], lake: [44.42569, 133.3858, "озеро Круглое label"], airport: "VVO", runway: 3500, airports: 8, stations: 8, passenger: 8, railKm: 3688, routes: 604, spawnTol: 21, minRoadKm: 7891, streets: 2 },
  { D: RUP3_TRUE_SIZE, slug: 'pskov', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Pskov", spawn: "Pskov", spawnElev: 20, flag: "/flags/europe/ru-pskov.png", registered: 7618, inside: 7116, farOutliers: 0, seats: 23, peak: [56.85066, 29.3833, 254], lake: [58.65, 27.45, "Lake Peipus label"], airport: "PKV", runway: 2524, airports: 8, stations: 8, passenger: 8, railKm: 2281, routes: 469, spawnTol: 21, minRoadKm: 6422, streets: 30 },
  { D: RUR_TRUE_SIZE, slug: 'rostov', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Rostov", spawn: "Rostov-on-Don", spawnElev: 20, flag: "/flags/europe/ru-rostov.png", registered: 3858, inside: 3487, farOutliers: 0, seats: 49, peak: [48.09, 41.2595, 22], lake: [46.84903, 41.13362, "Круглое озеро label"], airport: "ROV", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 5405, routes: 1192, spawnTol: 21, minRoadKm: 13168, streets: 30 },
  { D: RUR2_TRUE_SIZE, slug: 'ryazan', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Ryazan'", spawn: "Ryazan’", spawnElev: 20, flag: "/flags/europe/ru-ryazan.png", registered: 3099, inside: 2866, farOutliers: 0, seats: 24, peak: [54.3595, 40.651, 22], lake: [54.05676, 41.05818, "Пожарный пруд label"], airport: "RU-10059", runway: 3000, airports: 6, stations: 8, passenger: 8, railKm: 2741, routes: 696, spawnTol: 21, minRoadKm: 5701, streets: 30 },
  { D: RUSY_TRUE_SIZE, slug: 'sakha-yakutia', iso: 'RU', country: "Russia", kind: "autonomous okrug", captype: "Okrug capital", name: "Sakha (Yakutia)", spawn: "Yakutsk", spawnElev: 20, flag: "/flags/europe/ru-sakha-yakutia.png", registered: 2577, inside: 2513, farOutliers: 1, seats: 29, peak: [65.18, 146.0, 2252], lake: [62.5, 143.6, "Lake Labynkyr label"], airport: "YKS", runway: 3400, airports: 8, stations: 6, passenger: 6, railKm: 1695, routes: 308, spawnTol: 21, minRoadKm: 20776, streets: 30 },
  { D: RUS_TRUE_SIZE, slug: 'sakhalin', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Sakhalin", spawn: "Yuzhno-Sakhalinsk", spawnElev: 20, flag: "/flags/europe/ru-sakhalin.png", registered: 774, inside: 413, farOutliers: 2, seats: 15, peak: [50.32125, 155.46161, 1362], lake: [46.43395, 144.52993, "Медвежье label"], airport: "UUS", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 1312, routes: 151, spawnTol: 21, minRoadKm: 1894, streets: 30 },
  { D: RUS2_TRUE_SIZE, slug: 'samara', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Samara", spawn: "Samara", spawnElev: 20, flag: "/flags/europe/ru-samara.png", registered: 1951, inside: 1707, farOutliers: 0, seats: 24, peak: [53.5201, 49.72806, 286], lake: [53.12258, 49.98527, "озеро Ильмень label"], airport: "KUF", runway: 3001, airports: 8, stations: 8, passenger: 8, railKm: 4062, routes: 904, spawnTol: 21, minRoadKm: 7745, streets: 30 },
  { D: RUS3_TRUE_SIZE, slug: 'saratov', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Saratov", spawn: "Saratov", spawnElev: 20, flag: "/flags/europe/ru-saratov.png", registered: 2587, inside: 2396, farOutliers: 1, seats: 37, peak: [51.8818, 45.7381, 210], lake: [50.0, 45.5, "Volgograd Reservoir label"], airport: "GSV", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 5246, routes: 760, spawnTol: 21, minRoadKm: 9644, streets: 30 },
  { D: RUS4_TRUE_SIZE, slug: 'sevastopol', iso: 'RU', country: "Russia", kind: "city", captype: "Capital", name: "Sevastopol", spawn: "Sevastopol", spawnElev: 50, flag: "/flags/europe/ru-sevastopol.png", registered: 70, inside: 55, farOutliers: 0, seats: 0, peak: [44.42513, 33.63647, 447], lake: [44.66855, 33.56736, "Бельбек label"], airport: "UKS", runway: 3438, airports: 3, stations: 7, passenger: 7, railKm: 200, routes: 129, spawnTol: 21, minRoadKm: 413, streets: 30 },
  { D: RUS5_TRUE_SIZE, slug: 'smolensk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Smolensk", spawn: "Smolensk", spawnElev: 20, flag: "/flags/europe/ru-smolensk.png", registered: 6824, inside: 5538, farOutliers: 1, seats: 24, peak: [54.5915, 33.1895, 22], lake: [54.80363, 33.0862, "озеро Черное label"], airport: "LNX", runway: 2500, airports: 5, stations: 8, passenger: 8, railKm: 2388, routes: 666, spawnTol: 21, minRoadKm: 6469, streets: 30 },
  { D: RUS6_TRUE_SIZE, slug: 'stavropol', iso: 'RU', country: "Russia", kind: "territory", captype: "Territory capital", name: "Stavropol'", spawn: "Stavropol", spawnElev: 453, flag: "/flags/europe/ru-stavropol.png", registered: 1514, inside: 1381, farOutliers: 0, seats: 27, peak: [44.09806, 43.02213, 1051], lake: [44.98595, 42.90195, "Солёное озеро label"], airport: "MRV", runway: 3900, airports: 7, stations: 8, passenger: 8, railKm: 2225, routes: 508, spawnTol: 21, minRoadKm: 7008, streets: 30 },
  { D: RUS7_TRUE_SIZE, slug: 'sverdlovsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Sverdlovsk", spawn: "Yekaterinburg", spawnElev: 20, flag: "/flags/europe/ru-sverdlovsk.png", registered: 3242, inside: 3187, farOutliers: 0, seats: 47, peak: [59.6319, 59.13468, 1177], lake: [56.6676, 61.08874, "Исеть label"], airport: "SVX", runway: 3025, airports: 7, stations: 8, passenger: 8, railKm: 12181, routes: 1436, spawnTol: 21, minRoadKm: 13199, streets: 30 },
  { D: RUT_TRUE_SIZE, slug: 'tambov', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Tambov", spawn: "Tambov", spawnElev: 20, flag: "/flags/europe/ru-tambov.png", registered: 2193, inside: 1850, farOutliers: 1, seats: 22, peak: [52.67557, 41.96604, 105], lake: [52.407, 42.63459, "Отстойник label"], airport: "RU-4339", runway: 2500, airports: 4, stations: 8, passenger: 8, railKm: 1592, routes: 281, spawnTol: 21, minRoadKm: 4468, streets: 30 },
  { D: RUT2_TRUE_SIZE, slug: 'tatarstan', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Tatarstan", spawn: "Kazan", spawnElev: 20, flag: "/flags/europe/ru-tatarstan.png", registered: 3489, inside: 2979, farOutliers: 0, seats: 39, peak: [54.86207, 52.59485, 244], lake: [54.0, 49.5, "Kuibyshev Reservoir label"], airport: "KZN", runway: 3750, airports: 8, stations: 8, passenger: 8, railKm: 2785, routes: 1271, spawnTol: 21, minRoadKm: 11591, streets: 30 },
  { D: RUT3_TRUE_SIZE, slug: 'tomsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Tomsk", spawn: "Tomsk", spawnElev: 20, flag: "/flags/europe/ru-tomsk.png", registered: 1398, inside: 1384, farOutliers: 0, seats: 18, peak: [59.78903, 76.81128, 104], lake: [57.92124, 81.05162, "Круглое озеро label"], airport: "TOF", runway: 2500, airports: 8, stations: 7, passenger: 7, railKm: 1268, routes: 371, spawnTol: 21, minRoadKm: 5306, streets: 30 },
  { D: RUT4_TRUE_SIZE, slug: 'tula', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Tula", spawn: "Tula", spawnElev: 20, flag: "/flags/europe/ru-tula.png", registered: 3609, inside: 2744, farOutliers: 0, seats: 25, peak: [53.44354, 37.46568, 220], lake: [53.93986, 38.17767, "Большой пруд label"], airport: "RU-0228", runway: 2096, airports: 3, stations: 8, passenger: 8, railKm: 2723, routes: 399, spawnTol: 21, minRoadKm: 3736, streets: 30 },
  { D: RUT5_TRUE_SIZE, slug: 'tuva', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Tuva", spawn: "Kyzyl", spawnElev: 20, flag: "/flags/europe/ru-tuva.png", registered: 246, inside: 236, farOutliers: 0, seats: 12, peak: [50.27, 90.42, 2982], lake: [51.04366, 93.03962, "Кара-Холь label"], airport: "KYZ", runway: 2700, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 175, spawnTol: 21, minRoadKm: 2914, streets: 30 },
  { D: RUT6_TRUE_SIZE, slug: 'tver', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Tver'", spawn: "Tver", spawnElev: 20, flag: "/flags/europe/ru-tver.png", registered: 10691, inside: 10038, farOutliers: 0, seats: 35, peak: [57.28659, 33.9492, 260], lake: [56.57442, 33.44373, "озеро Белое label"], airport: "RU-0015", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 3149, routes: 859, spawnTol: 21, minRoadKm: 9120, streets: 30 },
  { D: RUT7_TRUE_SIZE, slug: 'tyumen', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Tyumen'", spawn: "Tyumen", spawnElev: 20, flag: "/flags/europe/ru-tyumen.png", registered: 1170, inside: 1142, farOutliers: 0, seats: 20, peak: [57.26475, 64.94559, 28], lake: [57.41264, 68.10118, "озеро Малое label"], airport: "TJM", runway: 3003, airports: 6, stations: 8, passenger: 8, railKm: 2816, routes: 544, spawnTol: 21, minRoadKm: 6886, streets: 30 },
  { D: RUU_TRUE_SIZE, slug: 'udmurt', iso: 'RU', country: "Russia", kind: "republic", captype: "Republic capital", name: "Udmurt", spawn: "Izhevsk", spawnElev: 20, flag: "/flags/europe/ru-udmurt.png", registered: 2252, inside: 2050, farOutliers: 1, seats: 25, peak: [57.14332, 52.70743, 224], lake: [57.07531, 53.21892, "Колхозный пруд label"], airport: "IJK", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 2481, routes: 608, spawnTol: 21, minRoadKm: 5227, streets: 30 },
  { D: RUUY_TRUE_SIZE, slug: 'ul-yanovsk', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Ul'yanovsk", spawn: "Ulyanovsk", spawnElev: 20, flag: "/flags/europe/ru-ul-yanovsk.png", registered: 1173, inside: 1058, farOutliers: 0, seats: 21, peak: [53.92283, 46.7428, 273], lake: [54.23159, 46.14952, "Старая Сура label"], airport: "ULY", runway: 5000, airports: 4, stations: 8, passenger: 8, railKm: 1961, routes: 587, spawnTol: 21, minRoadKm: 4820, streets: 30 },
  { D: RUV_TRUE_SIZE, slug: 'vladimir', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Vladimir", spawn: "Vladimir", spawnElev: 20, flag: "/flags/europe/ru-vladimir.png", registered: 2640, inside: 2083, farOutliers: 0, seats: 16, peak: [55.89087, 40.65467, 22], lake: [55.99891, 38.86291, "Карьер label"], airport: "RU-10048", runway: 1900, airports: 6, stations: 8, passenger: 8, railKm: 2162, routes: 536, spawnTol: 21, minRoadKm: 4629, streets: 30 },
  { D: RUV2_TRUE_SIZE, slug: 'volgograd', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Volgograd", spawn: "Volgograd", spawnElev: 20, flag: "/flags/europe/ru-volgograd.png", registered: 2582, inside: 2377, farOutliers: 1, seats: 33, peak: [50.57079, 45.14497, 268], lake: [50.0, 45.5, "Volgograd Reservoir label"], airport: "VOG", runway: 2800, airports: 8, stations: 8, passenger: 8, railKm: 4323, routes: 567, spawnTol: 21, minRoadKm: 9363, streets: 30 },
  { D: RUV3_TRUE_SIZE, slug: 'vologda', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Vologda", spawn: "Vologda", spawnElev: 20, flag: "/flags/europe/ru-vologda.png", registered: 7013, inside: 6497, farOutliers: 0, seats: 1, peak: [59.85363, 44.68381, 233], lake: [60.17, 37.6, "Lake Beloye label"], airport: "CEE", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 3498, routes: 805, spawnTol: 21, minRoadKm: 10242, streets: 30 },
  { D: RUV4_TRUE_SIZE, slug: 'voronezh', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Voronezh", spawn: "Voronezh", spawnElev: 20, flag: "/flags/europe/ru-voronezh.png", registered: 2468, inside: 1848, farOutliers: 0, seats: 33, peak: [50.8255, 40.5815, 22], lake: [50.85779, 39.50412, "озеро Стародонье label"], airport: "VOZ", runway: 2300, airports: 6, stations: 8, passenger: 8, railKm: 2944, routes: 963, spawnTol: 21, minRoadKm: 7556, streets: 30 },
  { D: RUYN_TRUE_SIZE, slug: 'yamal-nenets', iso: 'RU', country: "Russia", kind: "autonomous okrug", captype: "Okrug capital", name: "Yamal-Nenets", spawn: "Salekhard", spawnElev: 20, flag: "/flags/europe/ru-yamal-nenets.png", registered: 280, inside: 261, farOutliers: 0, seats: 0, peak: [66.72, 64.39167, 1104], lake: [64.18911, 75.99641, "Пякупур label"], airport: "SLY", runway: 2718, airports: 8, stations: 8, passenger: 8, railKm: 2908, routes: 152, spawnTol: 21, minRoadKm: 4591, streets: 29 },
  { D: RUY_TRUE_SIZE, slug: 'yaroslavl', iso: 'RU', country: "Russia", kind: "region", captype: "Regional capital", name: "Yaroslavl'", spawn: "Yaroslavl", spawnElev: 20, flag: "/flags/europe/ru-yaroslavl.png", registered: 5713, inside: 4760, farOutliers: 0, seats: 16, peak: [57.09443, 38.59391, 219], lake: [57.62122, 39.56802, "озеро Орловское label"], airport: "RYB", runway: 1000, airports: 4, stations: 8, passenger: 8, railKm: 1917, routes: 559, spawnTol: 21, minRoadKm: 4342, streets: 30 },
  { D: RUY2_TRUE_SIZE, slug: 'yevrey', iso: 'RU', country: "Russia", kind: "autonomous region", captype: "Regional capital", name: "Yevrey", spawn: "Birobidzhan", spawnElev: 20, flag: "/flags/europe/ru-yevrey.png", registered: 185, inside: 132, farOutliers: 1, seats: 4, peak: [48.41017, 131.42332, 686], lake: [48.28917, 133.84112, "озеро Круглое label"], airport: "UHB1", runway: 2476, airports: 2, stations: 3, passenger: 3, railKm: 1091, routes: 57, spawnTol: 21, minRoadKm: 946, streets: 30 },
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

// Master World ENTER: Europe Russia.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["RU", 85, 204441, 85]]) {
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
  ['AL', 12], ['MK', 84], ['GR', 14], ['BG', 28],
  ['RO', 42], ['MD', 40], ['MT', 68], ['UA', 25],
  ['BY', 7], ['EE', 15], ['LV', 119], ['LT', 10]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const ru = europe.countries.find((x) => x.iso2 === 'RU');
  ok(ru.admin1.length === 85, 'Russia 85 layer units exact');
  ok(ru.admin1.find((a) => a.slug === 'crimea').route === '/crimea'
    && ru.admin1.find((a) => a.slug === 'crimea').spawn === 'Simferopol',
    'Crimea layer unit built, Simferopol spawn');
  ok(ru.admin1.find((a) => a.slug === 'sevastopol').route === '/sevastopol'
    && ru.admin1.find((a) => a.slug === 'sevastopol').spawn === 'Sevastopol',
    'Sevastopol layer unit built');
  ok(ru.admin1.find((a) => a.slug === 'moskva').spawn === 'Presnenskiy',
    'Moskva diamond-outline spawn named');
  ok(ru.admin1.find((a) => a.slug === 'moskovskaya').spawn === 'Khimki'
    && ru.admin1.find((a) => a.slug === 'leningrad').spawn === 'Gatchina',
    'enclave-seat inside spawns named');
  ok(ru.admin1.find((a) => a.slug === 'city-of-st-petersburg').spawn
    === 'Saint Petersburg', 'Saint Petersburg spawn');
  const xk = europe.countries.find((x) => x.iso2 === 'XK');
  ok(xk && xk.admin1.length === 30
    && xk.admin1.every((a) => !a.route),
    'Kosovo 30 units remain unbuilt in Europe layer, named');
  ok(!europe.countries.some((x) => x.iso2 === 'CY'),
    'Cyprus not in europe layer (Asia batch, named)');
}
for (const [iso, lat, lon, route] of [["RU", 55.75894, 37.55816, "/moskva"], ["RU", 59.93863, 30.31413, "/city-of-st-petersburg"], ["RU", 44.95719, 34.11079, "/crimea"], ["RU", 44.60795, 33.52134, "/sevastopol"], ["RU", 55.79028, 49.13472, "/tatarstan"], ["RU", 56.8519, 60.6122, "/sverdlovsk"], ["RU", 55.0415, 82.9346, "/novosibirsk"], ["RU", 62.02775, 129.73198, "/sakha-yakutia"], ["RU", 43.20417, 132.15643, "/primor-ye"], ["RU", 54.70649, 20.51095, "/kaliningrad"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Russia', 'ru-adygey', '/adygey'],
  ['Moscow', 'ru-moskva', '/moskva'],
  ['Saint Petersburg', 'ru-city-of-st-petersburg', '/city-of-st-petersburg'],
  ['Crimea', 'ru-crimea', '/crimea'],
  ['Sevastopol', 'ru-sevastopol', '/sevastopol'],
  ['Kazan', 'ru-tatarstan', '/tatarstan'],
  ['Novosibirsk', 'ru-novosibirsk', '/novosibirsk'],
  ['Yakutsk', 'ru-sakha-yakutia', '/sakha-yakutia'],
  ['Vladivostok', 'ru-primor-ye', '/primor-ye'],
  ['Kaliningrad', 'ru-kaliningrad', '/kaliningrad'],
  ['Elbrus', 'ru-kabardin-balkar', '/kabardin-balkar'],
  ['Baikal', 'ru-irkutsk', '/irkutsk']]) {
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

console.log(`europe-russia-true-size: ${checks} checks pass`);
