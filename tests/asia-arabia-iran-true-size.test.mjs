// tests/asia-arabia-iran-true-size.test.mjs —
// Master World Asia Arabia+Iran 103 units
// (Dec 28 2026) exactly as in asia layer
// (Natural Earth, source named): Saudi Arabia
// 13, Yemen 21, Oman 11, UAE 9, Qatar 7,
// Bahrain 5, Kuwait 6, Iran 31. Soqatra and
// Al-Shahaniya rows outline-plotted, Neutral
// Zone anchors, slug collisions suffixed, named.
// GeoNames 177,189 places plotted, direct where
// names match, split/blank outline, spawn
// forced. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail SA/AE/QA/IR labelled; none
// YE/OM/BH/KW. Flags 12/103 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { SAAB_TRUE_SIZE } from '../lib/al-bahah/true-size.js';
import { SAAHA_TRUE_SIZE } from '../lib/al-hudud-ash-shamaliyah/true-size.js';
import { SAAJ_TRUE_SIZE } from '../lib/al-jawf/true-size.js';
import { SAAM_TRUE_SIZE } from '../lib/al-madinah/true-size.js';
import { SAAQ_TRUE_SIZE } from '../lib/al-quassim/true-size.js';
import { SAAR_TRUE_SIZE } from '../lib/ar-riyad/true-size.js';
import { SAASS_TRUE_SIZE } from '../lib/ash-sharqiyah-saudi-arabia/true-size.js';
import { SAHI_TRUE_SIZE } from '../lib/ha-il/true-size.js';
import { SAJ_TRUE_SIZE } from '../lib/jizan/true-size.js';
import { SAM_TRUE_SIZE } from '../lib/makkah/true-size.js';
import { SAN_TRUE_SIZE } from '../lib/najran/true-size.js';
import { SAT_TRUE_SIZE } from '../lib/tabuk/true-size.js';
import { SAA_TRUE_SIZE } from '../lib/asir/true-size.js';
import { YEA_TRUE_SIZE } from '../lib/abyan/true-size.js';
import { YEAB_TRUE_SIZE } from '../lib/al-bayda/true-size.js';
import { YEAD_TRUE_SIZE } from '../lib/al-dali/true-size.js';
import { YEAH_TRUE_SIZE } from '../lib/al-hudaydah/true-size.js';
import { YEAJY_TRUE_SIZE } from '../lib/al-jawf-yemen/true-size.js';
import { YEAM_TRUE_SIZE } from '../lib/al-mahrah/true-size.js';
import { YEAM2_TRUE_SIZE } from '../lib/al-mahwit/true-size.js';
import { YEAAA_TRUE_SIZE } from '../lib/amanat-al-asimah/true-size.js';
import { YEA2_TRUE_SIZE } from '../lib/amran/true-size.js';
import { YED_TRUE_SIZE } from '../lib/dhamar/true-size.js';
import { YEH_TRUE_SIZE } from '../lib/hadramawt/true-size.js';
import { YEH2_TRUE_SIZE } from '../lib/hajjah/true-size.js';
import { YEI_TRUE_SIZE } from '../lib/ibb/true-size.js';
import { YEL_TRUE_SIZE } from '../lib/lahij/true-size.js';
import { YEMR_TRUE_SIZE } from '../lib/ma-rib/true-size.js';
import { YER_TRUE_SIZE } from '../lib/raymah/true-size.js';
import { YESD_TRUE_SIZE } from '../lib/sa-dah/true-size.js';
import { YESA_TRUE_SIZE } from '../lib/sana-a/true-size.js';
import { YES_TRUE_SIZE } from '../lib/shabwah/true-size.js';
import { YETI_TRUE_SIZE } from '../lib/ta-izz/true-size.js';
import { YEA3_TRUE_SIZE } from '../lib/adan/true-size.js';
import { OMAD_TRUE_SIZE } from '../lib/ad-dakhliyah/true-size.js';
import { OMABN_TRUE_SIZE } from '../lib/al-batnah-north/true-size.js';
import { OMABS_TRUE_SIZE } from '../lib/al-batnah-south/true-size.js';
import { OMAB_TRUE_SIZE } from '../lib/al-buraymi/true-size.js';
import { OMAD2_TRUE_SIZE } from '../lib/al-dhahira/true-size.js';
import { OMAW_TRUE_SIZE } from '../lib/al-wusta/true-size.js';
import { OMASN_TRUE_SIZE } from '../lib/ash-sharqiyah-north/true-size.js';
import { OMASS_TRUE_SIZE } from '../lib/ash-sharqiyah-south/true-size.js';
import { OMD_TRUE_SIZE } from '../lib/dhofar/true-size.js';
import { OMM_TRUE_SIZE } from '../lib/musandam/true-size.js';
import { OMM2_TRUE_SIZE } from '../lib/muscat/true-size.js';
import { AEAD_TRUE_SIZE } from '../lib/abu-dhabi/true-size.js';
import { AEA_TRUE_SIZE } from '../lib/ajman/true-size.js';
import { AED_TRUE_SIZE } from '../lib/dubay/true-size.js';
import { AEF_TRUE_SIZE } from '../lib/fujayrah/true-size.js';
import { AENZ_TRUE_SIZE } from '../lib/neutral-zone/true-size.js';
import { AENZ2_TRUE_SIZE } from '../lib/neutral-zone-2/true-size.js';
import { AERAK_TRUE_SIZE } from '../lib/ras-al-khaymah/true-size.js';
import { AES_TRUE_SIZE } from '../lib/sharjah/true-size.js';
import { AEUAQ_TRUE_SIZE } from '../lib/umm-al-qaywayn/true-size.js';
import { QAAD_TRUE_SIZE } from '../lib/ad-dawhah/true-size.js';
import { QAAD2_TRUE_SIZE } from '../lib/al-daayen/true-size.js';
import { QAAK_TRUE_SIZE } from '../lib/al-khawr/true-size.js';
import { QAAW_TRUE_SIZE } from '../lib/al-wakrah/true-size.js';
import { QAAR_TRUE_SIZE } from '../lib/ar-rayyan/true-size.js';
import { QAMAS_TRUE_SIZE } from '../lib/madinat-ach-shamal/true-size.js';
import { QAUS_TRUE_SIZE } from '../lib/umm-salal/true-size.js';
import { BHAJ_TRUE_SIZE } from '../lib/al-janubiyah/true-size.js';
import { BHAM_TRUE_SIZE } from '../lib/al-manamah/true-size.js';
import { BHAM2_TRUE_SIZE } from '../lib/al-muharraq/true-size.js';
import { BHAWB_TRUE_SIZE } from '../lib/al-wusta-bahrain/true-size.js';
import { BHAS_TRUE_SIZE } from '../lib/ash-shamaliyah/true-size.js';
import { KWAA_TRUE_SIZE } from '../lib/al-ahmadi/true-size.js';
import { KWAA2_TRUE_SIZE } from '../lib/al-asimah/true-size.js';
import { KWAF_TRUE_SIZE } from '../lib/al-farwaniyah/true-size.js';
import { KWAJ_TRUE_SIZE } from '../lib/al-jahrah/true-size.js';
import { KWH_TRUE_SIZE } from '../lib/hawalli/true-size.js';
import { KWMAK_TRUE_SIZE } from '../lib/mubarak-al-kabeer/true-size.js';
import { IRA_TRUE_SIZE } from '../lib/alborz/true-size.js';
import { IRA2_TRUE_SIZE } from '../lib/ardebil/true-size.js';
import { IRB_TRUE_SIZE } from '../lib/bushehr/true-size.js';
import { IRCMA_TRUE_SIZE } from '../lib/chahar-mahall-and-bakhtiari/true-size.js';
import { IREA_TRUE_SIZE } from '../lib/east-azarbaijan/true-size.js';
import { IRE_TRUE_SIZE } from '../lib/esfahan/true-size.js';
import { IRF_TRUE_SIZE } from '../lib/fars/true-size.js';
import { IRG_TRUE_SIZE } from '../lib/gilan/true-size.js';
import { IRG2_TRUE_SIZE } from '../lib/golestan/true-size.js';
import { IRH_TRUE_SIZE } from '../lib/hamadan/true-size.js';
import { IRH2_TRUE_SIZE } from '../lib/hormozgan/true-size.js';
import { IRI_TRUE_SIZE } from '../lib/ilam/true-size.js';
import { IRK_TRUE_SIZE } from '../lib/kerman/true-size.js';
import { IRK2_TRUE_SIZE } from '../lib/kermanshah/true-size.js';
import { IRK3_TRUE_SIZE } from '../lib/khuzestan/true-size.js';
import { IRKAB_TRUE_SIZE } from '../lib/kohgiluyeh-and-buyer-ahmad/true-size.js';
import { IRK4_TRUE_SIZE } from '../lib/kordestan/true-size.js';
import { IRL_TRUE_SIZE } from '../lib/lorestan/true-size.js';
import { IRM_TRUE_SIZE } from '../lib/markazi/true-size.js';
import { IRM2_TRUE_SIZE } from '../lib/mazandaran/true-size.js';
import { IRNK_TRUE_SIZE } from '../lib/north-khorasan/true-size.js';
import { IRQ_TRUE_SIZE } from '../lib/qazvin/true-size.js';
import { IRQ2_TRUE_SIZE } from '../lib/qom/true-size.js';
import { IRRK_TRUE_SIZE } from '../lib/razavi-khorasan/true-size.js';
import { IRS_TRUE_SIZE } from '../lib/semnan/true-size.js';
import { IRSAB_TRUE_SIZE } from '../lib/sistan-and-baluchestan/true-size.js';
import { IRSK_TRUE_SIZE } from '../lib/south-khorasan/true-size.js';
import { IRT_TRUE_SIZE } from '../lib/tehran/true-size.js';
import { IRWA_TRUE_SIZE } from '../lib/west-azarbaijan/true-size.js';
import { IRY_TRUE_SIZE } from '../lib/yazd/true-size.js';
import { IRZ_TRUE_SIZE } from '../lib/zanjan/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: SAAB_TRUE_SIZE, slug: 'al-bahah', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Al Bahah", spawn: "Al Bahah", spawnElev: 2040, flag: null, registered: 226, inside: 127, farOutliers: 1, seats: 0, peak: [20.0665, 41.417, 1575], lake: [19.92288, 41.46767, "Al Bahah reservoir label (no named lake in OSM extract, honest)"], airport: "ABT", runway: 3350, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 2319, streets: 11 },
  { D: SAAHA_TRUE_SIZE, slug: 'al-hudud-ash-shamaliyah', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Al Hudud ash Shamaliyah", spawn: "Arar", spawnElev: 540, flag: null, registered: 46, inside: 46, farOutliers: 0, seats: 0, peak: [29.7895, 42.1465, 495], lake: [29.40172, 43.5608, "بركة مياه label"], airport: "RAE", runway: 3050, airports: 4, stations: 0, passenger: 0, railKm: 273, routes: 57, spawnTol: 21, minRoadKm: 5119, streets: 10 },
  { D: SAAJ_TRUE_SIZE, slug: 'al-jawf', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Al Jawf", spawn: "Sakakah", spawnElev: 580, flag: null, registered: 133, inside: 132, farOutliers: 0, seats: 0, peak: [29.43538, 37.23438, 1024], lake: [29.89062, 40.27038, "بحيرة مياه الصرف الصحي label"], airport: "AJF", runway: 3661, airports: 2, stations: 0, passenger: 0, railKm: 711, routes: 58, spawnTol: 21, minRoadKm: 5817, streets: 8 },
  { D: SAAM_TRUE_SIZE, slug: 'al-madinah', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Al Madinah", spawn: "Madinah", spawnElev: 620, flag: null, registered: 274, inside: 271, farOutliers: 0, seats: 1, peak: [23.97667, 39.28244, 1738], lake: [26.40732, 39.08809, "غدير سراء label"], airport: "MED", runway: 4335, airports: 4, stations: 3, passenger: 3, railKm: 919, routes: 154, spawnTol: 21, minRoadKm: 12841, streets: 30 },
  { D: SAAQ_TRUE_SIZE, slug: 'al-quassim', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Al Quassim", spawn: "Buraydah", spawnElev: 620, flag: null, registered: 338, inside: 319, farOutliers: 0, seats: 1, peak: [24.72916, 42.68657, 1050], lake: [26.14943, 43.79584, "تجمع سيول label"], airport: "ELQ", runway: 3000, airports: 2, stations: 0, passenger: 0, railKm: 170, routes: 328, spawnTol: 21, minRoadKm: 13035, streets: 29 },
  { D: SAAR_TRUE_SIZE, slug: 'ar-riyad', iso: 'SA', country: "Saudi Arabia", kind: "capital city", captype: "National capital", name: "Ar Riyad", spawn: "Riyadh", spawnElev: 612, flag: null, registered: 811, inside: 804, farOutliers: 1, seats: 1, peak: [24.63444, 42.71784, 1050], lake: [25.81065, 46.32636, "غدير label"], airport: "RUH", runway: 4205, airports: 8, stations: 2, passenger: 2, railKm: 1080, routes: 1691, spawnTol: 21, minRoadKm: 32538, streets: 30 },
  { D: SAASS_TRUE_SIZE, slug: 'ash-sharqiyah-saudi-arabia', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Ash Sharqiyah", spawn: "Dammam", spawnElev: 10, flag: "/flags/asia/sa-ash-sharqiyah.png", registered: 226, inside: 202, farOutliers: 0, seats: 1, peak: [25.61125, 49.53305, 164], lake: [27.05854, 49.48772, "خزان مدينة الجبيل الصناعية label"], airport: "DMM", runway: 4000, airports: 8, stations: 4, passenger: 4, railKm: 2262, routes: 351, spawnTol: 21, minRoadKm: 19932, streets: 30 },
  { D: SAHI_TRUE_SIZE, slug: 'ha-il', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Ha'il", spawn: "Ha'il", spawnElev: 1000, flag: null, registered: 211, inside: 211, farOutliers: 0, seats: 0, peak: [27.21899, 41.22851, 1425], lake: [26.79865, 41.72489, "حوض سد وسيطاء الحفن label"], airport: "HAS", runway: 3720, airports: 1, stations: 0, passenger: 0, railKm: 667, routes: 295, spawnTol: 21, minRoadKm: 10971, streets: 30 },
  { D: SAJ_TRUE_SIZE, slug: 'jizan', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Jizan", spawn: "Jizan", spawnElev: 10, flag: null, registered: 341, inside: 297, farOutliers: 0, seats: 0, peak: [17.41302, 43.15422, 1875], lake: [17.18104, 42.80434, "بحيرة صرف صحي label"], airport: "GIZ", runway: 3050, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 140, spawnTol: 21, minRoadKm: 5567, streets: 16 },
  { D: SAM_TRUE_SIZE, slug: 'makkah', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Makkah", spawn: "Makkah", spawnElev: 277, flag: null, registered: 733, inside: 717, farOutliers: 2, seats: 0, peak: [19.35546, 41.87296, 1725], lake: [21.5, 39.2, "Red Sea shore label"], airport: "JED", runway: 4000, airports: 7, stations: 1, passenger: 1, railKm: 580, routes: 474, spawnTol: 21, minRoadKm: 18908, streets: 30 },
  { D: SAN_TRUE_SIZE, slug: 'najran', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Najran", spawn: "Najrān", spawnElev: 1290, flag: null, registered: 170, inside: 169, farOutliers: 1, seats: 0, peak: [18.239, 45.6915, 1012], lake: [17.40326, 44.12766, "Najrān reservoir label (no named lake in OSM extract, honest)"], airport: "SHW", runway: 3650, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 3776, streets: 3 },
  { D: SAT_TRUE_SIZE, slug: 'tabuk', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "Tabuk", spawn: "Tabuk", spawnElev: 770, flag: null, registered: 74, inside: 67, farOutliers: 0, seats: 1, peak: [28.6547, 35.30523, 1935], lake: [28.3098, 36.57151, "Tabuk reservoir label (no named lake in OSM extract, honest)"], airport: "NUM", runway: 3757, airports: 5, stations: 1, passenger: 1, railKm: 160, routes: 45, spawnTol: 21, minRoadKm: 7601, streets: 12 },
  { D: SAA_TRUE_SIZE, slug: 'asir', iso: 'SA', country: "Saudi Arabia", kind: "region", captype: "Regional capital", name: "`Asir", spawn: "Abha", spawnElev: 2270, flag: null, registered: 1542, inside: 1456, farOutliers: 8, seats: 1, peak: [18.267, 42.367, 2261], lake: [19.95091, 42.13101, "سد تبالة label"], airport: "AHB", runway: 3350, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 96, spawnTol: 21, minRoadKm: 9790, streets: 10 },
  { D: YEA_TRUE_SIZE, slug: 'abyan', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Abyan", spawn: "Zinjibār", spawnElev: 10, flag: null, registered: 385, inside: 358, farOutliers: 0, seats: 10, peak: [13.86561, 45.37802, 1536], lake: [13.86298, 45.388, "خزان البيحاني label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 998, streets: 6 },
  { D: YEAB_TRUE_SIZE, slug: 'al-bayda', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Bayda'", spawn: "Al Bayda", spawnElev: 2100, flag: null, registered: 1985, inside: 1720, farOutliers: 2, seats: 16, peak: [14.2217, 44.78653, 2222], lake: [14.11002, 45.46172, "سد الرباط label"], airport: "UKR", runway: 3433, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 707, streets: 5 },
  { D: YEAD_TRUE_SIZE, slug: 'al-dali', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Dali'", spawn: "Aḑ Ḑāli‘", spawnElev: 1500, flag: null, registered: 1697, inside: 1306, farOutliers: 1, seats: 7, peak: [13.76677, 45.01898, 1376], lake: [13.60572, 44.73137, "Aḑ Ḑāli‘ reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 237, streets: 1 },
  { D: YEAH_TRUE_SIZE, slug: 'al-hudaydah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Hudaydah", spawn: "Al Ḩudaydah", spawnElev: 10, flag: null, registered: 4431, inside: 4352, farOutliers: 0, seats: 22, peak: [14.6751, 43.48256, 560], lake: [14.8, 42.9, "Red Sea shore label"], airport: "OYHD", runway: 3011, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 42, spawnTol: 21, minRoadKm: 1660, streets: 23 },
  { D: YEAJY_TRUE_SIZE, slug: 'al-jawf-yemen', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Jawf", spawn: "Al Ḩazm", spawnElev: 1100, flag: null, registered: 1269, inside: 1112, farOutliers: 0, seats: 11, peak: [16.83659, 44.47253, 1676], lake: [16.07406, 44.77692, "Al Ḩazm reservoir label (no named lake in OSM extract, honest)"], airport: "OYZM", runway: 2495, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 256, streets: 2 },
  { D: YEAM_TRUE_SIZE, slug: 'al-mahrah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Mahrah", spawn: "Al Ghayz̧ah", spawnElev: 10, flag: null, registered: 96, inside: 92, farOutliers: 0, seats: 8, peak: [17.0385, 51.641, 945], lake: [15.21978, 51.1113, "وادي المسيلة label"], airport: "AAY", runway: 2700, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 646, streets: 6 },
  { D: YEAM2_TRUE_SIZE, slug: 'al-mahwit', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Al Mahwit", spawn: "Al Maḩwīt", spawnElev: 2100, flag: null, registered: 912, inside: 783, farOutliers: 0, seats: 7, peak: [15.304, 43.649, 1620], lake: [15.38007, 43.54481, "Al Maḩwīt reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 256, streets: 3 },
  { D: YEAAA_TRUE_SIZE, slug: 'amanat-al-asimah', iso: 'YE', country: "Yemen", kind: "capital city", captype: "National capital", name: "Amanat Al Asimah", spawn: "Sanaa", spawnElev: 2250, flag: null, registered: 500, inside: 488, farOutliers: 0, seats: 2, peak: [15.36743, 44.14047, 2750], lake: [15.26452, 44.20646, "Sanaa reservoir label (no named lake in OSM extract, honest)"], airport: "SAH", runway: 3252, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 84, spawnTol: 21, minRoadKm: 590, streets: 30 },
  { D: YEA2_TRUE_SIZE, slug: 'amran', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Amran", spawn: "‘Amrān", spawnElev: 2150, flag: null, registered: 4196, inside: 3295, farOutliers: 0, seats: 18, peak: [16.35336, 43.98804, 1825], lake: [15.5694, 43.94385, "‘Amrān reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 1064, streets: 5 },
  { D: YED_TRUE_SIZE, slug: 'dhamar', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Dhamar", spawn: "Dhamār", spawnElev: 2425, flag: null, registered: 9439, inside: 8634, farOutliers: 1, seats: 10, peak: [14.46798, 43.89929, 2094], lake: [14.4183, 43.91102, "سد سبن label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 946, streets: 14 },
  { D: YEH_TRUE_SIZE, slug: 'hadramawt', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Hadramawt", spawn: "Mukalla", spawnElev: 10, flag: null, registered: 1221, inside: 1197, farOutliers: 0, seats: 27, peak: [12.5745, 54.02205, 1139], lake: [15.67938, 48.86174, "غيل عمر label"], airport: "RIY", runway: 3000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 80, spawnTol: 21, minRoadKm: 3785, streets: 14 },
  { D: YEH2_TRUE_SIZE, slug: 'hajjah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Hajjah", spawn: "Ḩajjah", spawnElev: 1800, flag: null, registered: 10084, inside: 9702, farOutliers: 0, seats: 22, peak: [16.5038, 43.47766, 1023], lake: [15.60425, 43.60582, "Ḩajjah reservoir label (no named lake in OSM extract, honest)"], airport: "EAB", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 559, streets: 3 },
  { D: YEI_TRUE_SIZE, slug: 'ibb', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Ibb", spawn: "Ibb", spawnElev: 2050, flag: null, registered: 14301, inside: 13207, farOutliers: 1, seats: 17, peak: [14.05757, 44.43158, 2206], lake: [13.87667, 44.18333, "Ibb reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 970, streets: 11 },
  { D: YEL_TRUE_SIZE, slug: 'lahij', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Lahij", spawn: "Laḩij", spawnElev: 150, flag: null, registered: 2119, inside: 1798, farOutliers: 0, seats: 13, peak: [13.76569, 45.13122, 1814], lake: [13.89969, 45.39054, "سد طسه label"], airport: "OY74", runway: 2819, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 727, streets: 1 },
  { D: YEMR_TRUE_SIZE, slug: 'ma-rib', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Ma'rib", spawn: "Ma'rib", spawnElev: 1100, flag: null, registered: 1770, inside: 1455, farOutliers: 0, seats: 12, peak: [14.78838, 45.104, 1569], lake: [15.37253, 45.32581, "Ma'rib reservoir label (no named lake in OSM extract, honest)"], airport: "MYN", runway: 3000, airports: 1, stations: 1, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 522, streets: 7 },
  { D: YER_TRUE_SIZE, slug: 'raymah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Raymah", spawn: "Al Jabīn", spawnElev: 1800, flag: null, registered: 4038, inside: 3665, farOutliers: 0, seats: 4, peak: [14.57373, 43.64017, 2151], lake: [14.79389, 43.59917, "Al Jabīn reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 165, streets: 0 },
  { D: YESD_TRUE_SIZE, slug: 'sa-dah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Sa`dah", spawn: "Sa'dah", spawnElev: 1870, flag: null, registered: 4537, inside: 4448, farOutliers: 0, seats: 13, peak: [17.15964, 43.44452, 2153], lake: [16.85021, 43.76393, "Sa'dah reservoir label (no named lake in OSM extract, honest)"], airport: "SYE", runway: 3500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 654, streets: 4 },
  { D: YESA_TRUE_SIZE, slug: 'sana-a', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Sana'a", spawn: "Sayyān", spawnElev: 2400, flag: null, registered: 4437, inside: 3873, farOutliers: 3, seats: 11, peak: [15.267, 43.983, 2750], lake: [15.20371, 43.99495, "بحيرة شلال بني مطر label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 1382, streets: 1 },
  { D: YES_TRUE_SIZE, slug: 'shabwah', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Shabwah", spawn: "Ataq", spawnElev: 1100, flag: null, registered: 721, inside: 681, farOutliers: 0, seats: 16, peak: [14.76971, 45.54213, 1392], lake: [14.02617, 48.38098, "كريف شوران label"], airport: "AXK", runway: 2890, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 839, streets: 5 },
  { D: YETI_TRUE_SIZE, slug: 'ta-izz', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "Ta`izz", spawn: "Taiz", spawnElev: 1400, flag: null, registered: 13100, inside: 12873, farOutliers: 0, seats: 18, peak: [13.39472, 44.11141, 2235], lake: [13.3433, 44.33821, "سد ضمران label"], airport: "TAI", runway: 3060, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 34, spawnTol: 21, minRoadKm: 1165, streets: 16 },
  { D: YEA3_TRUE_SIZE, slug: 'adan', iso: 'YE', country: "Yemen", kind: "governorate", captype: "Governorate capital", name: "`Adan", spawn: "Aden", spawnElev: 10, flag: null, registered: 60, inside: 46, farOutliers: 1, seats: 7, peak: [12.7975, 44.7545, 945], lake: [12.77459, 45.02912, "صهاريج عدن label"], airport: "ADE", runway: 3100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 41, spawnTol: 21, minRoadKm: 398, streets: 24 },
  { D: OMAD_TRUE_SIZE, slug: 'ad-dakhliyah', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Ad Dakhliyah", spawn: "Nizwá", spawnElev: 490, flag: null, registered: 1160, inside: 1032, farOutliers: 0, seats: 0, peak: [23.237, 57.264, 2257], lake: [23.21917, 57.20724, "Pool label"], airport: "AOM", runway: 4005, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 67, spawnTol: 21, minRoadKm: 3019, streets: 4 },
  { D: OMABN_TRUE_SIZE, slug: 'al-batnah-north', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Al Batnah North", spawn: "Sohar", spawnElev: 10, flag: null, registered: 813, inside: 657, farOutliers: 1, seats: 0, peak: [24.62428, 56.15943, 980], lake: [23.94715, 57.02662, "Wadi Al Hawasnah & Wadi Bani Omar Dam label"], airport: "OHS", runway: 4015, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 73, spawnTol: 21, minRoadKm: 2603, streets: 20 },
  { D: OMABS_TRUE_SIZE, slug: 'al-batnah-south', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Al Batnah South", spawn: "Rustaq", spawnElev: 320, flag: null, registered: 413, inside: 328, farOutliers: 0, seats: 0, peak: [23.27256, 57.78752, 1758], lake: [23.60221, 58.00027, "سد الفليج label"], airport: "MNH", runway: 4000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 1566, streets: 4 },
  { D: OMAB_TRUE_SIZE, slug: 'al-buraymi', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Al Buraymi", spawn: "Al Buraymī", spawnElev: 300, flag: null, registered: 231, inside: 160, farOutliers: 0, seats: 0, peak: [24.42918, 56.1238, 971], lake: [24.39731, 55.9905, "Reservoir Mahdah Dam label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 35, spawnTol: 21, minRoadKm: 895, streets: 30 },
  { D: OMAD2_TRUE_SIZE, slug: 'al-dhahira', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Al Dhahira", spawn: "‘Ibrī", spawnElev: 320, flag: null, registered: 300, inside: 293, farOutliers: 2, seats: 0, peak: [23.5935, 56.41793, 1070], lake: [23.34269, 55.68654, "Al-Safa Lake label"], airport: "LKW", runway: 3619, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 37, spawnTol: 21, minRoadKm: 1834, streets: 6 },
  { D: OMAW_TRUE_SIZE, slug: 'al-wusta', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Al Wusta", spawn: "Haymā’", spawnElev: 140, flag: null, registered: 135, inside: 81, farOutliers: 16, seats: 0, peak: [20.4795, 56.871, 270], lake: [19.86931, 56.27575, "Haymā’ reservoir label (no named lake in OSM extract, honest)"], airport: "DQM", runway: 4000, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 21, spawnTol: 21, minRoadKm: 1751, streets: 3 },
  { D: OMASN_TRUE_SIZE, slug: 'ash-sharqiyah-north', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Ash Sharqiyah North", spawn: "Ibrā’", spawnElev: 450, flag: null, registered: 506, inside: 411, farOutliers: 0, seats: 0, peak: [22.60932, 59.19199, 1658], lake: [22.83911, 59.24525, "Wadi Shab label"], airport: "OOIA", runway: 1837, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 31, spawnTol: 21, minRoadKm: 1452, streets: 4 },
  { D: OMASS_TRUE_SIZE, slug: 'ash-sharqiyah-south', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Ash Sharqiyah South", spawn: "Sur", spawnElev: 10, flag: null, registered: 341, inside: 208, farOutliers: 0, seats: 0, peak: [21.3945, 58.9605, 270], lake: [22.47667, 59.52889, "Sur reservoir label (no named lake in OSM extract, honest)"], airport: "OM-0007", runway: 4017, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 18, spawnTol: 21, minRoadKm: 815, streets: 3 },
  { D: OMD_TRUE_SIZE, slug: 'dhofar', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Dhofar", spawn: "Şalālah", spawnElev: 15, flag: null, registered: 1109, inside: 1090, farOutliers: 0, seats: 1, peak: [17.5, 54.75, 1350], lake: [17.03798, 54.43404, "Khor Ruri / خور روري label"], airport: "SLL", runway: 4000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 97, spawnTol: 21, minRoadKm: 3755, streets: 30 },
  { D: OMM_TRUE_SIZE, slug: 'musandam', iso: 'OM', country: "Oman", kind: "governorate", captype: "Governorate capital", name: "Musandam", spawn: "Khasab", spawnElev: 10, flag: null, registered: 533, inside: 505, farOutliers: 0, seats: 0, peak: [25.65024, 56.20742, 1565], lake: [26.13569, 56.25507, "سد وادي خصب label"], airport: "KHS", runway: 2500, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 313, streets: 8 },
  { D: OMM2_TRUE_SIZE, slug: 'muscat', iso: 'OM', country: "Oman", kind: "capital city", captype: "National capital", name: "Muscat", spawn: "Muscat", spawnElev: 10, flag: "/flags/asia/om-muscat.png", registered: 456, inside: 417, farOutliers: 1, seats: 0, peak: [23.13147, 58.7042, 1472], lake: [23.62, 58.45, "Gulf of Oman shore label"], airport: "MCT", runway: 4080, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 225, spawnTol: 21, minRoadKm: 1884, streets: 30 },
  { D: AEAD_TRUE_SIZE, slug: 'abu-dhabi', iso: 'AE', country: "United Arab Emirates", kind: "capital city", captype: "National capital", name: "Abu Dhabi", spawn: "Abu Dhabi", spawnElev: 10, flag: "/flags/asia/ae-abu-dhabi.png", registered: 1812, inside: 1419, farOutliers: 0, seats: 0, peak: [24.05796, 55.78086, 831], lake: [24.11434, 55.61674, "lake label"], airport: "AUH", runway: 4106, airports: 8, stations: 3, passenger: 3, railKm: 987, routes: 551, spawnTol: 21, minRoadKm: 8037, streets: 30 },
  { D: AEA_TRUE_SIZE, slug: 'ajman', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Ajman", spawn: "Ajman", spawnElev: 10, flag: "/flags/asia/ae-ajman.png", registered: 32, inside: 15, farOutliers: 0, seats: 0, peak: [25.3888, 55.61833, 28], lake: [25.31177, 55.47878, "Ajman reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 6, routes: 63, spawnTol: 41, minRoadKm: 401, streets: 30 },
  { D: AED_TRUE_SIZE, slug: 'dubay', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Dubay", spawn: "Dubai", spawnElev: 10, flag: "/flags/asia/ae-dubay.png", registered: 160, inside: 126, farOutliers: 0, seats: 0, peak: [24.74325, 56.08111, 960], lake: [25.25, 55.3, "Persian Gulf shore label"], airport: "DWC", runway: 4500, airports: 5, stations: 8, passenger: 8, railKm: 391, routes: 387, spawnTol: 21, minRoadKm: 3829, streets: 9 },
  { D: AEF_TRUE_SIZE, slug: 'fujayrah', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Fujayrah", spawn: "Fujairah", spawnElev: 10, flag: null, registered: 83, inside: 78, farOutliers: 0, seats: 0, peak: [25.6487, 56.12868, 1145], lake: [25.13693, 56.28116, "Wadi Ham Dam 1 - Reservoir label"], airport: "FJR", runway: 3050, airports: 2, stations: 1, passenger: 1, railKm: 40, routes: 56, spawnTol: 21, minRoadKm: 734, streets: 30 },
  { D: AENZ_TRUE_SIZE, slug: 'neutral-zone', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Neutral Zone", spawn: "Neutral Zone", spawnElev: 300, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [24.93, 56.30981, 270], lake: [24.93, 56.203, "Neutral Zone reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 3, streets: 0 },
  { D: AENZ2_TRUE_SIZE, slug: 'neutral-zone-2', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Neutral Zone", spawn: "Mudayrah", spawnElev: 300, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [24.74445, 56.06543, 779], lake: [24.82984, 56.07055, "Hadf Dam Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 63, streets: 2 },
  { D: AERAK_TRUE_SIZE, slug: 'ras-al-khaymah', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Ras Al Khaymah", spawn: "Ras Al Khaimah", spawnElev: 10, flag: "/flags/asia/ae-ras-al-khaymah.png", registered: 152, inside: 137, farOutliers: 0, seats: 0, peak: [25.23736, 56.14, 1450], lake: [25.79808, 56.07973, "Wadi Al Bih Dam - Reservoir label"], airport: "RKT", runway: 3760, airports: 3, stations: 0, passenger: 0, railKm: 23, routes: 50, spawnTol: 21, minRoadKm: 1237, streets: 25 },
  { D: AES_TRUE_SIZE, slug: 'sharjah', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Sharjah", spawn: "Sharjah", spawnElev: 10, flag: "/flags/asia/ae-sharjah.png", registered: 126, inside: 102, farOutliers: 0, seats: 0, peak: [25.0275, 56.17466, 634], lake: [25.01979, 56.36385, "Khawr Kalbā label"], airport: "SHJ", runway: 4060, airports: 2, stations: 0, passenger: 0, railKm: 53, routes: 158, spawnTol: 21, minRoadKm: 2054, streets: 30 },
  { D: AEUAQ_TRUE_SIZE, slug: 'umm-al-qaywayn', iso: 'AE', country: "United Arab Emirates", kind: "emirate", captype: "Emirate capital", name: "Umm Al Qaywayn", spawn: "Umm Al Quwain City", spawnElev: 10, flag: "/flags/asia/ae-umm-al-qaywayn.png", registered: 40, inside: 22, farOutliers: 0, seats: 0, peak: [25.471, 55.7215, 28], lake: [25.55679, 55.66058, "Salt Production label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 14, routes: 52, spawnTol: 21, minRoadKm: 434, streets: 30 },
  { D: QAAD_TRUE_SIZE, slug: 'ad-dawhah', iso: 'QA', country: "Qatar", kind: "capital city", captype: "National capital", name: "Ad Dawhah", spawn: "Doha", spawnElev: 10, flag: null, registered: 49, inside: 44, farOutliers: 0, seats: 0, peak: [25.34871, 51.45508, 22], lake: [25.37545, 51.53096, "Doha reservoir label (no named lake in OSM extract, honest)"], airport: "DIA", runway: 4572, airports: 1, stations: 8, passenger: 8, railKm: 103, routes: 143, spawnTol: 21, minRoadKm: 427, streets: 30 },
  { D: QAAD2_TRUE_SIZE, slug: 'al-daayen', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Al Daayen", spawn: "Az̧ Z̧a‘āyin", spawnElev: 10, flag: null, registered: 17, inside: 17, farOutliers: 0, seats: 0, peak: [25.45857, 51.46211, 22], lake: [25.66744, 51.48306, "Az̧ Z̧a‘āyin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 39, routes: 87, spawnTol: 21, minRoadKm: 482, streets: 18 },
  { D: QAAK_TRUE_SIZE, slug: 'al-khawr', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Al Khawr", spawn: "Al Khawr", spawnElev: 10, flag: null, registered: 30, inside: 24, farOutliers: 0, seats: 0, peak: [25.7515, 51.2725, 22], lake: [25.78194, 51.0509, "Valley of Death Melons label"], airport: "QA-0012", runway: 3293, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 61, spawnTol: 21, minRoadKm: 557, streets: 30 },
  { D: QAAW_TRUE_SIZE, slug: 'al-wakrah', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Al Wakrah", spawn: "Al Wakrah", spawnElev: 10, flag: null, registered: 14, inside: 10, farOutliers: 0, seats: 0, peak: [24.9065, 51.416, 22], lake: [25.08151, 51.60337, "Al Wakrah reservoir label (no named lake in OSM extract, honest)"], airport: "QA-0009", runway: 1205, airports: 1, stations: 1, passenger: 1, railKm: 30, routes: 97, spawnTol: 21, minRoadKm: 622, streets: 30 },
  { D: QAAR_TRUE_SIZE, slug: 'ar-rayyan', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Ar Rayyān", spawn: "Ar Rayyān", spawnElev: 20, flag: null, registered: 98, inside: 98, farOutliers: 0, seats: 1, peak: [24.71999, 51.04616, 26], lake: [24.98132, 51.16957, "TSE Seasonal Storage label"], airport: "XJD", runway: 3750, airports: 2, stations: 2, passenger: 2, railKm: 56, routes: 258, spawnTol: 21, minRoadKm: 2078, streets: 30 },
  { D: QAMAS_TRUE_SIZE, slug: 'madinat-ach-shamal', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Madinat ach Shamal", spawn: "Madīnat ash Shamāl", spawnElev: 10, flag: null, registered: 44, inside: 36, farOutliers: 0, seats: 0, peak: [25.992, 51.183, 22], lake: [26.21933, 51.2009, "Madīnat ash Shamāl reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 17, spawnTol: 21, minRoadKm: 161, streets: 10 },
  { D: QAUS_TRUE_SIZE, slug: 'umm-salal', iso: 'QA', country: "Qatar", kind: "municipality", captype: "Municipal capital", name: "Umm Salal", spawn: "Umm Şalāl ‘Alī", spawnElev: 20, flag: null, registered: 23, inside: 18, farOutliers: 0, seats: 0, peak: [25.45308, 51.31951, 22], lake: [25.55972, 51.3975, "Umm Şalāl ‘Alī reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 30, spawnTol: 21, minRoadKm: 182, streets: 25 },
  { D: BHAJ_TRUE_SIZE, slug: 'al-janubiyah', iso: 'BH', country: "Bahrain", kind: "governorate", captype: "Governorate capital", name: "Al Janūbīyah", spawn: "Ar Rifā‘", spawnElev: 30, flag: "/flags/asia/bh-al-janubiyah.png", registered: 22, inside: 11, farOutliers: 0, seats: 0, peak: [25.95266, 50.52843, 100], lake: [26.22, 50.555, "Ar Rifā‘ reservoir label (no named lake in OSM extract, honest)"], airport: "OBBS", runway: 3800, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 256, streets: 30 },
  { D: BHAM_TRUE_SIZE, slug: 'al-manamah', iso: 'BH', country: "Bahrain", kind: "capital city", captype: "National capital", name: "Al Manāmah", spawn: "Manama", spawnElev: 10, flag: "/flags/asia/bh-al-manamah.png", registered: 47, inside: 26, farOutliers: 1, seats: 0, peak: [26.218, 50.5555, 20], lake: [26.31787, 50.58565, "Manama reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 76, spawnTol: 21, minRoadKm: 153, streets: 30 },
  { D: BHAM2_TRUE_SIZE, slug: 'al-muharraq', iso: 'BH', country: "Bahrain", kind: "governorate", captype: "Governorate capital", name: "Al Muḩarraq", spawn: "Al Muharraq", spawnElev: 10, flag: "/flags/asia/bh-al-muharraq.png", registered: 14, inside: 13, farOutliers: 0, seats: 0, peak: [26.2475, 50.643, 20], lake: [26.34722, 50.61194, "Al Muharraq reservoir label (no named lake in OSM extract, honest)"], airport: "BAH", runway: 3956, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 50, spawnTol: 21, minRoadKm: 103, streets: 30 },
  { D: BHAWB_TRUE_SIZE, slug: 'al-wusta-bahrain', iso: 'BH', country: "Bahrain", kind: "governorate", captype: "Governorate capital", name: "Al Wusţá", spawn: "Madīnat ‘Īsá", spawnElev: 20, flag: null, registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [26.145, 50.578, 20], lake: [26.13469, 50.56837, "almehza lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 79, spawnTol: 21, minRoadKm: 212, streets: 30 },
  { D: BHAS_TRUE_SIZE, slug: 'ash-shamaliyah', iso: 'BH', country: "Bahrain", kind: "governorate", captype: "Governorate capital", name: "Ash Shamālīyah", spawn: "Al Budayyi‘", spawnElev: 10, flag: null, registered: 37, inside: 29, farOutliers: 0, seats: 0, peak: [26.13554, 50.47008, 20], lake: [26.13276, 50.48574, "بحيرة اللوزي label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 69, spawnTol: 21, minRoadKm: 244, streets: 28 },
  { D: KWAA_TRUE_SIZE, slug: 'al-ahmadi', iso: 'KW', country: "Kuwait", kind: "governorate", captype: "Governorate capital", name: "Al Ahmadi", spawn: "Al Aḩmadī", spawnElev: 80, flag: null, registered: 33, inside: 31, farOutliers: 0, seats: 0, peak: [28.9, 47.9395, 105], lake: [28.98694, 48.08389, "Al Aḩmadī reservoir label (no named lake in OSM extract, honest)"], airport: "XIJ", runway: 3020, airports: 3, stations: 2, passenger: 0, railKm: 0, routes: 142, spawnTol: 21, minRoadKm: 1754, streets: 30 },
  { D: KWAA2_TRUE_SIZE, slug: 'al-asimah', iso: 'KW', country: "Kuwait", kind: "capital city", captype: "National capital", name: "Al Asimah", spawn: "Kuwait City", spawnElev: 10, flag: null, registered: 32, inside: 27, farOutliers: 0, seats: 0, peak: [29.4388, 48.37005, 28], lake: [29.36828, 47.99347, "Green Belt Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 81, spawnTol: 21, minRoadKm: 300, streets: 30 },
  { D: KWAF_TRUE_SIZE, slug: 'al-farwaniyah', iso: 'KW', country: "Kuwait", kind: "governorate", captype: "Governorate capital", name: "Al Farwaniyah", spawn: "Al Farwānīyah", spawnElev: 30, flag: null, registered: 15, inside: 15, farOutliers: 0, seats: 0, peak: [29.23985, 47.92076, 28], lake: [29.3675, 47.95861, "Al Farwānīyah reservoir label (no named lake in OSM extract, honest)"], airport: "KWI", runway: 4580, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 172, spawnTol: 21, minRoadKm: 756, streets: 30 },
  { D: KWAJ_TRUE_SIZE, slug: 'al-jahrah', iso: 'KW', country: "Kuwait", kind: "governorate", captype: "Governorate capital", name: "Al Jahrah", spawn: "Al Jahrā’", spawnElev: 20, flag: null, registered: 18, inside: 14, farOutliers: 0, seats: 0, peak: [29.65126, 47.68985, 94], lake: [29.31339, 47.67801, "خزان تجميع مياة الأمطار label"], airport: "OKAS", runway: 2989, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 128, spawnTol: 21, minRoadKm: 1803, streets: 30 },
  { D: KWH_TRUE_SIZE, slug: 'hawalli', iso: 'KW', country: "Kuwait", kind: "governorate", captype: "Governorate capital", name: "Hawalli", spawn: "Ḩawallī", spawnElev: 20, flag: null, registered: 15, inside: 14, farOutliers: 0, seats: 0, peak: [29.32997, 48.06964, 28], lake: [29.33046, 48.07602, "Boulevard Salmiya Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 105, spawnTol: 21, minRoadKm: 312, streets: 30 },
  { D: KWMAK_TRUE_SIZE, slug: 'mubarak-al-kabeer', iso: 'KW', country: "Kuwait", kind: "governorate", captype: "Governorate capital", name: "Mubarak Al-Kabeer", spawn: "Mubārak al Kabīr", spawnElev: 20, flag: null, registered: 14, inside: 9, farOutliers: 0, seats: 0, peak: [29.2595, 48.0575, 28], lake: [29.09979, 48.08716, "Mubārak al Kabīr reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 0, railKm: 4, routes: 70, spawnTol: 21, minRoadKm: 251, streets: 30 },
  { D: IRA_TRUE_SIZE, slug: 'alborz', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Alborz", spawn: "Karaj", spawnElev: 1310, flag: null, registered: 538, inside: 448, farOutliers: 0, seats: 5, peak: [36.1076, 51.05075, 3016], lake: [35.98181, 51.10728, "دریاچه سد امیرکبیر label"], airport: "PYK", runway: 3659, airports: 2, stations: 6, passenger: 6, railKm: 207, routes: 780, spawnTol: 21, minRoadKm: 2524, streets: 30 },
  { D: IRA2_TRUE_SIZE, slug: 'ardebil', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Ardebil", spawn: "Ardabīl", spawnElev: 1330, flag: null, registered: 2172, inside: 1951, farOutliers: 7, seats: 8, peak: [38.267, 47.833, 3608], lake: [38.05109, 48.06823, "سد یامچی label"], airport: "ADU", runway: 3299, airports: 2, stations: 0, passenger: 0, railKm: 184, routes: 554, spawnTol: 21, minRoadKm: 4866, streets: 30 },
  { D: IRB_TRUE_SIZE, slug: 'bushehr', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Bushehr", spawn: "Bushehr", spawnElev: 10, flag: null, registered: 1026, inside: 983, farOutliers: 1, seats: 9, peak: [28.72046, 51.46768, 1474], lake: [29.44311, 51.1745, "آبشارتل سرکوب label"], airport: "BUZ", runway: 4470, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 578, spawnTol: 21, minRoadKm: 4452, streets: 30 },
  { D: IRCMA_TRUE_SIZE, slug: 'chahar-mahall-and-bakhtiari', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Chahar Mahall and Bakhtiari", spawn: "Shahr-e Kord", spawnElev: 2060, flag: null, registered: 1102, inside: 1041, farOutliers: 0, seats: 8, peak: [32.35, 50.083, 3166], lake: [31.83026, 51.09449, "تالاب گندمان label"], airport: "CQD", runway: 3298, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 411, spawnTol: 21, minRoadKm: 3012, streets: 30 },
  { D: IREA_TRUE_SIZE, slug: 'east-azarbaijan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "East Azarbaijan", spawn: "Tabriz", spawnElev: 1360, flag: null, registered: 3474, inside: 2941, farOutliers: 0, seats: 19, peak: [38.22163, 47.70321, 2833], lake: [37.7, 45.3, "Lake Urmia label"], airport: "TBZ", runway: 3604, airports: 3, stations: 8, passenger: 8, railKm: 1238, routes: 1448, spawnTol: 21, minRoadKm: 9295, streets: 30 },
  { D: IRE_TRUE_SIZE, slug: 'esfahan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Esfahan", spawn: "Isfahan", spawnElev: 1570, flag: null, registered: 2753, inside: 2732, farOutliers: 0, seats: 24, peak: [30.96225, 51.42419, 3305], lake: [33.53849, 54.06091, "استخر label"], airport: "IFN", runway: 4397, airports: 8, stations: 8, passenger: 8, railKm: 1137, routes: 2379, spawnTol: 21, minRoadKm: 16257, streets: 30 },
  { D: IRF_TRUE_SIZE, slug: 'fars', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Fars", spawn: "Shiraz", spawnElev: 1480, flag: null, registered: 4963, inside: 4895, farOutliers: 0, seats: 30, peak: [30.4021, 51.94736, 2783], lake: [29.4, 53.9, "Lake Bakhtegan label"], airport: "SYZ", runway: 4372, airports: 8, stations: 8, passenger: 8, railKm: 546, routes: 2206, spawnTol: 21, minRoadKm: 17716, streets: 30 },
  { D: IRG_TRUE_SIZE, slug: 'gilan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Gilan", spawn: "Rasht", spawnElev: 10, flag: null, registered: 4935, inside: 4830, farOutliers: 0, seats: 15, peak: [36.84142, 50.38394, 2777], lake: [37.4, 49.9, "Caspian Sea shore label"], airport: "RAS", runway: 2917, airports: 2, stations: 8, passenger: 8, railKm: 140, routes: 927, spawnTol: 21, minRoadKm: 4744, streets: 30 },
  { D: IRG2_TRUE_SIZE, slug: 'golestan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Golestan", spawn: "Gorgān", spawnElev: 140, flag: null, registered: 1439, inside: 1424, farOutliers: 0, seats: 13, peak: [36.51313, 54.11945, 2871], lake: [36.9, 54.0, "Caspian Sea shore label"], airport: "GBT", runway: 3300, airports: 5, stations: 4, passenger: 4, railKm: 186, routes: 477, spawnTol: 21, minRoadKm: 3552, streets: 30 },
  { D: IRH_TRUE_SIZE, slug: 'hamadan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Hamadan", spawn: "Hamadān", spawnElev: 1850, flag: null, registered: 1400, inside: 1345, farOutliers: 0, seats: 9, peak: [34.60991, 48.47497, 2690], lake: [35.06283, 48.63175, "دریاچه label"], airport: "HDM", runway: 3234, airports: 2, stations: 1, passenger: 1, railKm: 326, routes: 736, spawnTol: 21, minRoadKm: 4905, streets: 30 },
  { D: IRH2_TRUE_SIZE, slug: 'hormozgan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Hormozgan", spawn: "Bandar Abbas", spawnElev: 10, flag: null, registered: 2981, inside: 2702, farOutliers: 1, seats: 11, peak: [27.88693, 56.34675, 2438], lake: [26.67517, 54.73624, "کفه چاه مسلم label"], airport: "GSM", runway: 4226, airports: 8, stations: 1, passenger: 1, railKm: 422, routes: 429, spawnTol: 21, minRoadKm: 7300, streets: 30 },
  { D: IRI_TRUE_SIZE, slug: 'ilam', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Ilam", spawn: "Īlām", spawnElev: 1430, flag: null, registered: 979, inside: 803, farOutliers: 0, seats: 9, peak: [33.39322, 46.78102, 2105], lake: [33.48494, 46.41594, "سد ایلام label"], airport: "IIL", runway: 2799, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 273, spawnTol: 21, minRoadKm: 2563, streets: 30 },
  { D: IRK_TRUE_SIZE, slug: 'kerman', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Kerman", spawn: "Kerman", spawnElev: 1750, flag: null, registered: 6509, inside: 6358, farOutliers: 0, seats: 21, peak: [29.517, 57.267, 3375], lake: [29.7697, 55.22777, "دریاچه مخرگه label"], airport: "KER", runway: 3851, airports: 7, stations: 3, passenger: 3, railKm: 1142, routes: 1424, spawnTol: 21, minRoadKm: 13968, streets: 30 },
  { D: IRK2_TRUE_SIZE, slug: 'kermanshah', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Kermanshah", spawn: "Kermanshah", spawnElev: 1350, flag: null, registered: 3248, inside: 3012, farOutliers: 0, seats: 13, peak: [34.99781, 46.47238, 2530], lake: [34.18299, 45.94931, "سراب label"], airport: "KSH", runway: 3418, airports: 3, stations: 1, passenger: 1, railKm: 55, routes: 645, spawnTol: 21, minRoadKm: 5305, streets: 30 },
  { D: IRK3_TRUE_SIZE, slug: 'khuzestan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Khuzestan", spawn: "Ahvaz", spawnElev: 20, flag: null, registered: 6179, inside: 6026, farOutliers: 0, seats: 24, peak: [32.65502, 49.63322, 2430], lake: [30.6, 48.7, "Shadegan Marsh label"], airport: "AWZ", runway: 3398, airports: 8, stations: 8, passenger: 8, railKm: 957, routes: 1289, spawnTol: 21, minRoadKm: 11159, streets: 30 },
  { D: IRKAB_TRUE_SIZE, slug: 'kohgiluyeh-and-buyer-ahmad', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Kohgiluyeh and Buyer Ahmad", spawn: "Yasuj", spawnElev: 1870, flag: null, registered: 2425, inside: 2091, farOutliers: 2, seats: 7, peak: [30.90603, 51.43293, 3307], lake: [30.57202, 51.56573, "سد شاه قاسم label"], airport: "GCH", runway: 1850, airports: 2, stations: 1, passenger: 1, railKm: 0, routes: 276, spawnTol: 21, minRoadKm: 2218, streets: 30 },
  { D: IRK4_TRUE_SIZE, slug: 'kordestan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Kordestan", spawn: "Sanandaj", spawnElev: 1500, flag: null, registered: 2107, inside: 2020, farOutliers: 0, seats: 7, peak: [35.04887, 46.43966, 2421], lake: [35.75121, 47.89613, "دریاچه سد تالوار label"], airport: "SDG", runway: 2640, airports: 2, stations: 1, passenger: 1, railKm: 111, routes: 473, spawnTol: 21, minRoadKm: 5677, streets: 30 },
  { D: IRL_TRUE_SIZE, slug: 'lorestan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Lorestan", spawn: "Khorramabad", spawnElev: 1140, flag: null, registered: 4023, inside: 3824, farOutliers: 0, seats: 10, peak: [33.34024, 49.30444, 3061], lake: [33.33139, 47.14252, "سد سیمره label"], airport: "KHD", runway: 3200, airports: 1, stations: 3, passenger: 3, railKm: 198, routes: 618, spawnTol: 21, minRoadKm: 5666, streets: 30 },
  { D: IRM_TRUE_SIZE, slug: 'markazi', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Markazi", spawn: "Arāk", spawnElev: 1750, flag: null, registered: 1604, inside: 1436, farOutliers: 3, seats: 11, peak: [34.11542, 50.90501, 2518], lake: [34.65579, 49.75604, "ابگیر فصلی label"], airport: "AJK", runway: 2990, airports: 2, stations: 6, passenger: 6, railKm: 500, routes: 821, spawnTol: 21, minRoadKm: 6193, streets: 30 },
  { D: IRM2_TRUE_SIZE, slug: 'mazandaran', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Mazandaran", spawn: "Sari", spawnElev: 50, flag: null, registered: 4181, inside: 4058, farOutliers: 32, seats: 21, peak: [35.951, 52.11, 4208], lake: [36.7, 52.8, "Caspian Sea shore label"], airport: "SRY", runway: 2648, airports: 5, stations: 8, passenger: 8, railKm: 233, routes: 1074, spawnTol: 21, minRoadKm: 5330, streets: 30 },
  { D: IRNK_TRUE_SIZE, slug: 'north-khorasan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "North Khorasan", spawn: "Bojnūrd", spawnElev: 1070, flag: null, registered: 1169, inside: 1001, farOutliers: 0, seats: 6, peak: [37.03272, 57.90033, 2300], lake: [37.72545, 57.13509, "سد شیرین دره label"], airport: "BJB", runway: 3225, airports: 2, stations: 0, passenger: 0, railKm: 122, routes: 318, spawnTol: 21, minRoadKm: 2827, streets: 30 },
  { D: IRQ_TRUE_SIZE, slug: 'qazvin', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Qazvin", spawn: "Qazvin", spawnElev: 1270, flag: null, registered: 1064, inside: 1019, farOutliers: 0, seats: 5, peak: [36.17882, 50.5757, 2122], lake: [35.81925, 49.44101, "دریاچه سد نهب label"], airport: "GZW", runway: 1119, airports: 3, stations: 8, passenger: 8, railKm: 340, routes: 479, spawnTol: 21, minRoadKm: 3974, streets: 30 },
  { D: IRQ2_TRUE_SIZE, slug: 'qom', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Qom", spawn: "Qom", spawnElev: 930, flag: null, registered: 384, inside: 374, farOutliers: 0, seats: 0, peak: [34.19794, 50.87955, 2408], lake: [34.5, 51.8, "Lake Namak label"], airport: "OIIC", runway: 3233, airports: 3, stations: 2, passenger: 2, railKm: 480, routes: 482, spawnTol: 21, minRoadKm: 2546, streets: 30 },
  { D: IRRK_TRUE_SIZE, slug: 'razavi-khorasan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Razavi Khorasan", spawn: "Mashhad", spawnElev: 985, flag: null, registered: 4869, inside: 4768, farOutliers: 1, seats: 27, peak: [36.28068, 59.04927, 2487], lake: [36.49735, 59.27839, "ذخیره آب کشاورزی label"], airport: "MHD", runway: 3925, airports: 5, stations: 8, passenger: 8, railKm: 1921, routes: 1835, spawnTol: 21, minRoadKm: 16357, streets: 30 },
  { D: IRS_TRUE_SIZE, slug: 'semnan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Semnan", spawn: "Semnan", spawnElev: 1130, flag: null, registered: 749, inside: 674, farOutliers: 1, seats: 5, peak: [36.57621, 54.76372, 2920], lake: [34.5, 51.8, "Lake Namak label"], airport: "SNX", runway: 3578, airports: 7, stations: 5, passenger: 5, railKm: 1230, routes: 491, spawnTol: 21, minRoadKm: 3927, streets: 30 },
  { D: IRSAB_TRUE_SIZE, slug: 'sistan-and-baluchestan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Sistan and Baluchestan", spawn: "Zahedan", spawnElev: 1380, flag: null, registered: 5504, inside: 5428, farOutliers: 0, seats: 20, peak: [28.6, 61.133, 2956], lake: [30.8, 61.6, "Hamun Lake label"], airport: "ZAH", runway: 4280, airports: 8, stations: 4, passenger: 4, railKm: 570, routes: 715, spawnTol: 21, minRoadKm: 12229, streets: 30 },
  { D: IRSK_TRUE_SIZE, slug: 'south-khorasan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "South Khorasan", spawn: "Bīrjand", spawnElev: 1490, flag: null, registered: 2612, inside: 2106, farOutliers: 232, seats: 9, peak: [33.22021, 60.24744, 2130], lake: [32.67446, 60.35606, "سد اسدیه label"], airport: "XBJ", runway: 2902, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 436, spawnTol: 21, minRoadKm: 6934, streets: 30 },
  { D: IRT_TRUE_SIZE, slug: 'tehran', iso: 'IR', country: "Iran", kind: "capital city", captype: "National capital", name: "Tehran", spawn: "Tehran", spawnElev: 1190, flag: null, registered: 1719, inside: 1597, farOutliers: 0, seats: 15, peak: [35.78507, 52.1536, 4208], lake: [35.76743, 51.02381, "رودخانه کرج label"], airport: "IKA", runway: 4198, airports: 8, stations: 8, passenger: 8, railKm: 1469, routes: 2977, spawnTol: 21, minRoadKm: 9448, streets: 30 },
  { D: IRWA_TRUE_SIZE, slug: 'west-azarbaijan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "West Azarbaijan", spawn: "Orūmīyeh", spawnElev: 1330, flag: "/flags/asia/ir-west-azarbaijan.png", registered: 3319, inside: 3145, farOutliers: 0, seats: 16, peak: [38.55399, 44.57372, 2717], lake: [36.1638, 45.38189, "سه رچاوه label"], airport: "OMH", runway: 3249, airports: 3, stations: 0, passenger: 0, railKm: 272, routes: 1107, spawnTol: 21, minRoadKm: 7850, streets: 30 },
  { D: IRY_TRUE_SIZE, slug: 'yazd', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Yazd", spawn: "Yazd", spawnElev: 1230, flag: null, registered: 1162, inside: 996, farOutliers: 0, seats: 10, peak: [31.6, 54.067, 3056], lake: [32.13818, 52.88325, "باتلاق گاوخونی label"], airport: "AZD", runway: 4098, airports: 4, stations: 3, passenger: 3, railKm: 1966, routes: 865, spawnTol: 21, minRoadKm: 7576, streets: 30 },
  { D: IRZ_TRUE_SIZE, slug: 'zanjan', iso: 'IR', country: "Iran", kind: "province", captype: "Provincial capital", name: "Zanjan", spawn: "Zanjan", spawnElev: 1660, flag: null, registered: 1248, inside: 1189, farOutliers: 2, seats: 6, peak: [36.66879, 47.29843, 2498], lake: [36.32174, 48.33751, "دریاچه سد گلابر label"], airport: "JWN", runway: 2999, airports: 1, stations: 3, passenger: 3, railKm: 188, routes: 491, spawnTol: 21, minRoadKm: 4969, streets: 30 },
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

// Master World ENTER: Asia Arabia+Iran 8 layer countries, 103/103.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "SA", 13, 5125, 1],
  [asia, "YE", 21, 81298, 0],
  [asia, "OM", 11, 5997, 1],
  [asia, "AE", 9, 2406, 6],
  [asia, "QA", 7, 275, 0],
  [asia, "BH", 5, 124, 3],
  [asia, "KW", 6, 127, 0],
  [asia, "IR", 31, 81837, 1]]) {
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
  const sa = asia.countries.find((x) => x.iso2 === 'SA');
  ok(sa.admin1.find((a) => a.slug === 'ar-riyad').spawn === 'Riyadh'
    && sa.admin1.find((a) => a.slug === 'makkah').spawn === 'Makkah'
    && sa.admin1.find((a) => a.slug === 'ash-sharqiyah').route === '/ash-sharqiyah-saudi-arabia',
    'Riyadh capital + Makkah spawns, ash-sharqiyah collision suffixed named');
  const ye = asia.countries.find((x) => x.iso2 === 'YE');
  ok(ye.admin1.find((a) => a.slug === 'amanat-al-asimah').spawn === 'Sanaa'
    && ye.admin1.find((a) => a.slug === 'adan').spawn === 'Aden'
    && ye.admin1.find((a) => a.slug === 'al-jawf').route === '/al-jawf-yemen',
    'Sanaa capital + Aden spawns, al-jawf collision suffixed named');
  const om = asia.countries.find((x) => x.iso2 === 'OM');
  ok(om.admin1.find((a) => a.slug === 'muscat').spawn === 'Muscat'
    && om.admin1.find((a) => a.slug === 'dhofar').spawn === 'Şalālah',
    'Muscat capital + Salalah spawns');
  const ae = asia.countries.find((x) => x.iso2 === 'AE');
  ok(ae.admin1.find((a) => a.slug === 'abu-dhabi').spawn === 'Abu Dhabi'
    && ae.admin1.find((a) => a.slug === 'dubay').spawn === 'Dubai'
    && ae.admin1.find((a) => a.slug === 'neutral-zone').route === '/neutral-zone',
    'Abu Dhabi capital + Dubai/Neutral Zone spawns named');
  const qa = asia.countries.find((x) => x.iso2 === 'QA');
  ok(qa.admin1.find((a) => a.slug === 'ad-dawhah').spawn === 'Doha',
    'Doha capital spawn');
  const bh = asia.countries.find((x) => x.iso2 === 'BH');
  ok(bh.admin1.find((a) => a.slug === 'al-manamah').spawn === 'Manama'
    && bh.admin1.find((a) => a.slug === 'al-wusta').route === '/al-wusta-bahrain',
    'Manama capital spawn, al-wusta collision suffixed named');
  const kw = asia.countries.find((x) => x.iso2 === 'KW');
  ok(kw.admin1.find((a) => a.slug === 'al-asimah').spawn === 'Kuwait City',
    'Kuwait City capital spawn');
  const ir = asia.countries.find((x) => x.iso2 === 'IR');
  ok(ir.admin1.find((a) => a.slug === 'tehran').spawn === 'Tehran'
    && ir.admin1.find((a) => a.slug === 'razavi-khorasan').spawn === 'Mashhad'
    && ir.admin1.find((a) => a.slug === 'esfahan').spawn === 'Isfahan',
    'Tehran capital + Mashhad/Isfahan spawns');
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
  ok(asiaBuilt.length === 349
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 349/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "SA", 24.69, 46.72, "/ar-riyad"],
  [asia, "SA", 21.43, 39.83, "/makkah"],
  [asia, "YE", 15.35, 44.21, "/amanat-al-asimah"],
  [asia, "YE", 12.78, 45.04, "/adan"],
  [asia, "OM", 23.58, 58.41, "/muscat"],
  [asia, "AE", 24.21, 55.74, "/abu-dhabi"],
  [asia, "AE", 25.08, 55.31, "/dubay"],
  [asia, "QA", 25.29, 51.53, "/ad-dawhah"],
  [asia, "BH", 26.23, 50.59, "/al-manamah"],
  [asia, "KW", 29.37, 47.97, "/al-asimah"],
  [asia, "IR", 35.69, 51.42, "/tehran"],
  [asia, "IR", 36.30, 59.61, "/razavi-khorasan"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Riyadh', asia, 'sa-ar-riyad', '/ar-riyad'],
  ['Makkah', asia, 'sa-makkah', '/makkah'],
  ['Dammam', asia, 'sa-ash-sharqiyah', '/ash-sharqiyah-saudi-arabia'],
  ['Sanaa', asia, 'ye-amanat-al-asimah', '/amanat-al-asimah'],
  ['Aden', asia, 'ye-adan', '/adan'],
  ['Muscat', asia, 'om-muscat', '/muscat'],
  ['Salalah', asia, 'om-dhofar', '/dhofar'],
  ['Abu Dhabi', asia, 'ae-abu-dhabi', '/abu-dhabi'],
  ['Dubai', asia, 'ae-dubay', '/dubay'],
  ['Doha', asia, 'qa-ad-dawhah', '/ad-dawhah'],
  ['Manama', asia, 'bh-al-manamah', '/al-manamah'],
  ['Kuwait City', asia, 'kw-al-asimah', '/al-asimah'],
  ['Tehran', asia, 'ir-tehran', '/tehran'],
  ['Mashhad', asia, 'ir-razavi-khorasan', '/razavi-khorasan'],
  ['Isfahan', asia, 'ir-esfahan', '/esfahan']]) {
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

console.log(`asia-arabia-iran-true-size: ${checks} checks pass`);
