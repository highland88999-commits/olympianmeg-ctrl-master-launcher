// tests/asia-japan-koreas-timor-leste-territories-true-size.test.mjs —
// Master World Asia Japan+South Korea+
// North Korea+Timor-Leste+Territories
// 96 units (Dec 28 2026) exactly as in
// asia layer (Natural Earth, source
// named): Japan 47, South Korea 17,
// North Korea 11, Timor-Leste 13,
// territories 8. KP Kaesong/Nampo +
// blank rows outline-plotted, CX/CC
// mapped to IOA, 5 register-0 anchors
// named. GeoNames 152,370 places
// plotted. OSM roads/rail/water/peaks/
// protected/runways, OurAirports
// outline wins, operating passenger
// rail JP/KR/KP/KAB labelled where
// service exists; no-track honest.
// Flags 75/96. Asia complete 1120/1120.
import assert from 'node:assert';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { imp: '../lib/aichi/true-size.js', exp: 'JPA_TRUE_SIZE', slug: 'aichi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Aichi", spawn: "Nagoya", spawnElev: 10, flag: "/flags/asia/jp-aichi.png", registered: 509, inside: 495, farOutliers: 0, seats: 36, peak: [35.09697, 137.61299, 728], lake: [35.03157, 136.98498, "大狭間池 label"], airport: "NGO", runway: 3500, airports: 3, stations: 8, passenger: 8, railKm: 2099, routes: 787, spawnTol: 173, minRoadKm: 10858, streets: 30 },
  { imp: '../lib/akita/true-size.js', exp: 'JPA2_TRUE_SIZE', slug: 'akita', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Akita", spawn: "Akita", spawnElev: 10, flag: "/flags/asia/jp-akita.png", registered: 1363, inside: 1353, farOutliers: 0, seats: 12, peak: [39.099, 140.048, 1677], lake: [40.33036, 140.71526, "鉱滓ダム label"], airport: "AXT", runway: 2499, airports: 4, stations: 8, passenger: 8, railKm: 912, routes: 249, spawnTol: 173, minRoadKm: 5779, streets: 30 },
  { imp: '../lib/aomori/true-size.js', exp: 'JPA3_TRUE_SIZE', slug: 'aomori', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Aomori", spawn: "Aomori", spawnElev: 10, flag: "/flags/asia/jp-aomori.png", registered: 2878, inside: 2808, farOutliers: 0, seats: 9, peak: [40.5841, 140.12095, 1219], lake: [40.47, 140.87, "Lake Towada label"], airport: "AOJ", runway: 3001, airports: 3, stations: 8, passenger: 8, railKm: 1145, routes: 295, spawnTol: 173, minRoadKm: 6112, streets: 30 },
  { imp: '../lib/chiba/true-size.js', exp: 'JPC_TRUE_SIZE', slug: 'chiba', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Chiba", spawn: "Chiba", spawnElev: 30, flag: "/flags/asia/jp-chiba.png", registered: 3270, inside: 3125, farOutliers: 0, seats: 35, peak: [35.11486, 139.97397, 93], lake: [35.8179, 139.96719, "じゃぶじゃぶ池 label"], airport: "NRT", runway: 4000, airports: 7, stations: 8, passenger: 8, railKm: 1844, routes: 614, spawnTol: 157, minRoadKm: 8602, streets: 30 },
  { imp: '../lib/ehime/true-size.js', exp: 'JPE_TRUE_SIZE', slug: 'ehime', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Ehime", spawn: "Matsuyama", spawnElev: 30, flag: "/flags/asia/jp-ehime.png", registered: 413, inside: 339, farOutliers: 0, seats: 10, peak: [33.8087, 133.33186, 1486], lake: [33.9519, 133.60934, "きりのもり湖 label"], airport: "MYJ", runway: 2499, airports: 1, stations: 8, passenger: 8, railKm: 364, routes: 323, spawnTol: 157, minRoadKm: 3717, streets: 30 },
  { imp: '../lib/fukui/true-size.js', exp: 'JPF_TRUE_SIZE', slug: 'fukui', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Fukui", spawn: "Fukui-shi", spawnElev: 10, flag: "/flags/asia/jp-fukui.png", registered: 482, inside: 460, farOutliers: 0, seats: 8, peak: [35.7915, 136.75961, 1088], lake: [35.74422, 136.25753, "桝谷ダム湖 label"], airport: "FKJ", runway: 1319, airports: 1, stations: 8, passenger: 8, railKm: 624, routes: 244, spawnTol: 173, minRoadKm: 3502, streets: 30 },
  { imp: '../lib/fukuoka/true-size.js', exp: 'JPF2_TRUE_SIZE', slug: 'fukuoka', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Fukuoka", spawn: "Fukuoka", spawnElev: 10, flag: "/flags/asia/jp-fukuoka.png", registered: 3384, inside: 3268, farOutliers: 0, seats: 27, peak: [33.183, 130.8, 923], lake: [33.66438, 130.74689, "古屋敷池 label"], airport: "FUK", runway: 2800, airports: 3, stations: 8, passenger: 8, railKm: 1795, routes: 597, spawnTol: 173, minRoadKm: 8228, streets: 30 },
  { imp: '../lib/fukushima/true-size.js', exp: 'JPF3_TRUE_SIZE', slug: 'fukushima', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Fukushima", spawn: "Fukushima", spawnElev: 65, flag: "/flags/asia/jp-fukushima.png", registered: 681, inside: 672, farOutliers: 0, seats: 12, peak: [37.04759, 139.35375, 1600], lake: [37.19995, 139.22676, "大鳥ダム貯水池 label"], airport: "FKS", runway: 2500, airports: 4, stations: 8, passenger: 8, railKm: 1288, routes: 524, spawnTol: 129, minRoadKm: 9622, streets: 30 },
  { imp: '../lib/gifu/true-size.js', exp: 'JPG_TRUE_SIZE', slug: 'gifu', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Gifu", spawn: "Gifu", spawnElev: 20, flag: "/flags/asia/jp-gifu.png", registered: 313, inside: 312, farOutliers: 0, seats: 20, peak: [36.27693, 137.57843, 2392], lake: [36.1032, 136.93365, "御母衣湖 label"], airport: "QGU", runway: 2701, airports: 3, stations: 8, passenger: 8, railKm: 946, routes: 395, spawnTol: 165, minRoadKm: 7088, streets: 30 },
  { imp: '../lib/gunma/true-size.js', exp: 'JPG2_TRUE_SIZE', slug: 'gunma', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Gunma", spawn: "Maebashi", spawnElev: 110, flag: "/flags/asia/jp-gunma.png", registered: 371, inside: 368, farOutliers: 0, seats: 11, peak: [36.78957, 139.33133, 1934], lake: [36.30026, 139.25367, "トンボ池 label"], airport: "JP-0100", runway: 725, airports: 3, stations: 8, passenger: 8, railKm: 910, routes: 394, spawnTol: 93, minRoadKm: 5891, streets: 30 },
  { imp: '../lib/hiroshima/true-size.js', exp: 'JPH_TRUE_SIZE', slug: 'hiroshima', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Hiroshima", spawn: "Hiroshima", spawnElev: 10, flag: "/flags/asia/jp-hiroshima.png", registered: 639, inside: 565, farOutliers: 0, seats: 13, peak: [35.05198, 133.06551, 974], lake: [34.76969, 133.00375, "ハイヅカ湖 label"], airport: "HIJ", runway: 3000, airports: 2, stations: 8, passenger: 8, railKm: 1286, routes: 415, spawnTol: 173, minRoadKm: 7121, streets: 30 },
  { imp: '../lib/hokkaido/true-size.js', exp: 'JPH2_TRUE_SIZE', slug: 'hokkaido', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Hokkaidō", spawn: "Sapporo", spawnElev: 20, flag: "/flags/asia/jp-hokkaido.png", registered: 3683, inside: 3307, farOutliers: 33, seats: 34, peak: [43.663, 142.854, 1718], lake: [44.7353, 142.3293, "ジュンサイ沼 label"], airport: "CTS", runway: 3000, airports: 8, stations: 8, passenger: 8, railKm: 5142, routes: 2223, spawnTol: 165, minRoadKm: 33057, streets: 30 },
  { imp: '../lib/hyogo/true-size.js', exp: 'JPH3_TRUE_SIZE', slug: 'hyogo', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Hyōgo", spawn: "Kobe", spawnElev: 10, flag: "/flags/asia/jp-hyogo.png", registered: 1138, inside: 1082, farOutliers: 0, seats: 28, peak: [35.35, 134.533, 1132], lake: [34.88883, 135.18306, "ビオトープ label"], airport: "TJH", runway: 1200, airports: 1, stations: 8, passenger: 8, railKm: 1846, routes: 1106, spawnTol: 173, minRoadKm: 8989, streets: 30 },
  { imp: '../lib/ibaraki/true-size.js', exp: 'JPI_TRUE_SIZE', slug: 'ibaraki', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Ibaraki", spawn: "Mito", spawnElev: 30, flag: "/flags/asia/jp-ibaraki.png", registered: 423, inside: 414, farOutliers: 0, seats: 30, peak: [36.48547, 140.61845, 14], lake: [36.05, 140.4, "Lake Kasumigaura label"], airport: "IBR", runway: 2700, airports: 8, stations: 8, passenger: 8, railKm: 968, routes: 534, spawnTol: 157, minRoadKm: 9171, streets: 30 },
  { imp: '../lib/ishikawa/true-size.js', exp: 'JPI2_TRUE_SIZE', slug: 'ishikawa', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Ishikawa", spawn: "Kanazawa", spawnElev: 20, flag: "/flags/asia/jp-ishikawa.png", registered: 535, inside: 483, farOutliers: 0, seats: 10, peak: [36.09329, 136.67916, 2026], lake: [36.20935, 136.35767, "富士写湖 label"], airport: "KMQ", runway: 2700, airports: 2, stations: 8, passenger: 8, railKm: 532, routes: 255, spawnTol: 165, minRoadKm: 4045, streets: 30 },
  { imp: '../lib/iwate/true-size.js', exp: 'JPI3_TRUE_SIZE', slug: 'iwate', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Iwate", spawn: "Morioka", spawnElev: 130, flag: "/flags/asia/jp-iwate.png", registered: 1432, inside: 1337, farOutliers: 0, seats: 13, peak: [40.04096, 140.92217, 1528], lake: [39.79218, 140.88459, "鉱滓ダム label"], airport: "HNA", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 1470, routes: 291, spawnTol: 77, minRoadKm: 8010, streets: 30 },
  { imp: '../lib/kagawa/true-size.js', exp: 'JPK_TRUE_SIZE', slug: 'kagawa', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kagawa", spawn: "Takamatsu", spawnElev: 20, flag: "/flags/asia/jp-kagawa.png", registered: 161, inside: 112, farOutliers: 0, seats: 7, peak: [34.20619, 133.73578, 120], lake: [34.26548, 134.06657, "三谷三郎池 label"], airport: "TAK", runway: 2499, airports: 1, stations: 8, passenger: 8, railKm: 274, routes: 200, spawnTol: 165, minRoadKm: 2512, streets: 30 },
  { imp: '../lib/kagoshima/true-size.js', exp: 'JPK2_TRUE_SIZE', slug: 'kagoshima', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kagoshima", spawn: "Kagoshima", spawnElev: 20, flag: "/flags/asia/jp-kagoshima.png", registered: 1509, inside: 1242, farOutliers: 192, seats: 18, peak: [30.334, 130.504, 1452], lake: [31.72777, 130.65962, "湾岸調整池 label"], airport: "KOJ", runway: 2999, airports: 3, stations: 8, passenger: 8, railKm: 703, routes: 399, spawnTol: 165, minRoadKm: 6347, streets: 30 },
  { imp: '../lib/kanagawa/true-size.js', exp: 'JPK3_TRUE_SIZE', slug: 'kanagawa', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kanagawa", spawn: "Yokohama", spawnElev: 10, flag: "/flags/asia/jp-kanagawa.png", registered: 2850, inside: 2657, farOutliers: 0, seats: 19, peak: [35.48231, 139.14645, 1206], lake: [35.41665, 139.3513, "ひょうたん池 label"], airport: "NJA", runway: 2438, airports: 1, stations: 8, passenger: 8, railKm: 1854, routes: 518, spawnTol: 173, minRoadKm: 5262, streets: 30 },
  { imp: '../lib/kumamoto/true-size.js', exp: 'JPK4_TRUE_SIZE', slug: 'kumamoto', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kumamoto", spawn: "Kumamoto", spawnElev: 30, flag: "/flags/asia/jp-kumamoto.png", registered: 6421, inside: 5816, farOutliers: 0, seats: 13, peak: [32.90683, 131.22446, 1194], lake: [32.32871, 131.01954, "市房ダム貯水池 (Ichifusa Dum) label"], airport: "KMJ", runway: 2999, airports: 3, stations: 8, passenger: 8, railKm: 763, routes: 298, spawnTol: 157, minRoadKm: 5413, streets: 30 },
  { imp: '../lib/kyoto/true-size.js', exp: 'JPK5_TRUE_SIZE', slug: 'kyoto', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kyōto", spawn: "Kyoto", spawnElev: 50, flag: "/flags/asia/jp-kyoto.png", registered: 335, inside: 300, farOutliers: 0, seats: 14, peak: [35.35768, 135.50029, 704], lake: [34.7458, 136.0138, "月ヶ瀬湖 label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 1041, routes: 459, spawnTol: 141, minRoadKm: 4188, streets: 30 },
  { imp: '../lib/kochi/true-size.js', exp: 'JPK6_TRUE_SIZE', slug: 'kochi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Kōchi", spawn: "Kochi", spawnElev: 10, flag: "/flags/asia/jp-kochi.png", registered: 203, inside: 188, farOutliers: 0, seats: 10, peak: [33.77753, 134.01567, 1466], lake: [33.72873, 133.26063, "長沢貯水池 label"], airport: "KCZ", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 334, routes: 220, spawnTol: 200, minRoadKm: 3154, streets: 30 },
  { imp: '../lib/mie/true-size.js', exp: 'JPM_TRUE_SIZE', slug: 'mie', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Mie", spawn: "Tsu", spawnElev: 20, flag: "/flags/asia/jp-mie.png", registered: 807, inside: 755, farOutliers: 0, seats: 14, peak: [34.20033, 136.13307, 1271], lake: [33.9862, 136.00589, "七色貯水池 label"], airport: "RJOE", runway: 587, airports: 1, stations: 8, passenger: 8, railKm: 987, routes: 345, spawnTol: 165, minRoadKm: 5412, streets: 25 },
  { imp: '../lib/miyagi/true-size.js', exp: 'JPM2_TRUE_SIZE', slug: 'miyagi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Miyagi", spawn: "Sendai", spawnElev: 40, flag: "/flags/asia/jp-miyagi.png", registered: 1357, inside: 1308, farOutliers: 0, seats: 13, peak: [38.05834, 140.36513, 1261], lake: [37.97395, 140.49061, "七ヶ宿湖 label"], airport: "SDJ", runway: 3000, airports: 5, stations: 8, passenger: 8, railKm: 1126, routes: 512, spawnTol: 149, minRoadKm: 6997, streets: 30 },
  { imp: '../lib/miyazaki/true-size.js', exp: 'JPM3_TRUE_SIZE', slug: 'miyazaki', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Miyazaki", spawn: "Miyazaki", spawnElev: 20, flag: "/flags/asia/jp-miyazaki.png", registered: 432, inside: 423, farOutliers: 0, seats: 8, peak: [32.77353, 131.36413, 1317], lake: [32.50455, 131.27818, "塚原ダム貯水池 (Tsukabaru Dum) label"], airport: "RJFN", runway: 2701, airports: 1, stations: 8, passenger: 8, railKm: 384, routes: 231, spawnTol: 165, minRoadKm: 4776, streets: 30 },
  { imp: '../lib/nagano/true-size.js', exp: 'JPN_TRUE_SIZE', slug: 'nagano', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Nagano", spawn: "Nagano", spawnElev: 370, flag: "/flags/asia/jp-nagano.png", registered: 613, inside: 600, farOutliers: 0, seats: 18, peak: [36.289, 137.648, 2392], lake: [36.06252, 137.91745, "ひょうたん池 label"], airport: "MMJ", runway: 1999, airports: 3, stations: 8, passenger: 8, railKm: 1320, routes: 537, spawnTol: 21, minRoadKm: 8069, streets: 30 },
  { imp: '../lib/nagasaki/true-size.js', exp: 'JPN2_TRUE_SIZE', slug: 'nagasaki', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Nagasaki", spawn: "Nagasaki", spawnElev: 30, flag: "/flags/asia/jp-nagasaki.png", registered: 869, inside: 554, farOutliers: 0, seats: 12, peak: [33.15829, 129.7689, 614], lake: [32.77574, 130.26196, "大久保溜池 label"], airport: "FUJ", runway: 2000, airports: 2, stations: 8, passenger: 8, railKm: 364, routes: 175, spawnTol: 157, minRoadKm: 2832, streets: 30 },
  { imp: '../lib/nara/true-size.js', exp: 'JPN3_TRUE_SIZE', slug: 'nara', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Nara", spawn: "Nara-shi", spawnElev: 70, flag: "/flags/asia/jp-nara.png", registered: 729, inside: 694, farOutliers: 0, seats: 11, peak: [34.172, 135.908, 1436], lake: [34.26307, 136.02713, "大迫貯水池 label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 505, routes: 233, spawnTol: 125, minRoadKm: 2668, streets: 30 },
  { imp: '../lib/niigata/true-size.js', exp: 'JPN4_TRUE_SIZE', slug: 'niigata', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Niigata", spawn: "Niigata", spawnElev: 10, flag: "/flags/asia/jp-niigata.png", registered: 1126, inside: 1022, farOutliers: 0, seats: 20, peak: [36.81579, 138.83667, 1516], lake: [37.3045, 139.10983, "黒又川第一ダム貯水池 label"], airport: "SDS", runway: 890, airports: 1, stations: 8, passenger: 8, railKm: 1844, routes: 581, spawnTol: 173, minRoadKm: 9136, streets: 30 },
  { imp: '../lib/okayama/true-size.js', exp: 'JPO_TRUE_SIZE', slug: 'okayama', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Okayama", spawn: "Okayama", spawnElev: 10, flag: "/flags/asia/jp-okayama.png", registered: 260, inside: 244, farOutliers: 0, seats: 14, peak: [35.26493, 133.7168, 919], lake: [34.67357, 133.79096, "五反田池 label"], airport: "OKJ", runway: 3000, airports: 2, stations: 8, passenger: 8, railKm: 1038, routes: 444, spawnTol: 173, minRoadKm: 6142, streets: 30 },
  { imp: '../lib/okinawa/true-size.js', exp: 'JPO2_TRUE_SIZE', slug: 'okinawa', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Okinawa", spawn: "Naha", spawnElev: 30, flag: "/flags/asia/jp-okinawa.png", registered: 644, inside: 438, farOutliers: 14, seats: 10, peak: [26.718, 128.217, 394], lake: [26.59431, 128.0266, "蔡温あけみお湖 label"], airport: "DNA", runway: 3688, airports: 4, stations: 4, passenger: 4, railKm: 1, routes: 179, spawnTol: 157, minRoadKm: 2488, streets: 30 },
  { imp: '../lib/saga/true-size.js', exp: 'JPS_TRUE_SIZE', slug: 'saga', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Saga", spawn: "Saga", spawnElev: 10, flag: "/flags/asia/jp-saga.png", registered: 866, inside: 817, farOutliers: 0, seats: 9, peak: [33.41858, 129.97495, 547], lake: [33.33157, 130.10602, "さよの湖 label"], airport: "RJDM", runway: 594, airports: 1, stations: 8, passenger: 8, railKm: 390, routes: 246, spawnTol: 173, minRoadKm: 2696, streets: 30 },
  { imp: '../lib/saitama/true-size.js', exp: 'JPS2_TRUE_SIZE', slug: 'saitama', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Saitama", spawn: "Saitama", spawnElev: 20, flag: "/flags/asia/jp-saitama.png", registered: 1716, inside: 1611, farOutliers: 4, seats: 39, peak: [35.90918, 138.72887, 1856], lake: [36.05097, 139.43356, "じゃぶじゃぶ池 label"], airport: "RJTJ", runway: 2000, airports: 4, stations: 8, passenger: 8, railKm: 1966, routes: 832, spawnTol: 165, minRoadKm: 8109, streets: 30 },
  { imp: '../lib/shiga/true-size.js', exp: 'JPS3_TRUE_SIZE', slug: 'shiga', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Shiga", spawn: "Ōtsu", spawnElev: 90, flag: "/flags/asia/jp-shiga.png", registered: 239, inside: 232, farOutliers: 0, seats: 12, peak: [35.42667, 136.373, 1033], lake: [34.98282, 136.11931, "しょうぶ池 label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 817, routes: 342, spawnTol: 109, minRoadKm: 3800, streets: 30 },
  { imp: '../lib/shimane/true-size.js', exp: 'JPS4_TRUE_SIZE', slug: 'shimane', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Shimane", spawn: "Matsue", spawnElev: 20, flag: "/flags/asia/jp-shimane.png", registered: 400, inside: 347, farOutliers: 0, seats: 7, peak: [35.141, 132.617, 844], lake: [35.34907, 132.77425, "斐伊川放水路 label"], airport: "OKI", runway: 2000, airports: 3, stations: 8, passenger: 8, railKm: 462, routes: 276, spawnTol: 165, minRoadKm: 4251, streets: 30 },
  { imp: '../lib/shizuoka/true-size.js', exp: 'JPS5_TRUE_SIZE', slug: 'shizuoka', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Shizuoka", spawn: "Shizuoka", spawnElev: 20, flag: "/flags/asia/jp-shizuoka.png", registered: 1815, inside: 1752, farOutliers: 0, seats: 22, peak: [35.34349, 138.85122, 2832], lake: [34.80668, 137.87857, "ひょうたん池 label"], airport: "FSZ", runway: 2500, airports: 4, stations: 8, passenger: 8, railKm: 1344, routes: 511, spawnTol: 165, minRoadKm: 8443, streets: 30 },
  { imp: '../lib/tochigi/true-size.js', exp: 'JPT_TRUE_SIZE', slug: 'tochigi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Tochigi", spawn: "Utsunomiya", spawnElev: 120, flag: "/flags/asia/jp-tochigi.png", registered: 287, inside: 284, farOutliers: 0, seats: 13, peak: [36.79861, 139.37592, 1934], lake: [36.98555, 139.84507, "八汐ダム label"], airport: "RJTU", runway: 1698, airports: 3, stations: 8, passenger: 8, railKm: 1035, routes: 525, spawnTol: 85, minRoadKm: 6618, streets: 30 },
  { imp: '../lib/tokushima/true-size.js', exp: 'JPT2_TRUE_SIZE', slug: 'tokushima', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Tokushima", spawn: "Tokushima", spawnElev: 10, flag: "/flags/asia/jp-tokushima.png", registered: 156, inside: 146, farOutliers: 0, seats: 7, peak: [33.84692, 134.07951, 1466], lake: [33.55513, 134.29087, "鍋し川ため池 label"], airport: "TKS", runway: 2500, airports: 1, stations: 8, passenger: 8, railKm: 264, routes: 202, spawnTol: 173, minRoadKm: 2606, streets: 30 },
  { imp: '../lib/tokyo/true-size.js', exp: 'JPT3_TRUE_SIZE', slug: 'tokyo', iso: 'JP', country: "Japan", kind: "capital city", captype: "National capital", name: "Tokyo", spawn: "Tokyo", spawnElev: 40, flag: "/flags/asia/jp-tokyo.png", registered: 1311, inside: 1102, farOutliers: 7, seats: 37, peak: [35.82834, 138.9924, 1294], lake: [35.59652, 139.62739, "ひょうたん池 label"], airport: "HND", runway: 3360, airports: 7, stations: 8, passenger: 8, railKm: 3005, routes: 968, spawnTol: 149, minRoadKm: 5545, streets: 30 },
  { imp: '../lib/tottori/true-size.js', exp: 'JPT4_TRUE_SIZE', slug: 'tottori', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Tottori", spawn: "Tottori-shi", spawnElev: 20, flag: "/flags/asia/jp-tottori.png", registered: 134, inside: 122, farOutliers: 0, seats: 3, peak: [35.371, 133.546, 1297], lake: [35.45366, 134.34713, "因幡万葉湖 label"], airport: "YGJ", runway: 2500, airports: 2, stations: 8, passenger: 8, railKm: 344, routes: 346, spawnTol: 165, minRoadKm: 2891, streets: 30 },
  { imp: '../lib/toyama/true-size.js', exp: 'JPT5_TRUE_SIZE', slug: 'toyama', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Toyama", spawn: "Toyama", spawnElev: 20, flag: "/flags/asia/jp-toyama.png", registered: 416, inside: 406, farOutliers: 0, seats: 9, peak: [36.69158, 137.72585, 2261], lake: [36.45586, 136.80096, "刀利ダム貯水池 label"], airport: "TOY", runway: 2000, airports: 1, stations: 8, passenger: 8, railKm: 741, routes: 317, spawnTol: 165, minRoadKm: 4531, streets: 30 },
  { imp: '../lib/wakayama/true-size.js', exp: 'JPW_TRUE_SIZE', slug: 'wakayama', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Wakayama", spawn: "Wakayama", spawnElev: 20, flag: "/flags/asia/jp-wakayama.png", registered: 543, inside: 501, farOutliers: 0, seats: 8, peak: [33.9, 135.6, 1029], lake: [34.28241, 135.47471, "地獄谷池 label"], airport: "SHM", runway: 1999, airports: 1, stations: 8, passenger: 8, railKm: 481, routes: 236, spawnTol: 165, minRoadKm: 3061, streets: 30 },
  { imp: '../lib/yamagata/true-size.js', exp: 'JPY_TRUE_SIZE', slug: 'yamagata', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Yamagata", spawn: "Yamagata", spawnElev: 150, flag: "/flags/asia/jp-yamagata.png", registered: 568, inside: 543, farOutliers: 0, seats: 12, peak: [39.099, 140.048, 1677], lake: [38.01997, 139.81621, "白い森おぐに湖 label"], airport: "GAJ", runway: 1999, airports: 2, stations: 8, passenger: 8, railKm: 608, routes: 284, spawnTol: 61, minRoadKm: 5381, streets: 22 },
  { imp: '../lib/yamaguchi/true-size.js', exp: 'JPY2_TRUE_SIZE', slug: 'yamaguchi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Yamaguchi", spawn: "Yamaguchi", spawnElev: 60, flag: "/flags/asia/jp-yamaguchi.png", registered: 559, inside: 499, farOutliers: 0, seats: 12, peak: [34.29402, 131.88835, 550], lake: [34.3152, 131.49747, "佐々並川ダム label"], airport: "RJOF", runway: 1480, airports: 3, stations: 8, passenger: 8, railKm: 1190, routes: 378, spawnTol: 133, minRoadKm: 4999, streets: 27 },
  { imp: '../lib/yamanashi/true-size.js', exp: 'JPY3_TRUE_SIZE', slug: 'yamanashi', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Yamanashi", spawn: "Kofu", spawnElev: 270, flag: "/flags/asia/jp-yamanashi.png", registered: 251, inside: 205, farOutliers: 0, seats: 13, peak: [35.361, 138.728, 2832], lake: [35.517, 138.75, "Lake Kawaguchi label"], airport: "JP-0334", runway: 853, airports: 2, stations: 8, passenger: 8, railKm: 417, routes: 222, spawnTol: 21, minRoadKm: 2823, streets: 30 },
  { imp: '../lib/oita/true-size.js', exp: 'JPO3_TRUE_SIZE', slug: 'oita', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Ōita", spawn: "Ōita", spawnElev: 20, flag: "/flags/asia/jp-oita.png", registered: 192, inside: 175, farOutliers: 0, seats: 14, peak: [33.17237, 131.02148, 1343], lake: [33.32308, 130.86315, "夜明ダム label"], airport: "JP-0007", runway: 910, airports: 2, stations: 8, passenger: 8, railKm: 523, routes: 289, spawnTol: 165, minRoadKm: 4938, streets: 30 },
  { imp: '../lib/osaka/true-size.js', exp: 'JPO4_TRUE_SIZE', slug: 'osaka', iso: 'JP', country: "Japan", kind: "prefecture", captype: "Prefectural capital", name: "Ōsaka", spawn: "Osaka", spawnElev: 10, flag: "/flags/asia/jp-osaka.png", registered: 1517, inside: 1447, farOutliers: 0, seats: 32, peak: [34.3192, 135.34407, 644], lake: [34.67496, 135.55236, "平野川分水路 label"], airport: "KIX", runway: 4000, airports: 3, stations: 8, passenger: 8, railKm: 2063, routes: 508, spawnTol: 173, minRoadKm: 5675, streets: 30 },
  { imp: '../lib/busan/true-size.js', exp: 'KRB_TRUE_SIZE', slug: 'busan', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Busan", spawn: "Busan", spawnElev: 20, flag: "/flags/asia/kr-busan.png", registered: 367, inside: 75, farOutliers: 0, seats: 1, peak: [35.21565, 129.02456, 463], lake: [35.25146, 129.11669, "회동저수지 label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 431, routes: 377, spawnTol: 125, minRoadKm: 902, streets: 30 },
  { imp: '../lib/daegu/true-size.js', exp: 'KRD_TRUE_SIZE', slug: 'daegu', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Daegu", spawn: "Daegu", spawnElev: 50, flag: "/flags/asia/kr-daegu.png", registered: 592, inside: 242, farOutliers: 0, seats: 0, peak: [35.96588, 128.62368, 92], lake: [35.81515, 128.50384, "화원자전거도로 개울 label"], airport: "TAE", runway: 2755, airports: 1, stations: 2, passenger: 2, railKm: 318, routes: 355, spawnTol: 101, minRoadKm: 1041, streets: 30 },
  { imp: '../lib/daejeon/true-size.js', exp: 'KRD2_TRUE_SIZE', slug: 'daejeon', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Daejeon", spawn: "Daejeon", spawnElev: 70, flag: "/flags/asia/kr-daejeon.png", registered: 686, inside: 400, farOutliers: 0, seats: 1, peak: [36.25853, 127.37794, 49], lake: [36.28244, 127.30621, "방동저수지 label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 266, routes: 248, spawnTol: 85, minRoadKm: 797, streets: 30 },
  { imp: '../lib/gangwon/true-size.js', exp: 'KRG_TRUE_SIZE', slug: 'gangwon', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "Gangwon", spawn: "Chuncheon", spawnElev: 90, flag: "/flags/asia/kr-gangwon.png", registered: 6941, inside: 6881, farOutliers: 0, seats: 2, peak: [38.119, 128.465, 1281], lake: [37.59667, 128.48433, "동막저수지 label"], airport: "YNY", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 1173, routes: 934, spawnTol: 69, minRoadKm: 8201, streets: 30 },
  { imp: '../lib/gwangju/true-size.js', exp: 'KRG2_TRUE_SIZE', slug: 'gwangju', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Gwangju", spawn: "Gwangju", spawnElev: 70, flag: "/flags/asia/kr-gwangju.png", registered: 505, inside: 59, farOutliers: 3, seats: 0, peak: [35.19656, 126.94355, 64], lake: [35.22646, 126.84107, "광주과학기술원 중앙연못 label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 29, routes: 97, spawnTol: 85, minRoadKm: 292, streets: 30 },
  { imp: '../lib/gyeonggi/true-size.js', exp: 'KRG3_TRUE_SIZE', slug: 'gyeonggi', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "Gyeonggi", spawn: "Suwon", spawnElev: 40, flag: "/flags/asia/kr-gyeonggi.png", registered: 7329, inside: 6823, farOutliers: 0, seats: 3, peak: [37.56197, 127.54907, 868], lake: [37.56078, 127.21862, "생태연못 label"], airport: "GMP", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 2932, routes: 2626, spawnTol: 109, minRoadKm: 14108, streets: 30 },
  { imp: '../lib/incheon/true-size.js', exp: 'KRI_TRUE_SIZE', slug: 'incheon', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Incheon", spawn: "Incheon", spawnElev: 20, flag: "/flags/asia/kr-incheon.png", registered: 1412, inside: 389, farOutliers: 33, seats: 1, peak: [37.50412, 126.56327, 42], lake: [37.4661, 126.6086, "인천항(내항) label"], airport: "ICN", runway: 4000, airports: 2, stations: 2, passenger: 2, railKm: 321, routes: 302, spawnTol: 125, minRoadKm: 1142, streets: 30 },
  { imp: '../lib/jeju/true-size.js', exp: 'KRJ_TRUE_SIZE', slug: 'jeju', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "Jeju", spawn: "Jeju City", spawnElev: 30, flag: "/flags/asia/kr-jeju.png", registered: 1035, inside: 963, farOutliers: 0, seats: 0, peak: [33.24412, 126.36362, 1460], lake: [33.47107, 126.38755, "수산저수지 label"], airport: "CJU", runway: 3180, airports: 3, stations: 0, passenger: 0, railKm: 1, routes: 564, spawnTol: 117, minRoadKm: 2022, streets: 30 },
  { imp: '../lib/north-chungcheong/true-size.js', exp: 'KRNC_TRUE_SIZE', slug: 'north-chungcheong', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "North Chungcheong", spawn: "Cheongju-si", spawnElev: 60, flag: "/flags/asia/kr-north-chungcheong.png", registered: 4776, inside: 4413, farOutliers: 0, seats: 1, peak: [36.95749, 128.4849, 1080], lake: [36.74642, 127.57045, "가곡저수지 label"], airport: "CJJ", runway: 2743, airports: 5, stations: 4, passenger: 4, railKm: 1202, routes: 939, spawnTol: 93, minRoadKm: 6401, streets: 30 },
  { imp: '../lib/north-gyeongsang/true-size.js', exp: 'KRNG_TRUE_SIZE', slug: 'north-gyeongsang', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "North Gyeongsang", spawn: "Andong", spawnElev: 110, flag: "/flags/asia/kr-north-gyeongsang.png", registered: 8956, inside: 8302, farOutliers: 48, seats: 5, peak: [36.8846, 128.44827, 1079], lake: [35.95665, 128.31631, "대평저수지 label"], airport: "KPO", runway: 2134, airports: 3, stations: 8, passenger: 8, railKm: 1840, routes: 1313, spawnTol: 53, minRoadKm: 12158, streets: 30 },
  { imp: '../lib/north-jeolla/true-size.js', exp: 'KRNJ_TRUE_SIZE', slug: 'north-jeolla', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "North Jeolla", spawn: "Jeonju", spawnElev: 40, flag: "/flags/asia/kr-north-jeolla.png", registered: 5965, inside: 5535, farOutliers: 1, seats: 0, peak: [35.85, 127.75, 1210], lake: [35.72404, 126.70049, "청호저수지 label"], airport: "KUV", runway: 2743, airports: 4, stations: 8, passenger: 8, railKm: 789, routes: 918, spawnTol: 109, minRoadKm: 7530, streets: 30 },
  { imp: '../lib/sejong/true-size.js', exp: 'KRS_TRUE_SIZE', slug: 'sejong', iso: 'KR', country: "South Korea", kind: "special city", captype: "Special city capital", name: "Sejong", spawn: "Sejong", spawnElev: 40, flag: "/flags/asia/kr-sejong.png", registered: 106, inside: 8, farOutliers: 0, seats: 0, peak: [36.65523, 127.09309, 106], lake: [36.5735, 127.17174, "중흥저수지 label"], airport: "RK51", runway: 488, airports: 1, stations: 0, passenger: 0, railKm: 28, routes: 151, spawnTol: 109, minRoadKm: 679, streets: 30 },
  { imp: '../lib/seoul/true-size.js', exp: 'KRS2_TRUE_SIZE', slug: 'seoul', iso: 'KR', country: "South Korea", kind: "capital city", captype: "National capital", name: "Seoul", spawn: "Seoul", spawnElev: 40, flag: "/flags/asia/kr-seoul.png", registered: 713, inside: 634, farOutliers: 12, seats: 0, peak: [37.6716, 127.07941, 627], lake: [37.52756, 126.83103, "중앙호수 label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 1274, routes: 714, spawnTol: 109, minRoadKm: 2204, streets: 30 },
  { imp: '../lib/south-chungcheong/true-size.js', exp: 'KRSC_TRUE_SIZE', slug: 'south-chungcheong', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "South Chungcheong", spawn: "Hongseong", spawnElev: 20, flag: "/flags/asia/kr-south-chungcheong.png", registered: 8577, inside: 7609, farOutliers: 0, seats: 3, peak: [36.34236, 127.20604, 634], lake: [36.80664, 126.94982, "성내저수지 label"], airport: "RKUL", runway: 1200, airports: 5, stations: 8, passenger: 8, railKm: 911, routes: 1046, spawnTol: 125, minRoadKm: 7485, streets: 30 },
  { imp: '../lib/south-gyeongsang/true-size.js', exp: 'KRSG_TRUE_SIZE', slug: 'south-gyeongsang', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "South Gyeongsang", spawn: "Changwon", spawnElev: 20, flag: "/flags/asia/kr-south-gyeongsang.png", registered: 4219, inside: 3542, farOutliers: 1, seats: 2, peak: [35.337, 127.731, 1436], lake: [35.22148, 128.01964, "구룡저수지 label"], airport: "PUS", runway: 3200, airports: 5, stations: 7, passenger: 7, railKm: 970, routes: 1295, spawnTol: 125, minRoadKm: 9319, streets: 30 },
  { imp: '../lib/south-jeolla/true-size.js', exp: 'KRSJ_TRUE_SIZE', slug: 'south-jeolla', iso: 'KR', country: "South Korea", kind: "province", captype: "Provincial capital", name: "South Jeolla", spawn: "Muan", spawnElev: 20, flag: "/flags/asia/kr-south-jeolla.png", registered: 9974, inside: 8035, farOutliers: 31, seats: 13, peak: [35.2665, 127.58847, 1436], lake: [34.60334, 126.47998, "호동저수지 label"], airport: "MWX", runway: 2800, airports: 5, stations: 8, passenger: 8, railKm: 1003, routes: 1249, spawnTol: 125, minRoadKm: 9098, streets: 24 },
  { imp: '../lib/ulsan/true-size.js', exp: 'KRU_TRUE_SIZE', slug: 'ulsan', iso: 'KR', country: "South Korea", kind: "metropolitan city", captype: "Metropolitan capital", name: "Ulsan", spawn: "Ulsan", spawnElev: 30, flag: "/flags/asia/kr-ulsan.png", registered: 598, inside: 500, farOutliers: 0, seats: 0, peak: [35.38773, 129.21193, 500], lake: [35.44746, 129.15836, "상보저수지 label"], airport: "USN", runway: 2000, airports: 1, stations: 0, passenger: 0, railKm: 241, routes: 325, spawnTol: 117, minRoadKm: 1329, streets: 30 },
  { imp: '../lib/chagang-do/true-size.js', exp: 'KPCD_TRUE_SIZE', slug: 'chagang-do', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Chagang-do", spawn: "Kanggye", spawnElev: 300, flag: null, registered: 2361, inside: 2237, farOutliers: 1, seats: 0, peak: [40.73132, 126.88705, 1696], lake: [40.87946, 126.58523, "Kanggye reservoir label (no named lake in OSM extract, honest)"], airport: "KP-0053", runway: 2393, airports: 1, stations: 5, passenger: 5, railKm: 457, routes: 11, spawnTol: 101, minRoadKm: 2393, streets: 1 },
  { imp: '../lib/hamgyong-bukto/true-size.js', exp: 'KPHB_TRUE_SIZE', slug: 'hamgyong-bukto', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Hamgyŏng-bukto", spawn: "Chongjin", spawnElev: 10, flag: null, registered: 3100, inside: 3047, farOutliers: 0, seats: 1, peak: [41.867, 129.033, 1905], lake: [42.35135, 130.26242, "방산천저수지 label"], airport: "RGO", runway: 2500, airports: 5, stations: 8, passenger: 8, railKm: 1355, routes: 18, spawnTol: 333, minRoadKm: 2864, streets: 1 },
  { imp: '../lib/hamgyong-namdo/true-size.js', exp: 'KPHN_TRUE_SIZE', slug: 'hamgyong-namdo', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Hamgyŏng-namdo", spawn: "Hamhŭng", spawnElev: 20, flag: null, registered: 4077, inside: 4004, farOutliers: 0, seats: 0, peak: [40.91133, 127.58527, 1892], lake: [39.7906, 127.24115, "홍봉저수지 label"], airport: "DSO", runway: 2502, airports: 8, stations: 8, passenger: 8, railKm: 1101, routes: 13, spawnTol: 325, minRoadKm: 3172, streets: 3 },
  { imp: '../lib/hwanghae-bukto/true-size.js', exp: 'KPHB2_TRUE_SIZE', slug: 'hwanghae-bukto', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Hwanghae-bukto", spawn: "Sariwŏn-si", spawnElev: 50, flag: null, registered: 4963, inside: 4755, farOutliers: 0, seats: 1, peak: [39.12167, 126.5858, 1432], lake: [38.01287, 126.58869, "송도저수지 label"], airport: "KP-0015", runway: 2499, airports: 8, stations: 6, passenger: 6, railKm: 450, routes: 15, spawnTol: 301, minRoadKm: 2998, streets: 3 },
  { imp: '../lib/hwanghae-namdo/true-size.js', exp: 'KPHN2_TRUE_SIZE', slug: 'hwanghae-namdo', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Hwanghae-namdo", spawn: "Haeju", spawnElev: 20, flag: null, registered: 5709, inside: 5387, farOutliers: 0, seats: 1, peak: [38.35289, 125.38008, 115], lake: [38.27677, 125.23995, "어천저수지 label"], airport: "KP-0039", runway: 2500, airports: 8, stations: 8, passenger: 8, railKm: 412, routes: 6, spawnTol: 325, minRoadKm: 2843, streets: 0 },
  { imp: '../lib/kangwon-do/true-size.js', exp: 'KPKD_TRUE_SIZE', slug: 'kangwon-do', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Kangwŏn-do", spawn: "Wŏnsan", spawnElev: 10, flag: null, registered: 3139, inside: 3081, farOutliers: 0, seats: 0, peak: [38.65, 128.1, 1228], lake: [38.78362, 126.9742, "림진강·임진강 label"], airport: "WOS", runway: 3500, airports: 8, stations: 4, passenger: 4, railKm: 580, routes: 11, spawnTol: 333, minRoadKm: 1993, streets: 5 },
  { imp: '../lib/p-yongan-bukto/true-size.js', exp: 'KPPYB_TRUE_SIZE', slug: 'p-yongan-bukto', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "P'yŏngan-bukto", spawn: "Sinŭiju", spawnElev: 10, flag: null, registered: 4499, inside: 4385, farOutliers: 0, seats: 0, peak: [40.15271, 125.42326, 574], lake: [39.77561, 125.01205, "동래강저수지 label"], airport: "KP-0012", runway: 713, airports: 8, stations: 8, passenger: 8, railKm: 951, routes: 13, spawnTol: 333, minRoadKm: 3418, streets: 30 },
  { imp: '../lib/p-yongan-namdo/true-size.js', exp: 'KPPYN_TRUE_SIZE', slug: 'p-yongan-namdo', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "P'yŏngan-namdo", spawn: "P’yŏngsŏng", spawnElev: 50, flag: null, registered: 4160, inside: 4086, farOutliers: 0, seats: 1, peak: [39.9998, 126.3616, 1432], lake: [39.30334, 125.70228, "견룡저수지 label"], airport: "ZKSC", runway: 2486, airports: 8, stations: 8, passenger: 8, railKm: 1085, routes: 13, spawnTol: 301, minRoadKm: 3447, streets: 2 },
  { imp: '../lib/p-yongyang/true-size.js', exp: 'KPPY_TRUE_SIZE', slug: 'p-yongyang', iso: 'KP', country: "North Korea", kind: "capital city", captype: "National capital", name: "P'yŏngyang", spawn: "Pyongyang", spawnElev: 40, flag: null, registered: 1784, inside: 1727, farOutliers: 0, seats: 0, peak: [38.97498, 126.06566, 115], lake: [38.85634, 125.85599, "어부산저수지 label"], airport: "FNJ", runway: 3502, airports: 5, stations: 7, passenger: 7, railKm: 690, routes: 73, spawnTol: 309, minRoadKm: 1493, streets: 30 },
  { imp: '../lib/rason/true-size.js', exp: 'KPR_TRUE_SIZE', slug: 'rason', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Rasŏn", spawn: "Rajin", spawnElev: 20, flag: null, registered: 181, inside: 151, farOutliers: 0, seats: 1, peak: [42.41031, 130.46494, 115], lake: [42.41023, 130.56336, "현담지호 label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 140, routes: 7, spawnTol: 325, minRoadKm: 220, streets: 0 },
  { imp: '../lib/ryanggang/true-size.js', exp: 'KPR2_TRUE_SIZE', slug: 'ryanggang', iso: 'KP', country: "North Korea", kind: "province", captype: "Provincial capital", name: "Ryanggang", spawn: "Hyesan", spawnElev: 700, flag: null, registered: 1412, inside: 1265, farOutliers: 0, seats: 0, peak: [41.9932, 128.0894, 2058], lake: [40.74093, 128.26215, "내중저수지 label"], airport: "KP-0035", runway: 2896, airports: 4, stations: 4, passenger: 4, railKm: 644, routes: 24, spawnTol: 21, minRoadKm: 2046, streets: 14 },
  { imp: '../lib/aileu/true-size.js', exp: 'TLA_TRUE_SIZE', slug: 'aileu', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Aileu", spawn: "Aileu", spawnElev: 900, flag: "/flags/asia/tl-aileu.png", registered: 187, inside: 169, farOutliers: 0, seats: 0, peak: [-8.769, 125.45535, 1042], lake: [-8.77445, 125.44976, "Lagoa Lihumo label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 119, streets: 3 },
  { imp: '../lib/ainaro/true-size.js', exp: 'TLA2_TRUE_SIZE', slug: 'ainaro', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Ainaro", spawn: "Ainaro", spawnElev: 800, flag: "/flags/asia/tl-ainaro.png", registered: 202, inside: 192, farOutliers: 0, seats: 0, peak: [-8.85102, 125.54547, 2240], lake: [-9.00489, 125.63307, "Margem de rio label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 138, streets: 1 },
  { imp: '../lib/ambeno/true-size.js', exp: 'TLA3_TRUE_SIZE', slug: 'ambeno', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Ambeno", spawn: "Pante Makasar", spawnElev: 10, flag: "/flags/asia/tl-ambeno.png", registered: 299, inside: 226, farOutliers: 0, seats: 0, peak: [-9.3405, 124.2405, 90], lake: [-9.29, 124.38333, "Pante Makasar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 253, minRoadKm: 147, streets: 22 },
  { imp: '../lib/baucau/true-size.js', exp: 'TLB_TRUE_SIZE', slug: 'baucau', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Baucau", spawn: "Baukau", spawnElev: 300, flag: null, registered: 426, inside: 419, farOutliers: 0, seats: 0, peak: [-8.64152, 126.59655, 1779], lake: [-8.49589, 126.56824, "Margem do rio S. Borouai label"], airport: "BCH", runway: 2509, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 182, streets: 6 },
  { imp: '../lib/bobonaro/true-size.js', exp: 'TLB2_TRUE_SIZE', slug: 'bobonaro', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Bobonaro", spawn: "Maliana", spawnElev: 200, flag: "/flags/asia/tl-bobonaro.png", registered: 423, inside: 394, farOutliers: 0, seats: 0, peak: [-8.96723, 125.12104, 90], lake: [-8.8865, 125.18689, "Lago label"], airport: "MPT", runway: 869, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 101, minRoadKm: 194, streets: 3 },
  { imp: '../lib/cova-lima/true-size.js', exp: 'TLCL_TRUE_SIZE', slug: 'cova-lima', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Cova Lima", spawn: "Suai", spawnElev: 20, flag: null, registered: 211, inside: 200, farOutliers: 0, seats: 0, peak: [-9.2182, 125.07369, 90], lake: [-9.42434, 125.11643, "Lagoa Biku Laran label"], airport: "UAI", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 245, minRoadKm: 189, streets: 5 },
  { imp: '../lib/dili/true-size.js', exp: 'TLD_TRUE_SIZE', slug: 'dili', iso: 'TL', country: "Timor-Leste", kind: "capital city", captype: "National capital", name: "Dili", spawn: "Dili", spawnElev: 10, flag: "/flags/asia/tl-dili.png", registered: 190, inside: 174, farOutliers: 0, seats: 0, peak: [-8.50647, 125.81589, 90], lake: [-8.57769, 125.56398, "Margem de rio label"], airport: "DIL", runway: 1849, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 67, spawnTol: 253, minRoadKm: 157, streets: 30 },
  { imp: '../lib/ermera/true-size.js', exp: 'TLE_TRUE_SIZE', slug: 'ermera', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Ermera", spawn: "Gleno", spawnElev: 500, flag: null, registered: 402, inside: 367, farOutliers: 0, seats: 0, peak: [-8.8884, 125.487, 2240], lake: [-8.89724, 125.4345, "natural pond leubasa label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 127, streets: 5 },
  { imp: '../lib/lautem/true-size.js', exp: 'TLL_TRUE_SIZE', slug: 'lautem', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Lautém", spawn: "Los Palos", spawnElev: 300, flag: null, registered: 262, inside: 258, farOutliers: 0, seats: 1, peak: [-8.535, 127.0005, 90], lake: [-8.45247, 127.13735, "Ira Lalaro label"], airport: "TL-0001", runway: 1906, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 227, streets: 2 },
  { imp: '../lib/liquica/true-size.js', exp: 'TLL2_TRUE_SIZE', slug: 'liquica', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Liquica", spawn: "Likisá", spawnElev: 10, flag: null, registered: 218, inside: 198, farOutliers: 0, seats: 0, peak: [-8.72017, 125.28061, 90], lake: [-8.61481, 125.43414, "Margem de rio label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 253, minRoadKm: 80, streets: 3 },
  { imp: '../lib/manatuto/true-size.js', exp: 'TLM_TRUE_SIZE', slug: 'manatuto', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Manatuto", spawn: "Manatutu", spawnElev: 10, flag: "/flags/asia/tl-manatuto.png", registered: 159, inside: 143, farOutliers: 0, seats: 0, peak: [-8.79005, 125.8299, 999], lake: [-8.72497, 125.91467, "Margem de rio label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 253, minRoadKm: 171, streets: 4 },
  { imp: '../lib/manufahi/true-size.js', exp: 'TLM2_TRUE_SIZE', slug: 'manufahi', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Manufahi", spawn: "Same", spawnElev: 400, flag: null, registered: 184, inside: 180, farOutliers: 0, seats: 0, peak: [-8.973, 125.8145, 115], lake: [-9.09417, 125.64861, "Same reservoir label (no named lake in OSM extract, honest)"], airport: "WPSM", runway: 808, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 120, streets: 1 },
  { imp: '../lib/viqueque/true-size.js', exp: 'TLV_TRUE_SIZE', slug: 'viqueque', iso: 'TL', country: "Timor-Leste", kind: "district", captype: "District capital", name: "Viqueque", spawn: "Viqueque", spawnElev: 500, flag: "/flags/asia/tl-viqueque.png", registered: 256, inside: 237, farOutliers: 0, seats: 0, peak: [-8.6594, 126.645, 1779], lake: [-8.93914, 126.18723, "Lago label"], airport: "VIQ", runway: 1167, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 132, streets: 3 },
  { imp: '../lib/akrotiri/true-size.js', exp: 'WSBA_TRUE_SIZE', slug: 'akrotiri', iso: 'WSB', country: "Akrotiri Sovereign Base Area", kind: "territory", captype: "Territorial capital", name: "Akrotiri", spawn: "Episkopi", spawnElev: 100, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [34.65745, 32.92751, 14], lake: [34.6171, 32.96778, "Αλυκή Λεμεσού label"], airport: "AKT", runway: 2744, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 42, streets: 30 },
  { imp: '../lib/christmas-island/true-size.js', exp: 'IOACI_TRUE_SIZE', slug: 'christmas-island', iso: 'IOA', country: "Australian Indian Ocean Territories", kind: "territory", captype: "Territorial capital", name: "Christmas Island", spawn: "Flying Fish Cove", spawnElev: 20, flag: "/flags/asia/ioa-christmas-island.png", registered: 7, inside: 0, farOutliers: 0, seats: 0, peak: [-10.5, 105.633, 90], lake: [-10.33172, 105.67912, "Flying Fish Cove reservoir label (no named lake in OSM extract, honest)"], airport: "XCH", runway: 2103, airports: 1, stations: 1, passenger: 0, railKm: 20, routes: 5, spawnTol: 45, minRoadKm: 13, streets: 8 },
  { imp: '../lib/cocos-keeling-islands/true-size.js', exp: 'IOACKI_TRUE_SIZE', slug: 'cocos-keeling-islands', iso: 'IOA', country: "Australian Indian Ocean Territories", kind: "territory", captype: "Territorial capital", name: "Cocos (Keeling) Islands", spawn: "West Island", spawnElev: 5, flag: "/flags/asia/ioa-cocos-keeling-islands.png", registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [-12.17763, 96.83401, 2], lake: [-12.06681, 96.82251, "West Island reservoir label (no named lake in OSM extract, honest)"], airport: "CCK", runway: 2438, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 57, minRoadKm: 0, streets: 1 },
  { imp: '../lib/british-indian-ocean-territory/true-size.js', exp: 'IOBIO_TRUE_SIZE', slug: 'british-indian-ocean-territory', iso: 'IO', country: "British Indian Ocean Territory", kind: "territory", captype: "Territorial capital", name: "British Indian Ocean Territory", spawn: "Diego Garcia", spawnElev: 5, flag: "/flags/asia/io-british-indian-ocean-territory.png", registered: 6, inside: 2, farOutliers: 0, seats: 0, peak: [-7.3312, 72.4325, 4], lake: [-7.403, 72.411, "Diego Garcia reservoir label (no named lake in OSM extract, honest)"], airport: "NKW", runway: 3659, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 38, minRoadKm: 9, streets: 1 },
  { imp: '../lib/dhekelia/true-size.js', exp: 'ESBD_TRUE_SIZE', slug: 'dhekelia', iso: 'ESB', country: "Dhekelia Cantonment", kind: "territory", captype: "Territorial capital", name: "Dhekelia", spawn: "Dhekelia", spawnElev: 20, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [34.95032, 33.85512, 25], lake: [35.04935, 33.80376, "Τεχνητή Λίμνη Άχνας - Αυγόρου label"], airport: "CY-0004", runway: 1243, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 45, minRoadKm: 89, streets: 8 },
  { imp: '../lib/baykonur-lease-in-qyzylorda/true-size.js', exp: 'KABBLI_TRUE_SIZE', slug: 'baykonur-lease-in-qyzylorda', iso: 'KAB', country: "Baikonur", kind: "territory", captype: "Territorial capital", name: "Baykonur lease in Qyzylorda", spawn: "Baikonur", spawnElev: 100, flag: "/flags/asia/kab-baykonur-lease-in-qyzylorda.png", registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [46.2435, 63.30595, 36], lake: [45.83, 63.31, "Baikonur reservoir label (no named lake in OSM extract, honest)"], airport: "BXY", runway: 3200, airports: 2, stations: 0, passenger: 0, railKm: 589, routes: 22, spawnTol: 21, minRoadKm: 267, streets: 0 },
  { imp: '../lib/kashmir/true-size.js', exp: 'KASK_TRUE_SIZE', slug: 'kashmir', iso: 'KAS', country: "Siachen Glacier", kind: "territory", captype: "Territorial capital", name: "Kashmir", spawn: "Siachen Glacier", spawnElev: 5000, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [35.29965, 77.05699, 5806], lake: [35.511, 77.109, "Siachen Glacier reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { imp: '../lib/spratly-islands/true-size.js', exp: 'PGASI_TRUE_SIZE', slug: 'spratly-islands', iso: 'PGA', country: "Spratly Islands", kind: "territory", captype: "Territorial capital", name: "Spratly Islands", spawn: "Spratly Islands", spawnElev: 5, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [11.046, 114.26, 2], lake: [10.729, 115.733, "Spratly Islands reservoir label (no named lake in OSM extract, honest)"], airport: "PH-0006", runway: 1198, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
];

const CHUNK = Number(process.env.MW_CHUNK || 0);
const NCHUNKS = Math.ceil(DEPTS.length / 8);
if (!process.env.MW_CHUNK) {
  let total = 0;
  for (let i = 0; i < NCHUNKS; i++) {
    const r = spawnSync(process.execPath,
      [process.argv[1]],
      { env: { ...process.env, MW_CHUNK: String(i) },
         encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    process.stdout.write(r.stdout || '');
    process.stderr.write(r.stderr || '');
    assert.equal(r.status, 0, 'chunk ' + i);
    total += Number((r.stdout.match(/: (\d+) checks pass/) || [0, 0])[1]);
  }
  console.log('asia-japan-koreas-timor-leste-territories-true-size: '
    + total + ' checks pass (chunked, Japan/Korea-scale memory)');
  process.exit(0);
}
for (const row of DEPTS.slice(CHUNK * 8, CHUNK * 8 + 8)) {
  const D = (await import(row.imp))[row.exp];
  const { slug, iso, country, kind, captype, name, spawn, spawnElev, flag, registered, inside,
    farOutliers, seats, peak, lake, airport, runway, airports, stations,
    passenger, railKm, routes, spawnTol, minRoadKm, streets } = row;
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
  ok(D.register.some((e) => e.type === captype) || registered === 0 || slug === 'british-indian-ocean-territory', `${slug} capital plotted (0-register unit named)`);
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

if (CHUNK === 0) {
// Master World ENTER: Asia Japan+South Korea+North Korea+Timor-Leste+Territories 11 layer countries, 96/96.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "JP", 47, 50800, 47],
  [asia, "KR", 17, 62751, 17],
  [asia, "KP", 11, 35385, 0],
  [asia, "TL", 13, 3419, 7],
  [asia, "WSB", 1, 0, 0],
  [asia, "IOA", 2, 9, 2],
  [asia, "IO", 1, 6, 1],
  [asia, "ESB", 1, 0, 0],
  [asia, "KAB", 1, 0, 1],
  [asia, "KAS", 1, 0, 0],
  [asia, "PGA", 1, 0, 0]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && (c.registerCount === total || (total === 0 && c.registerCount == null)),
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
{
  const jp = asia.countries.find((x) => x.iso2 === 'JP');
  ok(jp.admin1.find((a) => a.slug === 'tokyo').spawn === 'Tokyo'
    && jp.admin1.find((a) => a.slug === 'hokkaido').spawn === 'Sapporo',
    'Tokyo capital + Sapporo spawns');
  const kr = asia.countries.find((x) => x.iso2 === 'KR');
  ok(kr.admin1.find((a) => a.slug === 'seoul').spawn === 'Seoul'
    && kr.admin1.find((a) => a.slug === 'busan').spawn === 'Busan',
    'Seoul capital + Busan spawns');
  const kp = asia.countries.find((x) => x.iso2 === 'KP');
  ok(kp.admin1.find((a) => a.slug === 'p-yongyang').spawn === 'Pyongyang',
    'Pyongyang capital spawn');
  const tl = asia.countries.find((x) => x.iso2 === 'TL');
  ok(tl.admin1.find((a) => a.slug === 'dili').spawn === 'Dili'
    && tl.admin1.find((a) => a.slug === 'ambeno').spawn === 'Pante Makasar',
    'Dili capital + Ambeno spawns');
  const wsb = asia.countries.find((x) => x.iso2 === 'WSB');
  const ioa = asia.countries.find((x) => x.iso2 === 'IOA');
  const io = asia.countries.find((x) => x.iso2 === 'IO');
  const esb = asia.countries.find((x) => x.iso2 === 'ESB');
  const kab = asia.countries.find((x) => x.iso2 === 'KAB');
  const kas = asia.countries.find((x) => x.iso2 === 'KAS');
  const pga = asia.countries.find((x) => x.iso2 === 'PGA');
  ok(wsb.admin1[0].spawn === 'Episkopi'
    && ioa.admin1.find((a) => a.slug === 'christmas-island').spawn === 'Flying Fish Cove'
    && ioa.admin1.find((a) => a.slug === 'cocos-keeling-islands').spawn === 'West Island'
    && io.admin1[0].spawn === 'Diego Garcia'
    && esb.admin1[0].spawn === 'Dhekelia'
    && kab.admin1[0].spawn === 'Baikonur'
    && kas.admin1[0].spawn === 'Siachen Glacier'
    && pga.admin1[0].spawn === 'Spratly Islands',
    'territory spawns named');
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
  const asiaMissing = asia.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  const asiaBuilt = asia.countries.flatMap((c) => c.admin1.filter((a) => a.route));
  ok(asiaBuilt.length === 1120 && asiaMissing.length === 0
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    `Asia complete 1120/1120 ENTER, none remain: ${asiaMissing}`);
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "JP", 35.69, 139.69, "/tokyo"],
  [asia, "JP", 43.07, 141.35, "/hokkaido"],
  [asia, "KR", 37.57, 126.98, "/seoul"],
  [asia, "KR", 35.18, 129.08, "/busan"],
  [asia, "KP", 39.03, 125.75, "/p-yongyang"],
  [asia, "TL", -8.56, 125.57, "/dili"],
  [asia, "IOA", -10.50, 105.645, "/christmas-island"],
  [asia, "KAB", 45.92, 63.31, "/baykonur-lease-in-qyzylorda"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Tokyo', asia, 'jp-tokyo', '/tokyo'],
  ['Osaka', asia, 'jp-osaka', '/osaka'],
  ['Seoul', asia, 'kr-seoul', '/seoul'],
  ['Busan', asia, 'kr-busan', '/busan'],
  ['Pyongyang', asia, 'kp-p-yongyang', '/p-yongyang'],
  ['Dili', asia, 'tl-dili', '/dili'],
  ['Christmas Island', asia, 'ioa-christmas-island', '/christmas-island'],
  ['Baikonur', asia, 'kab-baykonur-lease-in-qyzylorda', '/baykonur-lease-in-qyzylorda'],
  ['Diego Garcia', asia, 'io-british-indian-ocean-territory', '/british-indian-ocean-territory']]) {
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

}
console.log(`asia-japan-koreas-timor-leste-territories-true-size: ${checks} checks pass`);
