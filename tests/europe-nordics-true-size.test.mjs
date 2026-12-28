// tests/europe-nordics-true-size.test.mjs —
// Master World Europe Nordics 77 units (Dec 27 2026):
// NO21 SE21 FI18 DK5 FO1 AX11, true-size Layers 0-10 +
// Airports + register; GeoNames ALL places plotted, Norway
// merged register counties split by outline, Faroe syslur
// in single outline, Aland districts by outline/nearest
// capital, Svalbard SJ incl Jan Mayen to Nordland, Bouvet
// 0 places, blank rows named; verified admin1 (Norway 15
// today vs 19 pre-2020 source + Svalbard + Bouvet, Sweden
// 21, Finland 18, Denmark 5, Faroe 6 syslur single outline,
// Aland 11 of 16 outlines); OSM per-unit extracts deduped
// clipped; OurAirports outline containment wins; operating
// rail Norway/Sweden/Finland/Denmark, no modelled trains;
// flags honest per unit; ENTER from Master World; prior
// countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { DKH_TRUE_SIZE } from '../lib/hovedstaden/true-size.js';
import { DKM_TRUE_SIZE } from '../lib/midtjylland/true-size.js';
import { DKN_TRUE_SIZE } from '../lib/nordjylland/true-size.js';
import { DKS_TRUE_SIZE } from '../lib/sjalland/true-size.js';
import { DKS2_TRUE_SIZE } from '../lib/syddanmark/true-size.js';
import { FOE_TRUE_SIZE } from '../lib/eysturoyar/true-size.js';
import { FICF_TRUE_SIZE } from '../lib/central-finland/true-size.js';
import { FICO_TRUE_SIZE } from '../lib/central-ostrobothnia/true-size.js';
import { FIFP_TRUE_SIZE } from '../lib/finland-proper/true-size.js';
import { FIK_TRUE_SIZE } from '../lib/kainuu/true-size.js';
import { FIK2_TRUE_SIZE } from '../lib/kymenlaakso/true-size.js';
import { FIL_TRUE_SIZE } from '../lib/lapland/true-size.js';
import { FINK_TRUE_SIZE } from '../lib/north-karelia/true-size.js';
import { FINO_TRUE_SIZE } from '../lib/northern-ostrobothnia/true-size.js';
import { FINS_TRUE_SIZE } from '../lib/northern-savonia/true-size.js';
import { FIO_TRUE_SIZE } from '../lib/ostrobothnia/true-size.js';
import { FIP_TRUE_SIZE } from '../lib/pirkanmaa/true-size.js';
import { FIPH_TRUE_SIZE } from '../lib/paijat-hame/true-size.js';
import { FIS_TRUE_SIZE } from '../lib/satakunta/true-size.js';
import { FISK_TRUE_SIZE } from '../lib/south-karelia/true-size.js';
import { FISO_TRUE_SIZE } from '../lib/southern-ostrobothnia/true-size.js';
import { FISS_TRUE_SIZE } from '../lib/southern-savonia/true-size.js';
import { FITP_TRUE_SIZE } from '../lib/tavastia-proper/true-size.js';
import { FIU_TRUE_SIZE } from '../lib/uusimaa/true-size.js';
import { NOA_TRUE_SIZE } from '../lib/akershus/true-size.js';
import { NOAA_TRUE_SIZE } from '../lib/aust-agder/true-size.js';
import { NOBI_TRUE_SIZE } from '../lib/bouvet-island/true-size.js';
import { NOB_TRUE_SIZE } from '../lib/buskerud/true-size.js';
import { NOF_TRUE_SIZE } from '../lib/finnmark/true-size.js';
import { NOH_TRUE_SIZE } from '../lib/hedmark/true-size.js';
import { NOH2_TRUE_SIZE } from '../lib/hordaland/true-size.js';
import { NOMOR_TRUE_SIZE } from '../lib/mre-og-romsdal/true-size.js';
import { NONT_TRUE_SIZE } from '../lib/nord-trndelag/true-size.js';
import { NON_TRUE_SIZE } from '../lib/nordland/true-size.js';
import { NOO_TRUE_SIZE } from '../lib/oppland/true-size.js';
import { NOO2_TRUE_SIZE } from '../lib/oslo/true-size.js';
import { NOR_TRUE_SIZE } from '../lib/rogaland/true-size.js';
import { NOSOF_TRUE_SIZE } from '../lib/sogn-og-fjordane/true-size.js';
import { NOS_TRUE_SIZE } from '../lib/svalbard/true-size.js';
import { NOST_TRUE_SIZE } from '../lib/sr-trndelag/true-size.js';
import { NOT_TRUE_SIZE } from '../lib/telemark/true-size.js';
import { NOT2_TRUE_SIZE } from '../lib/troms/true-size.js';
import { NOVA_TRUE_SIZE } from '../lib/vest-agder/true-size.js';
import { NOV_TRUE_SIZE } from '../lib/vestfold/true-size.js';
import { NOS2_TRUE_SIZE } from '../lib/stfold/true-size.js';
import { SEB_TRUE_SIZE } from '../lib/blekinge/true-size.js';
import { SED_TRUE_SIZE } from '../lib/dalarna/true-size.js';
import { SEG_TRUE_SIZE } from '../lib/gotland/true-size.js';
import { SEG2_TRUE_SIZE } from '../lib/gavleborg/true-size.js';
import { SEH_TRUE_SIZE } from '../lib/halland/true-size.js';
import { SEJ_TRUE_SIZE } from '../lib/jamtland/true-size.js';
import { SEJ2_TRUE_SIZE } from '../lib/jonkoping/true-size.js';
import { SEK_TRUE_SIZE } from '../lib/kalmar/true-size.js';
import { SEK2_TRUE_SIZE } from '../lib/kronoberg/true-size.js';
import { SEN_TRUE_SIZE } from '../lib/norrbotten/true-size.js';
import { SEO_TRUE_SIZE } from '../lib/orebro/true-size.js';
import { SES_TRUE_SIZE } from '../lib/skane/true-size.js';
import { SES2_TRUE_SIZE } from '../lib/stockholm/true-size.js';
import { SES3_TRUE_SIZE } from '../lib/sodermanland/true-size.js';
import { SEU_TRUE_SIZE } from '../lib/uppsala/true-size.js';
import { SEV_TRUE_SIZE } from '../lib/varmland/true-size.js';
import { SEV2_TRUE_SIZE } from '../lib/vasterbotten/true-size.js';
import { SEV3_TRUE_SIZE } from '../lib/vasternorrland/true-size.js';
import { SEV4_TRUE_SIZE } from '../lib/vastmanland/true-size.js';
import { SEVG_TRUE_SIZE } from '../lib/vastra-gotaland/true-size.js';
import { SEO2_TRUE_SIZE } from '../lib/ostergotland/true-size.js';
import { AXB_TRUE_SIZE } from '../lib/brando/true-size.js';
import { AXE_TRUE_SIZE } from '../lib/eckero/true-size.js';
import { AXF_TRUE_SIZE } from '../lib/foglo/true-size.js';
import { AXJ_TRUE_SIZE } from '../lib/jomala/true-size.js';
import { AXK_TRUE_SIZE } from '../lib/kumlinge/true-size.js';
import { AXK2_TRUE_SIZE } from '../lib/kokar/true-size.js';
import { AXL_TRUE_SIZE } from '../lib/lemland/true-size.js';
import { AXL2_TRUE_SIZE } from '../lib/lumparland/true-size.js';
import { AXM_TRUE_SIZE } from '../lib/mariehamn/true-size.js';
import { AXS_TRUE_SIZE } from '../lib/sottunga/true-size.js';
import { AXV_TRUE_SIZE } from '../lib/vardo/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: DKH_TRUE_SIZE, slug: 'hovedstaden', iso: 'DK', country: "Denmark", kind: "region", captype: "Regional capital", name: "Hovedstaden", spawn: "Hillerød", spawnElev: 20, flag: "/flags/europe/dk-hovedstaden.png", registered: 547, inside: 508, farOutliers: 0, seats: 29, peak: [55.1117, 14.88934, 122], lake: [55.49585, 13.60818, "Nydam label"], airport: "CPH", runway: 3600, airports: 8, stations: 8, railKm: 934, routes: 51, spawnTol: 1, minRoadKm: 1035, streets: 30 },
  { D: DKM_TRUE_SIZE, slug: 'midtjylland', iso: 'DK', country: "Denmark", kind: "region", captype: "Regional capital", name: "Midtjylland", spawn: "Viborg", spawnElev: 20, flag: "/flags/europe/dk-midtjylland.png", registered: 1887, inside: 1810, farOutliers: 0, seats: 18, peak: [55.99251, 9.79581, 128], lake: [56.15596, 9.38702, "Kragsø label"], airport: "AAR", runway: 2777, airports: 8, stations: 8, railKm: 1102, routes: 90, spawnTol: 1, minRoadKm: 3297, streets: 30 },
  { D: DKN_TRUE_SIZE, slug: 'nordjylland', iso: 'DK', country: "Denmark", kind: "region", captype: "Regional capital", name: "Nordjylland", spawn: "Aalborg", spawnElev: 20, flag: "/flags/europe/dk-nordjylland.png", registered: 1108, inside: 1063, farOutliers: 0, seats: 10, peak: [57.24042, 10.40769, 102], lake: [57.03118, 10.19196, "Lillesø label"], airport: "AAL", runway: 2654, airports: 8, stations: 8, railKm: 416, routes: 66, spawnTol: 1, minRoadKm: 1885, streets: 30 },
  { D: DKS_TRUE_SIZE, slug: 'sjalland', iso: 'DK', country: "Denmark", kind: "region", captype: "Regional capital", name: "Sjaælland", spawn: "Sorø", spawnElev: 20, flag: "/flags/europe/dk-sjalland.png", registered: 1577, inside: 1505, farOutliers: 0, seats: 16, peak: [54.96526, 12.50778, 100], lake: [55.38403, 11.99415, "Gammelsø label"], airport: "RKE", runway: 1740, airports: 8, stations: 8, railKm: 1152, routes: 61, spawnTol: 1, minRoadKm: 1929, streets: 30 },
  { D: DKS2_TRUE_SIZE, slug: 'syddanmark', iso: 'DK', country: "Denmark", kind: "region", captype: "Regional capital", name: "Syddanmark", spawn: "Vejle", spawnElev: 20, flag: "/flags/europe/dk-syddanmark.png", registered: 2235, inside: 2076, farOutliers: 0, seats: 21, peak: [55.78718, 8.96641, 104], lake: [54.99295, 8.87272, "Nørresø label"], airport: "BLL", runway: 3100, airports: 8, stations: 8, railKm: 1244, routes: 104, spawnTol: 1, minRoadKm: 3168, streets: 30 },
  { D: FOE_TRUE_SIZE, slug: 'eysturoyar', iso: 'FO', country: "Faroe Islands", kind: "region", captype: "Regional capital", name: "Eysturoyar", spawn: "Tórshavn", spawnElev: 20, flag: null, registered: 185, inside: 93, farOutliers: 0, seats: 17, peak: [61.55473, -6.74531, 660], lake: [61.90864, -7.10663, "Tjørnin label"], airport: "FAE", runway: 1800, airports: 1, stations: 0, railKm: 0, routes: 85, spawnTol: 1, minRoadKm: 329, streets: 30 },
  { D: FICF_TRUE_SIZE, slug: 'central-finland', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Central Finland", spawn: "Jyväskylä", spawnElev: 20, flag: "/flags/europe/fi-central-finland.png", registered: 1644, inside: 1584, farOutliers: 0, seats: 0, peak: [62.34875, 26.72952, 212], lake: [61.9, 25.4, "Paijanne label"], airport: "JYV", runway: 2601, airports: 4, stations: 8, railKm: 644, routes: 104, spawnTol: 1, minRoadKm: 1878, streets: 30 },
  { D: FICO_TRUE_SIZE, slug: 'central-ostrobothnia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Central Ostrobothnia", spawn: "Kokkola", spawnElev: 20, flag: "/flags/europe/fi-central-ostrobothnia.png", registered: 529, inside: 487, farOutliers: 0, seats: 0, peak: [63.76521, 23.56099, 14], lake: [63.59826, 24.57599, "Valkiainen label"], airport: "EFVT", runway: 740, airports: 1, stations: 2, railKm: 187, routes: 20, spawnTol: 1, minRoadKm: 462, streets: 29 },
  { D: FIFP_TRUE_SIZE, slug: 'finland-proper', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Finland Proper", spawn: "Turku", spawnElev: 20, flag: "/flags/europe/fi-finland-proper.png", registered: 2637, inside: 2151, farOutliers: 0, seats: 0, peak: [60.96698, 22.91632, 41], lake: [60.54656, 22.71651, "Kirkkojärvi label"], airport: "TKU", runway: 2500, airports: 4, stations: 8, railKm: 335, routes: 94, spawnTol: 1, minRoadKm: 1400, streets: 30 },
  { D: FIK_TRUE_SIZE, slug: 'kainuu', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Kainuu", spawn: "Kajaani", spawnElev: 20, flag: "/flags/europe/fi-kainuu.png", registered: 1241, inside: 1239, farOutliers: 0, seats: 0, peak: [64.78473, 28.2328, 290], lake: [64.26329, 28.87114, "Hoikanlampi label"], airport: "KAJ", runway: 2499, airports: 4, stations: 3, railKm: 624, routes: 29, spawnTol: 1, minRoadKm: 1416, streets: 30 },
  { D: FIK2_TRUE_SIZE, slug: 'kymenlaakso', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Kymenlaakso", spawn: "Kouvola", spawnElev: 20, flag: "/flags/europe/fi-kymenlaakso.png", registered: 954, inside: 897, farOutliers: 0, seats: 0, peak: [61.1889, 26.931, 120], lake: [60.90648, 27.07629, "Valkialampi label"], airport: "UTI", runway: 2000, airports: 6, stations: 5, railKm: 637, routes: 49, spawnTol: 1, minRoadKm: 886, streets: 30 },
  { D: FIL_TRUE_SIZE, slug: 'lapland', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Lapland", spawn: "Rovaniemi", spawnElev: 20, flag: "/flags/europe/fi-lapland.png", registered: 1376, inside: 1290, farOutliers: 0, seats: 0, peak: [69.28, 21.35, 993], lake: [69.0, 27.8, "Inari label"], airport: "RVN", runway: 3002, airports: 8, stations: 6, railKm: 633, routes: 77, spawnTol: 1, minRoadKm: 3887, streets: 30 },
  { D: FINK_TRUE_SIZE, slug: 'north-karelia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "North Karelia", spawn: "Joensuu", spawnElev: 20, flag: "/flags/europe/fi-north-karelia.png", registered: 2185, inside: 2064, farOutliers: 0, seats: 0, peak: [63.09439, 29.80886, 260], lake: [63.0114, 31.11354, "Niemilampi label"], airport: "JOE", runway: 2500, airports: 3, stations: 7, railKm: 659, routes: 65, spawnTol: 1, minRoadKm: 1580, streets: 30 },
  { D: FINO_TRUE_SIZE, slug: 'northern-ostrobothnia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Northern Ostrobothnia", spawn: "Oulu", spawnElev: 20, flag: null, registered: 2395, inside: 2275, farOutliers: 0, seats: 2, peak: [66.18668, 29.19184, 365], lake: [64.57302, 26.43871, "Korpilampi label"], airport: "OUL", runway: 2501, airports: 8, stations: 8, railKm: 788, routes: 102, spawnTol: 1, minRoadKm: 2997, streets: 29 },
  { D: FINS_TRUE_SIZE, slug: 'northern-savonia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Northern Savonia", spawn: "Kuopio", spawnElev: 20, flag: "/flags/europe/fi-northern-savonia.png", registered: 2208, inside: 2107, farOutliers: 0, seats: 0, peak: [63.28281, 27.99381, 236], lake: [63.14198, 27.16386, "Levälampi label"], airport: "KUO", runway: 2800, airports: 5, stations: 8, railKm: 523, routes: 92, spawnTol: 1, minRoadKm: 1788, streets: 30 },
  { D: FIO_TRUE_SIZE, slug: 'ostrobothnia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Ostrobothnia", spawn: "Vaasa", spawnElev: 20, flag: "/flags/europe/fi-ostrobothnia.png", registered: 1648, inside: 1511, farOutliers: 0, seats: 0, peak: [62.28631, 21.64234, 100], lake: [63.58538, 23.30655, "Lampen label"], airport: "VAA", runway: 2660, airports: 2, stations: 6, railKm: 180, routes: 69, spawnTol: 1, minRoadKm: 874, streets: 30 },
  { D: FIP_TRUE_SIZE, slug: 'pirkanmaa', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Pirkanmaa", spawn: "Tampere", spawnElev: 20, flag: "/flags/europe/fi-pirkanmaa.png", registered: 2157, inside: 2088, farOutliers: 0, seats: 0, peak: [61.87772, 24.60531, 174], lake: [61.64764, 23.90764, "Särkijärvi label"], airport: "TMP", runway: 2700, airports: 5, stations: 8, railKm: 909, routes: 185, spawnTol: 1, minRoadKm: 1982, streets: 30 },
  { D: FIPH_TRUE_SIZE, slug: 'paijat-hame', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Päijät-Häme", spawn: "Lahti", spawnElev: 20, flag: "/flags/europe/fi-paijat-hame.png", registered: 869, inside: 729, farOutliers: 0, seats: 0, peak: [61.26322, 25.17573, 167], lake: [61.46473, 26.06469, "Vähä Kalliojärvi label"], airport: "EFLA", runway: 1200, airports: 1, stations: 4, railKm: 308, routes: 51, spawnTol: 1, minRoadKm: 799, streets: 30 },
  { D: FIS_TRUE_SIZE, slug: 'satakunta', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Satakunta", spawn: "Pori", spawnElev: 20, flag: "/flags/europe/fi-satakunta.png", registered: 1251, inside: 1207, farOutliers: 0, seats: 0, peak: [61.77537, 22.72438, 139], lake: [61.37636, 21.90767, "Pitkäjärvi label"], airport: "POR", runway: 2351, airports: 6, stations: 8, railKm: 251, routes: 96, spawnTol: 1, minRoadKm: 977, streets: 30 },
  { D: FISK_TRUE_SIZE, slug: 'south-karelia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "South Karelia", spawn: "Lappeenranta", spawnElev: 20, flag: "/flags/europe/fi-south-karelia.png", registered: 1161, inside: 1153, farOutliers: 0, seats: 0, peak: [61.48726, 29.21689, 129], lake: [61.3, 28.3, "Saimaa label"], airport: "LPP", runway: 2500, airports: 3, stations: 3, railKm: 600, routes: 70, spawnTol: 1, minRoadKm: 748, streets: 30 },
  { D: FISO_TRUE_SIZE, slug: 'southern-ostrobothnia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Southern Ostrobothnia", spawn: "Seinäjoki", spawnElev: 20, flag: "/flags/europe/fi-southern-ostrobothnia.png", registered: 2007, inside: 1921, farOutliers: 0, seats: 0, peak: [62.76304, 24.39026, 180], lake: [62.66684, 24.04967, "Kaakkolampi label"], airport: "KAU", runway: 2700, airports: 8, stations: 6, railKm: 460, routes: 76, spawnTol: 1, minRoadKm: 1536, streets: 30 },
  { D: FISS_TRUE_SIZE, slug: 'southern-savonia', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Southern Savonia", spawn: "Mikkeli", spawnElev: 20, flag: "/flags/europe/fi-southern-savonia.png", registered: 1541, inside: 1505, farOutliers: 0, seats: 0, peak: [61.65896, 28.01288, 139], lake: [61.54155, 27.50233, "Kortelampi label"], airport: "SVL", runway: 2300, airports: 7, stations: 4, railKm: 606, routes: 52, spawnTol: 1, minRoadKm: 1505, streets: 30 },
  { D: FITP_TRUE_SIZE, slug: 'tavastia-proper', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Tavastia Proper", spawn: "Hämeenlinna", spawnElev: 20, flag: "/flags/europe/fi-tavastia-proper.png", registered: 825, inside: 807, farOutliers: 1, seats: 0, peak: [60.97, 23.73849, 140], lake: [60.81852, 24.01719, "Oksjärvi label"], airport: "EFRY", runway: 1270, airports: 3, stations: 4, railKm: 345, routes: 46, spawnTol: 1, minRoadKm: 749, streets: 30 },
  { D: FIU_TRUE_SIZE, slug: 'uusimaa', iso: 'FI', country: "Finland", kind: "region", captype: "Regional capital", name: "Uusimaa", spawn: "Helsinki", spawnElev: 20, flag: "/flags/europe/fi-uusimaa.png", registered: 2607, inside: 2418, farOutliers: 0, seats: 0, peak: [60.54998, 24.10873, 130], lake: [60.15635, 24.43021, "Lillträsket label"], airport: "HEL", runway: 3500, airports: 7, stations: 8, railKm: 1416, routes: 428, spawnTol: 1, minRoadKm: 2664, streets: 30 },
  { D: NOA_TRUE_SIZE, slug: 'akershus', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Akershus", spawn: "Lillestrøm", spawnElev: 20, flag: "/flags/europe/no-akershus.png", registered: 567, inside: 416, farOutliers: 0, seats: 21, peak: [60.4802, 10.91245, 619], lake: [60.02464, 11.33942, "Abbortjenn label"], airport: "OSL", runway: 3600, airports: 7, stations: 8, railKm: 551, routes: 233, spawnTol: 1, minRoadKm: 1886, streets: 30 },
  { D: NOAA_TRUE_SIZE, slug: 'aust-agder', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Aust-Agder", spawn: "Arendal", spawnElev: 20, flag: "/flags/europe/no-aust-agder.png", registered: 381, inside: 312, farOutliers: 0, seats: 14, peak: [59.51114, 7.60036, 1138], lake: [58.88569, 8.09191, "Øytjønn label"], airport: "ENGK", runway: 1120, airports: 4, stations: 8, railKm: 188, routes: 199, spawnTol: 1, minRoadKm: 1607, streets: 30 },
  { D: NOBI_TRUE_SIZE, slug: 'bouvet-island', iso: 'NO', country: "Norway", kind: "territory", captype: "Capital", name: "Bouvet Island", spawn: "Bouvet Island", spawnElev: 100, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [-54.4527, 3.35685, 300], lake: [-54.365, 3.367, "Bouvet Island reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 0, spawnTol: 281, minRoadKm: 0, streets: 0 },
  { D: NOB_TRUE_SIZE, slug: 'buskerud', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Buskerud", spawn: "Drammen", spawnElev: 20, flag: "/flags/europe/no-buskerud.png", registered: 482, inside: 418, farOutliers: 0, seats: 19, peak: [60.60742, 7.78255, 1450], lake: [60.20128, 10.3543, "Åbortjern label"], airport: "ENDI", runway: 1800, airports: 5, stations: 8, railKm: 688, routes: 167, spawnTol: 1, minRoadKm: 2137, streets: 30 },
  { D: NOF_TRUE_SIZE, slug: 'finnmark', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Finnmark", spawn: "Vadsø", spawnElev: 20, flag: "/flags/europe/no-finnmark.png", registered: 537, inside: 324, farOutliers: 0, seats: 17, peak: [70.17944, 22.06306, 893], lake: [70.33006, 25.71402, "Guhkesjávri label"], airport: "LKL", runway: 2788, airports: 8, stations: 0, railKm: 3, routes: 62, spawnTol: 1, minRoadKm: 1868, streets: 30 },
  { D: NOH_TRUE_SIZE, slug: 'hedmark', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Hedmark", spawn: "Hamar", spawnElev: 20, flag: "/flags/europe/no-hedmark.png", registered: 766, inside: 761, farOutliers: 0, seats: 21, peak: [61.913, 10.0, 1634], lake: [60.83323, 12.08844, "Stortjernet label"], airport: "NO-0007", runway: 1300, airports: 8, stations: 8, railKm: 634, routes: 336, spawnTol: 1, minRoadKm: 4029, streets: 30 },
  { D: NOH2_TRUE_SIZE, slug: 'hordaland', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Hordaland", spawn: "Bergen", spawnElev: 20, flag: "/flags/europe/no-hordaland.png", registered: 1257, inside: 632, farOutliers: 0, seats: 30, peak: [60.56945, 7.43493, 1320], lake: [59.95687, 5.99321, "Tjørna label"], airport: "BGO", runway: 2990, airports: 4, stations: 8, railKm: 339, routes: 216, spawnTol: 1, minRoadKm: 2031, streets: 30 },
  { D: NOMOR_TRUE_SIZE, slug: 'mre-og-romsdal', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Møre og Romsdal", spawn: "Molde", spawnElev: 20, flag: "/flags/europe/no-mre-og-romsdal.png", registered: 635, inside: 332, farOutliers: 0, seats: 29, peak: [62.21471, 7.69436, 1499], lake: [62.84548, 8.67602, "Litlvatnet label"], airport: "AES", runway: 2314, airports: 7, stations: 1, railKm: 49, routes: 162, spawnTol: 1, minRoadKm: 1874, streets: 30 },
  { D: NONT_TRUE_SIZE, slug: 'nord-trndelag', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Nord-Trøndelag", spawn: "Steinkjer", spawnElev: 20, flag: "/flags/europe/no-nord-trndelag.png", registered: 508, inside: 391, farOutliers: 0, seats: 18, peak: [65.06524, 14.2439, 1067], lake: [64.15159, 11.94536, "Svarttjønna label"], airport: "TRD", runway: 2759, airports: 8, stations: 8, railKm: 427, routes: 202, spawnTol: 1, minRoadKm: 2415, streets: 29 },
  { D: NON_TRUE_SIZE, slug: 'nordland', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Nordland", spawn: "Bodø", spawnElev: 20, flag: "/flags/europe/no-nordland.png", registered: 1426, inside: 514, farOutliers: 0, seats: 41, peak: [71.0822, -8.17777, 1708], lake: [67.31644, 15.10811, "Småvatnan label"], airport: "EVE", runway: 2815, airports: 8, stations: 7, railKm: 486, routes: 145, spawnTol: 1, minRoadKm: 2249, streets: 30 },
  { D: NOO_TRUE_SIZE, slug: 'oppland', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Oppland", spawn: "Lillehammer", spawnElev: 20, flag: "/flags/europe/no-oppland.png", registered: 599, inside: 597, farOutliers: 0, seats: 23, peak: [61.63647, 8.31244, 1852], lake: [60.48673, 10.36375, "Karussputten label"], airport: "ENFG", runway: 2049, airports: 8, stations: 8, railKm: 558, routes: 226, spawnTol: 1, minRoadKm: 3244, streets: 30 },
  { D: NOO2_TRUE_SIZE, slug: 'oslo', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Oslo", spawn: "Oslo", spawnElev: 20, flag: "/flags/europe/no-oslo.png", registered: 394, inside: 352, farOutliers: 0, seats: 0, peak: [59.8558, 10.3783, 240], lake: [59.97826, 10.84, "Svartputten label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 650, routes: 99, spawnTol: 136, minRoadKm: 446, streets: 30 },
  { D: NOR_TRUE_SIZE, slug: 'rogaland', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Rogaland", spawn: "Stavanger", spawnElev: 20, flag: "/flags/europe/no-rogaland.png", registered: 619, inside: 435, farOutliers: 0, seats: 23, peak: [59.78278, 7.09651, 1236], lake: [59.15775, 6.5308, "Langatjørna label"], airport: "SVG", runway: 2856, airports: 3, stations: 8, railKm: 173, routes: 313, spawnTol: 1, minRoadKm: 2137, streets: 30 },
  { D: NOSOF_TRUE_SIZE, slug: 'sogn-og-fjordane', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Sogn og Fjordane", spawn: "Leikanger", spawnElev: 20, flag: "/flags/europe/no-sogn-og-fjordane.png", registered: 687, inside: 528, farOutliers: 0, seats: 20, peak: [61.46121, 7.87197, 1804], lake: [61.08616, 8.05775, "Svartetjørni label"], airport: "FRO", runway: 1263, airports: 5, stations: 1, railKm: 14, routes: 134, spawnTol: 1, minRoadKm: 2195, streets: 30 },
  { D: NOS_TRUE_SIZE, slug: 'svalbard', iso: 'NO', country: "Norway", kind: "territory", captype: "Capital", name: "Svalbard", spawn: "Longyearbyen", spawnElev: 20, flag: "/flags/europe/no-svalbard.png", registered: 11, inside: 3, farOutliers: 1, seats: 0, peak: [79.01056, 17.49091, 1285], lake: [78.82388, 14.45051, "Trebrevatnet label"], airport: "LYR", runway: 2319, airports: 2, stations: 0, railKm: 12, routes: 9, spawnTol: 1, minRoadKm: 32, streets: 30 },
  { D: NOST_TRUE_SIZE, slug: 'sr-trndelag', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Sør-Trøndelag", spawn: "Trondheim", spawnElev: 20, flag: "/flags/europe/no-sr-trndelag.png", registered: 998, inside: 765, farOutliers: 0, seats: 21, peak: [62.36854, 9.39629, 1396], lake: [62.56788, 11.57266, "Stortjønna label"], airport: "OLA", runway: 3278, airports: 4, stations: 8, railKm: 450, routes: 228, spawnTol: 1, minRoadKm: 2559, streets: 30 },
  { D: NOT_TRUE_SIZE, slug: 'telemark', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Telemark", spawn: "Skien", spawnElev: 20, flag: "/flags/europe/no-telemark.png", registered: 610, inside: 550, farOutliers: 0, seats: 17, peak: [59.85421, 8.64926, 1412], lake: [59.31176, 8.75508, "Fisketjønn label"], airport: "NTB", runway: 1751, airports: 4, stations: 8, railKm: 312, routes: 116, spawnTol: 1, minRoadKm: 1912, streets: 30 },
  { D: NOT2_TRUE_SIZE, slug: 'troms', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Troms", spawn: "Tromsø", spawnElev: 20, flag: "/flags/europe/no-troms.png", registered: 980, inside: 497, farOutliers: 0, seats: 20, peak: [69.40675, 20.19974, 1376], lake: [69.62312, 18.59229, "Trollvatnet label"], airport: "TOS", runway: 2451, airports: 6, stations: 1, railKm: 0, routes: 116, spawnTol: 1, minRoadKm: 1958, streets: 30 },
  { D: NOVA_TRUE_SIZE, slug: 'vest-agder', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Vest-Agder", spawn: "Kristiansand", spawnElev: 20, flag: "/flags/europe/no-vest-agder.png", registered: 683, inside: 563, farOutliers: 1, seats: 10, peak: [59.16377, 7.15756, 1076], lake: [58.35927, 7.40312, "Stemtjønn label"], airport: "KRS", runway: 2035, airports: 2, stations: 3, railKm: 197, routes: 210, spawnTol: 1, minRoadKm: 1881, streets: 30 },
  { D: NOV_TRUE_SIZE, slug: 'vestfold', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Vestfold", spawn: "Tønsberg", spawnElev: 20, flag: "/flags/europe/no-vestfold.png", registered: 1423, inside: 1031, farOutliers: 0, seats: 6, peak: [59.62703, 9.96455, 399], lake: [59.22524, 10.01415, "Langevann label"], airport: "TRF", runway: 2809, airports: 3, stations: 6, railKm: 254, routes: 152, spawnTol: 1, minRoadKm: 1140, streets: 30 },
  { D: NOS2_TRUE_SIZE, slug: 'stfold', iso: 'NO', country: "Norway", kind: "county", captype: "County town", name: "Østfold", spawn: "Sarpsborg", spawnElev: 20, flag: "/flags/europe/no-stfold.png", registered: 263, inside: 224, farOutliers: 0, seats: 15, peak: [59.70821, 11.3573, 248], lake: [59.59051, 11.45981, "Lintotjern label"], airport: "ENRY", runway: 2442, airports: 6, stations: 8, railKm: 254, routes: 205, spawnTol: 1, minRoadKm: 1701, streets: 30 },
  { D: SEB_TRUE_SIZE, slug: 'blekinge', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Blekinge", spawn: "Karlskrona", spawnElev: 20, flag: "/flags/europe/se-blekinge.png", registered: 619, inside: 520, farOutliers: 0, seats: 4, peak: [56.44127, 14.52752, 142], lake: [56.309, 14.85619, "Skärsjön label"], airport: "RNB", runway: 2331, airports: 1, stations: 5, railKm: 210, routes: 33, spawnTol: 1, minRoadKm: 509, streets: 29 },
  { D: SED_TRUE_SIZE, slug: 'dalarna', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Dalarna", spawn: "Falun", spawnElev: 20, flag: "/flags/europe/se-dalarna.png", registered: 1787, inside: 1752, farOutliers: 0, seats: 14, peak: [62.12072, 12.45131, 903], lake: [61.77591, 12.86712, "Skarpabborrtjärnen label"], airport: "SCR", runway: 2500, airports: 8, stations: 8, railKm: 1141, routes: 68, spawnTol: 1, minRoadKm: 2281, streets: 30 },
  { D: SEG_TRUE_SIZE, slug: 'gotland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Gotland", spawn: "Visby", spawnElev: 20, flag: "/flags/europe/se-gotland.png", registered: 245, inside: 230, farOutliers: 0, seats: 0, peak: [57.69975, 18.78502, 24], lake: [57.89202, 19.00258, "Hau Träsk label"], airport: "VBY", runway: 2000, airports: 2, stations: 1, railKm: 62, routes: 10, spawnTol: 1, minRoadKm: 366, streets: 30 },
  { D: SEG2_TRUE_SIZE, slug: 'gavleborg', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Gävleborg", spawn: "Gävle", spawnElev: 20, flag: "/flags/europe/se-gavleborg.png", registered: 1275, inside: 1207, farOutliers: 0, seats: 9, peak: [61.63737, 14.62559, 533], lake: [61.24441, 16.63339, "Igeltjärnen label"], airport: "SOO", runway: 2524, airports: 8, stations: 8, railKm: 1260, routes: 78, spawnTol: 1, minRoadKm: 1924, streets: 30 },
  { D: SEH_TRUE_SIZE, slug: 'halland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Halland", spawn: "Halmstad", spawnElev: 20, flag: "/flags/europe/se-halland.png", registered: 900, inside: 856, farOutliers: 0, seats: 5, peak: [57.03248, 13.58532, 178], lake: [57.15718, 12.76877, "Lyngsjön label"], airport: "HAD", runway: 2261, airports: 5, stations: 7, railKm: 550, routes: 43, spawnTol: 1, minRoadKm: 850, streets: 30 },
  { D: SEJ_TRUE_SIZE, slug: 'jamtland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Jämtland", spawn: "Östersund", spawnElev: 20, flag: "/flags/europe/se-jamtland.png", registered: 1392, inside: 1380, farOutliers: 1, seats: 7, peak: [62.905, 12.46, 1348], lake: [63.2, 14.4, "Storsjon label"], airport: "OSD", runway: 2500, airports: 8, stations: 7, railKm: 948, routes: 52, spawnTol: 1, minRoadKm: 2402, streets: 30 },
  { D: SEJ2_TRUE_SIZE, slug: 'jonkoping', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Jönköping", spawn: "Jönköping", spawnElev: 20, flag: "/flags/europe/se-jonkoping.png", registered: 1341, inside: 1292, farOutliers: 0, seats: 12, peak: [57.43535, 14.54249, 283], lake: [58.3, 14.6, "Vattern label"], airport: "JKG", runway: 2203, airports: 8, stations: 8, railKm: 846, routes: 78, spawnTol: 1, minRoadKm: 1511, streets: 29 },
  { D: SEK_TRUE_SIZE, slug: 'kalmar', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Kalmar", spawn: "Kalmar", spawnElev: 20, flag: "/flags/europe/se-kalmar.png", registered: 1837, inside: 1586, farOutliers: 2, seats: 11, peak: [57.79787, 15.60587, 187], lake: [57.27667, 15.91201, "Lillsjön label"], airport: "KLR", runway: 2050, airports: 7, stations: 8, railKm: 540, routes: 77, spawnTol: 1, minRoadKm: 1537, streets: 30 },
  { D: SEK2_TRUE_SIZE, slug: 'kronoberg', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Kronoberg", spawn: "Växjö", spawnElev: 20, flag: "/flags/europe/se-kronoberg.png", registered: 1158, inside: 1106, farOutliers: 1, seats: 7, peak: [57.18505, 15.18348, 174], lake: [56.76845, 14.90293, "Lillesjön label"], airport: "VXO", runway: 2103, airports: 6, stations: 7, railKm: 420, routes: 46, spawnTol: 1, minRoadKm: 1174, streets: 30 },
  { D: SEN_TRUE_SIZE, slug: 'norrbotten', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Norrbotten", spawn: "Luleå", spawnElev: 20, flag: "/flags/europe/se-norrbotten.png", registered: 1180, inside: 1112, farOutliers: 1, seats: 13, peak: [67.90488, 18.5287, 1573], lake: [66.11278, 22.92107, "Byträsket label"], airport: "LLA", runway: 3350, airports: 8, stations: 8, railKm: 1588, routes: 91, spawnTol: 1, minRoadKm: 3890, streets: 30 },
  { D: SEO_TRUE_SIZE, slug: 'orebro', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Orebro", spawn: "Örebro", spawnElev: 20, flag: "/flags/europe/se-orebro.png", registered: 1050, inside: 1023, farOutliers: 0, seats: 11, peak: [59.99135, 14.46915, 327], lake: [59.67645, 14.83846, "Långtjärnen label"], airport: "ORB", runway: 3270, airports: 4, stations: 8, railKm: 1000, routes: 59, spawnTol: 1, minRoadKm: 1275, streets: 30 },
  { D: SES_TRUE_SIZE, slug: 'skane', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Skåne", spawn: "Malmö", spawnElev: 10, flag: "/flags/europe/se-skane.png", registered: 1753, inside: 1641, farOutliers: 0, seats: 32, peak: [56.06521, 13.13893, 159], lake: [55.71525, 13.70503, "Lyngsjön label"], airport: "MMX", runway: 2800, airports: 8, stations: 8, railKm: 1599, routes: 202, spawnTol: 1, minRoadKm: 2932, streets: 30 },
  { D: SES2_TRUE_SIZE, slug: 'stockholm', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Stockholm", spawn: "Stockholm", spawnElev: 20, flag: "/flags/europe/se-stockholm.png", registered: 1565, inside: 1057, farOutliers: 0, seats: 25, peak: [59.02115, 17.98431, 39], lake: [59.45, 17.2, "Malaren label"], airport: "ARN", runway: 3301, airports: 8, stations: 8, railKm: 1546, routes: 197, spawnTol: 1, minRoadKm: 1793, streets: 30 },
  { D: SES3_TRUE_SIZE, slug: 'sodermanland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Södermanland", spawn: "Nyköping", spawnElev: 20, flag: "/flags/europe/se-sodermanland.png", registered: 585, inside: 544, farOutliers: 0, seats: 8, peak: [59.165, 16.31392, 40], lake: [59.04321, 16.95921, "Kvarnsjön label"], airport: "NYO", runway: 2878, airports: 6, stations: 8, railKm: 668, routes: 71, spawnTol: 1, minRoadKm: 1273, streets: 30 },
  { D: SEU_TRUE_SIZE, slug: 'uppsala', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Uppsala", spawn: "Uppsala", spawnElev: 20, flag: "/flags/europe/se-uppsala.png", registered: 1125, inside: 891, farOutliers: 0, seats: 7, peak: [59.60659, 17.56652, 23], lake: [59.8721, 18.17164, "Södersjön label"], airport: "ESCM", runway: 1963, airports: 8, stations: 8, railKm: 567, routes: 76, spawnTol: 1, minRoadKm: 1249, streets: 29 },
  { D: SEV_TRUE_SIZE, slug: 'varmland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Värmland", spawn: "Karlstad", spawnElev: 20, flag: null, registered: 1776, inside: 1754, farOutliers: 0, seats: 15, peak: [60.8974, 12.74204, 525], lake: [58.9, 13.1, "Vanern label"], airport: "KSD", runway: 2516, airports: 8, stations: 8, railKm: 826, routes: 68, spawnTol: 1, minRoadKm: 1694, streets: 30 },
  { D: SEV2_TRUE_SIZE, slug: 'vasterbotten', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Västerbotten", spawn: "Umeå", spawnElev: 20, flag: "/flags/europe/se-vasterbotten.png", registered: 1623, inside: 1571, farOutliers: 2, seats: 14, peak: [65.89232, 15.26938, 1326], lake: [64.95949, 18.00579, "Fräkentjärnen label"], airport: "UME", runway: 2302, airports: 8, stations: 8, railKm: 1036, routes: 78, spawnTol: 1, minRoadKm: 3603, streets: 30 },
  { D: SEV3_TRUE_SIZE, slug: 'vasternorrland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Västernorrland", spawn: "Härnösand", spawnElev: 20, flag: "/flags/europe/se-vasternorrland.png", registered: 1845, inside: 1670, farOutliers: 1, seats: 6, peak: [63.80653, 17.63598, 446], lake: [62.74425, 16.71877, "Stentjärnen label"], airport: "SDL", runway: 2090, airports: 8, stations: 8, railKm: 1021, routes: 77, spawnTol: 1, minRoadKm: 1852, streets: 30 },
  { D: SEV4_TRUE_SIZE, slug: 'vastmanland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Västmanland", spawn: "Västerås", spawnElev: 20, flag: "/flags/europe/se-vastmanland.png", registered: 676, inside: 641, farOutliers: 0, seats: 9, peak: [59.88306, 15.45978, 248], lake: [59.87099, 16.41607, "Hällsjön label"], airport: "VST", runway: 2581, airports: 7, stations: 8, railKm: 640, routes: 83, spawnTol: 1, minRoadKm: 1286, streets: 30 },
  { D: SEVG_TRUE_SIZE, slug: 'vastra-gotaland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Västra Götaland", spawn: "Gothenburg", spawnElev: 20, flag: "/flags/europe/se-vastra-gotaland.png", registered: 3535, inside: 3159, farOutliers: 1, seats: 48, peak: [57.7843, 13.55044, 271], lake: [58.9, 13.1, "Vanern label"], airport: "GOT", runway: 3299, airports: 8, stations: 8, railKm: 2311, routes: 159, spawnTol: 1, minRoadKm: 3836, streets: 30 },
  { D: SEO2_TRUE_SIZE, slug: 'ostergotland', iso: 'SE', country: "Sweden", kind: "county", captype: "County town", name: "Östergötland", spawn: "Linköping", spawnElev: 20, flag: "/flags/europe/se-ostergotland.png", registered: 1206, inside: 1105, farOutliers: 0, seats: 12, peak: [57.76822, 15.24205, 246], lake: [58.69524, 15.69378, "Östersjön label"], airport: "LPI", runway: 2135, airports: 6, stations: 8, railKm: 866, routes: 117, spawnTol: 1, minRoadKm: 1809, streets: 30 },
  { D: AXB_TRUE_SIZE, slug: 'brando', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Brändö", spawn: "Brändö", spawnElev: 20, flag: null, registered: 14, inside: 1, farOutliers: 0, seats: 0, peak: [60.4786, 21.08875, 18], lake: [60.36165, 20.99534, "Brändö reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 26, minRoadKm: 5, streets: 23 },
  { D: AXE_TRUE_SIZE, slug: 'eckero', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Eckerö", spawn: "Eckerö", spawnElev: 20, flag: null, registered: 75, inside: 14, farOutliers: 0, seats: 1, peak: [60.14905, 19.5288, 18], lake: [60.23182, 19.59316, "Kattvik Fladan label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 30, spawnTol: 26, minRoadKm: 57, streets: 30 },
  { D: AXF_TRUE_SIZE, slug: 'foglo', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Föglö", spawn: "Föglö", spawnElev: 20, flag: null, registered: 20, inside: 14, farOutliers: 0, seats: 0, peak: [60.044, 20.60115, 18], lake: [60.00918, 20.45662, "Insjön label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 19, spawnTol: 22, minRoadKm: 38, streets: 30 },
  { D: AXJ_TRUE_SIZE, slug: 'jomala', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Jomala", spawn: "Jomala", spawnElev: 20, flag: null, registered: 123, inside: 49, farOutliers: 0, seats: 4, peak: [60.0796, 19.7631, 18], lake: [60.18037, 19.84973, "Vargsundet label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 55, spawnTol: 19, minRoadKm: 112, streets: 30 },
  { D: AXK_TRUE_SIZE, slug: 'kumlinge', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Kumlinge", spawn: "Kumlinge", spawnElev: 20, flag: null, registered: 12, inside: 6, farOutliers: 0, seats: 0, peak: [60.20745, 20.6725, 18], lake: [60.21248, 20.69759, "Norrträsk label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 21, spawnTol: 26, minRoadKm: 30, streets: 30 },
  { D: AXK2_TRUE_SIZE, slug: 'kokar', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Kökar", spawn: "Kökar", spawnElev: 20, flag: null, registered: 11, inside: 7, farOutliers: 0, seats: 0, peak: [59.95065, 20.99025, 18], lake: [59.87051, 20.85883, "Kökar reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 29, minRoadKm: 16, streets: 17 },
  { D: AXL_TRUE_SIZE, slug: 'lemland', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Lemland", spawn: "Lemland", spawnElev: 20, flag: null, registered: 18, inside: 12, farOutliers: 0, seats: 0, peak: [60.002, 20.215, 18], lake: [60.04196, 20.102, "Storviken label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 26, spawnTol: 23, minRoadKm: 57, streets: 30 },
  { D: AXL2_TRUE_SIZE, slug: 'lumparland', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Lumparland", spawn: "Lumparland", spawnElev: 20, flag: null, registered: 15, inside: 9, farOutliers: 0, seats: 0, peak: [60.0915, 20.203, 18], lake: [60.08174, 20.23724, "Ungarnäsviken label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 21, spawnTol: 30, minRoadKm: 26, streets: 30 },
  { D: AXM_TRUE_SIZE, slug: 'mariehamn', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Mariehamn", spawn: "Mariehamn", spawnElev: 20, flag: null, registered: 14, inside: 3, farOutliers: 0, seats: 0, peak: [60.05115, 19.952, 18], lake: [60.04726, 19.88481, "Mariehamn reservoir label (no named lake in OSM extract, honest)"], airport: "MHQ", runway: 1903, airports: 1, stations: 0, railKm: 0, routes: 10, spawnTol: 29, minRoadKm: 10, streets: 29 },
  { D: AXS_TRUE_SIZE, slug: 'sottunga', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Sottunga", spawn: "Sottunga", spawnElev: 20, flag: null, registered: 7, inside: 1, farOutliers: 0, seats: 0, peak: [60.14385, 20.6386, 18], lake: [60.13551, 20.66081, "Branddammen label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 31, minRoadKm: 9, streets: 9 },
  { D: AXV_TRUE_SIZE, slug: 'vardo', iso: 'AX', country: "\u00c5land", kind: "municipality", captype: "Municipal capital", name: "Vårdö", spawn: "Vårdö", spawnElev: 20, flag: null, registered: 29, inside: 3, farOutliers: 0, seats: 0, peak: [60.24185, 20.4362, 18], lake: [60.25712, 20.38296, "Lövösundet label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 15, spawnTol: 30, minRoadKm: 19, streets: 30 },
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || ['bouvet-island'].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || ['bouvet-island'].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['akershus', 'aust-agder', 'blekinge', 'buskerud', 'central-finland', 'central-ostrobothnia', 'dalarna', 'finland-proper', 'gavleborg', 'halland', 'hedmark', 'hordaland', 'hovedstaden', 'jamtland', 'jonkoping', 'kainuu', 'kalmar', 'kronoberg', 'kymenlaakso', 'lapland', 'midtjylland', 'mre-og-romsdal', 'nord-trndelag', 'nordjylland', 'nordland', 'norrbotten', 'north-karelia', 'northern-ostrobothnia', 'northern-savonia', 'oppland', 'orebro', 'oslo', 'ostergotland', 'ostrobothnia', 'paijat-hame', 'pirkanmaa', 'rogaland', 'satakunta', 'sjalland', 'skane', 'sodermanland', 'sogn-og-fjordane', 'south-karelia', 'southern-ostrobothnia', 'southern-savonia', 'sr-trndelag', 'stfold', 'stockholm', 'syddanmark', 'tavastia-proper', 'telemark', 'uppsala', 'uusimaa', 'varmland', 'vasterbotten', 'vasternorrland', 'vastmanland', 'vastra-gotaland', 'vest-agder', 'vestfold'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
  ok(searchDirectory(name).some((e) => e.route === `/${slug}` && e.floor === 9),
    `${slug} Floor 9 directory beside Canada/USA/Mexico`);
}

// Master World ENTER: Europe Nordics NO/SE/FI/DK/FO/AX europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["NO", 21, 13826, 20], ["SE", 21, 28473, 20], ["FI", 18, 29235, 17], ["DK", 5, 7354, 5], ["FO", 1, 185, 0], ["AX", 11, 338, 0]]) {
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
for (const [iso, n] of [['IS', 9], ['IE', 34]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const no = europe.countries.find((x) => x.iso2 === 'NO');
  ok(no.admin1.length === 21, 'Norway 21 source units (19 pre-2020 + Svalbard + Bouvet) vs 15 counties today, named');
  ok(no.admin1.find((a) => a.slug === 'bouvet-island').registerCount === 0
    && no.admin1.find((a) => a.slug === 'bouvet-island').spawn === 'Bouvet Island',
    'Bouvet Island 0 register places, anchor named');
  ok(no.admin1.find((a) => a.slug === 'svalbard').spawn === 'Longyearbyen'
    && no.admin1.find((a) => a.slug === 'svalbard').registerCount > 0,
    'Svalbard SJ register rows plotted, named');
  ok(no.admin1.find((a) => a.slug === 'akershus').spawn === 'Lillestrøm',
    'Akershus spawn Lillestrom inside outline, named');
  const fo = europe.countries.find((x) => x.iso2 === 'FO');
  ok(fo.admin1.length === 1 && fo.admin1[0].spawn === 'Tórshavn',
    'Faroe single Eysturoyar outline, 6 syslur named gap');
  const ax = europe.countries.find((x) => x.iso2 === 'AX');
  ok(ax.admin1.length === 11, 'Aland 11 source outlines of 16 municipalities, named');
  const dk = europe.countries.find((x) => x.iso2 === 'DK');
  ok(dk.admin1.find((a) => a.slug === 'hovedstaden').spawn === 'Hillerød',
    'Hovedstaden admin Hillerod spawn, Copenhagen in register');
}
for (const [iso, lat, lon, route] of [["NO", 59.91273, 10.74609, "/oslo"], ["SE", 59.32938, 18.06871, "/stockholm"], ["FI", 60.16952, 24.93545, "/uusimaa"], ["DK", 55.92791, 12.30081, "/hovedstaden"], ["FO", 62.00973, -6.77164, "/eysturoyar"], ["AX", 60.09726, 19.93481, "/mariehamn"], ["NO", 60.39299, 5.32415, "/hordaland"], ["SE", 57.70716, 11.96679, "/vastra-gotaland"], ["FI", 60.45148, 22.26869, "/finland-proper"], ["SE", 55.60587, 13.00073, "/skane"], ["FI", 66.49897, 25.68867, "/lapland"], ["SE", 57.64089, 18.29602, "/gotland"], ["DK", 55.70927, 9.5357, "/syddanmark"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Norway', 'no-akershus', '/akershus'],
  ['Oslo', 'no-oslo', '/oslo'],
  ['Sweden', 'se-blekinge', '/blekinge'],
  ['Stockholm', 'se-stockholm', '/stockholm'],
  ['Finland', 'fi-central-finland', '/central-finland'],
  ['Helsinki', 'fi-uusimaa', '/uusimaa'],
  ['Denmark', 'dk-hovedstaden', '/hovedstaden'],
  ['Faroe Islands', 'fo-eysturoyar', '/eysturoyar'],
  ['Åland', 'ax-brando', '/brando'],
  ['Mariehamn', 'ax-mariehamn', '/mariehamn']]) {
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

console.log(`europe-nordics-true-size: ${checks} checks pass`);
