// tests/paraguay-uruguay-chile-true-size.test.mjs — Master
// World Paraguay 17 departments + Asuncion (18) + Uruguay 19
// departments + Chile 16 regions (Dec 27 2026): every unit
// true-size Layers 0-10 + Airports + register, same stack as
// Canada/USA/Mexico/Central America/Colombia/Ecuador/Peru/
// Bolivia/Brazil; data honest (GeoNames register ALL 14,924
// places plotted PY 6,868 + UY 1,089 + CL 6,967, Nuble 199
// corrected from 0 so Chile sums reconcile; OSM per-unit bbox
// extracts deduped + clipped, Valparaiso mainland roads with
// Easter Island register/airport plotted; OurAirports + OSM
// runway geometry, Asuncion heliports only honest 0); ENTER
// from Master World Paraguay/Uruguay/Chile; prior countries
// unbroken. Operating rail only where service exists
// (Encarnacion-Posadas, AFE, EFE/Metro/freight), historic/
// yard elsewhere, no modelled trains. Flags PY 18/18 + CL
// 16/16 verified, UY 17/19 (Montevideo/Tacuarembo gap honest).
// Route clashes /florida-uruguay, /san-jose-uruguay,
// /los-rios-chile.
import assert from 'node:assert';
import fs from 'node:fs';
import { PYAG_TRUE_SIZE } from '../lib/alto-paraguay/true-size.js';
import { PYAA_TRUE_SIZE } from '../lib/alto-parana/true-size.js';
import { PYAM_TRUE_SIZE } from '../lib/amambay/true-size.js';
import { PYAS_TRUE_SIZE } from '../lib/asuncion/true-size.js';
import { PYBQ_TRUE_SIZE } from '../lib/boqueron/true-size.js';
import { PYCG_TRUE_SIZE } from '../lib/caaguazu/true-size.js';
import { PYCZ_TRUE_SIZE } from '../lib/caazapa/true-size.js';
import { PYCY_TRUE_SIZE } from '../lib/canindeyu/true-size.js';
import { PYCE_TRUE_SIZE } from '../lib/central/true-size.js';
import { PYCN_TRUE_SIZE } from '../lib/concepcion/true-size.js';
import { PYCR_TRUE_SIZE } from '../lib/cordillera/true-size.js';
import { PYGU_TRUE_SIZE } from '../lib/guaira/true-size.js';
import { PYIT_TRUE_SIZE } from '../lib/itapua/true-size.js';
import { PYMI_TRUE_SIZE } from '../lib/misiones/true-size.js';
import { PYPG_TRUE_SIZE } from '../lib/paraguari/true-size.js';
import { PYPH_TRUE_SIZE } from '../lib/presidente-hayes/true-size.js';
import { PYSP_TRUE_SIZE } from '../lib/san-pedro/true-size.js';
import { PYNE_TRUE_SIZE } from '../lib/neembucu/true-size.js';
import { UYAR_TRUE_SIZE } from '../lib/artigas/true-size.js';
import { UYCA_TRUE_SIZE } from '../lib/canelones/true-size.js';
import { UYCL_TRUE_SIZE } from '../lib/cerro-largo/true-size.js';
import { UYCO_TRUE_SIZE } from '../lib/colonia/true-size.js';
import { UYDU_TRUE_SIZE } from '../lib/durazno/true-size.js';
import { UYFS_TRUE_SIZE } from '../lib/flores/true-size.js';
import { UYFD_TRUE_SIZE } from '../lib/florida-uruguay/true-size.js';
import { UYLA_TRUE_SIZE } from '../lib/lavalleja/true-size.js';
import { UYMA_TRUE_SIZE } from '../lib/maldonado/true-size.js';
import { UYMO_TRUE_SIZE } from '../lib/montevideo/true-size.js';
import { UYPA_TRUE_SIZE } from '../lib/paysandu/true-size.js';
import { UYRV_TRUE_SIZE } from '../lib/rivera/true-size.js';
import { UYRO_TRUE_SIZE } from '../lib/rocha/true-size.js';
import { UYRN_TRUE_SIZE } from '../lib/rio-negro/true-size.js';
import { UYSA_TRUE_SIZE } from '../lib/salto/true-size.js';
import { UYSJ_TRUE_SIZE } from '../lib/san-jose-uruguay/true-size.js';
import { UYSO_TRUE_SIZE } from '../lib/soriano/true-size.js';
import { UYTA_TRUE_SIZE } from '../lib/tacuarembo/true-size.js';
import { UYTT_TRUE_SIZE } from '../lib/treinta-y-tres/true-size.js';
import { CLAI_TRUE_SIZE } from '../lib/aisen-del-general-carlos-ibanez-del-campo/true-size.js';
import { CLAN_TRUE_SIZE } from '../lib/antofagasta/true-size.js';
import { CLAP_TRUE_SIZE } from '../lib/arica-y-parinacota/true-size.js';
import { CLAT_TRUE_SIZE } from '../lib/atacama/true-size.js';
import { CLBI_TRUE_SIZE } from '../lib/bio-bio/true-size.js';
import { CLCO_TRUE_SIZE } from '../lib/coquimbo/true-size.js';
import { CLAR_TRUE_SIZE } from '../lib/la-araucania/true-size.js';
import { CLLI_TRUE_SIZE } from '../lib/libertador-general-bernardo-o-higgins/true-size.js';
import { CLLL_TRUE_SIZE } from '../lib/los-lagos/true-size.js';
import { CLLR_TRUE_SIZE } from '../lib/los-rios-chile/true-size.js';
import { CLMA_TRUE_SIZE } from '../lib/magallanes-y-antartica-chilena/true-size.js';
import { CLML_TRUE_SIZE } from '../lib/maule/true-size.js';
import { CLRM_TRUE_SIZE } from '../lib/region-metropolitana-de-santiago/true-size.js';
import { CLTA_TRUE_SIZE } from '../lib/tarapaca/true-size.js';
import { CLVS_TRUE_SIZE } from '../lib/valparaiso/true-size.js';
import { CLNB_TRUE_SIZE } from '../lib/nuble/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: PYAG_TRUE_SIZE, slug: 'alto-paraguay', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Alto Paraguay", spawn: "Fuerte Olimpo", spawnElev: 65, flag: "/flags/americas/py-alto-paraguay.png", registered: 157, inside: 145, farOutliers: 0, seats: 0, peak: [-19.64092, -61.73466, 474], lake: [-19.53345, -60.5307, "Lago Palmar de las Islas label"], airport: "PY-0093", runway: 1648, airports: 8, stations: 0, railKm: 4, routes: 9, spawnTol: 1, minRoadKm: 510, streets: 17 },
  { D: PYAA_TRUE_SIZE, slug: 'alto-parana', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Alto Paraná", spawn: "Ciudad del Este", spawnElev: 160, flag: "/flags/americas/py-alto-parana.png", registered: 394, inside: 382, farOutliers: 1, seats: 1, peak: [-26.0, -55.0, 262], lake: [-25.0, -54.6, "Itaipu Reservoir label"], airport: "AGT", runway: 3400, airports: 3, stations: 0, railKm: 0, routes: 34, spawnTol: 1, minRoadKm: 769, streets: 30 },
  { D: PYAM_TRUE_SIZE, slug: 'amambay', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Amambay", spawn: "Pedro Juan Caballero", spawnElev: 655, flag: "/flags/americas/py-amambay.png", registered: 104, inside: 82, farOutliers: 0, seats: 0, peak: [-22.77832, -56.20043, 570], lake: [-22.31311, -56.73431, "Ojo de Mar label"], airport: "PJC", runway: 1801, airports: 5, stations: 0, railKm: 1, routes: 14, spawnTol: 1, minRoadKm: 249, streets: 30 },
  { D: PYAS_TRUE_SIZE, slug: 'asuncion', iso: 'PY', country: "Paraguay", kind: "capital district", captype: "Capital district capital", name: "Asunción", spawn: "Asunción", spawnElev: 43, flag: "/flags/americas/py-asuncion.png", registered: 77, inside: 65, farOutliers: 0, seats: 0, peak: [-25.39455, -57.5922, 257], lake: [-25.30067, -57.656, "Ex Cerro Takumbu label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 22, routes: 109, spawnTol: 218, minRoadKm: 358, streets: 30 },
  { D: PYBQ_TRUE_SIZE, slug: 'boqueron', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Boquerón", spawn: "Filadelfia", spawnElev: 138, flag: "/flags/americas/py-boqueron.png", registered: 318, inside: 300, farOutliers: 2, seats: 0, peak: [-21.969, -60.977, 210], lake: [-21.94496, -60.08289, "T.Australiano label"], airport: "ESG", runway: 3500, airports: 8, stations: 0, railKm: 0, routes: 22, spawnTol: 1, minRoadKm: 1719, streets: 30 },
  { D: PYCG_TRUE_SIZE, slug: 'caaguazu', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Caaguazú", spawn: "Coronel Oviedo", spawnElev: 190, flag: "/flags/americas/py-caaguazu.png", registered: 543, inside: 526, farOutliers: 0, seats: 2, peak: [-25.2, -56.0, 338], lake: [-25.53664, -56.73645, "Ykua Ka'aguy label"], airport: "PY-0002", runway: 1601, airports: 4, stations: 0, railKm: 0, routes: 14, spawnTol: 1, minRoadKm: 786, streets: 30 },
  { D: PYCZ_TRUE_SIZE, slug: 'caazapa', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Caazapá", spawn: "Caazapá", spawnElev: 160, flag: "/flags/americas/py-caazapa.png", registered: 270, inside: 257, farOutliers: 0, seats: 0, peak: [-26.21406, -55.84938, 220], lake: [-26.18362, -56.07884, "Lago Buena Vista label"], airport: "SGCZ", runway: 1599, airports: 2, stations: 0, railKm: 97, routes: 16, spawnTol: 1, minRoadKm: 459, streets: 25 },
  { D: PYCY_TRUE_SIZE, slug: 'canindeyu', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Canindeyú", spawn: "Salto del Guairá", spawnElev: 200, flag: "/flags/americas/py-canindeyu.png", registered: 232, inside: 223, farOutliers: 0, seats: 0, peak: [-24.15, -55.2, 255], lake: [-24.2, -54.45, "Itaipu Reservoir label"], airport: "SGGR", runway: 1406, airports: 2, stations: 0, railKm: 0, routes: 19, spawnTol: 1, minRoadKm: 637, streets: 30 },
  { D: PYCE_TRUE_SIZE, slug: 'central', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Central", spawn: "Areguá", spawnElev: 80, flag: "/flags/americas/py-central.png", registered: 686, inside: 594, farOutliers: 0, seats: 0, peak: [-25.58647, -57.35094, 226], lake: [-25.66107, -57.48633, "Laguna Yvera label"], airport: "ASU", runway: 3352, airports: 4, stations: 2, railKm: 64, routes: 79, spawnTol: 1, minRoadKm: 706, streets: 30 },
  { D: PYCN_TRUE_SIZE, slug: 'concepcion', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Concepción", spawn: "Concepción", spawnElev: 62, flag: "/flags/americas/py-concepcion.png", registered: 213, inside: 210, farOutliers: 1, seats: 0, peak: [-22.25445, -57.8693, 194], lake: [-23.34985, -57.38236, "Concepción reservoir label (no named lake in OSM extract, honest)"], airport: "CIO", runway: 1850, airports: 8, stations: 0, railKm: 0, routes: 29, spawnTol: 1, minRoadKm: 603, streets: 30 },
  { D: PYCR_TRUE_SIZE, slug: 'cordillera', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Cordillera", spawn: "Caacupé", spawnElev: 185, flag: "/flags/americas/py-cordillera.png", registered: 481, inside: 442, farOutliers: 0, seats: 0, peak: [-25.21182, -57.32622, 375], lake: [-25.33575, -57.09217, "Caacupé reservoir label (no named lake in OSM extract, honest)"], airport: "PY-0003", runway: 644, airports: 1, stations: 0, railKm: 0, routes: 28, spawnTol: 1, minRoadKm: 507, streets: 30 },
  { D: PYGU_TRUE_SIZE, slug: 'guaira', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Guairá", spawn: "Villarrica", spawnElev: 177, flag: "/flags/americas/py-guaira.png", registered: 227, inside: 211, farOutliers: 0, seats: 0, peak: [-25.90244, -56.15946, 632], lake: [-25.69946, -56.38518, "Villarrica reservoir label (no named lake in OSM extract, honest)"], airport: "PY-0001", runway: 970, airports: 2, stations: 0, railKm: 145, routes: 25, spawnTol: 1, minRoadKm: 347, streets: 30 },
  { D: PYIT_TRUE_SIZE, slug: 'itapua', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Itapúa", spawn: "Encarnación", spawnElev: 91, flag: "/flags/americas/py-itapua.png", registered: 717, inside: 689, farOutliers: 0, seats: 1, peak: [-26.8, -55.5, 262], lake: [-26.52825, -55.262, "Saneamiento label"], airport: "ENO", runway: 2200, airports: 6, stations: 1, railKm: 68, routes: 44, spawnTol: 1, minRoadKm: 793, streets: 30 },
  { D: PYMI_TRUE_SIZE, slug: 'misiones', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Misiones", spawn: "San Juan Bautista", spawnElev: 110, flag: "/flags/americas/py-misiones.png", registered: 335, inside: 327, farOutliers: 0, seats: 0, peak: [-26.956, -57.1195, 135], lake: [-27.24628, -56.9795, "Laguna Yberá label"], airport: "AYO", runway: 1850, airports: 4, stations: 0, railKm: 0, routes: 17, spawnTol: 1, minRoadKm: 446, streets: 20 },
  { D: PYPG_TRUE_SIZE, slug: 'paraguari', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Paraguarí", spawn: "Paraguarí", spawnElev: 95, flag: "/flags/americas/py-paraguari.png", registered: 421, inside: 395, farOutliers: 0, seats: 1, peak: [-25.95104, -57.08987, 522], lake: [-26.03769, -57.49467, "Lago Paranami label"], airport: "Z23Z", runway: 1283, airports: 2, stations: 2, railKm: 58, routes: 12, spawnTol: 1, minRoadKm: 438, streets: 30 },
  { D: PYPH_TRUE_SIZE, slug: 'presidente-hayes', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Presidente Hayes", spawn: "Villa Hayes", spawnElev: 65, flag: "/flags/americas/py-presidente-hayes.png", registered: 543, inside: 496, farOutliers: 1, seats: 0, peak: [-23.6865, -58.9415, 128], lake: [-22.31974, -59.06362, "Laguna Salada label"], airport: "SGPO", runway: 1829, airports: 3, stations: 0, railKm: 0, routes: 18, spawnTol: 1, minRoadKm: 1640, streets: 30 },
  { D: PYSP_TRUE_SIZE, slug: 'san-pedro', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "San Pedro", spawn: "San Pedro de Ycuamandyyú", spawnElev: 130, flag: "/flags/americas/py-san-pedro.png", registered: 687, inside: 666, farOutliers: 1, seats: 2, peak: [-24.1725, -56.6055, 165], lake: [-23.58577, -56.28321, "Laguna San José label"], airport: "PY-0030", runway: 1364, airports: 3, stations: 0, railKm: 0, routes: 22, spawnTol: 1, minRoadKm: 811, streets: 23 },
  { D: PYNE_TRUE_SIZE, slug: 'neembucu', iso: 'PY', country: "Paraguay", kind: "department", captype: "Department capital", name: "Ñeembucú", spawn: "Pilar", spawnElev: 48, flag: "/flags/americas/py-neembucu.png", registered: 463, inside: 429, farOutliers: 0, seats: 0, peak: [-26.618, -57.9245, 90], lake: [-25.9, -57.5, "Lake Ypoa label"], airport: "PIL", runway: 1500, airports: 1, stations: 0, railKm: 0, routes: 17, spawnTol: 1, minRoadKm: 496, streets: 30 },
  { D: UYAR_TRUE_SIZE, slug: 'artigas', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Artigas", spawn: "Artigas", spawnElev: 121, flag: "/flags/americas/uy-artigas.png", registered: 52, inside: 50, farOutliers: 0, seats: 0, peak: [-30.9093, -56.11901, 240], lake: [-30.35431, -56.41926, "Artigas reservoir label (no named lake in OSM extract, honest)"], airport: "ATI", runway: 1275, airports: 4, stations: 2, railKm: 212, routes: 8, spawnTol: 1, minRoadKm: 312, streets: 30 },
  { D: UYCA_TRUE_SIZE, slug: 'canelones', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Canelones", spawn: "Canelones", spawnElev: 40, flag: "/flags/americas/uy-canelones.png", registered: 112, inside: 110, farOutliers: 0, seats: 0, peak: [-34.72823, -55.57326, 94], lake: [-34.74952, -55.8271, "Laguna del Cisne label"], airport: "MVD", runway: 3200, airports: 5, stations: 8, railKm: 274, routes: 41, spawnTol: 1, minRoadKm: 842, streets: 30 },
  { D: UYCL_TRUE_SIZE, slug: 'cerro-largo', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Cerro Largo", spawn: "Melo", spawnElev: 91, flag: "/flags/americas/uy-cerro-largo.png", registered: 49, inside: 46, farOutliers: 1, seats: 0, peak: [-31.88688, -54.37782, 288], lake: [-32.9, -53.6, "Laguna Merin label"], airport: "MLZ", runway: 1394, airports: 3, stations: 2, railKm: 139, routes: 5, spawnTol: 1, minRoadKm: 344, streets: 30 },
  { D: UYCO_TRUE_SIZE, slug: 'colonia', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Colonia", spawn: "Colonia del Sacramento", spawnElev: 27, flag: "/flags/americas/uy-colonia.png", registered: 90, inside: 86, farOutliers: 0, seats: 0, peak: [-34.12277, -56.98841, 135], lake: [-34.45586, -57.79098, "Laguna de los Patos label"], airport: "CYR", runway: 1370, airports: 6, stations: 4, railKm: 145, routes: 21, spawnTol: 1, minRoadKm: 517, streets: 30 },
  { D: UYDU_TRUE_SIZE, slug: 'durazno', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Durazno", spawn: "Durazno", spawnElev: 84, flag: "/flags/americas/uy-durazno.png", registered: 42, inside: 39, farOutliers: 0, seats: 0, peak: [-33.05844, -55.31924, 162], lake: [-33.33063, -56.47312, "Durazno reservoir label (no named lake in OSM extract, honest)"], airport: "DZO", runway: 2279, airports: 2, stations: 2, railKm: 245, routes: 9, spawnTol: 1, minRoadKm: 408, streets: 30 },
  { D: UYFS_TRUE_SIZE, slug: 'flores', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Flores", spawn: "Trinidad", spawnElev: 85, flag: "/flags/americas/uy-flores.png", registered: 24, inside: 22, farOutliers: 0, seats: 0, peak: [-33.70828, -57.08011, 156], lake: [-33.4665, -56.84957, "Trinidad reservoir label (no named lake in OSM extract, honest)"], airport: "UY-0014", runway: 980, airports: 1, stations: 1, railKm: 40, routes: 8, spawnTol: 1, minRoadKm: 258, streets: 30 },
  { D: UYFD_TRUE_SIZE, slug: 'florida-uruguay', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Florida", spawn: "Florida", spawnElev: 83, flag: "/flags/americas/uy-florida.png", registered: 40, inside: 39, farOutliers: 0, seats: 0, peak: [-33.56616, -55.37835, 238], lake: [-34.09612, -56.20326, "Laguna del medio label"], airport: "UY-0013", runway: 886, airports: 1, stations: 2, railKm: 454, routes: 5, spawnTol: 1, minRoadKm: 487, streets: 30 },
  { D: UYLA_TRUE_SIZE, slug: 'lavalleja', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Lavalleja", spawn: "Minas", spawnElev: 90, flag: "/flags/americas/uy-lavalleja.png", registered: 51, inside: 45, farOutliers: 1, seats: 0, peak: [-34.59025, -55.47212, 292], lake: [-33.44681, -54.47146, "Represa de Corrales label"], airport: "SUCL", runway: 1700, airports: 3, stations: 2, railKm: 156, routes: 7, spawnTol: 1, minRoadKm: 268, streets: 30 },
  { D: UYMA_TRUE_SIZE, slug: 'maldonado', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Maldonado", spawn: "Maldonado", spawnElev: 17, flag: "/flags/americas/uy-maldonado.png", registered: 64, inside: 62, farOutliers: 0, seats: 0, peak: [-34.38, -54.67, 386], lake: [-34.84791, -54.90021, "Maldonado reservoir label (no named lake in OSM extract, honest)"], airport: "PDP", runway: 2133, airports: 2, stations: 2, railKm: 107, routes: 21, spawnTol: 1, minRoadKm: 518, streets: 30 },
  { D: UYMO_TRUE_SIZE, slug: 'montevideo', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Montevideo", spawn: "Montevideo", spawnElev: 43, flag: null, registered: 72, inside: 67, farOutliers: 3, seats: 0, peak: [-34.7282, -56.3444, 257], lake: [-34.85664, -56.20677, "Lago Poseidon label"], airport: "SUAA", runway: 1250, airports: 2, stations: 1, railKm: 88, routes: 58, spawnTol: 95, minRoadKm: 377, streets: 30 },
  { D: UYPA_TRUE_SIZE, slug: 'paysandu', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Paysandú", spawn: "Paysandú", spawnElev: 30, flag: "/flags/americas/uy-paysandu.png", registered: 61, inside: 57, farOutliers: 2, seats: 0, peak: [-31.87118, -56.48245, 213], lake: [-32.15609, -57.71949, "Laguna de Monzón label"], airport: "PDU", runway: 1320, airports: 4, stations: 2, railKm: 331, routes: 11, spawnTol: 1, minRoadKm: 370, streets: 30 },
  { D: UYRV_TRUE_SIZE, slug: 'rivera', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Rivera", spawn: "Rivera", spawnElev: 242, flag: "/flags/americas/uy-rivera.png", registered: 42, inside: 41, farOutliers: 0, seats: 0, peak: [-31.19395, -55.97279, 270], lake: [-32.01897, -54.56703, "Laguna Grande label"], airport: "RVY", runway: 1830, airports: 4, stations: 2, railKm: 82, routes: 15, spawnTol: 1, minRoadKm: 346, streets: 30 },
  { D: UYRO_TRUE_SIZE, slug: 'rocha', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Rocha", spawn: "Rocha", spawnElev: 18, flag: "/flags/americas/uy-rocha.png", registered: 62, inside: 58, farOutliers: 0, seats: 0, peak: [-34.11571, -54.46099, 182], lake: [-33.1, -53.55, "Laguna Merin label"], airport: "UY-0027", runway: 1670, airports: 5, stations: 1, railKm: 59, routes: 10, spawnTol: 1, minRoadKm: 518, streets: 30 },
  { D: UYRN_TRUE_SIZE, slug: 'rio-negro', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Río Negro", spawn: "Fray Bentos", spawnElev: 20, flag: "/flags/americas/uy-rio-negro.png", registered: 40, inside: 33, farOutliers: 0, seats: 0, peak: [-32.55921, -56.77465, 105], lake: [-33.06651, -58.26067, "Fray Bentos reservoir label (no named lake in OSM extract, honest)"], airport: "UY-0001", runway: 904, airports: 1, stations: 2, railKm: 188, routes: 14, spawnTol: 1, minRoadKm: 424, streets: 30 },
  { D: UYSA_TRUE_SIZE, slug: 'salto', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Salto", spawn: "Salto", spawnElev: 47, flag: "/flags/americas/uy-salto.png", registered: 71, inside: 68, farOutliers: 0, seats: 0, peak: [-31.39347, -56.35424, 255], lake: [-31.15, -57.95, "Salto Grande Reservoir label"], airport: "STY", runway: 1588, airports: 2, stations: 1, railKm: 113, routes: 6, spawnTol: 1, minRoadKm: 320, streets: 30 },
  { D: UYSJ_TRUE_SIZE, slug: 'san-jose-uruguay', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "San José", spawn: "San José de Mayo", spawnElev: 47, flag: "/flags/americas/uy-san-jose.png", registered: 42, inside: 41, farOutliers: 0, seats: 0, peak: [-34.1586, -56.94885, 120], lake: [-34.51457, -56.4039, "Las acollaradas label"], airport: "SUSJ", runway: 1200, airports: 5, stations: 1, railKm: 70, routes: 9, spawnTol: 1, minRoadKm: 359, streets: 30 },
  { D: UYSO_TRUE_SIZE, slug: 'soriano', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Soriano", spawn: "Mercedes", spawnElev: 20, flag: "/flags/americas/uy-soriano.png", registered: 45, inside: 41, farOutliers: 0, seats: 0, peak: [-33.21946, -57.23894, 60], lake: [-33.06, -57.45, "Palmar Reservoir label"], airport: "SUCD", runway: 780, airports: 1, stations: 1, railKm: 150, routes: 15, spawnTol: 1, minRoadKm: 478, streets: 30 },
  { D: UYTA_TRUE_SIZE, slug: 'tacuarembo', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Tacuarembó", spawn: "Tacuarembó", spawnElev: 141, flag: null, registered: 96, inside: 87, farOutliers: 0, seats: 0, peak: [-31.44346, -56.24558, 255], lake: [-32.83, -56.42, "Rincon del Bonete Reservoir label"], airport: "TAW", runway: 1160, airports: 4, stations: 2, railKm: 293, routes: 14, spawnTol: 1, minRoadKm: 497, streets: 30 },
  { D: UYTT_TRUE_SIZE, slug: 'treinta-y-tres', iso: 'UY', country: "Uruguay", kind: "department", captype: "Department capital", name: "Treinta y Tres", spawn: "Treinta y Tres", spawnElev: 43, flag: "/flags/americas/uy-treinta-y-tres.png", registered: 34, inside: 31, farOutliers: 0, seats: 0, peak: [-33.29025, -55.10135, 260], lake: [-33.0, -53.6, "Laguna Merin label"], airport: "TYT", runway: 1070, airports: 3, stations: 1, railKm: 152, routes: 4, spawnTol: 1, minRoadKm: 184, streets: 30 },
  { D: CLAI_TRUE_SIZE, slug: 'aisen-del-general-carlos-ibanez-del-campo', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Aisén del General Carlos Ibáñez del Campo", spawn: "Coyhaique", spawnElev: 310, flag: "/flags/americas/cl-aisen-del-general-carlos-ibanez-del-campo.png", registered: 153, inside: 138, farOutliers: 0, seats: 2, peak: [-46.59573, -73.34514, 3044], lake: [-46.45, -72.15, "General Carrera Lake label"], airport: "BBA", runway: 2501, airports: 8, stations: 0, railKm: 6, routes: 20, spawnTol: 1, minRoadKm: 1056, streets: 30 },
  { D: CLAN_TRUE_SIZE, slug: 'antofagasta', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Antofagasta", spawn: "Antofagasta", spawnElev: 40, flag: "/flags/americas/cl-antofagasta.png", registered: 184, inside: 175, farOutliers: 0, seats: 2, peak: [-24.71996, -68.53681, 5054], lake: [-23.14039, -67.29509, "Laguna Helada label"], airport: "ANF", runway: 2800, airports: 8, stations: 5, railKm: 3575, routes: 87, spawnTol: 1, minRoadKm: 2301, streets: 30 },
  { D: CLAP_TRUE_SIZE, slug: 'arica-y-parinacota', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Arica y Parinacota", spawn: "Arica", spawnElev: 12, flag: "/flags/americas/cl-arica-y-parinacota.png", registered: 246, inside: 231, farOutliers: 0, seats: 1, peak: [-18.17, -69.15, 4756], lake: [-18.23803, -69.15811, "Lago Chungará label"], airport: "ARI", runway: 2800, airports: 2, stations: 1, railKm: 265, routes: 34, spawnTol: 1, minRoadKm: 459, streets: 30 },
  { D: CLAT_TRUE_SIZE, slug: 'atacama', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Atacama", spawn: "Copiapó", spawnElev: 390, flag: "/flags/americas/cl-atacama.png", registered: 289, inside: 287, farOutliers: 0, seats: 2, peak: [-27.09887, -68.77819, 5062], lake: [-27.47004, -69.2222, "Laguna del Negro Francisco label"], airport: "ESR", runway: 2300, airports: 8, stations: 7, railKm: 1038, routes: 84, spawnTol: 1, minRoadKm: 2284, streets: 30 },
  { D: CLBI_TRUE_SIZE, slug: 'bio-bio', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Bío-Bío", spawn: "Concepción", spawnElev: 12, flag: "/flags/americas/cl-bio-bio.png", registered: 856, inside: 589, farOutliers: 0, seats: 2, peak: [-37.46433, -71.42664, 2689], lake: [-37.37331, -73.29522, "Laguna Redonda label"], airport: "CCP", runway: 2600, airports: 8, stations: 8, railKm: 779, routes: 271, spawnTol: 1, minRoadKm: 2253, streets: 30 },
  { D: CLCO_TRUE_SIZE, slug: 'coquimbo', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Coquimbo", spawn: "La Serena", spawnElev: 28, flag: "/flags/americas/cl-coquimbo.png", registered: 525, inside: 505, farOutliers: 0, seats: 3, peak: [-30.21512, -69.86138, 4381], lake: [-30.0039, -70.83592, "Embalse Puclaro label"], airport: "LSC", runway: 1938, airports: 8, stations: 8, railKm: 743, routes: 154, spawnTol: 1, minRoadKm: 1883, streets: 30 },
  { D: CLAR_TRUE_SIZE, slug: 'la-araucania', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "La Araucanía", spawn: "Temuco", spawnElev: 122, flag: "/flags/americas/cl-la-araucania.png", registered: 893, inside: 875, farOutliers: 0, seats: 1, peak: [-38.69569, -71.73048, 2344], lake: [-38.97862, -71.27924, "Laguna Escondida label"], airport: "ZCO", runway: 2440, airports: 8, stations: 8, railKm: 850, routes: 205, spawnTol: 1, minRoadKm: 2617, streets: 30 },
  { D: CLLI_TRUE_SIZE, slug: 'libertador-general-bernardo-o-higgins', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Libertador General Bernardo O'Higgins", spawn: "Rancagua", spawnElev: 567, flag: "/flags/americas/cl-libertador-general-bernardo-o-higgins.png", registered: 633, inside: 625, farOutliers: 0, seats: 0, peak: [-34.28042, -70.05244, 3851], lake: [-34.31801, -70.44206, "Laguna Negra label"], airport: "SCRG", runway: 1603, airports: 8, stations: 8, railKm: 415, routes: 193, spawnTol: 1, minRoadKm: 1642, streets: 30 },
  { D: CLLL_TRUE_SIZE, slug: 'los-lagos', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Los Lagos", spawn: "Puerto Montt", spawnElev: 14, flag: "/flags/americas/cl-los-lagos.png", registered: 613, inside: 445, farOutliers: 0, seats: 1, peak: [-41.16089, -71.88816, 2608], lake: [-41.13, -72.8, "Lake Llanquihue label"], airport: "PMC", runway: 2650, airports: 8, stations: 8, railKm: 351, routes: 159, spawnTol: 1, minRoadKm: 2264, streets: 30 },
  { D: CLLR_TRUE_SIZE, slug: 'los-rios-chile', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Los Ríos", spawn: "Valdivia", spawnElev: 19, flag: "/flags/americas/cl-los-rios.png", registered: 351, inside: 278, farOutliers: 0, seats: 1, peak: [-39.92997, -72.02775, 1816], lake: [-40.25, -72.38, "Lake Ranco label"], airport: "ZAL", runway: 2094, airports: 8, stations: 6, railKm: 283, routes: 93, spawnTol: 1, minRoadKm: 986, streets: 30 },
  { D: CLMA_TRUE_SIZE, slug: 'magallanes-y-antartica-chilena', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Magallanes y Antártica Chilena", spawn: "Punta Arenas", spawnElev: 34, flag: "/flags/americas/cl-magallanes-y-antartica-chilena.png", registered: 145, inside: 122, farOutliers: 0, seats: 2, peak: [-50.99511, -73.08665, 2288], lake: [-53.29562, -69.98226, "Laguna Escondida label"], airport: "PUQ", runway: 2790, airports: 8, stations: 0, railKm: 0, routes: 35, spawnTol: 1, minRoadKm: 826, streets: 30 },
  { D: CLML_TRUE_SIZE, slug: 'maule', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Maule", spawn: "Talca", spawnElev: 102, flag: "/flags/americas/cl-maule.png", registered: 731, inside: 680, farOutliers: 0, seats: 2, peak: [-35.2725, -70.58179, 3085], lake: [-36.07648, -70.61412, "Laguna Escondida label"], airport: "TLX", runway: 1116, airports: 8, stations: 8, railKm: 430, routes: 169, spawnTol: 1, minRoadKm: 2026, streets: 30 },
  { D: CLRM_TRUE_SIZE, slug: 'region-metropolitana-de-santiago', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Región Metropolitana de Santiago", spawn: "Santiago", spawnElev: 520, flag: "/flags/americas/cl-region-metropolitana-de-santiago.png", registered: 363, inside: 356, farOutliers: 0, seats: 5, peak: [-33.47427, -69.82387, 4522], lake: [-33.55646, -70.73164, "Laguna Poniente label"], airport: "SCL", runway: 3750, airports: 8, stations: 8, railKm: 768, routes: 577, spawnTol: 1, minRoadKm: 3712, streets: 30 },
  { D: CLTA_TRUE_SIZE, slug: 'tarapaca', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Tarapacá", spawn: "Iquique", spawnElev: 52, flag: "/flags/americas/cl-tarapaca.png", registered: 367, inside: 348, farOutliers: 3, seats: 2, peak: [-19.75287, -68.69639, 4486], lake: [-19.25199, -68.99757, "Laguna Parinacota label"], airport: "IQQ", runway: 3350, airports: 4, stations: 3, railKm: 1450, routes: 39, spawnTol: 1, minRoadKm: 1202, streets: 30 },
  { D: CLVS_TRUE_SIZE, slug: 'valparaiso', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Valparaíso", spawn: "Valparaíso", spawnElev: 10, flag: "/flags/americas/cl-valparaiso.png", registered: 419, inside: 393, farOutliers: 0, seats: 4, peak: [-33.0088, -70.1347, 4035], lake: [-33.70298, -71.67774, "Laguna label"], airport: "IPC", runway: 3300, airports: 8, stations: 8, railKm: 640, routes: 322, spawnTol: 1, minRoadKm: 2162, streets: 28 },
  { D: CLNB_TRUE_SIZE, slug: 'nuble', iso: 'CL', country: "Chile", kind: "region", captype: "Region capital", name: "Ñuble", spawn: "Chillán", spawnElev: 124, flag: "/flags/americas/cl-nuble.png", registered: 199, inside: 195, farOutliers: 0, seats: 3, peak: [-36.8288, -71.40841, 2409], lake: [-36.7556, -72.44621, "Laguna Avendaño label"], airport: "YAI", runway: 1750, airports: 8, stations: 6, railKm: 239, routes: 91, spawnTol: 1, minRoadKm: 1030, streets: 30 },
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
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['itapua','montevideo','colonia','san-jose-uruguay','artigas','canelones','florida-uruguay','durazno','tacuarembo','rivera','lavalleja','paysandu','salto','rio-negro','soriano','cerro-largo','arica-y-parinacota','tarapaca','antofagasta','atacama','coquimbo','valparaiso','region-metropolitana-de-santiago','libertador-general-bernardo-o-higgins','maule','nuble','bio-bio','la-araucania'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Paraguay 18 + Uruguay 19 + Chile 16.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, n, total] of [['PY', 18, 6868], ['UY', 19, 1089], ['CL', 16, 6967]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn), `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === c.registerCount
    && c.registerCount === total,
    `${iso} admin1 register counts reconcile with country total ${total}`);
}
{
  const cl = americas.countries.find((x) => x.iso2 === 'CL');
  ok(cl.admin1.find((a) => a.slug === 'nuble').registerCount >= 199,
    'Nuble register corrected from 0 (199 GeoNames + blank-admin1 assigned)');
  ok(cl.admin1.find((a) => a.slug === 'los-rios').route === '/los-rios-chile',
    'CL Los Rios disambiguated from Ecuador');
  const uy = americas.countries.find((x) => x.iso2 === 'UY');
  ok(uy.admin1.find((a) => a.slug === 'florida').route === '/florida-uruguay',
    'UY Florida disambiguated from USA');
  ok(uy.admin1.find((a) => a.slug === 'san-jose').route === '/san-jose-uruguay',
    'UY San Jose disambiguated');
  ok(uy.admin1.filter((a) => a.flagStatus === 'verified').length === 17,
    'UY flags 17/19 verified, Montevideo/Tacuarembo honest gap');
  const py = americas.countries.find((x) => x.iso2 === 'PY');
  ok(py.admin1.find((a) => a.slug === 'asuncion').spawn === 'Asunción',
    'Asuncion capital spawn');
}
for (const [iso, lat, lon, route] of [
  ['PY', -25.28646, -57.647, '/asuncion'],
  ['PY', -25.5036, -54.65067, '/alto-parana'],
  ['PY', -27.33176, -55.86662, '/itapua'],
  ['PY', -22.33936, -60.03157, '/boqueron'],
  ['UY', -34.90328, -56.18816, '/montevideo'],
  ['UY', -34.96, -54.94, '/maldonado'],
  ['UY', -31.38811, -57.95983, '/salto'],
  ['UY', -34.46262, -57.83976, '/colonia'],
  ['CL', -33.45694, -70.64827, '/region-metropolitana-de-santiago'],
  ['CL', -33.02, -71.55, '/valparaiso'],
  ['CL', -36.82699, -73.04977, '/bio-bio'],
  ['CL', -36.60664, -72.10344, '/nuble'],
  ['CL', -41.4693, -72.94237, '/los-lagos'],
  ['CL', -51.73, -72.51, '/magallanes-y-antartica-chilena'],
  ['CL', -18.47552, -70.30058, '/arica-y-parinacota'],
  ['CL', -23.65094, -70.39752, '/antofagasta']]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Paraguay', 'py-alto-paraguay', '/alto-paraguay'],
  ['Asuncion', 'py-asuncion', '/asuncion'],
  ['Ciudad del Este', 'py-alto-parana', '/alto-parana'],
  ['Encarnacion', 'py-itapua', '/itapua'],
  ['Uruguay', 'uy-artigas', '/artigas'],
  ['Montevideo', 'uy-montevideo', '/montevideo'],
  ['Maldonado', 'uy-maldonado', '/maldonado'],
  ['Chile', 'cl-magallanes-y-antartica-chilena', '/magallanes-y-antartica-chilena'],
  ['Santiago', 'cl-region-metropolitana-de-santiago', '/region-metropolitana-de-santiago'],
  ['Valparaiso', 'cl-valparaiso', '/valparaiso'],
  ['Concepcion', 'cl-bio-bio', '/bio-bio'],
  ['Chillan', 'cl-nuble', '/nuble'],
  ['Puerto Montt', 'cl-los-lagos', '/los-lagos'],
  ['Punta Arenas', 'cl-magallanes-y-antartica-chilena', '/magallanes-y-antartica-chilena']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27]]) {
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

console.log(`paraguay-uruguay-chile-true-size: ${checks} checks pass`);
