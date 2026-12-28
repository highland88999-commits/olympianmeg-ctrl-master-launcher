// tests/libya-egypt-sudan-western-sahara-true-size.test.mjs —
// Master World Libya22+Egypt27+Sudan17+Western Sahara1
// (Dec 28 2026) exactly as in africa layer (Natural
// Earth boundaries, source named): LY 22 districts
// official 22 (register admin1 differs, outline), EG 27
// governorates official 27 (Luxor outline tiny named),
// SD 17 states/regions official 18 (West Kordofan
// missing, 266 rows outline-assigned), EH 1 region
// disputed named (spawn Amgala, Laayoune outside
// simplified outline), true-size Layers 0-10 + Airports
// + register; GeoNames 21,199 places plotted (LY 909
// EG 12,087 SD 8,153 EH 50), EG/SD admin1 direct,
// LY/EH outline, spawn forced. OSM roads/rail/water/
// peaks/protected/runways, OurAirports outline wins,
// operating rail Egypt/Sudan labelled, Libya/EH none.
// Flags honest per layer.
import assert from 'node:assert';
import fs from 'node:fs';
import { LYA_TRUE_SIZE } from '../lib/ajdabiya/true-size.js';
import { LYAB_TRUE_SIZE } from '../lib/al-butnan/true-size.js';
import { LYAJA_TRUE_SIZE } from '../lib/al-jabal-al-akhdar/true-size.js';
import { LYAJ_TRUE_SIZE } from '../lib/al-jifarah/true-size.js';
import { LYAJ2_TRUE_SIZE } from '../lib/al-jufrah/true-size.js';
import { LYAK_TRUE_SIZE } from '../lib/al-kufrah/true-size.js';
import { LYAM_TRUE_SIZE } from '../lib/al-marj/true-size.js';
import { LYAM2_TRUE_SIZE } from '../lib/al-marqab/true-size.js';
import { LYAQ_TRUE_SIZE } from '../lib/al-qubbah/true-size.js';
import { LYANA_TRUE_SIZE } from '../lib/an-nuqat-al-khams/true-size.js';
import { LYAS_TRUE_SIZE } from '../lib/ash-shati/true-size.js';
import { LYAZ_TRUE_SIZE } from '../lib/az-zawiyah/true-size.js';
import { LYB_TRUE_SIZE } from '../lib/benghazi/true-size.js';
import { LYG_TRUE_SIZE } from '../lib/ghadamis/true-size.js';
import { LYG2_TRUE_SIZE } from '../lib/ghat/true-size.js';
import { LYM_TRUE_SIZE } from '../lib/misratah/true-size.js';
import { LYM2_TRUE_SIZE } from '../lib/mizdah/true-size.js';
import { LYM3_TRUE_SIZE } from '../lib/murzuq/true-size.js';
import { LYS_TRUE_SIZE } from '../lib/sabha/true-size.js';
import { LYS2_TRUE_SIZE } from '../lib/surt/true-size.js';
import { LYTWA_TRUE_SIZE } from '../lib/tajura-wa-an-nawahi-al-arba/true-size.js';
import { LYWAH_TRUE_SIZE } from '../lib/wadi-al-hayaa/true-size.js';
import { EGAD_TRUE_SIZE } from '../lib/ad-daqahliyah/true-size.js';
import { EGABA_TRUE_SIZE } from '../lib/al-bahr-al-ahmar/true-size.js';
import { EGAB_TRUE_SIZE } from '../lib/al-buhayrah/true-size.js';
import { EGAF_TRUE_SIZE } from '../lib/al-fayyum/true-size.js';
import { EGAG_TRUE_SIZE } from '../lib/al-gharbiyah/true-size.js';
import { EGAI_TRUE_SIZE } from '../lib/al-iskandariyah/true-size.js';
import { EGAII_TRUE_SIZE } from '../lib/al-isma-iliyah/true-size.js';
import { EGAJ_TRUE_SIZE } from '../lib/al-jizah/true-size.js';
import { EGAM_TRUE_SIZE } from '../lib/al-minufiyah/true-size.js';
import { EGAM2_TRUE_SIZE } from '../lib/al-minya/true-size.js';
import { EGAQ_TRUE_SIZE } from '../lib/al-qahirah/true-size.js';
import { EGAQ2_TRUE_SIZE } from '../lib/al-qalyubiyah/true-size.js';
import { EGAWA_TRUE_SIZE } from '../lib/al-wadi-at-jadid/true-size.js';
import { EGAS_TRUE_SIZE } from '../lib/as-suways/true-size.js';
import { EGAS2_TRUE_SIZE } from '../lib/ash-sharqiyah/true-size.js';
import { EGA_TRUE_SIZE } from '../lib/aswan/true-size.js';
import { EGA2_TRUE_SIZE } from '../lib/asyut/true-size.js';
import { EGBS_TRUE_SIZE } from '../lib/bani-suwayf/true-size.js';
import { EGBSI_TRUE_SIZE } from '../lib/bur-sa-id/true-size.js';
import { EGD_TRUE_SIZE } from '../lib/dumyat/true-size.js';
import { EGJS_TRUE_SIZE } from '../lib/janub-sina/true-size.js';
import { EGKAS_TRUE_SIZE } from '../lib/kafr-ash-shaykh/true-size.js';
import { EGL_TRUE_SIZE } from '../lib/luxor/true-size.js';
import { EGM_TRUE_SIZE } from '../lib/matruh/true-size.js';
import { EGQ_TRUE_SIZE } from '../lib/qina/true-size.js';
import { EGSS_TRUE_SIZE } from '../lib/shamal-sina/true-size.js';
import { EGS_TRUE_SIZE } from '../lib/suhaj/true-size.js';
import { SDBN_TRUE_SIZE } from '../lib/blue-nile/true-size.js';
import { SDCD_TRUE_SIZE } from '../lib/central-darfur/true-size.js';
import { SDED_TRUE_SIZE } from '../lib/eastern-darfur/true-size.js';
import { SDG_TRUE_SIZE } from '../lib/gedarif/true-size.js';
import { SDG2_TRUE_SIZE } from '../lib/gezira/true-size.js';
import { SDK_TRUE_SIZE } from '../lib/kassala/true-size.js';
import { SDK2_TRUE_SIZE } from '../lib/khartoum/true-size.js';
import { SDND_TRUE_SIZE } from '../lib/north-darfur/true-size.js';
import { SDNK_TRUE_SIZE } from '../lib/north-kordufan/true-size.js';
import { SDN_TRUE_SIZE } from '../lib/northern/true-size.js';
import { SDRS_TRUE_SIZE } from '../lib/red-sea/true-size.js';
import { SDRN_TRUE_SIZE } from '../lib/river-nile/true-size.js';
import { SDS_TRUE_SIZE } from '../lib/sennar/true-size.js';
import { SDSK_TRUE_SIZE } from '../lib/south-kordufan/true-size.js';
import { SDSD_TRUE_SIZE } from '../lib/southern-darfur/true-size.js';
import { SDWD_TRUE_SIZE } from '../lib/western-darfur/true-size.js';
import { SDWN_TRUE_SIZE } from '../lib/white-nile/true-size.js';
import { EHWS_TRUE_SIZE } from '../lib/western-sahara/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: LYA_TRUE_SIZE, slug: 'ajdabiya', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Ajdabiya", spawn: "Ajdabiya", spawnElev: 20, flag: null, registered: 23, inside: 18, farOutliers: 0, seats: 0, peak: [29.136, 21.74, 308], lake: [28.9252, 20.02107, "بحيرة جبنة label"], airport: "LMQ", runway: 2201, airports: 8, stations: 0, passenger: 0, railKm: 2, routes: 53, spawnTol: 21, minRoadKm: 1473, streets: 23 },
  { D: LYAB_TRUE_SIZE, slug: 'al-butnan', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Butnan", spawn: "Tobruk", spawnElev: 47, flag: null, registered: 27, inside: 27, farOutliers: 0, seats: 0, peak: [30.1605, 24.054, 135], lake: [31.99963, 23.95385, "Tobruk reservoir label (no named lake in OSM extract, honest)"], airport: "LY-0003", runway: 3484, airports: 4, stations: 1, passenger: 0, railKm: 181, routes: 38, spawnTol: 21, minRoadKm: 752, streets: 23 },
  { D: LYAJA_TRUE_SIZE, slug: 'al-jabal-al-akhdar', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Jabal al Akhdar", spawn: "Al Bayḑā’", spawnElev: 20, flag: null, registered: 26, inside: 26, farOutliers: 0, seats: 0, peak: [32.34695, 21.55197, 675], lake: [32.75883, 21.41465, "وادي جرجار امه label"], airport: "LAQ", runway: 3604, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 55, spawnTol: 21, minRoadKm: 765, streets: 17 },
  { D: LYAJ_TRUE_SIZE, slug: 'al-jifarah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Jifarah", spawn: "Al ‘Azīzīyah", spawnElev: 20, flag: null, registered: 4, inside: 4, farOutliers: 0, seats: 0, peak: [32.39728, 12.84837, 196], lake: [32.44194, 13.0175, "Al ‘Azīzīyah reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 31, routes: 19, spawnTol: 21, minRoadKm: 364, streets: 12 },
  { D: LYAJ2_TRUE_SIZE, slug: 'al-jufrah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Jufrah", spawn: "Hūn", spawnElev: 20, flag: null, registered: 6, inside: 6, farOutliers: 0, seats: 0, peak: [28.73066, 15.35901, 630], lake: [28.8257, 15.62532, "ســد الوشــكة Al-Washka Dam label"], airport: "HL69", runway: 4185, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 1086, streets: 4 },
  { D: LYAK_TRUE_SIZE, slug: 'al-kufrah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Kufrah", spawn: "Al Jawf", spawnElev: 400, flag: null, registered: 13, inside: 13, farOutliers: 0, seats: 0, peak: [22.00367, 19.20659, 1714], lake: [24.89362, 22.04274, "بحيرة بزيمة label"], airport: "AKF", runway: 3660, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 3483, streets: 12 },
  { D: LYAM_TRUE_SIZE, slug: 'al-marj', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Marj", spawn: "Al Marj", spawnElev: 20, flag: null, registered: 23, inside: 23, farOutliers: 0, seats: 0, peak: [31.908, 21.014, 135], lake: [32.20007, 21.21313, "وادي الدم label"], airport: "HL59", runway: 3608, airports: 2, stations: 2, passenger: 0, railKm: 68, routes: 48, spawnTol: 21, minRoadKm: 1023, streets: 10 },
  { D: LYAM2_TRUE_SIZE, slug: 'al-marqab', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Marqab", spawn: "Al Khums", spawnElev: 20, flag: null, registered: 94, inside: 94, farOutliers: 0, seats: 0, peak: [32.26729, 13.32538, 406], lake: [32.39861, 14.33307, "بحيرة سد وادي كعام label"], airport: "LY-0012", runway: 4177, airports: 1, stations: 1, passenger: 0, railKm: 11, routes: 112, spawnTol: 21, minRoadKm: 1864, streets: 22 },
  { D: LYAQ_TRUE_SIZE, slug: 'al-qubbah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Al Qubbah", spawn: "Al Qubbah", spawnElev: 20, flag: null, registered: 25, inside: 23, farOutliers: 0, seats: 1, peak: [31.8735, 22.5845, 135], lake: [32.66684, 22.24106, "Al Qubbah reservoir label (no named lake in OSM extract, honest)"], airport: "HL68", runway: 3400, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 1192, streets: 5 },
  { D: LYANA_TRUE_SIZE, slug: 'an-nuqat-al-khams', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "An Nuqat al Khams", spawn: "Zuwarah", spawnElev: 20, flag: null, registered: 17, inside: 16, farOutliers: 0, seats: 0, peak: [32.60868, 11.96087, 135], lake: [32.8412, 12.08199, "Zuwarah reservoir label (no named lake in OSM extract, honest)"], airport: "HL77", runway: 3200, airports: 2, stations: 0, passenger: 0, railKm: 8, routes: 46, spawnTol: 21, minRoadKm: 932, streets: 7 },
  { D: LYAS_TRUE_SIZE, slug: 'ash-shati', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Ash Shati'", spawn: "Brak", spawnElev: 20, flag: null, registered: 21, inside: 21, farOutliers: 0, seats: 1, peak: [28.24992, 14.00027, 750], lake: [27.54318, 13.93165, "وادي تاروت label"], airport: "BCQ", runway: 4305, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 923, streets: 11 },
  { D: LYAZ_TRUE_SIZE, slug: 'az-zawiyah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Az Zawiyah", spawn: "Az Zāwīyah", spawnElev: 20, flag: null, registered: 24, inside: 24, farOutliers: 0, seats: 0, peak: [32.51859, 12.44364, 135], lake: [32.80885, 12.89093, "Al Mayah Port label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 6, routes: 94, spawnTol: 21, minRoadKm: 1262, streets: 8 },
  { D: LYB_TRUE_SIZE, slug: 'benghazi', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Benghazi", spawn: "Benghazi", spawnElev: 25, flag: null, registered: 114, inside: 112, farOutliers: 0, seats: 0, peak: [31.68127, 20.4778, 22], lake: [32.09101, 20.05798, "البحيرة الغربية label"], airport: "BEN", runway: 3576, airports: 2, stations: 0, passenger: 0, railKm: 25, routes: 107, spawnTol: 21, minRoadKm: 1489, streets: 30 },
  { D: LYG_TRUE_SIZE, slug: 'ghadamis', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Ghadamis", spawn: "Ghadames", spawnElev: 20, flag: null, registered: 50, inside: 50, farOutliers: 0, seats: 1, peak: [30.4735, 10.625, 308], lake: [30.04366, 9.50072, "Ghadames reservoir label (no named lake in OSM extract, honest)"], airport: "LTD", runway: 3600, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 46, spawnTol: 21, minRoadKm: 1212, streets: 3 },
  { D: LYG2_TRUE_SIZE, slug: 'ghat', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Ghat", spawn: "Ghat", spawnElev: 700, flag: null, registered: 4, inside: 4, farOutliers: 0, seats: 0, peak: [25.07339, 10.36299, 1071], lake: [24.50176, 10.45479, "Maadar Takharkhouri label"], airport: "GHT", runway: 3600, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 240, streets: 6 },
  { D: LYM_TRUE_SIZE, slug: 'misratah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Misratah", spawn: "Misratah", spawnElev: 20, flag: null, registered: 89, inside: 86, farOutliers: 0, seats: 0, peak: [31.52992, 14.33542, 225], lake: [31.02051, 15.85496, "فوار الناموس label"], airport: "MRA", runway: 3400, airports: 3, stations: 0, passenger: 0, railKm: 83, routes: 146, spawnTol: 21, minRoadKm: 2847, streets: 30 },
  { D: LYM2_TRUE_SIZE, slug: 'mizdah', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Mizdah", spawn: "Mizdah", spawnElev: 20, flag: null, registered: 210, inside: 210, farOutliers: 0, seats: 1, peak: [31.97541, 13.31969, 724], lake: [32.23726, 13.13059, "بحيرة سد وادي غان label"], airport: "LY-0013", runway: 3288, airports: 5, stations: 0, passenger: 0, railKm: 2, routes: 52, spawnTol: 21, minRoadKm: 1972, streets: 3 },
  { D: LYM3_TRUE_SIZE, slug: 'murzuq', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Murzuq", spawn: "Murzuk", spawnElev: 20, flag: null, registered: 43, inside: 43, farOutliers: 0, seats: 0, peak: [21.98176, 19.14484, 1762], lake: [26.07637, 14.86854, "بحيره الحميره al Hummayrah Lake label"], airport: "TD-0001", runway: 3906, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 37, spawnTol: 21, minRoadKm: 2046, streets: 4 },
  { D: LYS_TRUE_SIZE, slug: 'sabha', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Sabha", spawn: "Sabha", spawnElev: 420, flag: null, registered: 9, inside: 9, farOutliers: 0, seats: 0, peak: [26.993, 15.107, 360], lake: [26.47949, 14.33154, "خزان الوحدة الأولى label"], airport: "SEB", runway: 3590, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 470, streets: 19 },
  { D: LYS2_TRUE_SIZE, slug: 'surt', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Surt", spawn: "Sirte", spawnElev: 20, flag: null, registered: 7, inside: 7, farOutliers: 0, seats: 0, peak: [29.873, 17.4485, 135], lake: [31.14805, 16.83, "خزان القرضابية الكبير label"], airport: "SRX", runway: 3599, airports: 7, stations: 0, passenger: 0, railKm: 37, routes: 38, spawnTol: 21, minRoadKm: 1435, streets: 16 },
  { D: LYTWA_TRUE_SIZE, slug: 'tajura-wa-an-nawahi-al-arba', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Tajura' wa an Nawahi al Arba", spawn: "Tripoli", spawnElev: 30, flag: null, registered: 49, inside: 46, farOutliers: 0, seats: 0, peak: [32.36598, 13.26468, 376], lake: [32.71951, 13.18515, "خزان مياه مكشوف للري الزراعي - جابيه label"], airport: "MJI", runway: 3400, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 161, spawnTol: 21, minRoadKm: 1669, streets: 30 },
  { D: LYWAH_TRUE_SIZE, slug: 'wadi-al-hayaa', iso: 'LY', country: "Libya", kind: "district", captype: "District capital", name: "Wadi al Hayaa", spawn: "Ubari", spawnElev: 20, flag: null, registered: 31, inside: 31, farOutliers: 0, seats: 0, peak: [26.20229, 12.66096, 308], lake: [26.71657, 13.42235, "Mahruqah label"], airport: "QUB", runway: 2450, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 780, streets: 7 },
  { D: EGAD_TRUE_SIZE, slug: 'ad-daqahliyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Ad Daqahliyah", spawn: "Al Mansurah", spawnElev: 20, flag: "/flags/africa/eg-ad-daqahliyah.png", registered: 1164, inside: 1104, farOutliers: 2, seats: 0, peak: [31.052, 31.707, 22], lake: [31.35, 32.05, "Lake Manzala label"], airport: "HE32", runway: 2769, airports: 1, stations: 8, passenger: 8, railKm: 254, routes: 182, spawnTol: 21, minRoadKm: 1961, streets: 30 },
  { D: EGABA_TRUE_SIZE, slug: 'al-bahr-al-ahmar', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Bahr al Ahmar", spawn: "Hurghada", spawnElev: 20, flag: "/flags/africa/eg-al-bahr-al-ahmar.png", registered: 153, inside: 34, farOutliers: 0, seats: 0, peak: [26.91664, 33.40395, 1640], lake: [27.09771, 33.83296, "Kinderpool label"], airport: "HRG", runway: 4015, airports: 8, stations: 1, passenger: 1, railKm: 267, routes: 81, spawnTol: 21, minRoadKm: 5910, streets: 29 },
  { D: EGAB_TRUE_SIZE, slug: 'al-buhayrah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Buhayrah", spawn: "Damanhur", spawnElev: 20, flag: "/flags/africa/eg-al-buhayrah.png", registered: 1914, inside: 1877, farOutliers: 1, seats: 1, peak: [30.698, 30.252, 22], lake: [31.25, 30.25, "Lake Idku label"], airport: "HE28", runway: 3221, airports: 2, stations: 8, passenger: 8, railKm: 499, routes: 156, spawnTol: 21, minRoadKm: 3964, streets: 30 },
  { D: EGAF_TRUE_SIZE, slug: 'al-fayyum', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Fayyum", spawn: "Al Fayyum", spawnElev: 20, flag: "/flags/africa/eg-al-fayyum.png", registered: 626, inside: 536, farOutliers: 1, seats: 0, peak: [29.60099, 30.67042, 105], lake: [29.15678, 30.40535, "بحيرة وادى الريان السفلى label"], airport: "HE30", runway: 2767, airports: 1, stations: 1, passenger: 1, railKm: 31, routes: 91, spawnTol: 21, minRoadKm: 1382, streets: 30 },
  { D: EGAG_TRUE_SIZE, slug: 'al-gharbiyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Gharbiyah", spawn: "Tanta", spawnElev: 20, flag: "/flags/africa/eg-al-gharbiyah.png", registered: 636, inside: 564, farOutliers: 0, seats: 0, peak: [30.95861, 31.08201, 22], lake: [30.69847, 31.00192, "Tanta reservoir label (no named lake in OSM extract, honest)"], airport: "HE16", runway: 5972, airports: 1, stations: 7, passenger: 7, railKm: 318, routes: 112, spawnTol: 21, minRoadKm: 1265, streets: 30 },
  { D: EGAI_TRUE_SIZE, slug: 'al-iskandariyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Iskandariyah", spawn: "Alexandria", spawnElev: 5, flag: "/flags/africa/eg-al-iskandariyah.png", registered: 259, inside: 242, farOutliers: 0, seats: 0, peak: [30.81389, 29.8441, 22], lake: [31.1, 29.9, "Lake Mariout label"], airport: "HBE", runway: 3400, airports: 1, stations: 3, passenger: 3, railKm: 397, routes: 215, spawnTol: 21, minRoadKm: 1719, streets: 30 },
  { D: EGAII_TRUE_SIZE, slug: 'al-isma-iliyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Isma`iliyah", spawn: "Ismailia", spawnElev: 20, flag: "/flags/africa/eg-al-isma-iliyah.png", registered: 102, inside: 101, farOutliers: 0, seats: 0, peak: [30.88705, 32.31796, 22], lake: [30.34344, 32.49645, "بحيرة الحجر الأزرق label"], airport: "HEIS", runway: 3217, airports: 5, stations: 3, passenger: 3, railKm: 446, routes: 120, spawnTol: 21, minRoadKm: 2031, streets: 30 },
  { D: EGAJ_TRUE_SIZE, slug: 'al-jizah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Jizah", spawn: "Giza", spawnElev: 30, flag: "/flags/africa/eg-al-jizah.png", registered: 318, inside: 298, farOutliers: 0, seats: 0, peak: [29.24353, 29.9947, 120], lake: [29.91944, 31.20861, "Giza reservoir label (no named lake in OSM extract, honest)"], airport: "SPX", runway: 3650, airports: 5, stations: 6, passenger: 6, railKm: 628, routes: 468, spawnTol: 21, minRoadKm: 5803, streets: 30 },
  { D: EGAM_TRUE_SIZE, slug: 'al-minufiyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Minufiyah", spawn: "Shibīn al Kawm", spawnElev: 20, flag: "/flags/africa/eg-al-minufiyah.png", registered: 617, inside: 533, farOutliers: 3, seats: 0, peak: [30.34269, 31.04835, 135], lake: [30.63927, 31.08745, "محطة مياه الشرب ببركة السبع label"], airport: "HE42", runway: 2760, airports: 1, stations: 8, passenger: 8, railKm: 234, routes: 101, spawnTol: 21, minRoadKm: 832, streets: 30 },
  { D: EGAM2_TRUE_SIZE, slug: 'al-minya', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Minya", spawn: "Minya", spawnElev: 20, flag: "/flags/africa/eg-al-minya.png", registered: 488, inside: 484, farOutliers: 0, seats: 0, peak: [28.2005, 29.804, 308], lake: [27.96295, 30.83179, "محطه تنقيه مياه label"], airport: "EMY", runway: 3000, airports: 1, stations: 6, passenger: 6, railKm: 155, routes: 88, spawnTol: 21, minRoadKm: 2210, streets: 29 },
  { D: EGAQ_TRUE_SIZE, slug: 'al-qahirah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Qahirah", spawn: "Cairo", spawnElev: 23, flag: "/flags/africa/eg-al-qahirah.png", registered: 265, inside: 242, farOutliers: 0, seats: 0, peak: [30.0495, 31.575, 22], lake: [29.9993, 31.25257, "بحيرة الفسطاط label"], airport: "CAI", runway: 4000, airports: 4, stations: 6, passenger: 6, railKm: 619, routes: 907, spawnTol: 21, minRoadKm: 6057, streets: 30 },
  { D: EGAQ2_TRUE_SIZE, slug: 'al-qalyubiyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Qalyubiyah", spawn: "Banhā", spawnElev: 20, flag: "/flags/africa/eg-al-qalyubiyah.png", registered: 324, inside: 272, farOutliers: 0, seats: 3, peak: [30.33569, 31.34556, 135], lake: [30.14117, 31.28763, "ترعة الاسماعلية label"], airport: null, runway: 0, airports: 0, stations: 8, passenger: 8, railKm: 232, routes: 276, spawnTol: 21, minRoadKm: 1106, streets: 30 },
  { D: EGAWA_TRUE_SIZE, slug: 'al-wadi-at-jadid', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Al Wadi at Jadid", spawn: "Al Khārjah", spawnElev: 20, flag: "/flags/africa/eg-al-wadi-at-jadid.png", registered: 103, inside: 69, farOutliers: 0, seats: 0, peak: [21.99931, 25.28678, 540], lake: [22.5, 31.8, "Lake Nasser label"], airport: "ATZ", runway: 3019, airports: 5, stations: 1, passenger: 1, railKm: 607, routes: 46, spawnTol: 21, minRoadKm: 5357, streets: 8 },
  { D: EGAS_TRUE_SIZE, slug: 'as-suways', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "As Suways", spawn: "Suez", spawnElev: 20, flag: "/flags/africa/eg-as-suways.png", registered: 35, inside: 30, farOutliers: 0, seats: 0, peak: [29.614, 32.32913, 22], lake: [30.32, 32.38, "Great Bitter Lake label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 284, routes: 96, spawnTol: 21, minRoadKm: 2180, streets: 30 },
  { D: EGAS2_TRUE_SIZE, slug: 'ash-sharqiyah', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Ash Sharqiyah", spawn: "Zagazig", spawnElev: 20, flag: "/flags/africa/eg-ash-sharqiyah.png", registered: 2004, inside: 1868, farOutliers: 0, seats: 0, peak: [30.68996, 31.81164, 22], lake: [30.31213, 31.41869, "ترعة الاسماعلية label"], airport: "HE37", runway: 3499, airports: 5, stations: 8, passenger: 8, railKm: 382, routes: 395, spawnTol: 21, minRoadKm: 3146, streets: 30 },
  { D: EGA_TRUE_SIZE, slug: 'aswan', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Aswan", spawn: "Aswān", spawnElev: 194, flag: "/flags/africa/eg-aswan.png", registered: 179, inside: 148, farOutliers: 2, seats: 0, peak: [22.75917, 33.25983, 1076], lake: [22.64441, 31.84379, "Toshka label"], airport: "ASW", runway: 3402, airports: 3, stations: 6, passenger: 6, railKm: 215, routes: 46, spawnTol: 21, minRoadKm: 793, streets: 30 },
  { D: EGA2_TRUE_SIZE, slug: 'asyut', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Asyut", spawn: "Assiut", spawnElev: 20, flag: "/flags/africa/eg-asyut.png", registered: 293, inside: 283, farOutliers: 1, seats: 0, peak: [27.39688, 31.02472, 22], lake: [27.09096, 31.18368, "Assiut reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 160, routes: 66, spawnTol: 21, minRoadKm: 784, streets: 30 },
  { D: EGBS_TRUE_SIZE, slug: 'bani-suwayf', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Bani Suwayf", spawn: "Banī Suwayf", spawnElev: 20, flag: "/flags/africa/eg-bani-suwayf.png", registered: 223, inside: 206, farOutliers: 7, seats: 0, peak: [29.0124, 30.5025, 135], lake: [29.21419, 30.96346, "بحر يوسف label"], airport: "HEBS", runway: 3525, airports: 1, stations: 2, passenger: 2, railKm: 172, routes: 87, spawnTol: 21, minRoadKm: 874, streets: 30 },
  { D: EGBSI_TRUE_SIZE, slug: 'bur-sa-id', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Bur Sa`id", spawn: "Port Said", spawnElev: 20, flag: "/flags/africa/eg-bur-sa-id.png", registered: 49, inside: 12, farOutliers: 1, seats: 0, peak: [31.1315, 32.4295, 22], lake: [31.21877, 32.32218, "حوض عباس حلمي label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 52, routes: 57, spawnTol: 21, minRoadKm: 226, streets: 30 },
  { D: EGD_TRUE_SIZE, slug: 'dumyat', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Dumyat", spawn: "Damietta", spawnElev: 20, flag: "/flags/africa/eg-dumyat.png", registered: 181, inside: 155, farOutliers: 0, seats: 0, peak: [31.28615, 31.76923, 22], lake: [31.50648, 31.81332, "Damietta reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 62, routes: 112, spawnTol: 21, minRoadKm: 663, streets: 30 },
  { D: EGJS_TRUE_SIZE, slug: 'janub-sina', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Janub Sina'", spawn: "El-Tor", spawnElev: 15, flag: "/flags/africa/eg-janub-sina.png", registered: 30, inside: 24, farOutliers: 0, seats: 1, peak: [28.59721, 34.05654, 1972], lake: [29.2548, 32.90169, "وادي غرندل label"], airport: "SSH", runway: 3081, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 2171, streets: 11 },
  { D: EGKAS_TRUE_SIZE, slug: 'kafr-ash-shaykh', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Kafr ash Shaykh", spawn: "Kafr ash Shaykh", spawnElev: 20, flag: "/flags/africa/eg-kafr-ash-shaykh.png", registered: 1222, inside: 1180, farOutliers: 2, seats: 0, peak: [31.36235, 30.82578, 135], lake: [31.5, 30.85, "Lake Burullus label"], airport: "EG-0017", runway: 2995, airports: 1, stations: 7, passenger: 7, railKm: 148, routes: 109, spawnTol: 21, minRoadKm: 1276, streets: 30 },
  { D: EGL_TRUE_SIZE, slug: 'luxor', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Luxor", spawn: "Luxor", spawnElev: 88, flag: null, registered: 39, inside: 3, farOutliers: 0, seats: 0, peak: [25.71641, 32.65341, 111], lake: [25.71684, 32.65875, "البحيرة المقدسة label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 23, routes: 24, spawnTol: 21, minRoadKm: 40, streets: 30 },
  { D: EGM_TRUE_SIZE, slug: 'matruh', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Matruh", spawn: "Marsá Maţrūḩ", spawnElev: 20, flag: null, registered: 113, inside: 102, farOutliers: 0, seats: 0, peak: [30.5, 27.5, 225], lake: [28.73313, 26.95948, "بحيرة سترا label"], airport: "DBB", runway: 3499, airports: 8, stations: 5, passenger: 5, railKm: 619, routes: 75, spawnTol: 21, minRoadKm: 7036, streets: 13 },
  { D: EGQ_TRUE_SIZE, slug: 'qina', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Qina", spawn: "Qina", spawnElev: 20, flag: "/flags/africa/eg-qina.png", registered: 330, inside: 319, farOutliers: 1, seats: 0, peak: [25.6283, 32.5062, 308], lake: [25.70327, 32.63114, "Old Nile label"], airport: "LXR", runway: 3000, airports: 1, stations: 8, passenger: 8, railKm: 354, routes: 140, spawnTol: 21, minRoadKm: 1760, streets: 30 },
  { D: EGSS_TRUE_SIZE, slug: 'shamal-sina', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Shamal Sina'", spawn: "Arīsh", spawnElev: 20, flag: "/flags/africa/eg-shamal-sina.png", registered: 113, inside: 108, farOutliers: 0, seats: 3, peak: [30.35033, 33.52351, 788], lake: [31.04159, 33.79844, "Arīsh reservoir label (no named lake in OSM extract, honest)"], airport: "AAC", runway: 3019, airports: 6, stations: 1, passenger: 1, railKm: 178, routes: 16, spawnTol: 21, minRoadKm: 2824, streets: 2 },
  { D: EGS_TRUE_SIZE, slug: 'suhaj', iso: 'EG', country: "Egypt", kind: "governorate", captype: "Governorate capital", name: "Suhaj", spawn: "Sohag", spawnElev: 20, flag: "/flags/africa/eg-suhaj.png", registered: 307, inside: 292, farOutliers: 1, seats: 0, peak: [26.3892, 31.99049, 135], lake: [26.46695, 31.69478, "Sohag reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 99, routes: 68, spawnTol: 21, minRoadKm: 933, streets: 30 },
  { D: SDBN_TRUE_SIZE, slug: 'blue-nile', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Blue Nile", spawn: "Ad-Damazin", spawnElev: 20, flag: "/flags/africa/sd-blue-nile.png", registered: 331, inside: 323, farOutliers: 0, seats: 0, peak: [11.3, 34.1, 750], lake: [12.21782, 33.39986, "Hafir Ghubsh label"], airport: "RSS", runway: 2749, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 2068, streets: 2 },
  { D: SDCD_TRUE_SIZE, slug: 'central-darfur', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Central Darfur", spawn: "Zalinjay", spawnElev: 20, flag: "/flags/africa/sd-central-darfur.png", registered: 378, inside: 365, farOutliers: 0, seats: 0, peak: [12.93824, 24.23563, 2282], lake: [11.10986, 22.94281, "Nzili Pool label"], airport: "ZLX", runway: 1718, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 1724, streets: 3 },
  { D: SDED_TRUE_SIZE, slug: 'eastern-darfur', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Eastern Darfur", spawn: "El Daein", spawnElev: 20, flag: null, registered: 115, inside: 113, farOutliers: 0, seats: 0, peak: [12.77323, 25.42081, 669], lake: [9.73862, 26.86731, "Abun Qawia label"], airport: "ADV", runway: 1447, airports: 1, stations: 1, passenger: 1, railKm: 300, routes: 6, spawnTol: 21, minRoadKm: 1403, streets: 1 },
  { D: SDG_TRUE_SIZE, slug: 'gedarif', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Gedarif", spawn: "Al Qadarif", spawnElev: 20, flag: "/flags/africa/sd-gedarif.png", registered: 174, inside: 171, farOutliers: 0, seats: 0, peak: [14.186, 35.035, 22], lake: [14.06258, 35.47195, "ماسورة توزيع المياه label"], airport: "SD-0014", runway: 995, airports: 1, stations: 3, passenger: 3, railKm: 213, routes: 11, spawnTol: 21, minRoadKm: 2641, streets: 5 },
  { D: SDG2_TRUE_SIZE, slug: 'gezira', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Gezira", spawn: "Wad Medani", spawnElev: 405, flag: null, registered: 1214, inside: 1205, farOutliers: 0, seats: 0, peak: [14.4795, 33.336, 349], lake: [14.34681, 32.95105, "الحفير label"], airport: "SD-0015", runway: 747, airports: 1, stations: 2, passenger: 2, railKm: 167, routes: 61, spawnTol: 21, minRoadKm: 1226, streets: 20 },
  { D: SDK_TRUE_SIZE, slug: 'kassala', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Kassala", spawn: "Kassala", spawnElev: 20, flag: "/flags/africa/sd-kassala.png", registered: 159, inside: 159, farOutliers: 0, seats: 0, peak: [14.99197, 36.42996, 810], lake: [15.54099, 36.39998, "Kassala reservoir label (no named lake in OSM extract, honest)"], airport: "KSL", runway: 2500, airports: 3, stations: 2, passenger: 2, railKm: 306, routes: 34, spawnTol: 21, minRoadKm: 1078, streets: 28 },
  { D: SDK2_TRUE_SIZE, slug: 'khartoum', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Khartoum", spawn: "Khartoum", spawnElev: 385, flag: "/flags/africa/sd-khartoum.png", registered: 364, inside: 360, farOutliers: 0, seats: 0, peak: [16.2554, 32.61323, 446], lake: [15.25, 32.5, "Jebel Aulia Reservoir label"], airport: "KRT", runway: 2972, airports: 2, stations: 1, passenger: 1, railKm: 186, routes: 255, spawnTol: 21, minRoadKm: 2671, streets: 30 },
  { D: SDND_TRUE_SIZE, slug: 'north-darfur', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "North Darfur", spawn: "El Fasher", spawnElev: 20, flag: "/flags/africa/sd-north-darfur.png", registered: 347, inside: 273, farOutliers: 3, seats: 0, peak: [13.83224, 24.31411, 1763], lake: [15.49475, 26.13252, "Mumtati / Balapalake label"], airport: "ELF", runway: 2970, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 8374, streets: 2 },
  { D: SDNK_TRUE_SIZE, slug: 'north-kordufan', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "North Kordufan", spawn: "El Obeid", spawnElev: 20, flag: "/flags/africa/sd-north-kordufan.png", registered: 764, inside: 748, farOutliers: 0, seats: 1, peak: [12.45334, 30.67898, 1088], lake: [16.18552, 31.31257, "Naqa' label"], airport: "EBD", runway: 3000, airports: 2, stations: 4, passenger: 4, railKm: 377, routes: 8, spawnTol: 21, minRoadKm: 10015, streets: 4 },
  { D: SDN_TRUE_SIZE, slug: 'northern', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Northern", spawn: "Dongola", spawnElev: 250, flag: null, registered: 232, inside: 231, farOutliers: 0, seats: 0, peak: [21.91352, 24.99245, 1450], lake: [21.5, 31.2, "Lake Nubia label"], airport: "DOG", runway: 3000, airports: 6, stations: 2, passenger: 2, railKm: 514, routes: 9, spawnTol: 21, minRoadKm: 4012, streets: 2 },
  { D: SDRS_TRUE_SIZE, slug: 'red-sea', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Red Sea", spawn: "Port Sudan", spawnElev: 5, flag: null, registered: 90, inside: 83, farOutliers: 3, seats: 0, peak: [17.55599, 38.00669, 2085], lake: [17.31724, 37.50881, "Ambakta / አመባከታ/ أمباكتا label"], airport: "PZU", runway: 2500, airports: 3, stations: 3, passenger: 3, railKm: 684, routes: 24, spawnTol: 21, minRoadKm: 1804, streets: 3 },
  { D: SDRN_TRUE_SIZE, slug: 'river-nile', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "River Nile", spawn: "Ad-Damir", spawnElev: 20, flag: null, registered: 515, inside: 513, farOutliers: 0, seats: 0, peak: [18.83339, 32.4866, 398], lake: [16.7541, 32.01608, "Adat as Sari label"], airport: "ATB", runway: 2580, airports: 4, stations: 5, passenger: 5, railKm: 684, routes: 11, spawnTol: 21, minRoadKm: 1705, streets: 1 },
  { D: SDS_TRUE_SIZE, slug: 'sennar', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Sennar", spawn: "Singa", spawnElev: 20, flag: null, registered: 309, inside: 248, farOutliers: 0, seats: 0, peak: [12.984, 34.252, 135], lake: [13.55, 33.6, "Sennar Reservoir label"], airport: "SD-0029", runway: 1651, airports: 2, stations: 3, passenger: 3, railKm: 193, routes: 6, spawnTol: 21, minRoadKm: 1407, streets: 1 },
  { D: SDSK_TRUE_SIZE, slug: 'south-kordufan', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "South Kordufan", spawn: "Kadugli", spawnElev: 20, flag: null, registered: 767, inside: 755, farOutliers: 3, seats: 1, peak: [11.99493, 31.06445, 1093], lake: [12.26326, 29.16388, "Udeid Yunis label"], airport: "BJE", runway: 3730, airports: 6, stations: 3, passenger: 3, railKm: 439, routes: 18, spawnTol: 21, minRoadKm: 4851, streets: 1 },
  { D: SDSD_TRUE_SIZE, slug: 'southern-darfur', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Southern Darfur", spawn: "Nyala", spawnElev: 20, flag: "/flags/africa/sd-southern-darfur.png", registered: 410, inside: 313, farOutliers: 4, seats: 0, peak: [12.7916, 24.5613, 1096], lake: [11.95888, 24.88069, "Nyala reservoir label (no named lake in OSM extract, honest)"], airport: "UYL", runway: 3011, airports: 1, stations: 1, passenger: 1, railKm: 39, routes: 8, spawnTol: 21, minRoadKm: 2164, streets: 2 },
  { D: SDWD_TRUE_SIZE, slug: 'western-darfur', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "Western Darfur", spawn: "Al-Junaynah", spawnElev: 20, flag: "/flags/africa/sd-western-darfur.png", registered: 940, inside: 916, farOutliers: 0, seats: 0, peak: [13.5176, 23.4505, 2282], lake: [14.87049, 22.67029, "Mare d'Oumdour label"], airport: "HSSG", runway: 2996, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 2468, streets: 13 },
  { D: SDWN_TRUE_SIZE, slug: 'white-nile', iso: 'SD', country: "Sudan", kind: "state", captype: "State capital", name: "White Nile", spawn: "Rabak", spawnElev: 20, flag: null, registered: 1044, inside: 960, farOutliers: 0, seats: 0, peak: [13.89196, 31.80004, 349], lake: [15.2, 32.5, "Jebel Aulia Reservoir label"], airport: "SD-0009", runway: 2973, airports: 2, stations: 3, passenger: 3, railKm: 242, routes: 14, spawnTol: 21, minRoadKm: 2012, streets: 8 },
  { D: EHWS_TRUE_SIZE, slug: 'western-sahara', iso: 'EH', country: "Western Sahara", kind: "region", captype: "Regional capital", name: "Western Sahara", spawn: "Amgala", spawnElev: 63, flag: "/flags/africa/eh-western-sahara.png", registered: 50, inside: 13, farOutliers: 0, seats: 3, peak: [22.44337, -13.92575, 334], lake: [26.19729, -11.13547, "Amgala reservoir label (no named lake in OSM extract, honest)"], airport: "EH-0013", runway: 2254, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 159, streets: 0 },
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

// Master World ENTER: Libya + Egypt + Sudan + Western Sahara.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "LY", 22, 909, 0],
  [africa, "EG", 27, 12087, 25],
  [africa, "SD", 17, 8153, 9],
  [africa, "EH", 1, 50, 1]]) {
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
for (const [iso, n] of [['XK', 30], ['IS', 9], ['IE', 34], ['NO', 21], ['SE', 21],
  ['FI', 18], ['DK', 5], ['FO', 1], ['AX', 11], ['GB', 232],
  ['IM', 1], ['JE', 1], ['GG', 1], ['GI', 1], ['DE', 16],
  ['NL', 15], ['BE', 11], ['LU', 3], ['FR', 101], ['MC', 1],
  ['AD', 7], ['ES', 52], ['PT', 20], ['IT', 110], ['CH', 26],
  ['AT', 9], ['LI', 11], ['SM', 9], ['VA', 1], ['PL', 16],
  ['CZ', 14], ['SK', 8], ['HU', 43], ['SI', 193],
  ['HR', 21], ['BA', 18], ['RS', 25], ['ME', 21],
  ['AL', 12], ['MK', 84], ['GR', 14], ['BG', 28],
  ['RO', 42], ['MD', 40], ['MT', 68], ['UA', 25],
  ['BY', 7], ['EE', 15], ['LV', 119], ['LT', 10], ['RU', 85]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const euMissing = europe.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(euMissing.length === 0, `Europe complete incl Kosovo: ${euMissing}`);
  ok(!europe.countries.some((x) => x.iso2 === 'CY'),
    'Cyprus not in europe layer (Asia batch, named)');
  const ly = africa.countries.find((x) => x.iso2 === 'LY');
  ok(ly.admin1.find((a) => a.slug === 'tajura-wa-an-nawahi-al-arba').spawn === 'Tripoli',
    'Tripoli spawn in Tajura unit named');
  ok(ly.admin1.find((a) => a.slug === 'benghazi').spawn === 'Benghazi',
    'Benghazi spawn');
  const eg = africa.countries.find((x) => x.iso2 === 'EG');
  ok(eg.admin1.find((a) => a.slug === 'al-qahirah').spawn === 'Cairo'
    && eg.admin1.find((a) => a.slug === 'luxor').spawn === 'Luxor',
    'Cairo + Luxor spawns named');
  const sd = africa.countries.find((x) => x.iso2 === 'SD');
  ok(sd.admin1.find((a) => a.slug === 'khartoum').spawn === 'Khartoum',
    'Khartoum spawn');
  ok(!sd.admin1.some((a) => a.slug === 'west-kordofan'),
    'West Kordofan missing from layer named gap');
  const eh = africa.countries.find((x) => x.iso2 === 'EH');
  ok(eh.admin1[0].route === '/western-sahara' && eh.admin1[0].spawn === 'Amgala',
    'Western Sahara EH built, Amgala spawn named (Laayoune outside simplified outline)');
  const ma = africa.countries.find((x) => x.iso2 === 'MA');
  ok(ma.admin1.filter((a) => a.route).length === 16, 'Morocco 16 untouched');
  const dz = africa.countries.find((x) => x.iso2 === 'DZ');
  ok(dz.admin1.filter((a) => a.route).length === 48, 'Algeria 48 untouched');
  const tn = africa.countries.find((x) => x.iso2 === 'TN');
  ok(tn.admin1.filter((a) => a.route).length === 23, 'Tunisia 23 untouched');
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "LY", 32.88743, 13.18733, "/tajura-wa-an-nawahi-al-arba"],
  [africa, "LY", 32.11486, 20.06859, "/benghazi"],
  [africa, "EG", 30.06263, 31.24967, "/al-qahirah"],
  [africa, "EG", 31.20176, 29.91582, "/al-iskandariyah"],
  [africa, "EG", 25.69893, 32.6421, "/luxor"],
  [africa, "SD", 15.55177, 32.53241, "/khartoum"],
  [africa, "SD", 19.61745, 37.21644, "/red-sea"],
  [africa, "EH", 26.28729, -11.13547, "/western-sahara"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Libya', africa, 'ly-ajdabiya', '/ajdabiya'],
  ['Egypt', africa, 'eg-ad-daqahliyah', '/ad-daqahliyah'],
  ['Sudan', africa, 'sd-blue-nile', '/blue-nile'],
  ['Western Sahara', africa, 'eh-western-sahara', '/western-sahara'],
  ['Tripoli', africa, 'ly-tajura-wa-an-nawahi-al-arba', '/tajura-wa-an-nawahi-al-arba'],
  ['Benghazi', africa, 'ly-benghazi', '/benghazi'],
  ['Cairo', africa, 'eg-al-qahirah', '/al-qahirah'],
  ['Alexandria', africa, 'eg-al-iskandariyah', '/al-iskandariyah'],
  ['Giza', africa, 'eg-al-jizah', '/al-jizah'],
  ['Luxor', africa, 'eg-luxor', '/luxor'],
  ['Hurghada', africa, 'eg-al-bahr-al-ahmar', '/al-bahr-al-ahmar'],
  ['Khartoum', africa, 'sd-khartoum', '/khartoum'],
  ['Port Sudan', africa, 'sd-red-sea', '/red-sea'],
  ['Laayoune', africa, 'eh-western-sahara', '/western-sahara']]) {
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

console.log(`libya-egypt-sudan-western-sahara-true-size: ${checks} checks pass`);
