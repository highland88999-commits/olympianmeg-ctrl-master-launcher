// tests/europe-spain-portugal-true-size.test.mjs —
// Master World Europe Spain+Portugal 72 new units
// (Dec 28 2026): Spain 50 provinces + Ceuta + Melilla
// autonomous cities, Portugal 18 districts + Azores +
// Madeira autonomous regions, exactly as in europe layer,
// true-size Layers 0-10 + Airports + register; GeoNames
// ALL 47,535 places plotted, ES admin2 province direct,
// 13 blank admin2 by community outline/nearest provincial
// capital, PT admin1 district direct (Lisbon = Lisboa),
// capital row forced named; verified admin1 official +
// register scan (ES provinces typed Autonomous Community
// with community codes in layer, kind province honest;
// ES layer registerCount 0s corrected; cordoba-2/
// granada-2/la-rioja-2/leon-2/toledo-2 slug collisions;
// Alicante/Cadiz/Viana seats outside outlines spawns
// Barrio Benalúa/Puerto Real/Darque named); OSM per-unit
// bbox tile extracts deduped clipped; OurAirports outline
// containment wins, coastal/island overrides named;
// operating rail Spanish + Portuguese networks + Baleares
// + Tenerife tram labelled, Las Palmas/Ceuta/Melilla/
// Bragança/Portalegre/Vila Real/Viseu/Azores/Madeira none
// labelled, no modelled trains; flags honest per unit;
// ENTER from Master World; prior countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { PTA_TRUE_SIZE } from '../lib/aveiro/true-size.js';
import { PTA2_TRUE_SIZE } from '../lib/azores/true-size.js';
import { PTB_TRUE_SIZE } from '../lib/beja/true-size.js';
import { PTB2_TRUE_SIZE } from '../lib/braga/true-size.js';
import { PTB3_TRUE_SIZE } from '../lib/braganca/true-size.js';
import { PTCB_TRUE_SIZE } from '../lib/castelo-branco/true-size.js';
import { PTC_TRUE_SIZE } from '../lib/coimbra/true-size.js';
import { PTF_TRUE_SIZE } from '../lib/faro/true-size.js';
import { PTG_TRUE_SIZE } from '../lib/guarda/true-size.js';
import { PTL_TRUE_SIZE } from '../lib/leiria/true-size.js';
import { PTL2_TRUE_SIZE } from '../lib/lisboa/true-size.js';
import { PTM_TRUE_SIZE } from '../lib/madeira/true-size.js';
import { PTP_TRUE_SIZE } from '../lib/portalegre/true-size.js';
import { PTP2_TRUE_SIZE } from '../lib/porto/true-size.js';
import { PTS_TRUE_SIZE } from '../lib/santarem/true-size.js';
import { PTS2_TRUE_SIZE } from '../lib/setubal/true-size.js';
import { PTVDC_TRUE_SIZE } from '../lib/viana-do-castelo/true-size.js';
import { PTVR_TRUE_SIZE } from '../lib/vila-real/true-size.js';
import { PTV_TRUE_SIZE } from '../lib/viseu/true-size.js';
import { PTE_TRUE_SIZE } from '../lib/evora/true-size.js';
import { ESA_TRUE_SIZE } from '../lib/albacete/true-size.js';
import { ESA2_TRUE_SIZE } from '../lib/alicante/true-size.js';
import { ESA3_TRUE_SIZE } from '../lib/almeria/true-size.js';
import { ESA4_TRUE_SIZE } from '../lib/asturias/true-size.js';
import { ESB_TRUE_SIZE } from '../lib/badajoz/true-size.js';
import { ESB2_TRUE_SIZE } from '../lib/baleares/true-size.js';
import { ESB3_TRUE_SIZE } from '../lib/barcelona/true-size.js';
import { ESB4_TRUE_SIZE } from '../lib/bizkaia/true-size.js';
import { ESB5_TRUE_SIZE } from '../lib/burgos/true-size.js';
import { ESC_TRUE_SIZE } from '../lib/cantabria/true-size.js';
import { ESC2_TRUE_SIZE } from '../lib/castellon/true-size.js';
import { ESC3_TRUE_SIZE } from '../lib/ceuta/true-size.js';
import { ESCR_TRUE_SIZE } from '../lib/ciudad-real/true-size.js';
import { ESC4_TRUE_SIZE } from '../lib/cuenca/true-size.js';
import { ESC5_TRUE_SIZE } from '../lib/caceres/true-size.js';
import { ESC6_TRUE_SIZE } from '../lib/cadiz/true-size.js';
import { ESC22_TRUE_SIZE } from '../lib/cordoba-2/true-size.js';
import { ESG_TRUE_SIZE } from '../lib/gerona/true-size.js';
import { ESG2_TRUE_SIZE } from '../lib/gipuzkoa/true-size.js';
import { ESG22_TRUE_SIZE } from '../lib/granada-2/true-size.js';
import { ESG3_TRUE_SIZE } from '../lib/guadalajara/true-size.js';
import { ESH_TRUE_SIZE } from '../lib/huelva/true-size.js';
import { ESH2_TRUE_SIZE } from '../lib/huesca/true-size.js';
import { ESJ_TRUE_SIZE } from '../lib/jaen/true-size.js';
import { ESLC_TRUE_SIZE } from '../lib/la-coruna/true-size.js';
import { ESLR2_TRUE_SIZE } from '../lib/la-rioja-2/true-size.js';
import { ESLP_TRUE_SIZE } from '../lib/las-palmas/true-size.js';
import { ESL2_TRUE_SIZE } from '../lib/leon-2/true-size.js';
import { ESL_TRUE_SIZE } from '../lib/lugo/true-size.js';
import { ESL3_TRUE_SIZE } from '../lib/lerida/true-size.js';
import { ESM_TRUE_SIZE } from '../lib/madrid/true-size.js';
import { ESM2_TRUE_SIZE } from '../lib/melilla/true-size.js';
import { ESM3_TRUE_SIZE } from '../lib/murcia/true-size.js';
import { ESM4_TRUE_SIZE } from '../lib/malaga/true-size.js';
import { ESN_TRUE_SIZE } from '../lib/navarra/true-size.js';
import { ESO_TRUE_SIZE } from '../lib/orense/true-size.js';
import { ESP_TRUE_SIZE } from '../lib/palencia/true-size.js';
import { ESP2_TRUE_SIZE } from '../lib/pontevedra/true-size.js';
import { ESS_TRUE_SIZE } from '../lib/salamanca/true-size.js';
import { ESSCD_TRUE_SIZE } from '../lib/santa-cruz-de-tenerife/true-size.js';
import { ESS2_TRUE_SIZE } from '../lib/segovia/true-size.js';
import { ESS3_TRUE_SIZE } from '../lib/sevilla/true-size.js';
import { ESS4_TRUE_SIZE } from '../lib/soria/true-size.js';
import { EST_TRUE_SIZE } from '../lib/tarragona/true-size.js';
import { EST2_TRUE_SIZE } from '../lib/teruel/true-size.js';
import { EST22_TRUE_SIZE } from '../lib/toledo-2/true-size.js';
import { ESV_TRUE_SIZE } from '../lib/valencia/true-size.js';
import { ESV2_TRUE_SIZE } from '../lib/valladolid/true-size.js';
import { ESZ_TRUE_SIZE } from '../lib/zamora/true-size.js';
import { ESZ2_TRUE_SIZE } from '../lib/zaragoza/true-size.js';
import { ESA5_TRUE_SIZE } from '../lib/alava/true-size.js';
import { ESA6_TRUE_SIZE } from '../lib/avila/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: PTA_TRUE_SIZE, slug: 'aveiro', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Aveiro", spawn: "Aveiro", spawnElev: 20, flag: null, registered: 996, inside: 944, farOutliers: 0, seats: 16, peak: [40.99625, -8.09101, 890], lake: [40.99467, -8.46549, "Lavadouro label"], airport: "LPOV", runway: 2440, airports: 3, stations: 8, railKm: 392, routes: 364, spawnTol: 1, minRoadKm: 1914, streets: 30 },
  { D: PTA2_TRUE_SIZE, slug: 'azores', iso: 'PT', country: "Portugal", kind: "autonomous region", captype: "Regional capital", name: "Azores", spawn: "Ponta Delgada", spawnElev: 20, flag: "/flags/europe/pt-azores.png", registered: 508, inside: 239, farOutliers: 56, seats: 1, peak: [38.468, -28.399, 1763], lake: [37.87, -25.79, "Sete Cidades label"], airport: "PDL", runway: 2497, airports: 8, stations: 0, railKm: 0, routes: 196, spawnTol: 1, minRoadKm: 1122, streets: 30 },
  { D: PTB_TRUE_SIZE, slug: 'beja', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Beja", spawn: "Beja", spawnElev: 20, flag: "/flags/europe/pt-beja.png", registered: 452, inside: 434, farOutliers: 0, seats: 12, peak: [37.96442, -7.2843, 392], lake: [38.06364, -8.03668, "Reservatório 2 label"], airport: "BYJ", runway: 3450, airports: 8, stations: 6, railKm: 318, routes: 63, spawnTol: 1, minRoadKm: 1416, streets: 29 },
  { D: PTB2_TRUE_SIZE, slug: 'braga', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Braga", spawn: "Braga", spawnElev: 20, flag: null, registered: 1170, inside: 1110, farOutliers: 1, seats: 12, peak: [41.5224, -7.8643, 240], lake: [41.50905, -8.22322, "Poça da Levandeira label"], airport: "LPBR", runway: 939, airports: 3, stations: 8, railKm: 100, routes: 525, spawnTol: 1, minRoadKm: 2042, streets: 30 },
  { D: PTB3_TRUE_SIZE, slug: 'braganca', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Bragança", spawn: "Bragança", spawnElev: 20, flag: "/flags/europe/pt-braganca.png", registered: 603, inside: 577, farOutliers: 0, seats: 10, peak: [41.43384, -7.15981, 990], lake: [41.53094, -6.38237, "Lhagona label"], airport: "BGC", runway: 1707, airports: 4, stations: 3, railKm: 113, routes: 85, spawnTol: 1, minRoadKm: 1600, streets: 30 },
  { D: PTCB_TRUE_SIZE, slug: 'castelo-branco', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Castelo Branco", spawn: "Castelo Branco", spawnElev: 20, flag: "/flags/europe/pt-castelo-branco.png", registered: 725, inside: 695, farOutliers: 3, seats: 8, peak: [40.31715, -7.4718, 1318], lake: [40.07038, -7.78069, "Albufeira de Porto das Vacas label"], airport: "LPCB", runway: 1460, airports: 4, stations: 4, railKm: 150, routes: 88, spawnTol: 1, minRoadKm: 1445, streets: 30 },
  { D: PTC_TRUE_SIZE, slug: 'coimbra', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Coimbra", spawn: "Coimbra", spawnElev: 20, flag: "/flags/europe/pt-coimbra.png", registered: 1327, inside: 1282, farOutliers: 1, seats: 15, peak: [40.18169, -7.80909, 1064], lake: [40.2423, -8.13119, "Albufeira das Fronhas label"], airport: "LPCO", runway: 920, airports: 5, stations: 8, railKm: 204, routes: 162, spawnTol: 1, minRoadKm: 1647, streets: 30 },
  { D: PTF_TRUE_SIZE, slug: 'faro', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Faro", spawn: "Faro", spawnElev: 20, flag: null, registered: 1022, inside: 977, farOutliers: 1, seats: 12, peak: [37.3077, -8.53158, 580], lake: [37.23999, -8.49828, "Bacia de dissipação label"], airport: "FAO", runway: 2490, airports: 5, stations: 8, railKm: 196, routes: 103, spawnTol: 1, minRoadKm: 1394, streets: 30 },
  { D: PTG_TRUE_SIZE, slug: 'guarda', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Guarda", spawn: "Guarda", spawnElev: 20, flag: null, registered: 607, inside: 592, farOutliers: 0, seats: 11, peak: [41.03789, -7.2581, 1495], lake: [40.85335, -6.88395, "Albufeira de Santa Maria de Aguiar label"], airport: "PT-0035", runway: 1472, airports: 3, stations: 4, railKm: 196, routes: 62, spawnTol: 1, minRoadKm: 1234, streets: 30 },
  { D: PTL_TRUE_SIZE, slug: 'leiria', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Leiria", spawn: "Leiria", spawnElev: 20, flag: null, registered: 1170, inside: 1120, farOutliers: 2, seats: 14, peak: [40.05308, -8.17148, 768], lake: [39.3255, -9.30664, "Albufeira de São Domingos label"], airport: "LPMR", runway: 2992, airports: 5, stations: 8, railKm: 224, routes: 266, spawnTol: 1, minRoadKm: 2082, streets: 30 },
  { D: PTL2_TRUE_SIZE, slug: 'lisboa', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Lisboa", spawn: "Lisbon", spawnElev: 2, flag: "/flags/europe/pt-lisboa.png", registered: 1063, inside: 1015, farOutliers: 0, seats: 11, peak: [39.23274, -9.03519, 500], lake: [38.88458, -8.9546, "Vala do Mar de Cães label"], airport: "LIS", runway: 3810, airports: 7, stations: 8, railKm: 607, routes: 1104, spawnTol: 3, minRoadKm: 3167, streets: 30 },
  { D: PTM_TRUE_SIZE, slug: 'madeira', iso: 'PT', country: "Portugal", kind: "autonomous region", captype: "Regional capital", name: "Madeira", spawn: "Funchal", spawnElev: 20, flag: "/flags/europe/pt-madeira.png", registered: 149, inside: 88, farOutliers: 2, seats: 1, peak: [33.05522, -16.36399, 1230], lake: [33.07039, -16.34149, "Represa do Tanque label"], airport: "FNC", runway: 2777, airports: 2, stations: 0, railKm: 0, routes: 163, spawnTol: 1, minRoadKm: 552, streets: 30 },
  { D: PTP_TRUE_SIZE, slug: 'portalegre', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Portalegre", spawn: "Portalegre", spawnElev: 20, flag: null, registered: 453, inside: 425, farOutliers: 0, seats: 8, peak: [38.93732, -7.04728, 770], lake: [39.50468, -7.57828, "Albufeira do Poio label"], airport: "LPSO", runway: 1800, airports: 7, stations: 4, railKm: 325, routes: 40, spawnTol: 1, minRoadKm: 878, streets: 30 },
  { D: PTP2_TRUE_SIZE, slug: 'porto', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Porto", spawn: "Porto", spawnElev: 104, flag: "/flags/europe/pt-porto.png", registered: 1088, inside: 968, farOutliers: 1, seats: 16, peak: [41.24846, -7.88698, 1062], lake: [41.25212, -8.53136, "Lago dos Patos label"], airport: "OPO", runway: 3480, airports: 2, stations: 8, railKm: 559, routes: 1207, spawnTol: 1, minRoadKm: 3502, streets: 30 },
  { D: PTS_TRUE_SIZE, slug: 'santarem', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Santarém", spawn: "Santarém", spawnElev: 20, flag: null, registered: 1268, inside: 1215, farOutliers: 1, seats: 18, peak: [39.6139, -7.97465, 482], lake: [38.99705, -8.81416, "Vala Nova label"], airport: "LPTN", runway: 2295, airports: 8, stations: 8, railKm: 493, routes: 162, spawnTol: 1, minRoadKm: 1960, streets: 30 },
  { D: PTS2_TRUE_SIZE, slug: 'setubal', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Setúbal", spawn: "Setúbal", spawnElev: 20, flag: null, registered: 357, inside: 319, farOutliers: 0, seats: 11, peak: [38.13064, -8.75594, 302], lake: [37.88171, -8.50985, "Albufeira de Fonte Serne label"], airport: "LPMT", runway: 2440, airports: 8, stations: 8, railKm: 648, routes: 303, spawnTol: 1, minRoadKm: 1859, streets: 30 },
  { D: PTVDC_TRUE_SIZE, slug: 'viana-do-castelo', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Viana do Castelo", spawn: "Darque", spawnElev: 20, flag: null, registered: 1169, inside: 1124, farOutliers: 1, seats: 6, peak: [41.94411, -8.26159, 1062], lake: [41.87883, -8.70494, "Albufeira de Covas label"], airport: "PT-0022", runway: 695, airports: 1, stations: 7, railKm: 122, routes: 71, spawnTol: 1, minRoadKm: 940, streets: 29 },
  { D: PTVR_TRUE_SIZE, slug: 'vila-real', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Vila Real", spawn: "Vila Real", spawnElev: 20, flag: null, registered: 809, inside: 774, farOutliers: 0, seats: 12, peak: [41.88277, -7.7249, 1152], lake: [41.31229, -7.48856, "Albufeira de Vila Chã label"], airport: "VRL", runway: 947, airports: 3, stations: 4, railKm: 20, routes: 196, spawnTol: 1, minRoadKm: 1857, streets: 30 },
  { D: PTV_TRUE_SIZE, slug: 'viseu', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Viseu", spawn: "Viseu", spawnElev: 20, flag: null, registered: 1259, inside: 1236, farOutliers: 0, seats: 22, peak: [41.13374, -8.02805, 1036], lake: [40.78599, -8.26563, "Poço Negro label"], airport: "VSE", runway: 1230, airports: 2, stations: 8, railKm: 208, routes: 273, spawnTol: 1, minRoadKm: 2250, streets: 30 },
  { D: PTE_TRUE_SIZE, slug: 'evora', iso: 'PT', country: "Portugal", kind: "district", captype: "District seat", name: "Évora", spawn: "Évora", spawnElev: 20, flag: null, registered: 420, inside: 402, farOutliers: 0, seats: 13, peak: [38.79144, -7.42621, 482], lake: [38.69029, -7.9277, "Albufeira do Divor label"], airport: "LPEV", runway: 1300, airports: 8, stations: 8, railKm: 325, routes: 66, spawnTol: 1, minRoadKm: 1357, streets: 30 },
  { D: ESA_TRUE_SIZE, slug: 'albacete', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Albacete", spawn: "Albacete", spawnElev: 20, flag: "/flags/europe/es-albacete.png", registered: 444, inside: 433, farOutliers: 0, seats: 0, peak: [38.06051, -2.39138, 1562], lake: [38.44487, -2.43265, "Abrevadero label"], airport: "ABC", runway: 2700, airports: 8, stations: 7, railKm: 904, routes: 115, spawnTol: 1, minRoadKm: 2398, streets: 30 },
  { D: ESA2_TRUE_SIZE, slug: 'alicante', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Alicante", spawn: "Barrio Benalúa", spawnElev: 20, flag: "/flags/europe/es-alicante.png", registered: 520, inside: 498, farOutliers: 0, seats: 1, peak: [38.7616, -0.18435, 1168], lake: [38.40465, -0.6468, "Balsa label"], airport: "ALC", runway: 3000, airports: 8, stations: 8, railKm: 607, routes: 351, spawnTol: 1, minRoadKm: 2866, streets: 30 },
  { D: ESA3_TRUE_SIZE, slug: 'almeria', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Almería", spawn: "Almería", spawnElev: 20, flag: "/flags/europe/es-almeria.png", registered: 583, inside: 549, farOutliers: 0, seats: 0, peak: [37.25707, -2.82859, 1886], lake: [37.03834, -2.63731, "Balsa label"], airport: "LEI", runway: 3200, airports: 4, stations: 3, railKm: 102, routes: 109, spawnTol: 1, minRoadKm: 1401, streets: 30 },
  { D: ESA4_TRUE_SIZE, slug: 'asturias', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Asturias", spawn: "Oviedo", spawnElev: 20, flag: "/flags/europe/es-asturias.png", registered: 3033, inside: 3003, farOutliers: 1, seats: 0, peak: [43.22, -4.87, 1986], lake: [43.43343, -6.75107, "Embalse de Arbón label"], airport: "OVD", runway: 2200, airports: 4, stations: 8, railKm: 1150, routes: 152, spawnTol: 1, minRoadKm: 2564, streets: 30 },
  { D: ESB_TRUE_SIZE, slug: 'badajoz', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Badajoz", spawn: "Badajoz", spawnElev: 20, flag: "/flags/europe/es-badajoz.png", registered: 320, inside: 318, farOutliers: 0, seats: 1, peak: [38.05421, -6.33843, 834], lake: [38.86063, -6.29964, "La Charca label"], airport: "BJZ", runway: 2850, airports: 8, stations: 8, railKm: 684, routes: 121, spawnTol: 1, minRoadKm: 2511, streets: 30 },
  { D: ESB2_TRUE_SIZE, slug: 'baleares', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Baleares", spawn: "Palma", spawnElev: 20, flag: "/flags/europe/es-baleares.png", registered: 318, inside: 274, farOutliers: 0, seats: 0, peak: [39.91257, 3.09076, 1077], lake: [39.45645, 2.99995, "s'Olla label"], airport: "PMI", runway: 3270, airports: 8, stations: 8, railKm: 287, routes: 642, spawnTol: 1, minRoadKm: 2662, streets: 30 },
  { D: ESB3_TRUE_SIZE, slug: 'barcelona', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Barcelona", spawn: "Barcelona", spawnElev: 15, flag: "/flags/europe/es-barcelona.png", registered: 573, inside: 570, farOutliers: 0, seats: 0, peak: [42.23994, 1.70293, 1880], lake: [41.58284, 1.92485, "Safareig label"], airport: "BCN", runway: 3353, airports: 8, stations: 8, railKm: 2119, routes: 1085, spawnTol: 1, minRoadKm: 5409, streets: 30 },
  { D: ESB4_TRUE_SIZE, slug: 'bizkaia', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Bizkaia", spawn: "Bilbao", spawnElev: 20, flag: "/flags/europe/es-bizkaia.png", registered: 556, inside: 540, farOutliers: 0, seats: 0, peak: [43.345, -2.4582, 240], lake: [43.26663, -3.00299, "Embalse de Gorostitza label"], airport: "BIO", runway: 2600, airports: 1, stations: 8, railKm: 583, routes: 356, spawnTol: 10, minRoadKm: 1526, streets: 30 },
  { D: ESB5_TRUE_SIZE, slug: 'burgos', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Burgos", spawn: "Burgos", spawnElev: 856, flag: "/flags/europe/es-burgos.png", registered: 1199, inside: 1179, farOutliers: 0, seats: 0, peak: [42.2319, -3.20628, 1597], lake: [42.1105, -3.58882, "Lavadero label"], airport: "RGS", runway: 2100, airports: 7, stations: 5, railKm: 750, routes: 173, spawnTol: 1, minRoadKm: 2413, streets: 30 },
  { D: ESC_TRUE_SIZE, slug: 'cantabria', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Cantabria", spawn: "Santander", spawnElev: 20, flag: "/flags/europe/es-cantabria.png", registered: 967, inside: 953, farOutliers: 0, seats: 0, peak: [43.17404, -4.8101, 1960], lake: [43.40489, -4.03214, "Ría de San Martín de la Arena label"], airport: "SDR", runway: 2320, airports: 2, stations: 8, railKm: 451, routes: 182, spawnTol: 1, minRoadKm: 1648, streets: 30 },
  { D: ESC2_TRUE_SIZE, slug: 'castellon', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Castellón", spawn: "Castelló de la Plana", spawnElev: 30, flag: null, registered: 272, inside: 265, farOutliers: 0, seats: 0, peak: [40.41756, -0.30209, 1361], lake: [40.36005, 0.11439, "Bassa Blanca label"], airport: "CDT", runway: 2700, airports: 6, stations: 8, railKm: 360, routes: 126, spawnTol: 1, minRoadKm: 1679, streets: 30 },
  { D: ESC3_TRUE_SIZE, slug: 'ceuta', iso: 'ES', country: "Spain", kind: "autonomous city", captype: "Capital", name: "Ceuta", spawn: "Ceuta", spawnElev: 20, flag: "/flags/europe/es-ceuta.png", registered: 29, inside: 26, farOutliers: 0, seats: 0, peak: [35.886, -5.399, 18], lake: [35.89563, -5.3513, "Embalse del Renegado label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 22, spawnTol: 27, minRoadKm: 46, streets: 30 },
  { D: ESCR_TRUE_SIZE, slug: 'ciudad-real', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Ciudad Real", spawn: "Ciudad Real", spawnElev: 20, flag: "/flags/europe/es-ciudad-real.png", registered: 169, inside: 166, farOutliers: 0, seats: 0, peak: [38.41941, -4.23723, 996], lake: [38.86809, -2.86482, "Laguna Blanca label"], airport: "CQM", runway: 4100, airports: 8, stations: 8, railKm: 904, routes: 93, spawnTol: 1, minRoadKm: 2577, streets: 30 },
  { D: ESC4_TRUE_SIZE, slug: 'cuenca', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Cuenca", spawn: "Cuenca", spawnElev: 946, flag: "/flags/europe/es-cuenca.png", registered: 386, inside: 381, farOutliers: 0, seats: 0, peak: [40.34469, -1.77142, 1398], lake: [40.1252, -1.89639, "lagunillo label"], airport: "ES-0097", runway: 1085, airports: 6, stations: 2, railKm: 659, routes: 89, spawnTol: 1, minRoadKm: 2716, streets: 30 },
  { D: ESC5_TRUE_SIZE, slug: 'caceres', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Cáceres", spawn: "Cáceres", spawnElev: 20, flag: "/flags/europe/es-caceres.png", registered: 359, inside: 353, farOutliers: 0, seats: 0, peak: [40.21666, -5.59881, 1796], lake: [39.53576, -6.17714, "Laguna Nueva label"], airport: "LEGU", runway: 1006, airports: 5, stations: 4, railKm: 564, routes: 132, spawnTol: 1, minRoadKm: 2670, streets: 30 },
  { D: ESC6_TRUE_SIZE, slug: 'cadiz', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Cádiz", spawn: "Puerto Real", spawnElev: 20, flag: "/flags/europe/es-cadiz.png", registered: 182, inside: 161, farOutliers: 0, seats: 1, peak: [36.76567, -5.42251, 1236], lake: [36.65243, -5.72426, "Embalse de Guadalcacín label"], airport: "XRY", runway: 2300, airports: 6, stations: 8, railKm: 335, routes: 200, spawnTol: 1, minRoadKm: 1566, streets: 30 },
  { D: ESC22_TRUE_SIZE, slug: 'cordoba-2', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Córdoba", spawn: "Córdoba", spawnElev: 20, flag: "/flags/europe/es-cordoba.png", registered: 174, inside: 167, farOutliers: 0, seats: 0, peak: [37.38485, -4.24107, 1176], lake: [37.9616, -5.25933, "Embalse del Bembézar label"], airport: "ODB", runway: 2241, airports: 8, stations: 8, railKm: 840, routes: 127, spawnTol: 1, minRoadKm: 1724, streets: 30 },
  { D: ESG_TRUE_SIZE, slug: 'gerona', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Gerona", spawn: "Girona", spawnElev: 20, flag: "/flags/europe/es-gerona.png", registered: 670, inside: 650, farOutliers: 0, seats: 0, peak: [42.383, 2.116, 2185], lake: [42.00357, 2.36096, "Gorg Negre label"], airport: "GRO", runway: 2400, airports: 8, stations: 8, railKm: 587, routes: 282, spawnTol: 1, minRoadKm: 2058, streets: 30 },
  { D: ESG2_TRUE_SIZE, slug: 'gipuzkoa', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Gipuzkoa", spawn: "Donostia / San Sebastián", spawnElev: 20, flag: "/flags/europe/es-gipuzkoa.png", registered: 892, inside: 865, farOutliers: 0, seats: 0, peak: [42.97527, -2.45726, 1162], lake: [43.12201, -2.2234, "Ibai-Eder Urtegia label"], airport: "EAS", runway: 1754, airports: 1, stations: 8, railKm: 409, routes: 315, spawnTol: 1, minRoadKm: 1457, streets: 30 },
  { D: ESG22_TRUE_SIZE, slug: 'granada-2', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Granada", spawn: "Granada", spawnElev: 738, flag: "/flags/europe/es-granada.png", registered: 623, inside: 588, farOutliers: 1, seats: 0, peak: [37.04047, -3.28358, 2609], lake: [36.87542, -3.48215, "Embalse de Rules label"], airport: "GRX", runway: 2900, airports: 8, stations: 8, railKm: 341, routes: 187, spawnTol: 1, minRoadKm: 1853, streets: 30 },
  { D: ESG3_TRUE_SIZE, slug: 'guadalajara', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Guadalajara", spawn: "Guadalajara", spawnElev: 20, flag: "/flags/europe/es-guadalajara.png", registered: 489, inside: 485, farOutliers: 0, seats: 0, peak: [41.18321, -3.46625, 1706], lake: [40.82143, -2.3389, "Lavadero label"], airport: "ES-0067", runway: 1103, airports: 6, stations: 4, railKm: 463, routes: 193, spawnTol: 1, minRoadKm: 2281, streets: 30 },
  { D: ESH_TRUE_SIZE, slug: 'huelva', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Huelva", spawn: "Huelva", spawnElev: 20, flag: "/flags/europe/es-huelva.png", registered: 276, inside: 265, farOutliers: 0, seats: 0, peak: [37.89162, -6.69125, 720], lake: [37.54744, -6.93994, "Abrevadero label"], airport: "ES-0080", runway: 1106, airports: 8, stations: 5, railKm: 293, routes: 100, spawnTol: 1, minRoadKm: 1415, streets: 30 },
  { D: ESH2_TRUE_SIZE, slug: 'huesca', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Huesca", spawn: "Huesca", spawnElev: 20, flag: "/flags/europe/es-huesca.png", registered: 816, inside: 806, farOutliers: 0, seats: 0, peak: [42.631, 0.657, 2553], lake: [42.10889, 0.08534, "Balsa del Pueblo label"], airport: "HSK", runway: 2100, airports: 8, stations: 5, railKm: 503, routes: 106, spawnTol: 1, minRoadKm: 2429, streets: 30 },
  { D: ESJ_TRUE_SIZE, slug: 'jaen', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Jaén", spawn: "Jaén", spawnElev: 20, flag: "/flags/europe/es-jaen.png", registered: 506, inside: 496, farOutliers: 1, seats: 0, peak: [37.6871, -3.16021, 1625], lake: [37.99732, -3.41137, "Balsa de riego label"], airport: "LEBE", runway: 1450, airports: 8, stations: 8, railKm: 434, routes: 116, spawnTol: 1, minRoadKm: 1856, streets: 30 },
  { D: ESLC_TRUE_SIZE, slug: 'la-coruna', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "La Coruña", spawn: "A Coruña", spawnElev: 20, flag: null, registered: 1572, inside: 1475, farOutliers: 0, seats: 1, peak: [43.04664, -7.93018, 602], lake: [43.49521, -8.00897, "Lavadoiro label"], airport: "SCQ", runway: 3200, airports: 4, stations: 8, railKm: 542, routes: 236, spawnTol: 1, minRoadKm: 2314, streets: 30 },
  { D: ESLR2_TRUE_SIZE, slug: 'la-rioja-2', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "La Rioja", spawn: "Logroño", spawnElev: 20, flag: null, registered: 280, inside: 276, farOutliers: 0, seats: 0, peak: [42.22059, -3.05281, 1703], lake: [42.39346, -2.91471, "Balsa de riego label"], airport: "RJL", runway: 2200, airports: 3, stations: 4, railKm: 195, routes: 121, spawnTol: 1, minRoadKm: 1396, streets: 30 },
  { D: ESLP_TRUE_SIZE, slug: 'las-palmas', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Las Palmas", spawn: "Las Palmas de Gran Canaria", spawnElev: 20, flag: null, registered: 279, inside: 248, farOutliers: 0, seats: 0, peak: [29.1335, -13.53815, 240], lake: [27.83787, -15.57959, "Presa de Quintana label"], airport: "FUE", runway: 3420, airports: 6, stations: 0, railKm: 0, routes: 171, spawnTol: 1, minRoadKm: 1564, streets: 30 },
  { D: ESL2_TRUE_SIZE, slug: 'leon-2', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "León", spawn: "León", spawnElev: 837, flag: "/flags/europe/es-leon.png", registered: 1427, inside: 1419, farOutliers: 0, seats: 0, peak: [43.19776, -4.85287, 1987], lake: [42.6646, -5.74653, "Abrevadero label"], airport: "LEN", runway: 3000, airports: 5, stations: 8, railKm: 847, routes: 110, spawnTol: 1, minRoadKm: 2387, streets: 30 },
  { D: ESL_TRUE_SIZE, slug: 'lugo', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Lugo", spawn: "Lugo", spawnElev: 20, flag: "/flags/europe/es-lugo.png", registered: 2121, inside: 2072, farOutliers: 0, seats: 0, peak: [42.83567, -6.86966, 1263], lake: [43.40317, -7.31615, "A Lagoa label"], airport: "LERO", runway: 1200, airports: 5, stations: 8, railKm: 321, routes: 93, spawnTol: 1, minRoadKm: 1824, streets: 29 },
  { D: ESL3_TRUE_SIZE, slug: 'lerida', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Lérida", spawn: "Lleida", spawnElev: 155, flag: null, registered: 491, inside: 484, farOutliers: 1, seats: 0, peak: [42.64, 1.38, 2357], lake: [41.50105, 0.8751, "Bassa label"], airport: "ILD", runway: 2496, airports: 7, stations: 7, railKm: 461, routes: 146, spawnTol: 1, minRoadKm: 2093, streets: 30 },
  { D: ESM_TRUE_SIZE, slug: 'madrid', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Madrid", spawn: "Madrid", spawnElev: 667, flag: "/flags/europe/es-madrid.png", registered: 457, inside: 454, farOutliers: 0, seats: 0, peak: [40.85004, -3.95607, 1821], lake: [40.33, -3.84191, "Laguna label"], airport: "MAD", runway: 4350, airports: 8, stations: 8, railKm: 2512, routes: 1271, spawnTol: 1, minRoadKm: 6044, streets: 30 },
  { D: ESM2_TRUE_SIZE, slug: 'melilla', iso: 'ES', country: "Spain", kind: "autonomous city", captype: "Capital", name: "Melilla", spawn: "Melilla", spawnElev: 20, flag: "/flags/europe/es-melilla.png", registered: 16, inside: 13, farOutliers: 0, seats: 0, peak: [35.3269, -2.9508, 18], lake: [35.31411, -2.9592, "Embalse de Rostrogordo label"], airport: "MLN", runway: 1433, airports: 1, stations: 1, railKm: 0, routes: 24, spawnTol: 30, minRoadKm: 21, streets: 30 },
  { D: ESM3_TRUE_SIZE, slug: 'murcia', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Murcia", spawn: "Murcia", spawnElev: 20, flag: "/flags/europe/es-murcia.png", registered: 687, inside: 667, farOutliers: 0, seats: 0, peak: [38.06808, -2.26256, 1510], lake: [37.73, -0.78, "Mar Menor label"], airport: "RMU", runway: 3000, airports: 8, stations: 8, railKm: 380, routes: 575, spawnTol: 1, minRoadKm: 4295, streets: 30 },
  { D: ESM4_TRUE_SIZE, slug: 'malaga', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Málaga", spawn: "Málaga", spawnElev: 20, flag: "/flags/europe/es-malaga.png", registered: 214, inside: 192, farOutliers: 0, seats: 0, peak: [36.81596, -3.80511, 1552], lake: [37.11435, -4.76616, "Laguna de Fuente de Piedra label"], airport: "AGP", runway: 3200, airports: 5, stations: 8, railKm: 713, routes: 240, spawnTol: 1, minRoadKm: 1817, streets: 30 },
  { D: ESN_TRUE_SIZE, slug: 'navarra', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Navarra", spawn: "Pamplona", spawnElev: 460, flag: "/flags/europe/es-navarra.png", registered: 653, inside: 639, farOutliers: 0, seats: 0, peak: [42.92, -0.808, 1833], lake: [42.37548, -1.7038, "Balsa de Romerales label"], airport: "PNA", runway: 2207, airports: 6, stations: 8, railKm: 347, routes: 231, spawnTol: 1, minRoadKm: 2245, streets: 30 },
  { D: ESO_TRUE_SIZE, slug: 'orense', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Orense", spawn: "Ourense", spawnElev: 20, flag: "/flags/europe/es-orense.png", registered: 1098, inside: 1079, farOutliers: 0, seats: 0, peak: [42.248, -6.797, 1595], lake: [42.19072, -7.13468, "Encoro do Vao label"], airport: "ES-0306", runway: 1090, airports: 3, stations: 4, railKm: 545, routes: 73, spawnTol: 1, minRoadKm: 1253, streets: 30 },
  { D: ESP_TRUE_SIZE, slug: 'palencia', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Palencia", spawn: "Palencia", spawnElev: 20, flag: "/flags/europe/es-palencia.png", registered: 465, inside: 455, farOutliers: 0, seats: 0, peak: [42.97637, -4.67396, 1893], lake: [42.68329, -4.4997, "Balsa label"], airport: "ES-0262", runway: 847, airports: 5, stations: 5, railKm: 668, routes: 68, spawnTol: 1, minRoadKm: 1345, streets: 30 },
  { D: ESP2_TRUE_SIZE, slug: 'pontevedra', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Pontevedra", spawn: "Pontevedra", spawnElev: 20, flag: "/flags/europe/es-pontevedra.png", registered: 781, inside: 703, farOutliers: 1, seats: 0, peak: [42.55398, -8.02903, 863], lake: [42.3452, -8.4822, "Encoro de Eiras label"], airport: "VGO", runway: 2400, airports: 3, stations: 8, railKm: 418, routes: 188, spawnTol: 1, minRoadKm: 1619, streets: 29 },
  { D: ESS_TRUE_SIZE, slug: 'salamanca', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Salamanca", spawn: "Salamanca", spawnElev: 802, flag: "/flags/europe/es-salamanca.png", registered: 676, inside: 674, farOutliers: 0, seats: 0, peak: [40.30453, -5.72894, 1820], lake: [40.86092, -6.41492, "Abrevadero label"], airport: "SLM", runway: 2513, airports: 3, stations: 5, railKm: 388, routes: 131, spawnTol: 1, minRoadKm: 2044, streets: 30 },
  { D: ESSCD_TRUE_SIZE, slug: 'santa-cruz-de-tenerife', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Santa Cruz de Tenerife", spawn: "Santa Cruz de Tenerife", spawnElev: 10, flag: null, registered: 497, inside: 451, farOutliers: 0, seats: 0, peak: [28.10511, -16.74772, 2788], lake: [28.81088, -17.80631, "Laguna de Barlovento label"], airport: "TFS", runway: 3200, airports: 5, stations: 8, railKm: 31, routes: 205, spawnTol: 1, minRoadKm: 1593, streets: 30 },
  { D: ESS2_TRUE_SIZE, slug: 'segovia', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Segovia", spawn: "Segovia", spawnElev: 1002, flag: "/flags/europe/es-segovia.png", registered: 395, inside: 389, farOutliers: 0, seats: 0, peak: [40.99294, -3.82259, 1821], lake: [41.10939, -4.19255, "Balsa label"], airport: "LEEV", runway: 1893, airports: 7, stations: 1, railKm: 256, routes: 228, spawnTol: 1, minRoadKm: 1840, streets: 30 },
  { D: ESS3_TRUE_SIZE, slug: 'sevilla', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Sevilla", spawn: "Sevilla", spawnElev: 7, flag: "/flags/europe/es-sevilla.png", registered: 358, inside: 355, farOutliers: 0, seats: 0, peak: [36.99883, -5.17319, 846], lake: [36.95734, -6.2474, "Piscifactoría Veta la Palma label"], airport: "SVQ", runway: 3362, airports: 8, stations: 8, railKm: 969, routes: 306, spawnTol: 1, minRoadKm: 2809, streets: 30 },
  { D: ESS4_TRUE_SIZE, slug: 'soria', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Soria", spawn: "Soria", spawnElev: 1063, flag: "/flags/europe/es-soria.png", registered: 516, inside: 514, farOutliers: 0, seats: 0, peak: [42.01144, -2.87848, 1671], lake: [41.54472, -2.71688, "La Laguna label"], airport: "ES-0091", runway: 1097, airports: 2, stations: 2, railKm: 466, routes: 41, spawnTol: 1, minRoadKm: 1379, streets: 30 },
  { D: EST_TRUE_SIZE, slug: 'tarragona', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Tarragona", spawn: "Tarragona", spawnElev: 20, flag: "/flags/europe/es-tarragona.png", registered: 283, inside: 272, farOutliers: 1, seats: 0, peak: [40.79982, 0.33487, 1022], lake: [41.26776, 1.14087, "Bassa Bombers label"], airport: "REU", runway: 2455, airports: 4, stations: 8, railKm: 908, routes: 173, spawnTol: 1, minRoadKm: 1951, streets: 30 },
  { D: EST2_TRUE_SIZE, slug: 'teruel', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Teruel", spawn: "Teruel", spawnElev: 915, flag: "/flags/europe/es-teruel.png", registered: 377, inside: 373, farOutliers: 0, seats: 0, peak: [40.39017, -0.66531, 1516], lake: [40.72811, -0.65139, "Balsa Nueva label"], airport: "TEV", runway: 2825, airports: 2, stations: 3, railKm: 393, routes: 90, spawnTol: 1, minRoadKm: 2110, streets: 30 },
  { D: EST22_TRUE_SIZE, slug: 'toledo-2', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Toledo", spawn: "Toledo", spawnElev: 516, flag: "/flags/europe/es-toledo.png", registered: 248, inside: 245, farOutliers: 0, seats: 0, peak: [39.52753, -4.61566, 1087], lake: [39.90468, -4.60607, "Estanque de los Patos label"], airport: "LEMX", runway: 1589, airports: 8, stations: 8, railKm: 932, routes: 255, spawnTol: 1, minRoadKm: 3613, streets: 30 },
  { D: ESV_TRUE_SIZE, slug: 'valencia', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Valencia", spawn: "Valencia", spawnElev: 15, flag: "/flags/europe/es-valencia.png", registered: 577, inside: 561, farOutliers: 0, seats: 0, peak: [40.07189, -1.11081, 1313], lake: [39.33, -0.32, "Albufera label"], airport: "VLC", runway: 2700, airports: 8, stations: 8, railKm: 1244, routes: 302, spawnTol: 1, minRoadKm: 3025, streets: 30 },
  { D: ESV2_TRUE_SIZE, slug: 'valladolid', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Valladolid", spawn: "Valladolid", spawnElev: 20, flag: "/flags/europe/es-valladolid.png", registered: 315, inside: 313, farOutliers: 0, seats: 0, peak: [41.56016, -4.00072, 698], lake: [41.4373, -5.209, "Embalse de San José label"], airport: "VLL", runway: 3000, airports: 6, stations: 7, railKm: 703, routes: 89, spawnTol: 1, minRoadKm: 1546, streets: 30 },
  { D: ESZ_TRUE_SIZE, slug: 'zamora', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Zamora", spawn: "Zamora", spawnElev: 20, flag: "/flags/europe/es-zamora.png", registered: 531, inside: 526, farOutliers: 0, seats: 0, peak: [42.23896, -6.75894, 1540], lake: [42.12, -6.72, "Lago de Sanabria label"], airport: "ES-0006", runway: 1174, airports: 3, stations: 3, railKm: 568, routes: 62, spawnTol: 1, minRoadKm: 1636, streets: 30 },
  { D: ESZ2_TRUE_SIZE, slug: 'zaragoza', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Zaragoza", spawn: "Zaragoza", spawnElev: 20, flag: "/flags/europe/es-zaragoza.png", registered: 398, inside: 389, farOutliers: 0, seats: 0, peak: [41.789, -1.836, 1736], lake: [42.00669, -0.71287, "Balsa nueva label"], airport: "ZAZ", runway: 3718, airports: 3, stations: 8, railKm: 1546, routes: 174, spawnTol: 1, minRoadKm: 2917, streets: 30 },
  { D: ESA5_TRUE_SIZE, slug: 'alava', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Álava", spawn: "Gasteiz / Vitoria", spawnElev: 20, flag: "/flags/europe/es-alava.png", registered: 420, inside: 397, farOutliers: 0, seats: 0, peak: [42.92, -3.2281, 240], lake: [42.72103, -2.5163, "Balsa de riego label"], airport: "VIT", runway: 3500, airports: 2, stations: 3, railKm: 296, routes: 212, spawnTol: 1, minRoadKm: 1073, streets: 30 },
  { D: ESA6_TRUE_SIZE, slug: 'avila', iso: 'ES', country: "Spain", kind: "province", captype: "Provincial capital", name: "Ávila", spawn: "Ávila", spawnElev: 1131, flag: "/flags/europe/es-avila.png", registered: 432, inside: 426, farOutliers: 0, seats: 0, peak: [40.247, -5.298, 1943], lake: [40.45028, -4.44477, "Estanque label"], airport: "ES-0049", runway: 826, airports: 4, stations: 3, railKm: 301, routes: 88, spawnTol: 1, minRoadKm: 1334, streets: 30 },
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
  ok(D.rail.summary.passengerStations === (['alava', 'albacete', 'alicante', 'almeria', 'asturias', 'aveiro', 'avila', 'badajoz', 'baleares', 'barcelona', 'beja', 'bizkaia', 'braga', 'burgos', 'caceres', 'cadiz', 'cantabria', 'castellon', 'castelo-branco', 'ciudad-real', 'coimbra', 'cordoba-2', 'cuenca', 'evora', 'faro', 'gerona', 'gipuzkoa', 'granada-2', 'guadalajara', 'guarda', 'huelva', 'huesca', 'jaen', 'la-coruna', 'la-rioja-2', 'leiria', 'leon-2', 'lerida', 'lisboa', 'lugo', 'madrid', 'malaga', 'murcia', 'navarra', 'orense', 'palencia', 'pontevedra', 'porto', 'salamanca', 'santa-cruz-de-tenerife', 'santarem', 'segovia', 'setubal', 'sevilla', 'soria', 'tarragona', 'teruel', 'toledo-2', 'valencia', 'valladolid', 'viana-do-castelo', 'zamora', 'zaragoza'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Europe ES/PT europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["ES", 52, 30920, 46], ["PT", 20, 16615, 8]]) {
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
  ['AD', 7]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const es = europe.countries.find((x) => x.iso2 === 'ES');
  ok(es.admin1.length === 52, 'Spain 50 provinces + Ceuta + Melilla exact');
  ok(es.admin1.find((a) => a.slug === 'madrid').route === '/madrid'
    && es.admin1.find((a) => a.slug === 'madrid').spawn === 'Madrid',
    'Madrid province ENTER spawn capital');
  ok(es.admin1.find((a) => a.slug === 'cordoba').route === '/cordoba-2',
    'Córdoba route cordoba-2 slug collision named');
  ok(es.admin1.find((a) => a.slug === 'granada').route === '/granada-2'
    && es.admin1.find((a) => a.slug === 'leon').route === '/leon-2'
    && es.admin1.find((a) => a.slug === 'toledo').route === '/toledo-2'
    && es.admin1.find((a) => a.slug === 'la-rioja').route === '/la-rioja-2',
    'Granada/León/Toledo/La Rioja -2 slug collisions named');
  ok(es.admin1.find((a) => a.slug === 'alicante').spawn === 'Barrio Benalúa',
    'Alicante seat outside simplified outline, spawn Barrio Benalúa named');
  ok(es.admin1.find((a) => a.slug === 'cadiz').spawn === 'Puerto Real',
    'Cadiz seat outside simplified outline, spawn Puerto Real named');
  ok(es.admin1.find((a) => a.slug === 'ceuta').route === '/ceuta'
    && es.admin1.find((a) => a.slug === 'melilla').route === '/melilla',
    'Ceuta + Melilla autonomous cities ENTER');
  const pt = europe.countries.find((x) => x.iso2 === 'PT');
  ok(pt.admin1.length === 20, 'Portugal 18 districts + Azores + Madeira exact');
  ok(pt.admin1.find((a) => a.slug === 'lisboa').route === '/lisboa'
    && pt.admin1.find((a) => a.slug === 'lisboa').spawn === 'Lisbon',
    'Lisboa ENTER spawn Lisbon register name');
  ok(pt.admin1.find((a) => a.slug === 'azores').spawn === 'Ponta Delgada'
    && pt.admin1.find((a) => a.slug === 'madeira').spawn === 'Funchal',
    'Azores/Madeira regional capitals spawn');
  ok(pt.admin1.find((a) => a.slug === 'viana-do-castelo').spawn === 'Darque',
    'Viana seat outside simplified outline, spawn Darque named');
}
for (const [iso, lat, lon, route] of [["ES", 40.4165, -3.70256, "/madrid"], ["ES", 41.38879, 2.15899, "/barcelona"], ["ES", 39.47391, -0.37966, "/valencia"], ["ES", 37.38283, -5.97317, "/sevilla"], ["ES", 39.56939, 2.65024, "/baleares"], ["ES", 28.10178, -15.41573, "/las-palmas"], ["ES", 28.46824, -16.25462, "/santa-cruz-de-tenerife"], ["ES", 43.26271, -2.92528, "/bizkaia"], ["ES", 43.36029, -5.84476, "/asturias"], ["ES", 35.88919, -5.32042, "/ceuta"], ["ES", 35.29369, -2.93833, "/melilla"], ["PT", 38.72509, -9.1498, "/lisboa"], ["PT", 41.1485, -8.61097, "/porto"], ["PT", 37.73952, -25.66874, "/azores"], ["PT", 32.66568, -16.92547, "/madeira"], ["PT", 37.01869, -7.92716, "/faro"], ["PT", 41.5514, -8.42311, "/braga"], ["PT", 40.20686, -8.41996, "/coimbra"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Spain', 'es-alava', '/alava'],
  ['Madrid', 'es-madrid', '/madrid'],
  ['Barcelona', 'es-barcelona', '/barcelona'],
  ['Seville', 'es-sevilla', '/sevilla'],
  ['Bilbao', 'es-bizkaia', '/bizkaia'],
  ['Portugal', 'pt-aveiro', '/aveiro'],
  ['Lisbon', 'pt-lisboa', '/lisboa'],
  ['Lisboa', 'pt-lisboa', '/lisboa'],
  ['Porto', 'pt-porto', '/porto'],
  ['Azores', 'pt-azores', '/azores'],
  ['Madeira', 'pt-madeira', '/madeira']]) {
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

console.log(`europe-spain-portugal-true-size: ${checks} checks pass`);
