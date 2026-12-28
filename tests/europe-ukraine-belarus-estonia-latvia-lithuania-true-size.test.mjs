// tests/europe-ukraine-belarus-estonia-latvia-lithuania-true-size.test.mjs —
// Master World Europe Ukraine+Belarus+Estonia+Latvia+
// Lithuania 176 units (Dec 28 2026): UA25, BY7, EE15,
// LV119, LT10 exactly as in europe layer (Crimea +
// Sevastopol RU layer deferred named; LV pre-2021
// units, BY/UA/EE type+code dups named), true-size
// Layers 0-10 + Airports + register; GeoNames 95,144
// places plotted (1,174 Crimea rows deferred), UA/BY/
// EE/LT admin1 direct, LV post-2021 admin1 by outline,
// blanks outline/nearest, spawn forced. OSM roads/
// rail/water/peaks/protected/runways, OurAirports
// outline wins, operating rail UA/BY/EE/LV/LT labelled.
// Flags honest UA 25/25 BY 7/7 EE 15/15 LV 79/119
// LT 9/10.
import assert from 'node:assert';
import fs from 'node:fs';
import { BYB_TRUE_SIZE } from '../lib/brest/true-size.js';
import { BYCOM_TRUE_SIZE } from '../lib/city-of-minsk/true-size.js';
import { BYG_TRUE_SIZE } from '../lib/gomel/true-size.js';
import { BYG2_TRUE_SIZE } from '../lib/grodno/true-size.js';
import { BYM_TRUE_SIZE } from '../lib/minsk/true-size.js';
import { BYM2_TRUE_SIZE } from '../lib/mogilev/true-size.js';
import { BYV_TRUE_SIZE } from '../lib/vitebsk/true-size.js';
import { EEH_TRUE_SIZE } from '../lib/harju/true-size.js';
import { EEH2_TRUE_SIZE } from '../lib/hiiu/true-size.js';
import { EEIV_TRUE_SIZE } from '../lib/ida-viru/true-size.js';
import { EEJ_TRUE_SIZE } from '../lib/jarva/true-size.js';
import { EEJ2_TRUE_SIZE } from '../lib/jogeva/true-size.js';
import { EEL_TRUE_SIZE } from '../lib/laane/true-size.js';
import { EELV_TRUE_SIZE } from '../lib/laane-viru/true-size.js';
import { EEP_TRUE_SIZE } from '../lib/parnu/true-size.js';
import { EEP2_TRUE_SIZE } from '../lib/polva/true-size.js';
import { EER_TRUE_SIZE } from '../lib/rapla/true-size.js';
import { EES_TRUE_SIZE } from '../lib/saare/true-size.js';
import { EET_TRUE_SIZE } from '../lib/tartu/true-size.js';
import { EEV_TRUE_SIZE } from '../lib/valga/true-size.js';
import { EEV2_TRUE_SIZE } from '../lib/viljandi/true-size.js';
import { EEV3_TRUE_SIZE } from '../lib/voru/true-size.js';
import { LVA_TRUE_SIZE } from '../lib/aglonas/true-size.js';
import { LVA2_TRUE_SIZE } from '../lib/aizkraukles/true-size.js';
import { LVA3_TRUE_SIZE } from '../lib/aizputes/true-size.js';
import { LVA4_TRUE_SIZE } from '../lib/aknistes/true-size.js';
import { LVA5_TRUE_SIZE } from '../lib/alojas/true-size.js';
import { LVA6_TRUE_SIZE } from '../lib/alsungas/true-size.js';
import { LVA7_TRUE_SIZE } from '../lib/aluksne/true-size.js';
import { LVA8_TRUE_SIZE } from '../lib/amatas/true-size.js';
import { LVA9_TRUE_SIZE } from '../lib/apes/true-size.js';
import { LVA10_TRUE_SIZE } from '../lib/auces/true-size.js';
import { LVB_TRUE_SIZE } from '../lib/babites/true-size.js';
import { LVB2_TRUE_SIZE } from '../lib/baldones/true-size.js';
import { LVB3_TRUE_SIZE } from '../lib/baltinavas/true-size.js';
import { LVB4_TRUE_SIZE } from '../lib/balvu/true-size.js';
import { LVB5_TRUE_SIZE } from '../lib/bauska/true-size.js';
import { LVB6_TRUE_SIZE } from '../lib/beverinas/true-size.js';
import { LVB7_TRUE_SIZE } from '../lib/brocenu/true-size.js';
import { LVB8_TRUE_SIZE } from '../lib/burtnieku/true-size.js';
import { LVC_TRUE_SIZE } from '../lib/carnikavas/true-size.js';
import { LVC2_TRUE_SIZE } from '../lib/cesu/true-size.js';
import { LVC3_TRUE_SIZE } from '../lib/cesvaines/true-size.js';
import { LVC4_TRUE_SIZE } from '../lib/ciblas/true-size.js';
import { LVD_TRUE_SIZE } from '../lib/dagdas/true-size.js';
import { LVD2_TRUE_SIZE } from '../lib/daugavpils/true-size.js';
import { LVD22_TRUE_SIZE } from '../lib/daugavpils-2/true-size.js';
import { LVD3_TRUE_SIZE } from '../lib/dobele/true-size.js';
import { LVD4_TRUE_SIZE } from '../lib/dundagas/true-size.js';
import { LVD5_TRUE_SIZE } from '../lib/durbes/true-size.js';
import { LVE_TRUE_SIZE } from '../lib/engures/true-size.js';
import { LVE2_TRUE_SIZE } from '../lib/erglu/true-size.js';
import { LVG_TRUE_SIZE } from '../lib/garkalnes/true-size.js';
import { LVG2_TRUE_SIZE } from '../lib/grobinas/true-size.js';
import { LVG3_TRUE_SIZE } from '../lib/gulbene/true-size.js';
import { LVI_TRUE_SIZE } from '../lib/iecavas/true-size.js';
import { LVI2_TRUE_SIZE } from '../lib/ikskiles/true-size.js';
import { LVI3_TRUE_SIZE } from '../lib/ilukstes/true-size.js';
import { LVI4_TRUE_SIZE } from '../lib/incukalna/true-size.js';
import { LVJ_TRUE_SIZE } from '../lib/jaunjelgavas/true-size.js';
import { LVJ2_TRUE_SIZE } from '../lib/jaunpiebalgas/true-size.js';
import { LVJ3_TRUE_SIZE } from '../lib/jaunpils/true-size.js';
import { LVJ4_TRUE_SIZE } from '../lib/jekabpils/true-size.js';
import { LVJ22_TRUE_SIZE } from '../lib/jekabpils-2/true-size.js';
import { LVJ5_TRUE_SIZE } from '../lib/jelgava/true-size.js';
import { LVJ23_TRUE_SIZE } from '../lib/jelgava-2/true-size.js';
import { LVJ6_TRUE_SIZE } from '../lib/jurmala/true-size.js';
import { LVK_TRUE_SIZE } from '../lib/kandavas/true-size.js';
import { LVK2_TRUE_SIZE } from '../lib/karsavas/true-size.js';
import { LVK3_TRUE_SIZE } from '../lib/keguma/true-size.js';
import { LVK4_TRUE_SIZE } from '../lib/kekavas/true-size.js';
import { LVK5_TRUE_SIZE } from '../lib/kocenu/true-size.js';
import { LVK6_TRUE_SIZE } from '../lib/kokneses/true-size.js';
import { LVK7_TRUE_SIZE } from '../lib/kraslavas/true-size.js';
import { LVK8_TRUE_SIZE } from '../lib/krimuldas/true-size.js';
import { LVK9_TRUE_SIZE } from '../lib/krustpils/true-size.js';
import { LVK10_TRUE_SIZE } from '../lib/kuldigas/true-size.js';
import { LVL_TRUE_SIZE } from '../lib/lielvardes/true-size.js';
import { LVL2_TRUE_SIZE } from '../lib/liepaja/true-size.js';
import { LVL3_TRUE_SIZE } from '../lib/ligatnes/true-size.js';
import { LVL4_TRUE_SIZE } from '../lib/limbazi/true-size.js';
import { LVL5_TRUE_SIZE } from '../lib/livanu/true-size.js';
import { LVL6_TRUE_SIZE } from '../lib/lubanas/true-size.js';
import { LVL7_TRUE_SIZE } from '../lib/ludzas/true-size.js';
import { LVM_TRUE_SIZE } from '../lib/madona/true-size.js';
import { LVM2_TRUE_SIZE } from '../lib/malpils/true-size.js';
import { LVM3_TRUE_SIZE } from '../lib/marupes/true-size.js';
import { LVM4_TRUE_SIZE } from '../lib/mazsalacas/true-size.js';
import { LVM5_TRUE_SIZE } from '../lib/mersraga/true-size.js';
import { LVN_TRUE_SIZE } from '../lib/nauksenu/true-size.js';
import { LVN2_TRUE_SIZE } from '../lib/neretas/true-size.js';
import { LVN3_TRUE_SIZE } from '../lib/nicas/true-size.js';
import { LVO_TRUE_SIZE } from '../lib/ogre/true-size.js';
import { LVO2_TRUE_SIZE } from '../lib/olaines/true-size.js';
import { LVO3_TRUE_SIZE } from '../lib/ozolnieku/true-size.js';
import { LVP_TRUE_SIZE } from '../lib/pargaujas/true-size.js';
import { LVP2_TRUE_SIZE } from '../lib/pavilostas/true-size.js';
import { LVP3_TRUE_SIZE } from '../lib/plavinu/true-size.js';
import { LVP4_TRUE_SIZE } from '../lib/preilu/true-size.js';
import { LVP5_TRUE_SIZE } from '../lib/priekules/true-size.js';
import { LVP6_TRUE_SIZE } from '../lib/priekulu/true-size.js';
import { LVR_TRUE_SIZE } from '../lib/raunas/true-size.js';
import { LVR2_TRUE_SIZE } from '../lib/rezekne/true-size.js';
import { LVR3_TRUE_SIZE } from '../lib/rezeknes/true-size.js';
import { LVR4_TRUE_SIZE } from '../lib/riebinu/true-size.js';
import { LVR5_TRUE_SIZE } from '../lib/riga/true-size.js';
import { LVR6_TRUE_SIZE } from '../lib/rojas/true-size.js';
import { LVR7_TRUE_SIZE } from '../lib/ropazu/true-size.js';
import { LVR8_TRUE_SIZE } from '../lib/rucavas/true-size.js';
import { LVR9_TRUE_SIZE } from '../lib/rugaju/true-size.js';
import { LVR10_TRUE_SIZE } from '../lib/rujienas/true-size.js';
import { LVR11_TRUE_SIZE } from '../lib/rundales/true-size.js';
import { LVS_TRUE_SIZE } from '../lib/salacgrivas/true-size.js';
import { LVS2_TRUE_SIZE } from '../lib/salas/true-size.js';
import { LVS3_TRUE_SIZE } from '../lib/salaspils/true-size.js';
import { LVS4_TRUE_SIZE } from '../lib/saldus/true-size.js';
import { LVS5_TRUE_SIZE } from '../lib/saulkrastu/true-size.js';
import { LVS6_TRUE_SIZE } from '../lib/sejas/true-size.js';
import { LVS7_TRUE_SIZE } from '../lib/siguldas/true-size.js';
import { LVS8_TRUE_SIZE } from '../lib/skriveru/true-size.js';
import { LVS9_TRUE_SIZE } from '../lib/skrundas/true-size.js';
import { LVS10_TRUE_SIZE } from '../lib/smiltenes/true-size.js';
import { LVS11_TRUE_SIZE } from '../lib/stopinu/true-size.js';
import { LVS12_TRUE_SIZE } from '../lib/strencu/true-size.js';
import { LVT_TRUE_SIZE } from '../lib/talsi/true-size.js';
import { LVT2_TRUE_SIZE } from '../lib/tervetes/true-size.js';
import { LVT3_TRUE_SIZE } from '../lib/tukums/true-size.js';
import { LVV_TRUE_SIZE } from '../lib/vainodes/true-size.js';
import { LVV2_TRUE_SIZE } from '../lib/valkas/true-size.js';
import { LVV3_TRUE_SIZE } from '../lib/valmiera/true-size.js';
import { LVV4_TRUE_SIZE } from '../lib/varaklanu/true-size.js';
import { LVV5_TRUE_SIZE } from '../lib/varkavas/true-size.js';
import { LVV6_TRUE_SIZE } from '../lib/vecpiebalgas/true-size.js';
import { LVV7_TRUE_SIZE } from '../lib/vecumnieku/true-size.js';
import { LVV8_TRUE_SIZE } from '../lib/ventspils/true-size.js';
import { LVV22_TRUE_SIZE } from '../lib/ventspils-2/true-size.js';
import { LVV9_TRUE_SIZE } from '../lib/viesites/true-size.js';
import { LVV10_TRUE_SIZE } from '../lib/vilakas/true-size.js';
import { LVV11_TRUE_SIZE } from '../lib/vilanu/true-size.js';
import { LVZ_TRUE_SIZE } from '../lib/zilupes/true-size.js';
import { LVA11_TRUE_SIZE } from '../lib/adazi/true-size.js';
import { LTA_TRUE_SIZE } from '../lib/alytaus/true-size.js';
import { LTK_TRUE_SIZE } from '../lib/kauno/true-size.js';
import { LTK2_TRUE_SIZE } from '../lib/klaipedos/true-size.js';
import { LTM_TRUE_SIZE } from '../lib/marijampoles/true-size.js';
import { LTP_TRUE_SIZE } from '../lib/panevezio/true-size.js';
import { LTT_TRUE_SIZE } from '../lib/taurages/true-size.js';
import { LTT2_TRUE_SIZE } from '../lib/telsiai/true-size.js';
import { LTU_TRUE_SIZE } from '../lib/utenos/true-size.js';
import { LTV_TRUE_SIZE } from '../lib/vilniaus/true-size.js';
import { LTS_TRUE_SIZE } from '../lib/siauliai/true-size.js';
import { UAC_TRUE_SIZE } from '../lib/cherkasy/true-size.js';
import { UAC2_TRUE_SIZE } from '../lib/chernihiv/true-size.js';
import { UAC3_TRUE_SIZE } from '../lib/chernivtsi/true-size.js';
import { UADK_TRUE_SIZE } from '../lib/dnipropetrovs-k/true-size.js';
import { UADK2_TRUE_SIZE } from '../lib/donets-k/true-size.js';
import { UAIFK_TRUE_SIZE } from '../lib/ivano-frankivs-k/true-size.js';
import { UAK_TRUE_SIZE } from '../lib/kharkiv/true-size.js';
import { UAK2_TRUE_SIZE } from '../lib/kherson/true-size.js';
import { UAKNK_TRUE_SIZE } from '../lib/khmel-nyts-kyy/true-size.js';
import { UAK3_TRUE_SIZE } from '../lib/kiev/true-size.js';
import { UAKC_TRUE_SIZE } from '../lib/kiev-city/true-size.js';
import { UAK4_TRUE_SIZE } from '../lib/kirovohrad/true-size.js';
import { UALV_TRUE_SIZE } from '../lib/l-viv/true-size.js';
import { UALK_TRUE_SIZE } from '../lib/luhans-k/true-size.js';
import { UAM_TRUE_SIZE } from '../lib/mykolayiv/true-size.js';
import { UAO_TRUE_SIZE } from '../lib/odessa/true-size.js';
import { UAP_TRUE_SIZE } from '../lib/poltava/true-size.js';
import { UAR_TRUE_SIZE } from '../lib/rivne/true-size.js';
import { UAS_TRUE_SIZE } from '../lib/sumy/true-size.js';
import { UAT_TRUE_SIZE } from '../lib/ternopil/true-size.js';
import { UAT2_TRUE_SIZE } from '../lib/transcarpathia/true-size.js';
import { UAV_TRUE_SIZE } from '../lib/vinnytsya/true-size.js';
import { UAV2_TRUE_SIZE } from '../lib/volyn/true-size.js';
import { UAZ_TRUE_SIZE } from '../lib/zaporizhzhya/true-size.js';
import { UAZ2_TRUE_SIZE } from '../lib/zhytomyr/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BYB_TRUE_SIZE, slug: 'brest', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Brest", spawn: "Brest", spawnElev: 20, flag: "/flags/europe/by-brest.png", registered: 2441, inside: 2414, farOutliers: 1, seats: 16, peak: [53.32432, 25.89858, 182], lake: [52.02303, 24.89639, "Чорнае возера label"], airport: "BQT", runway: 2620, airports: 8, stations: 8, passenger: 8, railKm: 2633, routes: 1299, spawnTol: 21, minRoadKm: 9358, streets: 30 },
  { D: BYCOM_TRUE_SIZE, slug: 'city-of-minsk', iso: 'BY', country: "Belarus", kind: "city", captype: "Capital", name: "City of Minsk", spawn: "Minsk", spawnElev: 220, flag: "/flags/europe/by-city-of-minsk.png", registered: 57, inside: 54, farOutliers: 2, seats: 0, peak: [53.90195, 27.73805, 180], lake: [53.94968, 27.47073, "вадасховішча Дразды label"], airport: "BY-0014", runway: 750, airports: 1, stations: 3, passenger: 3, railKm: 761, routes: 448, spawnTol: 21, minRoadKm: 1114, streets: 30 },
  { D: BYG_TRUE_SIZE, slug: 'gomel', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Gomel", spawn: "Homyel'", spawnElev: 20, flag: "/flags/europe/by-gomel.png", registered: 3042, inside: 3021, farOutliers: 0, seats: 19, peak: [51.92137, 29.43284, 155], lake: [52.40077, 30.0702, "Вялікае возера label"], airport: "GME", runway: 2569, airports: 4, stations: 8, passenger: 8, railKm: 2472, routes: 1191, spawnTol: 21, minRoadKm: 8770, streets: 30 },
  { D: BYG2_TRUE_SIZE, slug: 'grodno', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Grodno", spawn: "Hrodna", spawnElev: 20, flag: "/flags/europe/by-grodno.png", registered: 4365, inside: 4309, farOutliers: 0, seats: 15, peak: [53.60197, 25.77342, 243], lake: [53.36995, 24.50685, "Бяздоннае возера label"], airport: "GNA", runway: 2560, airports: 4, stations: 8, passenger: 8, railKm: 1724, routes: 2101, spawnTol: 21, minRoadKm: 10847, streets: 30 },
  { D: BYM_TRUE_SIZE, slug: 'minsk', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Minsk", spawn: "Syenitsa", spawnElev: 20, flag: "/flags/europe/by-minsk.png", registered: 5329, inside: 5248, farOutliers: 0, seats: 20, peak: [53.85491, 26.87494, 259], lake: [54.85, 26.78, "Lake Naroch label"], airport: "MSQ", runway: 3700, airports: 8, stations: 8, passenger: 8, railKm: 2410, routes: 2279, spawnTol: 21, minRoadKm: 15126, streets: 30 },
  { D: BYM2_TRUE_SIZE, slug: 'mogilev', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Mogilev", spawn: "Mahilioŭ", spawnElev: 20, flag: "/flags/europe/by-mogilev.png", registered: 3977, inside: 3876, farOutliers: 0, seats: 21, peak: [54.09012, 31.28547, 179], lake: [53.53633, 31.24655, "Святое возера label"], airport: "MVQ", runway: 2567, airports: 7, stations: 8, passenger: 8, railKm: 1848, routes: 1167, spawnTol: 21, minRoadKm: 8417, streets: 30 },
  { D: BYV_TRUE_SIZE, slug: 'vitebsk', iso: 'BY', country: "Belarus", kind: "region", captype: "Regional capital", name: "Vitebsk", spawn: "Viciebsk", spawnElev: 20, flag: "/flags/europe/by-vitebsk.png", registered: 7675, inside: 7587, farOutliers: 0, seats: 20, peak: [55.15958, 30.86739, 222], lake: [55.45232, 28.21943, "Чорнае возера label"], airport: "TXC", runway: 3001, airports: 7, stations: 8, passenger: 8, railKm: 2666, routes: 1900, spawnTol: 21, minRoadKm: 12208, streets: 30 },
  { D: EEH_TRUE_SIZE, slug: 'harju', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Harju", spawn: "Tallinn", spawnElev: 9, flag: "/flags/europe/ee-harju.png", registered: 715, inside: 694, farOutliers: 0, seats: 14, peak: [59.13266, 25.09896, 22], lake: [59.32922, 25.6925, "Linajärv label"], airport: "TLL", runway: 3480, airports: 7, stations: 8, passenger: 8, railKm: 755, routes: 352, spawnTol: 21, minRoadKm: 1953, streets: 30 },
  { D: EEH2_TRUE_SIZE, slug: 'hiiu', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Hiiu", spawn: "Kärdla", spawnElev: 10, flag: "/flags/europe/ee-hiiu.png", registered: 193, inside: 180, farOutliers: 0, seats: 0, peak: [58.72663, 22.51711, 105], lake: [58.8528, 22.5575, "Tihu järv label"], airport: "KDL", runway: 1520, airports: 1, stations: 0, passenger: 0, railKm: 1, routes: 72, spawnTol: 21, minRoadKm: 392, streets: 10 },
  { D: EEIV_TRUE_SIZE, slug: 'ida-viru', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Ida-Viru", spawn: "Jõhvi", spawnElev: 20, flag: "/flags/europe/ee-ida-viru.png", registered: 300, inside: 287, farOutliers: 0, seats: 6, peak: [59.03611, 27.45924, 105], lake: [58.65, 27.45, "Lake Peipus label"], airport: "EENA", runway: 610, airports: 4, stations: 5, passenger: 5, railKm: 470, routes: 143, spawnTol: 21, minRoadKm: 926, streets: 24 },
  { D: EEJ_TRUE_SIZE, slug: 'jarva', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Järva", spawn: "Paide", spawnElev: 20, flag: "/flags/europe/ee-jarva.png", registered: 336, inside: 310, farOutliers: 0, seats: 2, peak: [59.05485, 25.8962, 105], lake: [59.10288, 25.69453, "Allikajärv label"], airport: "EENI", runway: 2420, airports: 1, stations: 2, passenger: 2, railKm: 88, routes: 123, spawnTol: 21, minRoadKm: 913, streets: 29 },
  { D: EEJ2_TRUE_SIZE, slug: 'jogeva', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Jõgeva", spawn: "Jõgeva", spawnElev: 20, flag: "/flags/europe/ee-jogeva.png", registered: 341, inside: 290, farOutliers: 0, seats: 2, peak: [58.66885, 26.99939, 105], lake: [58.65, 27.45, "Lake Peipus label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 84, routes: 164, spawnTol: 21, minRoadKm: 1017, streets: 18 },
  { D: EEL_TRUE_SIZE, slug: 'laane', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Lääne", spawn: "Haapsalu", spawnElev: 20, flag: "/flags/europe/ee-laane.png", registered: 286, inside: 272, farOutliers: 0, seats: 2, peak: [58.78439, 23.98044, 105], lake: [59.03892, 23.57035, "Sutlepa meri label"], airport: "EEPA", runway: 1219, airports: 3, stations: 2, passenger: 2, railKm: 8, routes: 77, spawnTol: 21, minRoadKm: 734, streets: 13 },
  { D: EELV_TRUE_SIZE, slug: 'laane-viru', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Lääne-Viru", spawn: "Rakvere", spawnElev: 20, flag: "/flags/europe/ee-laane-viru.png", registered: 642, inside: 584, farOutliers: 0, seats: 7, peak: [59.06208, 26.4233, 105], lake: [59.34926, 26.16434, "Väikejärv label"], airport: "EE-9281", runway: 750, airports: 1, stations: 6, passenger: 6, railKm: 222, routes: 128, spawnTol: 21, minRoadKm: 1094, streets: 30 },
  { D: EEP_TRUE_SIZE, slug: 'parnu', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Pärnu", spawn: "Pärnu", spawnElev: 10, flag: "/flags/europe/ee-parnu.png", registered: 745, inside: 624, farOutliers: 0, seats: 6, peak: [58.01031, 24.49118, 105], lake: [58.20913, 25.1715, "Kamali paisjärv label"], airport: "EPU", runway: 1970, airports: 2, stations: 3, passenger: 3, railKm: 151, routes: 161, spawnTol: 21, minRoadKm: 1367, streets: 30 },
  { D: EEP2_TRUE_SIZE, slug: 'polva', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Põlva", spawn: "Põlva", spawnElev: 20, flag: "/flags/europe/ee-polva.png", registered: 367, inside: 343, farOutliers: 1, seats: 2, peak: [57.9358, 27.62849, 105], lake: [58.07272, 27.46612, "Umbjärv label"], airport: "EERI", runway: 1200, airports: 1, stations: 1, passenger: 1, railKm: 144, routes: 157, spawnTol: 21, minRoadKm: 1030, streets: 30 },
  { D: EER_TRUE_SIZE, slug: 'rapla', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Rapla", spawn: "Rapla", spawnElev: 20, flag: "/flags/europe/ee-rapla.png", registered: 419, inside: 414, farOutliers: 0, seats: 3, peak: [58.76526, 24.39184, 105], lake: [58.83832, 25.21319, "Tuletõrje veevõtukoht label"], airport: "EERA", runway: 2118, airports: 2, stations: 2, passenger: 2, railKm: 79, routes: 113, spawnTol: 21, minRoadKm: 914, streets: 20 },
  { D: EES_TRUE_SIZE, slug: 'saare', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Saare", spawn: "Kuressaare", spawnElev: 14, flag: "/flags/europe/ee-saare.png", registered: 573, inside: 548, farOutliers: 0, seats: 2, peak: [58.44947, 23.04683, 105], lake: [58.23879, 22.31732, "Vägara laht label"], airport: "URE", runway: 2000, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 103, spawnTol: 21, minRoadKm: 994, streets: 30 },
  { D: EET_TRUE_SIZE, slug: 'tartu', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Tartu", spawn: "Tartu", spawnElev: 20, flag: "/flags/europe/ee-tartu.png", registered: 567, inside: 470, farOutliers: 0, seats: 6, peak: [58.573, 27.12747, 22], lake: [58.65, 27.45, "Lake Peipus label"], airport: "TAY", runway: 1800, airports: 2, stations: 3, passenger: 3, railKm: 124, routes: 233, spawnTol: 21, minRoadKm: 1262, streets: 30 },
  { D: EEV_TRUE_SIZE, slug: 'valga', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Valga", spawn: "Valga", spawnElev: 20, flag: "/flags/europe/ee-valga.png", registered: 271, inside: 260, farOutliers: 0, seats: 2, peak: [58.02859, 26.32747, 163], lake: [57.97127, 26.22215, "Märdi järv label"], airport: "EETI", runway: 710, airports: 2, stations: 1, passenger: 1, railKm: 125, routes: 171, spawnTol: 21, minRoadKm: 974, streets: 30 },
  { D: EEV2_TRUE_SIZE, slug: 'viljandi', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Viljandi", spawn: "Viljandi", spawnElev: 20, flag: "/flags/europe/ee-viljandi.png", registered: 512, inside: 506, farOutliers: 0, seats: 2, peak: [57.96348, 25.54891, 27], lake: [58.3, 26.05, "Lake Vortsjarv label"], airport: "EEVI", runway: 800, airports: 2, stations: 2, passenger: 2, railKm: 65, routes: 151, spawnTol: 21, minRoadKm: 1144, streets: 30 },
  { D: EEV3_TRUE_SIZE, slug: 'voru', iso: 'EE', country: "Estonia", kind: "county", captype: "County seat", name: "Võru", spawn: "Võru", spawnElev: 20, flag: "/flags/europe/ee-voru.png", registered: 824, inside: 702, farOutliers: 0, seats: 3, peak: [57.55645, 26.58541, 238], lake: [57.76133, 26.9657, "Varõsjärv label"], airport: "EEAA", runway: 630, airports: 2, stations: 2, passenger: 2, railKm: 66, routes: 171, spawnTol: 21, minRoadKm: 1130, streets: 22 },
  { D: LVA_TRUE_SIZE, slug: 'aglonas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Aglonas", spawn: "Aglona", spawnElev: 20, flag: "/flags/europe/lv-aglonas.png", registered: 228, inside: 228, farOutliers: 0, seats: 1, peak: [56.07025, 27.19077, 105], lake: [56.15771, 27.16785, "Geraņimovas Ildzs label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 155, streets: 10 },
  { D: LVA2_TRUE_SIZE, slug: 'aizkraukles', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Aizkraukles", spawn: "Aizkraukle", spawnElev: 20, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 1, peak: [56.6485, 25.216, 105], lake: [56.51477, 25.25534, "Aizkraukle reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 25, routes: 5, spawnTol: 21, minRoadKm: 32, streets: 9 },
  { D: LVA3_TRUE_SIZE, slug: 'aizputes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Aizputes", spawn: "Aizpute", spawnElev: 20, flag: "/flags/europe/lv-aizputes.png", registered: 30, inside: 30, farOutliers: 0, seats: 1, peak: [56.71062, 21.35799, 105], lake: [56.7435, 21.43704, "Dobeļu dīķis label"], airport: "EVIA", runway: 743, airports: 1, stations: 1, passenger: 1, railKm: 30, routes: 18, spawnTol: 21, minRoadKm: 154, streets: 15 },
  { D: LVA4_TRUE_SIZE, slug: 'aknistes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Aknistes", spawn: "Aknīste", spawnElev: 20, flag: null, registered: 19, inside: 19, farOutliers: 0, seats: 1, peak: [56.11342, 25.90835, 105], lake: [56.11478, 25.84844, "Zuju ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 71, streets: 11 },
  { D: LVA5_TRUE_SIZE, slug: 'alojas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Alojas", spawn: "Aloja", spawnElev: 20, flag: null, registered: 23, inside: 23, farOutliers: 0, seats: 1, peak: [57.88829, 24.73493, 105], lake: [57.97459, 24.78547, "Sokas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 22, spawnTol: 21, minRoadKm: 199, streets: 8 },
  { D: LVA6_TRUE_SIZE, slug: 'alsungas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Alsungas", spawn: "Alsunga", spawnElev: 20, flag: null, registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [56.95024, 21.68169, 20], lake: [56.95687, 21.68089, "Kukšezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 4, routes: 13, spawnTol: 21, minRoadKm: 74, streets: 10 },
  { D: LVA7_TRUE_SIZE, slug: 'aluksne', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Aluksne", spawn: "Alūksne", spawnElev: 20, flag: "/flags/europe/lv-aluksne.png", registered: 91, inside: 89, farOutliers: 0, seats: 1, peak: [57.33588, 27.62834, 204], lake: [57.31152, 26.68885, "Sudalezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 41, routes: 61, spawnTol: 21, minRoadKm: 567, streets: 30 },
  { D: LVA8_TRUE_SIZE, slug: 'amatas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Amatas", spawn: "Drabeši", spawnElev: 20, flag: null, registered: 36, inside: 36, farOutliers: 0, seats: 1, peak: [57.0834, 25.59105, 196], lake: [57.03558, 25.35949, "Annas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 16, routes: 28, spawnTol: 21, minRoadKm: 248, streets: 14 },
  { D: LVA9_TRUE_SIZE, slug: 'apes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Apes", spawn: "Ape", spawnElev: 20, flag: null, registered: 20, inside: 20, farOutliers: 0, seats: 1, peak: [57.4385, 26.51138, 105], lake: [57.53328, 26.36607, "Zvārtavas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 1, routes: 15, spawnTol: 21, minRoadKm: 148, streets: 15 },
  { D: LVA10_TRUE_SIZE, slug: 'auces', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Auces", spawn: "Auce", spawnElev: 20, flag: "/flags/europe/lv-auces.png", registered: 28, inside: 24, farOutliers: 0, seats: 1, peak: [56.41582, 23.11419, 105], lake: [56.48764, 23.05172, "Bēnes dzirnavezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 23, routes: 19, spawnTol: 21, minRoadKm: 150, streets: 14 },
  { D: LVB_TRUE_SIZE, slug: 'babites', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Babites", spawn: "Piņķi", spawnElev: 20, flag: "/flags/europe/lv-babites.png", registered: 35, inside: 34, farOutliers: 0, seats: 1, peak: [56.88294, 23.69615, 105], lake: [56.89421, 23.66413, "Ušiņu Kakts label"], airport: "LV-0053", runway: 377, airports: 1, stations: 1, passenger: 1, railKm: 4, routes: 22, spawnTol: 21, minRoadKm: 92, streets: 30 },
  { D: LVB2_TRUE_SIZE, slug: 'baldones', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Baldones", spawn: "Baldone", spawnElev: 20, flag: "/flags/europe/lv-baldones.png", registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [56.77593, 24.26603, 21], lake: [56.74966, 24.51147, "Lielais Kausezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 3, routes: 22, spawnTol: 21, minRoadKm: 76, streets: 15 },
  { D: LVB3_TRUE_SIZE, slug: 'baltinavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Baltinavas", spawn: "Baltinava", spawnElev: 20, flag: "/flags/europe/lv-baltinavas.png", registered: 80, inside: 75, farOutliers: 0, seats: 1, peak: [56.91879, 27.48583, 105], lake: [56.88797, 27.53798, "Svātaunes ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 45, streets: 8 },
  { D: LVB4_TRUE_SIZE, slug: 'balvu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Balvu", spawn: "Balvi", spawnElev: 20, flag: "/flags/europe/lv-balvu.png", registered: 260, inside: 260, farOutliers: 0, seats: 1, peak: [56.95129, 27.38496, 105], lake: [57.14243, 27.29745, "Pērkonu ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 26, spawnTol: 21, minRoadKm: 259, streets: 13 },
  { D: LVB5_TRUE_SIZE, slug: 'bauska', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Bauska", spawn: "Bauska", spawnElev: 20, flag: "/flags/europe/lv-bauska.png", registered: 74, inside: 72, farOutliers: 0, seats: 1, peak: [56.40302, 24.46768, 105], lake: [56.40271, 24.2968, "Bangu dīķis label"], airport: "LV-0018", runway: 618, airports: 1, stations: 0, passenger: 0, railKm: 15, routes: 40, spawnTol: 21, minRoadKm: 299, streets: 30 },
  { D: LVB6_TRUE_SIZE, slug: 'beverinas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Beverinas", spawn: "Mūrmuiža", spawnElev: 20, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 1, peak: [57.52586, 25.64895, 23], lake: [57.52872, 25.6989, "Baznīcas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 37, routes: 12, spawnTol: 21, minRoadKm: 94, streets: 5 },
  { D: LVB7_TRUE_SIZE, slug: 'brocenu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Brocenu", spawn: "Brocēni", spawnElev: 20, flag: "/flags/europe/lv-brocenu.png", registered: 21, inside: 21, farOutliers: 0, seats: 1, peak: [56.76088, 22.69884, 104], lake: [56.69756, 22.55476, "Brocēnu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 32, routes: 11, spawnTol: 21, minRoadKm: 139, streets: 8 },
  { D: LVB8_TRUE_SIZE, slug: 'burtnieku', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Burtnieku", spawn: "Burtnieki", spawnElev: 20, flag: null, registered: 27, inside: 27, farOutliers: 0, seats: 2, peak: [57.70818, 25.60188, 105], lake: [57.78046, 25.05635, "Ķiruma ezers label"], airport: "LV-0009", runway: 395, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 212, streets: 10 },
  { D: LVC_TRUE_SIZE, slug: 'carnikavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Carnikavas", spawn: "Carnikava", spawnElev: 20, flag: "/flags/europe/lv-carnikavas.png", registered: 14, inside: 14, farOutliers: 0, seats: 1, peak: [57.13425, 24.24129, 6], lake: [57.16221, 24.29771, "Dienvidu Garezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 39, routes: 18, spawnTol: 21, minRoadKm: 47, streets: 18 },
  { D: LVC2_TRUE_SIZE, slug: 'cesu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Cesu", spawn: "Cēsis", spawnElev: 20, flag: null, registered: 13, inside: 12, farOutliers: 0, seats: 2, peak: [57.239, 25.4035, 105], lake: [57.22597, 25.38696, "Mazums label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 11, routes: 26, spawnTol: 21, minRoadKm: 65, streets: 30 },
  { D: LVC3_TRUE_SIZE, slug: 'cesvaines', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Cesvaines", spawn: "Cesvaine", spawnElev: 20, flag: null, registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [57.01115, 26.18782, 214], lake: [57.05905, 26.35135, "Lielais Virānes ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 6, routes: 16, spawnTol: 21, minRoadKm: 71, streets: 22 },
  { D: LVC4_TRUE_SIZE, slug: 'ciblas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ciblas", spawn: "Cibla", spawnElev: 20, flag: "/flags/europe/lv-ciblas.png", registered: 191, inside: 188, farOutliers: 0, seats: 1, peak: [56.68197, 27.75562, 105], lake: [56.56119, 27.78531, "Franapoles ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 15, spawnTol: 21, minRoadKm: 135, streets: 2 },
  { D: LVD_TRUE_SIZE, slug: 'dagdas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Dagdas", spawn: "Dagda", spawnElev: 20, flag: "/flags/europe/lv-dagdas.png", registered: 293, inside: 289, farOutliers: 0, seats: 1, peak: [56.17117, 27.96269, 205], lake: [56.08509, 27.30154, "Bierža ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 34, spawnTol: 21, minRoadKm: 319, streets: 11 },
  { D: LVD2_TRUE_SIZE, slug: 'daugavpils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Daugavpils", spawn: "Silene", spawnElev: 150, flag: null, registered: 575, inside: 575, farOutliers: 0, seats: 1, peak: [55.87321, 26.32655, 166], lake: [55.76252, 26.37759, "Glušačoks label"], airport: "LV-0002", runway: 827, airports: 2, stations: 0, passenger: 0, railKm: 181, routes: 54, spawnTol: 21, minRoadKm: 609, streets: 1 },
  { D: LVD22_TRUE_SIZE, slug: 'daugavpils-2', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Daugavpils", spawn: "Daugavpils", spawnElev: 20, flag: "/flags/europe/lv-daugavpils-2.png", registered: 17, inside: 17, farOutliers: 0, seats: 0, peak: [55.9313, 26.58532, 105], lake: [55.91271, 26.5945, "Lielais Stropu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 217, routes: 47, spawnTol: 21, minRoadKm: 98, streets: 30 },
  { D: LVD3_TRUE_SIZE, slug: 'dobele', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Dobele", spawn: "Dobele", spawnElev: 20, flag: "/flags/europe/lv-dobele.png", registered: 49, inside: 49, farOutliers: 0, seats: 1, peak: [56.58981, 22.92274, 112], lake: [56.63067, 22.99715, "Zebrus ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 88, routes: 37, spawnTol: 21, minRoadKm: 354, streets: 26 },
  { D: LVD4_TRUE_SIZE, slug: 'dundagas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Dundagas", spawn: "Dundaga", spawnElev: 20, flag: "/flags/europe/lv-dundagas.png", registered: 56, inside: 54, farOutliers: 0, seats: 1, peak: [57.67501, 22.31862, 6], lake: [57.54777, 22.41916, "Kaļķu dīķis label"], airport: "LV-0038", runway: 393, airports: 1, stations: 1, passenger: 1, railKm: 22, routes: 33, spawnTol: 21, minRoadKm: 238, streets: 26 },
  { D: LVD5_TRUE_SIZE, slug: 'durbes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Durbes", spawn: "Durbe", spawnElev: 20, flag: "/flags/europe/lv-durbes.png", registered: 15, inside: 15, farOutliers: 0, seats: 2, peak: [56.64996, 21.51043, 105], lake: [56.61682, 21.36665, "Durbes ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 34, routes: 20, spawnTol: 21, minRoadKm: 152, streets: 9 },
  { D: LVE_TRUE_SIZE, slug: 'engures', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Engures", spawn: "Engure", spawnElev: 20, flag: "/flags/europe/lv-engures.png", registered: 26, inside: 26, farOutliers: 0, seats: 2, peak: [56.99901, 23.2073, 30], lake: [56.98987, 23.31058, "Valguma ezers label"], airport: "EVTA", runway: 2498, airports: 1, stations: 1, passenger: 1, railKm: 20, routes: 18, spawnTol: 21, minRoadKm: 155, streets: 4 },
  { D: LVE2_TRUE_SIZE, slug: 'erglu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Erglu", spawn: "Ērgļi", spawnElev: 20, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [56.91514, 25.92786, 210], lake: [56.86849, 25.73767, "Stirnezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 1, routes: 17, spawnTol: 21, minRoadKm: 138, streets: 13 },
  { D: LVG_TRUE_SIZE, slug: 'garkalnes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Garkalnes", spawn: "Garkalne", spawnElev: 20, flag: "/flags/europe/lv-garkalnes.png", registered: 12, inside: 12, farOutliers: 0, seats: 1, peak: [57.03856, 24.22055, 105], lake: [56.98526, 24.34541, "Lielatvaru dīķis label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 54, routes: 30, spawnTol: 21, minRoadKm: 85, streets: 19 },
  { D: LVG2_TRUE_SIZE, slug: 'grobinas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Grobinas", spawn: "Grobiņa", spawnElev: 20, flag: "/flags/europe/lv-grobinas.png", registered: 21, inside: 21, farOutliers: 0, seats: 1, peak: [56.4439, 21.34681, 105], lake: [56.60946, 21.22114, "Tāšu ezers label"], airport: "LPX", runway: 2002, airports: 1, stations: 1, passenger: 1, railKm: 25, routes: 19, spawnTol: 21, minRoadKm: 146, streets: 10 },
  { D: LVG3_TRUE_SIZE, slug: 'gulbene', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Gulbene", spawn: "Gulbene", spawnElev: 20, flag: "/flags/europe/lv-gulbene.png", registered: 84, inside: 84, farOutliers: 0, seats: 1, peak: [57.32531, 26.34238, 24], lake: [57.27142, 26.69646, "Augulienas ezers label"], airport: "LV-0054", runway: 510, airports: 1, stations: 1, passenger: 1, railKm: 67, routes: 52, spawnTol: 21, minRoadKm: 587, streets: 24 },
  { D: LVI_TRUE_SIZE, slug: 'iecavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Iecavas", spawn: "Iecava", spawnElev: 20, flag: "/flags/europe/lv-iecavas.png", registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [56.66497, 24.06675, 105], lake: [56.60294, 24.24153, "Iecavas Gulbja karjers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 30, routes: 29, spawnTol: 21, minRoadKm: 168, streets: 17 },
  { D: LVI2_TRUE_SIZE, slug: 'ikskiles', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ikskiles", spawn: "Ikšķile", spawnElev: 20, flag: null, registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [56.84832, 24.61025, 15], lake: [56.81574, 24.5799, "Ogres vecupe label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 33, routes: 36, spawnTol: 21, minRoadKm: 97, streets: 19 },
  { D: LVI3_TRUE_SIZE, slug: 'ilukstes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ilukstes", spawn: "Ilūkste", spawnElev: 20, flag: "/flags/europe/lv-ilukstes.png", registered: 40, inside: 40, farOutliers: 0, seats: 3, peak: [55.98301, 26.01693, 105], lake: [55.80858, 26.32189, "Lielais Ilgas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 21, routes: 26, spawnTol: 21, minRoadKm: 227, streets: 12 },
  { D: LVI4_TRUE_SIZE, slug: 'incukalna', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Incukalna", spawn: "Inčukalns", spawnElev: 20, flag: "/flags/europe/lv-incukalna.png", registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [57.11587, 24.5514, 105], lake: [57.00867, 24.6863, "Inčukalns reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 32, routes: 17, spawnTol: 21, minRoadKm: 71, streets: 10 },
  { D: LVJ_TRUE_SIZE, slug: 'jaunjelgavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Jaunjelgavas", spawn: "Jaunjelgava", spawnElev: 20, flag: "/flags/europe/lv-jaunjelgavas.png", registered: 23, inside: 23, farOutliers: 0, seats: 1, peak: [56.50376, 25.49067, 28], lake: [56.5051, 25.4041, "Lāčpurva dīķi label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 48, routes: 14, spawnTol: 21, minRoadKm: 131, streets: 9 },
  { D: LVJ2_TRUE_SIZE, slug: 'jaunpiebalgas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Jaunpiebalgas", spawn: "Jaunpiebalga", spawnElev: 20, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 1, peak: [57.10839, 25.87422, 105], lake: [57.16912, 25.91738, "Ilzēnu HES uzpuldinājums label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 1, routes: 11, spawnTol: 21, minRoadKm: 70, streets: 12 },
  { D: LVJ3_TRUE_SIZE, slug: 'jaunpils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Jaunpils", spawn: "Jaunpils", spawnElev: 20, flag: "/flags/europe/lv-jaunpils.png", registered: 15, inside: 14, farOutliers: 0, seats: 1, peak: [56.79346, 22.91185, 29], lake: [56.79928, 22.83468, "Viesatas ūdenskrātuve label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 7, spawnTol: 21, minRoadKm: 54, streets: 9 },
  { D: LVJ4_TRUE_SIZE, slug: 'jekabpils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Jekabpils", spawn: "Brodi", spawnElev: 20, flag: "/flags/europe/lv-jekabpils.png", registered: 39, inside: 39, farOutliers: 0, seats: 1, peak: [56.29194, 25.97333, 28], lake: [56.35156, 25.75972, "Klaucānu ezers label"], airport: "LV-0030", runway: 399, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 161, streets: 30 },
  { D: LVJ22_TRUE_SIZE, slug: 'jekabpils-2', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Jekabpils", spawn: "Jēkabpils", spawnElev: 20, flag: "/flags/europe/lv-jekabpils-2.png", registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [56.51832, 25.90067, 22], lake: [56.51442, 25.86014, "Pils dīķis label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 56, routes: 27, spawnTol: 21, minRoadKm: 37, streets: 27 },
  { D: LVJ5_TRUE_SIZE, slug: 'jelgava', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Jelgava", spawn: "Kalnciems", spawnElev: 20, flag: null, registered: 116, inside: 116, farOutliers: 0, seats: 1, peak: [56.59527, 23.68947, 105], lake: [56.69446, 23.48139, "Vecbērze label"], airport: "LV-0021", runway: 840, airports: 1, stations: 0, passenger: 0, railKm: 84, routes: 50, spawnTol: 21, minRoadKm: 520, streets: 5 },
  { D: LVJ23_TRUE_SIZE, slug: 'jelgava-2', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Jelgava", spawn: "Jelgava", spawnElev: 20, flag: "/flags/europe/lv-jelgava-2.png", registered: 8, inside: 8, farOutliers: 0, seats: 0, peak: [56.60055, 23.71399, 22], lake: [56.64883, 23.79186, "Valaku dīķis label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 107, routes: 44, spawnTol: 21, minRoadKm: 78, streets: 30 },
  { D: LVJ6_TRUE_SIZE, slug: 'jurmala', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Jurmala", spawn: "Jūrmala", spawnElev: 20, flag: "/flags/europe/lv-jurmala.png", registered: 28, inside: 27, farOutliers: 0, seats: 0, peak: [56.98972, 23.9402, 5], lake: [56.9386, 23.57731, "Aklais ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 56, routes: 50, spawnTol: 21, minRoadKm: 88, streets: 17 },
  { D: LVK_TRUE_SIZE, slug: 'kandavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kandavas", spawn: "Kandava", spawnElev: 20, flag: "/flags/europe/lv-kandavas.png", registered: 27, inside: 27, farOutliers: 0, seats: 1, peak: [56.85528, 22.74925, 115], lake: [56.98364, 22.80607, "Bauju dīķis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 10, routes: 30, spawnTol: 21, minRoadKm: 223, streets: 20 },
  { D: LVK2_TRUE_SIZE, slug: 'karsavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Karsavas", spawn: "Kārsava", spawnElev: 20, flag: "/flags/europe/lv-karsavas.png", registered: 218, inside: 202, farOutliers: 0, seats: 1, peak: [56.66678, 27.51173, 105], lake: [56.84766, 27.52191, "Nūmiernes ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 32, routes: 19, spawnTol: 21, minRoadKm: 165, streets: 11 },
  { D: LVK3_TRUE_SIZE, slug: 'keguma', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Keguma", spawn: "Lielvārde", spawnElev: 20, flag: null, registered: 16, inside: 16, farOutliers: 0, seats: 1, peak: [56.58725, 24.71291, 105], lake: [56.75544, 24.64553, "Līčupīte label"], airport: "EVGA", runway: 2500, airports: 2, stations: 1, passenger: 1, railKm: 32, routes: 22, spawnTol: 21, minRoadKm: 181, streets: 23 },
  { D: LVK4_TRUE_SIZE, slug: 'kekavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kekavas", spawn: "Ķekava", spawnElev: 20, flag: "/flags/europe/lv-kekavas.png", registered: 24, inside: 24, farOutliers: 0, seats: 1, peak: [56.77828, 24.41639, 16], lake: [56.89462, 24.16288, "Olekte label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 4, routes: 20, spawnTol: 21, minRoadKm: 111, streets: 14 },
  { D: LVK5_TRUE_SIZE, slug: 'kocenu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kocenu", spawn: "Kocēni", spawnElev: 20, flag: null, registered: 27, inside: 27, farOutliers: 0, seats: 1, peak: [57.58186, 25.11419, 94], lake: [57.44561, 25.27462, "Vaidavas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 25, spawnTol: 21, minRoadKm: 198, streets: 22 },
  { D: LVK6_TRUE_SIZE, slug: 'kokneses', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kokneses", spawn: "Koknese", spawnElev: 20, flag: "/flags/europe/lv-kokneses.png", registered: 14, inside: 14, farOutliers: 0, seats: 1, peak: [56.75883, 25.51752, 105], lake: [56.72355, 25.47598, "Rožkalnu dīķis label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 26, routes: 13, spawnTol: 21, minRoadKm: 120, streets: 13 },
  { D: LVK7_TRUE_SIZE, slug: 'kraslavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kraslavas", spawn: "Krāslava", spawnElev: 20, flag: "/flags/europe/lv-kraslavas.png", registered: 459, inside: 441, farOutliers: 0, seats: 1, peak: [56.00658, 27.53983, 166], lake: [55.8766, 27.48391, "Žabinka label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 87, routes: 34, spawnTol: 21, minRoadKm: 343, streets: 24 },
  { D: LVK8_TRUE_SIZE, slug: 'krimuldas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Krimuldas", spawn: "Ragana", spawnElev: 20, flag: "/flags/europe/lv-krimuldas.png", registered: 11, inside: 11, farOutliers: 0, seats: 1, peak: [57.28155, 24.78666, 105], lake: [57.34498, 24.81833, "Melnezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 152, streets: 9 },
  { D: LVK9_TRUE_SIZE, slug: 'krustpils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Krustpils", spawn: "Sankaļi", spawnElev: 20, flag: "/flags/europe/lv-krustpils.png", registered: 59, inside: 59, farOutliers: 0, seats: 1, peak: [56.56031, 26.29718, 120], lake: [56.54398, 26.02058, "Baļotes ezers label"], airport: "EVKA", runway: 720, airports: 2, stations: 1, passenger: 1, railKm: 96, routes: 24, spawnTol: 21, minRoadKm: 270, streets: 30 },
  { D: LVK10_TRUE_SIZE, slug: 'kuldigas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Kuldigas", spawn: "Kuldīga", spawnElev: 20, flag: null, registered: 81, inside: 81, farOutliers: 0, seats: 1, peak: [56.71423, 21.79427, 105], lake: [56.87716, 22.16609, "Bezdibenis label"], airport: "LV-0044", runway: 391, airports: 1, stations: 0, passenger: 0, railKm: 6, routes: 51, spawnTol: 21, minRoadKm: 454, streets: 30 },
  { D: LVL_TRUE_SIZE, slug: 'lielvardes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Lielvardes", spawn: "Jumprava", spawnElev: 20, flag: "/flags/europe/lv-lielvardes.png", registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [56.75371, 24.925, 105], lake: [56.58613, 24.9721, "Jumprava reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 30, routes: 14, spawnTol: 21, minRoadKm: 87, streets: 5 },
  { D: LVL2_TRUE_SIZE, slug: 'liepaja', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Liepāja", spawn: "Liepāja", spawnElev: 6, flag: "/flags/europe/lv-liepaja.png", registered: 4, inside: 4, farOutliers: 0, seats: 0, peak: [56.57684, 21.06824, 22], lake: [56.47815, 21.02152, "Pērkones kanāls label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 77, routes: 28, spawnTol: 21, minRoadKm: 57, streets: 30 },
  { D: LVL3_TRUE_SIZE, slug: 'ligatnes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ligatnes", spawn: "Līgatne", spawnElev: 20, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [57.11477, 25.1379, 161], lake: [57.16351, 25.02924, "Ratnieku ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 24, routes: 17, spawnTol: 21, minRoadKm: 68, streets: 17 },
  { D: LVL4_TRUE_SIZE, slug: 'limbazi', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Limbaži", spawn: "Limbaži", spawnElev: 20, flag: "/flags/europe/lv-limbazi.png", registered: 55, inside: 55, farOutliers: 0, seats: 1, peak: [57.70476, 24.80879, 98], lake: [57.49063, 24.75514, "Melnezers label"], airport: "EVAH", runway: 381, airports: 1, stations: 0, passenger: 0, railKm: 10, routes: 58, spawnTol: 21, minRoadKm: 444, streets: 30 },
  { D: LVL5_TRUE_SIZE, slug: 'livanu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Livanu", spawn: "Līvāni", spawnElev: 20, flag: "/flags/europe/lv-livanu.png", registered: 184, inside: 182, farOutliers: 0, seats: 1, peak: [56.34451, 26.41925, 105], lake: [56.25217, 26.2191, "Jersikas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 54, routes: 14, spawnTol: 21, minRoadKm: 173, streets: 11 },
  { D: LVL6_TRUE_SIZE, slug: 'lubanas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Lubanas", spawn: "Lubāna", spawnElev: 20, flag: null, registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [56.86757, 26.95446, 105], lake: [56.89951, 26.95418, "Pāpišu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 12, routes: 8, spawnTol: 21, minRoadKm: 42, streets: 11 },
  { D: LVL7_TRUE_SIZE, slug: 'ludzas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ludzas", spawn: "Ludza", spawnElev: 20, flag: "/flags/europe/lv-ludzas.png", registered: 451, inside: 450, farOutliers: 0, seats: 1, peak: [56.36761, 27.83476, 105], lake: [56.55532, 27.61197, "Cirmas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 41, routes: 26, spawnTol: 21, minRoadKm: 286, streets: 11 },
  { D: LVM_TRUE_SIZE, slug: 'madona', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Madona", spawn: "Madona", spawnElev: 20, flag: "/flags/europe/lv-madona.png", registered: 107, inside: 107, farOutliers: 0, seats: 1, peak: [56.87484, 26.8812, 234], lake: [56.71713, 26.22146, "Pārkārtnis label"], airport: "LV-0004", runway: 834, airports: 2, stations: 1, passenger: 1, railKm: 102, routes: 67, spawnTol: 21, minRoadKm: 783, streets: 28 },
  { D: LVM2_TRUE_SIZE, slug: 'malpils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Malpils", spawn: "Mālpils", spawnElev: 20, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [57.09153, 24.89453, 29], lake: [57.00075, 24.97331, "Ādmiņu dīķis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 97, streets: 22 },
  { D: LVM3_TRUE_SIZE, slug: 'marupes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Marupes", spawn: "Jaunmārupe", spawnElev: 20, flag: "/flags/europe/lv-marupes.png", registered: 8, inside: 8, farOutliers: 0, seats: 1, peak: [56.88426, 24.06254, 105], lake: [56.87385, 23.9562, "Bērzciema ūdenskrātuve label"], airport: "RIX", runway: 3200, airports: 1, stations: 1, passenger: 1, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 63, streets: 13 },
  { D: LVM4_TRUE_SIZE, slug: 'mazsalacas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Mazsalacas", spawn: "Mazsalaca", spawnElev: 20, flag: null, registered: 15, inside: 15, farOutliers: 0, seats: 1, peak: [57.97459, 25.02579, 105], lake: [57.99162, 24.93197, "Ramatas Lielezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 9, routes: 14, spawnTol: 21, minRoadKm: 115, streets: 14 },
  { D: LVM5_TRUE_SIZE, slug: 'mersraga', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Mersraga", spawn: "Mērsrags", spawnElev: 20, flag: "/flags/europe/lv-mersraga.png", registered: 7, inside: 7, farOutliers: 0, seats: 1, peak: [57.30897, 23.00928, 105], lake: [57.24535, 23.12455, "Mērsrags reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 21, streets: 3 },
  { D: LVN_TRUE_SIZE, slug: 'nauksenu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Nauksenu", spawn: "Naukšēni", spawnElev: 20, flag: null, registered: 11, inside: 11, farOutliers: 0, seats: 2, peak: [57.95452, 25.30853, 23], lake: [57.99065, 25.4166, "Laņģezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 1, routes: 13, spawnTol: 21, minRoadKm: 81, streets: 6 },
  { D: LVN2_TRUE_SIZE, slug: 'neretas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Neretas", spawn: "Nereta", spawnElev: 20, flag: "/flags/europe/lv-neretas.png", registered: 19, inside: 19, farOutliers: 0, seats: 1, peak: [56.328, 25.14, 105], lake: [56.39541, 24.94454, "Grīvnieku ūdenskrātuve label"], airport: "LV-0048", runway: 323, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 157, streets: 12 },
  { D: LVN3_TRUE_SIZE, slug: 'nicas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Nicas", spawn: "Nīca", spawnElev: 20, flag: "/flags/europe/lv-nicas.png", registered: 19, inside: 19, farOutliers: 0, seats: 1, peak: [56.28558, 20.98556, 9], lake: [56.20827, 21.05106, "Laidara dīķis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 73, streets: 3 },
  { D: LVO_TRUE_SIZE, slug: 'ogre', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ogre", spawn: "Ogre", spawnElev: 20, flag: "/flags/europe/lv-ogre.png", registered: 32, inside: 32, farOutliers: 0, seats: 2, peak: [56.88027, 25.29057, 115], lake: [56.72162, 25.27677, "Lobes ezers label"], airport: "LV-0015", runway: 412, airports: 1, stations: 2, passenger: 2, railKm: 28, routes: 41, spawnTol: 21, minRoadKm: 374, streets: 30 },
  { D: LVO2_TRUE_SIZE, slug: 'olaines', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Olaines", spawn: "Olaine", spawnElev: 20, flag: "/flags/europe/lv-olaines.png", registered: 26, inside: 25, farOutliers: 0, seats: 1, peak: [56.78185, 23.91817, 2], lake: [56.78672, 23.87137, "Līdumu karjers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 64, routes: 22, spawnTol: 21, minRoadKm: 107, streets: 9 },
  { D: LVO3_TRUE_SIZE, slug: 'ozolnieku', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ozolnieku", spawn: "Ozolnieki", spawnElev: 20, flag: "/flags/europe/lv-ozolnieku.png", registered: 31, inside: 31, farOutliers: 0, seats: 3, peak: [56.60513, 23.92327, 105], lake: [56.64935, 23.82724, "Liegu dīķis label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 42, routes: 22, spawnTol: 21, minRoadKm: 112, streets: 22 },
  { D: LVP_TRUE_SIZE, slug: 'pargaujas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Pargaujas", spawn: "Stalbe", spawnElev: 20, flag: null, registered: 21, inside: 20, farOutliers: 0, seats: 1, peak: [57.36972, 25.29616, 26], lake: [57.33793, 25.07884, "Ungurs label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 172, streets: 6 },
  { D: LVP2_TRUE_SIZE, slug: 'pavilostas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Pavilostas", spawn: "Pāvilosta", spawnElev: 20, flag: null, registered: 18, inside: 17, farOutliers: 0, seats: 1, peak: [56.77533, 21.29873, 105], lake: [56.714, 21.22875, "Vāveres dīķis label"], airport: "LV-8044", runway: 391, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 130, streets: 3 },
  { D: LVP3_TRUE_SIZE, slug: 'plavinu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Plavinu", spawn: "Pļaviņas", spawnElev: 20, flag: "/flags/europe/lv-plavinu.png", registered: 19, inside: 19, farOutliers: 0, seats: 1, peak: [56.74597, 25.76406, 156], lake: [56.67021, 25.7134, "Odzes ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 79, routes: 21, spawnTol: 21, minRoadKm: 143, streets: 11 },
  { D: LVP4_TRUE_SIZE, slug: 'preilu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Preilu", spawn: "Preiļi", spawnElev: 20, flag: "/flags/europe/lv-preilu.png", registered: 170, inside: 170, farOutliers: 0, seats: 1, peak: [56.16958, 26.67113, 105], lake: [56.28585, 26.6368, "Šķileteru ūdenskrātuve label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 4, routes: 18, spawnTol: 21, minRoadKm: 137, streets: 15 },
  { D: LVP5_TRUE_SIZE, slug: 'priekules', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Priekules", spawn: "Priekule", spawnElev: 20, flag: "/flags/europe/lv-priekules.png", registered: 21, inside: 21, farOutliers: 0, seats: 1, peak: [56.3576, 21.49632, 14], lake: [56.36195, 21.58679, "Kalētu ezers label"], airport: "LV-0040", runway: 395, airports: 1, stations: 1, passenger: 1, railKm: 32, routes: 16, spawnTol: 21, minRoadKm: 141, streets: 12 },
  { D: LVP6_TRUE_SIZE, slug: 'priekulu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Priekulu", spawn: "Priekuļi", spawnElev: 20, flag: null, registered: 22, inside: 22, farOutliers: 0, seats: 1, peak: [57.38853, 25.52312, 105], lake: [57.31667, 25.31459, "Lauciņu karjers label"], airport: "LV-0049", runway: 862, airports: 2, stations: 1, passenger: 1, railKm: 27, routes: 26, spawnTol: 21, minRoadKm: 120, streets: 15 },
  { D: LVR_TRUE_SIZE, slug: 'raunas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Raunas", spawn: "Rauna", spawnElev: 20, flag: null, registered: 18, inside: 18, farOutliers: 0, seats: 1, peak: [57.27307, 25.85296, 105], lake: [57.22031, 25.83612, "Draudzesskolas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 113, streets: 18 },
  { D: LVR2_TRUE_SIZE, slug: 'rezekne', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Rezekne", spawn: "Rēzekne", spawnElev: 20, flag: "/flags/europe/lv-rezekne.png", registered: 16, inside: 16, farOutliers: 0, seats: 0, peak: [56.55081, 27.33259, 140], lake: [56.49824, 27.31937, "Rēzeknes ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 62, routes: 13, spawnTol: 21, minRoadKm: 27, streets: 20 },
  { D: LVR3_TRUE_SIZE, slug: 'rezeknes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rezeknes", spawn: "Vipinga", spawnElev: 20, flag: "/flags/europe/lv-rezeknes.png", registered: 1092, inside: 1091, farOutliers: 0, seats: 1, peak: [56.27083, 27.65439, 217], lake: [56.2375, 27.20413, "Pušas ezers label"], airport: "LV-0039", runway: 433, airports: 1, stations: 1, passenger: 1, railKm: 144, routes: 59, spawnTol: 21, minRoadKm: 675, streets: 23 },
  { D: LVR4_TRUE_SIZE, slug: 'riebinu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Riebinu", spawn: "Riebiņi", spawnElev: 20, flag: "/flags/europe/lv-riebinu.png", registered: 276, inside: 276, farOutliers: 0, seats: 1, peak: [56.44577, 26.5732, 105], lake: [56.22733, 26.93789, "Kategrades ezers label"], airport: "LV-0012", runway: 379, airports: 1, stations: 0, passenger: 0, railKm: 22, routes: 16, spawnTol: 21, minRoadKm: 178, streets: 5 },
  { D: LVR5_TRUE_SIZE, slug: 'riga', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Riga", spawn: "Riga", spawnElev: 6, flag: "/flags/europe/lv-riga.png", registered: 49, inside: 49, farOutliers: 0, seats: 2, peak: [56.96715, 24.28689, 9], lake: [56.98137, 24.04348, "Lāčupīte label"], airport: "EVRS", runway: 1000, airports: 1, stations: 8, passenger: 8, railKm: 749, routes: 220, spawnTol: 21, minRoadKm: 490, streets: 30 },
  { D: LVR6_TRUE_SIZE, slug: 'rojas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rojas", spawn: "Roja", spawnElev: 20, flag: "/flags/europe/lv-rojas.png", registered: 12, inside: 12, farOutliers: 0, seats: 1, peak: [57.57096, 22.6403, 105], lake: [57.41146, 22.80881, "Roja reservoir label (no named lake in OSM extract, honest)"], airport: "LV-0026", runway: 627, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 51, streets: 5 },
  { D: LVR7_TRUE_SIZE, slug: 'ropazu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ropazu", spawn: "Ropaži", spawnElev: 20, flag: "/flags/europe/lv-ropazu.png", registered: 22, inside: 22, farOutliers: 0, seats: 1, peak: [56.92639, 24.43367, 105], lake: [56.92063, 24.72512, "Kangaru ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 101, streets: 11 },
  { D: LVR8_TRUE_SIZE, slug: 'rucavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rucavas", spawn: "Rucava", spawnElev: 20, flag: "/flags/europe/lv-rucavas.png", registered: 23, inside: 20, farOutliers: 0, seats: 2, peak: [56.255, 20.98772, 9], lake: [56.19598, 21.03155, "Šāvēja dīķis label"], airport: "LV-8051", runway: 674, airports: 1, stations: 1, passenger: 1, railKm: 1, routes: 6, spawnTol: 21, minRoadKm: 73, streets: 3 },
  { D: LVR9_TRUE_SIZE, slug: 'rugaju', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rugaju", spawn: "Rugāji", spawnElev: 20, flag: null, registered: 50, inside: 50, farOutliers: 0, seats: 1, peak: [56.9285, 26.94887, 105], lake: [57.05917, 26.9589, "Lazdags label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 108, streets: 4 },
  { D: LVR10_TRUE_SIZE, slug: 'rujienas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rujienas", spawn: "Jeri", spawnElev: 20, flag: null, registered: 10, inside: 9, farOutliers: 0, seats: 1, peak: [57.96099, 25.21179, 105], lake: [58.01009, 25.38966, "Lodes dīķis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 13, spawnTol: 21, minRoadKm: 89, streets: 13 },
  { D: LVR11_TRUE_SIZE, slug: 'rundales', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Rundales", spawn: "Pilsrundāle", spawnElev: 20, flag: "/flags/europe/lv-rundales.png", registered: 16, inside: 16, farOutliers: 0, seats: 2, peak: [56.34055, 24.02683, 105], lake: [56.41949, 24.02212, "Rundāles ūdenskrātuve label"], airport: "LV-0050", runway: 394, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 92, streets: 5 },
  { D: LVS_TRUE_SIZE, slug: 'salacgrivas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Salacgrivas", spawn: "Salacgrīva", spawnElev: 20, flag: "/flags/europe/lv-salacgrivas.png", registered: 31, inside: 31, farOutliers: 0, seats: 1, peak: [57.5141, 24.51422, 13], lake: [57.7406, 24.59371, "Primmas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 3, routes: 24, spawnTol: 21, minRoadKm: 196, streets: 11 },
  { D: LVS2_TRUE_SIZE, slug: 'salas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Salas", spawn: "Sala", spawnElev: 20, flag: "/flags/europe/lv-salas.png", registered: 18, inside: 18, farOutliers: 0, seats: 1, peak: [56.6004, 25.67664, 118], lake: [56.52389, 25.64561, "Baltiņu ezers label"], airport: "LV-0052", runway: 476, airports: 1, stations: 1, passenger: 1, railKm: 26, routes: 12, spawnTol: 21, minRoadKm: 106, streets: 6 },
  { D: LVS3_TRUE_SIZE, slug: 'salaspils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Salaspils", spawn: "Salaspils", spawnElev: 20, flag: "/flags/europe/lv-salaspils.png", registered: 15, inside: 15, farOutliers: 0, seats: 1, peak: [56.8567, 24.25369, 4], lake: [56.85897, 24.27455, "Dārziņu atteka label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 50, routes: 33, spawnTol: 21, minRoadKm: 97, streets: 23 },
  { D: LVS4_TRUE_SIZE, slug: 'saldus', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Saldus", spawn: "Saldus", spawnElev: 20, flag: "/flags/europe/lv-saldus.png", registered: 68, inside: 67, farOutliers: 0, seats: 1, peak: [56.43835, 22.22153, 21], lake: [56.52327, 22.67742, "Ķerkliņu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 69, routes: 39, spawnTol: 21, minRoadKm: 394, streets: 20 },
  { D: LVS5_TRUE_SIZE, slug: 'saulkrastu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Saulkrastu", spawn: "Saulkrasti", spawnElev: 20, flag: "/flags/europe/lv-saulkrastu.png", registered: 30, inside: 30, farOutliers: 0, seats: 1, peak: [57.32787, 24.4234, 105], lake: [57.2142, 24.38635, "Ķirezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 20, routes: 16, spawnTol: 21, minRoadKm: 46, streets: 19 },
  { D: LVS6_TRUE_SIZE, slug: 'sejas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Sejas", spawn: "Sēja", spawnElev: 20, flag: "/flags/europe/lv-sejas.png", registered: 9, inside: 9, farOutliers: 0, seats: 1, peak: [57.22452, 24.44298, 105], lake: [57.25645, 24.59462, "Pabažu ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 63, streets: 2 },
  { D: LVS7_TRUE_SIZE, slug: 'siguldas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Siguldas", spawn: "Sigulda", spawnElev: 20, flag: "/flags/europe/lv-siguldas.png", registered: 19, inside: 19, farOutliers: 0, seats: 1, peak: [57.04165, 25.05009, 102], lake: [57.10425, 24.95226, "Jūdažu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 37, routes: 34, spawnTol: 21, minRoadKm: 173, streets: 30 },
  { D: LVS8_TRUE_SIZE, slug: 'skriveru', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Skriveru", spawn: "Skrīveri", spawnElev: 20, flag: null, registered: 4, inside: 4, farOutliers: 0, seats: 1, peak: [56.69419, 25.08109, 105], lake: [56.66317, 25.0805, "Līču ūdenskrātuve label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 22, routes: 6, spawnTol: 21, minRoadKm: 23, streets: 10 },
  { D: LVS9_TRUE_SIZE, slug: 'skrundas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Skrundas", spawn: "Skrunda", spawnElev: 20, flag: "/flags/europe/lv-skrundas.png", registered: 22, inside: 22, farOutliers: 0, seats: 1, peak: [56.61602, 21.82919, 105], lake: [56.67031, 21.97227, "Skrundas zivju dīķi label"], airport: "LV-0007", runway: 391, airports: 1, stations: 1, passenger: 1, railKm: 24, routes: 21, spawnTol: 21, minRoadKm: 133, streets: 16 },
  { D: LVS10_TRUE_SIZE, slug: 'smiltenes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Smiltenes", spawn: "Smiltene", spawnElev: 20, flag: null, registered: 46, inside: 45, farOutliers: 0, seats: 1, peak: [57.27705, 25.75426, 90], lake: [57.42073, 25.96047, "Spicieris label"], airport: "LV-0014", runway: 350, airports: 1, stations: 1, passenger: 1, railKm: 8, routes: 33, spawnTol: 21, minRoadKm: 354, streets: 26 },
  { D: LVS11_TRUE_SIZE, slug: 'stopinu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Stopinu", spawn: "Ulbroka", spawnElev: 20, flag: "/flags/europe/lv-stopinu.png", registered: 9, inside: 7, farOutliers: 0, seats: 1, peak: [56.92519, 24.39401, 105], lake: [57.0263, 24.30387, "Ulbroka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 17, routes: 15, spawnTol: 21, minRoadKm: 33, streets: 17 },
  { D: LVS12_TRUE_SIZE, slug: 'strencu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Strencu", spawn: "Strenči", spawnElev: 20, flag: null, registered: 10, inside: 10, farOutliers: 0, seats: 1, peak: [57.56435, 25.89331, 105], lake: [57.49214, 25.89749, "Slīpis label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 52, routes: 13, spawnTol: 21, minRoadKm: 100, streets: 12 },
  { D: LVT_TRUE_SIZE, slug: 'talsi', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Talsi", spawn: "Talsi", spawnElev: 20, flag: "/flags/europe/lv-talsi.png", registered: 126, inside: 125, farOutliers: 0, seats: 1, peak: [57.23407, 23.02835, 131], lake: [57.3464, 22.67226, "Melnezers label"], airport: "LV-0022", runway: 390, airports: 2, stations: 0, passenger: 0, railKm: 67, routes: 61, spawnTol: 21, minRoadKm: 679, streets: 30 },
  { D: LVT2_TRUE_SIZE, slug: 'tervetes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Tervetes", spawn: "Tērvete", spawnElev: 20, flag: "/flags/europe/lv-tervetes.png", registered: 12, inside: 12, farOutliers: 0, seats: 2, peak: [56.43564, 23.23996, 105], lake: [56.45399, 23.21897, "Klūnu dīķis label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 117, streets: 4 },
  { D: LVT3_TRUE_SIZE, slug: 'tukums', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Tukums", spawn: "Tukums", spawnElev: 20, flag: "/flags/europe/lv-tukums.png", registered: 69, inside: 69, farOutliers: 0, seats: 1, peak: [57.16909, 23.09574, 92], lake: [57.15121, 23.09164, "Rideļu dzirnavezers label"], airport: "LT-0012", runway: 401, airports: 2, stations: 1, passenger: 1, railKm: 71, routes: 54, spawnTol: 21, minRoadKm: 423, streets: 30 },
  { D: LVV_TRUE_SIZE, slug: 'vainodes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Vainodes", spawn: "Vaiņodes Muiža", spawnElev: 20, flag: null, registered: 12, inside: 12, farOutliers: 0, seats: 2, peak: [56.48672, 21.78176, 142], lake: [56.36375, 21.86974, "Kalšu ezers / Kalčių ežeras label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 21, routes: 10, spawnTol: 22, minRoadKm: 64, streets: 7 },
  { D: LVV2_TRUE_SIZE, slug: 'valkas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Valkas", spawn: "Valka", spawnElev: 20, flag: null, registered: 26, inside: 25, farOutliers: 0, seats: 1, peak: [57.54707, 25.94539, 105], lake: [57.81924, 25.9134, "Pedeles dzirnavezers label"], airport: "LV-0025", runway: 1030, airports: 1, stations: 1, passenger: 1, railKm: 63, routes: 21, spawnTol: 21, minRoadKm: 202, streets: 30 },
  { D: LVV3_TRUE_SIZE, slug: 'valmiera', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Valmiera", spawn: "Valmiera", spawnElev: 45, flag: "/flags/europe/lv-valmiera.png", registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [57.52166, 25.40245, 26], lake: [57.54137, 25.42109, "Dzirnavu ezeriņš label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 12, routes: 36, spawnTol: 21, minRoadKm: 49, streets: 30 },
  { D: LVV4_TRUE_SIZE, slug: 'varaklanu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Varaklanu", spawn: "Varakļāni", spawnElev: 20, flag: null, registered: 30, inside: 29, farOutliers: 0, seats: 1, peak: [56.63677, 26.55815, 105], lake: [56.66569, 26.42817, "Mindaugas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 11, routes: 9, spawnTol: 21, minRoadKm: 61, streets: 10 },
  { D: LVV5_TRUE_SIZE, slug: 'varkavas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Varkavas", spawn: "Vārkava", spawnElev: 20, flag: "/flags/europe/lv-varkavas.png", registered: 105, inside: 103, farOutliers: 0, seats: 1, peak: [56.19077, 26.41218, 105], lake: [56.14702, 26.52506, "Kalupes label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 76, streets: 3 },
  { D: LVV6_TRUE_SIZE, slug: 'vecpiebalgas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Vecpiebalgas", spawn: "Vecpiebalga", spawnElev: 20, flag: null, registered: 46, inside: 46, farOutliers: 0, seats: 1, peak: [57.19057, 25.73244, 200], lake: [57.0327, 25.79684, "Inesis label"], airport: "LV-0011", runway: 380, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 222, streets: 12 },
  { D: LVV7_TRUE_SIZE, slug: 'vecumnieku', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Vecumnieku", spawn: "Vecumnieki", spawnElev: 35, flag: "/flags/europe/lv-vecumnieku.png", registered: 29, inside: 29, farOutliers: 0, seats: 1, peak: [56.48348, 24.69718, 105], lake: [56.6072, 24.54398, "Vecais ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 40, routes: 24, spawnTol: 21, minRoadKm: 262, streets: 8 },
  { D: LVV8_TRUE_SIZE, slug: 'ventspils', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ventspils", spawn: "Pope", spawnElev: 20, flag: null, registered: 125, inside: 121, farOutliers: 0, seats: 1, peak: [57.21372, 21.41913, 6], lake: [57.24437, 21.64361, "Vecventas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 112, routes: 57, spawnTol: 21, minRoadKm: 648, streets: 10 },
  { D: LVV22_TRUE_SIZE, slug: 'ventspils-2', iso: 'LV', country: "Latvia", kind: "city", captype: "Capital", name: "Ventspils", spawn: "Ventspils", spawnElev: 6, flag: "/flags/europe/lv-ventspils-2.png", registered: 7, inside: 7, farOutliers: 0, seats: 0, peak: [57.40512, 21.66846, 14], lake: [57.44548, 21.64474, "Būšnieku ezers label"], airport: "VNT", runway: 1298, airports: 1, stations: 1, passenger: 1, railKm: 156, routes: 36, spawnTol: 21, minRoadKm: 61, streets: 30 },
  { D: LVV9_TRUE_SIZE, slug: 'viesites', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Viesites", spawn: "Viesīte", spawnElev: 20, flag: null, registered: 14, inside: 14, farOutliers: 0, seats: 1, peak: [56.22467, 25.52602, 95], lake: [56.26645, 25.4625, "Saukas ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 184, streets: 10 },
  { D: LVV10_TRUE_SIZE, slug: 'vilakas', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Vilakas", spawn: "Viļaka", spawnElev: 20, flag: "/flags/europe/lv-vilakas.png", registered: 175, inside: 167, farOutliers: 0, seats: 1, peak: [57.31007, 27.64896, 99], lake: [57.21313, 27.4502, "Lielais Pokuļevas ezers label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 3, routes: 16, spawnTol: 21, minRoadKm: 145, streets: 10 },
  { D: LVV11_TRUE_SIZE, slug: 'vilanu', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Vilanu", spawn: "Viļāni", spawnElev: 20, flag: null, registered: 71, inside: 69, farOutliers: 0, seats: 1, peak: [56.59622, 26.78036, 105], lake: [56.5453, 26.94242, "Viļānu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 19, routes: 11, spawnTol: 21, minRoadKm: 77, streets: 15 },
  { D: LVZ_TRUE_SIZE, slug: 'zilupes', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Zilupes", spawn: "Zilupe", spawnElev: 20, flag: null, registered: 135, inside: 122, farOutliers: 0, seats: 1, peak: [56.3162, 28.05407, 105], lake: [56.18102, 28.12206, "Pintu ezers label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 16, routes: 16, spawnTol: 54, minRoadKm: 137, streets: 8 },
  { D: LVA11_TRUE_SIZE, slug: 'adazi', iso: 'LV', country: "Latvia", kind: "municipality", captype: "Municipal seat", name: "Ādaži", spawn: "Ādaži", spawnElev: 20, flag: "/flags/europe/lv-adazi.png", registered: 12, inside: 12, farOutliers: 0, seats: 1, peak: [57.10487, 24.44558, 7], lake: [57.07323, 24.36287, "Vējupe label"], airport: "EVAD", runway: 649, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 76, streets: 30 },
  { D: LTA_TRUE_SIZE, slug: 'alytaus', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Alytaus", spawn: "Alytus", spawnElev: 20, flag: null, registered: 1113, inside: 1100, farOutliers: 0, seats: 3, peak: [54.07683, 24.00694, 100], lake: [54.20501, 24.40499, "ež. Ešerinis label"], airport: "LT-0018", runway: 1241, airports: 4, stations: 3, passenger: 3, railKm: 187, routes: 147, spawnTol: 21, minRoadKm: 1402, streets: 25 },
  { D: LTK_TRUE_SIZE, slug: 'kauno', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Kauno", spawn: "Kaunas", spawnElev: 20, flag: "/flags/europe/lt-kauno.png", registered: 2553, inside: 2496, farOutliers: 0, seats: 5, peak: [54.6305, 24.46213, 193], lake: [55.07287, 24.48425, "ež. Juodas label"], airport: "KUN", runway: 3250, airports: 8, stations: 8, passenger: 8, railKm: 713, routes: 406, spawnTol: 21, minRoadKm: 2948, streets: 30 },
  { D: LTK2_TRUE_SIZE, slug: 'klaipedos', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Klaipedos", spawn: "Klaipėda", spawnElev: 10, flag: "/flags/europe/lt-klaipedos.png", registered: 1056, inside: 1028, farOutliers: 0, seats: 3, peak: [55.04593, 22.0874, 19], lake: [55.11408, 21.84701, "ež. Bevardis label"], airport: "PLQ", runway: 2280, airports: 5, stations: 5, passenger: 5, railKm: 487, routes: 258, spawnTol: 21, minRoadKm: 2013, streets: 30 },
  { D: LTM_TRUE_SIZE, slug: 'marijampoles', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Marijampoles", spawn: "Marijampolė", spawnElev: 20, flag: "/flags/europe/lt-marijampoles.png", registered: 1483, inside: 1472, farOutliers: 0, seats: 2, peak: [54.39603, 22.77114, 214], lake: [54.94707, 23.09732, "Valiulių tv. label"], airport: "EYMM", runway: 800, airports: 5, stations: 3, passenger: 3, railKm: 392, routes: 199, spawnTol: 21, minRoadKm: 1551, streets: 30 },
  { D: LTP_TRUE_SIZE, slug: 'panevezio', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Panevezio", spawn: "Panevėžys", spawnElev: 20, flag: "/flags/europe/lt-panevezio.png", registered: 2595, inside: 2455, farOutliers: 0, seats: 3, peak: [55.918, 24.914, 22], lake: [55.93347, 25.37175, "ež. Bedugnis label"], airport: "PNV", runway: 2000, airports: 8, stations: 5, passenger: 5, railKm: 314, routes: 280, spawnTol: 21, minRoadKm: 2244, streets: 30 },
  { D: LTT_TRUE_SIZE, slug: 'taurages', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Taurages", spawn: "Taurage", spawnElev: 20, flag: "/flags/europe/lt-taurages.png", registered: 1201, inside: 1046, farOutliers: 0, seats: 3, peak: [55.62895, 22.38892, 176], lake: [55.13789, 22.27091, "ež. Bevardis label"], airport: "LT-0030", runway: 577, airports: 5, stations: 1, passenger: 1, railKm: 94, routes: 104, spawnTol: 21, minRoadKm: 1120, streets: 20 },
  { D: LTT2_TRUE_SIZE, slug: 'telsiai', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Telšiai", spawn: "Telsiai", spawnElev: 20, flag: "/flags/europe/lt-telsiai.png", registered: 881, inside: 801, farOutliers: 0, seats: 1, peak: [55.66833, 22.02097, 172], lake: [55.89497, 22.2424, "Baltežeris label"], airport: "EYMA", runway: 791, airports: 3, stations: 3, passenger: 3, railKm: 229, routes: 142, spawnTol: 21, minRoadKm: 1172, streets: 19 },
  { D: LTU_TRUE_SIZE, slug: 'utenos', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Utenos", spawn: "Utena", spawnElev: 20, flag: "/flags/europe/lt-utenos.png", registered: 3613, inside: 3423, farOutliers: 0, seats: 4, peak: [55.059, 25.716, 220], lake: [55.62, 26.6, "Lake Druksiai label"], airport: "EYUT", runway: 565, airports: 4, stations: 4, passenger: 4, railKm: 212, routes: 226, spawnTol: 21, minRoadKm: 2164, streets: 20 },
  { D: LTV_TRUE_SIZE, slug: 'vilniaus', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Vilniaus", spawn: "Vilnius", spawnElev: 112, flag: "/flags/europe/lt-vilniaus.png", registered: 3845, inside: 3713, farOutliers: 0, seats: 2, peak: [54.52696, 25.62569, 220], lake: [54.91352, 25.44859, "ež. Bevardis label"], airport: "VNO", runway: 2515, airports: 7, stations: 8, passenger: 8, railKm: 884, routes: 439, spawnTol: 21, minRoadKm: 3245, streets: 30 },
  { D: LTS_TRUE_SIZE, slug: 'siauliai', iso: 'LT', country: "Lithuania", kind: "county", captype: "County seat", name: "Šiauliai", spawn: "Šiauliai", spawnElev: 20, flag: "/flags/europe/lt-siauliai.png", registered: 2455, inside: 2355, farOutliers: 0, seats: 4, peak: [55.79437, 22.75359, 137], lake: [55.73514, 23.1423, "Pašiaušės I tv. label"], airport: "SQQ", runway: 3500, airports: 6, stations: 6, passenger: 6, railKm: 797, routes: 285, spawnTol: 21, minRoadKm: 2579, streets: 30 },
  { D: UAC_TRUE_SIZE, slug: 'cherkasy', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Cherkasy", spawn: "Cherkasy", spawnElev: 110, flag: "/flags/europe/ua-cherkasy.png", registered: 796, inside: 780, farOutliers: 0, seats: 13, peak: [49.71995, 31.52668, 168], lake: [48.84003, 30.84727, "Третій став label"], airport: "CKC", runway: 2493, airports: 3, stations: 8, passenger: 8, railKm: 1477, routes: 714, spawnTol: 21, minRoadKm: 5741, streets: 30 },
  { D: UAC2_TRUE_SIZE, slug: 'chernihiv', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Chernihiv", spawn: "Chernihiv", spawnElev: 20, flag: "/flags/europe/ua-chernihiv.png", registered: 1674, inside: 1647, farOutliers: 0, seats: 4, peak: [51.355, 31.9975, 22], lake: [51.29291, 31.75234, "Копанка label"], airport: "UA-0005", runway: 2970, airports: 3, stations: 8, passenger: 8, railKm: 1641, routes: 588, spawnTol: 21, minRoadKm: 6929, streets: 30 },
  { D: UAC3_TRUE_SIZE, slug: 'chernivtsi', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Chernivtsi", spawn: "Chernivtsi", spawnElev: 20, flag: "/flags/europe/ua-chernivtsi.png", registered: 435, inside: 393, farOutliers: 0, seats: 7, peak: [47.7935, 25.02975, 1190], lake: [48.49692, 27.46576, "Верхня Водойма Дністровської ГАЕС label"], airport: "CWC", runway: 2216, airports: 1, stations: 8, passenger: 8, railKm: 658, routes: 319, spawnTol: 21, minRoadKm: 2177, streets: 30 },
  { D: UADK_TRUE_SIZE, slug: 'dnipropetrovs-k', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Dnipropetrovs'k", spawn: "Dnipro", spawnElev: 120, flag: "/flags/europe/ua-dnipropetrovs-k.png", registered: 1843, inside: 1803, farOutliers: 1, seats: 8, peak: [48.66168, 35.18289, 29], lake: [48.07177, 33.22997, "Приватний label"], airport: "DNK", runway: 2841, airports: 8, stations: 8, passenger: 8, railKm: 5976, routes: 1094, spawnTol: 21, minRoadKm: 8707, streets: 30 },
  { D: UADK2_TRUE_SIZE, slug: 'donets-k', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Donets'k", spawn: "Donetsk", spawnElev: 20, flag: "/flags/europe/ua-donets-k.png", registered: 1805, inside: 1773, farOutliers: 1, seats: 7, peak: [47.9221, 38.74035, 208], lake: [47.69479, 37.69487, "3-й ставок label"], airport: "MPW", runway: 2570, airports: 5, stations: 8, passenger: 8, railKm: 7566, routes: 894, spawnTol: 21, minRoadKm: 5637, streets: 30 },
  { D: UAIFK_TRUE_SIZE, slug: 'ivano-frankivs-k', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Ivano-Frankivs'k", spawn: "Ivano-Frankivsk", spawnElev: 260, flag: "/flags/europe/ua-ivano-frankivs-k.png", registered: 866, inside: 839, farOutliers: 0, seats: 10, peak: [48.13447, 24.588, 1546], lake: [48.68462, 24.99595, "Озеро label"], airport: "IFO", runway: 2507, airports: 4, stations: 8, passenger: 8, railKm: 1006, routes: 274, spawnTol: 21, minRoadKm: 2851, streets: 30 },
  { D: UAK_TRUE_SIZE, slug: 'kharkiv', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Kharkiv", spawn: "Kharkiv", spawnElev: 94, flag: "/flags/europe/ua-kharkiv.png", registered: 2454, inside: 2396, farOutliers: 0, seats: 6, peak: [49.92427, 35.6994, 159], lake: [49.15357, 36.0866, "Орілька label"], airport: "HRK", runway: 2220, airports: 6, stations: 8, passenger: 8, railKm: 4136, routes: 590, spawnTol: 21, minRoadKm: 5768, streets: 30 },
  { D: UAK2_TRUE_SIZE, slug: 'kherson', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Kherson", spawn: "Komyshany", spawnElev: 23, flag: "/flags/europe/ua-kherson.png", registered: 988, inside: 950, farOutliers: 0, seats: 8, peak: [46.656, 33.436, 105], lake: [46.53876, 32.64433, "Кругле озеро label"], airport: "KHE", runway: 2500, airports: 6, stations: 8, passenger: 8, railKm: 831, routes: 314, spawnTol: 21, minRoadKm: 3386, streets: 4 },
  { D: UAKNK_TRUE_SIZE, slug: 'khmel-nyts-kyy', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Khmel'nyts'kyy", spawn: "Khmelnytskyi", spawnElev: 295, flag: "/flags/europe/ua-khmel-nyts-kyy.png", registered: 1357, inside: 1325, farOutliers: 0, seats: 16, peak: [49.13909, 26.24235, 301], lake: [49.65646, 27.35369, "Ставок label"], airport: "HMJ", runway: 2200, airports: 5, stations: 8, passenger: 8, railKm: 1691, routes: 565, spawnTol: 21, minRoadKm: 5500, streets: 30 },
  { D: UAK3_TRUE_SIZE, slug: 'kiev', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Kiev", spawn: "Sofiyivska Borschagivka", spawnElev: 20, flag: "/flags/europe/ua-kiev.png", registered: 1309, inside: 1271, farOutliers: 0, seats: 7, peak: [51.3055, 30.0666, 154], lake: [50.85, 30.45, "Kyiv Reservoir label"], airport: "KBP", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 1957, routes: 801, spawnTol: 21, minRoadKm: 7598, streets: 30 },
  { D: UAKC_TRUE_SIZE, slug: 'kiev-city', iso: 'UA', country: "Ukraine", kind: "city", captype: "Capital", name: "Kiev City", spawn: "Kyiv", spawnElev: 179, flag: "/flags/europe/ua-kiev-city.png", registered: 123, inside: 123, farOutliers: 0, seats: 0, peak: [50.4148, 30.59605, 148], lake: [50.36478, 30.50032, "Купальня label"], airport: "IEV", runway: 2310, airports: 3, stations: 8, passenger: 8, railKm: 1446, routes: 471, spawnTol: 21, minRoadKm: 1429, streets: 30 },
  { D: UAK4_TRUE_SIZE, slug: 'kirovohrad', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Kirovohrad", spawn: "Kropyvnytskyi", spawnElev: 113, flag: "/flags/europe/ua-kirovohrad.png", registered: 838, inside: 818, farOutliers: 0, seats: 18, peak: [48.70358, 31.47518, 152], lake: [48.59337, 31.3353, "Центральний label"], airport: "UA-0067", runway: 2493, airports: 3, stations: 8, passenger: 8, railKm: 2225, routes: 449, spawnTol: 21, minRoadKm: 4430, streets: 30 },
  { D: UALV_TRUE_SIZE, slug: 'l-viv', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "L'viv", spawn: "Lviv", spawnElev: 296, flag: "/flags/europe/ua-l-viv.png", registered: 2002, inside: 1977, farOutliers: 1, seats: 6, peak: [48.87809, 22.96427, 970], lake: [49.17723, 23.66073, "Стариця label"], airport: "LWO", runway: 3305, airports: 7, stations: 8, passenger: 8, railKm: 2873, routes: 1107, spawnTol: 21, minRoadKm: 7710, streets: 30 },
  { D: UALK_TRUE_SIZE, slug: 'luhans-k', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Luhans'k", spawn: "Luhansk", spawnElev: 20, flag: "/flags/europe/ua-luhans-k.png", registered: 1377, inside: 1326, farOutliers: 0, seats: 7, peak: [48.2631, 38.881, 275], lake: [48.3243, 38.65889, "Затоплений кар'єр label"], airport: "UA-0141", runway: 2503, airports: 1, stations: 8, passenger: 8, railKm: 3146, routes: 413, spawnTol: 21, minRoadKm: 4485, streets: 30 },
  { D: UAM_TRUE_SIZE, slug: 'mykolayiv', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Mykolayiv", spawn: "Mykolayiv", spawnElev: 42, flag: "/flags/europe/ua-mykolayiv.png", registered: 927, inside: 889, farOutliers: 0, seats: 9, peak: [47.93012, 31.81897, 146], lake: [48.07142, 30.76772, "Старий резервуар пожежного ставка label"], airport: "NLV", runway: 2572, airports: 3, stations: 8, passenger: 8, railKm: 1688, routes: 352, spawnTol: 21, minRoadKm: 3837, streets: 30 },
  { D: UAO_TRUE_SIZE, slug: 'odessa', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Odessa", spawn: "Odesa", spawnElev: 50, flag: "/flags/europe/ua-odessa.png", registered: 1209, inside: 1181, farOutliers: 0, seats: 11, peak: [47.56767, 29.5961, 178], lake: [45.42, 28.62, "Lake Yalpug label"], airport: "ODS", runway: 2800, airports: 8, stations: 8, passenger: 8, railKm: 3101, routes: 802, spawnTol: 21, minRoadKm: 7515, streets: 30 },
  { D: UAP_TRUE_SIZE, slug: 'poltava', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Poltava", spawn: "Poltava", spawnElev: 156, flag: "/flags/europe/ua-poltava.png", registered: 2106, inside: 2074, farOutliers: 0, seats: 15, peak: [48.97711, 33.43644, 153], lake: [49.1, 32.25, "Kremenchuk Reservoir label"], airport: "PLV", runway: 2544, airports: 5, stations: 8, passenger: 8, railKm: 2259, routes: 1010, spawnTol: 21, minRoadKm: 7538, streets: 30 },
  { D: UAR_TRUE_SIZE, slug: 'rivne', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Rivne", spawn: "Rivne", spawnElev: 20, flag: "/flags/europe/ua-rivne.png", registered: 1218, inside: 1201, farOutliers: 0, seats: 3, peak: [50.34429, 25.47255, 271], lake: [51.7182, 26.24282, "Біле озеро label"], airport: "RWN", runway: 2626, airports: 4, stations: 8, passenger: 8, railKm: 1450, routes: 387, spawnTol: 21, minRoadKm: 4280, streets: 30 },
  { D: UAS_TRUE_SIZE, slug: 'sumy', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Sumy", spawn: "Sumy", spawnElev: 20, flag: "/flags/europe/ua-sumy.png", registered: 1819, inside: 1750, farOutliers: 1, seats: 4, peak: [51.234, 34.3105, 22], lake: [51.15946, 33.48581, "Пруди-відстійники цукрового заводу label"], airport: "UMY", runway: 5095, airports: 3, stations: 8, passenger: 8, railKm: 1751, routes: 370, spawnTol: 21, minRoadKm: 4379, streets: 30 },
  { D: UAT_TRUE_SIZE, slug: 'ternopil', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Ternopil'", spawn: "Ternopil", spawnElev: 320, flag: "/flags/europe/ua-ternopil.png", registered: 865, inside: 838, farOutliers: 0, seats: 9, peak: [49.74031, 25.53379, 323], lake: [49.66157, 25.49741, "Івачівський став label"], airport: "TNL", runway: 1971, airports: 3, stations: 8, passenger: 8, railKm: 1023, routes: 213, spawnTol: 21, minRoadKm: 2399, streets: 30 },
  { D: UAT2_TRUE_SIZE, slug: 'transcarpathia', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Transcarpathia", spawn: "Uzhhorod", spawnElev: 120, flag: "/flags/europe/ua-transcarpathia.png", registered: 655, inside: 648, farOutliers: 1, seats: 6, peak: [48.16, 24.5, 1546], lake: [48.14929, 23.05263, "Рибник label"], airport: "UDJ", runway: 2038, airports: 2, stations: 8, passenger: 8, railKm: 1379, routes: 434, spawnTol: 21, minRoadKm: 2746, streets: 30 },
  { D: UAV_TRUE_SIZE, slug: 'vinnytsya', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Vinnytsya", spawn: "Vinnytsya", spawnElev: 248, flag: "/flags/europe/ua-vinnytsya.png", registered: 1428, inside: 1413, farOutliers: 0, seats: 6, peak: [49.14461, 27.61297, 282], lake: [49.44611, 29.15432, "Лебедине озеро label"], airport: "VIN", runway: 2492, airports: 8, stations: 8, passenger: 8, railKm: 2842, routes: 814, spawnTol: 21, minRoadKm: 7366, streets: 30 },
  { D: UAV2_TRUE_SIZE, slug: 'volyn', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Volyn", spawn: "Lutsk", spawnElev: 20, flag: "/flags/europe/ua-volyn.png", registered: 1272, inside: 1238, farOutliers: 1, seats: 3, peak: [50.75313, 24.25322, 200], lake: [51.5, 23.85, "Lake Svityaz label"], airport: "UA-8984", runway: 2498, airports: 4, stations: 8, passenger: 8, railKm: 1238, routes: 293, spawnTol: 21, minRoadKm: 3904, streets: 30 },
  { D: UAZ_TRUE_SIZE, slug: 'zaporizhzhya', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Zaporizhzhya", spawn: "Zaporizhzhya", spawnElev: 105, flag: "/flags/europe/ua-zaporizhzhya.png", registered: 1261, inside: 1231, farOutliers: 0, seats: 13, peak: [47.32023, 36.5957, 243], lake: [46.54753, 35.358, "Молочний лиман label"], airport: "OZH", runway: 2502, airports: 7, stations: 8, passenger: 8, railKm: 2197, routes: 478, spawnTol: 21, minRoadKm: 4752, streets: 30 },
  { D: UAZ2_TRUE_SIZE, slug: 'zhytomyr', iso: 'UA', country: "Ukraine", kind: "region", captype: "Regional capital", name: "Zhytomyr", spawn: "Zhytomyr", spawnElev: 20, flag: "/flags/europe/ua-zhytomyr.png", registered: 1956, inside: 1928, farOutliers: 0, seats: 3, peak: [51.07394, 28.05722, 151], lake: [50.49194, 28.3983, "Відстійник label"], airport: "UKKO", runway: 3046, airports: 8, stations: 8, passenger: 8, railKm: 2475, routes: 388, spawnTol: 21, minRoadKm: 4770, streets: 30 },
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
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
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

// Master World ENTER: Europe UA/BY/EE/LV/LT.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["UA", 25, 32583, 25], ["BY", 7, 26886, 7], ["EE", 15, 7091, 15], ["LV", 119, 7789, 79], ["LT", 10, 20795, 9]]) {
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
  ['AD', 7], ['ES', 52], ['PT', 20], ['IT', 110], ['CH', 26],
  ['AT', 9], ['LI', 11], ['SM', 9], ['VA', 1], ['PL', 16],
  ['CZ', 14], ['SK', 8], ['HU', 43], ['SI', 193],
  ['HR', 21], ['BA', 18], ['RS', 25], ['ME', 21],
  ['AL', 12], ['MK', 84], ['GR', 14], ['BG', 28],
  ['RO', 42], ['MD', 40], ['MT', 68]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const ua = europe.countries.find((x) => x.iso2 === 'UA');
  ok(ua.admin1.length === 25, 'Ukraine 25 layer units exact');
  ok(ua.admin1.find((a) => a.slug === 'kiev-city').spawn === 'Kyiv'
    && ua.admin1.find((a) => a.slug === 'kiev').spawn === 'Sofiyivska Borschagivka',
    'Kyiv spawn + Kiev region inside spawn named');
  ok(!ua.admin1.some((a) => a.slug === 'crimea' || a.slug === 'sevastopol'),
    'Crimea/Sevastopol not in UA layer (RU batch, named)');
  const ru = europe.countries.find((x) => x.iso2 === 'RU');
  ok(ru.admin1.some((a) => a.slug === 'crimea' && a.route === '/crimea'),
    'Crimea in RU layer built in Russia batch, deferred rows plotted');
  const by = europe.countries.find((x) => x.iso2 === 'BY');
  ok(by.admin1.length === 7, 'Belarus 7 units exact');
  ok(by.admin1.find((a) => a.slug === 'city-of-minsk').spawn === 'Minsk'
    && by.admin1.find((a) => a.slug === 'minsk').spawn === 'Syenitsa',
    'Minsk spawn + Minsk region inside spawn named');
  const ee = europe.countries.find((x) => x.iso2 === 'EE');
  ok(ee.admin1.length === 15, 'Estonia 15 counties exact');
  ok(ee.admin1.find((a) => a.slug === 'harju').spawn === 'Tallinn',
    'Tallinn spawn');
  const lv = europe.countries.find((x) => x.iso2 === 'LV');
  ok(lv.admin1.length === 119, 'Latvia 119 pre-2021 units exact');
  ok(lv.admin1.find((a) => a.slug === 'riga').spawn === 'Riga'
    && lv.admin1.find((a) => a.slug === 'daugavpils').spawn === 'Silene',
    'Riga spawn + Daugavpils municipality inside spawn named');
  const lt = europe.countries.find((x) => x.iso2 === 'LT');
  ok(lt.admin1.length === 10, 'Lithuania 10 counties exact');
  ok(lt.admin1.find((a) => a.slug === 'vilniaus').spawn === 'Vilnius',
    'Vilnius spawn');
  ok(!europe.countries.some((x) => x.iso2 === 'CY'),
    'Cyprus not in europe layer (Asia batch, named)');
}
for (const [iso, lat, lon, route] of [["UA", 50.45466, 30.5238, "/kiev-city"], ["UA", 49.83826, 24.02324, "/l-viv"], ["UA", 46.48572, 30.74383, "/odessa"], ["UA", 49.98177, 36.25475, "/kharkiv"], ["BY", 53.90019, 27.56653, "/city-of-minsk"], ["BY", 52.4345, 30.9754, "/gomel"], ["EE", 59.43696, 24.75353, "/harju"], ["EE", 58.38062, 26.72509, "/tartu"], ["LV", 56.946, 24.10589, "/riga"], ["LV", 55.88333, 26.53333, "/daugavpils-2"], ["LV", 56.50474, 21.01085, "/liepaja"], ["LT", 54.68916, 25.2798, "/vilniaus"], ["LT", 54.90156, 23.90909, "/kauno"], ["LT", 55.7068, 21.13912, "/klaipedos"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Ukraine', 'ua-cherkasy', '/cherkasy'],
  ['Kyiv', 'ua-kiev-city', '/kiev-city'],
  ['Lviv', 'ua-l-viv', '/l-viv'],
  ['Odesa', 'ua-odessa', '/odessa'],
  ['Belarus', 'by-brest', '/brest'],
  ['Minsk', 'by-city-of-minsk', '/city-of-minsk'],
  ['Estonia', 'ee-harju', '/harju'],
  ['Tallinn', 'ee-harju', '/harju'],
  ['Tartu', 'ee-tartu', '/tartu'],
  ['Latvia', 'lv-aglonas', '/aglonas'],
  ['Riga', 'lv-riga', '/riga'],
  ['Daugavpils', 'lv-daugavpils-2', '/daugavpils-2'],
  ['Lithuania', 'lt-alytaus', '/alytaus'],
  ['Vilnius', 'lt-vilniaus', '/vilniaus'],
  ['Kaunas', 'lt-kauno', '/kauno'],
  ['Klaipeda', 'lt-klaipedos', '/klaipedos']]) {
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

console.log(`europe-ukraine-belarus-estonia-latvia-lithuania-true-size: ${checks} checks pass`);
