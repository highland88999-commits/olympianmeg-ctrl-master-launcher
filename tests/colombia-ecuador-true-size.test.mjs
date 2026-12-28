// tests/colombia-ecuador-true-size.test.mjs — Master World
// Colombia all-33 (32 departments + Bogota) + Ecuador all-24
// provinces incl. Galapagos (Dec 27 2026): every region
// true-size Layers 0-10 + Airports + register, same stack as
// Canada provinces / USA states / Mexico / Central America;
// data sources adapted honestly (GeoNames register ALL places
// plotted, OpenStreetMap roads/rail/peaks/water, OurAirports +
// OSM runway geometry); ENTER from Master World
// Colombia/Ecuador; prior countries unbroken. Operating rail
// labelled only Antioquia/Cesar/Magdalena/Pichincha, no
// modelled trains. Flags all verified in Master World.
// Bolivar EC route /bolivar-ecuador (plain /bolivar is
// Colombia). Napo/Tungurahua americas outlines were swapped,
// corrected. Cundinamarca capital Bogota sits in Bogota D.C.
import assert from 'node:assert';
import fs from 'node:fs';
import { COAMA_TRUE_SIZE } from '../lib/amazonas/true-size.js';
import { COANT_TRUE_SIZE } from '../lib/antioquia/true-size.js';
import { COARA_TRUE_SIZE } from '../lib/arauca/true-size.js';
import { COATL_TRUE_SIZE } from '../lib/atlantico/true-size.js';
import { CODC_TRUE_SIZE } from '../lib/bogota/true-size.js';
import { COBOL_TRUE_SIZE } from '../lib/bolivar/true-size.js';
import { COBOY_TRUE_SIZE } from '../lib/boyaca/true-size.js';
import { COCAL_TRUE_SIZE } from '../lib/caldas/true-size.js';
import { COCAQ_TRUE_SIZE } from '../lib/caqueta/true-size.js';
import { COCAS_TRUE_SIZE } from '../lib/casanare/true-size.js';
import { COCAU_TRUE_SIZE } from '../lib/cauca/true-size.js';
import { COCES_TRUE_SIZE } from '../lib/cesar/true-size.js';
import { COCHO_TRUE_SIZE } from '../lib/choco/true-size.js';
import { COCOR_TRUE_SIZE } from '../lib/cordoba/true-size.js';
import { COCUN_TRUE_SIZE } from '../lib/cundinamarca/true-size.js';
import { COGUA_TRUE_SIZE } from '../lib/guainia/true-size.js';
import { COGUV_TRUE_SIZE } from '../lib/guaviare/true-size.js';
import { COHUI_TRUE_SIZE } from '../lib/huila/true-size.js';
import { COLAG_TRUE_SIZE } from '../lib/la-guajira/true-size.js';
import { COMAG_TRUE_SIZE } from '../lib/magdalena/true-size.js';
import { COMET_TRUE_SIZE } from '../lib/meta/true-size.js';
import { CONAR_TRUE_SIZE } from '../lib/narino/true-size.js';
import { CONSA_TRUE_SIZE } from '../lib/norte-de-santander/true-size.js';
import { COPUT_TRUE_SIZE } from '../lib/putumayo/true-size.js';
import { COQUI_TRUE_SIZE } from '../lib/quindio/true-size.js';
import { CORIS_TRUE_SIZE } from '../lib/risaralda/true-size.js';
import { COSAP_TRUE_SIZE } from '../lib/san-andres-y-providencia/true-size.js';
import { COSAN_TRUE_SIZE } from '../lib/santander/true-size.js';
import { COSUC_TRUE_SIZE } from '../lib/sucre/true-size.js';
import { COTOL_TRUE_SIZE } from '../lib/tolima/true-size.js';
import { COVAC_TRUE_SIZE } from '../lib/valle-del-cauca/true-size.js';
import { COVAU_TRUE_SIZE } from '../lib/vaupes/true-size.js';
import { COVID_TRUE_SIZE } from '../lib/vichada/true-size.js';
import { ECAZU_TRUE_SIZE } from '../lib/azuay/true-size.js';
import { ECBOL_TRUE_SIZE } from '../lib/bolivar-ecuador/true-size.js';
import { ECCAR_TRUE_SIZE } from '../lib/carchi/true-size.js';
import { ECCAN_TRUE_SIZE } from '../lib/canar/true-size.js';
import { ECCHB_TRUE_SIZE } from '../lib/chimborazo/true-size.js';
import { ECCOT_TRUE_SIZE } from '../lib/cotopaxi/true-size.js';
import { ECEOR_TRUE_SIZE } from '../lib/el-oro/true-size.js';
import { ECESM_TRUE_SIZE } from '../lib/esmeraldas/true-size.js';
import { ECGAL_TRUE_SIZE } from '../lib/galapagos/true-size.js';
import { ECGUA_TRUE_SIZE } from '../lib/guayas/true-size.js';
import { ECIMB_TRUE_SIZE } from '../lib/imbabura/true-size.js';
import { ECLOJ_TRUE_SIZE } from '../lib/loja/true-size.js';
import { ECLOR_TRUE_SIZE } from '../lib/los-rios/true-size.js';
import { ECMAN_TRUE_SIZE } from '../lib/manabi/true-size.js';
import { ECMOS_TRUE_SIZE } from '../lib/morona-santiago/true-size.js';
import { ECNAP_TRUE_SIZE } from '../lib/napo/true-size.js';
import { ECORE_TRUE_SIZE } from '../lib/orellana/true-size.js';
import { ECPAS_TRUE_SIZE } from '../lib/pastaza/true-size.js';
import { ECPIC_TRUE_SIZE } from '../lib/pichincha/true-size.js';
import { ECSTE_TRUE_SIZE } from '../lib/santa-elena/true-size.js';
import { ECSDT_TRUE_SIZE } from '../lib/santo-domingo-de-los-tsachilas/true-size.js';
import { ECSUC_TRUE_SIZE } from '../lib/sucumbios/true-size.js';
import { ECTUN_TRUE_SIZE } from '../lib/tungurahua/true-size.js';
import { ECZAM_TRUE_SIZE } from '../lib/zamora-chinchipe/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: COAMA_TRUE_SIZE, slug: 'amazonas', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Amazonas", spawn: "Leticia", spawnElev: 96, flag: "/flags/americas/co-amazonas.png", registered: 227, inside: 188, farOutliers: 6, seats: 0, peak: [-2.0515, -71.918, 135], lake: [-1.68104, -73.46345, "Laguna Ñeque label"], airport: "LET", runway: 1880, airports: 8, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 6, streets: 30 },
  { D: COANT_TRUE_SIZE, slug: 'antioquia', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Antioquia", spawn: "Medellín", spawnElev: 1495, flag: "/flags/americas/co-antioquia.png", registered: 3642, inside: 3589, farOutliers: 0, seats: 114, peak: [6.45677, -76.12224, 3060], lake: [6.74335, -75.36358, "Lago label"], airport: "MDE", runway: 3440, airports: 8, stations: 8, railKm: 472, routes: 243, spawnTol: 1, minRoadKm: 3901, streets: 30 },
  { D: COARA_TRUE_SIZE, slug: 'arauca', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Arauca", spawn: "Arauca", spawnElev: 125, flag: "/flags/americas/co-arauca.png", registered: 653, inside: 606, farOutliers: 0, seats: 6, peak: [6.36933, -72.29535, 3938], lake: [6.13877, -69.97851, "Vichada label"], airport: "AUC", runway: 2100, airports: 6, stations: 0, railKm: 3, routes: 11, spawnTol: 1, minRoadKm: 443, streets: 30 },
  { D: COATL_TRUE_SIZE, slug: 'atlantico', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Atlántico", spawn: "Barranquilla", spawnElev: 18, flag: "/flags/americas/co-atlantico.png", registered: 788, inside: 766, farOutliers: 0, seats: 19, peak: [10.52214, -75.1609, 256], lake: [10.6, -75.05, "Lake Guajaro label"], airport: "BAQ", runway: 3000, airports: 2, stations: 0, railKm: 0, routes: 70, spawnTol: 1, minRoadKm: 698, streets: 30 },
  { D: CODC_TRUE_SIZE, slug: 'bogota', iso: 'CO', country: "Colombia", kind: "capital district", captype: "Capital district capital", name: "Bogotá", spawn: "Bogotá", spawnElev: 2640, flag: "/flags/americas/co-bogota.png", registered: 403, inside: 386, farOutliers: 2, seats: 0, peak: [4.02047, -74.26576, 3098], lake: [4.38319, -74.17378, "Embalse Chisacá label"], airport: "BOG", runway: 3800, airports: 2, stations: 2, railKm: 45, routes: 260, spawnTol: 1, minRoadKm: 1178, streets: 30 },
  { D: COBOL_TRUE_SIZE, slug: 'bolivar', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Bolívar", spawn: "Cartagena", spawnElev: 2, flag: "/flags/americas/co-bolivar.png", registered: 1120, inside: 1052, farOutliers: 0, seats: 45, peak: [8.11217, -74.27207, 1688], lake: [9.2, -73.8, "Cienaga de Zapatosa label"], airport: "CTG", runway: 2600, airports: 8, stations: 0, railKm: 0, routes: 68, spawnTol: 3, minRoadKm: 878, streets: 30 },
  { D: COBOY_TRUE_SIZE, slug: 'boyaca', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Boyacá", spawn: "Tunja", spawnElev: 2820, flag: "/flags/americas/co-boyaca.png", registered: 1537, inside: 1496, farOutliers: 0, seats: 122, peak: [6.49456, -72.29645, 4058], lake: [6.0619, -72.76214, "Laguna Verde label"], airport: "SKTJ", runway: 1108, airports: 7, stations: 8, railKm: 203, routes: 87, spawnTol: 1, minRoadKm: 1392, streets: 30 },
  { D: COCAL_TRUE_SIZE, slug: 'caldas', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Caldas", spawn: "Manizales", spawnElev: 2150, flag: "/flags/americas/co-caldas.png", registered: 469, inside: 437, farOutliers: 0, seats: 26, peak: [4.89366, -75.35566, 3600], lake: [5.64949, -74.96044, "Laguna de San Diego label"], airport: "MZL", runway: 1474, airports: 1, stations: 6, railKm: 204, routes: 84, spawnTol: 1, minRoadKm: 1043, streets: 30 },
  { D: COCAQ_TRUE_SIZE, slug: 'caqueta', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Caquetá", spawn: "Florencia", spawnElev: 242, flag: "/flags/americas/co-caqueta.png", registered: 967, inside: 931, farOutliers: 1, seats: 15, peak: [2.91315, -74.85049, 2704], lake: [0.34543, -73.48918, "Yarí label"], airport: "FLA", runway: 1500, airports: 5, stations: 0, railKm: 0, routes: 19, spawnTol: 1, minRoadKm: 279, streets: 30 },
  { D: COCAS_TRUE_SIZE, slug: 'casanare', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Casanare", spawn: "Yopal", spawnElev: 350, flag: "/flags/americas/co-casanare.png", registered: 904, inside: 845, farOutliers: 4, seats: 16, peak: [6.01123, -72.28398, 1884], lake: [5.11337, -71.98065, "Cravo Sur label"], airport: "EYP", runway: 2575, airports: 8, stations: 0, railKm: 0, routes: 32, spawnTol: 1, minRoadKm: 496, streets: 30 },
  { D: COCAU_TRUE_SIZE, slug: 'cauca', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Cauca", spawn: "Popayán", spawnElev: 1760, flag: "/flags/americas/co-cauca.png", registered: 2191, inside: 2122, farOutliers: 3, seats: 38, peak: [2.92314, -76.0278, 4023], lake: [2.60779, -77.75716, "Guajui label"], airport: "PPN", runway: 1910, airports: 5, stations: 5, railKm: 126, routes: 55, spawnTol: 1, minRoadKm: 1120, streets: 30 },
  { D: COCES_TRUE_SIZE, slug: 'cesar', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Cesar", spawn: "Valledupar", spawnElev: 168, flag: "/flags/americas/co-cesar.png", registered: 1425, inside: 1330, farOutliers: 1, seats: 24, peak: [10.81435, -73.61569, 4132], lake: [9.2, -73.8, "Cienaga de Zapatosa label"], airport: "VUP", runway: 2100, airports: 8, stations: 3, railKm: 476, routes: 40, spawnTol: 1, minRoadKm: 1255, streets: 30 },
  { D: COCHO_TRUE_SIZE, slug: 'choco', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Chocó", spawn: "Quibdó", spawnElev: 43, flag: "/flags/americas/co-choco.png", registered: 435, inside: 383, farOutliers: 1, seats: 26, peak: [5.18283, -76.1463, 2701], lake: [6.52882, -76.90787, "Ciénaga La Grande label"], airport: "UIB", runway: 1400, airports: 8, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 197, streets: 30 },
  { D: COCOR_TRUE_SIZE, slug: 'cordoba', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Córdoba", spawn: "Montería", spawnElev: 18, flag: "/flags/americas/co-cordoba.png", registered: 1478, inside: 1405, farOutliers: 3, seats: 27, peak: [7.90782, -76.08079, 985], lake: [7.9835, -75.52, "San Jorge label"], airport: "MTR", runway: 2298, airports: 8, stations: 0, railKm: 0, routes: 51, spawnTol: 1, minRoadKm: 932, streets: 30 },
  { D: COCUN_TRUE_SIZE, slug: 'cundinamarca', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Cundinamarca", spawn: "Bogotá", spawnElev: 2640, flag: "/flags/americas/co-cundinamarca.png", registered: 1765, inside: 1665, farOutliers: 1, seats: 111, peak: [3.7802, -74.45461, 2992], lake: [5.1169, -73.91303, "Laguna Verde label"], airport: "PAL", runway: 3044, airports: 8, stations: 8, railKm: 540, routes: 185, spawnTol: 1, minRoadKm: 2191, streets: 30 },
  { D: COGUA_TRUE_SIZE, slug: 'guainia', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Guainía", spawn: "Inírida", spawnElev: 95, flag: "/flags/americas/co-guainia.png", registered: 186, inside: 163, farOutliers: 0, seats: 0, peak: [2.20861, -68.22306, 692], lake: [2.25907, -70.50667, "Inírida label"], airport: "PDA", runway: 1801, airports: 7, stations: 0, railKm: 0, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 30 },
  { D: COGUV_TRUE_SIZE, slug: 'guaviare', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Guaviare", spawn: "San José del Guaviare", spawnElev: 175, flag: "/flags/americas/co-guaviare.png", registered: 117, inside: 95, farOutliers: 0, seats: 3, peak: [1.55505, -72.96662, 572], lake: [1.35145, -72.09148, "Vaupés label"], airport: "SJE", runway: 1493, airports: 5, stations: 0, railKm: 0, routes: 2, spawnTol: 1, minRoadKm: 14, streets: 30 },
  { D: COHUI_TRUE_SIZE, slug: 'huila', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Huila", spawn: "Neiva", spawnElev: 442, flag: "/flags/americas/co-huila.png", registered: 1674, inside: 1562, farOutliers: 0, seats: 32, peak: [2.92921, -76.02804, 4042], lake: [2.7, -75.42, "Betania Reservoir label"], airport: "NVA", runway: 1792, airports: 7, stations: 2, railKm: 68, routes: 78, spawnTol: 1, minRoadKm: 1108, streets: 30 },
  { D: COLAG_TRUE_SIZE, slug: 'la-guajira', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "La Guajira", spawn: "Riohacha", spawnElev: 3, flag: "/flags/americas/co-la-guajira.png", registered: 1548, inside: 1489, farOutliers: 1, seats: 13, peak: [10.89982, -73.58387, 3546], lake: [11.5768, -72.58817, "Jaguey label"], airport: "RCH", runway: 1650, airports: 8, stations: 2, railKm: 160, routes: 17, spawnTol: 1, minRoadKm: 566, streets: 30 },
  { D: COMAG_TRUE_SIZE, slug: 'magdalena', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Magdalena", spawn: "Santa Marta", spawnElev: 2, flag: "/flags/americas/co-magdalena.png", registered: 1600, inside: 1555, farOutliers: 0, seats: 29, peak: [10.84, -73.69, 4331], lake: [10.85, -74.45, "Cienaga Grande label"], airport: "SMR", runway: 1700, airports: 7, stations: 6, railKm: 193, routes: 47, spawnTol: 3, minRoadKm: 889, streets: 30 },
  { D: COMET_TRUE_SIZE, slug: 'meta', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Meta", spawn: "Villavicencio", spawnElev: 467, flag: "/flags/americas/co-meta.png", registered: 1507, inside: 1499, farOutliers: 2, seats: 24, peak: [3.93536, -74.11051, 3232], lake: [2.37828, -73.30414, "Guayabero label"], airport: "VVC", runway: 1712, airports: 8, stations: 0, railKm: 0, routes: 28, spawnTol: 1, minRoadKm: 890, streets: 30 },
  { D: CONAR_TRUE_SIZE, slug: 'narino', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Nariño", spawn: "Pasto", spawnElev: 2527, flag: "/flags/americas/co-narino.png", registered: 1676, inside: 1621, farOutliers: 3, seats: 59, peak: [0.95568, -77.88673, 3573], lake: [1.52733, -76.93337, "Laguna label"], airport: "IPI", runway: 2500, airports: 5, stations: 0, railKm: 1, routes: 46, spawnTol: 1, minRoadKm: 755, streets: 30 },
  { D: CONSA_TRUE_SIZE, slug: 'norte-de-santander', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Norte de Santander", spawn: "Cúcuta", spawnElev: 320, flag: "/flags/americas/co-norte-de-santander.png", registered: 2078, inside: 2022, farOutliers: 0, seats: 38, peak: [7.37755, -72.84467, 3237], lake: [8.96761, -72.92693, "Catatumbo label"], airport: "CUC", runway: 2347, airports: 4, stations: 0, railKm: 5, routes: 57, spawnTol: 1, minRoadKm: 955, streets: 30 },
  { D: COPUT_TRUE_SIZE, slug: 'putumayo', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Putumayo", spawn: "Mocoa", spawnElev: 585, flag: "/flags/americas/co-putumayo.png", registered: 220, inside: 192, farOutliers: 0, seats: 7, peak: [1.12414, -77.01391, 1744], lake: [0.49363, -76.77611, "Guamez label"], airport: "PUU", runway: 1625, airports: 5, stations: 0, railKm: 0, routes: 11, spawnTol: 1, minRoadKm: 316, streets: 30 },
  { D: COQUI_TRUE_SIZE, slug: 'quindio', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Quindío", spawn: "Armenia", spawnElev: 1483, flag: "/flags/americas/co-quindio.png", registered: 149, inside: 131, farOutliers: 0, seats: 11, peak: [4.69782, -75.41237, 3212], lake: [4.62231, -75.85476, "La Vieja label"], airport: "AXM", runway: 2147, airports: 2, stations: 5, railKm: 44, routes: 57, spawnTol: 1, minRoadKm: 318, streets: 30 },
  { D: CORIS_TRUE_SIZE, slug: 'risaralda', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Risaralda", spawn: "Pereira", spawnElev: 1411, flag: "/flags/americas/co-risaralda.png", registered: 262, inside: 244, farOutliers: 0, seats: 12, peak: [4.79884, -75.4301, 3562], lake: [4.77397, -75.3938, "Laguna El Silencio label"], airport: "PEI", runway: 2020, airports: 2, stations: 4, railKm: 107, routes: 49, spawnTol: 1, minRoadKm: 408, streets: 30 },
  { D: COSAP_TRUE_SIZE, slug: 'san-andres-y-providencia', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "San Andrés y Providencia", spawn: "San Andrés", spawnElev: 5, flag: "/flags/americas/co-san-andres-y-providencia.png", registered: 35, inside: 20, farOutliers: 1, seats: 1, peak: [13.35, -81.37, 270], lake: [13.3433, -81.38602, "Represa de Agua Dulce label"], airport: "ADZ", runway: 2380, airports: 2, stations: 0, railKm: 0, routes: 1, spawnTol: 1, minRoadKm: 3, streets: 30 },
  { D: COSAN_TRUE_SIZE, slug: 'santander', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Santander", spawn: "Bucaramanga", spawnElev: 959, flag: "/flags/americas/co-santander.png", registered: 2154, inside: 2114, farOutliers: 2, seats: 85, peak: [6.99284, -72.72588, 3384], lake: [7.24004, -72.76309, "Laguna Negra label"], airport: "BGA", runway: 2250, airports: 8, stations: 8, railKm: 461, routes: 112, spawnTol: 1, minRoadKm: 1619, streets: 30 },
  { D: COSUC_TRUE_SIZE, slug: 'sucre', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Sucre", spawn: "Sincelejo", spawnElev: 213, flag: "/flags/americas/co-sucre.png", registered: 714, inside: 691, farOutliers: 3, seats: 25, peak: [9.2115, -75.1235, 205], lake: [8.81477, -74.70551, "Ciénega del Totumo label"], airport: "CZU", runway: 1503, airports: 6, stations: 0, railKm: 0, routes: 54, spawnTol: 1, minRoadKm: 662, streets: 30 },
  { D: COTOL_TRUE_SIZE, slug: 'tolima', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Tolima", spawn: "Ibagué", spawnElev: 1285, flag: "/flags/americas/co-tolima.png", registered: 1829, inside: 1779, farOutliers: 1, seats: 44, peak: [2.94116, -76.02912, 4016], lake: [4.22736, -75.52323, "Laguna del Corazón label"], airport: "IBE", runway: 1800, airports: 8, stations: 8, railKm: 290, routes: 89, spawnTol: 1, minRoadKm: 1250, streets: 30 },
  { D: COVAC_TRUE_SIZE, slug: 'valle-del-cauca', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Valle del Cauca", spawn: "Cali", spawnElev: 1018, flag: "/flags/americas/co-valle-del-cauca.png", registered: 1889, inside: 1807, farOutliers: 3, seats: 38, peak: [3.32713, -76.05754, 3213], lake: [3.9, -76.58, "Lake Calima label"], airport: "CLO", runway: 3000, airports: 8, stations: 8, railKm: 433, routes: 199, spawnTol: 1, minRoadKm: 2196, streets: 30 },
  { D: COVAU_TRUE_SIZE, slug: 'vaupes', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Vaupés", spawn: "Mitú", spawnElev: 183, flag: "/flags/americas/co-vaupes.png", registered: 65, inside: 50, farOutliers: 0, seats: 1, peak: [0.14067, -70.93539, 490], lake: [0.95919, -70.94025, "Vaupés label"], airport: "MVP", runway: 1795, airports: 8, stations: 0, railKm: 0, routes: 0, spawnTol: 1, minRoadKm: 0, streets: 30 },
  { D: COVID_TRUE_SIZE, slug: 'vichada', iso: 'CO', country: "Colombia", kind: "department", captype: "Department capital", name: "Vichada", spawn: "Puerto Carreño", spawnElev: 51, flag: "/flags/americas/co-vichada.png", registered: 238, inside: 214, farOutliers: 0, seats: 2, peak: [3.03032, -70.35634, 259], lake: [5.05928, -68.78963, "Pozo Azul label"], airport: "PCR", runway: 1800, airports: 8, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 464, streets: 30 },
  { D: ECAZU_TRUE_SIZE, slug: 'azuay', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Azuay", spawn: "Cuenca", spawnElev: 2560, flag: "/flags/americas/ec-azuay.png", registered: 942, inside: 912, farOutliers: 0, seats: 5, peak: [-2.73751, -79.26263, 3382], lake: [-3.05913, -79.23045, "Quimsacocha label"], airport: "CUE", runway: 1900, airports: 1, stations: 0, railKm: 2, routes: 78, spawnTol: 1, minRoadKm: 794, streets: 30 },
  { D: ECBOL_TRUE_SIZE, slug: 'bolivar-ecuador', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Bolívar", spawn: "Guaranda", spawnElev: 2668, flag: "/flags/americas/ec-bolivar.png", registered: 64, inside: 62, farOutliers: 0, seats: 4, peak: [-1.39238, -78.92541, 3339], lake: [-1.32285, -78.965, "Tomaloma label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 22, spawnTol: 1, minRoadKm: 289, streets: 30 },
  { D: ECCAR_TRUE_SIZE, slug: 'carchi', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Carchi", spawn: "Tulcán", spawnElev: 2958, flag: "/flags/americas/ec-carchi.png", registered: 374, inside: 336, farOutliers: 5, seats: 4, peak: [0.81695, -77.93725, 3567], lake: [0.58192, -77.79022, "Laguna El Salado label"], airport: "TUA", runway: 2460, airports: 1, stations: 0, railKm: 38, routes: 13, spawnTol: 1, minRoadKm: 209, streets: 30 },
  { D: ECCAN_TRUE_SIZE, slug: 'canar', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Cañar", spawn: "Azogues", spawnElev: 2518, flag: "/flags/americas/ec-canar.png", registered: 278, inside: 261, farOutliers: 0, seats: 4, peak: [-2.39481, -78.84182, 3386], lake: [-2.42468, -78.88876, "Laguna Yanacocha label"], airport: "SEIZ", runway: 1002, airports: 3, stations: 2, railKm: 90, routes: 31, spawnTol: 1, minRoadKm: 394, streets: 30 },
  { D: ECCHB_TRUE_SIZE, slug: 'chimborazo', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Chimborazo", spawn: "Riobamba", spawnElev: 2754, flag: "/flags/americas/ec-chimborazo.png", registered: 224, inside: 213, farOutliers: 2, seats: 9, peak: [-1.46908, -78.81595, 4701], lake: [-2.24557, -78.57601, "Laguna Mactayan label"], airport: "SERB", runway: 1600, airports: 2, stations: 5, railKm: 208, routes: 50, spawnTol: 1, minRoadKm: 572, streets: 30 },
  { D: ECCOT_TRUE_SIZE, slug: 'cotopaxi', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Cotopaxi", spawn: "Latacunga", spawnElev: 2750, flag: "/flags/americas/ec-cotopaxi.png", registered: 333, inside: 327, farOutliers: 0, seats: 5, peak: [-0.68056, -78.43777, 4423], lake: [-0.86, -78.9, "Quilotoa label"], airport: "LTX", runway: 3693, airports: 1, stations: 2, railKm: 64, routes: 67, spawnTol: 1, minRoadKm: 652, streets: 30 },
  { D: ECEOR_TRUE_SIZE, slug: 'el-oro', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "El Oro", spawn: "Machala", spawnElev: 6, flag: "/flags/americas/ec-el-oro.png", registered: 526, inside: 514, farOutliers: 0, seats: 11, peak: [-3.60767, -79.41435, 2861], lake: [-3.63396, -79.98615, "Represa Tahuin label"], airport: "ETR", runway: 2629, airports: 6, stations: 0, railKm: 0, routes: 87, spawnTol: 1, minRoadKm: 865, streets: 30 },
  { D: ECESM_TRUE_SIZE, slug: 'esmeraldas', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Esmeraldas", spawn: "Esmeraldas", spawnElev: 15, flag: "/flags/americas/ec-esmeraldas.png", registered: 863, inside: 801, farOutliers: 2, seats: 4, peak: [0.8, -78.95, 675], lake: [0.60901, -80.00743, "camaronera label"], airport: "ESM", runway: 2400, airports: 4, stations: 1, railKm: 42, routes: 22, spawnTol: 1, minRoadKm: 562, streets: 30 },
  { D: ECGAL_TRUE_SIZE, slug: 'galapagos', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Galápagos", spawn: "Puerto Baquerizo Moreno", spawnElev: 5, flag: "/flags/americas/ec-galapagos.png", registered: 51, inside: 49, farOutliers: 0, seats: 0, peak: [0.04227, -91.3337, 1280], lake: [-0.95249, -90.98484, "Poza de las Diablas label"], airport: "GPS", runway: 2401, airports: 3, stations: 0, railKm: 0, routes: 6, spawnTol: 1, minRoadKm: 76, streets: 30 },
  { D: ECGUA_TRUE_SIZE, slug: 'guayas', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Guayas", spawn: "Guayaquil", spawnElev: 4, flag: "/flags/americas/ec-guayas.png", registered: 1942, inside: 1633, farOutliers: 0, seats: 17, peak: [-1.74112, -79.7678, 214], lake: [-2.47658, -80.02759, "PSC7 label"], airport: "GYE", runway: 2790, airports: 8, stations: 4, railKm: 91, routes: 154, spawnTol: 1, minRoadKm: 1740, streets: 30 },
  { D: ECIMB_TRUE_SIZE, slug: 'imbabura', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Imbabura", spawn: "Ibarra", spawnElev: 2225, flag: "/flags/americas/ec-imbabura.png", registered: 304, inside: 282, farOutliers: 2, seats: 4, peak: [0.36048, -78.34873, 3708], lake: [0.20775, -78.22046, "Lago San Pablo label"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 103, routes: 61, spawnTol: 1, minRoadKm: 385, streets: 30 },
  { D: ECLOJ_TRUE_SIZE, slug: 'loja', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Loja", spawn: "Loja", spawnElev: 2060, flag: "/flags/americas/ec-loja.png", registered: 2314, inside: 2261, farOutliers: 0, seats: 7, peak: [-3.56758, -79.40212, 2840], lake: [-3.92264, -79.22239, "Lagunilla label"], airport: "MRR", runway: 1077, airports: 2, stations: 0, railKm: 0, routes: 120, spawnTol: 1, minRoadKm: 1507, streets: 30 },
  { D: ECLOR_TRUE_SIZE, slug: 'los-rios', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Los Ríos", spawn: "Babahoyo", spawnElev: 8, flag: "/flags/americas/ec-los-rios.png", registered: 279, inside: 259, farOutliers: 0, seats: 11, peak: [-1.349, -79.479, 90], lake: [-0.79334, -79.56183, "Embalse Daule Peripa label"], airport: "SEQE", runway: 1356, airports: 8, stations: 0, railKm: 0, routes: 91, spawnTol: 1, minRoadKm: 981, streets: 30 },
  { D: ECMAN_TRUE_SIZE, slug: 'manabi', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Manabí", spawn: "Portoviejo", spawnElev: 53, flag: "/flags/americas/ec-manabi.png", registered: 373, inside: 350, farOutliers: 0, seats: 15, peak: [-0.04334, -79.99463, 348], lake: [-0.80566, -79.70731, "Embalse Daule Peripa label"], airport: "MEC", runway: 2860, airports: 5, stations: 0, railKm: 0, routes: 108, spawnTol: 1, minRoadKm: 1778, streets: 30 },
  { D: ECMOS_TRUE_SIZE, slug: 'morona-santiago', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Morona Santiago", spawn: "Macas", spawnElev: 1030, flag: "/flags/americas/ec-morona-santiago.png", registered: 230, inside: 213, farOutliers: 0, seats: 8, peak: [-2.00494, -78.34168, 3960], lake: [-2.28296, -78.56996, "Laguna Cubillin label"], airport: "XMS", runway: 2500, airports: 8, stations: 0, railKm: 0, routes: 15, spawnTol: 1, minRoadKm: 643, streets: 30 },
  { D: ECNAP_TRUE_SIZE, slug: 'napo', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Napo", spawn: "Tena", spawnElev: 510, flag: "/flags/americas/ec-napo.png", registered: 74, inside: 67, farOutliers: 2, seats: 1, peak: [-0.4845, -78.14231, 4315], lake: [-0.54656, -78.20522, "Laguna de Micacocha label"], airport: "TNW", runway: 2500, airports: 2, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 304, streets: 30 },
  { D: ECORE_TRUE_SIZE, slug: 'orellana', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Orellana", spawn: "Puerto Francisco de Orellana", spawnElev: 254, flag: "/flags/americas/ec-orellana.png", registered: 81, inside: 71, farOutliers: 0, seats: 1, peak: [-0.2662, -76.81136, -1], lake: [-1.00059, -75.46294, "Laguna Jatuncocha label"], airport: "OCC", runway: 2060, airports: 5, stations: 0, railKm: 0, routes: 5, spawnTol: 1, minRoadKm: 138, streets: 30 },
  { D: ECPAS_TRUE_SIZE, slug: 'pastaza', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Pastaza", spawn: "Puyo", spawnElev: 924, flag: "/flags/americas/ec-pastaza.png", registered: 90, inside: 82, farOutliers: 2, seats: 3, peak: [-1.31283, -78.09264, 1350], lake: [-1.52688, -76.54537, "Laguna Huascayacu label"], airport: "PTZ", runway: 1540, airports: 8, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 180, streets: 30 },
  { D: ECPIC_TRUE_SIZE, slug: 'pichincha', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Pichincha", spawn: "Quito", spawnElev: 2850, flag: "/flags/americas/ec-pichincha.png", registered: 1037, inside: 986, farOutliers: 4, seats: 5, peak: [0.02516, -77.98896, 4342], lake: [0.13758, -78.26676, "Laguna Caricocha label"], airport: "UIO", runway: 4098, airports: 4, stations: 4, railKm: 213, routes: 178, spawnTol: 1, minRoadKm: 1460, streets: 30 },
  { D: ECSTE_TRUE_SIZE, slug: 'santa-elena', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Santa Elena", spawn: "Santa Elena", spawnElev: 18, flag: "/flags/americas/ec-santa-elena.png", registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [-2.07567, -80.56811, 90], lake: [-2.44477, -80.62022, "PSC55 label"], airport: "SNC", runway: 2630, airports: 4, stations: 0, railKm: 0, routes: 39, spawnTol: 1, minRoadKm: 378, streets: 30 },
  { D: ECSDT_TRUE_SIZE, slug: 'santo-domingo-de-los-tsachilas', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Santo Domingo de los Tsáchilas", spawn: "Santo Domingo de los Colorados", spawnElev: 625, flag: "/flags/americas/ec-santo-domingo-de-los-tsachilas.png", registered: 115, inside: 112, farOutliers: 0, seats: 1, peak: [-0.50897, -79.0741, 1755], lake: [0.00387, -79.39148, "Estanque Alto label"], airport: "SE11", runway: 1200, airports: 3, stations: 0, railKm: 0, routes: 42, spawnTol: 1, minRoadKm: 526, streets: 30 },
  { D: ECSUC_TRUE_SIZE, slug: 'sucumbios', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Sucumbíos", spawn: "Nueva Loja", spawnElev: 297, flag: "/flags/americas/ec-sucumbios.png", registered: 357, inside: 335, farOutliers: 0, seats: 3, peak: [0.55124, -77.58236, 2966], lake: [0.1, -76.2, "Cuyabeno Lakes label"], airport: "TPC", runway: 1570, airports: 5, stations: 0, railKm: 0, routes: 20, spawnTol: 1, minRoadKm: 514, streets: 30 },
  { D: ECTUN_TRUE_SIZE, slug: 'tungurahua', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Tungurahua", spawn: "Ambato", spawnElev: 2577, flag: "/flags/americas/ec-tungurahua.png", registered: 282, inside: 276, farOutliers: 0, seats: 7, peak: [-1.40781, -78.75089, 3764], lake: [-1.20508, -78.80709, "Chiquihurco label"], airport: "ATF", runway: 1925, airports: 2, stations: 4, railKm: 66, routes: 80, spawnTol: 1, minRoadKm: 466, streets: 30 },
  { D: ECZAM_TRUE_SIZE, slug: 'zamora-chinchipe', iso: 'EC', country: "Ecuador", kind: "province", captype: "Province capital", name: "Zamora Chinchipe", spawn: "Zamora", spawnElev: 970, flag: "/flags/americas/ec-zamora-chinchipe.png", registered: 309, inside: 293, farOutliers: 0, seats: 5, peak: [-4.71427, -79.3371, 2682], lake: [-4.17099, -79.10705, "Laguna de Los Compadres label"], airport: "SEBZ", runway: 1420, airports: 1, stations: 0, railKm: 0, routes: 26, spawnTol: 1, minRoadKm: 374, streets: 30 },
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
  ok(D.register.some((e) => e.type === captype) || slug === 'cundinamarca', `${slug} capital plotted (Cundinamarca capital Bogota is in Bogota D.C. register, honest)`);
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
  ok(D.rail.summary.passengerStations === (['antioquia','cesar','magdalena','pichincha'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
    iso === 'CO' ? '33 of 33 departments and capital district' : '24 of 24 provinces',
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

// Master World ENTER: Colombia 33/33 + Ecuador 24/24.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, total] of [['CO', 33], ['EC', 24]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === total, `${iso} ${total} regions in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn), `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === c.registerCount,
    `${iso} admin1 register counts reconcile with country total`);
}
const co = americas.countries.find((c) => c.iso2 === 'CO');
const ec = americas.countries.find((c) => c.iso2 === 'EC');
ok(co.admin1.find((a) => a.slug === 'bolivar').route === '/bolivar', 'CO Bolivar plain route');
ok(ec.admin1.find((a) => a.slug === 'bolivar').route === '/bolivar-ecuador',
  'EC Bolivar disambiguated route, no clash');
ok(co.admin1.find((a) => a.slug === 'bogota').registerCount === 403,
  'Bogota register count corrected (was Cundinamarca count)');
for (const [c, lat, lon, route] of [[co, 4.60971, -74.08175, '/bogota'],
  [co, 6.245, -75.57151, '/antioquia'], [co, 10.39817, -75.49328, '/bolivar'],
  [co, -2.0, -71.5, '/amazonas'], [co, 12.57858, -81.69973, '/san-andres-y-providencia'],
  [co, 11.54444, -72.90722, '/la-guajira'], [co, 1.21456, -77.27846, '/narino'],
  [ec, -0.22985, -78.52495, '/pichincha'], [ec, -2.0, -79.6, '/guayas'],
  [ec, -0.64, -90.35, '/galapagos'], [ec, -0.9961, -77.81315, '/napo'],
  [ec, -1.24908, -78.61675, '/tungurahua'], [ec, -1.59106, -78.99903, '/bolivar-ecuador'],
  [ec, -2.8953, -78.9963, '/azuay']])
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug, route] of [['Colombia', 'co-amazonas', '/amazonas'],
  ['Bogota', 'co-bogota', '/bogota'], ['Medellin', 'co-antioquia', '/antioquia'],
  ['Cartagena', 'co-bolivar', '/bolivar'], ['Leticia', 'co-amazonas', '/amazonas'],
  ['Ecuador', 'ec-azuay', '/azuay'], ['Quito', 'ec-pichincha', '/pichincha'],
  ['Guayaquil', 'ec-guayas', '/guayas'], ['Galapagos', 'ec-galapagos', '/galapagos'],
  ['Cuenca', 'ec-azuay', '/azuay'], ['Tena', 'ec-napo', '/napo'],
  ['Ambato', 'ec-tungurahua', '/tungurahua']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12]]) {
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

console.log(`colombia-ecuador-true-size: ${checks} checks pass`);
