// tests/caribbean1-true-size.test.mjs — Master World
// Caribbean batch 1: Cuba 16 + Haiti 10 + Dominican Republic
// 32 + Jamaica 14 + Bahamas 30 = 102 units (Dec 27 2026):
// every unit true-size Layers 0-10 + Airports + register,
// same stack as Canada/USA/Mexico/Central America/South
// America; data honest (GeoNames register ALL places plotted
// CU 16,082 / HT 10,945 / DO 7,938 / JM 3,867 / BS 355,
// blank-admin1 assigned by outline named; Bahamas Grand Cay +
// Hope Town districts have no outline in source data - named
// gap, their 6 register places plotted in neighbouring Abaco
// units; OSM per-unit bbox extracts deduped + clipped;
// OurAirports + OSM runway geometry, outline containment wins
// over region-code errors); ENTER from Master World; prior
// countries unbroken. Operating rail only Cuba national rail /
// Santo Domingo metro / Jamaica bauxite freight, historic/yard
// elsewhere, no railway in Bahamas, no modelled trains.
// Flags CU 2/16, HT 0/10, DO 5/32, JM 1/14, BS 0/30.
// Route clashes /san-juan-dominican-republic (plain Argentina),
// /san-salvador-bahamas (plain El Salvador).
import assert from 'node:assert';
import fs from 'node:fs';
import { CUAR_TRUE_SIZE } from '../lib/artemisa/true-size.js';
import { CUCM_TRUE_SIZE } from '../lib/camaguey/true-size.js';
import { CUCV_TRUE_SIZE } from '../lib/ciego-de-avila/true-size.js';
import { CUCF_TRUE_SIZE } from '../lib/cienfuegos/true-size.js';
import { CULH_TRUE_SIZE } from '../lib/ciudad-de-la-habana/true-size.js';
import { CUGR_TRUE_SIZE } from '../lib/granma/true-size.js';
import { CUGT_TRUE_SIZE } from '../lib/guantanamo/true-size.js';
import { CUHO_TRUE_SIZE } from '../lib/holguin/true-size.js';
import { CUIJ_TRUE_SIZE } from '../lib/isla-de-la-juventud/true-size.js';
import { CULT_TRUE_SIZE } from '../lib/las-tunas/true-size.js';
import { CUMA_TRUE_SIZE } from '../lib/matanzas/true-size.js';
import { CUMY_TRUE_SIZE } from '../lib/mayabeque/true-size.js';
import { CUPR_TRUE_SIZE } from '../lib/pinar-del-rio/true-size.js';
import { CUSS_TRUE_SIZE } from '../lib/sancti-spiritus/true-size.js';
import { CUSC_TRUE_SIZE } from '../lib/santiago-de-cuba/true-size.js';
import { CUVC_TRUE_SIZE } from '../lib/villa-clara/true-size.js';
import { HTCE_TRUE_SIZE } from '../lib/centre/true-size.js';
import { HTGA_TRUE_SIZE } from '../lib/grand-anse/true-size.js';
import { HTAR_TRUE_SIZE } from '../lib/l-artibonite/true-size.js';
import { HTNI_TRUE_SIZE } from '../lib/nippes/true-size.js';
import { HTND_TRUE_SIZE } from '../lib/nord/true-size.js';
import { HTNE_TRUE_SIZE } from '../lib/nord-est/true-size.js';
import { HTNO_TRUE_SIZE } from '../lib/nord-ouest/true-size.js';
import { HTOU_TRUE_SIZE } from '../lib/ouest/true-size.js';
import { HTSD_TRUE_SIZE } from '../lib/sud/true-size.js';
import { HTSE_TRUE_SIZE } from '../lib/sud-est/true-size.js';
import { DOAZ_TRUE_SIZE } from '../lib/azua/true-size.js';
import { DOBH_TRUE_SIZE } from '../lib/bahoruco/true-size.js';
import { DOBR_TRUE_SIZE } from '../lib/barahona/true-size.js';
import { DODJ_TRUE_SIZE } from '../lib/dajabon/true-size.js';
import { DODN_TRUE_SIZE } from '../lib/distrito-nacional/true-size.js';
import { DODU_TRUE_SIZE } from '../lib/duarte/true-size.js';
import { DOES_TRUE_SIZE } from '../lib/el-seibo/true-size.js';
import { DOEL_TRUE_SIZE } from '../lib/elias-pina/true-size.js';
import { DOEP_TRUE_SIZE } from '../lib/espaillat/true-size.js';
import { DOHM_TRUE_SIZE } from '../lib/hato-mayor/true-size.js';
import { DOHR_TRUE_SIZE } from '../lib/hermanas-mirabal/true-size.js';
import { DOIN_TRUE_SIZE } from '../lib/independencia/true-size.js';
import { DOLA_TRUE_SIZE } from '../lib/la-altagracia/true-size.js';
import { DOLR_TRUE_SIZE } from '../lib/la-romana/true-size.js';
import { DOLV_TRUE_SIZE } from '../lib/la-vega/true-size.js';
import { DOMT_TRUE_SIZE } from '../lib/maria-trinidad-sanchez/true-size.js';
import { DOMN_TRUE_SIZE } from '../lib/monsenor-nouel/true-size.js';
import { DOMC_TRUE_SIZE } from '../lib/monte-cristi/true-size.js';
import { DOMP_TRUE_SIZE } from '../lib/monte-plata/true-size.js';
import { DOPD_TRUE_SIZE } from '../lib/pedernales/true-size.js';
import { DOPV_TRUE_SIZE } from '../lib/peravia/true-size.js';
import { DOPP_TRUE_SIZE } from '../lib/puerto-plata/true-size.js';
import { DOSM_TRUE_SIZE } from '../lib/samana/true-size.js';
import { DOSB_TRUE_SIZE } from '../lib/san-cristobal/true-size.js';
import { DOSO_TRUE_SIZE } from '../lib/san-jose-de-ocoa/true-size.js';
import { DOSJ_TRUE_SIZE } from '../lib/san-juan-dominican-republic/true-size.js';
import { DOSP_TRUE_SIZE } from '../lib/san-pedro-de-macoris/true-size.js';
import { DOSZ_TRUE_SIZE } from '../lib/sanchez-ramirez/true-size.js';
import { DOST_TRUE_SIZE } from '../lib/santiago/true-size.js';
import { DOSR_TRUE_SIZE } from '../lib/santiago-rodriguez/true-size.js';
import { DOSD_TRUE_SIZE } from '../lib/santo-domingo/true-size.js';
import { DOVA_TRUE_SIZE } from '../lib/valverde/true-size.js';
import { JMCL_TRUE_SIZE } from '../lib/clarendon/true-size.js';
import { JMHA_TRUE_SIZE } from '../lib/hanover/true-size.js';
import { JMKI_TRUE_SIZE } from '../lib/kingston/true-size.js';
import { JMMA_TRUE_SIZE } from '../lib/manchester/true-size.js';
import { JMPO_TRUE_SIZE } from '../lib/portland/true-size.js';
import { JMSA_TRUE_SIZE } from '../lib/saint-andrew/true-size.js';
import { JMSN_TRUE_SIZE } from '../lib/saint-ann/true-size.js';
import { JMSC_TRUE_SIZE } from '../lib/saint-catherine/true-size.js';
import { JMSE_TRUE_SIZE } from '../lib/saint-elizabeth/true-size.js';
import { JMSJ_TRUE_SIZE } from '../lib/saint-james/true-size.js';
import { JMSM_TRUE_SIZE } from '../lib/saint-mary/true-size.js';
import { JMST_TRUE_SIZE } from '../lib/saint-thomas/true-size.js';
import { JMTR_TRUE_SIZE } from '../lib/trelawny/true-size.js';
import { JMWE_TRUE_SIZE } from '../lib/westmoreland/true-size.js';
import { BSAK_TRUE_SIZE } from '../lib/acklins/true-size.js';
import { BSBY_TRUE_SIZE } from '../lib/berry-islands/true-size.js';
import { BSBI_TRUE_SIZE } from '../lib/bimini/true-size.js';
import { BSBP_TRUE_SIZE } from '../lib/black-point/true-size.js';
import { BSCI_TRUE_SIZE } from '../lib/cat-island/true-size.js';
import { BSCO_TRUE_SIZE } from '../lib/central-abaco/true-size.js';
import { BSCS_TRUE_SIZE } from '../lib/central-andros/true-size.js';
import { BSCE_TRUE_SIZE } from '../lib/central-eleuthera/true-size.js';
import { BSFP_TRUE_SIZE } from '../lib/city-of-freeport/true-size.js';
import { BSCK_TRUE_SIZE } from '../lib/crooked-island-and-long-cay/true-size.js';
import { BSEG_TRUE_SIZE } from '../lib/east-grand-bahama/true-size.js';
import { BSEX_TRUE_SIZE } from '../lib/exuma/true-size.js';
import { BSHI_TRUE_SIZE } from '../lib/harbour-island/true-size.js';
import { BSIN_TRUE_SIZE } from '../lib/inagua/true-size.js';
import { BSLI_TRUE_SIZE } from '../lib/long-island/true-size.js';
import { BSMC_TRUE_SIZE } from '../lib/mangrove-cay/true-size.js';
import { BSMG_TRUE_SIZE } from '../lib/mayaguana/true-size.js';
import { BSMI_TRUE_SIZE } from '../lib/moore-s-island/true-size.js';
import { BSNP_TRUE_SIZE } from '../lib/new-providence/true-size.js';
import { BSNO_TRUE_SIZE } from '../lib/north-abaco/true-size.js';
import { BSNS_TRUE_SIZE } from '../lib/north-andros/true-size.js';
import { BSNE_TRUE_SIZE } from '../lib/north-eleuthera/true-size.js';
import { BSRI_TRUE_SIZE } from '../lib/ragged-island/true-size.js';
import { BSRC_TRUE_SIZE } from '../lib/rum-cay/true-size.js';
import { BSSS_TRUE_SIZE } from '../lib/san-salvador-bahamas/true-size.js';
import { BSSO_TRUE_SIZE } from '../lib/south-abaco/true-size.js';
import { BSSA_TRUE_SIZE } from '../lib/south-andros/true-size.js';
import { BSSE_TRUE_SIZE } from '../lib/south-eleuthera/true-size.js';
import { BSSW_TRUE_SIZE } from '../lib/spanish-wells/true-size.js';
import { BSWG_TRUE_SIZE } from '../lib/west-grand-bahama/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: CUAR_TRUE_SIZE, slug: 'artemisa', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Artemisa", spawn: "Artemisa", spawnElev: 15, flag: null, registered: 1165, inside: 800, farOutliers: 0, seats: 9, peak: [23.04525, -82.47969, 95], lake: [23.01318, -82.52474, "Maurín label"], airport: "UPB", runway: 2305, airports: 4, stations: 8, railKm: 324, routes: 61, spawnTol: 1, minRoadKm: 558, streets: 30 },
  { D: CUCM_TRUE_SIZE, slug: 'camaguey', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Camagüey", spawn: "Camagüey", spawnElev: 100, flag: null, registered: 1345, inside: 1309, farOutliers: 0, seats: 11, peak: [21.58684, -77.74819, 248], lake: [21.50114, -77.35936, "Laguna label"], airport: "CMW", runway: 3000, airports: 8, stations: 8, railKm: 1199, routes: 85, spawnTol: 1, minRoadKm: 998, streets: 30 },
  { D: CUCV_TRUE_SIZE, slug: 'ciego-de-avila', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Ciego de Ávila", spawn: "Ciego de Ávila", spawnElev: 15, flag: null, registered: 887, inside: 877, farOutliers: 0, seats: 10, peak: [22.21363, -78.9966, 332], lake: [22.2, -78.62, "Laguna de Leche label"], airport: "CCC", runway: 3000, airports: 6, stations: 8, railKm: 812, routes: 45, spawnTol: 1, minRoadKm: 569, streets: 30 },
  { D: CUCF_TRUE_SIZE, slug: 'cienfuegos', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Cienfuegos", spawn: "Cienfuegos", spawnElev: 250, flag: "/flags/americas/cu-cienfuegos.png", registered: 751, inside: 735, farOutliers: 1, seats: 5, peak: [21.98841, -80.14852, 867], lake: [22.17607, -80.16377, "Embalse Avilés label"], airport: "CFG", runway: 2400, airports: 3, stations: 7, railKm: 512, routes: 48, spawnTol: 1, minRoadKm: 526, streets: 30 },
  { D: CULH_TRUE_SIZE, slug: 'ciudad-de-la-habana', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Ciudad de la Habana", spawn: "Havana", spawnElev: 30, flag: "/flags/americas/cu-ciudad-de-la-habana.png", registered: 460, inside: 427, farOutliers: 0, seats: 0, peak: [23.12409, -82.14043, 52], lake: [23.08914, -82.25836, "Embalse Las Palmas label"], airport: "HAV", runway: 4000, airports: 3, stations: 8, railKm: 302, routes: 211, spawnTol: 1, minRoadKm: 704, streets: 30 },
  { D: CUGR_TRUE_SIZE, slug: 'granma', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Granma", spawn: "Bayamo", spawnElev: 250, flag: null, registered: 1294, inside: 1273, farOutliers: 0, seats: 11, peak: [20.04613, -76.58831, 1298], lake: [20.29065, -76.49379, "Embalse Cautillo label"], airport: "MZO", runway: 2400, airports: 8, stations: 8, railKm: 362, routes: 53, spawnTol: 1, minRoadKm: 548, streets: 30 },
  { D: CUGT_TRUE_SIZE, slug: 'guantanamo', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Guantánamo", spawn: "Guantánamo", spawnElev: 250, flag: null, registered: 838, inside: 825, farOutliers: 1, seats: 4, peak: [20.15805, -74.63794, 882], lake: [20.10352, -75.29287, "Derivadora Guantánamo label"], airport: "BCA", runway: 1850, airports: 3, stations: 1, railKm: 188, routes: 40, spawnTol: 1, minRoadKm: 445, streets: 30 },
  { D: CUHO_TRUE_SIZE, slug: 'holguin', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Holguín", spawn: "Holguín", spawnElev: 50, flag: null, registered: 1437, inside: 1401, farOutliers: 0, seats: 11, peak: [20.57, -75.47, 923], lake: [20.73125, -76.24381, "Laguna de Oxidación label"], airport: "HOG", runway: 3238, airports: 6, stations: 8, railKm: 1005, routes: 70, spawnTol: 1, minRoadKm: 755, streets: 30 },
  { D: CUIJ_TRUE_SIZE, slug: 'isla-de-la-juventud', iso: 'CU', country: "Cuba", kind: "special municipality", captype: "Special municipality capital", name: "Isla de la Juventud", spawn: "Nueva Gerona", spawnElev: 15, flag: null, registered: 176, inside: 171, farOutliers: 0, seats: 0, peak: [21.52326, -83.00283, 227], lake: [21.79316, -82.88101, "Presa Vietnam Heróico label"], airport: "CYO", runway: 3008, airports: 3, stations: 0, railKm: 0, routes: 25, spawnTol: 1, minRoadKm: 149, streets: 30 },
  { D: CULT_TRUE_SIZE, slug: 'las-tunas', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Las Tunas", spawn: "Las Tunas", spawnElev: 15, flag: null, registered: 939, inside: 924, farOutliers: 0, seats: 7, peak: [20.98134, -76.54644, 150], lake: [21.10722, -76.91219, "Embalse Gramal label"], airport: "VTU", runway: 1820, airports: 7, stations: 7, railKm: 913, routes: 38, spawnTol: 1, minRoadKm: 392, streets: 30 },
  { D: CUMA_TRUE_SIZE, slug: 'matanzas', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Matanzas", spawn: "Matanzas", spawnElev: 15, flag: null, registered: 1337, inside: 1303, farOutliers: 0, seats: 11, peak: [22.86721, -81.16485, 292], lake: [23.06807, -80.61366, "Laguna label"], airport: "VRA", runway: 3502, airports: 8, stations: 8, railKm: 864, routes: 61, spawnTol: 1, minRoadKm: 984, streets: 30 },
  { D: CUMY_TRUE_SIZE, slug: 'mayabeque', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Mayabeque", spawn: "San José de las Lajas", spawnElev: 15, flag: null, registered: 753, inside: 718, farOutliers: 0, seats: 9, peak: [22.90305, -81.70533, 256], lake: [23.0839, -81.71867, "Embalse Galindo label"], airport: "MUNB", runway: 1006, airports: 6, stations: 8, railKm: 540, routes: 71, spawnTol: 1, minRoadKm: 762, streets: 30 },
  { D: CUPR_TRUE_SIZE, slug: 'pinar-del-rio', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Pinar del Río", spawn: "Pinar del Río", spawnElev: 250, flag: null, registered: 1295, inside: 1278, farOutliers: 1, seats: 7, peak: [22.7873, -83.36841, 525], lake: [22.34837, -83.58786, "Embalse El Punto label"], airport: "SNJ", runway: 2840, airports: 8, stations: 6, railKm: 252, routes: 56, spawnTol: 1, minRoadKm: 1030, streets: 30 },
  { D: CUSS_TRUE_SIZE, slug: 'sancti-spiritus', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Sancti Spíritus", spawn: "Sancti Spíritus", spawnElev: 80, flag: null, registered: 857, inside: 830, farOutliers: 0, seats: 7, peak: [21.88586, -79.99967, 698], lake: [22.02534, -79.26852, "Embalse Siguaney label"], airport: "TND", runway: 1801, airports: 8, stations: 8, railKm: 516, routes: 46, spawnTol: 1, minRoadKm: 518, streets: 30 },
  { D: CUSC_TRUE_SIZE, slug: 'santiago-de-cuba', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Santiago de Cuba", spawn: "Santiago de Cuba", spawnElev: 40, flag: null, registered: 1108, inside: 1080, farOutliers: 2, seats: 4, peak: [19.98971, -76.83584, 1480], lake: [20.14025, -76.04007, "Embalse Gota Blanca label"], airport: "SCU", runway: 4002, airports: 4, stations: 4, railKm: 631, routes: 70, spawnTol: 1, minRoadKm: 605, streets: 30 },
  { D: CUVC_TRUE_SIZE, slug: 'villa-clara', iso: 'CU', country: "Cuba", kind: "province", captype: "Provincial capital", name: "Villa Clara", spawn: "Santa Clara", spawnElev: 110, flag: null, registered: 1440, inside: 1399, farOutliers: 0, seats: 10, peak: [22.00964, -80.02897, 675], lake: [22.07, -80.05, "Hanabanilla Reservoir label"], airport: "SNU", runway: 3017, airports: 5, stations: 8, railKm: 1178, routes: 70, spawnTol: 1, minRoadKm: 846, streets: 30 },
  { D: HTCE_TRUE_SIZE, slug: 'centre', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Centre", spawn: "Hinche", spawnElev: 250, flag: null, registered: 1208, inside: 1136, farOutliers: 0, seats: 0, peak: [18.91631, -71.77381, 1125], lake: [18.91, -71.95, "Lac de Peligre label"], airport: "HT-0003", runway: 816, airports: 1, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 266, streets: 30 },
  { D: HTGA_TRUE_SIZE, slug: 'grand-anse', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Grand'Anse", spawn: "Jérémie", spawnElev: 250, flag: null, registered: 807, inside: 686, farOutliers: 17, seats: 0, peak: [18.37088, -73.9215, 1382], lake: [18.52185, -73.92614, "Étang Célina label"], airport: "JEE", runway: 1128, airports: 2, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 110, streets: 30 },
  { D: HTAR_TRUE_SIZE, slug: 'l-artibonite', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "L'Artibonite", spawn: "Gonaïves", spawnElev: 15, flag: null, registered: 1821, inside: 1758, farOutliers: 0, seats: 0, peak: [19.07278, -72.25026, 1341], lake: [19.22379, -72.59117, "Lagune de Zerine label"], airport: "HT-0005", runway: 590, airports: 1, stations: 0, railKm: 0, routes: 13, spawnTol: 1, minRoadKm: 349, streets: 30 },
  { D: HTNI_TRUE_SIZE, slug: 'nippes', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Nippes", spawn: "Miragoâne", spawnElev: 250, flag: null, registered: 405, inside: 378, farOutliers: 0, seats: 0, peak: [18.46492, -73.3619, 600], lake: [18.49599, -73.03957, "Miragoâne reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 76, streets: 11 },
  { D: HTND_TRUE_SIZE, slug: 'nord', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Nord", spawn: "Cap-Haïtien", spawnElev: 250, flag: null, registered: 1161, inside: 1045, farOutliers: 0, seats: 0, peak: [19.461, -72.20161, 900], lake: [19.74079, -72.20475, "Bassin Rodo label"], airport: "CAP", runway: 2652, airports: 2, stations: 0, railKm: 0, routes: 9, spawnTol: 1, minRoadKm: 168, streets: 30 },
  { D: HTNE_TRUE_SIZE, slug: 'nord-est', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Nord-Est", spawn: "Fort Liberté", spawnElev: 15, flag: null, registered: 664, inside: 605, farOutliers: 0, seats: 0, peak: [19.59301, -72.07479, 29], lake: [19.68563, -71.93745, "sara's lake label"], airport: "HT-0010", runway: 670, airports: 1, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 92, streets: 30 },
  { D: HTNO_TRUE_SIZE, slug: 'nord-ouest', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Nord-Ouest", spawn: "Port-de-Paix", spawnElev: 15, flag: null, registered: 711, inside: 667, farOutliers: 1, seats: 0, peak: [19.67298, -73.23704, 600], lake: [19.93305, -72.85706, "Les Trois Rivieres label"], airport: "PAX", runway: 640, airports: 2, stations: 0, railKm: 0, routes: 6, spawnTol: 1, minRoadKm: 144, streets: 30 },
  { D: HTOU_TRUE_SIZE, slug: 'ouest', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Ouest", spawn: "Port-au-Prince", spawnElev: 30, flag: null, registered: 1955, inside: 1882, farOutliers: 0, seats: 1, peak: [18.31069, -71.87854, 2010], lake: [18.57, -71.98, "Etang Saumatre label"], airport: "PAP", runway: 3040, airports: 2, stations: 1, railKm: 0, routes: 39, spawnTol: 1, minRoadKm: 493, streets: 30 },
  { D: HTSD_TRUE_SIZE, slug: 'sud', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Sud", spawn: "Les Cayes", spawnElev: 250, flag: null, registered: 1303, inside: 1236, farOutliers: 1, seats: 0, peak: [18.34695, -74.08405, 1760], lake: [18.26727, -73.3565, "Bassin Dassema Première Section d'Aquin label"], airport: "CYA", runway: 981, airports: 4, stations: 0, railKm: 0, routes: 9, spawnTol: 1, minRoadKm: 251, streets: 30 },
  { D: HTSE_TRUE_SIZE, slug: 'sud-est', iso: 'HT', country: "Haiti", kind: "department", captype: "Department capital", name: "Sud-Est", spawn: "Jacmel", spawnElev: 250, flag: null, registered: 910, inside: 830, farOutliers: 0, seats: 0, peak: [18.32502, -72.19244, 1459], lake: [18.24341, -72.07116, "Ravine Guimby label"], airport: "JAK", runway: 1006, airports: 1, stations: 0, railKm: 0, routes: 9, spawnTol: 1, minRoadKm: 213, streets: 30 },
  { D: DOAZ_TRUE_SIZE, slug: 'azua', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Azua", spawn: "Azua", spawnElev: 15, flag: null, registered: 266, inside: 244, farOutliers: 0, seats: 0, peak: [18.95303, -70.86787, 1500], lake: [18.72507, -71.03264, "Presa de Sabana Yegua label"], airport: "MDAD", runway: 449, airports: 1, stations: 0, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 203, streets: 30 },
  { D: DOBH_TRUE_SIZE, slug: 'bahoruco', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Bahoruco", spawn: "Neiba", spawnElev: 15, flag: null, registered: 119, inside: 109, farOutliers: 0, seats: 0, peak: [18.54075, -71.0244, 34], lake: [18.48, -71.6, "Lago Enriquillo label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 9, routes: 5, spawnTol: 1, minRoadKm: 94, streets: 30 },
  { D: DOBR_TRUE_SIZE, slug: 'barahona', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Barahona", spawn: "Santa Cruz de Barahona", spawnElev: 15, flag: null, registered: 171, inside: 163, farOutliers: 0, seats: 1, peak: [17.94885, -71.3767, 34], lake: [18.27815, -71.24244, "Laguna de Rincón label"], airport: "BRX", runway: 3000, airports: 1, stations: 2, railKm: 22, routes: 13, spawnTol: 1, minRoadKm: 170, streets: 30 },
  { D: DODJ_TRUE_SIZE, slug: 'dajabon', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Dajabón", spawn: "Dajabón", spawnElev: 15, flag: null, registered: 126, inside: 126, farOutliers: 0, seats: 0, peak: [19.28265, -71.5222, 34], lake: [19.59811, -71.65821, "Dajabón reservoir label (no named lake in OSM extract, honest)"], airport: "MDDJ", runway: 1600, airports: 1, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 86, streets: 30 },
  { D: DODN_TRUE_SIZE, slug: 'distrito-nacional', iso: 'DO', country: "Dominican Republic", kind: "national district", captype: "National district capital", name: "Distrito Nacional", spawn: "Santo Domingo", spawnElev: 15, flag: null, registered: 119, inside: 64, farOutliers: 1, seats: 0, peak: [18.52035, -69.99105, 34], lake: [18.43761, -69.97021, "Lago Enriquillo label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 50, routes: 65, spawnTol: 22, minRoadKm: 263, streets: 30 },
  { D: DODU_TRUE_SIZE, slug: 'duarte', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Duarte", spawn: "San Francisco de Macorís", spawnElev: 250, flag: null, registered: 301, inside: 279, farOutliers: 4, seats: 0, peak: [19.21091, -69.97435, 706], lake: [19.18441, -69.80267, "Laguna de Liandro label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 25, spawnTol: 1, minRoadKm: 150, streets: 30 },
  { D: DOES_TRUE_SIZE, slug: 'el-seibo', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "El Seibo", spawn: "Santa Cruz de El Seibo", spawnElev: 15, flag: null, registered: 369, inside: 350, farOutliers: 0, seats: 0, peak: [18.9724, -68.8122, 34], lake: [19.00956, -68.94032, "Laguna Redonda label"], airport: "MDBE", runway: 698, airports: 1, stations: 0, railKm: 127, routes: 6, spawnTol: 1, minRoadKm: 129, streets: 30 },
  { D: DOEL_TRUE_SIZE, slug: 'elias-pina', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Elías Piña", spawn: "Comendador", spawnElev: 250, flag: null, registered: 217, inside: 186, farOutliers: 0, seats: 0, peak: [19.20975, -71.48023, 1492], lake: [18.92755, -71.65321, "Comendador reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 62, streets: 30 },
  { D: DOEP_TRUE_SIZE, slug: 'espaillat', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Espaillat", spawn: "Moca", spawnElev: 250, flag: null, registered: 212, inside: 194, farOutliers: 0, seats: 0, peak: [19.5878, -70.30827, 750], lake: [19.43256, -70.49966, "Lagunas Los Macos label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 120, streets: 30 },
  { D: DOHM_TRUE_SIZE, slug: 'hato-mayor', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Hato Mayor", spawn: "Hato Mayor del Rey", spawnElev: 15, flag: "/flags/americas/do-hato-mayor.png", registered: 306, inside: 292, farOutliers: 0, seats: 0, peak: [19.09296, -69.51077, 225], lake: [18.81575, -69.20579, "Hato Mayor del Rey reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 73, streets: 30 },
  { D: DOHR_TRUE_SIZE, slug: 'hermanas-mirabal', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Hermanas Mirabal", spawn: "Salcedo", spawnElev: 15, flag: null, registered: 111, inside: 109, farOutliers: 0, seats: 0, peak: [19.5256, -70.26, 34], lake: [19.42766, -70.36719, "Salcedo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 5, minRoadKm: 92, streets: 30 },
  { D: DOIN_TRUE_SIZE, slug: 'independencia', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Independencia", spawn: "Jimaní", spawnElev: 15, flag: null, registered: 88, inside: 82, farOutliers: 1, seats: 0, peak: [18.17848, -71.40699, 1732], lake: [18.48, -71.6, "Lago Enriquillo label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 2, routes: 15, spawnTol: 1, minRoadKm: 197, streets: 30 },
  { D: DOLA_TRUE_SIZE, slug: 'la-altagracia', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "La Altagracia", spawn: "Salvaleón de Higüey", spawnElev: 15, flag: null, registered: 303, inside: 289, farOutliers: 1, seats: 0, peak: [18.23594, -68.71709, 150], lake: [18.65163, -68.37075, "Laguna Bávaro label"], airport: "PUJ", runway: 3100, airports: 2, stations: 0, railKm: 76, routes: 17, spawnTol: 1, minRoadKm: 383, streets: 30 },
  { D: DOLR_TRUE_SIZE, slug: 'la-romana', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "La Romana", spawn: "La Romana", spawnElev: 15, flag: null, registered: 89, inside: 78, farOutliers: 4, seats: 0, peak: [18.6525, -68.933, 34], lake: [18.47332, -68.91635, "La Romana reservoir label (no named lake in OSM extract, honest)"], airport: "LRM", runway: 2950, airports: 2, stations: 2, railKm: 138, routes: 22, spawnTol: 2, minRoadKm: 103, streets: 30 },
  { D: DOLV_TRUE_SIZE, slug: 'la-vega', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "La Vega", spawn: "La Vega", spawnElev: 100, flag: null, registered: 448, inside: 427, farOutliers: 0, seats: 0, peak: [18.81228, -70.62656, 2142], lake: [19.27359, -70.70335, "Embalse Presa de Tavera label"], airport: "COZ", runway: 1900, airports: 2, stations: 0, railKm: 0, routes: 26, spawnTol: 1, minRoadKm: 271, streets: 30 },
  { D: DOMT_TRUE_SIZE, slug: 'maria-trinidad-sanchez', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "María Trinidad Sánchez", spawn: "Nagua", spawnElev: 15, flag: null, registered: 246, inside: 230, farOutliers: 0, seats: 0, peak: [19.5354, -70.1928, 34], lake: [19.64715, -70.07785, "Laguna Gri-Gri label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 99, streets: 30 },
  { D: DOMN_TRUE_SIZE, slug: 'monsenor-nouel', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Monseñor Nouel", spawn: "Bonao", spawnElev: 250, flag: "/flags/americas/do-monsenor-nouel.png", registered: 172, inside: 163, farOutliers: 0, seats: 0, peak: [18.72, -70.316, 412], lake: [18.88612, -70.562, "Embalse Presa de Blanco label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 14, spawnTol: 1, minRoadKm: 146, streets: 30 },
  { D: DOMC_TRUE_SIZE, slug: 'monte-cristi', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Monte Cristi", spawn: "San Fernando de Monte Cristi", spawnElev: 15, flag: null, registered: 222, inside: 212, farOutliers: 0, seats: 0, peak: [19.54901, -71.35301, 225], lake: [19.84612, -71.46784, "El Plato label"], airport: "MDPM", runway: 931, airports: 3, stations: 0, railKm: 20, routes: 6, spawnTol: 1, minRoadKm: 212, streets: 30 },
  { D: DOMP_TRUE_SIZE, slug: 'monte-plata', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Monte Plata", spawn: "Monte Plata", spawnElev: 15, flag: null, registered: 508, inside: 502, farOutliers: 0, seats: 0, peak: [18.7954, -70.2137, 225], lake: [18.89529, -69.64878, "Laguna Sotero label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 1, minRoadKm: 215, streets: 29 },
  { D: DOPD_TRUE_SIZE, slug: 'pedernales', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Pedernales", spawn: "Pedernales", spawnElev: 15, flag: "/flags/americas/do-pedernales.png", registered: 24, inside: 22, farOutliers: 0, seats: 0, peak: [17.66041, -71.39823, 1125], lake: [17.67992, -71.55544, "Bahía del sur label"], airport: "CBJ", runway: 1509, airports: 1, stations: 0, railKm: 0, routes: 41, spawnTol: 1, minRoadKm: 229, streets: 30 },
  { D: DOPV_TRUE_SIZE, slug: 'peravia', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Peravia", spawn: "Baní", spawnElev: 15, flag: null, registered: 176, inside: 148, farOutliers: 0, seats: 0, peak: [18.219, -70.55905, 34], lake: [18.41015, -70.25608, "Embalse de Valdesia label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 1, routes: 7, spawnTol: 3, minRoadKm: 92, streets: 30 },
  { D: DOPP_TRUE_SIZE, slug: 'puerto-plata', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Puerto Plata", spawn: "Puerto Plata", spawnElev: 15, flag: "/flags/americas/do-puerto-plata.png", registered: 483, inside: 463, farOutliers: 1, seats: 0, peak: [19.8278, -71.1862, 638], lake: [19.84344, -70.6384, "Puerto Plata reservoir label (no named lake in OSM extract, honest)"], airport: "POP", runway: 3081, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 160, streets: 30 },
  { D: DOSM_TRUE_SIZE, slug: 'samana', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Samaná", spawn: "Samaná", spawnElev: 15, flag: null, registered: 158, inside: 146, farOutliers: 0, seats: 0, peak: [19.21795, -69.78389, 300], lake: [19.26997, -69.26661, "Laguna Salada label"], airport: "AZS", runway: 3000, airports: 2, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 114, streets: 30 },
  { D: DOSB_TRUE_SIZE, slug: 'san-cristobal', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "San Cristóbal", spawn: "San Cristóbal", spawnElev: 15, flag: null, registered: 337, inside: 318, farOutliers: 0, seats: 1, peak: [18.77345, -70.28525, 34], lake: [18.3947, -70.04193, "Laguna Aurelio label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 19, spawnTol: 1, minRoadKm: 198, streets: 30 },
  { D: DOSO_TRUE_SIZE, slug: 'san-jose-de-ocoa', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "San José de Ocoa", spawn: "San José de Ocoa", spawnElev: 250, flag: null, registered: 248, inside: 241, farOutliers: 0, seats: 0, peak: [18.76925, -70.525, 412], lake: [18.71257, -70.44911, "Laguna Ojo de Agua label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 1, minRoadKm: 88, streets: 30 },
  { D: DOSJ_TRUE_SIZE, slug: 'san-juan-dominican-republic', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "San Juan", spawn: "San Juan de la Maguana", spawnElev: 250, flag: null, registered: 433, inside: 421, farOutliers: 0, seats: 0, peak: [19.16752, -71.32901, 2324], lake: [18.99802, -71.28983, "Presa de Sabaneta label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 10, spawnTol: 1, minRoadKm: 178, streets: 30 },
  { D: DOSP_TRUE_SIZE, slug: 'san-pedro-de-macoris', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "San Pedro de Macorís", spawn: "San Pedro de Macorís", spawnElev: 15, flag: "/flags/americas/do-san-pedro-de-macoris.png", registered: 285, inside: 254, farOutliers: 0, seats: 0, peak: [18.69781, -69.53771, 75], lake: [18.58033, -69.57177, "Laguna de Los Anones label"], airport: "MDSP", runway: 1385, airports: 2, stations: 2, railKm: 94, routes: 18, spawnTol: 1, minRoadKm: 156, streets: 30 },
  { D: DOSZ_TRUE_SIZE, slug: 'sanchez-ramirez', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Sánchez Ramírez", spawn: "Cotuí", spawnElev: 15, flag: null, registered: 259, inside: 249, farOutliers: 0, seats: 1, peak: [18.9152, -69.9564, 34], lake: [19.00102, -70.22112, "Embalse de Hatillo label"], airport: "MDAN", runway: 900, airports: 1, stations: 0, railKm: 0, routes: 9, spawnTol: 2, minRoadKm: 108, streets: 30 },
  { D: DOST_TRUE_SIZE, slug: 'santiago', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Santiago", spawn: "Santiago de los Caballeros", spawnElev: 180, flag: null, registered: 542, inside: 489, farOutliers: 0, seats: 0, peak: [19.03203, -71.00544, 2320], lake: [19.38783, -71.13475, "Presa de Monción label"], airport: "STI", runway: 2620, airports: 1, stations: 0, railKm: 0, routes: 47, spawnTol: 1, minRoadKm: 435, streets: 30 },
  { D: DOSR_TRUE_SIZE, slug: 'santiago-rodriguez', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Santiago Rodríguez", spawn: "San Ignacio de Sabaneta", spawnElev: 250, flag: null, registered: 244, inside: 219, farOutliers: 1, seats: 0, peak: [19.17401, -71.24204, 1125], lake: [19.52837, -71.28932, "San Ignacio de Sabaneta reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 54, streets: 30 },
  { D: DOSD_TRUE_SIZE, slug: 'santo-domingo', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Santo Domingo", spawn: "Santo Domingo Este", spawnElev: 20, flag: null, registered: 249, inside: 238, farOutliers: 0, seats: 1, peak: [18.66269, -70.03635, 45], lake: [18.4798, -69.84304, "Los Zaramagullones (Cuarto Lago) label"], airport: "SDQ", runway: 3353, airports: 4, stations: 2, railKm: 32, routes: 80, spawnTol: 1, minRoadKm: 636, streets: 30 },
  { D: DOVA_TRUE_SIZE, slug: 'valverde', iso: 'DO', country: "Dominican Republic", kind: "province", captype: "Provincial capital", name: "Valverde", spawn: "Mao", spawnElev: 15, flag: null, registered: 107, inside: 94, farOutliers: 1, seats: 1, peak: [19.64245, -70.88, 34], lake: [19.65, -71.08, "Laguna Salada label"], airport: "MDES", runway: 730, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 5, minRoadKm: 75, streets: 30 },
  { D: JMCL_TRUE_SIZE, slug: 'clarendon', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Clarendon", spawn: "May Pen", spawnElev: 15, flag: null, registered: 416, inside: 391, farOutliers: 0, seats: 0, peak: [18.17895, -77.47315, 34], lake: [18.02876, -77.3863, "Lake or pond label"], airport: "JM-0006", runway: 659, airports: 1, stations: 3, railKm: 91, routes: 11, spawnTol: 1, minRoadKm: 183, streets: 30 },
  { D: JMHA_TRUE_SIZE, slug: 'hanover', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Hanover", spawn: "Lucea", spawnElev: 15, flag: null, registered: 142, inside: 123, farOutliers: 0, seats: 0, peak: [18.2992, -77.94225, 34], lake: [18.50095, -78.12356, "Lucea reservoir label (no named lake in OSM extract, honest)"], airport: "NEG", runway: 701, airports: 1, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 60, streets: 30 },
  { D: JMKI_TRUE_SIZE, slug: 'kingston', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Kingston", spawn: "Kingston", spawnElev: 10, flag: "/flags/americas/jm-kingston.png", registered: 12, inside: 8, farOutliers: 0, seats: 0, peak: [17.95615, -76.7265, 30], lake: [18.04702, -76.74358, "Kingston reservoir label (no named lake in OSM extract, honest)"], airport: "KIN", runway: 2713, airports: 1, stations: 1, railKm: 7, routes: 14, spawnTol: 27, minRoadKm: 28, streets: 30 },
  { D: JMMA_TRUE_SIZE, slug: 'manchester', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Manchester", spawn: "Mandeville", spawnElev: 600, flag: null, registered: 319, inside: 294, farOutliers: 1, seats: 0, peak: [17.89064, -77.55965, 675], lake: [18.09168, -77.45714, "Mandeville reservoir label (no named lake in OSM extract, honest)"], airport: "JM-0009", runway: 676, airports: 2, stations: 1, railKm: 64, routes: 13, spawnTol: 1, minRoadKm: 116, streets: 30 },
  { D: JMPO_TRUE_SIZE, slug: 'portland', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Portland", spawn: "Port Antonio", spawnElev: 250, flag: null, registered: 235, inside: 223, farOutliers: 0, seats: 0, peak: [18.12586, -76.74201, 742], lake: [18.19597, -76.55521, "Blue Lagoon label"], airport: "POT", runway: 1040, airports: 2, stations: 0, railKm: 2, routes: 3, spawnTol: 1, minRoadKm: 58, streets: 30 },
  { D: JMSA_TRUE_SIZE, slug: 'saint-andrew', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Andrew", spawn: "Half Way Tree", spawnElev: 250, flag: null, registered: 286, inside: 266, farOutliers: 0, seats: 0, peak: [17.94446, -76.66933, 256], lake: [18.03, -76.76, "Mona Reservoir label"], airport: "KTP", runway: 1311, airports: 1, stations: 1, railKm: 3, routes: 51, spawnTol: 1, minRoadKm: 184, streets: 30 },
  { D: JMSN_TRUE_SIZE, slug: 'saint-ann', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Ann", spawn: "Saint Ann’s Bay", spawnElev: 250, flag: null, registered: 466, inside: 439, farOutliers: 0, seats: 0, peak: [18.19121, -77.19922, 525], lake: [18.20753, -77.09068, "Poisonous Bauxite Leach Pond label"], airport: "JM-0007", runway: 458, airports: 1, stations: 1, railKm: 29, routes: 12, spawnTol: 1, minRoadKm: 229, streets: 30 },
  { D: JMSC_TRUE_SIZE, slug: 'saint-catherine', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Catherine", spawn: "Spanish Town", spawnElev: 15, flag: null, registered: 435, inside: 408, farOutliers: 0, seats: 1, peak: [18.18335, -77.19295, 34], lake: [17.96354, -76.86661, "Dawkins Pond label"], airport: "JM-0004", runway: 634, airports: 3, stations: 5, railKm: 79, routes: 40, spawnTol: 1, minRoadKm: 313, streets: 30 },
  { D: JMSE_TRUE_SIZE, slug: 'saint-elizabeth', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Elizabeth", spawn: "Black River", spawnElev: 15, flag: null, registered: 324, inside: 299, farOutliers: 0, seats: 0, peak: [17.87395, -77.585, 34], lake: [17.95057, -77.61973, "Alcoa Residual Lakes label"], airport: "JM-0018", runway: 697, airports: 2, stations: 1, railKm: 4, routes: 17, spawnTol: 1, minRoadKm: 171, streets: 30 },
  { D: JMSJ_TRUE_SIZE, slug: 'saint-james', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint James", spawn: "Montego Bay", spawnElev: 15, flag: null, registered: 239, inside: 237, farOutliers: 0, seats: 0, peak: [18.2287, -77.8035, 34], lake: [18.34418, -77.95591, "Moneague Lake label"], airport: "MBJ", runway: 3060, airports: 2, stations: 1, railKm: 50, routes: 11, spawnTol: 1, minRoadKm: 117, streets: 30 },
  { D: JMSM_TRUE_SIZE, slug: 'saint-mary', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Mary", spawn: "Port Maria", spawnElev: 250, flag: null, registered: 263, inside: 247, farOutliers: 0, seats: 0, peak: [18.17558, -76.76396, 450], lake: [18.37784, -77.04976, "JPS Reservoir label"], airport: "OCJ", runway: 1454, airports: 1, stations: 1, railKm: 10, routes: 8, spawnTol: 1, minRoadKm: 97, streets: 30 },
  { D: JMST_TRUE_SIZE, slug: 'saint-thomas', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Saint Thomas", spawn: "Morant Bay", spawnElev: 250, flag: null, registered: 233, inside: 224, farOutliers: 0, seats: 0, peak: [18.05727, -76.61872, 640], lake: [17.86641, -76.54383, "The Salt Ponds of Yallahs label"], airport: "JM-0016", runway: 1219, airports: 1, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 78, streets: 30 },
  { D: JMTR_TRUE_SIZE, slug: 'trelawny', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Trelawny", spawn: "Falmouth", spawnElev: 250, flag: null, registered: 184, inside: 168, farOutliers: 0, seats: 1, peak: [18.22691, -77.50646, 686], lake: [18.54358, -77.60587, "Falmouth reservoir label (no named lake in OSM extract, honest)"], airport: "JM-0012", runway: 1063, airports: 1, stations: 0, railKm: 0, routes: 8, spawnTol: 1, minRoadKm: 120, streets: 30 },
  { D: JMWE_TRUE_SIZE, slug: 'westmoreland', iso: 'JM', country: "Jamaica", kind: "parish", captype: "Parish capital", name: "Westmoreland", spawn: "Savanna-la-Mar", spawnElev: 15, flag: null, registered: 313, inside: 275, farOutliers: 0, seats: 0, peak: [18.0654, -77.95935, 34], lake: [18.25334, -78.33737, "Duck Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 14, spawnTol: 3, minRoadKm: 142, streets: 30 },
  { D: BSAK_TRUE_SIZE, slug: 'acklins', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Acklins", spawn: "Masons Bay", spawnElev: 15, flag: null, registered: 18, inside: 11, farOutliers: 0, seats: 0, peak: [22.31522, -74.14485, 58], lake: [22.48072, -73.88381, "Salt Pond label"], airport: "AXP", runway: 1524, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 40, streets: 0 },
  { D: BSBY_TRUE_SIZE, slug: 'berry-islands', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Berry Islands", spawn: "Bullocks Harbour", spawnElev: 15, flag: null, registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [25.41617, -77.85589, 58], lake: [25.80205, -77.81895, "Bullocks Harbour reservoir label (no named lake in OSM extract, honest)"], airport: "GHC", runway: 1383, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 23, streets: 1 },
  { D: BSBI_TRUE_SIZE, slug: 'bimini', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Bimini", spawn: "Alice Town", spawnElev: 15, flag: null, registered: 7, inside: 2, farOutliers: 0, seats: 0, peak: [25.5457, -79.2808, 34], lake: [25.778, -79.24721, "Alice Town reservoir label (no named lake in OSM extract, honest)"], airport: "BIM", runway: 1649, airports: 2, stations: 0, railKm: 0, routes: 5, spawnTol: 9, minRoadKm: 12, streets: 18 },
  { D: BSBP_TRUE_SIZE, slug: 'black-point', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Black Point", spawn: "Black Point", spawnElev: 15, flag: null, registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [24.23275, -76.48455, 34], lake: [24.14045, -76.34134, "Black Point reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 12, minRoadKm: 4, streets: 18 },
  { D: BSCI_TRUE_SIZE, slug: 'cat-island', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Cat Island", spawn: "Arthur’s Town", spawnElev: 15, flag: null, registered: 33, inside: 28, farOutliers: 0, seats: 0, peak: [24.29574, -75.40785, 47], lake: [24.6724, -75.62151, "Arthur’s Town reservoir label (no named lake in OSM extract, honest)"], airport: "ATC", runway: 2138, airports: 3, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 156, streets: 1 },
  { D: BSCO_TRUE_SIZE, slug: 'central-abaco', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Central Abaco", spawn: "Marsh Harbour", spawnElev: 15, flag: null, registered: 13, inside: 4, farOutliers: 0, seats: 0, peak: [26.69178, -77.3608, 58], lake: [26.59124, -77.0136, "Marsh Harbour reservoir label (no named lake in OSM extract, honest)"], airport: "MHH", runway: 1859, airports: 1, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 118, streets: 30 },
  { D: BSCS_TRUE_SIZE, slug: 'central-andros', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Central Andros", spawn: "Cargill Creek", spawnElev: 15, flag: null, registered: 5, inside: 2, farOutliers: 0, seats: 0, peak: [24.34874, -78.01253, 58], lake: [24.54863, -77.66995, "Cargill Creek reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 1, minRoadKm: 94, streets: 2 },
  { D: BSCE_TRUE_SIZE, slug: 'central-eleuthera', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Central Eleuthera", spawn: "Governor’s Harbour", spawnElev: 15, flag: null, registered: 9, inside: 7, farOutliers: 0, seats: 0, peak: [24.99695, -76.1395, 34], lake: [25.21667, -76.18333, "Governor’s Harbour reservoir label (no named lake in OSM extract, honest)"], airport: "GHB", runway: 2446, airports: 1, stations: 0, railKm: 0, routes: 8, spawnTol: 8, minRoadKm: 43, streets: 30 },
  { D: BSFP_TRUE_SIZE, slug: 'city-of-freeport', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "City of Freeport", spawn: "Freeport", spawnElev: 15, flag: null, registered: 5, inside: 0, farOutliers: 0, seats: 0, peak: [26.5296, -78.60095, 34], lake: [26.58333, -78.65, "Freeport reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 16, spawnTol: 25, minRoadKm: 32, streets: 30 },
  { D: BSCK_TRUE_SIZE, slug: 'crooked-island-and-long-cay', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Crooked Island and Long Cay", spawn: "Colonel Hill", spawnElev: 15, flag: null, registered: 12, inside: 11, farOutliers: 0, seats: 0, peak: [22.5973, -74.35, 34], lake: [22.82176, -74.33831, "Salt Pond label"], airport: "CRI", runway: 1238, airports: 2, stations: 0, railKm: 0, routes: 1, spawnTol: 6, minRoadKm: 44, streets: 1 },
  { D: BSEG_TRUE_SIZE, slug: 'east-grand-bahama', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "East Grand Bahama", spawn: "High Rock", spawnElev: 15, flag: null, registered: 6, inside: 1, farOutliers: 0, seats: 0, peak: [26.73536, -77.96273, 58], lake: [26.67651, -78.23209, "High Rock reservoir label (no named lake in OSM extract, honest)"], airport: "MYGM", runway: 2303, airports: 2, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 43, streets: 9 },
  { D: BSEX_TRUE_SIZE, slug: 'exuma', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Exuma", spawn: "George Town", spawnElev: 15, flag: null, registered: 28, inside: 18, farOutliers: 0, seats: 0, peak: [23.67195, -76.01135, 34], lake: [23.427, -75.56611, "Salt pond label"], airport: "GGT", runway: 2149, airports: 8, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 101, streets: 30 },
  { D: BSHI_TRUE_SIZE, slug: 'harbour-island', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Harbour Island", spawn: "Dunmore Town", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [25.5429, -76.78495, 34], lake: [25.55216, -76.58633, "Dunmore Town reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 17, minRoadKm: 1, streets: 15 },
  { D: BSIN_TRUE_SIZE, slug: 'inagua', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Inagua", spawn: "Matthew Town", spawnElev: 15, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [21.1804, -73.12341, 25], lake: [21.13153, -73.5452, "Union Creek label"], airport: "IGA", runway: 2140, airports: 1, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 51, streets: 4 },
  { D: BSLI_TRUE_SIZE, slug: 'long-island', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Long Island", spawn: "Clarence Town", spawnElev: 15, flag: null, registered: 47, inside: 44, farOutliers: 0, seats: 0, peak: [23.39118, -75.16581, 58], lake: [23.43109, -75.18358, "Cormorant Pond label"], airport: "SML", runway: 1225, airports: 4, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 123, streets: 8 },
  { D: BSMC_TRUE_SIZE, slug: 'mangrove-cay', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Mangrove Cay", spawn: "Mangrove Cay", spawnElev: 15, flag: null, registered: 4, inside: 2, farOutliers: 0, seats: 0, peak: [23.99615, -77.83315, 34], lake: [24.31035, -77.61287, "Mangrove Cay reservoir label (no named lake in OSM extract, honest)"], airport: "MAY", runway: 1529, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 5, streets: 0 },
  { D: BSMG_TRUE_SIZE, slug: 'mayaguana', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Mayaguana", spawn: "Abraham’s Bay", spawnElev: 15, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [22.3052, -72.767, 34], lake: [22.41667, -72.91667, "Abraham’s Bay reservoir label (no named lake in OSM extract, honest)"], airport: "MYG", runway: 2224, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 7, minRoadKm: 42, streets: 0 },
  { D: BSMI_TRUE_SIZE, slug: 'moore-s-island', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Moore's Island", spawn: "Hard Bargain", spawnElev: 15, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [26.27245, -77.5716, 34], lake: [26.36667, -77.51667, "Hard Bargain reservoir label (no named lake in OSM extract, honest)"], airport: "MYA0", runway: 931, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 29, minRoadKm: 4, streets: 0 },
  { D: BSNP_TRUE_SIZE, slug: 'new-providence', iso: 'BS', country: "Bahamas", kind: "island", captype: "Island capital", name: "New Providence", spawn: "Nassau", spawnElev: 5, flag: null, registered: 40, inside: 22, farOutliers: 4, seats: 0, peak: [25.0064, -77.5471, 26], lake: [24.99637, -77.47174, "Corry Sound label"], airport: "NAS", runway: 3385, airports: 1, stations: 0, railKm: 0, routes: 136, spawnTol: 13, minRoadKm: 281, streets: 30 },
  { D: BSNO_TRUE_SIZE, slug: 'north-abaco', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "North Abaco", spawn: "Cooper’s Town", spawnElev: 15, flag: null, registered: 15, inside: 5, farOutliers: 0, seats: 0, peak: [26.904, -77.93125, 34], lake: [26.92137, -77.46131, "Cooper’s Town reservoir label (no named lake in OSM extract, honest)"], airport: "TCB", runway: 2134, airports: 2, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 33, streets: 24 },
  { D: BSNS_TRUE_SIZE, slug: 'north-andros', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "North Andros", spawn: "San Andros", spawnElev: 15, flag: null, registered: 22, inside: 19, farOutliers: 0, seats: 0, peak: [24.76483, -78.10234, 58], lake: [24.76472, -77.87423, "Sinkhole label"], airport: "SAQ", runway: 1532, airports: 4, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 202, streets: 22 },
  { D: BSNE_TRUE_SIZE, slug: 'north-eleuthera', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "North Eleuthera", spawn: "Upper Bogue", spawnElev: 15, flag: null, registered: 9, inside: 4, farOutliers: 0, seats: 0, peak: [25.32819, -76.35635, 58], lake: [25.55364, -76.7057, "Sapphire Blue Hole label"], airport: "ELH", runway: 1835, airports: 1, stations: 0, railKm: 0, routes: 7, spawnTol: 1, minRoadKm: 81, streets: 29 },
  { D: BSRI_TRUE_SIZE, slug: 'ragged-island', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Ragged Island", spawn: "Duncan Town", spawnElev: 15, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [22.37735, -75.82, 34], lake: [22.24083, -75.67583, "Duncan Town reservoir label (no named lake in OSM extract, honest)"], airport: "DCT", runway: 1158, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 6, minRoadKm: 8, streets: 0 },
  { D: BSRC_TRUE_SIZE, slug: 'rum-cay', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Rum Cay", spawn: "Port Nelson", spawnElev: 15, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [23.82066, -75.118, 58], lake: [23.68965, -74.80706, "Lake George label"], airport: "RCY", runway: 1362, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 7, streets: 1 },
  { D: BSSS_TRUE_SIZE, slug: 'san-salvador-bahamas', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "San Salvador", spawn: "Cockburn Town", spawnElev: 15, flag: null, registered: 24, inside: 15, farOutliers: 0, seats: 0, peak: [24.1348, -74.45975, 34], lake: [24.08639, -74.47623, "Guano Bay label"], airport: "ZSA", runway: 2438, airports: 1, stations: 0, railKm: 0, routes: 2, spawnTol: 22, minRoadKm: 46, streets: 19 },
  { D: BSSO_TRUE_SIZE, slug: 'south-abaco', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "South Abaco", spawn: "Sandy Point", spawnElev: 15, flag: null, registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [26.26065, -77.17977, 58], lake: [26.07052, -77.34, "Sandy Point reservoir label (no named lake in OSM extract, honest)"], airport: "MYAS", runway: 1372, airports: 1, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 50, streets: 1 },
  { D: BSSA_TRUE_SIZE, slug: 'south-andros', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "South Andros", spawn: "Kemps Bay", spawnElev: 15, flag: null, registered: 11, inside: 5, farOutliers: 0, seats: 0, peak: [23.75261, -77.68058, 58], lake: [24.077, -77.48343, "Kemps Bay reservoir label (no named lake in OSM extract, honest)"], airport: "TZN", runway: 1622, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 33, streets: 0 },
  { D: BSSE_TRUE_SIZE, slug: 'south-eleuthera', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "South Eleuthera", spawn: "Rock Sound", spawnElev: 15, flag: null, registered: 10, inside: 8, farOutliers: 0, seats: 0, peak: [24.6622, -76.18675, 34], lake: [24.8634, -76.15553, "Ocean Hole label"], airport: "RSD", runway: 2199, airports: 1, stations: 0, railKm: 0, routes: 5, spawnTol: 6, minRoadKm: 108, streets: 24 },
  { D: BSSW_TRUE_SIZE, slug: 'spanish-wells', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "Spanish Wells", spawn: "Spanish Wells", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [25.50825, -76.86895, 34], lake: [25.59717, -76.71405, "Spanish Wells reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 23, minRoadKm: 2, streets: 4 },
  { D: BSWG_TRUE_SIZE, slug: 'west-grand-bahama', iso: 'BS', country: "Bahamas", kind: "district", captype: "District capital", name: "West Grand Bahama", spawn: "West End", spawnElev: 15, flag: null, registered: 19, inside: 11, farOutliers: 0, seats: 0, peak: [26.59282, -78.65175, 58], lake: [26.73711, -78.92702, "West End reservoir label (no named lake in OSM extract, honest)"], airport: "FPO", runway: 3359, airports: 2, stations: 0, railKm: 0, routes: 81, spawnTol: 1, minRoadKm: 311, streets: 30 },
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || ['acklins','mangrove-cay','mayaguana','moore-s-island','ragged-island','south-andros','berry-islands','crooked-island-and-long-cay','rum-cay','cat-island','long-island','north-abaco','south-abaco','central-andros','west-grand-bahama'].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? 0 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['artemisa','camaguey','ciego-de-avila','cienfuegos','ciudad-de-la-habana','granma','guantanamo','holguin','las-tunas','matanzas','mayabeque','pinar-del-rio','sancti-spiritus','santiago-de-cuba','villa-clara','distrito-nacional','santo-domingo','clarendon','saint-catherine','saint-ann'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: CU 16 + HT 10 + DO 32 + JM 14 + BS 30 = 102.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, n, total, flags] of [['CU', 16, 16082, 2],
    ['HT', 10, 10945, 0], ['DO', 32, 7938, 5],
    ['JM', 14, 3867, 1], ['BS', 30, 355, 0]]) {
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
  const doC = americas.countries.find((x) => x.iso2 === 'DO');
  ok(doC.admin1.find((a) => a.slug === 'san-juan').route
    === '/san-juan-dominican-republic', 'DO San Juan disambiguated from Argentina');
  ok(doC.admin1.find((a) => a.slug === 'distrito-nacional').spawn
    === 'Santo Domingo', 'Distrito Nacional spawn Santo Domingo');
  ok(doC.admin1.find((a) => a.slug === 'hermanas').route
    === '/hermanas-mirabal', 'Hermanas Mirabal route, old americas slug kept');
  ok(doC.admin1.find((a) => a.slug === 'la-estrelleta').route
    === '/elias-pina', 'Elias Pina route, old americas slug kept');
  const bs = americas.countries.find((x) => x.iso2 === 'BS');
  ok(bs.admin1.find((a) => a.slug === 'san-salvador').route
    === '/san-salvador-bahamas', 'BS San Salvador disambiguated from El Salvador');
  ok(bs.admin1.find((a) => a.slug === 'central-andros').spawn
    === 'Cargill Creek', 'Central Andros spawn Cargill Creek, no PPLA named');
  ok(!bs.admin1.some((a) => a.slug === 'grand-cay' || a.slug === 'hope-town'),
    'Grand Cay/Hope Town named no-outline gap, not faked units');
  const cu = americas.countries.find((x) => x.iso2 === 'CU');
  ok(cu.admin1.find((a) => a.slug === 'ciudad-de-la-habana').spawn
    === 'Havana', 'Ciudad de la Habana spawn Havana');
}
for (const [iso, lat, lon, route] of [
  ['CU', 23.13302, -82.38304, '/ciudad-de-la-habana'],
  ['CU', 20.02287, -75.82171, '/santiago-de-cuba'],
  ['CU', 21.38083, -77.91694, '/camaguey'],
  ['CU', 22.41649, -83.69657, '/pinar-del-rio'],
  ['CU', 21.88759, -82.80662, '/isla-de-la-juventud'],
  ['HT', 18.54349, -72.33881, '/ouest'],
  ['HT', 19.70, -72.25, '/nord'],
  ['HT', 18.642, -74.120, '/grand-anse'],
  ['DO', 18.47186, -69.89232, '/distrito-nacional'],
  ['DO', 19.45036, -70.69085, '/santiago'],
  ['DO', 18.61501, -68.70798, '/la-altagracia'],
  ['DO', 18.8064, -71.22626, '/san-juan-dominican-republic'],
  ['JM', 17.990, -76.794, '/kingston'],
  ['JM', 18.47116, -77.91883, '/saint-james'],
  ['JM', 18.17889, -76.45215, '/portland'],
  ['BS', 25.05823, -77.34306, '/new-providence'],
  ['BS', 26.521, -78.656, '/city-of-freeport'],
  ['BS', 26.538, -77.071, '/central-abaco'],
  ['BS', 24.052, -74.529, '/san-salvador-bahamas']]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Cuba', 'cu-artemisa', '/artemisa'],
  ['Havana', 'cu-ciudad-de-la-habana', '/ciudad-de-la-habana'],
  ['Santiago de Cuba', 'cu-santiago-de-cuba', '/santiago-de-cuba'],
  ['Haiti', 'ht-centre', '/centre'],
  ['Port-au-Prince', 'ht-ouest', '/ouest'],
  ['Dominican Republic', 'do-azua', '/azua'],
  ['Santo Domingo', 'do-distrito-nacional', '/distrito-nacional'],
  ['La Altagracia', 'do-la-altagracia', '/la-altagracia'],
  ['Jamaica', 'jm-clarendon', '/clarendon'],
  ['Kingston', 'jm-kingston', '/kingston'],
  ['Montego Bay', 'jm-saint-james', '/saint-james'],
  ['Bahamas', 'bs-acklins', '/acklins'],
  ['Nassau', 'bs-new-providence', '/new-providence'],
  ['Freeport', 'bs-city-of-freeport', '/city-of-freeport']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27], ['PY', 18], ['UY', 19], ['CL', 16], ['AR', 24], ['VE', 25], ['GY', 10], ['SR', 10]]) {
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

console.log(`caribbean1-true-size: ${checks} checks pass`);
