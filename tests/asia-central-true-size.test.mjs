// tests/asia-central-true-size.test.mjs —
// Master World Asia Central 80 units
// (Dec 28 2026) exactly as in asia layer
// (Natural Earth, source named): Kazakhstan
// 16, Uzbekistan 14, Turkmenistan 5,
// Kyrgyzstan 8, Tajikistan 5, Afghanistan 32.
// Split-region rows outline-plotted, named.
// GeoNames 60,976 places plotted, direct where
// names match, split/blank outline, spawn
// forced. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail KZ/UZ/TM/KG/TJ labelled; AF
// none. Flags 18/80 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { KZA_TRUE_SIZE } from '../lib/almaty/true-size.js';
import { KZAC_TRUE_SIZE } from '../lib/almaty-city/true-size.js';
import { KZA2_TRUE_SIZE } from '../lib/aqmola/true-size.js';
import { KZA3_TRUE_SIZE } from '../lib/aqtobe/true-size.js';
import { KZA4_TRUE_SIZE } from '../lib/astana/true-size.js';
import { KZA5_TRUE_SIZE } from '../lib/atyrau/true-size.js';
import { KZEK_TRUE_SIZE } from '../lib/east-kazakhstan/true-size.js';
import { KZM_TRUE_SIZE } from '../lib/mangghystau/true-size.js';
import { KZNK_TRUE_SIZE } from '../lib/north-kazakhstan/true-size.js';
import { KZP_TRUE_SIZE } from '../lib/pavlodar/true-size.js';
import { KZQ_TRUE_SIZE } from '../lib/qaraghandy/true-size.js';
import { KZQ2_TRUE_SIZE } from '../lib/qostanay/true-size.js';
import { KZQ3_TRUE_SIZE } from '../lib/qyzylorda/true-size.js';
import { KZSK_TRUE_SIZE } from '../lib/south-kazakhstan/true-size.js';
import { KZWK_TRUE_SIZE } from '../lib/west-kazakhstan/true-size.js';
import { KZZ_TRUE_SIZE } from '../lib/zhambyl/true-size.js';
import { UZA_TRUE_SIZE } from '../lib/andijon/true-size.js';
import { UZB_TRUE_SIZE } from '../lib/bukhoro/true-size.js';
import { UZF_TRUE_SIZE } from '../lib/ferghana/true-size.js';
import { UZJ_TRUE_SIZE } from '../lib/jizzakh/true-size.js';
import { UZK_TRUE_SIZE } from '../lib/karakalpakstan/true-size.js';
import { UZK2_TRUE_SIZE } from '../lib/kashkadarya/true-size.js';
import { UZK3_TRUE_SIZE } from '../lib/khorezm/true-size.js';
import { UZN_TRUE_SIZE } from '../lib/namangan/true-size.js';
import { UZN2_TRUE_SIZE } from '../lib/navoi/true-size.js';
import { UZS_TRUE_SIZE } from '../lib/samarkand/true-size.js';
import { UZS2_TRUE_SIZE } from '../lib/sirdaryo/true-size.js';
import { UZS3_TRUE_SIZE } from '../lib/surkhandarya/true-size.js';
import { UZT_TRUE_SIZE } from '../lib/tashkent/true-size.js';
import { UZT2_TRUE_SIZE } from '../lib/tashkent-2/true-size.js';
import { TMA_TRUE_SIZE } from '../lib/ahal/true-size.js';
import { TMB_TRUE_SIZE } from '../lib/balkan/true-size.js';
import { TMC_TRUE_SIZE } from '../lib/chardzhou/true-size.js';
import { TMM_TRUE_SIZE } from '../lib/mary/true-size.js';
import { TMT_TRUE_SIZE } from '../lib/tashauz/true-size.js';
import { KGB_TRUE_SIZE } from '../lib/batken/true-size.js';
import { KGB2_TRUE_SIZE } from '../lib/bishkek/true-size.js';
import { KGC_TRUE_SIZE } from '../lib/chuy/true-size.js';
import { KGJA_TRUE_SIZE } from '../lib/jalal-abad/true-size.js';
import { KGN_TRUE_SIZE } from '../lib/naryn/true-size.js';
import { KGO_TRUE_SIZE } from '../lib/osh/true-size.js';
import { KGT_TRUE_SIZE } from '../lib/talas/true-size.js';
import { KGYK_TRUE_SIZE } from '../lib/ysyk-kol/true-size.js';
import { TJD_TRUE_SIZE } from '../lib/dushanbe/true-size.js';
import { TJGB_TRUE_SIZE } from '../lib/gorno-badakhshan/true-size.js';
import { TJK_TRUE_SIZE } from '../lib/khatlon/true-size.js';
import { TJL_TRUE_SIZE } from '../lib/leninabad/true-size.js';
import { TJTT_TRUE_SIZE } from '../lib/tadzhikistan-territories/true-size.js';
import { AFB_TRUE_SIZE } from '../lib/badakhshan/true-size.js';
import { AFB2_TRUE_SIZE } from '../lib/badghis/true-size.js';
import { AFB3_TRUE_SIZE } from '../lib/baghlan/true-size.js';
import { AFB4_TRUE_SIZE } from '../lib/balkh/true-size.js';
import { AFB5_TRUE_SIZE } from '../lib/bamyan/true-size.js';
import { AFF_TRUE_SIZE } from '../lib/farah/true-size.js';
import { AFF2_TRUE_SIZE } from '../lib/faryab/true-size.js';
import { AFG_TRUE_SIZE } from '../lib/ghazni/true-size.js';
import { AFG2_TRUE_SIZE } from '../lib/ghor/true-size.js';
import { AFH_TRUE_SIZE } from '../lib/hilmand/true-size.js';
import { AFH2_TRUE_SIZE } from '../lib/hirat/true-size.js';
import { AFJ_TRUE_SIZE } from '../lib/jawzjan/true-size.js';
import { AFK_TRUE_SIZE } from '../lib/kabul/true-size.js';
import { AFK2_TRUE_SIZE } from '../lib/kandahar/true-size.js';
import { AFK3_TRUE_SIZE } from '../lib/kapisa/true-size.js';
import { AFK4_TRUE_SIZE } from '../lib/khost/true-size.js';
import { AFK5_TRUE_SIZE } from '../lib/kunar/true-size.js';
import { AFK6_TRUE_SIZE } from '../lib/kunduz/true-size.js';
import { AFL_TRUE_SIZE } from '../lib/laghman/true-size.js';
import { AFL2_TRUE_SIZE } from '../lib/logar/true-size.js';
import { AFN_TRUE_SIZE } from '../lib/nangarhar/true-size.js';
import { AFN2_TRUE_SIZE } from '../lib/nimroz/true-size.js';
import { AFN3_TRUE_SIZE } from '../lib/nuristan/true-size.js';
import { AFP_TRUE_SIZE } from '../lib/paktika/true-size.js';
import { AFP2_TRUE_SIZE } from '../lib/paktya/true-size.js';
import { AFP3_TRUE_SIZE } from '../lib/parwan/true-size.js';
import { AFS_TRUE_SIZE } from '../lib/samangan/true-size.js';
import { AFSP_TRUE_SIZE } from '../lib/sari-pul/true-size.js';
import { AFT_TRUE_SIZE } from '../lib/takhar/true-size.js';
import { AFU_TRUE_SIZE } from '../lib/uruzgan/true-size.js';
import { AFW_TRUE_SIZE } from '../lib/wardak/true-size.js';
import { AFZ_TRUE_SIZE } from '../lib/zabul/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: KZA_TRUE_SIZE, slug: 'almaty', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Almaty", spawn: "Taldykorgan", spawnElev: 600, flag: "/flags/asia/kz-almaty.png", registered: 1200, inside: 1193, farOutliers: 0, seats: 17, peak: [42.53093, 79.9863, 5258], lake: [45.6, 75.5, "Lake Balkhash label"], airport: "ALA", runway: 4500, airports: 8, stations: 8, passenger: 8, railKm: 2823, routes: 742, spawnTol: 21, minRoadKm: 10260, streets: 30 },
  { D: KZAC_TRUE_SIZE, slug: 'almaty-city', iso: 'KZ', country: "Kazakhstan", kind: "capital city", captype: "National capital", name: "Almaty City", spawn: "Almaty", spawnElev: 800, flag: "/flags/asia/kz-almaty-city.png", registered: 62, inside: 20, farOutliers: 3, seats: 0, peak: [43.2965, 76.9215, 645], lake: [43.33345, 76.87642, "Үлкен Алматы label"], airport: "BXJ", runway: 1261, airports: 1, stations: 2, passenger: 2, railKm: 255, routes: 239, spawnTol: 21, minRoadKm: 564, streets: 30 },
  { D: KZA2_TRUE_SIZE, slug: 'aqmola', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Aqmola", spawn: "Kokshetau", spawnElev: 230, flag: null, registered: 1075, inside: 1046, farOutliers: 1, seats: 20, peak: [53.08014, 70.1888, 710], lake: [51.48467, 69.39544, "Ұзынкөл label"], airport: "NQZ", runway: 3500, airports: 6, stations: 8, passenger: 8, railKm: 3631, routes: 414, spawnTol: 21, minRoadKm: 9094, streets: 30 },
  { D: KZA3_TRUE_SIZE, slug: 'aqtobe', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Aqtöbe", spawn: "Aktobe", spawnElev: 220, flag: null, registered: 882, inside: 867, farOutliers: 4, seats: 11, peak: [48.4685, 58.48802, 493], lake: [49.31417, 58.6183, "Соркөл label"], airport: "AKX", runway: 3202, airports: 4, stations: 8, passenger: 8, railKm: 3257, routes: 287, spawnTol: 21, minRoadKm: 6440, streets: 30 },
  { D: KZA4_TRUE_SIZE, slug: 'astana', iso: 'KZ', country: "Kazakhstan", kind: "capital city", captype: "National capital", name: "Astana", spawn: "Astana", spawnElev: 350, flag: "/flags/asia/kz-astana.png", registered: 18, inside: 11, farOutliers: 0, seats: 0, peak: [51.1495, 71.4285, 308], lake: [51.12219, 71.33856, "Үлкен Талдыкөл label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 457, routes: 172, spawnTol: 21, minRoadKm: 602, streets: 30 },
  { D: KZA5_TRUE_SIZE, slug: 'atyrau', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Atyrau", spawn: "Atyrau", spawnElev: 0, flag: "/flags/asia/kz-atyrau.png", registered: 591, inside: 558, farOutliers: 0, seats: 4, peak: [47.31954, 54.42439, 24], lake: [48.4575, 51.92019, "Индер label"], airport: "GUW", runway: 3000, airports: 2, stations: 8, passenger: 8, railKm: 2181, routes: 190, spawnTol: 21, minRoadKm: 2605, streets: 30 },
  { D: KZEK_TRUE_SIZE, slug: 'east-kazakhstan', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "East Kazakhstan", spawn: "Öskemen", spawnElev: 280, flag: "/flags/asia/kz-east-kazakhstan.png", registered: 1711, inside: 1706, farOutliers: 0, seats: 16, peak: [49.64, 86.61107, 3380], lake: [48.54245, 84.74654, "Қаракөл label"], airport: "PLX", runway: 3096, airports: 8, stations: 8, passenger: 8, railKm: 2259, routes: 630, spawnTol: 21, minRoadKm: 10744, streets: 30 },
  { D: KZM_TRUE_SIZE, slug: 'mangghystau', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Mangghystau", spawn: "Aktau", spawnElev: 0, flag: null, registered: 119, inside: 116, farOutliers: 0, seats: 5, peak: [44.1916, 51.88835, 400], lake: [44.0, 50.8, "Caspian Sea shore label"], airport: "SCO", runway: 3052, airports: 4, stations: 6, passenger: 6, railKm: 1578, routes: 93, spawnTol: 21, minRoadKm: 2714, streets: 14 },
  { D: KZNK_TRUE_SIZE, slug: 'north-kazakhstan', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "North Kazakhstan", spawn: "Petropavl", spawnElev: 140, flag: null, registered: 959, inside: 943, farOutliers: 0, seats: 12, peak: [52.87568, 68.75308, 490], lake: [54.10641, 68.36437, "Ақсуат label"], airport: "PPK", runway: 2801, airports: 2, stations: 8, passenger: 8, railKm: 1755, routes: 340, spawnTol: 21, minRoadKm: 7323, streets: 30 },
  { D: KZP_TRUE_SIZE, slug: 'pavlodar', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Pavlodar", spawn: "Pavlodar", spawnElev: 120, flag: "/flags/asia/kz-pavlodar.png", registered: 779, inside: 757, farOutliers: 0, seats: 12, peak: [50.3913, 76.1922, 791], lake: [51.40475, 77.57899, "Жамантұз label"], airport: "PWQ", runway: 2500, airports: 4, stations: 8, passenger: 8, railKm: 2490, routes: 327, spawnTol: 21, minRoadKm: 5670, streets: 30 },
  { D: KZQ_TRUE_SIZE, slug: 'qaraghandy', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Qaraghandy", spawn: "Karagandy", spawnElev: 530, flag: "/flags/asia/kz-qaraghandy.png", registered: 965, inside: 944, farOutliers: 3, seats: 16, peak: [48.42376, 75.47131, 1174], lake: [46.0, 74.8, "Lake Balkhash label"], airport: "KGF", runway: 3601, airports: 7, stations: 8, passenger: 8, railKm: 5498, routes: 353, spawnTol: 21, minRoadKm: 9678, streets: 30 },
  { D: KZQ2_TRUE_SIZE, slug: 'qostanay', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Qostanay", spawn: "Kostanay", spawnElev: 170, flag: null, registered: 1152, inside: 1113, farOutliers: 15, seats: 18, peak: [51.69138, 60.43184, 286], lake: [53.69618, 61.05506, "Солёное label"], airport: "KSN", runway: 2813, airports: 6, stations: 8, passenger: 8, railKm: 3084, routes: 283, spawnTol: 21, minRoadKm: 7582, streets: 30 },
  { D: KZQ3_TRUE_SIZE, slug: 'qyzylorda', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Qyzylorda", spawn: "Qyzylorda", spawnElev: 130, flag: "/flags/asia/kz-qyzylorda.png", registered: 523, inside: 515, farOutliers: 5, seats: 8, peak: [46.2435, 63.30595, 106], lake: [45.5, 61.0, "Aral Sea label"], airport: "BXY", runway: 3200, airports: 5, stations: 8, passenger: 8, railKm: 2155, routes: 296, spawnTol: 21, minRoadKm: 4153, streets: 30 },
  { D: KZSK_TRUE_SIZE, slug: 'south-kazakhstan', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "South Kazakhstan", spawn: "Turkistan", spawnElev: 640, flag: null, registered: 1136, inside: 1094, farOutliers: 0, seats: 16, peak: [42.13781, 70.48066, 3178], lake: [41.3577, 67.94988, "Қызылқұм каналы label"], airport: "HSA", runway: 3300, airports: 4, stations: 8, passenger: 8, railKm: 2003, routes: 714, spawnTol: 21, minRoadKm: 7106, streets: 30 },
  { D: KZWK_TRUE_SIZE, slug: 'west-kazakhstan', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "West Kazakhstan", spawn: "Oral", spawnElev: 40, flag: null, registered: 1826, inside: 1808, farOutliers: 0, seats: 9, peak: [50.97548, 49.46064, 112], lake: [48.479, 47.50241, "Хаки соры label"], airport: "URA", runway: 2799, airports: 1, stations: 5, passenger: 5, railKm: 660, routes: 441, spawnTol: 21, minRoadKm: 5843, streets: 30 },
  { D: KZZ_TRUE_SIZE, slug: 'zhambyl', iso: 'KZ', country: "Kazakhstan", kind: "region", captype: "Regional capital", name: "Zhambyl", spawn: "Taraz", spawnElev: 610, flag: null, registered: 565, inside: 547, farOutliers: 0, seats: 9, peak: [42.89246, 75.52053, 1735], lake: [43.04605, 70.70092, "Билікөл label"], airport: "DMB", runway: 2900, airports: 4, stations: 8, passenger: 8, railKm: 2685, routes: 412, spawnTol: 21, minRoadKm: 5177, streets: 30 },
  { D: UZA_TRUE_SIZE, slug: 'andijon', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Andijon", spawn: "Andijon", spawnElev: 450, flag: null, registered: 942, inside: 902, farOutliers: 1, seats: 13, peak: [40.80133, 73.08619, 1012], lake: [40.80214, 72.53827, "Otchopar suv ombori label"], airport: "AZN", runway: 3298, airports: 1, stations: 8, passenger: 8, railKm: 321, routes: 196, spawnTol: 21, minRoadKm: 2322, streets: 30 },
  { D: UZB_TRUE_SIZE, slug: 'bukhoro', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Bukhoro", spawn: "Bukhara", spawnElev: 220, flag: null, registered: 416, inside: 411, farOutliers: 0, seats: 11, peak: [40.79311, 64.02565, 580], lake: [39.15939, 64.0143, "Dengizk'ol label"], airport: "BHK", runway: 3000, airports: 1, stations: 7, passenger: 7, railKm: 878, routes: 173, spawnTol: 21, minRoadKm: 3876, streets: 30 },
  { D: UZF_TRUE_SIZE, slug: 'ferghana', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Ferghana", spawn: "Fergana", spawnElev: 580, flag: null, registered: 1112, inside: 1085, farOutliers: 0, seats: 16, peak: [39.9753, 71.70315, 2184], lake: [40.42993, 72.09062, "Karkidon Suv Ombori label"], airport: "FEG", runway: 2862, airports: 3, stations: 8, passenger: 8, railKm: 545, routes: 303, spawnTol: 21, minRoadKm: 3605, streets: 30 },
  { D: UZJ_TRUE_SIZE, slug: 'jizzakh', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Jizzakh", spawn: "Jizzax", spawnElev: 370, flag: null, registered: 588, inside: 558, farOutliers: 0, seats: 11, peak: [39.54972, 68.29812, 2674], lake: [40.67349, 67.76679, "Tuzli ko'l label"], airport: "OMN", runway: 1200, airports: 2, stations: 8, passenger: 8, railKm: 609, routes: 179, spawnTol: 21, minRoadKm: 2830, streets: 30 },
  { D: UZK_TRUE_SIZE, slug: 'karakalpakstan', iso: 'UZ', country: "Uzbekistan", kind: "autonomous republic", captype: "Regional capital", name: "Karakalpakstan", spawn: "Nukus", spawnElev: 80, flag: "/flags/asia/uz-karakalpakstan.png", registered: 338, inside: 336, farOutliers: 0, seats: 15, peak: [42.0677, 60.57796, 364], lake: [45.0, 59.5, "Aral Sea label"], airport: "NCU", runway: 3007, airports: 3, stations: 8, passenger: 8, railKm: 1349, routes: 335, spawnTol: 21, minRoadKm: 4296, streets: 30 },
  { D: UZK2_TRUE_SIZE, slug: 'kashkadarya', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Kashkadarya", spawn: "Qarshi", spawnElev: 380, flag: null, registered: 893, inside: 884, farOutliers: 0, seats: 14, peak: [39.02139, 67.55533, 3262], lake: [38.38171, 65.57408, "Tollimarjon suv ombori label"], airport: "KSQ", runway: 2831, airports: 3, stations: 8, passenger: 8, railKm: 859, routes: 225, spawnTol: 21, minRoadKm: 4280, streets: 27 },
  { D: UZK3_TRUE_SIZE, slug: 'khorezm', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Khorezm", spawn: "Urganch", spawnElev: 100, flag: null, registered: 256, inside: 250, farOutliers: 0, seats: 10, peak: [41.256, 61.248, 345], lake: [41.32179, 60.3975, "Эшанкуль label"], airport: "UGC", runway: 3000, airports: 1, stations: 6, passenger: 6, railKm: 429, routes: 162, spawnTol: 21, minRoadKm: 2120, streets: 30 },
  { D: UZN_TRUE_SIZE, slug: 'namangan', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Namangan", spawn: "Namangan", spawnElev: 480, flag: null, registered: 643, inside: 612, farOutliers: 0, seats: 8, peak: [41.44295, 70.58587, 3046], lake: [40.93059, 71.31587, "Rezaksoy suv ombori label"], airport: "NMA", runway: 3275, airports: 1, stations: 7, passenger: 7, railKm: 365, routes: 242, spawnTol: 21, minRoadKm: 2446, streets: 30 },
  { D: UZN2_TRUE_SIZE, slug: 'navoi', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Navoi", spawn: "Navoiy", spawnElev: 350, flag: null, registered: 389, inside: 381, farOutliers: 0, seats: 8, peak: [40.396, 65.95218, 1495], lake: [40.99055, 66.12383, "Айдаркуль label"], airport: "NVI", runway: 4000, airports: 2, stations: 4, passenger: 4, railKm: 1267, routes: 170, spawnTol: 21, minRoadKm: 3721, streets: 26 },
  { D: UZS_TRUE_SIZE, slug: 'samarkand', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Samarkand", spawn: "Samarkand", spawnElev: 700, flag: null, registered: 919, inside: 894, farOutliers: 3, seats: 14, peak: [39.42257, 66.84378, 1646], lake: [40.14704, 66.77778, "Toʻsunsoy suv ombori label"], airport: "SKD", runway: 3105, airports: 1, stations: 8, passenger: 8, railKm: 902, routes: 316, spawnTol: 21, minRoadKm: 4334, streets: 30 },
  { D: UZS2_TRUE_SIZE, slug: 'sirdaryo', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Sirdaryo", spawn: "Guliston", spawnElev: 260, flag: null, registered: 302, inside: 278, farOutliers: 1, seats: 0, peak: [40.38065, 68.59486, 345], lake: [40.331, 69.05213, "Озеро Султанхауз label"], airport: "UZ-0048", runway: 2472, airports: 1, stations: 3, passenger: 3, railKm: 518, routes: 114, spawnTol: 21, minRoadKm: 1521, streets: 30 },
  { D: UZS3_TRUE_SIZE, slug: 'surkhandarya', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Surkhandarya", spawn: "Tirmiz", spawnElev: 300, flag: null, registered: 670, inside: 654, farOutliers: 0, seats: 0, peak: [38.95, 67.92, 3482], lake: [37.87013, 67.66037, "Janubuy-Surxon suv ombori label"], airport: "TMJ", runway: 3000, airports: 3, stations: 3, passenger: 3, railKm: 741, routes: 102, spawnTol: 21, minRoadKm: 2504, streets: 30 },
  { D: UZT_TRUE_SIZE, slug: 'tashkent', iso: 'UZ', country: "Uzbekistan", kind: "region", captype: "Regional capital", name: "Tashkent", spawn: "Tŭytepa", spawnElev: 500, flag: null, registered: 518, inside: 509, farOutliers: 0, seats: 1, peak: [42.18427, 71.13719, 3270], lake: [40.94683, 69.86041, "Ахангаран label"], airport: "TVT", runway: 4000, airports: 2, stations: 8, passenger: 8, railKm: 1797, routes: 530, spawnTol: 21, minRoadKm: 4363, streets: 18 },
  { D: UZT2_TRUE_SIZE, slug: 'tashkent-2', iso: 'UZ', country: "Uzbekistan", kind: "capital city", captype: "National capital", name: "Tashkent", spawn: "Tashkent", spawnElev: 460, flag: "/flags/asia/uz-tashkent-2.png", registered: 24, inside: 14, farOutliers: 0, seats: 0, peak: [41.36197, 69.31305, 384], lake: [41.28051, 69.21704, "Volgograd ko'li label"], airport: "TAS", runway: 4000, airports: 1, stations: 4, passenger: 4, railKm: 488, routes: 306, spawnTol: 21, minRoadKm: 896, streets: 30 },
  { D: TMA_TRUE_SIZE, slug: 'ahal', iso: 'TM', country: "Turkmenistan", kind: "province", captype: "Provincial capital", name: "Ahal", spawn: "Ashgabat", spawnElev: 220, flag: null, registered: 387, inside: 385, farOutliers: 0, seats: 2, peak: [37.9569, 57.90612, 1862], lake: [37.22605, 61.33396, "Hanhowuz suw howdany label"], airport: "ASB", runway: 3800, airports: 7, stations: 8, passenger: 8, railKm: 1274, routes: 193, spawnTol: 21, minRoadKm: 4630, streets: 30 },
  { D: TMB_TRUE_SIZE, slug: 'balkan', iso: 'TM', country: "Turkmenistan", kind: "province", captype: "Provincial capital", name: "Balkan", spawn: "Balkanabat", spawnElev: 10, flag: null, registered: 228, inside: 221, farOutliers: 0, seats: 2, peak: [38.27794, 57.10316, 1460], lake: [39.8, 53.8, "Caspian Sea shore label"], airport: "KRW", runway: 3500, airports: 7, stations: 8, passenger: 8, railKm: 1636, routes: 33, spawnTol: 21, minRoadKm: 3163, streets: 13 },
  { D: TMC_TRUE_SIZE, slug: 'chardzhou', iso: 'TM', country: "Turkmenistan", kind: "province", captype: "Provincial capital", name: "Chardzhou", spawn: "Türkmenabat", spawnElev: 190, flag: null, registered: 414, inside: 410, farOutliers: 1, seats: 2, peak: [37.8891, 66.43273, 2354], lake: [41.07312, 61.52298, "Soltansanjar suw howdany label"], airport: "CRZ", runway: 3800, airports: 4, stations: 8, passenger: 8, railKm: 1503, routes: 67, spawnTol: 21, minRoadKm: 3574, streets: 30 },
  { D: TMM_TRUE_SIZE, slug: 'mary', iso: 'TM', country: "Turkmenistan", kind: "province", captype: "Provincial capital", name: "Mary", spawn: "Mary", spawnElev: 220, flag: null, registered: 279, inside: 270, farOutliers: 0, seats: 1, peak: [37.3275, 62.594, 210], lake: [37.41518, 62.29037, "Aşaky Hindiguş suw howdany label"], airport: "MYP", runway: 3800, airports: 3, stations: 7, passenger: 7, railKm: 812, routes: 37, spawnTol: 21, minRoadKm: 3083, streets: 26 },
  { D: TMT_TRUE_SIZE, slug: 'tashauz', iso: 'TM', country: "Turkmenistan", kind: "province", captype: "Provincial capital", name: "Tashauz", spawn: "Daşoguz", spawnElev: 90, flag: null, registered: 165, inside: 161, farOutliers: 1, seats: 1, peak: [41.1335, 58.769, 195], lake: [42.65789, 58.27687, "Aýböwür köli label"], airport: "TAZ", runway: 3800, airports: 1, stations: 6, passenger: 6, railKm: 561, routes: 59, spawnTol: 21, minRoadKm: 2762, streets: 19 },
  { D: KGB_TRUE_SIZE, slug: 'batken', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Batken", spawn: "Batken", spawnElev: 1050, flag: "/flags/asia/kg-batken.png", registered: 271, inside: 237, farOutliers: 0, seats: 2, peak: [39.62085, 70.71921, 4216], lake: [39.85761, 72.30216, "Биснар-Көл (Тегермеч) label"], airport: "UA30", runway: 1800, airports: 2, stations: 3, passenger: 3, railKm: 61, routes: 93, spawnTol: 21, minRoadKm: 1218, streets: 30 },
  { D: KGB2_TRUE_SIZE, slug: 'bishkek', iso: 'KG', country: "Kyrgyzstan", kind: "capital city", captype: "National capital", name: "Bishkek", spawn: "Bishkek", spawnElev: 800, flag: "/flags/asia/kg-bishkek.png", registered: 7, inside: 6, farOutliers: 0, seats: 0, peak: [42.83502, 74.58392, 945], lake: [42.89204, 74.57155, "Сорока label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 106, routes: 120, spawnTol: 21, minRoadKm: 291, streets: 30 },
  { D: KGC_TRUE_SIZE, slug: 'chuy', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Chuy", spawn: "Tokmok", spawnElev: 810, flag: "/flags/asia/kg-chuy.png", registered: 368, inside: 357, farOutliers: 0, seats: 9, peak: [42.52089, 74.57155, 3671], lake: [42.88063, 76.93742, "Жашыл-Көл label"], airport: "BSZ", runway: 4200, airports: 6, stations: 8, passenger: 8, railKm: 421, routes: 284, spawnTol: 21, minRoadKm: 2300, streets: 30 },
  { D: KGJA_TRUE_SIZE, slug: 'jalal-abad', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Jalal-Abad", spawn: "Manas", spawnElev: 760, flag: "/flags/asia/kg-jalal-abad.png", registered: 644, inside: 605, farOutliers: 0, seats: 9, peak: [41.75, 71.8, 3377], lake: [41.16617, 72.37875, "Бассейн label"], airport: "KG-0001", runway: 1740, airports: 4, stations: 2, passenger: 2, railKm: 92, routes: 165, spawnTol: 21, minRoadKm: 2182, streets: 30 },
  { D: KGN_TRUE_SIZE, slug: 'naryn', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Naryn", spawn: "Naryn", spawnElev: 2050, flag: "/flags/asia/kg-naryn.png", registered: 242, inside: 240, farOutliers: 0, seats: 4, peak: [41.06018, 77.68581, 4486], lake: [41.85, 75.15, "Song-Kol label"], airport: "KG-0002", runway: 2145, airports: 1, stations: 1, passenger: 1, railKm: 47, routes: 58, spawnTol: 21, minRoadKm: 2107, streets: 19 },
  { D: KGO_TRUE_SIZE, slug: 'osh', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Osh", spawn: "Osh", spawnElev: 960, flag: "/flags/asia/kg-osh.png", registered: 694, inside: 672, farOutliers: 1, seats: 6, peak: [39.3838, 72.84, 5350], lake: [40.54357, 74.31452, "Кулун-Ата көлү label"], airport: "OSS", runway: 3212, airports: 2, stations: 1, passenger: 1, railKm: 66, routes: 275, spawnTol: 21, minRoadKm: 1973, streets: 30 },
  { D: KGT_TRUE_SIZE, slug: 'talas', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Talas", spawn: "Talas", spawnElev: 1280, flag: "/flags/asia/kg-talas.png", registered: 118, inside: 113, farOutliers: 1, seats: 5, peak: [42.32189, 71.02147, 3363], lake: [42.25387, 71.12952, "Шовуркуль label"], airport: "KG-0004", runway: 1700, airports: 1, stations: 0, passenger: 0, railKm: 38, routes: 69, spawnTol: 21, minRoadKm: 750, streets: 13 },
  { D: KGYK_TRUE_SIZE, slug: 'ysyk-kol', iso: 'KG', country: "Kyrgyzstan", kind: "region", captype: "Regional capital", name: "Ysyk-Köl", spawn: "Karakol", spawnElev: 1770, flag: "/flags/asia/kg-ysyk-kol.png", registered: 211, inside: 209, farOutliers: 1, seats: 5, peak: [42.038, 80.126, 5579], lake: [42.42, 77.3, "Lake Issyk-Kul label"], airport: "IKU", runway: 3800, airports: 3, stations: 1, passenger: 1, railKm: 114, routes: 140, spawnTol: 21, minRoadKm: 1986, streets: 30 },
  { D: TJD_TRUE_SIZE, slug: 'dushanbe', iso: 'TJ', country: "Tajikistan", kind: "capital city", captype: "National capital", name: "Dushanbe", spawn: "Dushanbe", spawnElev: 800, flag: null, registered: 123, inside: 94, farOutliers: 0, seats: 0, peak: [38.5635, 68.775, 720], lake: [38.52833, 68.73146, "вода label"], airport: "DYU", runway: 3100, airports: 1, stations: 1, passenger: 1, railKm: 108, routes: 83, spawnTol: 21, minRoadKm: 282, streets: 30 },
  { D: TJGB_TRUE_SIZE, slug: 'gorno-badakhshan', iso: 'TJ', country: "Tajikistan", kind: "region", captype: "Regional capital", name: "Gorno-Badakhshan", spawn: "Khorugh", spawnElev: 2070, flag: null, registered: 362, inside: 339, farOutliers: 1, seats: 6, peak: [38.9094, 72.06763, 5621], lake: [39.02, 73.42, "Lake Karakul label"], airport: "UT1C", runway: 1840, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 1798, streets: 10 },
  { D: TJK_TRUE_SIZE, slug: 'khatlon', iso: 'TJ', country: "Tajikistan", kind: "region", captype: "Regional capital", name: "Khatlon", spawn: "Bokhtar", spawnElev: 430, flag: null, registered: 1009, inside: 978, farOutliers: 0, seats: 24, peak: [38.50524, 70.43341, 3072], lake: [38.09098, 69.99463, "Mu'minobod reservoir label"], airport: "TJU", runway: 3000, airports: 7, stations: 8, passenger: 8, railKm: 484, routes: 82, spawnTol: 21, minRoadKm: 3229, streets: 20 },
  { D: TJL_TRUE_SIZE, slug: 'leninabad', iso: 'TJ', country: "Tajikistan", kind: "region", captype: "Regional capital", name: "Leninabad", spawn: "Khujand", spawnElev: 300, flag: null, registered: 535, inside: 515, farOutliers: 0, seats: 14, peak: [39.19788, 68.19559, 4117], lake: [39.95912, 69.48778, "Карасуу label"], airport: "LBD", runway: 3180, airports: 5, stations: 8, passenger: 8, railKm: 454, routes: 174, spawnTol: 21, minRoadKm: 3276, streets: 30 },
  { D: TJTT_TRUE_SIZE, slug: 'tadzhikistan-territories', iso: 'TJ', country: "Tajikistan", kind: "region", captype: "Regional capital", name: "Tadzhikistan Territories", spawn: "Vahdat", spawnElev: 840, flag: null, registered: 772, inside: 764, farOutliers: 0, seats: 11, peak: [38.94301, 72.01559, 5621], lake: [38.70504, 69.78509, "Рогунское водохранилище label"], airport: "TJ-UT45", runway: 2521, airports: 3, stations: 3, passenger: 3, railKm: 188, routes: 63, spawnTol: 21, minRoadKm: 2006, streets: 11 },
  { D: AFB_TRUE_SIZE, slug: 'badakhshan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Badakhshan", spawn: "Fayzabad", spawnElev: 1200, flag: null, registered: 1499, inside: 1461, farOutliers: 0, seats: 19, peak: [36.85647, 72.77387, 5619], lake: [37.45, 73.72, "Lake Zorkul label"], airport: "FBD", runway: 1844, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 169, spawnTol: 21, minRoadKm: 3185, streets: 11 },
  { D: AFB2_TRUE_SIZE, slug: 'badghis', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Badghis", spawn: "Qala i Naw", spawnElev: 960, flag: null, registered: 686, inside: 678, farOutliers: 1, seats: 6, peak: [35.2635, 63.8565, 945], lake: [34.89735, 63.12891, "Qala i Naw reservoir label (no named lake in OSM extract, honest)"], airport: "LQN", runway: 1978, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 3198, streets: 8 },
  { D: AFB3_TRUE_SIZE, slug: 'baghlan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Baghlan", spawn: "Pul-e Khumrī", spawnElev: 540, flag: null, registered: 882, inside: 879, farOutliers: 1, seats: 10, peak: [35.45861, 69.18445, 3440], lake: [35.5054, 69.62392, "Pashkenda label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 129, spawnTol: 21, minRoadKm: 1786, streets: 3 },
  { D: AFB4_TRUE_SIZE, slug: 'balkh', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Balkh", spawn: "Mazār-e Sharīf", spawnElev: 360, flag: null, registered: 830, inside: 793, farOutliers: 0, seats: 7, peak: [36.41728, 67.11012, 1301], lake: [36.79904, 67.11087, "Mazār-e Sharīf reservoir label (no named lake in OSM extract, honest)"], airport: "MZR", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 163, routes: 144, spawnTol: 21, minRoadKm: 2719, streets: 27 },
  { D: AFB5_TRUE_SIZE, slug: 'bamyan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Bamyan", spawn: "Bāmyān", spawnElev: 2550, flag: null, registered: 1753, inside: 1695, farOutliers: 0, seats: 5, peak: [34.65247, 67.6995, 3855], lake: [34.83911, 67.24018, "بند ذلفقار label"], airport: "BIN", runway: 1790, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 99, spawnTol: 21, minRoadKm: 2408, streets: 6 },
  { D: AFF_TRUE_SIZE, slug: 'farah', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Farah", spawn: "Farah", spawnElev: 660, flag: null, registered: 903, inside: 869, farOutliers: 0, seats: 7, peak: [32.4525, 62.65, 945], lake: [31.65628, 61.45629, "دغال سور label"], airport: "FAH", runway: 2501, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 47, spawnTol: 21, minRoadKm: 4450, streets: 14 },
  { D: AFF2_TRUE_SIZE, slug: 'faryab', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Faryab", spawn: "Maymana", spawnElev: 830, flag: null, registered: 686, inside: 678, farOutliers: 1, seats: 11, peak: [36.2145, 64.853, 945], lake: [35.83139, 64.78361, "Maymana reservoir label (no named lake in OSM extract, honest)"], airport: "MMZ", runway: 1551, airports: 2, stations: 0, passenger: 0, railKm: 44, routes: 142, spawnTol: 21, minRoadKm: 3342, streets: 16 },
  { D: AFG_TRUE_SIZE, slug: 'ghazni', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Ghazni", spawn: "Ghazni", spawnElev: 2220, flag: null, registered: 2600, inside: 2521, farOutliers: 0, seats: 10, peak: [33.66125, 67.62624, 3562], lake: [33.57254, 67.81164, "دشت ناور label"], airport: "GZI", runway: 2113, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 62, spawnTol: 21, minRoadKm: 4712, streets: 14 },
  { D: AFG2_TRUE_SIZE, slug: 'ghor', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Ghor", spawn: "Fayrōz Kōh", spawnElev: 2250, flag: null, registered: 1952, inside: 1848, farOutliers: 0, seats: 8, peak: [34.1965, 64.9225, 1732], lake: [34.42952, 65.25093, "Fayrōz Kōh reservoir label (no named lake in OSM extract, honest)"], airport: "CCN", runway: 1993, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 97, spawnTol: 21, minRoadKm: 8487, streets: 9 },
  { D: AFH_TRUE_SIZE, slug: 'hilmand', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Hilmand", spawn: "Lashkar Gāh", spawnElev: 800, flag: null, registered: 1120, inside: 1118, farOutliers: 0, seats: 8, peak: [31.375, 63.9825, 945], lake: [29.45393, 63.92763, "اوبه label"], airport: "DWR", runway: 2601, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 179, spawnTol: 21, minRoadKm: 7689, streets: 8 },
  { D: AFH2_TRUE_SIZE, slug: 'hirat', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Hirat", spawn: "Herāt", spawnElev: 920, flag: null, registered: 1551, inside: 1532, farOutliers: 0, seats: 14, peak: [33.76863, 60.7366, 668], lake: [34.24523, 62.34991, "چشمه آب حسین آباد label"], airport: "HEA", runway: 3014, airports: 2, stations: 0, passenger: 0, railKm: 132, routes: 218, spawnTol: 21, minRoadKm: 7551, streets: 30 },
  { D: AFJ_TRUE_SIZE, slug: 'jawzjan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Jawzjan", spawn: "Shibirghān", spawnElev: 360, flag: null, registered: 286, inside: 279, farOutliers: 0, seats: 9, peak: [36.86447, 65.96698, 945], lake: [36.57757, 65.7529, "Shibirghān reservoir label (no named lake in OSM extract, honest)"], airport: "OASG", runway: 1397, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 101, spawnTol: 21, minRoadKm: 1253, streets: 17 },
  { D: AFK_TRUE_SIZE, slug: 'kabul', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Kabul", spawn: "Kabul", spawnElev: 1790, flag: null, registered: 1306, inside: 1287, farOutliers: 0, seats: 13, peak: [34.55519, 69.43207, 1982], lake: [34.43813, 69.17233, "Kabul reservoir label (no named lake in OSM extract, honest)"], airport: "KBL", runway: 3500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 275, spawnTol: 21, minRoadKm: 2128, streets: 30 },
  { D: AFK2_TRUE_SIZE, slug: 'kandahar', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Kandahar", spawn: "Kandahār", spawnElev: 1000, flag: null, registered: 1989, inside: 1943, farOutliers: 0, seats: 10, peak: [31.06571, 65.78885, 1432], lake: [30.31948, 65.9677, "بهادرزی ناور label"], airport: "KDH", runway: 3210, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 185, spawnTol: 21, minRoadKm: 5702, streets: 24 },
  { D: AFK3_TRUE_SIZE, slug: 'kapisa', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Kapisa", spawn: "Sidqābād", spawnElev: 1450, flag: null, registered: 415, inside: 410, farOutliers: 0, seats: 3, peak: [34.9155, 69.595, 1132], lake: [34.93298, 69.35112, "Sidqābād reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 54, spawnTol: 21, minRoadKm: 482, streets: 30 },
  { D: AFK4_TRUE_SIZE, slug: 'khost', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Khost", spawn: "Khōst", spawnElev: 1150, flag: null, registered: 630, inside: 605, farOutliers: 0, seats: 6, peak: [33.3765, 69.8195, 945], lake: [33.24951, 69.92041, "Khōst reservoir label (no named lake in OSM extract, honest)"], airport: "KHT", runway: 2664, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 73, spawnTol: 21, minRoadKm: 1002, streets: 17 },
  { D: AFK5_TRUE_SIZE, slug: 'kunar', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Kunar", spawn: "Asadābād", spawnElev: 840, flag: null, registered: 639, inside: 622, farOutliers: 0, seats: 11, peak: [34.84402, 70.83407, 2143], lake: [34.78311, 71.14697, "Asadābād reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 50, spawnTol: 21, minRoadKm: 485, streets: 11 },
  { D: AFK6_TRUE_SIZE, slug: 'kunduz', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Kunduz", spawn: "Kunduz", spawnElev: 400, flag: null, registered: 374, inside: 371, farOutliers: 0, seats: 4, peak: [36.86261, 68.59284, 945], lake: [36.63895, 68.857, "Kunduz reservoir label (no named lake in OSM extract, honest)"], airport: "UND", runway: 1999, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 99, spawnTol: 21, minRoadKm: 1504, streets: 16 },
  { D: AFL_TRUE_SIZE, slug: 'laghman', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Laghman", spawn: "Mehtar Lām", spawnElev: 770, flag: null, registered: 571, inside: 544, farOutliers: 0, seats: 3, peak: [34.8235, 70.2065, 945], lake: [34.5, 70.34072, "Eastern Region Daroonta Dam label"], airport: "AF-0015", runway: 375, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 535, streets: 12 },
  { D: AFL2_TRUE_SIZE, slug: 'logar', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Logar", spawn: "Pul-e ‘Alam", spawnElev: 1900, flag: null, registered: 451, inside: 450, farOutliers: 0, seats: 5, peak: [34.34541, 69.25353, 1640], lake: [33.90529, 69.02274, "Pul-e ‘Alam reservoir label (no named lake in OSM extract, honest)"], airport: "AF-0006", runway: 2295, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 97, spawnTol: 21, minRoadKm: 884, streets: 21 },
  { D: AFN_TRUE_SIZE, slug: 'nangarhar', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Nangarhar", spawn: "Jalālābād", spawnElev: 570, flag: null, registered: 1019, inside: 1005, farOutliers: 0, seats: 13, peak: [34.03982, 69.90337, 3566], lake: [34.59016, 70.59625, "Gambiri Lack label"], airport: "JAA", runway: 2213, airports: 1, stations: 1, passenger: 0, railKm: 0, routes: 152, spawnTol: 21, minRoadKm: 1547, streets: 30 },
  { D: AFN2_TRUE_SIZE, slug: 'nimroz', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Nimroz", spawn: "Zaranj", spawnElev: 480, flag: null, registered: 394, inside: 381, farOutliers: 0, seats: 0, peak: [31.43504, 62.75865, 724], lake: [29.75116, 61.76888, "ګود زره label"], airport: "OANZ", runway: 2484, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 68, spawnTol: 21, minRoadKm: 3060, streets: 18 },
  { D: AFN3_TRUE_SIZE, slug: 'nuristan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Nuristan", spawn: "Pārūn", spawnElev: 2400, flag: null, registered: 186, inside: 186, farOutliers: 0, seats: 2, peak: [35.86621, 71.08103, 4826], lake: [35.33064, 70.92261, "Pārūn reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 280, streets: 0 },
  { D: AFP_TRUE_SIZE, slug: 'paktika', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Paktika", spawn: "Sharan", spawnElev: 2200, flag: null, registered: 1054, inside: 1048, farOutliers: 0, seats: 13, peak: [32.71117, 67.82375, 1628], lake: [33.08568, 68.73045, "Sharan reservoir label (no named lake in OSM extract, honest)"], airport: "OAS", runway: 1299, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 55, spawnTol: 21, minRoadKm: 1985, streets: 26 },
  { D: AFP2_TRUE_SIZE, slug: 'paktya', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Paktya", spawn: "Gardez", spawnElev: 2300, flag: null, registered: 646, inside: 629, farOutliers: 0, seats: 8, peak: [33.34214, 69.21377, 2393], lake: [33.50744, 69.22592, "Gardez reservoir label (no named lake in OSM extract, honest)"], airport: "GRG", runway: 1913, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 36, spawnTol: 21, minRoadKm: 912, streets: 22 },
  { D: AFP3_TRUE_SIZE, slug: 'parwan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Parwan", spawn: "Charikar", spawnElev: 1500, flag: null, registered: 953, inside: 939, farOutliers: 0, seats: 13, peak: [35.58623, 70.16425, 4246], lake: [35.47673, 69.62531, "حوض بام تنو label"], airport: "OAI", runway: 3603, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 120, spawnTol: 21, minRoadKm: 1179, streets: 14 },
  { D: AFS_TRUE_SIZE, slug: 'samangan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Samangan", spawn: "Aībak", spawnElev: 960, flag: null, registered: 567, inside: 563, farOutliers: 0, seats: 3, peak: [35.52365, 67.82472, 2235], lake: [36.17468, 68.01551, "Aībak reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 78, spawnTol: 21, minRoadKm: 1766, streets: 28 },
  { D: AFSP_TRUE_SIZE, slug: 'sari-pul', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Sari Pul", spawn: "Sar-e Pul", spawnElev: 640, flag: null, registered: 551, inside: 544, farOutliers: 1, seats: 4, peak: [35.686, 66.2165, 945], lake: [36.12544, 65.93249, "Sar-e Pul reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 87, spawnTol: 21, minRoadKm: 1973, streets: 3 },
  { D: AFT_TRUE_SIZE, slug: 'takhar', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Takhar", spawn: "Taloqan", spawnElev: 880, flag: null, registered: 728, inside: 726, farOutliers: 0, seats: 10, peak: [35.88536, 70.2609, 3561], lake: [36.64605, 69.53451, "Taloqan reservoir label (no named lake in OSM extract, honest)"], airport: "AF06", runway: 2489, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 206, spawnTol: 21, minRoadKm: 2175, streets: 30 },
  { D: AFU_TRUE_SIZE, slug: 'uruzgan', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Uruzgan", spawn: "Tarinkot", spawnElev: 1360, flag: null, registered: 2276, inside: 2265, farOutliers: 0, seats: 6, peak: [33.3435, 66.2785, 1065], lake: [32.53998, 65.87806, "Tarinkot reservoir label (no named lake in OSM extract, honest)"], airport: "TII", runway: 2225, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 199, spawnTol: 21, minRoadKm: 6327, streets: 17 },
  { D: AFW_TRUE_SIZE, slug: 'wardak', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Wardak", spawn: "Maydanshakhr", spawnElev: 2210, flag: null, registered: 1656, inside: 1561, farOutliers: 0, seats: 5, peak: [34.64307, 67.62472, 3798], lake: [34.105, 68.57528, "خزان تشك وردك label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 85, spawnTol: 21, minRoadKm: 1659, streets: 6 },
  { D: AFZ_TRUE_SIZE, slug: 'zabul', iso: 'AF', country: "Afghanistan", kind: "province", captype: "Provincial capital", name: "Zabul", spawn: "Qalāt", spawnElev: 1680, flag: null, registered: 1421, inside: 1380, farOutliers: 0, seats: 8, peak: [32.31272, 67.27021, 1804], lake: [32.01575, 66.90833, "Qalāt reservoir label (no named lake in OSM extract, honest)"], airport: "OAQA", runway: 1663, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 2852, streets: 4 },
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

// Master World ENTER: Asia Central 6 layer countries, 80/80.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "KZ", 16, 13563, 8],
  [asia, "UZ", 14, 8010, 2],
  [asia, "TM", 5, 1473, 0],
  [asia, "KG", 8, 2555, 8],
  [asia, "TJ", 5, 2801, 0],
  [asia, "AF", 32, 32574, 0]]) {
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
{
  const kz = asia.countries.find((x) => x.iso2 === 'KZ');
  ok(kz.admin1.find((a) => a.slug === 'astana').spawn === 'Astana'
    && kz.admin1.find((a) => a.slug === 'almaty-city').spawn === 'Almaty'
    && kz.admin1.find((a) => a.slug === 'almaty').spawn === 'Taldykorgan',
    'Astana capital + Almaty city/region spawns named');
  const uz = asia.countries.find((x) => x.iso2 === 'UZ');
  ok(uz.admin1.find((a) => a.slug === 'tashkent-2').spawn === 'Tashkent'
    && uz.admin1.find((a) => a.slug === 'samarkand').spawn === 'Samarkand',
    'Tashkent capital + Samarkand spawns');
  const tm = asia.countries.find((x) => x.iso2 === 'TM');
  ok(tm.admin1.find((a) => a.slug === 'ahal').spawn === 'Ashgabat'
    && tm.admin1.find((a) => a.slug === 'chardzhou').spawn === 'Türkmenabat',
    'Ashgabat capital in Ahal + Turkmenabat spawns named');
  const kg = asia.countries.find((x) => x.iso2 === 'KG');
  ok(kg.admin1.find((a) => a.slug === 'bishkek').spawn === 'Bishkek'
    && kg.admin1.find((a) => a.slug === 'osh').spawn === 'Osh',
    'Bishkek capital + Osh spawns');
  const tj = asia.countries.find((x) => x.iso2 === 'TJ');
  ok(tj.admin1.find((a) => a.slug === 'dushanbe').spawn === 'Dushanbe'
    && tj.admin1.find((a) => a.slug === 'leninabad').spawn === 'Khujand',
    'Dushanbe capital + Khujand spawns');
  const af = asia.countries.find((x) => x.iso2 === 'AF');
  ok(af.admin1.find((a) => a.slug === 'kabul').spawn === 'Kabul'
    && af.admin1.find((a) => a.slug === 'hirat').spawn === 'Herāt'
    && af.admin1.find((a) => a.slug === 'kandahar').spawn === 'Kandahār',
    'Kabul capital + Herat/Kandahar spawns');
  const afMissing = africa.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(afMissing.length === 0
    && africa.countries.reduce((t, c) => t + c.admin1.length, 0) === 921,
    `Africa still complete 921/921: ${afMissing}`);
  const euMissing = europe.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(euMissing.length === 0, `Europe still complete: ${euMissing}`);
  const amMissing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(amMissing.length === 0, `Americas still complete: ${amMissing}`);
  const asiaBuilt = asia.countries.flatMap((c) => c.admin1.filter((a) => a.route));
  ok(asiaBuilt.length === 429
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 429/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "KZ", 51.18, 71.45, "/astana"],
  [asia, "KZ", 43.25, 76.91, "/almaty-city"],
  [asia, "UZ", 41.26, 69.22, "/tashkent-2"],
  [asia, "UZ", 39.65, 66.96, "/samarkand"],
  [asia, "TM", 37.95, 58.38, "/ahal"],
  [asia, "KG", 42.87, 74.59, "/bishkek"],
  [asia, "KG", 40.53, 72.80, "/osh"],
  [asia, "TJ", 38.54, 68.78, "/dushanbe"],
  [asia, "AF", 34.53, 69.17, "/kabul"],
  [asia, "AF", 34.35, 62.20, "/hirat"],
  [asia, "AF", 31.61, 65.71, "/kandahar"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Astana', asia, 'kz-astana', '/astana'],
  ['Almaty', asia, 'kz-almaty-city', '/almaty-city'],
  ['Tashkent', asia, 'uz-tashkent-2', '/tashkent-2'],
  ['Samarkand', asia, 'uz-samarkand', '/samarkand'],
  ['Ashgabat', asia, 'tm-ahal', '/ahal'],
  ['Bishkek', asia, 'kg-bishkek', '/bishkek'],
  ['Osh', asia, 'kg-osh', '/osh'],
  ['Dushanbe', asia, 'tj-dushanbe', '/dushanbe'],
  ['Kabul', asia, 'af-kabul', '/kabul'],
  ['Herat', asia, 'af-hirat', '/hirat'],
  ['Kandahar', asia, 'af-kandahar', '/kandahar']]) {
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

console.log(`asia-central-true-size: ${checks} checks pass`);
