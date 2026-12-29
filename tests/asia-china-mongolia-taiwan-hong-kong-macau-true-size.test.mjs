// tests/asia-china-mongolia-taiwan-hong-kong-macau-true-size.test.mjs —
// Master World Asia China+Mongolia+Taiwan+
// Hong Kong+Macau 94 units (Dec 28 2026)
// exactly as in asia layer (Natural Earth,
// source named): China 32, Mongolia 22,
// Taiwan 21, Hong Kong 18, Macau 1.
// TW legacy + MO parish + blank rows
// outline-plotted, named. GeoNames 918,919
// places plotted. OSM roads/rail/water/
// peaks/protected/runways, OurAirports
// outline wins, operating passenger rail
// CN/MN/TW/HK/MO labelled where service
// exists; no-track honest. Flags 42/94.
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
  { imp: '../lib/anhui/true-size.js', exp: 'CNA_TRUE_SIZE', slug: 'anhui', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Anhui", spawn: "Hefei", spawnElev: 30, flag: null, registered: 33389, inside: 32771, farOutliers: 2, seats: 11, peak: [30.133, 118.167, 1398], lake: [31.55, 117.5, "Chaohu Lake label"], airport: "HFE", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 15441, routes: 5015, spawnTol: 197, minRoadKm: 95968, streets: 30 },
  { imp: '../lib/beijing/true-size.js', exp: 'CNB_TRUE_SIZE', slug: 'beijing', iso: 'CN', country: "China", kind: "capital city", captype: "National capital", name: "Beijing", spawn: "Beijing", spawnElev: 44, flag: null, registered: 3196, inside: 3093, farOutliers: 0, seats: 0, peak: [39.967, 115.45, 1727], lake: [40.08011, 115.76839, "珠窝水库 label"], airport: "PEK", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 7256, routes: 4641, spawnTol: 186, minRoadKm: 21852, streets: 30 },
  { imp: '../lib/chongqing/true-size.js', exp: 'CNC_TRUE_SIZE', slug: 'chongqing', iso: 'CN', country: "China", kind: "municipality", captype: "Municipal capital", name: "Chongqing", spawn: "Chongqing", spawnElev: 260, flag: null, registered: 10351, inside: 9914, farOutliers: 8, seats: 0, peak: [31.467, 109.483, 2098], lake: [29.2623, 106.78682, "新民水库 label"], airport: "CKG", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 8673, routes: 4133, spawnTol: 21, minRoadKm: 48996, streets: 30 },
  { imp: '../lib/fujian/true-size.js', exp: 'CNF_TRUE_SIZE', slug: 'fujian', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Fujian", spawn: "Fuzhou", spawnElev: 10, flag: null, registered: 31072, inside: 28726, farOutliers: 1, seats: 9, peak: [27.855, 117.6824, 1621], lake: [24.5337, 117.63369, "坑内水库 label"], airport: "FOC", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 8259, routes: 2455, spawnTol: 213, minRoadKm: 50996, streets: 30 },
  { imp: '../lib/gansu/true-size.js', exp: 'CNG_TRUE_SIZE', slug: 'gansu', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Gansu", spawn: "Lanzhou", spawnElev: 1520, flag: null, registered: 25226, inside: 24802, farOutliers: 0, seats: 10, peak: [39.34719, 98.2019, 4014], lake: [35.51341, 104.25432, "石门水库 label"], airport: "LHW", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 13757, routes: 1677, spawnTol: 21, minRoadKm: 71327, streets: 30 },
  { imp: '../lib/guangdong/true-size.js', exp: 'CNG2_TRUE_SIZE', slug: 'guangdong', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Guangdong", spawn: "Guangzhou", spawnElev: 20, flag: null, registered: 40056, inside: 37903, farOutliers: 1, seats: 22, peak: [24.933, 112.983, 1426], lake: [22.32147, 111.73651, "东风水库 label"], airport: "CAN", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 18286, routes: 11875, spawnTol: 205, minRoadKm: 125501, streets: 30 },
  { imp: '../lib/guangxi/true-size.js', exp: 'CNG3_TRUE_SIZE', slug: 'guangxi', iso: 'CN', country: "China", kind: "autonomous region", captype: "Regional capital", name: "Guangxi", spawn: "Nanning", spawnElev: 80, flag: null, registered: 48696, inside: 47865, farOutliers: 0, seats: 13, peak: [25.9, 110.417, 1606], lake: [23.90296, 109.18626, "凤凰水库 label"], airport: "NNG", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 12275, routes: 3322, spawnTol: 157, minRoadKm: 83530, streets: 30 },
  { imp: '../lib/guizhou/true-size.js', exp: 'CNG4_TRUE_SIZE', slug: 'guizhou', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Guizhou", spawn: "Guiyang", spawnElev: 1070, flag: null, registered: 29614, inside: 28995, farOutliers: 0, seats: 5, peak: [26.967, 104.633, 2175], lake: [27.66511, 106.41881, "东风水库 label"], airport: "KWE", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 9075, routes: 1601, spawnTol: 21, minRoadKm: 72585, streets: 30 },
  { imp: '../lib/hainan/true-size.js', exp: 'CNH_TRUE_SIZE', slug: 'hainan', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Hainan", spawn: "Haikou", spawnElev: 10, flag: null, registered: 6641, inside: 5888, farOutliers: 0, seats: 4, peak: [18.9, 109.683, 1400], lake: [19.7235, 109.92111, "Mei Fei label"], airport: "HAK", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 1858, routes: 681, spawnTol: 213, minRoadKm: 14013, streets: 30 },
  { imp: '../lib/hebei/true-size.js', exp: 'CNH2_TRUE_SIZE', slug: 'hebei', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Hebei", spawn: "Shijiazhuang", spawnElev: 80, flag: null, registered: 57812, inside: 56781, farOutliers: 5, seats: 9, peak: [39.95, 115.033, 2162], lake: [37.49549, 114.75569, "八一水库 label"], airport: "SJW", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 22687, routes: 4466, spawnTol: 157, minRoadKm: 110612, streets: 30 },
  { imp: '../lib/heilongjiang/true-size.js', exp: 'CNH3_TRUE_SIZE', slug: 'heilongjiang', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Heilongjiang", spawn: "Harbin", spawnElev: 150, flag: null, registered: 28503, inside: 28115, farOutliers: 38, seats: 11, peak: [44.51397, 128.25032, 1268], lake: [45.0, 132.4, "Lake Xingkai label"], airport: "HRB", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 17481, routes: 2730, spawnTol: 101, minRoadKm: 66885, streets: 30 },
  { imp: '../lib/henan/true-size.js', exp: 'CNH4_TRUE_SIZE', slug: 'henan', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Henan", spawn: "Zhengzhou", spawnElev: 110, flag: null, registered: 57100, inside: 56151, farOutliers: 44, seats: 15, peak: [33.717, 111.767, 1810], lake: [32.11352, 114.0986, "土门水库 label"], airport: "CGO", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 17663, routes: 3749, spawnTol: 133, minRoadKm: 118513, streets: 30 },
  { imp: '../lib/hubei/true-size.js', exp: 'CNH5_TRUE_SIZE', slug: 'hubei', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Hubei", spawn: "Wuhan", spawnElev: 30, flag: null, registered: 26681, inside: 26164, farOutliers: 1, seats: 12, peak: [31.467, 110.3, 2330], lake: [30.3724, 111.95875, "张家冲水库 label"], airport: "EHU", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 17226, routes: 4233, spawnTol: 197, minRoadKm: 88623, streets: 30 },
  { imp: '../lib/hunan/true-size.js', exp: 'CNH6_TRUE_SIZE', slug: 'hunan', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Hunan", spawn: "Changsha", spawnElev: 50, flag: null, registered: 41386, inside: 40648, farOutliers: 24, seats: 11, peak: [25.967, 113.683, 1592], lake: [29.3, 112.8, "Dongting Lake label"], airport: "CSX", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 14379, routes: 4340, spawnTol: 181, minRoadKm: 90538, streets: 30 },
  { imp: '../lib/inner-mongol/true-size.js', exp: 'CNIM_TRUE_SIZE', slug: 'inner-mongol', iso: 'CN', country: "China", kind: "autonomous region", captype: "Regional capital", name: "Inner Mongol", spawn: "Hohhot", spawnElev: 1060, flag: null, registered: 6302, inside: 6164, farOutliers: 0, seats: 6, peak: [38.767, 105.9, 2667], lake: [49.0, 117.5, "Hulun Lake label"], airport: "HET", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 28286, routes: 1850, spawnTol: 21, minRoadKm: 122898, streets: 30 },
  { imp: '../lib/jiangsu/true-size.js', exp: 'CNJ_TRUE_SIZE', slug: 'jiangsu', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Jiangsu", spawn: "Nanjing", spawnElev: 20, flag: null, registered: 42207, inside: 40228, farOutliers: 15, seats: 9, peak: [34.667, 119.3, 469], lake: [31.2, 120.15, "Lake Tai label"], airport: "NKG", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 15098, routes: 10740, spawnTol: 205, minRoadKm: 132687, streets: 30 },
  { imp: '../lib/jiangxi/true-size.js', exp: 'CNJ2_TRUE_SIZE', slug: 'jiangxi', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Jiangxi", spawn: "Nanchang", spawnElev: 50, flag: null, registered: 35943, inside: 35539, farOutliers: 0, seats: 10, peak: [27.45, 114.167, 1438], lake: [29.0, 116.3, "Poyang Lake label"], airport: "KHN", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 12250, routes: 4138, spawnTol: 181, minRoadKm: 75243, streets: 30 },
  { imp: '../lib/jilin/true-size.js', exp: 'CNJ3_TRUE_SIZE', slug: 'jilin', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Jilin", spawn: "Changchun", spawnElev: 240, flag: null, registered: 21658, inside: 21241, farOutliers: 0, seats: 7, peak: [42.006, 128.057, 2058], lake: [42.81638, 125.16613, "龙头水库 label"], airport: "CGQ", runway: 3200, airports: 8, stations: 8, passenger: 8, railKm: 11107, routes: 2374, spawnTol: 29, minRoadKm: 55194, streets: 30 },
  { imp: '../lib/liaoning/true-size.js', exp: 'CNL_TRUE_SIZE', slug: 'liaoning', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Liaoning", spawn: "Shenyang", spawnElev: 50, flag: null, registered: 35435, inside: 34593, farOutliers: 0, seats: 5, peak: [38.82859, 121.19349, 51], lake: [39.93229, 122.81196, "白云山水库 label"], airport: "DLC", runway: 3300, airports: 8, stations: 8, passenger: 8, railKm: 19594, routes: 4253, spawnTol: 181, minRoadKm: 62914, streets: 30 },
  { imp: '../lib/ningxia/true-size.js', exp: 'CNN_TRUE_SIZE', slug: 'ningxia', iso: 'CN', country: "China", kind: "autonomous region", captype: "Regional capital", name: "Ningxia", spawn: "Yinchuan", spawnElev: 1110, flag: null, registered: 5153, inside: 5034, farOutliers: 0, seats: 4, peak: [38.687, 105.9004, 2667], lake: [36.81485, 105.90789, "石峡口水库 label"], airport: "INC", runway: 3600, airports: 5, stations: 8, passenger: 8, railKm: 3524, routes: 576, spawnTol: 21, minRoadKm: 20835, streets: 30 },
  { imp: '../lib/paracel-islands/true-size.js', exp: 'CNPI_TRUE_SIZE', slug: 'paracel-islands', iso: 'CN', country: "China", kind: "region", captype: "Regional capital", name: "Paracel Islands", spawn: "Sansha", spawnElev: 5, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [16.0524, 111.75667, 78], lake: [15.78479, 111.19487, "中建岛港 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 217, minRoadKm: 4, streets: 6 },
  { imp: '../lib/qinghai/true-size.js', exp: 'CNQ_TRUE_SIZE', slug: 'qinghai', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Qinghai", spawn: "Xining", spawnElev: 2260, flag: null, registered: 2967, inside: 2936, farOutliers: 0, seats: 5, peak: [36.017, 90.917, 5145], lake: [37.0, 100.2, "Qinghai Lake label"], airport: "XNN", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 5549, routes: 491, spawnTol: 21, minRoadKm: 39570, streets: 30 },
  { imp: '../lib/shaanxi/true-size.js', exp: 'CNS_TRUE_SIZE', slug: 'shaanxi', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Shaanxi", spawn: "Xi’an", spawnElev: 400, flag: null, registered: 30351, inside: 29921, farOutliers: 0, seats: 8, peak: [33.95, 107.767, 2828], lake: [33.26088, 109.96901, "猛柱山水库 label"], airport: "XIY", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 16054, routes: 3114, spawnTol: 21, minRoadKm: 77338, streets: 30 },
  { imp: '../lib/shandong/true-size.js', exp: 'CNS2_TRUE_SIZE', slug: 'shandong', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Shandong", spawn: "Jinan", spawnElev: 60, flag: null, registered: 77210, inside: 76392, farOutliers: 0, seats: 10, peak: [36.255, 117.101, 1150], lake: [35.77452, 118.48409, "石门水库 label"], airport: "TNA", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 22631, routes: 8456, spawnTol: 173, minRoadKm: 156931, streets: 30 },
  { imp: '../lib/shanghai/true-size.js', exp: 'CNS3_TRUE_SIZE', slug: 'shanghai', iso: 'CN', country: "China", kind: "municipality", captype: "Municipal capital", name: "Shanghai", spawn: "Shanghai", spawnElev: 10, flag: null, registered: 3169, inside: 2898, farOutliers: 0, seats: 0, peak: [30.72743, 121.3886, 26], lake: [31.29347, 121.52378, "东走马塘 label"], airport: "PVG", runway: 4000, airports: 4, stations: 8, passenger: 8, railKm: 4455, routes: 3254, spawnTol: 213, minRoadKm: 16083, streets: 30 },
  { imp: '../lib/shanxi/true-size.js', exp: 'CNS4_TRUE_SIZE', slug: 'shanxi', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Shanxi", spawn: "Taiyuan", spawnElev: 800, flag: null, registered: 17791, inside: 17531, farOutliers: 0, seats: 8, peak: [39.083, 113.6, 2296], lake: [39.97179, 113.74436, "册田水库 label"], airport: "TYN", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 16397, routes: 2438, spawnTol: 21, minRoadKm: 65904, streets: 30 },
  { imp: '../lib/sichuan/true-size.js', exp: 'CNS5_TRUE_SIZE', slug: 'sichuan', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Sichuan", spawn: "Chengdu", spawnElev: 500, flag: null, registered: 49129, inside: 48470, farOutliers: 0, seats: 14, peak: [29.596, 101.879, 5667], lake: [28.82325, 104.27477, "农纲水库 label"], airport: "TFU", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 16919, routes: 6775, spawnTol: 21, minRoadKm: 135985, streets: 30 },
  { imp: '../lib/tianjin/true-size.js', exp: 'CNT_TRUE_SIZE', slug: 'tianjin', iso: 'CN', country: "China", kind: "municipality", captype: "Municipal capital", name: "Tianjin", spawn: "Tianjin", spawnElev: 10, flag: null, registered: 983, inside: 937, farOutliers: 0, seats: 0, peak: [40.20217, 117.43453, 808], lake: [38.73148, 117.31632, "北大港水库 label"], airport: "TSN", runway: 3600, airports: 4, stations: 8, passenger: 8, railKm: 5048, routes: 3234, spawnTol: 213, minRoadKm: 19204, streets: 30 },
  { imp: '../lib/xinjiang/true-size.js', exp: 'CNX_TRUE_SIZE', slug: 'xinjiang', iso: 'CN', country: "China", kind: "autonomous region", captype: "Regional capital", name: "Xinjiang", spawn: "Ürümqi", spawnElev: 800, flag: null, registered: 17915, inside: 17884, farOutliers: 10, seats: 10, peak: [35.8226, 76.6424, 6458], lake: [41.95, 87.0, "Bosten Lake label"], airport: "URC", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 16771, routes: 1924, spawnTol: 21, minRoadKm: 111417, streets: 30 },
  { imp: '../lib/xizang/true-size.js', exp: 'CNX2_TRUE_SIZE', slug: 'xizang', iso: 'CN', country: "China", kind: "autonomous region", captype: "Regional capital", name: "Xizang", spawn: "Lhasa", spawnElev: 3650, flag: null, registered: 17411, inside: 17241, farOutliers: 0, seats: 9, peak: [28.2257, 86.6746, 6636], lake: [30.7, 90.6, "Lake Namtso label"], airport: "RKZ", runway: 5000, airports: 8, stations: 6, passenger: 6, railKm: 1504, routes: 508, spawnTol: 21, minRoadKm: 47961, streets: 30 },
  { imp: '../lib/yunnan/true-size.js', exp: 'CNY_TRUE_SIZE', slug: 'yunnan', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Yunnan", spawn: "Kunming", spawnElev: 1890, flag: null, registered: 49921, inside: 49124, farOutliers: 0, seats: 9, peak: [28.439, 98.683, 5055], lake: [24.01377, 102.95728, "红旗水库 label"], airport: "KMG", runway: 4500, airports: 8, stations: 8, passenger: 8, railKm: 9899, routes: 2896, spawnTol: 21, minRoadKm: 107573, streets: 30 },
  { imp: '../lib/zhejiang/true-size.js', exp: 'CNZ_TRUE_SIZE', slug: 'zhejiang', iso: 'CN', country: "China", kind: "province", captype: "Provincial capital", name: "Zhejiang", spawn: "Hangzhou", spawnElev: 20, flag: null, registered: 46656, inside: 43734, farOutliers: 1, seats: 6, peak: [27.9, 119.2, 1447], lake: [29.41183, 120.18105, "青山水库 label"], airport: "HGH", runway: 3600, airports: 8, stations: 8, passenger: 8, railKm: 12718, routes: 7535, spawnTol: 205, minRoadKm: 91282, streets: 30 },
  { imp: '../lib/arhangay/true-size.js', exp: 'MNA_TRUE_SIZE', slug: 'arhangay', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Arhangay", spawn: "Tsetserleg", spawnElev: 1690, flag: "/flags/asia/mn-arhangay.png", registered: 97, inside: 97, farOutliers: 0, seats: 18, peak: [47.5368, 99.0805, 2654], lake: [48.17, 99.72, "Terkhiin Tsagaan Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 44, spawnTol: 21, minRoadKm: 1729, streets: 4 },
  { imp: '../lib/bayan-olgiy/true-size.js', exp: 'MNBO_TRUE_SIZE', slug: 'bayan-olgiy', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Bayan-Ölgiy", spawn: "Ölgii", spawnElev: 1710, flag: "/flags/asia/mn-bayan-olgiy.png", registered: 36, inside: 34, farOutliers: 0, seats: 11, peak: [49.17817, 87.87613, 3280], lake: [49.50133, 90.55042, "Ачит Нуур ᠠᠴᠢᠲᠤ ᠨᠠᠭᠤᠷ label"], airport: "ULG", runway: 2400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 1409, streets: 3 },
  { imp: '../lib/bayanhongor/true-size.js', exp: 'MNB_TRUE_SIZE', slug: 'bayanhongor', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Bayanhongor", spawn: "Bayanhongor", spawnElev: 1850, flag: "/flags/asia/mn-bayanhongor.png", registered: 53, inside: 53, farOutliers: 0, seats: 18, peak: [44.983, 100.233, 2968], lake: [45.06079, 100.72716, "Орог нуур ᠣᠷᠣᠭ ᠨᠠᠭᠤᠷ label"], airport: "BYN", runway: 2800, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 32, spawnTol: 21, minRoadKm: 1918, streets: 8 },
  { imp: '../lib/bulgan/true-size.js', exp: 'MNB2_TRUE_SIZE', slug: 'bulgan', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Bulgan", spawn: "Bulgan", spawnElev: 1200, flag: "/flags/asia/mn-bulgan.png", registered: 112, inside: 107, farOutliers: 0, seats: 15, peak: [48.16521, 103.2195, 1604], lake: [49.10104, 104.10465, "Цөөрөм ᠴᠥᠭᠦᠷᠦᠮ label"], airport: "UGA", runway: 1900, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 45, spawnTol: 21, minRoadKm: 1887, streets: 0 },
  { imp: '../lib/darhan-uul/true-size.js', exp: 'MNDU_TRUE_SIZE', slug: 'darhan-uul', iso: 'MN', country: "Mongolia", kind: "municipality", captype: "Municipal capital", name: "Darhan-Uul", spawn: "Darhan", spawnElev: 700, flag: "/flags/asia/mn-darhan-uul.png", registered: 13, inside: 10, farOutliers: 0, seats: 2, peak: [49.455, 106.3035, 870], lake: [49.43595, 105.93465, "Бохир усны далан label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 264, routes: 10, spawnTol: 341, minRoadKm: 330, streets: 3 },
  { imp: '../lib/dornod/true-size.js', exp: 'MND_TRUE_SIZE', slug: 'dornod', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Dornod", spawn: "Choibalsan", spawnElev: 750, flag: "/flags/asia/mn-dornod.png", registered: 93, inside: 88, farOutliers: 0, seats: 13, peak: [46.58315, 117.89019, 750], lake: [49.52877, 115.57502, "Хөх нуур ᠬᠥᠬᠡ ᠨᠠᠭᠤᠷ label"], airport: "COQ", runway: 2600, airports: 1, stations: 3, passenger: 3, railKm: 388, routes: 46, spawnTol: 301, minRoadKm: 2784, streets: 25 },
  { imp: '../lib/dornogovi/true-size.js', exp: 'MND2_TRUE_SIZE', slug: 'dornogovi', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Dornogovi", spawn: "Saynshand", spawnElev: 940, flag: "/flags/asia/mn-dornogovi.png", registered: 114, inside: 114, farOutliers: 0, seats: 12, peak: [46.2555, 108.7743, 1271], lake: [46.21783, 108.49782, "Хаялага label"], airport: "ZMSH", runway: 2799, airports: 1, stations: 6, passenger: 6, railKm: 1498, routes: 23, spawnTol: 149, minRoadKm: 1593, streets: 6 },
  { imp: '../lib/dundgovi/true-size.js', exp: 'MND3_TRUE_SIZE', slug: 'dundgovi', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Dundgovi", spawn: "Mandalgovi", spawnElev: 1390, flag: "/flags/asia/mn-dundgovi.png", registered: 104, inside: 101, farOutliers: 0, seats: 14, peak: [45.72852, 107.75818, 935], lake: [45.79595, 108.51686, "Bayan Boriin Tsagaan nuur label"], airport: "MXW", runway: 1739, airports: 1, stations: 0, passenger: 0, railKm: 8, routes: 33, spawnTol: 21, minRoadKm: 1899, streets: 10 },
  { imp: '../lib/dzavhan/true-size.js', exp: 'MND4_TRUE_SIZE', slug: 'dzavhan', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Dzavhan", spawn: "Uliastay", spawnElev: 1760, flag: "/flags/asia/mn-dzavhan.png", registered: 57, inside: 57, farOutliers: 0, seats: 21, peak: [47.617, 97.55, 2929], lake: [49.02941, 97.1522, "Холбоо нуур label"], airport: "ULZ", runway: 3621, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 2084, streets: 4 },
  { imp: '../lib/govi-altay/true-size.js', exp: 'MNGA_TRUE_SIZE', slug: 'govi-altay', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Govi-Altay", spawn: "Altai", spawnElev: 2180, flag: "/flags/asia/mn-govi-altay.png", registered: 71, inside: 70, farOutliers: 0, seats: 18, peak: [44.79916, 95.23994, 2852], lake: [46.6956, 96.73419, "Гэгээн нуур ᠭᠡᠭᠡᠨ ᠨᠠᠭᠤᠷ label"], airport: "LTI", runway: 2290, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 2297, streets: 6 },
  { imp: '../lib/govi-sumber/true-size.js', exp: 'MNGS_TRUE_SIZE', slug: 'govi-sumber', iso: 'MN', country: "Mongolia", kind: "municipality", captype: "Municipal capital", name: "Govĭ-Sümber", spawn: "Choyr", spawnElev: 1270, flag: "/flags/asia/mn-govi-sumber.png", registered: 9, inside: 0, farOutliers: 9, seats: 2, peak: [47.737, 108.342, 998], lake: [46.27111, 108.36111, "Choyr reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 80, routes: 3, spawnTol: 21, minRoadKm: 55, streets: 5 },
  { imp: '../lib/hentiy/true-size.js', exp: 'MNH_TRUE_SIZE', slug: 'hentiy', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Hentiy", spawn: "Undurkhaan", spawnElev: 1030, flag: "/flags/asia/mn-hentiy.png", registered: 117, inside: 117, farOutliers: 0, seats: 16, peak: [48.783, 109.433, 2099], lake: [47.828, 112.15671, "Guremiin nuur label"], airport: "UNR", runway: 2053, airports: 3, stations: 1, passenger: 1, railKm: 26, routes: 35, spawnTol: 77, minRoadKm: 1796, streets: 6 },
  { imp: '../lib/hovd/true-size.js', exp: 'MNH2_TRUE_SIZE', slug: 'hovd', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Hovd", spawn: "Khovd", spawnElev: 1400, flag: "/flags/asia/mn-hovd.png", registered: 38, inside: 38, farOutliers: 0, seats: 14, peak: [46.617, 93.6, 3165], lake: [48.0, 92.7, "Khar-Us Lake label"], airport: "HVD", runway: 2850, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 2128, streets: 2 },
  { imp: '../lib/hovsgol/true-size.js', exp: 'MNH3_TRUE_SIZE', slug: 'hovsgol', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Hövsgöl", spawn: "Mörön", spawnElev: 1280, flag: "/flags/asia/mn-hovsgol.png", registered: 88, inside: 88, farOutliers: 0, seats: 22, peak: [51.6098, 100.62277, 2618], lake: [51.0, 100.5, "Lake Khovsgol label"], airport: "MXV", runway: 2400, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 1530, streets: 2 },
  { imp: '../lib/orhon/true-size.js', exp: 'MNO_TRUE_SIZE', slug: 'orhon', iso: 'MN', country: "Mongolia", kind: "municipality", captype: "Municipal capital", name: "Orhon", spawn: "Erdenet", spawnElev: 1280, flag: "/flags/asia/mn-orhon.png", registered: 5, inside: 4, farOutliers: 0, seats: 1, peak: [49.01, 104.282, 1005], lake: [48.94333, 104.08333, "Erdenet reservoir label (no named lake in OSM extract, honest)"], airport: "ERT", runway: 2292, airports: 1, stations: 1, passenger: 1, railKm: 83, routes: 6, spawnTol: 21, minRoadKm: 40, streets: 4 },
  { imp: '../lib/selenge/true-size.js', exp: 'MNS_TRUE_SIZE', slug: 'selenge', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Selenge", spawn: "Sühbaatar", spawnElev: 640, flag: "/flags/asia/mn-selenge.png", registered: 111, inside: 110, farOutliers: 0, seats: 15, peak: [50.28571, 106.45449, 786], lake: [50.22748, 106.15616, "togtool us label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 552, routes: 35, spawnTol: 389, minRoadKm: 1241, streets: 3 },
  { imp: '../lib/suhbaatar/true-size.js', exp: 'MNS2_TRUE_SIZE', slug: 'suhbaatar', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Sühbaatar", spawn: "Baruun-Urt", spawnElev: 980, flag: "/flags/asia/mn-suhbaatar.png", registered: 78, inside: 78, farOutliers: 0, seats: 12, peak: [45.47237, 114.58902, 1334], lake: [45.26749, 113.98658, "GANGA NUUR label"], airport: "UUN", runway: 2200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 117, minRoadKm: 1623, streets: 7 },
  { imp: '../lib/tov/true-size.js', exp: 'MNT_TRUE_SIZE', slug: 'tov', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Töv", spawn: "Dzuunmod", spawnElev: 1530, flag: "/flags/asia/mn-tov.png", registered: 153, inside: 149, farOutliers: 0, seats: 25, peak: [48.46575, 107.41278, 2099], lake: [46.90353, 104.96393, "Tekhemii nuur label"], airport: "UBN", runway: 3600, airports: 2, stations: 2, passenger: 2, railKm: 313, routes: 58, spawnTol: 21, minRoadKm: 2644, streets: 6 },
  { imp: '../lib/ulaanbaatar/true-size.js', exp: 'MNU_TRUE_SIZE', slug: 'ulaanbaatar', iso: 'MN', country: "Mongolia", kind: "capital city", captype: "National capital", name: "Ulaanbaatar", spawn: "Ulan Bator", spawnElev: 1350, flag: "/flags/asia/mn-ulaanbaatar.png", registered: 29, inside: 27, farOutliers: 0, seats: 0, peak: [47.78069, 107.03599, 1692], lake: [47.90025, 107.06719, "Туул гол label"], airport: "ULN", runway: 3100, airports: 3, stations: 2, passenger: 2, railKm: 380, routes: 140, spawnTol: 21, minRoadKm: 914, streets: 30 },
  { imp: '../lib/uvs/true-size.js', exp: 'MNU2_TRUE_SIZE', slug: 'uvs', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Uvs", spawn: "Ulaangom", spawnElev: 940, flag: "/flags/asia/mn-uvs.png", registered: 36, inside: 35, farOutliers: 0, seats: 18, peak: [49.783, 91.467, 3022], lake: [50.3, 92.7, "Uvs Lake label"], airport: "ULO", runway: 2687, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 40, spawnTol: 149, minRoadKm: 2498, streets: 3 },
  { imp: '../lib/omnogovi/true-size.js', exp: 'MNO2_TRUE_SIZE', slug: 'omnogovi', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Ömnögovi", spawn: "Dalandzadgad", spawnElev: 1470, flag: "/flags/asia/mn-omnogovi.png", registered: 67, inside: 65, farOutliers: 0, seats: 14, peak: [43.63446, 103.77899, 2119], lake: [43.48083, 104.425, "Dalandzadgad reservoir label (no named lake in OSM extract, honest)"], airport: "DLZ", runway: 2300, airports: 5, stations: 0, passenger: 0, railKm: 673, routes: 50, spawnTol: 21, minRoadKm: 2624, streets: 8 },
  { imp: '../lib/ovorhangay/true-size.js', exp: 'MNO3_TRUE_SIZE', slug: 'ovorhangay', iso: 'MN', country: "Mongolia", kind: "aimag", captype: "Aimag capital", name: "Övörhangay", spawn: "Arvayheer", spawnElev: 1810, flag: "/flags/asia/mn-ovorhangay.png", registered: 60, inside: 60, farOutliers: 0, seats: 18, peak: [44.89447, 101.57897, 2700], lake: [45.39761, 102.82652, "Khaya nuur label"], airport: "AVK", runway: 2300, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 1594, streets: 5 },
  { imp: '../lib/changhua/true-size.js', exp: 'TWC_TRUE_SIZE', slug: 'changhua', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Changhua", spawn: "Changhua", spawnElev: 20, flag: "/flags/asia/tw-changhua.png", registered: 1187, inside: 1184, farOutliers: 0, seats: 1, peak: [23.91568, 120.63114, 42], lake: [23.89608, 120.6169, "清水岩排水 label"], airport: "TW-0065", runway: 498, airports: 2, stations: 8, passenger: 8, railKm: 277, routes: 400, spawnTol: 85, minRoadKm: 2126, streets: 30 },
  { imp: '../lib/chiayi/true-size.js', exp: 'TWC2_TRUE_SIZE', slug: 'chiayi', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Chiayi", spawn: "Taibao", spawnElev: 20, flag: "/flags/asia/tw-chiayi.png", registered: 1135, inside: 1135, farOutliers: 0, seats: 0, peak: [23.46095, 120.87201, 2171], lake: [23.49193, 120.16353, "六腳大排 label"], airport: "CYI", runway: 3050, airports: 1, stations: 4, passenger: 4, railKm: 285, routes: 272, spawnTol: 85, minRoadKm: 1840, streets: 30 },
  { imp: '../lib/chiayi-city/true-size.js', exp: 'TWCC_TRUE_SIZE', slug: 'chiayi-city', iso: 'TW', country: "Taiwan", kind: "city", captype: "City capital", name: "Chiayi City", spawn: "Chiayi City", spawnElev: 30, flag: "/flags/asia/tw-chiayi-city.png", registered: 65, inside: 63, farOutliers: 0, seats: 0, peak: [23.48936, 120.40773, 40], lake: [23.45902, 120.46416, "生態水池 label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 48, routes: 59, spawnTol: 77, minRoadKm: 194, streets: 30 },
  { imp: '../lib/hsinchu/true-size.js', exp: 'TWH_TRUE_SIZE', slug: 'hsinchu', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Hsinchu", spawn: "Zhubei", spawnElev: 30, flag: "/flags/asia/tw-hsinchu.png", registered: 650, inside: 650, farOutliers: 0, seats: 0, peak: [24.52332, 121.31329, 1937], lake: [24.74606, 121.04891, "寶山水庫 label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 115, routes: 191, spawnTol: 77, minRoadKm: 957, streets: 30 },
  { imp: '../lib/hsinchu-city/true-size.js', exp: 'TWHC_TRUE_SIZE', slug: 'hsinchu-city', iso: 'TW', country: "Taiwan", kind: "city", captype: "City capital", name: "Hsinchu City", spawn: "Hsinchu", spawnElev: 30, flag: "/flags/asia/tw-hsinchu-city.png", registered: 184, inside: 144, farOutliers: 37, seats: 1, peak: [24.77761, 121.01381, 28], lake: [24.81658, 120.99586, "第一密植區 label"], airport: "HSZ", runway: 3644, airports: 1, stations: 1, passenger: 1, railKm: 80, routes: 131, spawnTol: 77, minRoadKm: 380, streets: 30 },
  { imp: '../lib/hualien/true-size.js', exp: 'TWH2_TRUE_SIZE', slug: 'hualien', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Hualien", spawn: "Hualien City", spawnElev: 20, flag: "/flags/asia/tw-hualien.png", registered: 536, inside: 453, farOutliers: 0, seats: 0, peak: [23.44387, 121.04127, 2895], lake: [24.30057, 121.75929, "和平工業專用港 label"], airport: "HUN", runway: 2750, airports: 6, stations: 2, passenger: 2, railKm: 307, routes: 125, spawnTol: 85, minRoadKm: 844, streets: 30 },
  { imp: '../lib/kaohsiung-city/true-size.js', exp: 'TWKC_TRUE_SIZE', slug: 'kaohsiung-city', iso: 'TW', country: "Taiwan", kind: "special municipality", captype: "Municipal capital", name: "Kaohsiung City", spawn: "Kaohsiung", spawnElev: 10, flag: "/flags/asia/tw-kaohsiung-city.png", registered: 1138, inside: 1137, farOutliers: 0, seats: 1, peak: [23.44857, 120.95536, 2855], lake: [22.82116, 120.35712, "阿公店水庫 label"], airport: "KHH", runway: 3150, airports: 3, stations: 2, passenger: 2, railKm: 538, routes: 449, spawnTol: 93, minRoadKm: 2119, streets: 30 },
  { imp: '../lib/keelung-city/true-size.js', exp: 'TWKC2_TRUE_SIZE', slug: 'keelung-city', iso: 'TW', country: "Taiwan", kind: "city", captype: "City capital", name: "Keelung City", spawn: "Keelung", spawnElev: 20, flag: "/flags/asia/tw-keelung-city.png", registered: 192, inside: 90, farOutliers: 0, seats: 0, peak: [25.0661, 121.72812, 114], lake: [25.1281, 121.70727, "新山水庫 label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 89, routes: 44, spawnTol: 85, minRoadKm: 130, streets: 30 },
  { imp: '../lib/kinmen/true-size.js', exp: 'TWK_TRUE_SIZE', slug: 'kinmen', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Kinmen", spawn: "Jincheng", spawnElev: 30, flag: "/flags/asia/tw-kinmen.png", registered: 168, inside: 131, farOutliers: 0, seats: 0, peak: [24.45, 118.417, 63], lake: [24.49171, 118.40346, "金沙水庫 label"], airport: "KNH", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 86, spawnTol: 77, minRoadKm: 177, streets: 30 },
  { imp: '../lib/miaoli/true-size.js', exp: 'TWM_TRUE_SIZE', slug: 'miaoli', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Miaoli", spawn: "Miaoli", spawnElev: 80, flag: "/flags/asia/tw-miaoli.png", registered: 1366, inside: 1366, farOutliers: 0, seats: 0, peak: [24.42496, 121.24927, 2717], lake: [24.65297, 120.92385, "永和山水庫 label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 313, routes: 192, spawnTol: 37, minRoadKm: 1528, streets: 30 },
  { imp: '../lib/nantou/true-size.js', exp: 'TWN_TRUE_SIZE', slug: 'nantou', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Nantou", spawn: "Nantou", spawnElev: 90, flag: null, registered: 1243, inside: 1243, farOutliers: 0, seats: 1, peak: [23.49073, 120.9644, 2964], lake: [23.86, 120.92, "Sun Moon Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 40, routes: 172, spawnTol: 29, minRoadKm: 1259, streets: 30 },
  { imp: '../lib/new-taipei-city/true-size.js', exp: 'TWNTC_TRUE_SIZE', slug: 'new-taipei-city', iso: 'TW', country: "Taiwan", kind: "special municipality", captype: "Municipal capital", name: "New Taipei City", spawn: "Banqiao", spawnElev: 20, flag: "/flags/asia/tw-new-taipei-city.png", registered: 1358, inside: 1343, farOutliers: 0, seats: 0, peak: [24.96263, 121.83458, 1412], lake: [25.18355, 121.40865, "漁人碼頭 label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 510, routes: 424, spawnTol: 85, minRoadKm: 1792, streets: 30 },
  { imp: '../lib/penghu/true-size.js', exp: 'TWP_TRUE_SIZE', slug: 'penghu', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Penghu", spawn: "Magong", spawnElev: 10, flag: "/flags/asia/tw-penghu.png", registered: 195, inside: 62, farOutliers: 0, seats: 0, peak: [23.59618, 119.58899, 3], lake: [23.56686, 119.59673, "東衛水庫 label"], airport: "MZG", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 93, minRoadKm: 69, streets: 24 },
  { imp: '../lib/pingtung/true-size.js', exp: 'TWP2_TRUE_SIZE', slug: 'pingtung', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Pingtung", spawn: "Pingtung", spawnElev: 30, flag: "/flags/asia/tw-pingtung.png", registered: 983, inside: 865, farOutliers: 0, seats: 0, peak: [22.23444, 120.74068, 2319], lake: [22.2304, 120.68644, "獅子頭溪 label"], airport: "RCSQ", runway: 2442, airports: 4, stations: 3, passenger: 3, railKm: 271, routes: 213, spawnTol: 77, minRoadKm: 1613, streets: 30 },
  { imp: '../lib/taichung-city/true-size.js', exp: 'TWTC_TRUE_SIZE', slug: 'taichung-city', iso: 'TW', country: "Taiwan", kind: "special municipality", captype: "Municipal capital", name: "Taichung City", spawn: "Taichung", spawnElev: 80, flag: null, registered: 1117, inside: 1115, farOutliers: 0, seats: 1, peak: [24.383, 121.233, 2914], lake: [24.26351, 121.20284, "德基水庫 label"], airport: "RMQ", runway: 3658, airports: 1, stations: 4, passenger: 4, railKm: 417, routes: 580, spawnTol: 37, minRoadKm: 2611, streets: 30 },
  { imp: '../lib/tainan-city/true-size.js', exp: 'TWTC2_TRUE_SIZE', slug: 'tainan-city', iso: 'TW', country: "Taiwan", kind: "special municipality", captype: "Municipal capital", name: "Tainan City", spawn: "Tainan", spawnElev: 20, flag: "/flags/asia/tw-tainan-city.png", registered: 1421, inside: 1418, farOutliers: 0, seats: 1, peak: [23.26733, 120.5088, 584], lake: [23.09826, 120.55087, "南化水庫 label"], airport: "TNN", runway: 3050, airports: 2, stations: 3, passenger: 3, railKm: 506, routes: 457, spawnTol: 85, minRoadKm: 2871, streets: 30 },
  { imp: '../lib/taipei-city/true-size.js', exp: 'TWTC3_TRUE_SIZE', slug: 'taipei-city', iso: 'TW', country: "Taiwan", kind: "capital city", captype: "National capital", name: "Taipei City", spawn: "Taipei", spawnElev: 10, flag: "/flags/asia/tw-taipei-city.png", registered: 349, inside: 311, farOutliers: 1, seats: 0, peak: [25.18864, 121.55448, 840], lake: [25.04686, 121.59544, "新庄仔埤 label"], airport: "TSA", runway: 2605, airports: 1, stations: 2, passenger: 2, railKm: 311, routes: 394, spawnTol: 93, minRoadKm: 894, streets: 30 },
  { imp: '../lib/taitung/true-size.js', exp: 'TWT_TRUE_SIZE', slug: 'taitung', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Taitung", spawn: "Taitung", spawnElev: 20, flag: "/flags/asia/tw-taitung.png", registered: 483, inside: 422, farOutliers: 0, seats: 0, peak: [23.24553, 120.97493, 2702], lake: [22.86001, 121.20226, "新蘭漁港 label"], airport: "TTT", runway: 2438, airports: 4, stations: 3, passenger: 3, railKm: 163, routes: 126, spawnTol: 88, minRoadKm: 664, streets: 30 },
  { imp: '../lib/taoyuan/true-size.js', exp: 'TWT2_TRUE_SIZE', slug: 'taoyuan', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Taoyuan", spawn: "Taoyuan", spawnElev: 100, flag: "/flags/asia/tw-taoyuan.png", registered: 1001, inside: 1001, farOutliers: 0, seats: 0, peak: [24.717, 121.433, 1522], lake: [24.91333, 121.30475, "中庄調整池 label"], airport: "TPE", runway: 3660, airports: 1, stations: 2, passenger: 2, railKm: 290, routes: 361, spawnTol: 21, minRoadKm: 1914, streets: 30 },
  { imp: '../lib/yilan/true-size.js', exp: 'TWY_TRUE_SIZE', slug: 'yilan', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Yilan", spawn: "Yilan", spawnElev: 20, flag: "/flags/asia/tw-yilan.png", registered: 512, inside: 451, farOutliers: 0, seats: 0, peak: [24.3927, 121.42533, 2806], lake: [24.48617, 121.48666, "加羅北池 label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 259, routes: 122, spawnTol: 85, minRoadKm: 781, streets: 30 },
  { imp: '../lib/yunlin/true-size.js', exp: 'TWY2_TRUE_SIZE', slug: 'yunlin', iso: 'TW', country: "Taiwan", kind: "county", captype: "County seat", name: "Yunlin", spawn: "Douliu", spawnElev: 30, flag: "/flags/asia/tw-yunlin.png", registered: 819, inside: 815, farOutliers: 0, seats: 0, peak: [23.59333, 120.69417, 88], lake: [23.68879, 120.634, "湖山水庫 label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 252, routes: 358, spawnTol: 77, minRoadKm: 1978, streets: 30 },
  { imp: '../lib/central-and-western/true-size.js', exp: 'HKCAW_TRUE_SIZE', slug: 'central-and-western', iso: 'HK', country: "Hong Kong", kind: "capital city", captype: "National capital", name: "Central and Western", spawn: "Central", spawnElev: 20, flag: null, registered: 29, inside: 7, farOutliers: 0, seats: 0, peak: [22.27195, 114.11565, 414], lake: [22.26562, 114.13841, "薄扶林水塘 Pok Fu Lam Reservoir label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 21, routes: 28, spawnTol: 45, minRoadKm: 29, streets: 30 },
  { imp: '../lib/eastern-hong-kong/true-size.js', exp: 'HKEHK_TRUE_SIZE', slug: 'eastern-hong-kong', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Eastern", spawn: "Quarry Bay", spawnElev: 20, flag: null, registered: 77, inside: 47, farOutliers: 0, seats: 0, peak: [22.25377, 114.23373, 399], lake: [22.2597, 114.21028, "大潭上水塘 Tai Tam Upper Reservoir label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 29, routes: 33, spawnTol: 45, minRoadKm: 37, streets: 30 },
  { imp: '../lib/islands/true-size.js', exp: 'HKI_TRUE_SIZE', slug: 'islands', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Islands", spawn: "Tung Chung", spawnElev: 20, flag: null, registered: 129, inside: 95, farOutliers: 0, seats: 0, peak: [22.22608, 114.1086, 700], lake: [22.29782, 113.97664, "大蠔灣 Tai Ho Wan label"], airport: "HKG", runway: 3800, airports: 1, stations: 3, passenger: 3, railKm: 1, routes: 15, spawnTol: 45, minRoadKm: 40, streets: 30 },
  { imp: '../lib/kowloon-city/true-size.js', exp: 'HKKC_TRUE_SIZE', slug: 'kowloon-city', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Kowloon City", spawn: "Kowloon City", spawnElev: 20, flag: null, registered: 46, inside: 36, farOutliers: 0, seats: 0, peak: [22.30382, 114.17739, 27], lake: [22.42047, 114.19222, "Kowloon City reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 22, routes: 51, spawnTol: 45, minRoadKm: 88, streets: 30 },
  { imp: '../lib/kwai-tsing/true-size.js', exp: 'HKKT_TRUE_SIZE', slug: 'kwai-tsing', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Kwai Tsing", spawn: "Kwai Chung", spawnElev: 20, flag: null, registered: 25, inside: 10, farOutliers: 0, seats: 0, peak: [22.3344, 114.14725, 92], lake: [22.35588, 114.14843, "石梨貝水塘 Shek Lei Pui Reservoir label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 32, routes: 36, spawnTol: 45, minRoadKm: 66, streets: 30 },
  { imp: '../lib/kwun-tong/true-size.js', exp: 'HKKT2_TRUE_SIZE', slug: 'kwun-tong', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Kwun Tong", spawn: "Kwun Tong", spawnElev: 20, flag: null, registered: 16, inside: 14, farOutliers: 0, seats: 0, peak: [22.28845, 114.2411, 452], lake: [22.31069, 114.22864, "翠屏河 Tsui Ping River label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 36, routes: 48, spawnTol: 58, minRoadKm: 83, streets: 30 },
  { imp: '../lib/north/true-size.js', exp: 'HKN_TRUE_SIZE', slug: 'north', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "North", spawn: "Fanling", spawnElev: 20, flag: null, registered: 177, inside: 160, farOutliers: 0, seats: 0, peak: [22.5, 114.2326, 479], lake: [22.51525, 114.11863, "梧桐河 River Indus label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 56, routes: 56, spawnTol: 45, minRoadKm: 144, streets: 30 },
  { imp: '../lib/sai-kung/true-size.js', exp: 'HKSK_TRUE_SIZE', slug: 'sai-kung', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Sai Kung", spawn: "Sai Kung", spawnElev: 20, flag: null, registered: 131, inside: 114, farOutliers: 0, seats: 0, peak: [22.291, 114.26938, 386], lake: [22.37293, 114.33762, "創興水上活動中心 Chong Hing Water Sports Centre label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 15, routes: 27, spawnTol: 45, minRoadKm: 62, streets: 23 },
  { imp: '../lib/sha-tin/true-size.js', exp: 'HKST_TRUE_SIZE', slug: 'sha-tin', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Sha Tin", spawn: "Sha Tin", spawnElev: 20, flag: null, registered: 89, inside: 82, farOutliers: 0, seats: 0, peak: [22.4, 114.25, 526], lake: [22.37353, 114.15777, "下城門水塘 Lower Shing Mun Reservoir label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 54, routes: 53, spawnTol: 45, minRoadKm: 118, streets: 30 },
  { imp: '../lib/sham-shui-po/true-size.js', exp: 'HKSSP_TRUE_SIZE', slug: 'sham-shui-po', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Sham Shui Po", spawn: "Sham Shui Po", spawnElev: 20, flag: null, registered: 42, inside: 19, farOutliers: 0, seats: 0, peak: [22.34385, 114.1696, 114], lake: [22.24023, 114.15945, "Sham Shui Po reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 11, routes: 30, spawnTol: 249, minRoadKm: 44, streets: 30 },
  { imp: '../lib/southern-hong-kong/true-size.js', exp: 'HKSHK_TRUE_SIZE', slug: 'southern-hong-kong', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Southern", spawn: "Aberdeen", spawnElev: 20, flag: null, registered: 48, inside: 35, farOutliers: 0, seats: 0, peak: [22.25041, 114.2097, 108], lake: [22.24548, 114.21766, "大潭篤水塘 Tai Tam Tuk Reservoir label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 8, routes: 29, spawnTol: 45, minRoadKm: 44, streets: 30 },
  { imp: '../lib/tai-po/true-size.js', exp: 'HKTP_TRUE_SIZE', slug: 'tai-po', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Tai Po", spawn: "Tai Po", spawnElev: 20, flag: null, registered: 154, inside: 135, farOutliers: 0, seats: 0, peak: [22.40647, 114.25745, 718], lake: [22.49588, 114.23613, "霜碧潭 Ice Pool label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 13, routes: 30, spawnTol: 45, minRoadKm: 67, streets: 30 },
  { imp: '../lib/tsuen-wan/true-size.js', exp: 'HKTW_TRUE_SIZE', slug: 'tsuen-wan', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Tsuen Wan", spawn: "Tsuen Wan", spawnElev: 20, flag: null, registered: 71, inside: 48, farOutliers: 0, seats: 0, peak: [22.37438, 114.03764, 718], lake: [22.37139, 114.05307, "深井沉澱塘 Sham Tseng Settlement Basin label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 38, routes: 50, spawnTol: 45, minRoadKm: 129, streets: 30 },
  { imp: '../lib/tuen-mun/true-size.js', exp: 'HKTM_TRUE_SIZE', slug: 'tuen-mun', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Tuen Mun", spawn: "Tuen Mun", spawnElev: 20, flag: null, registered: 40, inside: 40, farOutliers: 0, seats: 0, peak: [22.38833, 113.91416, 437], lake: [22.39969, 114.01754, "黃泥墩灌溉水塘 Wong Nai Tun Irrigation Reservoir label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 37, routes: 31, spawnTol: 45, minRoadKm: 85, streets: 30 },
  { imp: '../lib/wan-chai/true-size.js', exp: 'HKWC_TRUE_SIZE', slug: 'wan-chai', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Wan Chai", spawn: "Wan Chai", spawnElev: 20, flag: null, registered: 8, inside: 5, farOutliers: 0, seats: 1, peak: [22.25905, 114.1884, 110], lake: [22.2584, 114.16497, "香港仔上水塘 Aberdeen Upper Reservoir label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 4, routes: 16, spawnTol: 67, minRoadKm: 20, streets: 30 },
  { imp: '../lib/wong-tai-sin/true-size.js', exp: 'HKWTS_TRUE_SIZE', slug: 'wong-tai-sin', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Wong Tai Sin", spawn: "Wong Tai Sin", spawnElev: 30, flag: null, registered: 47, inside: 33, farOutliers: 0, seats: 0, peak: [22.34064, 114.22334, 452], lake: [22.33509, 114.19437, "啓德河 Kai Tak River label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 11, routes: 19, spawnTol: 37, minRoadKm: 32, streets: 20 },
  { imp: '../lib/yau-tsim-mong/true-size.js', exp: 'HKYTM_TRUE_SIZE', slug: 'yau-tsim-mong', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Yau Tsim Mong", spawn: "Mong Kok", spawnElev: 10, flag: null, registered: 17, inside: 10, farOutliers: 0, seats: 0, peak: [22.28677, 114.16768, 21], lake: [22.29992, 114.16974, "鳥湖 Bird Lake label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 52, routes: 43, spawnTol: 53, minRoadKm: 76, streets: 30 },
  { imp: '../lib/yuen-long/true-size.js', exp: 'HKYL_TRUE_SIZE', slug: 'yuen-long', iso: 'HK', country: "Hong Kong", kind: "district", captype: "District capital", name: "Yuen Long", spawn: "Yuen Long", spawnElev: 20, flag: null, registered: 196, inside: 191, farOutliers: 0, seats: 0, peak: [22.41012, 114.12459, 718], lake: [22.51968, 114.0785, "舊深圳河河曲 Old Shenzhen River Meander label"], airport: "VHSK", runway: 1884, airports: 1, stations: 8, passenger: 8, railKm: 133, routes: 84, spawnTol: 45, minRoadKm: 212, streets: 30 },
  { imp: '../lib/macau/true-size.js', exp: 'MOM_TRUE_SIZE', slug: 'macau', iso: 'MO', country: "Macau", kind: "capital city", captype: "National capital", name: "Macau", spawn: "Macau", spawnElev: 10, flag: "/flags/asia/mo-macau.png", registered: 9, inside: 6, farOutliers: 0, seats: 2, peak: [22.117, 113.567, 43], lake: [22.12554, 113.57063, "黑沙水庫 Barragem de Hác-Sá label"], airport: "MFM", runway: 3214, airports: 1, stations: 7, passenger: 7, railKm: 23, routes: 95, spawnTol: 29, minRoadKm: 124, streets: 30 },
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
  console.log('asia-china-mongolia-taiwan-hong-kong-macau-true-size: '
    + total + ' checks pass (chunked, China-scale memory)');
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

if (CHUNK === 0) {
// Master World ENTER: Asia China+Mongolia+Taiwan+Hong Kong+Macau 5 layer countries, 94/94.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "CN", 32, 899925, 0],
  [asia, "MN", 22, 1541, 22],
  [asia, "TW", 21, 16102, 19],
  [asia, "HK", 18, 1342, 0],
  [asia, "MO", 1, 9, 1]]) {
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
  const cn = asia.countries.find((x) => x.iso2 === 'CN');
  ok(cn.admin1.find((a) => a.slug === 'beijing').spawn === 'Beijing'
    && cn.admin1.find((a) => a.slug === 'paracel-islands').route === '/paracel-islands',
    'Beijing capital + Paracel Islands spawns');
  const mn = asia.countries.find((x) => x.iso2 === 'MN');
  ok(mn.admin1.find((a) => a.slug === 'ulaanbaatar').spawn === 'Ulan Bator',
    'Ulaanbaatar capital spawn register spelling Ulan Bator');
  const tw = asia.countries.find((x) => x.iso2 === 'TW');
  ok(tw.admin1.find((a) => a.slug === 'taipei-city').spawn === 'Taipei'
    && tw.admin1.find((a) => a.slug === 'kaohsiung-city').spawn === 'Kaohsiung',
    'Taipei capital + Kaohsiung spawns');
  const hk = asia.countries.find((x) => x.iso2 === 'HK');
  ok(hk.admin1.find((a) => a.slug === 'central-and-western').spawn === 'Central'
    && hk.admin1.find((a) => a.slug === 'eastern').route === '/eastern-hong-kong'
    && hk.admin1.find((a) => a.slug === 'southern').route === '/southern-hong-kong',
    'Hong Kong Central spawn, Eastern/Southern route overrides named');
  const mo = asia.countries.find((x) => x.iso2 === 'MO');
  ok(mo.admin1.find((a) => a.slug === 'macau').spawn === 'Macau',
    'Macau capital spawn');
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
  ok(asiaBuilt.length === 1024
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 1024/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "CN", 39.90, 116.40, "/beijing"],
  [asia, "CN", 31.23, 121.47, "/shanghai"],
  [asia, "MN", 47.92, 106.92, "/ulaanbaatar"],
  [asia, "TW", 25.03, 121.56, "/taipei-city"],
  [asia, "TW", 22.62, 120.31, "/kaohsiung-city"],
  [asia, "HK", 22.28, 114.16, "/central-and-western"],
  [asia, "MO", 22.20, 113.55, "/macau"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Beijing', asia, 'cn-beijing', '/beijing'],
  ['Shanghai', asia, 'cn-shanghai', '/shanghai'],
  ['Ulaanbaatar', asia, 'mn-ulaanbaatar', '/ulaanbaatar'],
  ['Taipei', asia, 'tw-taipei-city', '/taipei-city'],
  ['Kaohsiung', asia, 'tw-kaohsiung-city', '/kaohsiung-city'],
  ['Hong Kong', asia, 'hk-central-and-western', '/central-and-western'],
  ['Macau', asia, 'mo-macau', '/macau'],
  ['Lhasa', asia, 'cn-xizang', '/xizang']]) {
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
console.log(`asia-china-mongolia-taiwan-hong-kong-macau-true-size: ${checks} checks pass`);
