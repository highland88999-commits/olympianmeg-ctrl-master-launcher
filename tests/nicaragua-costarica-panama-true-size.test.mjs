// tests/nicaragua-costarica-panama-true-size.test.mjs — Master World
// Nicaragua all-17 + Costa Rica all-7 + Panama all-13 (Dec 27 2026): every region true-size Layers 0-10 +
// Airports + register, same stack as Canada provinces / USA
// states / Mexico; data sources adapted honestly (GeoNames
// register ALL places plotted, OpenStreetMap roads/rail/peaks/
// water, OurAirports + OSM runway geometry); ENTER from Master
// World Nicaragua/Costa Rica/Panama; prior countries unbroken.
// NI rail historic only; CR INCOFER + PA Canal Railway/Metro
// operating lines labelled, no modelled trains. Flag gaps honest
// (no fake). Colon PA route /colon-panama (plain /colon is
// Honduras); Panama Oeste outline labelled modelled split (no
// NE admin1 entry), register/airports real Oeste rows.
import assert from 'node:assert';
import fs from 'node:fs';
import { NIBO_TRUE_SIZE } from '../lib/boaco/true-size.js';
import { NICA_TRUE_SIZE } from '../lib/carazo/true-size.js';
import { NICI_TRUE_SIZE } from '../lib/chinandega/true-size.js';
import { NICO_TRUE_SIZE } from '../lib/chontales/true-size.js';
import { NIES_TRUE_SIZE } from '../lib/esteli/true-size.js';
import { NIGR_TRUE_SIZE } from '../lib/granada/true-size.js';
import { NIJI_TRUE_SIZE } from '../lib/jinotega/true-size.js';
import { NILE_TRUE_SIZE } from '../lib/leon/true-size.js';
import { NIMD_TRUE_SIZE } from '../lib/madriz/true-size.js';
import { NIMN_TRUE_SIZE } from '../lib/managua/true-size.js';
import { NIMS_TRUE_SIZE } from '../lib/masaya/true-size.js';
import { NIMT_TRUE_SIZE } from '../lib/matagalpa/true-size.js';
import { NINS_TRUE_SIZE } from '../lib/nueva-segovia/true-size.js';
import { NISJ_TRUE_SIZE } from '../lib/rio-san-juan/true-size.js';
import { NIRI_TRUE_SIZE } from '../lib/rivas/true-size.js';
import { NIAN_TRUE_SIZE } from '../lib/atlantico-norte/true-size.js';
import { NIAS_TRUE_SIZE } from '../lib/atlantico-sur/true-size.js';
import { CRA_TRUE_SIZE } from '../lib/alajuela/true-size.js';
import { CRC_TRUE_SIZE } from '../lib/cartago/true-size.js';
import { CRG_TRUE_SIZE } from '../lib/guanacaste/true-size.js';
import { CRH_TRUE_SIZE } from '../lib/heredia/true-size.js';
import { CRL_TRUE_SIZE } from '../lib/limon/true-size.js';
import { CRP_TRUE_SIZE } from '../lib/puntarenas/true-size.js';
import { CRSJ_TRUE_SIZE } from '../lib/san-jose/true-size.js';
import { PA1_TRUE_SIZE } from '../lib/bocas-del-toro/true-size.js';
import { PA4_TRUE_SIZE } from '../lib/chiriqui/true-size.js';
import { PA2_TRUE_SIZE } from '../lib/cocle/true-size.js';
import { PA3_TRUE_SIZE } from '../lib/colon-panama/true-size.js';
import { PA5_TRUE_SIZE } from '../lib/darien/true-size.js';
import { PA6_TRUE_SIZE } from '../lib/herrera/true-size.js';
import { PA7_TRUE_SIZE } from '../lib/los-santos/true-size.js';
import { PA8_TRUE_SIZE } from '../lib/panama/true-size.js';
import { PA10_TRUE_SIZE } from '../lib/panama-oeste/true-size.js';
import { PA9_TRUE_SIZE } from '../lib/veraguas/true-size.js';
import { PAEM_TRUE_SIZE } from '../lib/embera/true-size.js';
import { PAKY_TRUE_SIZE } from '../lib/kuna-yala/true-size.js';
import { PANB_TRUE_SIZE } from '../lib/ngobe-bugle/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: NIBO_TRUE_SIZE, slug: 'boaco', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Boaco", spawn: "Boaco", spawnElev: 360, flag: "/flags/americas/ni-boaco.png", registered: 130, inside: 117, farOutliers: 0, seats: 5, peak: [12.55127, -85.91631, 896], lake: [12.31618, -85.66087, "Laguna de San Francisco label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 220, streets: 30 },
  { D: NICA_TRUE_SIZE, slug: 'carazo', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Carazo", spawn: "Jinotepe", spawnElev: 560, flag: "/flags/americas/ni-carazo.png", registered: 207, inside: 178, farOutliers: 1, seats: 7, peak: [11.6546, -86.15875, 460], lake: [11.80536, -86.39617, "Laguna de los Hernández label"], airport: null, runway: 0, airports: 0, stations: 4, railKm: 19, routes: 6, spawnTol: 1, minRoadKm: 90, streets: 30 },
  { D: NICI_TRUE_SIZE, slug: 'chinandega', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Chinandega", spawn: "Chinandega", spawnElev: 70, flag: "/flags/americas/ni-chinandega.png", registered: 160, inside: 150, farOutliers: 0, seats: 12, peak: [12.84764, -86.76258, 1309], lake: [13.00218, -86.95368, "Charco Coyotera label"], airport: "MNCH", runway: 746, airports: 1, stations: 6, railKm: 70, routes: 16, spawnTol: 1, minRoadKm: 298, streets: 30 },
  { D: NICO_TRUE_SIZE, slug: 'chontales', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Chontales", spawn: "Juigalpa", spawnElev: 115, flag: "/flags/americas/ni-chontales.png", registered: 79, inside: 75, farOutliers: 0, seats: 9, peak: [12.39881, -85.17792, 729], lake: [11.8, -85.3, "Lake Nicaragua label"], airport: "NI-0010", runway: 877, airports: 2, stations: 0, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 294, streets: 30 },
  { D: NIES_TRUE_SIZE, slug: 'esteli', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Estelí", spawn: "Estelí", spawnElev: 844, flag: "/flags/americas/ni-esteli.png", registered: 63, inside: 60, farOutliers: 0, seats: 5, peak: [13.2853, -86.61921, 1228], lake: [13.1111, -86.36187, "Lagunas de Oxidación label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 1, minRoadKm: 162, streets: 30 },
  { D: NIGR_TRUE_SIZE, slug: 'granada', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Granada", spawn: "Granada", spawnElev: 60, flag: "/flags/americas/ni-granada.png", registered: 153, inside: 140, farOutliers: 0, seats: 3, peak: [11.72981, -85.58367, 1008], lake: [11.75, -85.8, "Lake Nicaragua label"], airport: "NI-0004", runway: 1274, airports: 3, stations: 1, railKm: 15, routes: 7, spawnTol: 1, minRoadKm: 120, streets: 30 },
  { D: NIJI_TRUE_SIZE, slug: 'jinotega', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Jinotega", spawn: "Jinotega", spawnElev: 1007, flag: "/flags/americas/ni-jinotega.png", registered: 109, inside: 97, farOutliers: 0, seats: 9, peak: [13.58178, -85.69313, 1286], lake: [13.18, -85.98, "Lake Apanas label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 21, spawnTol: 1, minRoadKm: 394, streets: 30 },
  { D: NILE_TRUE_SIZE, slug: 'leon', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "León", spawn: "León", spawnElev: 110, flag: "/flags/americas/ni-leon.png", registered: 281, inside: 269, farOutliers: 1, seats: 9, peak: [13.11304, -86.492, 1080], lake: [12.4, -86.55, "Lake Managua label"], airport: "MNPP", runway: 1452, airports: 5, stations: 7, railKm: 161, routes: 15, spawnTol: 1, minRoadKm: 366, streets: 30 },
  { D: NIMD_TRUE_SIZE, slug: 'madriz', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Madriz", spawn: "Somoto", spawnElev: 700, flag: "/flags/americas/ni-madriz.png", registered: 44, inside: 39, farOutliers: 0, seats: 8, peak: [13.26697, -86.66228, 1302], lake: [13.5341, -86.53229, "Somoto reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 1, minRoadKm: 134, streets: 30 },
  { D: NIMN_TRUE_SIZE, slug: 'managua', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Managua", spawn: "Managua", spawnElev: 55, flag: "/flags/americas/ni-managua.png", registered: 464, inside: 451, farOutliers: 0, seats: 8, peak: [12.58533, -86.22642, 724], lake: [12.35, -86.4, "Lake Managua label"], airport: "MGA", runway: 2442, airports: 5, stations: 3, railKm: 61, routes: 62, spawnTol: 1, minRoadKm: 596, streets: 30 },
  { D: NIMS_TRUE_SIZE, slug: 'masaya', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Masaya", spawn: "Masaya", spawnElev: 240, flag: "/flags/americas/ni-masaya.png", registered: 64, inside: 46, farOutliers: 0, seats: 8, peak: [12.12617, -86.11361, 262], lake: [11.92, -86.03, "Laguna de Apoyo label"], airport: null, runway: 0, airports: 0, stations: 7, railKm: 37, routes: 8, spawnTol: 1, minRoadKm: 117, streets: 30 },
  { D: NIMT_TRUE_SIZE, slug: 'matagalpa', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Matagalpa", spawn: "Matagalpa", spawnElev: 680, flag: "/flags/americas/ni-matagalpa.png", registered: 277, inside: 264, farOutliers: 1, seats: 12, peak: [13.09647, -85.76705, 1201], lake: [12.8365, -86.17273, "Río Viejo label"], airport: "MNMT", runway: 740, airports: 2, stations: 0, railKm: 0, routes: 14, spawnTol: 1, minRoadKm: 490, streets: 30 },
  { D: NINS_TRUE_SIZE, slug: 'nueva-segovia', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Nueva Segovia", spawn: "Ocotal", spawnElev: 610, flag: "/flags/americas/ni-nueva-segovia.png", registered: 62, inside: 53, farOutliers: 0, seats: 11, peak: [13.79454, -86.27139, 1412], lake: [13.86246, -86.08401, "Laguna El Lisopo label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 194, streets: 30 },
  { D: NISJ_TRUE_SIZE, slug: 'rio-san-juan', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Río San Juan", spawn: "San Carlos", spawnElev: 40, flag: null, registered: 37, inside: 32, farOutliers: 1, seats: 5, peak: [11.08104, -84.11485, 470], lake: [11.2, -84.9, "Lake Nicaragua label"], airport: "MNSN", runway: 1618, airports: 2, stations: 0, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 272, streets: 30 },
  { D: NIRI_TRUE_SIZE, slug: 'rivas', iso: 'NI', country: "Nicaragua", kind: "department", captype: "Department capital", name: "Rivas", spawn: "Rivas", spawnElev: 110, flag: "/flags/americas/ni-rivas.png", registered: 174, inside: 167, farOutliers: 0, seats: 8, peak: [11.61062, -85.47472, 1208], lake: [11.45, -85.45, "Lake Nicaragua label"], airport: "MNLP", runway: 1497, airports: 3, stations: 4, railKm: 52, routes: 12, spawnTol: 1, minRoadKm: 456, streets: 30 },
  { D: NIAN_TRUE_SIZE, slug: 'atlantico-norte', iso: 'NI', country: "Nicaragua", kind: "autonomous region", captype: "Autonomous region capital", name: "Atlántico Norte", spawn: "Puerto Cabezas", spawnElev: 10, flag: "/flags/americas/ni-atlantico-norte.png", registered: 203, inside: 190, farOutliers: 0, seats: 7, peak: [13.73691, -85.06769, 1252], lake: [14.05913, -83.9387, "Laguna label"], airport: "PUZ", runway: 2478, airports: 6, stations: 0, railKm: 2, routes: 5, spawnTol: 1, minRoadKm: 317, streets: 30 },
  { D: NIAS_TRUE_SIZE, slug: 'atlantico-sur', iso: 'NI', country: "Nicaragua", kind: "autonomous region", captype: "Autonomous region capital", name: "Atlántico Sur", spawn: "Bluefields", spawnElev: 10, flag: "/flags/americas/ni-atlantico-sur.png", registered: 126, inside: 103, farOutliers: 1, seats: 10, peak: [11.3192, -84.08008, 535], lake: [11.99555, -83.77151, "Laguna de Santa Rosa label"], airport: "BEF", runway: 2019, airports: 3, stations: 0, railKm: 0, routes: 8, spawnTol: 1, minRoadKm: 317, streets: 30 },
  { D: CRA_TRUE_SIZE, slug: 'alajuela', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Alajuela", spawn: "Alajuela", spawnElev: 950, flag: "/flags/americas/cr-alajuela.png", registered: 1060, inside: 1031, farOutliers: 0, seats: 1, peak: [10.26262, -84.23735, 2031], lake: [9.90847, -84.46763, "Río Grande de Tárcoles label"], airport: "SJO", runway: 3012, airports: 8, stations: 2, railKm: 78, routes: 42, spawnTol: 1, minRoadKm: 1331, streets: 30 },
  { D: CRC_TRUE_SIZE, slug: 'cartago', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Cartago", spawn: "Cartago", spawnElev: 1435, flag: "/flags/americas/cr-cartago.png", registered: 432, inside: 408, farOutliers: 0, seats: 0, peak: [9.47737, -83.49374, 2782], lake: [9.82833, -83.8149, "Embalse de Cachí label"], airport: "MRAR", runway: 742, airports: 1, stations: 6, railKm: 78, routes: 20, spawnTol: 1, minRoadKm: 284, streets: 30 },
  { D: CRG_TRUE_SIZE, slug: 'guanacaste', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Guanacaste", spawn: "Liberia", spawnElev: 144, flag: "/flags/americas/cr-guanacaste.png", registered: 853, inside: 833, farOutliers: 0, seats: 1, peak: [10.64362, -85.04819, 1521], lake: [10.55, -84.95, "Lake Arenal label"], airport: "LIR", runway: 2750, airports: 8, stations: 0, railKm: 2, routes: 33, spawnTol: 1, minRoadKm: 1139, streets: 30 },
  { D: CRH_TRUE_SIZE, slug: 'heredia', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Heredia", spawn: "Heredia", spawnElev: 1150, flag: "/flags/americas/cr-heredia.png", registered: 392, inside: 388, farOutliers: 0, seats: 0, peak: [10.23092, -84.09805, 2180], lake: [10.50995, -84.04224, "Río Sarapiquí label"], airport: "MRSQ", runway: 925, airports: 3, stations: 7, railKm: 37, routes: 38, spawnTol: 1, minRoadKm: 260, streets: 30 },
  { D: CRL_TRUE_SIZE, slug: 'limon', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Limón", spawn: "Limón", spawnElev: 5, flag: "/flags/americas/cr-limon.png", registered: 633, inside: 623, farOutliers: 0, seats: 0, peak: [9.48431, -83.48858, 2865], lake: [9.47596, -83.01523, "Río Lari label"], airport: "LIO", runway: 1800, airports: 8, stations: 5, railKm: 352, routes: 14, spawnTol: 1, minRoadKm: 601, streets: 30 },
  { D: CRP_TRUE_SIZE, slug: 'puntarenas', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "Puntarenas", spawn: "Puntarenas", spawnElev: 5, flag: "/flags/americas/cr-puntarenas.png", registered: 1059, inside: 993, farOutliers: 0, seats: 3, peak: [9.21725, -83.0739, 2347], lake: [9.98427, -84.70788, "Río Barranca label"], airport: "GLF", runway: 1400, airports: 8, stations: 2, railKm: 34, routes: 27, spawnTol: 1, minRoadKm: 973, streets: 30 },
  { D: CRSJ_TRUE_SIZE, slug: 'san-jose', iso: 'CR', country: "Costa Rica", kind: "province", captype: "Province capital", name: "San José", spawn: "San José", spawnElev: 1170, flag: "/flags/americas/cr-san-jose.png", registered: 1472, inside: 1429, farOutliers: 0, seats: 3, peak: [9.47589, -83.51022, 2863], lake: [9.70237, -83.91178, "Desconocido label"], airport: "SYQ", runway: 1566, airports: 6, stations: 8, railKm: 28, routes: 63, spawnTol: 1, minRoadKm: 644, streets: 30 },
  { D: PA1_TRUE_SIZE, slug: 'bocas-del-toro', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Bocas del Toro", spawn: "Bocas del Toro", spawnElev: 5, flag: "/flags/americas/pa-bocas-del-toro.png", registered: 520, inside: 444, farOutliers: 0, seats: 1, peak: [9.11622, -82.87442, 2501], lake: [9.44947, -82.43301, "Canal de Snyder label"], airport: "BOC", runway: 1500, airports: 6, stations: 3, railKm: 38, routes: 6, spawnTol: 1, minRoadKm: 194, streets: 30 },
  { D: PA4_TRUE_SIZE, slug: 'chiriqui', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Chiriquí", spawn: "David", spawnElev: 90, flag: "/flags/americas/pa-chiriqui.png", registered: 1325, inside: 1291, farOutliers: 0, seats: 10, peak: [8.85798, -82.55369, 2606], lake: [8.73, -82.25, "Fortuna Reservoir label"], airport: "DAV", runway: 2600, airports: 6, stations: 4, railKm: 19, routes: 59, spawnTol: 1, minRoadKm: 1541, streets: 30 },
  { D: PA2_TRUE_SIZE, slug: 'cocle', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Coclé", spawn: "Penonomé", spawnElev: 90, flag: "/flags/americas/pa-cocle.png", registered: 1322, inside: 1262, farOutliers: 1, seats: 5, peak: [8.84863, -80.1698, 889], lake: [8.35524, -80.14804, "Laguna label"], airport: "RIH", runway: 2450, airports: 5, stations: 0, railKm: 0, routes: 34, spawnTol: 1, minRoadKm: 404, streets: 30 },
  { D: PA3_TRUE_SIZE, slug: 'colon-panama', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Colón (Panama)", spawn: "Colón", spawnElev: 5, flag: "/flags/americas/pa-colon.png", registered: 1028, inside: 914, farOutliers: 0, seats: 3, peak: [8.99362, -80.16891, 158], lake: [9.25, -79.9, "Gatun Lake label"], airport: "ONX", runway: 2700, airports: 2, stations: 1, railKm: 20, routes: 12, spawnTol: 1, minRoadKm: 171, streets: 30 },
  { D: PA5_TRUE_SIZE, slug: 'darien', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Darién", spawn: "La Palma", spawnElev: 10, flag: "/flags/americas/pa-darien.png", registered: 710, inside: 655, farOutliers: 0, seats: 0, peak: [8.15713, -77.27747, 1354], lake: [8.20199, -78.00235, "Rio Marea label"], airport: "BFQ", runway: 697, airports: 8, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 110, streets: 26 },
  { D: PA6_TRUE_SIZE, slug: 'herrera', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Herrera", spawn: "Chitré", spawnElev: 30, flag: "/flags/americas/pa-herrera.png", registered: 775, inside: 753, farOutliers: 0, seats: 6, peak: [7.72697, -80.84831, 704], lake: [8.10306, -80.72766, "Embalse Orange label"], airport: "CTD", runway: 1500, airports: 1, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 219, streets: 30 },
  { D: PA7_TRUE_SIZE, slug: 'los-santos', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Los Santos", spawn: "Las Tablas", spawnElev: 40, flag: "/flags/americas/pa-los-santos.png", registered: 918, inside: 880, farOutliers: 1, seats: 5, peak: [7.32, -80.65, 1169], lake: [7.80221, -80.49857, "Lago label"], airport: "PDM", runway: 1000, airports: 3, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 222, streets: 30 },
  { D: PA8_TRUE_SIZE, slug: 'panama', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Panamá", spawn: "Panama City", spawnElev: 10, flag: null, registered: 1049, inside: 986, farOutliers: 0, seats: 3, peak: [9.24631, -79.08182, 755], lake: [9.2, -79.85, "Gatun Lake label"], airport: "PTY", runway: 3050, airports: 8, stations: 8, railKm: 136, routes: 75, spawnTol: 1, minRoadKm: 762, streets: 30 },
  { D: PA10_TRUE_SIZE, slug: 'panama-oeste', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Panamá Oeste", spawn: "La Chorrera", spawnElev: 80, flag: null, registered: 991, inside: 670, farOutliers: 0, seats: 4, peak: [9.10261, -80.08386, 755], lake: [9.22, -79.95, "Gatun Lake label"], airport: "BLB", runway: 2591, airports: 2, stations: 0, railKm: 56, routes: 24, spawnTol: 1, minRoadKm: 419, streets: 30 },
  { D: PA9_TRUE_SIZE, slug: 'veraguas', iso: 'PA', country: "Panama", kind: "province", captype: "Province capital", name: "Veraguas", spawn: "Santiago de Veraguas", spawnElev: 100, flag: "/flags/americas/pa-veraguas.png", registered: 2803, inside: 2683, farOutliers: 0, seats: 10, peak: [8.4818, -81.50906, 1012], lake: [8.45708, -80.85565, "Laguna La Yeguada label"], airport: "SYP", runway: 1200, airports: 5, stations: 0, railKm: 0, routes: 26, spawnTol: 1, minRoadKm: 514, streets: 30 },
  { D: PAEM_TRUE_SIZE, slug: 'embera', iso: 'PA', country: "Panama", kind: "comarca", captype: "Comarca capital", name: "Emberá", spawn: "Unión Chocó", spawnElev: 50, flag: "/flags/americas/pa-embera.png", registered: 82, inside: 71, farOutliers: 0, seats: 0, peak: [8.52976, -77.52824, 1406], lake: [8.49278, -77.5591, "Tres Bocas label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 2 },
  { D: PAKY_TRUE_SIZE, slug: 'kuna-yala', iso: 'PA', country: "Panama", kind: "comarca", captype: "Comarca capital", name: "Kuna Yala", spawn: "El Porvenir", spawnElev: 5, flag: "/flags/americas/pa-kuna-yala.png", registered: 137, inside: 22, farOutliers: 0, seats: 0, peak: [9.37881, -78.45025, 600], lake: [9.17027, -77.97945, "Quebrada Mosquito label"], airport: "PA-0010", runway: 1228, airports: 8, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 32, streets: 13 },
  { D: PANB_TRUE_SIZE, slug: 'ngobe-bugle', iso: 'PA', country: "Panama", kind: "comarca", captype: "Comarca capital", name: "Ngöbe Buglé", spawn: "Llano Tugrí", spawnElev: 400, flag: "/flags/americas/pa-ngobe-bugle.png", registered: 1607, inside: 1412, farOutliers: 0, seats: 8, peak: [8.63937, -82.12337, 1660], lake: [8.48621, -81.67925, "Laguna Ciénaga Mono label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 119, streets: 30 },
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
  ok(D.register.some((e) => e.type === captype), `${slug} capital plotted`);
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
  ok(D.roads.summary.heldStreetsMatched === streets && streets >= 2,
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 200, `${slug} modelled streetlights`);
  // Layer 5 rail: NI historic only; CR/PA operating lines
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['alajuela','heredia','cartago','san-jose','limon','puntarenas','colon-panama','panama','panama-oeste'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
  ok(life.movers.length > 50, `${slug} population traffic/pedestrians modelled`);
  ok(D.infoLines.length === 14, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    iso === 'NI' ? '17 of 17 departments and autonomous regions' : iso === 'CR' ? '7 of 7 provinces' : '13 of 13 provinces and comarcas',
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

// Master World ENTER: Nicaragua 17/17 + Costa Rica 7/7 +
// Panama 12/12 NE admin1 built (Panama Oeste extra region,
// no NE admin1 entry — labelled modelled outline split).
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, total] of [['NI', 17], ['CR', 7], ['PA', 12]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === total, `${iso} ${total} regions in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn), `${iso} ENTER route + spawn all`);
}
const ni = americas.countries.find((c) => c.iso2 === 'NI');
const cr = americas.countries.find((c) => c.iso2 === 'CR');
const pa = americas.countries.find((c) => c.iso2 === 'PA');
const hn = americas.countries.find((c) => c.iso2 === 'HN');
ok(hn.admin1.find((a) => a.slug === 'colon').route === '/colon', 'HN Colon plain route');
ok(pa.admin1.find((a) => a.slug === 'colon').route === '/colon-panama',
  'PA Colon disambiguated route, no clash');
for (const [c, lat, lon, route] of [[ni, 12.13282, -86.2504, '/managua'],
  [ni, 12.43527, -86.87862, '/leon'], [ni, 14.03507, -83.38882, '/atlantico-norte'],
  [ni, 12.01292, -83.76449, '/atlantico-sur'], [ni, 11.43977, -85.82749, '/rivas'],
  [cr, 9.93388, -84.08489, '/san-jose'], [cr, 10.63517, -85.43779, '/guanacaste'],
  [cr, 9.99074, -83.03596, '/limon'], [cr, 8.65401, -83.1822, '/puntarenas'],
  [pa, 8.9936, -79.51973, '/panama'], [pa, 9.27, -79.92, '/colon-panama'],
  [pa, 8.42729, -82.43085, '/chiriqui'], [pa, 9.45896, -82.51506, '/bocas-del-toro']])
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug, route] of [['Nicaragua', 'ni-boaco', '/boaco'],
  ['Managua', 'ni-managua', '/managua'], ['León', 'ni-leon', '/leon'],
  ['Bluefields', 'ni-atlantico-sur', '/atlantico-sur'],
  ['Costa Rica', 'cr-alajuela', '/alajuela'],
  ['San José', 'cr-san-jose', '/san-jose'],
  ['Liberia', 'cr-guanacaste', '/guanacaste'],
  ['Panama', 'pa-bocas-del-toro', '/bocas-del-toro'],
  ['Panama City', 'pa-panama', '/panama'],
  ['Colón', 'pa-colon', '/colon-panama'],
  ['David', 'pa-chiriqui', '/chiriqui']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14]]) {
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

console.log(`nicaragua-costarica-panama-true-size: ${checks} checks pass`);
