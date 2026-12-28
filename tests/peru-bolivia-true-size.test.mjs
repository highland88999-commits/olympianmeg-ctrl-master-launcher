// tests/peru-bolivia-true-size.test.mjs — Master World
// Peru 25 regions (24 departments + Callao) + Lima Province
// capital province + Bolivia all-9 departments (Dec 27 2026):
// every region true-size Layers 0-10 + Airports + register,
// same stack as Canada provinces / USA states / Mexico /
// Central America / Colombia / Ecuador; data sources honest
// (GeoNames register ALL places plotted, OpenStreetMap
// roads/rail/peaks/water, OurAirports + OSM runway geometry);
// ENTER from Master World Peru/Bolivia; prior countries
// unbroken. Operating rail labelled only where it exists
// (Lima Metro/Ferrocarril Central/Southern/Tacna-Arica/
// Huancayo-Huancavelica/Bolivia FCA-FCO), no modelled trains.
// Flags all 35 verified in Master World. Route clashes:
// /amazonas-peru, /la-libertad-peru, /la-paz-bolivia.
// Lima Province register is Lima itself (1 place); americas
// count was Lima region duplicated, corrected.
import assert from 'node:assert';
import fs from 'node:fs';
import { PEAMA_TRUE_SIZE } from '../lib/amazonas-peru/true-size.js';
import { PEANC_TRUE_SIZE } from '../lib/ancash/true-size.js';
import { PEAPU_TRUE_SIZE } from '../lib/apurimac/true-size.js';
import { PEARE_TRUE_SIZE } from '../lib/arequipa/true-size.js';
import { PEAYA_TRUE_SIZE } from '../lib/ayacucho/true-size.js';
import { PECAJ_TRUE_SIZE } from '../lib/cajamarca/true-size.js';
import { PECAL_TRUE_SIZE } from '../lib/callao/true-size.js';
import { PECUS_TRUE_SIZE } from '../lib/cusco/true-size.js';
import { PEHUV_TRUE_SIZE } from '../lib/huancavelica/true-size.js';
import { PEHUC_TRUE_SIZE } from '../lib/huanuco/true-size.js';
import { PEICA_TRUE_SIZE } from '../lib/ica/true-size.js';
import { PEJUN_TRUE_SIZE } from '../lib/junin/true-size.js';
import { PELAL_TRUE_SIZE } from '../lib/la-libertad-peru/true-size.js';
import { PELAM_TRUE_SIZE } from '../lib/lambayeque/true-size.js';
import { PELIM_TRUE_SIZE } from '../lib/lima/true-size.js';
import { PELIP_TRUE_SIZE } from '../lib/lima-province/true-size.js';
import { PELOR_TRUE_SIZE } from '../lib/loreto/true-size.js';
import { PEMDD_TRUE_SIZE } from '../lib/madre-de-dios/true-size.js';
import { PEMOQ_TRUE_SIZE } from '../lib/moquegua/true-size.js';
import { PEPAS_TRUE_SIZE } from '../lib/pasco/true-size.js';
import { PEPIU_TRUE_SIZE } from '../lib/piura/true-size.js';
import { PEPUN_TRUE_SIZE } from '../lib/puno/true-size.js';
import { PESAM_TRUE_SIZE } from '../lib/san-martin/true-size.js';
import { PETAC_TRUE_SIZE } from '../lib/tacna/true-size.js';
import { PETUM_TRUE_SIZE } from '../lib/tumbes/true-size.js';
import { PEUCA_TRUE_SIZE } from '../lib/ucayali/true-size.js';
import { BOH_TRUE_SIZE } from '../lib/chuquisaca/true-size.js';
import { BOC_TRUE_SIZE } from '../lib/cochabamba/true-size.js';
import { BOB_TRUE_SIZE } from '../lib/el-beni/true-size.js';
import { BOL_TRUE_SIZE } from '../lib/la-paz-bolivia/true-size.js';
import { BOO_TRUE_SIZE } from '../lib/oruro/true-size.js';
import { BON_TRUE_SIZE } from '../lib/pando/true-size.js';
import { BOP_TRUE_SIZE } from '../lib/potosi/true-size.js';
import { BOS_TRUE_SIZE } from '../lib/santa-cruz/true-size.js';
import { BOT_TRUE_SIZE } from '../lib/tarija/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: PEAMA_TRUE_SIZE, slug: 'amazonas-peru', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Amazonas", spawn: "Chachapoyas", spawnElev: 2335, flag: "/flags/americas/pe-amazonas.png", registered: 796, inside: 786, farOutliers: 0, seats: 0, peak: [-6.85175, -77.87957, 3247], lake: [-6.3407, -77.45141, "Laguna de Humanpata label"], airport: "CHH", runway: 1980, airports: 5, stations: 0, railKm: 0, routes: 35, spawnTol: 1, minRoadKm: 1300, streets: 30 },
  { D: PEANC_TRUE_SIZE, slug: 'ancash', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Áncash", spawn: "Huaraz", spawnElev: 3052, flag: "/flags/americas/pe-ancash.png", registered: 2988, inside: 2889, farOutliers: 0, seats: 0, peak: [-9.10173, -77.62122, 5076], lake: [-9.78266, -77.20224, "Laguna Yanacocha label"], airport: "CHM", runway: 1800, airports: 2, stations: 0, railKm: 34, routes: 150, spawnTol: 1, minRoadKm: 3118, streets: 30 },
  { D: PEAPU_TRUE_SIZE, slug: 'apurimac', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Apurímac", spawn: "Abancay", spawnElev: 2377, flag: "/flags/americas/pe-apurimac.png", registered: 1472, inside: 1447, farOutliers: 0, seats: 0, peak: [-13.44807, -72.99659, 3926], lake: [-13.611, -73.31242, "Laguna Pacucha label"], airport: "ANS", runway: 2500, airports: 3, stations: 0, railKm: 0, routes: 46, spawnTol: 1, minRoadKm: 2200, streets: 30 },
  { D: PEARE_TRUE_SIZE, slug: 'arequipa', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Arequipa", spawn: "Arequipa", spawnElev: 2335, flag: "/flags/americas/pe-arequipa.png", registered: 3284, inside: 3206, farOutliers: 0, seats: 0, peak: [-15.54643, -72.6618, 4819], lake: [-16.36198, -71.87472, "Reservorio label"], airport: "AQP", runway: 2980, airports: 8, stations: 7, railKm: 487, routes: 201, spawnTol: 1, minRoadKm: 4270, streets: 30 },
  { D: PEAYA_TRUE_SIZE, slug: 'ayacucho', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Ayacucho", spawn: "Ayacucho", spawnElev: 2761, flag: "/flags/americas/pe-ayacucho.png", registered: 3868, inside: 3787, farOutliers: 0, seats: 1, peak: [-13.92032, -74.01916, 4149], lake: [-13.37396, -74.58727, "Laguna Yanacocha label"], airport: "AYP", runway: 2800, airports: 5, stations: 0, railKm: 0, routes: 58, spawnTol: 1, minRoadKm: 3226, streets: 30 },
  { D: PECAJ_TRUE_SIZE, slug: 'cajamarca', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Cajamarca", spawn: "Cajamarca", spawnElev: 2720, flag: "/flags/americas/pe-cajamarca.png", registered: 3303, inside: 3251, farOutliers: 0, seats: 3, peak: [-6.37376, -79.23715, 3075], lake: [-6.96045, -78.43958, "Laguna Mamacocha label"], airport: "CJA", runway: 2500, airports: 2, stations: 0, railKm: 0, routes: 56, spawnTol: 1, minRoadKm: 2264, streets: 30 },
  { D: PECAL_TRUE_SIZE, slug: 'callao', iso: 'PE', country: "Peru", kind: "constitutional province", captype: "Constitutional province capital", name: "Callao", spawn: "Callao", spawnElev: 5, flag: "/flags/americas/pe-callao.png", registered: 42, inside: 8, farOutliers: 0, seats: 0, peak: [-12.07505, -77.2469, 229], lake: [-12.00162, -77.08452, "Callao reservoir label (no named lake in OSM extract, honest)"], airport: "LIM", runway: 3507, airports: 1, stations: 2, railKm: 14, routes: 28, spawnTol: 234, minRoadKm: 78, streets: 30 },
  { D: PECUS_TRUE_SIZE, slug: 'cusco', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Cusco", spawn: "Cusco", spawnElev: 3399, flag: "/flags/americas/pe-cusco.png", registered: 2433, inside: 2332, farOutliers: 0, seats: 1, peak: [-13.78907, -71.2299, 4788], lake: [-13.63191, -72.09178, "Laguna Asnacocha label"], airport: "CUZ", runway: 3397, airports: 7, stations: 7, railKm: 329, routes: 175, spawnTol: 1, minRoadKm: 5553, streets: 30 },
  { D: PEHUV_TRUE_SIZE, slug: 'huancavelica', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Huancavelica", spawn: "Huancavelica", spawnElev: 3676, flag: "/flags/americas/pe-huancavelica.png", registered: 2768, inside: 2724, farOutliers: 0, seats: 1, peak: [-12.6, -75.3, 3996], lake: [-13.22319, -75.20495, "Laguna Parinacocha label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 151, routes: 67, spawnTol: 1, minRoadKm: 2537, streets: 30 },
  { D: PEHUC_TRUE_SIZE, slug: 'huanuco', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Huánuco", spawn: "Huánuco", spawnElev: 1898, flag: "/flags/americas/pe-huanuco.png", registered: 2532, inside: 2386, farOutliers: 0, seats: 1, peak: [-10.26862, -76.90556, 4976], lake: [-9.80958, -76.38037, "Laguna Huascacocha label"], airport: "HUU", runway: 2500, airports: 3, stations: 1, railKm: 0, routes: 40, spawnTol: 1, minRoadKm: 1641, streets: 30 },
  { D: PEICA_TRUE_SIZE, slug: 'ica', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Ica", spawn: "Ica", spawnElev: 406, flag: "/flags/americas/pe-ica.png", registered: 1185, inside: 1143, farOutliers: 0, seats: 0, peak: [-14.86749, -74.83286, 1560], lake: [-13.99372, -76.25342, "Supay label"], airport: "PIO", runway: 3020, airports: 4, stations: 0, railKm: 0, routes: 76, spawnTol: 1, minRoadKm: 1436, streets: 30 },
  { D: PEJUN_TRUE_SIZE, slug: 'junin', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Junín", spawn: "Huancayo", spawnElev: 3259, flag: "/flags/americas/pe-junin.png", registered: 2854, inside: 2829, farOutliers: 0, seats: 0, peak: [-11.99285, -75.99331, 4312], lake: [-11.02, -76.12, "Lake Junin label"], airport: "JAU", runway: 2810, airports: 3, stations: 8, railKm: 481, routes: 90, spawnTol: 1, minRoadKm: 2387, streets: 30 },
  { D: PELAL_TRUE_SIZE, slug: 'la-libertad-peru', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "La Libertad", spawn: "Trujillo", spawnElev: 34, flag: "/flags/americas/pe-la-libertad.png", registered: 1347, inside: 1284, farOutliers: 0, seats: 0, peak: [-8.0, -77.8, 3082], lake: [-7.71599, -77.72008, "Laguna Negra label"], airport: "TRU", runway: 3024, airports: 8, stations: 1, railKm: 0, routes: 166, spawnTol: 1, minRoadKm: 2763, streets: 30 },
  { D: PELAM_TRUE_SIZE, slug: 'lambayeque', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Lambayeque", spawn: "Chiclayo", spawnElev: 27, flag: "/flags/americas/pe-lambayeque.png", registered: 1224, inside: 1199, farOutliers: 0, seats: 0, peak: [-6.51245, -79.46608, 1042], lake: [-6.24819, -80.4705, "Laguna La Niña label"], airport: "CIX", runway: 2519, airports: 1, stations: 1, railKm: 0, routes: 107, spawnTol: 1, minRoadKm: 1369, streets: 30 },
  { D: PELIM_TRUE_SIZE, slug: 'lima', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Lima", spawn: "Huacho", spawnElev: 30, flag: "/flags/americas/pe-lima.png", registered: 3435, inside: 2914, farOutliers: 0, seats: 0, peak: [-12.25917, -75.95897, 4423], lake: [-10.72029, -76.6528, "Suerococha label"], airport: "PE-0029", runway: 514, airports: 3, stations: 2, railKm: 126, routes: 121, spawnTol: 1, minRoadKm: 3099, streets: 30 },
  { D: PELIP_TRUE_SIZE, slug: 'lima-province', iso: 'PE', country: "Peru", kind: "capital province", captype: "Capital province capital", name: "Lima Province", spawn: "Lima", spawnElev: 154, flag: "/flags/americas/pe-lima-province.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-11.69705, -77.0086, 990], lake: [-12.07106, -77.03596, "Arco Iris label"], airport: "SPLP", runway: 2444, airports: 3, stations: 1, railKm: 178, routes: 473, spawnTol: 1, minRoadKm: 2378, streets: 30 },
  { D: PELOR_TRUE_SIZE, slug: 'loreto', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Loreto", spawn: "Iquitos", spawnElev: 106, flag: "/flags/americas/pe-loreto.png", registered: 1378, inside: 1347, farOutliers: 0, seats: 1, peak: [-3.93027, -73.41831, 225], lake: [-5.53241, -76.31761, "Laguna Limón label"], airport: "IQT", runway: 2500, airports: 8, stations: 0, railKm: 0, routes: 27, spawnTol: 1, minRoadKm: 393, streets: 30 },
  { D: PEMDD_TRUE_SIZE, slug: 'madre-de-dios', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Madre de Dios", spawn: "Puerto Maldonado", spawnElev: 183, flag: "/flags/americas/pe-madre-de-dios.png", registered: 739, inside: 644, farOutliers: 0, seats: 0, peak: [-12.8043, -69.21008, 300], lake: [-12.45793, -68.80743, "Lago Valencia label"], airport: "PEM", runway: 3500, airports: 6, stations: 0, railKm: 0, routes: 22, spawnTol: 1, minRoadKm: 640, streets: 30 },
  { D: PEMOQ_TRUE_SIZE, slug: 'moquegua', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Moquegua", spawn: "Moquegua", spawnElev: 1410, flag: "/flags/americas/pe-moquegua.png", registered: 642, inside: 610, farOutliers: 0, seats: 0, peak: [-16.34885, -70.90203, 4254], lake: [-16.38434, -70.4054, "Laguna Jucumarini label"], airport: "ILQ", runway: 2500, airports: 4, stations: 2, railKm: 292, routes: 58, spawnTol: 1, minRoadKm: 1255, streets: 30 },
  { D: PEPAS_TRUE_SIZE, slug: 'pasco', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Pasco", spawn: "Cerro de Pasco", spawnElev: 4330, flag: "/flags/americas/pe-pasco.png", registered: 666, inside: 631, farOutliers: 0, seats: 1, peak: [-10.53056, -75.93235, 4291], lake: [-10.80466, -76.46107, "Laguna Quiulacocha label"], airport: "SPVI", runway: 1848, airports: 3, stations: 4, railKm: 67, routes: 23, spawnTol: 1, minRoadKm: 1067, streets: 30 },
  { D: PEPIU_TRUE_SIZE, slug: 'piura', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Piura", spawn: "Piura", spawnElev: 29, flag: "/flags/americas/pe-piura.png", registered: 2466, inside: 2413, farOutliers: 0, seats: 0, peak: [-5.3067, -79.5633, 2701], lake: [-5.73143, -80.62582, "Laguna La Niña label"], airport: "PIU", runway: 2500, airports: 6, stations: 0, railKm: 0, routes: 119, spawnTol: 1, minRoadKm: 2792, streets: 30 },
  { D: PEPUN_TRUE_SIZE, slug: 'puno', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Puno", spawn: "Puno", spawnElev: 3827, flag: "/flags/americas/pe-puno.png", registered: 5077, inside: 4898, farOutliers: 0, seats: 2, peak: [-14.61324, -69.37994, 4389], lake: [-15.75, -69.35, "Lake Titicaca label"], airport: "JUL", runway: 4200, airports: 3, stations: 4, railKm: 334, routes: 121, spawnTol: 1, minRoadKm: 3838, streets: 30 },
  { D: PESAM_TRUE_SIZE, slug: 'san-martin', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "San Martín", spawn: "Moyobamba", spawnElev: 860, flag: "/flags/americas/pe-san-martin.png", registered: 930, inside: 920, farOutliers: 0, seats: 0, peak: [-6.9528, -77.74368, 3196], lake: [-7.18569, -77.65353, "Laguna Brava label"], airport: "TPP", runway: 2600, airports: 8, stations: 0, railKm: 0, routes: 55, spawnTol: 1, minRoadKm: 1414, streets: 30 },
  { D: PETAC_TRUE_SIZE, slug: 'tacna', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Tacna", spawn: "Tacna", spawnElev: 562, flag: "/flags/americas/pe-tacna.png", registered: 702, inside: 642, farOutliers: 0, seats: 0, peak: [-17.55618, -69.87081, 4268], lake: [-17.45363, -70.78955, "Embalse Quebrada Honda label"], airport: "TCQ", runway: 2500, airports: 2, stations: 1, railKm: 59, routes: 67, spawnTol: 1, minRoadKm: 1310, streets: 30 },
  { D: PETUM_TRUE_SIZE, slug: 'tumbes', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Tumbes", spawn: "Tumbes", spawnElev: 25, flag: "/flags/americas/pe-tumbes.png", registered: 360, inside: 309, farOutliers: 0, seats: 0, peak: [-3.96774, -80.60709, 675], lake: [-3.50592, -80.39258, "Tumbes reservoir label (no named lake in OSM extract, honest)"], airport: "TBP", runway: 2500, airports: 2, stations: 0, railKm: 0, routes: 16, spawnTol: 1, minRoadKm: 320, streets: 30 },
  { D: PEUCA_TRUE_SIZE, slug: 'ucayali', iso: 'PE', country: "Peru", kind: "region", captype: "Region capital", name: "Ucayali", spawn: "Pucallpa", spawnElev: 154, flag: "/flags/americas/pe-ucayali.png", registered: 1001, inside: 980, farOutliers: 0, seats: 0, peak: [-7.96304, -73.78225, 525], lake: [-8.32041, -74.58617, "Laguna de Yarinacocha label"], airport: "PCL", runway: 2800, airports: 8, stations: 0, railKm: 0, routes: 32, spawnTol: 1, minRoadKm: 673, streets: 30 },
  { D: BOH_TRUE_SIZE, slug: 'chuquisaca', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Chuquisaca", spawn: "Sucre", spawnElev: 2810, flag: "/flags/americas/bo-chuquisaca.png", registered: 1978, inside: 1926, farOutliers: 1, seats: 0, peak: [-19.54137, -64.65968, 3210], lake: [-19.26401, -65.13443, "Embalse label"], airport: "SRE", runway: 3600, airports: 8, stations: 1, railKm: 258, routes: 66, spawnTol: 1, minRoadKm: 1811, streets: 30 },
  { D: BOC_TRUE_SIZE, slug: 'cochabamba', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Cochabamba", spawn: "Cochabamba", spawnElev: 2558, flag: "/flags/americas/bo-cochabamba.png", registered: 2174, inside: 2093, farOutliers: 1, seats: 1, peak: [-17.2134, -66.39928, 3795], lake: [-17.08864, -66.47038, "Laguna label"], airport: "CBB", runway: 3798, airports: 4, stations: 8, railKm: 360, routes: 308, spawnTol: 1, minRoadKm: 3307, streets: 30 },
  { D: BOB_TRUE_SIZE, slug: 'el-beni', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "El Beni", spawn: "Trinidad", spawnElev: 130, flag: "/flags/americas/bo-el-beni.png", registered: 1521, inside: 1449, farOutliers: 2, seats: 0, peak: [-15.08683, -64.89076, 300], lake: [-12.87737, -65.75613, "Laguna Florida label"], airport: "TDD", runway: 2400, airports: 8, stations: 0, railKm: 4, routes: 65, spawnTol: 1, minRoadKm: 2428, streets: 30 },
  { D: BOL_TRUE_SIZE, slug: 'la-paz-bolivia', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "La Paz", spawn: "La Paz", spawnElev: 3640, flag: "/flags/americas/bo-la-paz.png", registered: 6958, inside: 6851, farOutliers: 1, seats: 2, peak: [-16.655, -67.78366, 4846], lake: [-16.2, -68.8, "Lake Titicaca label"], airport: "LPB", runway: 4000, airports: 5, stations: 4, railKm: 556, routes: 238, spawnTol: 1, minRoadKm: 3881, streets: 30 },
  { D: BOO_TRUE_SIZE, slug: 'oruro', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Oruro", spawn: "Oruro", spawnElev: 3735, flag: "/flags/americas/bo-oruro.png", registered: 1466, inside: 1425, farOutliers: 3, seats: 3, peak: [-18.10811, -68.88304, 4906], lake: [-19.2, -68.1, "Salar de Coipasa label"], airport: "ORU", runway: 2461, airports: 1, stations: 3, railKm: 399, routes: 86, spawnTol: 1, minRoadKm: 1946, streets: 30 },
  { D: BON_TRUE_SIZE, slug: 'pando', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Pando", spawn: "Cobija", spawnElev: 235, flag: "/flags/americas/bo-pando.png", registered: 2174, inside: 2093, farOutliers: 0, seats: 0, peak: [-11.2, -68.6, 300], lake: [-11.11775, -66.58877, "Laguna Mentiroso label"], airport: "CIJ", runway: 2000, airports: 5, stations: 0, railKm: 27, routes: 20, spawnTol: 1, minRoadKm: 731, streets: 30 },
  { D: BOP_TRUE_SIZE, slug: 'potosi', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Potosí", spawn: "Potosí", spawnElev: 4090, flag: "/flags/americas/bo-potosi.png", registered: 3210, inside: 3140, farOutliers: 3, seats: 0, peak: [-22.26437, -67.18692, 4506], lake: [-20.13, -67.49, "Salar de Uyuni label"], airport: "UYU", runway: 4000, airports: 6, stations: 7, railKm: 1066, routes: 130, spawnTol: 1, minRoadKm: 3405, streets: 30 },
  { D: BOS_TRUE_SIZE, slug: 'santa-cruz', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Santa Cruz", spawn: "Santa Cruz de la Sierra", spawnElev: 416, flag: "/flags/americas/bo-santa-cruz.png", registered: 5094, inside: 4978, farOutliers: 3, seats: 0, peak: [-18.29454, -63.51472, 1425], lake: [-17.85737, -63.97739, "Embalse label"], airport: "VVI", runway: 3500, airports: 8, stations: 7, railKm: 1353, routes: 236, spawnTol: 1, minRoadKm: 5933, streets: 30 },
  { D: BOT_TRUE_SIZE, slug: 'tarija', iso: 'BO', country: "Bolivia", kind: "department", captype: "Department capital", name: "Tarija", spawn: "Tarija", spawnElev: 1860, flag: "/flags/americas/bo-tarija.png", registered: 1229, inside: 1122, farOutliers: 0, seats: 1, peak: [-22.08191, -65.05293, 3337], lake: [-21.4346, -64.60286, "Embalse label"], airport: "TJA", runway: 3050, airports: 8, stations: 2, railKm: 138, routes: 79, spawnTol: 1, minRoadKm: 1314, streets: 30 },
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
  ok(D.rail.summary.passengerStations === (['lima-province','callao','lima','junin','pasco','huancavelica','arequipa','puno','cusco','tacna','la-paz-bolivia','oruro','potosi','cochabamba','santa-cruz','tarija'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
    iso === 'PE' ? '25 of 25 regions plus Lima Province capital province' : '9 of 9 departments',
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

// Master World ENTER: Peru 25 regions + Lima Province (26) + Bolivia 9/9.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
for (const [iso, total] of [['PE', 26], ['BO', 9]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === total, `${iso} ${total} regions in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn), `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === c.registerCount,
    `${iso} admin1 register counts reconcile with country total`);
}
const pe = americas.countries.find((c) => c.iso2 === 'PE');
const bo = americas.countries.find((c) => c.iso2 === 'BO');
ok(pe.admin1.find((a) => a.slug === 'amazonas').route === '/amazonas-peru', 'PE Amazonas disambiguated');
ok(pe.admin1.find((a) => a.slug === 'la-libertad').route === '/la-libertad-peru', 'PE La Libertad disambiguated');
ok(bo.admin1.find((a) => a.slug === 'la-paz').route === '/la-paz-bolivia', 'BO La Paz disambiguated');
ok(pe.admin1.find((a) => a.slug === 'lima-province').registerCount === 1,
  'Lima Province register corrected (was Lima region count duplicated)');
ok(pe.admin1.find((a) => a.slug === 'lima').spawn === 'Huacho', 'Lima region capital Huacho honest');
ok(bo.admin1.find((a) => a.slug === 'chuquisaca').spawn === 'Sucre', 'Sucre constitutional capital');
for (const [c, lat, lon, route] of [[pe, -12.04318, -77.02824, '/lima-province'],
  [pe, -12.05162, -77.13452, '/callao'], [pe, -11.11718, -77.60584, '/lima'],
  [pe, -13.53188, -71.96701, '/cusco'], [pe, -3.74814, -73.2529, '/loreto'],
  [pe, -15.84003, -70.02198, '/puno'], [pe, -8.11599, -79.02998, '/la-libertad-peru'],
  [pe, -6.23169, -77.86903, '/amazonas-peru'], [pe, -16.39899, -71.53747, '/arequipa'],
  [bo, -16.5, -68.15, '/la-paz-bolivia'], [bo, -19.03332, -65.26274, '/chuquisaca'],
  [bo, -17.78629, -63.18117, '/santa-cruz'], [bo, -11.02671, -68.76918, '/pando'],
  [bo, -19.58361, -65.75306, '/potosi']])
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug, route] of [['Peru', 'pe-amazonas', '/amazonas-peru'],
  ['Lima', 'pe-lima', '/lima'], ['Cusco', 'pe-cusco', '/cusco'],
  ['Iquitos', 'pe-loreto', '/loreto'], ['Trujillo', 'pe-la-libertad', '/la-libertad-peru'],
  ['Arequipa', 'pe-arequipa', '/arequipa'], ['Callao', 'pe-callao', '/callao'],
  ['Bolivia', 'bo-chuquisaca', '/chuquisaca'], ['Sucre', 'bo-chuquisaca', '/chuquisaca'],
  ['Santa Cruz', 'bo-santa-cruz', '/santa-cruz'], ['Cobija', 'bo-pando', '/pando'],
  ['Potosi', 'bo-potosi', '/potosi']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24]]) {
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

console.log(`peru-bolivia-true-size: ${checks} checks pass`);
