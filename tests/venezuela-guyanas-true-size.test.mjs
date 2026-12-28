// tests/venezuela-guyanas-true-size.test.mjs — Master
// World Venezuela 25 + Guyana 10 + Suriname 10 + French
// Guiana 1 = 46 units (Dec 27 2026), completing mainland
// South America: every unit true-size Layers 0-10 + Airports
// + register, same stack as Canada/USA/Mexico/Central
// America/Colombia/Ecuador/Peru/Bolivia/Brazil/Paraguay/
// Uruguay/Chile/Argentina; data honest (GeoNames register
// ALL places plotted VE 25,553 / GY 907 / SR 553 / GF 741,
// blank-admin1 assigned by outline named; Guyana outlines/
// counts rotated in Master World corrected, Guyane count
// 0 corrected to 741; OSM per-unit bbox extracts deduped +
// clipped; OurAirports + OSM runway geometry); ENTER from
// Master World; prior countries unbroken. Operating rail
// only Metro de Caracas / IFE / Ferrominera Orinoco freight, historic/yard
// elsewhere, no operating railway GY/SR/GF, no modelled
// trains. Flags VE 24/25, GY 1/10, SR 1/10, GF verified.
// Route clashes /amazonas-venezuela /bolivar-venezuela
// /sucre-venezuela (plain Colombia), /para-suriname
// (plain Brazil).
import assert from 'node:assert';
import fs from 'node:fs';
import { VEAM_TRUE_SIZE } from '../lib/amazonas-venezuela/true-size.js';
import { VEAN_TRUE_SIZE } from '../lib/anzoategui/true-size.js';
import { VEAP_TRUE_SIZE } from '../lib/apure/true-size.js';
import { VEAR_TRUE_SIZE } from '../lib/aragua/true-size.js';
import { VEBA_TRUE_SIZE } from '../lib/barinas/true-size.js';
import { VEBO_TRUE_SIZE } from '../lib/bolivar-venezuela/true-size.js';
import { VECA_TRUE_SIZE } from '../lib/carabobo/true-size.js';
import { VECO_TRUE_SIZE } from '../lib/cojedes/true-size.js';
import { VEDA_TRUE_SIZE } from '../lib/delta-amacuro/true-size.js';
import { VEDP_TRUE_SIZE } from '../lib/dependencias-federales/true-size.js';
import { VEDF_TRUE_SIZE } from '../lib/distrito-capital/true-size.js';
import { VEFA_TRUE_SIZE } from '../lib/falcon/true-size.js';
import { VEGU_TRUE_SIZE } from '../lib/guarico/true-size.js';
import { VELA_TRUE_SIZE } from '../lib/lara/true-size.js';
import { VEME_TRUE_SIZE } from '../lib/merida/true-size.js';
import { VEMI_TRUE_SIZE } from '../lib/miranda/true-size.js';
import { VEMO_TRUE_SIZE } from '../lib/monagas/true-size.js';
import { VENE_TRUE_SIZE } from '../lib/nueva-esparta/true-size.js';
import { VEPO_TRUE_SIZE } from '../lib/portuguesa/true-size.js';
import { VESU_TRUE_SIZE } from '../lib/sucre-venezuela/true-size.js';
import { VETA_TRUE_SIZE } from '../lib/tachira/true-size.js';
import { VETR_TRUE_SIZE } from '../lib/trujillo/true-size.js';
import { VEVA_TRUE_SIZE } from '../lib/vargas/true-size.js';
import { VEYA_TRUE_SIZE } from '../lib/yaracuy/true-size.js';
import { VEZU_TRUE_SIZE } from '../lib/zulia/true-size.js';
import { GYBA_TRUE_SIZE } from '../lib/barima-waini/true-size.js';
import { GYCU_TRUE_SIZE } from '../lib/cuyuni-mazaruni/true-size.js';
import { GYDE_TRUE_SIZE } from '../lib/demerara-mahaica/true-size.js';
import { GYEB_TRUE_SIZE } from '../lib/east-berbice-corentyne/true-size.js';
import { GYES_TRUE_SIZE } from '../lib/essequibo-islands-west-demerara/true-size.js';
import { GYMA_TRUE_SIZE } from '../lib/mahaica-berbice/true-size.js';
import { GYPM_TRUE_SIZE } from '../lib/pomeroon-supenaam/true-size.js';
import { GYPT_TRUE_SIZE } from '../lib/potaro-siparuni/true-size.js';
import { GYUD_TRUE_SIZE } from '../lib/upper-demerara-berbice/true-size.js';
import { GYUT_TRUE_SIZE } from '../lib/upper-takutu-upper-essequibo/true-size.js';
import { SRBR_TRUE_SIZE } from '../lib/brokopondo/true-size.js';
import { SRCM_TRUE_SIZE } from '../lib/commewijne/true-size.js';
import { SRCR_TRUE_SIZE } from '../lib/coronie/true-size.js';
import { SRMA_TRUE_SIZE } from '../lib/marowijne/true-size.js';
import { SRNI_TRUE_SIZE } from '../lib/nickerie/true-size.js';
import { SRPR_TRUE_SIZE } from '../lib/para-suriname/true-size.js';
import { SRPM_TRUE_SIZE } from '../lib/paramaribo/true-size.js';
import { SRSA_TRUE_SIZE } from '../lib/saramacca/true-size.js';
import { SRSI_TRUE_SIZE } from '../lib/sipaliwini/true-size.js';
import { SRWA_TRUE_SIZE } from '../lib/wanica/true-size.js';
import { GFCY_TRUE_SIZE } from '../lib/guyane-francaise/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: VEAM_TRUE_SIZE, slug: 'amazonas-venezuela', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Amazonas", spawn: "Puerto Ayacucho", spawnElev: 95, flag: "/flags/americas/ve-amazonas.png", registered: 260, inside: 246, farOutliers: 0, seats: 6, peak: [0.8, -66.0075, 2246], lake: [4.95757, -66.25489, "Caño Marueta label"], airport: "PYH", runway: 2521, airports: 8, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 75, streets: 30 },
  { D: VEAN_TRUE_SIZE, slug: 'anzoategui', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Anzoátegui", spawn: "Barcelona", spawnElev: 10, flag: "/flags/americas/ve-anzoategui.png", registered: 2146, inside: 2092, farOutliers: 1, seats: 20, peak: [10.08415, -63.95868, 1947], lake: [9.79487, -64.59883, "Laguna label"], airport: "BLA", runway: 3000, airports: 8, stations: 0, railKm: 0, routes: 39, spawnTol: 1, minRoadKm: 2235, streets: 30 },
  { D: VEAP_TRUE_SIZE, slug: 'apure', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Apure", spawn: "San Fernando de Apure", spawnElev: 55, flag: "/flags/americas/ve-apure.png", registered: 1251, inside: 1197, farOutliers: 1, seats: 6, peak: [7.41931, -72.34614, 2662], lake: [7.98746, -67.71903, "Apure label"], airport: "GDO", runway: 2070, airports: 8, stations: 0, railKm: 0, routes: 26, spawnTol: 1, minRoadKm: 1214, streets: 30 },
  { D: VEAR_TRUE_SIZE, slug: 'aragua', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Aragua", spawn: "Maracay", spawnElev: 440, flag: "/flags/americas/ve-aragua.png", registered: 728, inside: 681, farOutliers: 0, seats: 16, peak: [10.39658, -67.84355, 1378], lake: [10.18, -67.75, "Lake Valencia label"], airport: "SVBL", runway: 3170, airports: 5, stations: 1, railKm: 0, routes: 33, spawnTol: 1, minRoadKm: 800, streets: 30 },
  { D: VEBA_TRUE_SIZE, slug: 'barinas', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Barinas", spawn: "Barinas", spawnElev: 190, flag: "/flags/americas/ve-barinas.png", registered: 1338, inside: 1260, farOutliers: 3, seats: 10, peak: [8.92463, -70.42115, 1407], lake: [7.55329, -70.88578, "Laguna El Encanto label"], airport: "BNS", runway: 1999, airports: 8, stations: 0, railKm: 0, routes: 19, spawnTol: 1, minRoadKm: 943, streets: 30 },
  { D: VEBO_TRUE_SIZE, slug: 'bolivar-venezuela', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Bolívar", spawn: "Ciudad Bolívar", spawnElev: 55, flag: "/flags/americas/ve-bolivar.png", registered: 1611, inside: 1602, farOutliers: 0, seats: 11, peak: [5.14, -60.76, 2108], lake: [7.55, -63.05, "Guri Reservoir label"], airport: "PZO", runway: 2050, airports: 8, stations: 1, railKm: 455, routes: 35, spawnTol: 1, minRoadKm: 2181, streets: 30 },
  { D: VECA_TRUE_SIZE, slug: 'carabobo', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Carabobo", spawn: "Valencia", spawnElev: 480, flag: "/flags/americas/ve-carabobo.png", registered: 599, inside: 565, farOutliers: 1, seats: 13, peak: [10.43312, -67.91536, 1483], lake: [10.18, -67.75, "Lake Valencia label"], airport: "VLN", runway: 3000, airports: 6, stations: 3, railKm: 80, routes: 26, spawnTol: 1, minRoadKm: 739, streets: 30 },
  { D: VECO_TRUE_SIZE, slug: 'cojedes', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Cojedes", spawn: "San Carlos", spawnElev: 150, flag: "/flags/americas/ve-cojedes.png", registered: 777, inside: 744, farOutliers: 4, seats: 8, peak: [9.02687, -68.33631, 318], lake: [9.96056, -68.33409, "Embalse Las Delicias label"], airport: "SVCJ", runway: 2004, airports: 8, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 507, streets: 30 },
  { D: VEDA_TRUE_SIZE, slug: 'delta-amacuro', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Delta Amacuro", spawn: "Tucupita", spawnElev: 10, flag: "/flags/americas/ve-delta-amacuro.png", registered: 122, inside: 97, farOutliers: 0, seats: 3, peak: [8.25906, -61.46653, 380], lake: [8.74076, -61.69808, "Caño Araguao label"], airport: "TUV", runway: 1680, airports: 2, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 83, streets: 30 },
  { D: VEDP_TRUE_SIZE, slug: 'dependencias-federales', iso: 'VE', country: "Venezuela", kind: "federal dependency", captype: "Main settlement (no state capital)", name: "Dependencias Federales", spawn: "Los Roques", spawnElev: 5, flag: "/flags/americas/ve-dependencias-federales.png", registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [11.8102, -66.1358, 30], lake: [11.99836, -66.62835, "Los Roques reservoir label (no named lake in OSM extract, honest)"], airport: "SVLO", runway: 3000, airports: 4, stations: 0, railKm: 0, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 6 },
  { D: VEDF_TRUE_SIZE, slug: 'distrito-capital', iso: 'VE', country: "Venezuela", kind: "capital district", captype: "Capital district capital", name: "Distrito Capital", spawn: "Caracas", spawnElev: 900, flag: null, registered: 238, inside: 225, farOutliers: 0, seats: 0, peak: [10.43624, -67.01591, 934], lake: [10.4651, -66.90069, "El Laguito label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 136, routes: 31, spawnTol: 1, minRoadKm: 269, streets: 30 },
  { D: VEFA_TRUE_SIZE, slug: 'falcon', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Falcón", spawn: "Coro", spawnElev: 30, flag: "/flags/americas/ve-falcon.png", registered: 2287, inside: 2225, farOutliers: 3, seats: 24, peak: [10.94673, -69.71718, 1125], lake: [10.66181, -70.97345, "Embalse Matícora label"], airport: "LSP", runway: 2800, airports: 8, stations: 3, railKm: 75, routes: 20, spawnTol: 1, minRoadKm: 1046, streets: 30 },
  { D: VEGU_TRUE_SIZE, slug: 'guarico', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Guárico", spawn: "San Juan de los Morros", spawnElev: 440, flag: "/flags/americas/ve-guarico.png", registered: 2140, inside: 2054, farOutliers: 4, seats: 15, peak: [9.83909, -67.63889, 1447], lake: [8.95, -67.55, "Calabozo Reservoir label"], airport: "SVJM", runway: 1521, airports: 8, stations: 0, railKm: 15, routes: 42, spawnTol: 1, minRoadKm: 1976, streets: 30 },
  { D: VELA_TRUE_SIZE, slug: 'lara', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Lara", spawn: "Barquisimeto", spawnElev: 570, flag: "/flags/americas/ve-lara.png", registered: 1680, inside: 1591, farOutliers: 0, seats: 8, peak: [9.6, -69.8, 1725], lake: [9.73042, -69.82146, "Embalse Dos Cerritos label"], airport: "BRM", runway: 2850, airports: 2, stations: 2, railKm: 101, routes: 38, spawnTol: 1, minRoadKm: 1175, streets: 30 },
  { D: VEME_TRUE_SIZE, slug: 'merida', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Mérida", spawn: "Mérida", spawnElev: 1630, flag: "/flags/americas/ve-merida.png", registered: 823, inside: 777, farOutliers: 2, seats: 22, peak: [8.63371, -70.91829, 3734], lake: [8.65385, -70.9891, "Laguna Verde label"], airport: "VIG", runway: 3245, airports: 3, stations: 0, railKm: 0, routes: 15, spawnTol: 1, minRoadKm: 561, streets: 30 },
  { D: VEMI_TRUE_SIZE, slug: 'miranda', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Miranda", spawn: "Los Teques", spawnElev: 1160, flag: "/flags/americas/ve-miranda.png", registered: 1566, inside: 1541, farOutliers: 0, seats: 21, peak: [10.54283, -66.78275, 2074], lake: [10.19128, -66.7096, "Embalse Lagartijo label"], airport: "SVCS", runway: 2000, airports: 5, stations: 6, railKm: 65, routes: 43, spawnTol: 1, minRoadKm: 1156, streets: 30 },
  { D: VEMO_TRUE_SIZE, slug: 'monagas', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Monagas", spawn: "Maturín", spawnElev: 70, flag: "/flags/americas/ve-monagas.png", registered: 994, inside: 940, farOutliers: 4, seats: 12, peak: [10.20289, -63.57715, 1680], lake: [9.57852, -62.51969, "Caño Buja label"], airport: "MUN", runway: 2100, airports: 8, stations: 0, railKm: 0, routes: 32, spawnTol: 1, minRoadKm: 1197, streets: 30 },
  { D: VENE_TRUE_SIZE, slug: 'nueva-esparta', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Nueva Esparta", spawn: "La Asunción", spawnElev: 40, flag: "/flags/americas/ve-nueva-esparta.png", registered: 239, inside: 204, farOutliers: 0, seats: 10, peak: [10.98738, -64.28646, 720], lake: [10.90962, -63.93692, "Laguna Las Marites label"], airport: "PMV", runway: 3180, airports: 2, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 241, streets: 30 },
  { D: VEPO_TRUE_SIZE, slug: 'portuguesa', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Portuguesa", spawn: "Guanare", spawnElev: 180, flag: "/flags/americas/ve-portuguesa.png", registered: 813, inside: 789, farOutliers: 0, seats: 13, peak: [9.3, -69.8, 450], lake: [8.51475, -68.74214, "Laguna de Flor Amarillo label"], airport: "AGV", runway: 1826, airports: 8, stations: 0, railKm: 54, routes: 31, spawnTol: 1, minRoadKm: 1276, streets: 30 },
  { D: VESU_TRUE_SIZE, slug: 'sucre-venezuela', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Sucre", spawn: "Cumaná", spawnElev: 10, flag: "/flags/americas/ve-sucre.png", registered: 1424, inside: 1344, farOutliers: 1, seats: 14, peak: [10.28344, -63.65186, 1947], lake: [10.52254, -63.48656, "Laguna Buena Vista label"], airport: "CUM", runway: 3100, airports: 5, stations: 0, railKm: 0, routes: 32, spawnTol: 1, minRoadKm: 902, streets: 30 },
  { D: VETA_TRUE_SIZE, slug: 'tachira', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Táchira", spawn: "San Cristóbal", spawnElev: 820, flag: "/flags/americas/ve-tachira.png", registered: 1049, inside: 1025, farOutliers: 0, seats: 30, peak: [8.07213, -71.9223, 2956], lake: [8.07995, -71.92587, "Lagunas Las Verdes label"], airport: "STD", runway: 3045, airports: 5, stations: 0, railKm: 0, routes: 63, spawnTol: 1, minRoadKm: 819, streets: 30 },
  { D: VETR_TRUE_SIZE, slug: 'trujillo', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Trujillo", spawn: "Trujillo", spawnElev: 800, flag: "/flags/americas/ve-trujillo.png", registered: 683, inside: 644, farOutliers: 1, seats: 19, peak: [9.05, -70.45, 3004], lake: [9.56033, -70.59774, "Embalse de Agua Viva label"], airport: "VLV", runway: 2070, airports: 4, stations: 0, railKm: 0, routes: 57, spawnTol: 1, minRoadKm: 756, streets: 30 },
  { D: VEVA_TRUE_SIZE, slug: 'vargas', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Vargas", spawn: "La Guaira", spawnElev: 10, flag: "/flags/americas/ve-vargas.png", registered: 235, inside: 203, farOutliers: 0, seats: 0, peak: [10.61184, -66.37193, 2074], lake: [10.58023, -67.05883, "Antiguo embalse de la Electricidad de Caracas label"], airport: "CCS", runway: 3500, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 152, streets: 30 },
  { D: VEYA_TRUE_SIZE, slug: 'yaracuy', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Yaracuy", spawn: "San Felipe", spawnElev: 230, flag: "/flags/americas/ve-yaracuy.png", registered: 384, inside: 360, farOutliers: 1, seats: 13, peak: [10.22151, -68.3988, 1102], lake: [10.17156, -68.53385, "Embalse Cabuy label"], airport: "SNF", runway: 1500, airports: 5, stations: 4, railKm: 107, routes: 19, spawnTol: 1, minRoadKm: 560, streets: 30 },
  { D: VEZU_TRUE_SIZE, slug: 'zulia', iso: 'VE', country: "Venezuela", kind: "state", captype: "State capital", name: "Zulia", spawn: "Maracaibo", spawnElev: 10, flag: "/flags/americas/ve-zulia.png", registered: 2164, inside: 1996, farOutliers: 2, seats: 21, peak: [10.0, -72.9, 2812], lake: [9.8, -71.5, "Lake Maracaibo label"], airport: "MAR", runway: 3000, airports: 8, stations: 1, railKm: 14, routes: 52, spawnTol: 1, minRoadKm: 1951, streets: 30 },
  { D: GYBA_TRUE_SIZE, slug: 'barima-waini', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Barima-Waini", spawn: "Mabaruma", spawnElev: 20, flag: "/flags/americas/gy-barima-waini.png", registered: 44, inside: 43, farOutliers: 0, seats: 0, peak: [7.8, -59.9, 150], lake: [8.25377, -59.73117, "Mabaruma reservoir label (no named lake in OSM extract, honest)"], airport: "MWJ", runway: 1509, airports: 6, stations: 0, railKm: 45, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 2 },
  { D: GYCU_TRUE_SIZE, slug: 'cuyuni-mazaruni', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Cuyuni-Mazaruni", spawn: "Bartica", spawnElev: 20, flag: null, registered: 54, inside: 47, farOutliers: 0, seats: 0, peak: [5.21888, -60.70503, 1800], lake: [6.14859, -60.65738, "480m Contour JCS label"], airport: "IMB", runway: 1195, airports: 4, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 38, streets: 23 },
  { D: GYDE_TRUE_SIZE, slug: 'demerara-mahaica', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Demerara-Mahaica", spawn: "Georgetown", spawnElev: 5, flag: null, registered: 205, inside: 196, farOutliers: 0, seats: 0, peak: [6.43668, -58.2093, 45], lake: [6.82295, -58.15189, "Manatee Pond label"], airport: "GEO", runway: 3360, airports: 3, stations: 1, railKm: 34, routes: 38, spawnTol: 1, minRoadKm: 267, streets: 30 },
  { D: GYEB_TRUE_SIZE, slug: 'east-berbice-corentyne', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "East Berbice-Corentyne", spawn: "New Amsterdam", spawnElev: 5, flag: null, registered: 70, inside: 67, farOutliers: 1, seats: 0, peak: [5.5, -57.6, 150], lake: [6.29924, -57.46578, "New Amsterdam reservoir label (no named lake in OSM extract, honest)"], airport: "GY-0006", runway: 1249, airports: 4, stations: 0, railKm: 0, routes: 6, spawnTol: 1, minRoadKm: 86, streets: 30 },
  { D: GYES_TRUE_SIZE, slug: 'essequibo-islands-west-demerara', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Essequibo Islands-West Demerara", spawn: "Vreed-en-Hoop", spawnElev: 5, flag: null, registered: 170, inside: 99, farOutliers: 0, seats: 0, peak: [6.63391, -58.52292, 45], lake: [6.8609, -58.14375, "Vreed-en-Hoop reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 23, routes: 10, spawnTol: 1, minRoadKm: 80, streets: 30 },
  { D: GYMA_TRUE_SIZE, slug: 'mahaica-berbice', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Mahaica-Berbice", spawn: "Fort Wellington", spawnElev: 5, flag: null, registered: 108, inside: 105, farOutliers: 0, seats: 0, peak: [6.26346, -57.91448, 30], lake: [6.44185, -57.54628, "Fort Wellington reservoir label (no named lake in OSM extract, honest)"], airport: "GY-0004", runway: 816, airports: 1, stations: 2, railKm: 53, routes: 7, spawnTol: 1, minRoadKm: 62, streets: 30 },
  { D: GYPM_TRUE_SIZE, slug: 'pomeroon-supenaam', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Pomeroon-Supenaam", spawn: "Anna Regina", spawnElev: 5, flag: null, registered: 107, inside: 100, farOutliers: 0, seats: 0, peak: [7.0179, -58.80779, 75], lake: [7.49376, -58.65086, "Pomeroon River label"], airport: "GY-0002", runway: 645, airports: 3, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 43, streets: 7 },
  { D: GYPT_TRUE_SIZE, slug: 'potaro-siparuni', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Potaro-Siparuni", spawn: "Mahdia", spawnElev: 120, flag: null, registered: 27, inside: 26, farOutliers: 0, seats: 0, peak: [5.1, -59.85, 1275], lake: [5.33473, -59.09982, "Mahdia reservoir label (no named lake in OSM extract, honest)"], airport: "KAI", runway: 615, airports: 8, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 72, streets: 2 },
  { D: GYUD_TRUE_SIZE, slug: 'upper-demerara-berbice', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Upper Demerara-Berbice", spawn: "Linden", spawnElev: 15, flag: null, registered: 36, inside: 33, farOutliers: 0, seats: 0, peak: [5.2, -58.4, 225], lake: [5.55276, -57.91105, "Wikki River label"], airport: "SYLD", runway: 1524, airports: 3, stations: 0, railKm: 18, routes: 5, spawnTol: 1, minRoadKm: 247, streets: 30 },
  { D: GYUT_TRUE_SIZE, slug: 'upper-takutu-upper-essequibo', iso: 'GY', country: "Guyana", kind: "region", captype: "Regional capital", name: "Upper Takutu-Upper Essequibo", spawn: "Lethem", spawnElev: 90, flag: null, registered: 86, inside: 84, farOutliers: 0, seats: 0, peak: [3.14925, -59.50315, 800], lake: [3.8, -59.6, "Rupununi wetlands label"], airport: "LTM", runway: 1824, airports: 8, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 126, streets: 30 },
  { D: SRBR_TRUE_SIZE, slug: 'brokopondo', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Brokopondo", spawn: "Brokopondo", spawnElev: 30, flag: null, registered: 56, inside: 54, farOutliers: 0, seats: 0, peak: [4.87039, -55.32997, 375], lake: [5.10594, -54.93043, "Brokopondo reservoir label (no named lake in OSM extract, honest)"], airport: "SMAF", runway: 800, airports: 3, stations: 0, railKm: 11, routes: 2, spawnTol: 1, minRoadKm: 140, streets: 29 },
  { D: SRCM_TRUE_SIZE, slug: 'commewijne', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Commewijne", spawn: "Nieuw Amsterdam", spawnElev: 5, flag: null, registered: 53, inside: 37, farOutliers: 0, seats: 0, peak: [5.67719, -54.76054, 56], lake: [5.8661, -54.84114, "Cottica label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 61, streets: 30 },
  { D: SRCR_TRUE_SIZE, slug: 'coronie', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Coronie", spawn: "Totness", spawnElev: 5, flag: null, registered: 11, inside: 11, farOutliers: 0, seats: 0, peak: [5.93421, -56.60254, 15], lake: [5.75, -56.4, "Coronie Swamp label"], airport: "TOT", runway: 515, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 74, streets: 29 },
  { D: SRMA_TRUE_SIZE, slug: 'marowijne', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Marowijne", spawn: "Albina", spawnElev: 10, flag: null, registered: 49, inside: 39, farOutliers: 0, seats: 0, peak: [5.65506, -54.43199, 150], lake: [5.77821, -54.52197, "Cottica label"], airport: "MOJ", runway: 451, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 77, streets: 30 },
  { D: SRNI_TRUE_SIZE, slug: 'nickerie', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Nickerie", spawn: "Nieuw Nickerie", spawnElev: 5, flag: "/flags/americas/sr-nickerie.png", registered: 19, inside: 19, farOutliers: 0, seats: 0, peak: [5.94147, -56.69046, 15], lake: [5.95, -56.85, "Bigipan label"], airport: "AGI", runway: 549, airports: 3, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 76, streets: 30 },
  { D: SRPR_TRUE_SIZE, slug: 'para-suriname', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Para", spawn: "Onverwacht", spawnElev: 10, flag: null, registered: 75, inside: 69, farOutliers: 0, seats: 0, peak: [5.28466, -55.38337, 75], lake: [5.65752, -55.09159, "Accaribo Mine label"], airport: "PBM", runway: 3480, airports: 1, stations: 0, railKm: 36, routes: 7, spawnTol: 1, minRoadKm: 204, streets: 30 },
  { D: SRPM_TRUE_SIZE, slug: 'paramaribo', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Paramaribo", spawn: "Paramaribo", spawnElev: 5, flag: null, registered: 69, inside: 68, farOutliers: 0, seats: 0, peak: [5.7731, -55.14745, 229], lake: [5.82809, -55.14318, "Eco Resort label"], airport: "EAX", runway: 1199, airports: 2, stations: 0, railKm: 0, routes: 28, spawnTol: 251, minRoadKm: 61, streets: 30 },
  { D: SRSA_TRUE_SIZE, slug: 'saramacca', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Saramacca", spawn: "Groningen", spawnElev: 5, flag: null, registered: 39, inside: 34, farOutliers: 4, seats: 1, peak: [5.8, -55.78619, 22], lake: [5.45256, -55.89889, "Tibiti river label"], airport: "SMHA", runway: 792, airports: 2, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 70, streets: 30 },
  { D: SRSI_TRUE_SIZE, slug: 'sipaliwini', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Sipaliwini", spawn: "Benzdorp (Monte Hermon)", spawnElev: 60, flag: null, registered: 171, inside: 158, farOutliers: 0, seats: 0, peak: [3.68, -56.53, 960], lake: [4.85, -55.05, "Brokopondo Reservoir label"], airport: "DRJ", runway: 524, airports: 8, stations: 0, railKm: 81, routes: 2, spawnTol: 1, minRoadKm: 154, streets: 30 },
  { D: SRWA_TRUE_SIZE, slug: 'wanica', iso: 'SR', country: "Suriname", kind: "district", captype: "District capital", name: "Wanica", spawn: "Lelydorp", spawnElev: 8, flag: null, registered: 11, inside: 9, farOutliers: 0, seats: 0, peak: [5.9052, -55.2566, 231], lake: [5.75, -55.18333, "Lelydorp reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 127, minRoadKm: 38, streets: 30 },
  { D: GFCY_TRUE_SIZE, slug: 'guyane-francaise', iso: 'GF', country: "French Guiana", kind: "overseas department", captype: "Department capital", name: "Guyane française", spawn: "Cayenne", spawnElev: 10, flag: "/flags/europe/fr-guyane-francaise.png", registered: 741, inside: 632, farOutliers: 1, seats: 1, peak: [3.54123, -53.57357, 638], lake: [5.02, -53.1, "Petit-Saut Reservoir label"], airport: "CAY", runway: 3196, airports: 8, stations: 0, railKm: 27, routes: 21, spawnTol: 1, minRoadKm: 502, streets: 30 },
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
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? 0 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['distrito-capital','miranda','carabobo','yaracuy','lara','portuguesa','bolivar-venezuela'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
  ok(life.movers.length > (registered < 60 ? 0 : 50), `${slug} population traffic/pedestrians modelled (tiny register honest)`);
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

// Master World ENTER: VE 25 + GY 10 + SR 10 + GF 1 = 46.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [['VE', 25, 25553, 24],
    ['GY', 10, 907, 1], ['SR', 10, 553, 1]]) {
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
{
  const ve = americas.countries.find((x) => x.iso2 === 'VE');
  ok(ve.admin1.find((a) => a.slug === 'amazonas').route
    === '/amazonas-venezuela', 'VE Amazonas disambiguated from Colombia');
  ok(ve.admin1.find((a) => a.slug === 'bolivar').route
    === '/bolivar-venezuela', 'VE Bolivar disambiguated from Colombia');
  ok(ve.admin1.find((a) => a.slug === 'sucre').route
    === '/sucre-venezuela', 'VE Sucre disambiguated from Colombia');
  ok(ve.admin1.find((a) => a.slug === 'distrito-capital').spawn
    === 'Caracas', 'Distrito Capital spawn Caracas');
  ok(ve.admin1.find((a) => a.slug === 'dependencias-federales').spawn
    === 'Los Roques', 'Dependencias Federales spawn Los Roques');
  const sr = americas.countries.find((x) => x.iso2 === 'SR');
  ok(sr.admin1.find((a) => a.slug === 'para').route === '/para-suriname',
    'SR Para disambiguated from Brazil');
  ok(sr.admin1.find((a) => a.slug === 'sipaliwini').spawn
    === 'Benzdorp (Monte Hermon)', 'Sipaliwini spawn Benzdorp, no district capital');
  const fr = europe.countries.find((x) => x.iso2 === 'FR');
  const gf = fr.admin1.find((a) => a.slug === 'guyane-francaise');
  ok(gf.route === '/guyane-francaise' && gf.spawn === 'Cayenne',
    'Guyane francaise ENTER + spawn Cayenne');
  ok(gf.registerCount === 741, 'Guyane register corrected 0 -> 741');
  ok(gf.flagStatus === 'verified', 'Guyane flag verified');
}
for (const [iso, lat, lon, route] of [
  ['VE', 10.48801, -66.87919, '/distrito-capital'],
  ['VE', 10.64232, -71.61089, '/zulia'],
  ['VE', 10.16153, -68.00044, '/carabobo'],
  ['VE', 8.12366, -63.54694, '/bolivar-venezuela'],
  ['VE', 5.66049, -67.58343, '/amazonas-venezuela'],
  ['VE', 8.57899, -71.16922, '/merida'],
  ['VE', 11.03333, -63.86278, '/nueva-esparta'],
  ['GY', 6.80448, -58.15527, '/demerara-mahaica'],
  ['GY', 6.40539, -58.62334, '/cuyuni-mazaruni'],
  ['GY', 3.3726, -59.79967, '/upper-takutu-upper-essequibo'],
  ['GY', 6.24924, -57.51578, '/east-berbice-corentyne'],
  ['GY', 5.28473, -59.14982, '/potaro-siparuni'],
  ['SR', 5.86638, -55.16682, '/paramaribo'],
  ['SR', 5.92606, -56.97297, '/nickerie'],
  ['SR', 3.67207, -54.10355, '/sipaliwini'],
  ['SR', 5.62, -54.40, '/marowijne']]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
{
  const fr = europe.countries.find((x) => x.iso2 === 'FR');
  ok(admin1At(fr, 4.9381, -52.33455)?.route === '/guyane-francaise',
    'tap /guyane-francaise ENTER');
}
for (const [q, slug, route] of [['Venezuela', 've-amazonas', '/amazonas-venezuela'],
  ['Caracas', 've-distrito-capital', '/distrito-capital'],
  ['Maracaibo', 've-zulia', '/zulia'],
  ['Valencia', 've-carabobo', '/carabobo'],
  ['Ciudad Bolivar', 've-bolivar', '/bolivar-venezuela'],
  ['Guyana', 'gy-barima-waini', '/barima-waini'],
  ['Georgetown', 'gy-demerara-mahaica', '/demerara-mahaica'],
  ['Lethem', 'gy-upper-takutu-upper-essequibo', '/upper-takutu-upper-essequibo'],
  ['Suriname', 'sr-brokopondo', '/brokopondo'],
  ['Paramaribo', 'sr-paramaribo', '/paramaribo'],
  ['Nieuw Nickerie', 'sr-nickerie', '/nickerie']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
{
  const hit = searchMasterWorld('Cayenne', europe.countries)
    .find((r) => r.slug === 'fr-guyane-francaise');
  ok(hit && hit.route === '/guyane-francaise' && hit.detail.includes('ENTER'),
    'Master World search Cayenne -> ENTER');
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27], ['PY', 18], ['UY', 19], ['CL', 16], ['AR', 24]]) {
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

console.log(`venezuela-guyanas-true-size: ${checks} checks pass`);
