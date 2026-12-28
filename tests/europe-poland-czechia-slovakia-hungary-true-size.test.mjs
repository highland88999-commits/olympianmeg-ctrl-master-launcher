// tests/europe-poland-czechia-slovakia-hungary-true-size.test.mjs —
// Master World Europe Poland+Czechia+Slovakia+Hungary
// 81 units (Dec 28 2026): PL16 voivodeships, CZ14
// regions, SK8 regions, HU19 counties + Budapest + 23
// urban counties, exactly as in europe layer, true-size
// Layers 0-10 + Airports + register; GeoNames ALL 85,664
// places plotted, PL/CZ admin1 direct, SK 7 blank + HU
// 156 blank by outline/nearest, HU urban counties by
// outline extraction (layer urban counts corrected),
// spawn row forced; verified admin1 official + register
// scan (PL odz slug, CZ blank codes + Prague/Stredocesky
// SK dup, SK presov/trenciansky spellings, HU urban VA
// codes, bekes null, csongrad pre-2020, veszprem-2
// collision; Horomerice/Budaors + county inside spawns
// named, seats plotted own units; Warsaw/Prague/Pilsen
// register names); OSM per-unit bbox tiles deduped
// clipped; OurAirports outline containment wins;
// operating rail PL/CZ/SK/HU national networks labelled
// every unit, no modelled trains; flags PL 16/16,
// CZ 12/14, SK 8/8, HU 43/43 honest; ENTER from Master
// World; prior countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { CZJ_TRUE_SIZE } from '../lib/jihomoravsky/true-size.js';
import { CZJ2_TRUE_SIZE } from '../lib/jihocesky/true-size.js';
import { CZK_TRUE_SIZE } from '../lib/karlovarsky/true-size.js';
import { CZK2_TRUE_SIZE } from '../lib/kralovehradecky/true-size.js';
import { CZL_TRUE_SIZE } from '../lib/liberecky/true-size.js';
import { CZM_TRUE_SIZE } from '../lib/moravskoslezsky/true-size.js';
import { CZO_TRUE_SIZE } from '../lib/olomoucky/true-size.js';
import { CZP_TRUE_SIZE } from '../lib/pardubicky/true-size.js';
import { CZP2_TRUE_SIZE } from '../lib/plzensky/true-size.js';
import { CZP3_TRUE_SIZE } from '../lib/prague/true-size.js';
import { CZS_TRUE_SIZE } from '../lib/stredocesky/true-size.js';
import { CZV_TRUE_SIZE } from '../lib/vysocina/true-size.js';
import { CZZ_TRUE_SIZE } from '../lib/zlinsky/true-size.js';
import { CZU_TRUE_SIZE } from '../lib/ustecky/true-size.js';
import { HUB_TRUE_SIZE } from '../lib/baranya/true-size.js';
import { HUBAZ_TRUE_SIZE } from '../lib/borsod-abauj-zemplen/true-size.js';
import { HUB2_TRUE_SIZE } from '../lib/budapest/true-size.js';
import { HUBK_TRUE_SIZE } from '../lib/bacs-kiskun/true-size.js';
import { HUB3_TRUE_SIZE } from '../lib/bekes/true-size.js';
import { HUB4_TRUE_SIZE } from '../lib/bekescsaba/true-size.js';
import { HUC_TRUE_SIZE } from '../lib/csongrad/true-size.js';
import { HUD_TRUE_SIZE } from '../lib/debrecen/true-size.js';
import { HUD2_TRUE_SIZE } from '../lib/dunaujvaros/true-size.js';
import { HUE_TRUE_SIZE } from '../lib/eger/true-size.js';
import { HUF_TRUE_SIZE } from '../lib/fejer/true-size.js';
import { HUGMS_TRUE_SIZE } from '../lib/gyor-moson-sopron/true-size.js';
import { HUG_TRUE_SIZE } from '../lib/gyor/true-size.js';
import { HUHB_TRUE_SIZE } from '../lib/hajdu-bihar/true-size.js';
import { HUH_TRUE_SIZE } from '../lib/heves/true-size.js';
import { HUH2_TRUE_SIZE } from '../lib/hodmezovasarhely/true-size.js';
import { HUJNS_TRUE_SIZE } from '../lib/jasz-nagykun-szolnok/true-size.js';
import { HUK_TRUE_SIZE } from '../lib/kaposvar/true-size.js';
import { HUK2_TRUE_SIZE } from '../lib/kecskemet/true-size.js';
import { HUKE_TRUE_SIZE } from '../lib/komarom-esztergom/true-size.js';
import { HUM_TRUE_SIZE } from '../lib/miskolc/true-size.js';
import { HUN_TRUE_SIZE } from '../lib/nagykanizsa/true-size.js';
import { HUN2_TRUE_SIZE } from '../lib/nyiregyhaza/true-size.js';
import { HUN3_TRUE_SIZE } from '../lib/nograd/true-size.js';
import { HUP_TRUE_SIZE } from '../lib/pest/true-size.js';
import { HUP2_TRUE_SIZE } from '../lib/pecs/true-size.js';
import { HUS_TRUE_SIZE } from '../lib/salgotarjan/true-size.js';
import { HUS2_TRUE_SIZE } from '../lib/somogy/true-size.js';
import { HUS3_TRUE_SIZE } from '../lib/sopron/true-size.js';
import { HUSSB_TRUE_SIZE } from '../lib/szabolcs-szatmar-bereg/true-size.js';
import { HUS4_TRUE_SIZE } from '../lib/szeged/true-size.js';
import { HUS5_TRUE_SIZE } from '../lib/szekszard/true-size.js';
import { HUS6_TRUE_SIZE } from '../lib/szolnok/true-size.js';
import { HUS7_TRUE_SIZE } from '../lib/szombathely/true-size.js';
import { HUS8_TRUE_SIZE } from '../lib/szekesfehervar/true-size.js';
import { HUT_TRUE_SIZE } from '../lib/tatabanya/true-size.js';
import { HUT2_TRUE_SIZE } from '../lib/tolna/true-size.js';
import { HUV_TRUE_SIZE } from '../lib/vas/true-size.js';
import { HUV2_TRUE_SIZE } from '../lib/veszprem/true-size.js';
import { HUV22_TRUE_SIZE } from '../lib/veszprem-2/true-size.js';
import { HUZ_TRUE_SIZE } from '../lib/zala/true-size.js';
import { HUZ2_TRUE_SIZE } from '../lib/zalaegerszeg/true-size.js';
import { HUE2_TRUE_SIZE } from '../lib/erd/true-size.js';
import { PLGP_TRUE_SIZE } from '../lib/greater-poland/true-size.js';
import { PLKP_TRUE_SIZE } from '../lib/kuyavian-pomeranian/true-size.js';
import { PLLP_TRUE_SIZE } from '../lib/lesser-poland/true-size.js';
import { PLLS_TRUE_SIZE } from '../lib/lower-silesian/true-size.js';
import { PLL_TRUE_SIZE } from '../lib/lublin/true-size.js';
import { PLL2_TRUE_SIZE } from '../lib/lubusz/true-size.js';
import { PLM_TRUE_SIZE } from '../lib/masovian/true-size.js';
import { PLO_TRUE_SIZE } from '../lib/opole/true-size.js';
import { PLP_TRUE_SIZE } from '../lib/podlachian/true-size.js';
import { PLP2_TRUE_SIZE } from '../lib/pomeranian/true-size.js';
import { PLS_TRUE_SIZE } from '../lib/silesian/true-size.js';
import { PLS2_TRUE_SIZE } from '../lib/subcarpathian/true-size.js';
import { PLWM_TRUE_SIZE } from '../lib/warmian-masurian/true-size.js';
import { PLWP_TRUE_SIZE } from '../lib/west-pomeranian/true-size.js';
import { PLO2_TRUE_SIZE } from '../lib/odz/true-size.js';
import { PLS3_TRUE_SIZE } from '../lib/swietokrzyskie/true-size.js';
import { SKB_TRUE_SIZE } from '../lib/banskobystricky/true-size.js';
import { SKB2_TRUE_SIZE } from '../lib/bratislavsky/true-size.js';
import { SKK_TRUE_SIZE } from '../lib/kosicky/true-size.js';
import { SKN_TRUE_SIZE } from '../lib/nitriansky/true-size.js';
import { SKP_TRUE_SIZE } from '../lib/presov/true-size.js';
import { SKT_TRUE_SIZE } from '../lib/trenciansky/true-size.js';
import { SKT2_TRUE_SIZE } from '../lib/trnavsky/true-size.js';
import { SKZ_TRUE_SIZE } from '../lib/zilinsky/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: CZJ_TRUE_SIZE, slug: 'jihomoravsky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Jihomoravský", spawn: "Brno", spawnElev: 227, flag: "/flags/europe/cz-jihomoravsky.png", registered: 995, inside: 942, farOutliers: 0, seats: 2, peak: [48.8469, 17.62051, 614], lake: [48.9, 16.61, "Nove Mlyny Reservoir label"], airport: "BRQ", runway: 2650, airports: 8, stations: 8, railKm: 2002, routes: 107, spawnTol: 21, minRoadKm: 1971, streets: 30 },
  { D: CZJ2_TRUE_SIZE, slug: 'jihocesky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Jihočeský", spawn: "České Budějovice", spawnElev: 381, flag: "/flags/europe/cz-jihocesky.png", registered: 2322, inside: 2262, farOutliers: 0, seats: 0, peak: [48.775, 13.856, 1034], lake: [48.67, 14.17, "Lipno Reservoir label"], airport: "JCL", runway: 2500, airports: 8, stations: 8, railKm: 1504, routes: 95, spawnTol: 21, minRoadKm: 2227, streets: 30 },
  { D: CZK_TRUE_SIZE, slug: 'karlovarsky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Karlovarský", spawn: "Karlovy Vary", spawnElev: 20, flag: "/flags/europe/cz-karlovarsky.png", registered: 702, inside: 674, farOutliers: 0, seats: 0, peak: [50.23749, 12.12885, 933], lake: [50.11531, 12.69948, "Silniční rybník label"], airport: "KLV", runway: 2150, airports: 8, stations: 8, railKm: 1030, routes: 38, spawnTol: 21, minRoadKm: 685, streets: 30 },
  { D: CZK2_TRUE_SIZE, slug: 'kralovehradecky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Královéhradecký", spawn: "Hradec Králové", spawnElev: 20, flag: "/flags/europe/cz-kralovehradecky.png", registered: 1227, inside: 1178, farOutliers: 0, seats: 0, peak: [50.736, 15.74, 1202], lake: [50.3551, 15.59048, "Hluboký rybník label"], airport: "LKHK", runway: 2400, airports: 8, stations: 8, railKm: 1064, routes: 723, spawnTol: 21, minRoadKm: 3379, streets: 30 },
  { D: CZL_TRUE_SIZE, slug: 'liberecky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Liberecký", spawn: "Liberec", spawnElev: 20, flag: "/flags/europe/cz-liberecky.png", registered: 750, inside: 731, farOutliers: 0, seats: 0, peak: [50.5722, 14.40415, 1076], lake: [50.70855, 14.84502, "Jezírko label"], airport: "CZ-0273", runway: 2495, airports: 8, stations: 8, railKm: 800, routes: 355, spawnTol: 27, minRoadKm: 1778, streets: 30 },
  { D: CZM_TRUE_SIZE, slug: 'moravskoslezsky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Moravskoslezský", spawn: "Ostrava", spawnElev: 215, flag: "/flags/europe/cz-moravskoslezsky.png", registered: 795, inside: 753, farOutliers: 0, seats: 1, peak: [50.083, 17.231, 1118], lake: [49.69717, 18.09238, "Dolní rybník label"], airport: "OSR", runway: 3500, airports: 8, stations: 8, railKm: 2523, routes: 115, spawnTol: 21, minRoadKm: 1822, streets: 29 },
  { D: CZO_TRUE_SIZE, slug: 'olomoucky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Olomoucký", spawn: "Olomouc", spawnElev: 20, flag: "/flags/europe/cz-olomoucky.png", registered: 957, inside: 909, farOutliers: 0, seats: 0, peak: [50.17094, 17.11644, 1067], lake: [49.4451, 17.05398, "Dolní rybník label"], airport: "PRV", runway: 2476, airports: 8, stations: 8, railKm: 1358, routes: 122, spawnTol: 21, minRoadKm: 1516, streets: 30 },
  { D: CZP_TRUE_SIZE, slug: 'pardubicky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Pardubický", spawn: "Pardubice", spawnElev: 20, flag: "/flags/europe/cz-pardubicky.png", registered: 1026, inside: 982, farOutliers: 0, seats: 0, peak: [50.16483, 16.84825, 981], lake: [49.85079, 16.10715, "Lesní rybník label"], airport: "PED", runway: 2500, airports: 8, stations: 8, railKm: 1251, routes: 144, spawnTol: 21, minRoadKm: 1604, streets: 30 },
  { D: CZP2_TRUE_SIZE, slug: 'plzensky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Plzeňský", spawn: "Pilsen", spawnElev: 310, flag: null, registered: 1570, inside: 1558, farOutliers: 0, seats: 0, peak: [48.96422, 13.44794, 1032], lake: [49.6457, 13.16987, "Malý rybník label"], airport: "LKLN", runway: 1450, airports: 8, stations: 8, railKm: 1370, routes: 74, spawnTol: 21, minRoadKm: 1941, streets: 30 },
  { D: CZP3_TRUE_SIZE, slug: 'prague', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Prague", spawn: "Prague", spawnElev: 235, flag: "/flags/europe/cz-prague.png", registered: 158, inside: 151, farOutliers: 0, seats: 0, peak: [50.07135, 14.6595, 314], lake: [50.09547, 14.33116, "vodní nádrž Džbán label"], airport: "PRG", runway: 3715, airports: 4, stations: 8, railKm: 1238, routes: 499, spawnTol: 58, minRoadKm: 1092, streets: 30 },
  { D: CZS_TRUE_SIZE, slug: 'stredocesky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Středočeský", spawn: "Horoměřice", spawnElev: 308, flag: "/flags/europe/cz-stredocesky.png", registered: 2782, inside: 2726, farOutliers: 0, seats: 0, peak: [49.65931, 13.81904, 646], lake: [49.71866, 14.25377, "Zámecký rybník label"], airport: "VOD", runway: 2500, airports: 8, stations: 8, railKm: 3246, routes: 660, spawnTol: 21, minRoadKm: 4881, streets: 30 },
  { D: CZV_TRUE_SIZE, slug: 'vysocina', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Vysočina", spawn: "Jihlava", spawnElev: 20, flag: "/flags/europe/cz-vysocina.png", registered: 1520, inside: 1505, farOutliers: 0, seats: 0, peak: [49.49857, 14.91443, 628], lake: [49.48664, 15.68248, "Obecní rybník label"], airport: "LKNA", runway: 2400, airports: 8, stations: 8, railKm: 1056, routes: 72, spawnTol: 21, minRoadKm: 1933, streets: 30 },
  { D: CZZ_TRUE_SIZE, slug: 'zlinsky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Zlínský", spawn: "Zlín", spawnElev: 20, flag: null, registered: 563, inside: 553, farOutliers: 0, seats: 0, peak: [49.4825, 18.25401, 830], lake: [49.14626, 17.85103, "požární nádrž label"], airport: "UHE", runway: 2000, airports: 8, stations: 8, railKm: 807, routes: 47, spawnTol: 21, minRoadKm: 871, streets: 30 },
  { D: CZU_TRUE_SIZE, slug: 'ustecky', iso: 'CZ', country: "Czechia", kind: "region", captype: "Regional capital", name: "Ústecký", spawn: "Ústí nad Labem", spawnElev: 20, flag: "/flags/europe/cz-ustecky.png", registered: 1270, inside: 1240, farOutliers: 0, seats: 0, peak: [50.39826, 12.99265, 836], lake: [50.77697, 14.12528, "Mexiko label"], airport: "LKPC", runway: 2505, airports: 8, stations: 8, railKm: 3115, routes: 71, spawnTol: 21, minRoadKm: 1489, streets: 30 },
  { D: HUB_TRUE_SIZE, slug: 'baranya', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Baranya", spawn: "Kozármisleny", spawnElev: 20, flag: "/flags/europe/hu-baranya.png", registered: 860, inside: 845, farOutliers: 3, seats: 7, peak: [46.0405, 17.65842, 512], lake: [46.00601, 18.76021, "Riha-tó label"], airport: null, runway: 0, airports: 0, stations: 7, railKm: 644, routes: 115, spawnTol: 21, minRoadKm: 1121, streets: 30 },
  { D: HUBAZ_TRUE_SIZE, slug: 'borsod-abauj-zemplen', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Borsod-Abaúj-Zemplén", spawn: "Onga", spawnElev: 20, flag: "/flags/europe/hu-borsod-abauj-zemplen.png", registered: 1252, inside: 1186, farOutliers: 2, seats: 15, peak: [48.1273, 20.22762, 719], lake: [48.27812, 20.6612, "Horgásztó label"], airport: "HU-0036", runway: 1000, airports: 1, stations: 8, railKm: 952, routes: 158, spawnTol: 21, minRoadKm: 1920, streets: 29 },
  { D: HUB2_TRUE_SIZE, slug: 'budapest', iso: 'HU', country: "Hungary", kind: "capital city", captype: "Capital", name: "Budapest", spawn: "Budapest", spawnElev: 102, flag: "/flags/europe/hu-budapest.png", registered: 139, inside: 138, farOutliers: 0, seats: 0, peak: [47.4588, 19.30715, 395], lake: [47.42279, 19.23819, "Tűzivíz label"], airport: "BUD", runway: 3707, airports: 3, stations: 8, railKm: 1622, routes: 468, spawnTol: 241, minRoadKm: 982, streets: 30 },
  { D: HUBK_TRUE_SIZE, slug: 'bacs-kiskun', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Bács-Kiskun", spawn: "Helvécia", spawnElev: 20, flag: "/flags/europe/hu-bacs-kiskun.png", registered: 825, inside: 815, farOutliers: 3, seats: 10, peak: [46.26211, 19.08903, 130], lake: [46.94339, 19.12926, "Halastó label"], airport: "HU-0002", runway: 800, airports: 8, stations: 8, railKm: 1046, routes: 112, spawnTol: 21, minRoadKm: 1720, streets: 29 },
  { D: HUB3_TRUE_SIZE, slug: 'bekes', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Békés", spawn: "Szabadkígyós", spawnElev: 20, flag: "/flags/europe/hu-bekes.png", registered: 711, inside: 692, farOutliers: 2, seats: 7, peak: [46.99167, 21.05963, 106], lake: [47.1069, 20.80632, "Hortobágy–Berettyó-főcsatorna label"], airport: "HU-0032", runway: 990, airports: 6, stations: 8, railKm: 920, routes: 79, spawnTol: 21, minRoadKm: 1169, streets: 30 },
  { D: HUB4_TRUE_SIZE, slug: 'bekescsaba', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Békéscsaba", spawn: "Békéscsaba", spawnElev: 20, flag: "/flags/europe/hu-bekescsaba.png", registered: 46, inside: 46, farOutliers: 0, seats: 1, peak: [46.8427, 21.0562, 31], lake: [46.76446, 21.0469, "Régi vályoggödör label"], airport: "LHBC", runway: 1300, airports: 1, stations: 3, railKm: 101, routes: 21, spawnTol: 65, minRoadKm: 122, streets: 30 },
  { D: HUC_TRUE_SIZE, slug: 'csongrad', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Csongrád", spawn: "Deszk", spawnElev: 20, flag: "/flags/europe/hu-csongrad.png", registered: 346, inside: 329, farOutliers: 2, seats: 5, peak: [46.27923, 19.6712, 96], lake: [46.39186, 20.01992, "Horgásztó label"], airport: "HU-0042", runway: 1020, airports: 4, stations: 8, railKm: 356, routes: 96, spawnTol: 21, minRoadKm: 1004, streets: 30 },
  { D: HUD_TRUE_SIZE, slug: 'debrecen', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Debrecen", spawn: "Debrecen", spawnElev: 121, flag: "/flags/europe/hu-debrecen.png", registered: 62, inside: 62, farOutliers: 0, seats: 1, peak: [47.54982, 21.83449, 113], lake: [47.45332, 21.70969, "Mézes-hegyi-tó label"], airport: "DEB", runway: 2498, airports: 1, stations: 3, railKm: 312, routes: 83, spawnTol: 21, minRoadKm: 349, streets: 30 },
  { D: HUD2_TRUE_SIZE, slug: 'dunaujvaros', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Dunaújváros", spawn: "Dunaújváros", spawnElev: 20, flag: "/flags/europe/hu-dunaujvaros.png", registered: 47, inside: 47, farOutliers: 0, seats: 0, peak: [46.8984, 18.8419, 31], lake: [46.90835, 18.88955, "Baracsi halastó label"], airport: "LHDV", runway: 933, airports: 1, stations: 1, railKm: 120, routes: 24, spawnTol: 94, minRoadKm: 97, streets: 30 },
  { D: HUE_TRUE_SIZE, slug: 'eger', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Eger", spawn: "Eger", spawnElev: 20, flag: "/flags/europe/hu-eger.png", registered: 38, inside: 38, farOutliers: 0, seats: 0, peak: [48.03425, 20.339, 495], lake: [47.89818, 20.38165, "Dögönyöző label"], airport: "LHER", runway: 799, airports: 1, stations: 1, railKm: 54, routes: 24, spawnTol: 601, minRoadKm: 73, streets: 30 },
  { D: HUF_TRUE_SIZE, slug: 'fejer', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Fejér", spawn: "Sárszentmihály", spawnElev: 20, flag: "/flags/europe/hu-fejer.png", registered: 756, inside: 722, farOutliers: 5, seats: 5, peak: [47.53731, 18.58609, 365], lake: [47.2, 18.6, "Lake Velence label"], airport: "LHGR", runway: 850, airports: 3, stations: 8, railKm: 799, routes: 97, spawnTol: 21, minRoadKm: 1180, streets: 30 },
  { D: HUGMS_TRUE_SIZE, slug: 'gyor-moson-sopron', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Gyor-Moson-Sopron", spawn: "Abda", spawnElev: 20, flag: "/flags/europe/hu-gyor-moson-sopron.png", registered: 576, inside: 560, farOutliers: 3, seats: 5, peak: [47.63258, 16.56711, 266], lake: [47.65, 16.75, "Lake Ferto label"], airport: "LHPR", runway: 2030, airports: 5, stations: 7, railKm: 601, routes: 160, spawnTol: 21, minRoadKm: 1559, streets: 29 },
  { D: HUG_TRUE_SIZE, slug: 'gyor', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Gyôr", spawn: "Győr", spawnElev: 114, flag: "/flags/europe/hu-gyor.png", registered: 38, inside: 38, farOutliers: 0, seats: 0, peak: [47.647, 17.78905, 112], lake: [47.64796, 17.60329, "Achilles-tó label"], airport: "HU-0017", runway: 750, airports: 1, stations: 1, railKm: 194, routes: 47, spawnTol: 27, minRoadKm: 202, streets: 30 },
  { D: HUHB_TRUE_SIZE, slug: 'hajdu-bihar', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Hajdú-Bihar", spawn: "Ebes", spawnElev: 20, flag: "/flags/europe/hu-hajdu-bihar.png", registered: 759, inside: 744, farOutliers: 0, seats: 8, peak: [47.68865, 21.87113, 129], lake: [47.61499, 21.52196, "Horgásztó label"], airport: "LHBI", runway: 1063, airports: 2, stations: 8, railKm: 544, routes: 92, spawnTol: 21, minRoadKm: 1326, streets: 30 },
  { D: HUH_TRUE_SIZE, slug: 'heves', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Heves", spawn: "Ostoros", spawnElev: 20, flag: "/flags/europe/hu-heves.png", registered: 542, inside: 519, farOutliers: 1, seats: 6, peak: [47.79483, 19.75102, 760], lake: [47.65, 20.6, "Lake Tisza label"], airport: "HU-0029", runway: 802, airports: 3, stations: 7, railKm: 570, routes: 71, spawnTol: 21, minRoadKm: 898, streets: 30 },
  { D: HUH2_TRUE_SIZE, slug: 'hodmezovasarhely', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Hódmezôvásárhely", spawn: "Hódmezővásárhely", spawnElev: 20, flag: "/flags/europe/hu-hodmezovasarhely.png", registered: 64, inside: 64, farOutliers: 0, seats: 0, peak: [46.3895, 20.5956, 30], lake: [46.42771, 20.22185, "Körtvélyesi Holt-Tisza label"], airport: "HU-0023", runway: 795, airports: 1, stations: 1, railKm: 84, routes: 62, spawnTol: 54, minRoadKm: 255, streets: 30 },
  { D: HUJNS_TRUE_SIZE, slug: 'jasz-nagykun-szolnok', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Jász-Nagykun-Szolnok", spawn: "Szajol", spawnElev: 20, flag: "/flags/europe/hu-jasz-nagykun-szolnok.png", registered: 844, inside: 827, farOutliers: 1, seats: 7, peak: [47.48998, 20.8912, 36], lake: [47.6, 20.65, "Lake Tisza label"], airport: "HU-0010", runway: 2475, airports: 4, stations: 8, railKm: 733, routes: 66, spawnTol: 21, minRoadKm: 1103, streets: 30 },
  { D: HUK_TRUE_SIZE, slug: 'kaposvar', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Kaposvár", spawn: "Kaposvár", spawnElev: 20, flag: "/flags/europe/hu-kaposvar.png", registered: 37, inside: 37, farOutliers: 0, seats: 0, peak: [46.2583, 17.7418, 199], lake: [46.32937, 17.79649, "Hódos-tó label"], airport: "LHKV", runway: 1200, airports: 1, stations: 1, railKm: 83, routes: 32, spawnTol: 261, minRoadKm: 106, streets: 30 },
  { D: HUK2_TRUE_SIZE, slug: 'kecskemet', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Kecskemét", spawn: "Kecskemét", spawnElev: 20, flag: "/flags/europe/hu-kecskemet.png", registered: 26, inside: 26, farOutliers: 0, seats: 0, peak: [46.992, 19.56915, 126], lake: [46.89527, 19.71216, "Védterületi talajvíz-tó label"], airport: "LHKE", runway: 2499, airports: 2, stations: 1, railKm: 104, routes: 62, spawnTol: 160, minRoadKm: 207, streets: 30 },
  { D: HUKE_TRUE_SIZE, slug: 'komarom-esztergom', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Komárom-Esztergom", spawn: "Vértesszőlős", spawnElev: 20, flag: "/flags/europe/hu-komarom-esztergom.png", registered: 378, inside: 374, farOutliers: 0, seats: 5, peak: [47.8075, 18.8822, 479], lake: [47.56327, 18.22864, "Feneketlen-tó label"], airport: "LHKD", runway: 1200, airports: 2, stations: 8, railKm: 516, routes: 70, spawnTol: 41, minRoadKm: 765, streets: 30 },
  { D: HUM_TRUE_SIZE, slug: 'miskolc', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Miskolc", spawn: "Miskolc", spawnElev: 120, flag: "/flags/europe/hu-miskolc.png", registered: 118, inside: 118, farOutliers: 0, seats: 0, peak: [48.113, 20.473, 668], lake: [48.10753, 20.61772, "Hámori-tó label"], airport: null, runway: 0, airports: 0, stations: 6, railKm: 344, routes: 57, spawnTol: 379, minRoadKm: 228, streets: 30 },
  { D: HUN_TRUE_SIZE, slug: 'nagykanizsa', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Nagykanizsa", spawn: "Nagykanizsa", spawnElev: 20, flag: "/flags/europe/hu-nagykanizsa.png", registered: 30, inside: 30, farOutliers: 0, seats: 0, peak: [46.55275, 16.95575, 31], lake: [46.40347, 16.94104, "Nagykanizsa reservoir label (no named lake in OSM extract, honest)"], airport: "LHNK", runway: 620, airports: 1, stations: 2, railKm: 58, routes: 29, spawnTol: 91, minRoadKm: 98, streets: 30 },
  { D: HUN2_TRUE_SIZE, slug: 'nyiregyhaza', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Nyíregyháza", spawn: "Nyíregyháza", spawnElev: 20, flag: "/flags/europe/hu-nyiregyhaza.png", registered: 133, inside: 133, farOutliers: 0, seats: 0, peak: [47.9964, 21.8822, 96], lake: [47.87907, 21.68559, "Szelkó-tó label"], airport: "LHNY", runway: 1000, airports: 1, stations: 2, railKm: 176, routes: 54, spawnTol: 122, minRoadKm: 235, streets: 30 },
  { D: HUN3_TRUE_SIZE, slug: 'nograd', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Nógrád", spawn: "Karancslapujtő", spawnElev: 20, flag: "/flags/europe/hu-nograd.png", registered: 509, inside: 479, farOutliers: 1, seats: 4, peak: [47.94909, 18.94853, 704], lake: [47.99463, 19.85389, "Maconkai-víztározó label"], airport: "HU-0028", runway: 780, airports: 2, stations: 4, railKm: 278, routes: 71, spawnTol: 21, minRoadKm: 592, streets: 30 },
  { D: HUP_TRUE_SIZE, slug: 'pest', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Pest", spawn: "Budaörs", spawnElev: 20, flag: "/flags/europe/hu-pest.png", registered: 1225, inside: 1170, farOutliers: 2, seats: 14, peak: [47.95779, 18.93858, 687], lake: [47.56112, 19.1145, "Cigány-tó label"], airport: "LHTL", runway: 1768, airports: 8, stations: 8, railKm: 1292, routes: 224, spawnTol: 21, minRoadKm: 2196, streets: 30 },
  { D: HUP2_TRUE_SIZE, slug: 'pecs', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Pécs", spawn: "Pécs", spawnElev: 162, flag: "/flags/europe/hu-pecs.png", registered: 86, inside: 86, farOutliers: 0, seats: 0, peak: [46.1145, 18.35015, 458], lake: [46.01669, 18.20005, "II. Tó (Málomi-tó) label"], airport: "PEV", runway: 1500, airports: 1, stations: 1, railKm: 106, routes: 87, spawnTol: 482, minRoadKm: 191, streets: 30 },
  { D: HUS_TRUE_SIZE, slug: 'salgotarjan', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Salgótarján", spawn: "Salgótarján", spawnElev: 20, flag: "/flags/europe/hu-salgotarjan.png", registered: 53, inside: 53, farOutliers: 0, seats: 0, peak: [48.1233, 19.8953, 516], lake: [48.07088, 19.78516, "Salgglas Zrt. I. Kút label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 53, routes: 14, spawnTol: 816, minRoadKm: 54, streets: 30 },
  { D: HUS2_TRUE_SIZE, slug: 'somogy', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Somogy", spawn: "Kaposmérő", spawnElev: 20, flag: "/flags/europe/hu-somogy.png", registered: 1014, inside: 987, farOutliers: 4, seats: 6, peak: [46.77214, 17.88116, 237], lake: [46.5012, 17.80089, "Horgásztó label"], airport: "LHTA", runway: 2501, airports: 8, stations: 8, railKm: 712, routes: 97, spawnTol: 21, minRoadKm: 1373, streets: 30 },
  { D: HUS3_TRUE_SIZE, slug: 'sopron', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Sopron", spawn: "Sopron", spawnElev: 20, flag: "/flags/europe/hu-sopron.png", registered: 28, inside: 28, farOutliers: 0, seats: 0, peak: [47.661, 16.408, 418], lake: [47.69457, 16.69507, "Kládler-tó label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 90, routes: 20, spawnTol: 528, minRoadKm: 95, streets: 30 },
  { D: HUSSB_TRUE_SIZE, slug: 'szabolcs-szatmar-bereg', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Szabolcs-Szatmár-Bereg", spawn: "Nyírtelek", spawnElev: 20, flag: "/flags/europe/hu-szabolcs-szatmar-bereg.png", registered: 1485, inside: 1443, farOutliers: 0, seats: 11, peak: [47.75579, 22.03383, 137], lake: [48.15429, 22.4578, "Szipa-főcsatorna label"], airport: "HU-0056", runway: 415, airports: 1, stations: 8, railKm: 1064, routes: 134, spawnTol: 21, minRoadKm: 1584, streets: 30 },
  { D: HUS4_TRUE_SIZE, slug: 'szeged', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Szeged", spawn: "Szeged", spawnElev: 78, flag: "/flags/europe/hu-szeged.png", registered: 27, inside: 26, farOutliers: 0, seats: 0, peak: [46.313, 20.02305, 104], lake: [46.26886, 20.12472, "Sintér-tó label"], airport: "LHUD", runway: 1185, airports: 2, stations: 2, railKm: 174, routes: 78, spawnTol: 64, minRoadKm: 189, streets: 30 },
  { D: HUS5_TRUE_SIZE, slug: 'szekszard', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Szekszárd", spawn: "Szekszárd", spawnElev: 20, flag: "/flags/europe/hu-szekszard.png", registered: 59, inside: 59, farOutliers: 0, seats: 0, peak: [46.32825, 18.8734, 184], lake: [46.36953, 18.76723, "Taplósi-Holt-Duna label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 27, routes: 17, spawnTol: 243, minRoadKm: 68, streets: 30 },
  { D: HUS6_TRUE_SIZE, slug: 'szolnok', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Szolnok", spawn: "Szolnok", spawnElev: 20, flag: "/flags/europe/hu-szolnok.png", registered: 39, inside: 39, farOutliers: 0, seats: 0, peak: [47.25595, 20.0361, 35], lake: [47.14789, 20.2414, "Alcsi Holt-Tisza label"], airport: "LHSN", runway: 2000, airports: 2, stations: 2, railKm: 236, routes: 31, spawnTol: 88, minRoadKm: 139, streets: 30 },
  { D: HUS7_TRUE_SIZE, slug: 'szombathely', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Szombathely", spawn: "Szombathely", spawnElev: 230, flag: "/flags/europe/hu-szombathely.png", registered: 13, inside: 13, farOutliers: 0, seats: 0, peak: [47.23918, 16.55685, 176], lake: [47.20053, 16.61369, "Horgásztó label"], airport: "LHSY", runway: 1188, airports: 1, stations: 1, railKm: 100, routes: 48, spawnTol: 21, minRoadKm: 108, streets: 30 },
  { D: HUS8_TRUE_SIZE, slug: 'szekesfehervar', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Székesfehérvár", spawn: "Székesfehérvár", spawnElev: 20, flag: "/flags/europe/hu-szekesfehervar.png", registered: 44, inside: 44, farOutliers: 0, seats: 0, peak: [47.1383, 18.56365, 180], lake: [47.22193, 18.53626, "Bella-tó label"], airport: "HU-0007", runway: 1204, airports: 1, stations: 1, railKm: 165, routes: 47, spawnTol: 235, minRoadKm: 177, streets: 30 },
  { D: HUT_TRUE_SIZE, slug: 'tatabanya', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Tatabánya", spawn: "Tatabánya", spawnElev: 20, flag: "/flags/europe/hu-tatabanya.png", registered: 13, inside: 13, farOutliers: 0, seats: 0, peak: [47.5572, 18.51645, 332], lake: [47.56538, 18.43509, "Galambász horgásztó label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 70, routes: 20, spawnTol: 472, minRoadKm: 69, streets: 30 },
  { D: HUT2_TRUE_SIZE, slug: 'tolna', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Tolna", spawn: "Őcsény", spawnElev: 20, flag: "/flags/europe/hu-tolna.png", registered: 571, inside: 551, farOutliers: 3, seats: 4, peak: [46.42135, 18.21808, 226], lake: [46.37363, 18.5601, "Horgásztó label"], airport: "LHOY", runway: 1200, airports: 1, stations: 8, railKm: 401, routes: 68, spawnTol: 21, minRoadKm: 914, streets: 29 },
  { D: HUV_TRUE_SIZE, slug: 'vas', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Vas", spawn: "Gencsapáti", spawnElev: 20, flag: "/flags/europe/hu-vas.png", registered: 486, inside: 467, farOutliers: 1, seats: 2, peak: [46.89742, 16.24307, 663], lake: [47.16066, 16.75901, "Horgásztó label"], airport: "LHBF", runway: 759, airports: 2, stations: 6, railKm: 525, routes: 149, spawnTol: 21, minRoadKm: 1242, streets: 30 },
  { D: HUV2_TRUE_SIZE, slug: 'veszprem', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Veszprém", spawn: "Szentkirályszabadja", spawnElev: 20, flag: "/flags/europe/hu-veszprem.png", registered: 866, inside: 833, farOutliers: 1, seats: 7, peak: [47.42779, 17.61491, 532], lake: [46.95, 17.85, "Lake Balaton label"], airport: "SOB", runway: 2500, airports: 8, stations: 8, railKm: 700, routes: 130, spawnTol: 21, minRoadKm: 1319, streets: 30 },
  { D: HUV22_TRUE_SIZE, slug: 'veszprem-2', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Veszprém", spawn: "Veszprém", spawnElev: 20, flag: "/flags/europe/hu-veszprem-2.png", registered: 17, inside: 17, farOutliers: 0, seats: 0, peak: [47.2171, 17.9342, 484], lake: [47.11485, 17.96652, "Tanki-tó label"], airport: "LHSA", runway: 2000, airports: 1, stations: 1, railKm: 58, routes: 32, spawnTol: 615, minRoadKm: 99, streets: 30 },
  { D: HUZ_TRUE_SIZE, slug: 'zala', iso: 'HU', country: "Hungary", kind: "county", captype: "County seat", name: "Zala", spawn: "Zalalövő", spawnElev: 20, flag: "/flags/europe/hu-zala.png", registered: 786, inside: 706, farOutliers: 1, seats: 4, peak: [46.5161, 16.90185, 254], lake: [46.74669, 16.59556, "Bányató label"], airport: "LHZK", runway: 800, airports: 3, stations: 3, railKm: 424, routes: 139, spawnTol: 21, minRoadKm: 1076, streets: 30 },
  { D: HUZ2_TRUE_SIZE, slug: 'zalaegerszeg', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Zalaegerszeg", spawn: "Zalaegerszeg", spawnElev: 20, flag: "/flags/europe/hu-zalaegerszeg.png", registered: 57, inside: 57, farOutliers: 0, seats: 0, peak: [46.8962, 16.7781, 229], lake: [46.82098, 16.82723, "GE Tunsgram tározó label"], airport: "LHZA", runway: 1500, airports: 1, stations: 1, railKm: 56, routes: 26, spawnTol: 351, minRoadKm: 80, streets: 29 },
  { D: HUE2_TRUE_SIZE, slug: 'erd', iso: 'HU', country: "Hungary", kind: "urban county", captype: "Urban county seat", name: "Érd", spawn: "Érd", spawnElev: 20, flag: "/flags/europe/hu-erd.png", registered: 18, inside: 18, farOutliers: 0, seats: 0, peak: [47.3514, 18.8258, 250], lake: [47.39398, 18.93749, "Érdligeti-tó label"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 91, routes: 51, spawnTol: 386, minRoadKm: 121, streets: 30 },
  { D: PLGP_TRUE_SIZE, slug: 'greater-poland', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Greater Poland", spawn: "Poznań", spawnElev: 66, flag: "/flags/europe/pl-greater-poland.png", registered: 4595, inside: 4363, farOutliers: 0, seats: 17, peak: [51.35397, 17.88245, 213], lake: [52.6, 18.35, "Lake Goplo label"], airport: "POZ", runway: 2504, airports: 8, stations: 8, railKm: 6281, routes: 1104, spawnTol: 21, minRoadKm: 12663, streets: 30 },
  { D: PLKP_TRUE_SIZE, slug: 'kuyavian-pomeranian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Kuyavian-Pomeranian", spawn: "Bydgoszcz", spawnElev: 20, flag: "/flags/europe/pl-kuyavian-pomeranian.png", registered: 2718, inside: 2582, farOutliers: 0, seats: 6, peak: [53.51507, 17.71739, 128], lake: [52.6, 18.35, "Lake Goplo label"], airport: "BZG", runway: 2500, airports: 8, stations: 8, railKm: 4522, routes: 663, spawnTol: 21, minRoadKm: 8677, streets: 30 },
  { D: PLLP_TRUE_SIZE, slug: 'lesser-poland', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Lesser Poland", spawn: "Kraków", spawnElev: 219, flag: "/flags/europe/pl-lesser-poland.png", registered: 2567, inside: 2468, farOutliers: 18, seats: 13, peak: [49.186, 20.058, 1874], lake: [49.99576, 20.25524, "Czarny Staw label"], airport: "KRK", runway: 2550, airports: 8, stations: 8, railKm: 3131, routes: 1076, spawnTol: 21, minRoadKm: 7892, streets: 30 },
  { D: PLLS_TRUE_SIZE, slug: 'lower-silesian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Lower Silesian", spawn: "Wrocław", spawnElev: 120, flag: "/flags/europe/pl-lower-silesian.png", registered: 2784, inside: 2695, farOutliers: 1, seats: 5, peak: [50.745, 15.74, 1202], lake: [51.10502, 16.85067, "Staw Młyński label"], airport: "WRO", runway: 2503, airports: 8, stations: 8, railKm: 5475, routes: 929, spawnTol: 21, minRoadKm: 9806, streets: 30 },
  { D: PLL_TRUE_SIZE, slug: 'lublin', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Lublin", spawn: "Lublin", spawnElev: 20, flag: "/flags/europe/pl-lublin.png", registered: 3864, inside: 3750, farOutliers: 1, seats: 13, peak: [50.47612, 23.26811, 290], lake: [51.08766, 22.72737, "Staw Dolny label"], airport: "LUZ", runway: 2520, airports: 8, stations: 8, railKm: 2910, routes: 471, spawnTol: 21, minRoadKm: 6950, streets: 30 },
  { D: PLL2_TRUE_SIZE, slug: 'lubusz', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Lubusz", spawn: "Gorzów Wielkopolski", spawnElev: 20, flag: "/flags/europe/pl-lubusz.png", registered: 1342, inside: 1301, farOutliers: 0, seats: 9, peak: [51.59916, 15.12882, 170], lake: [52.1278, 15.7794, "Linie label"], airport: "IEG", runway: 2500, airports: 8, stations: 8, railKm: 2698, routes: 236, spawnTol: 21, minRoadKm: 3586, streets: 30 },
  { D: PLM_TRUE_SIZE, slug: 'masovian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Masovian", spawn: "Warsaw", spawnElev: 100, flag: "/flags/europe/pl-masovian.png", registered: 7698, inside: 7412, farOutliers: 0, seats: 26, peak: [51.17643, 20.75531, 306], lake: [52.62535, 20.51259, "Jeziorko label"], airport: "WAW", runway: 3690, airports: 8, stations: 8, railKm: 5721, routes: 1535, spawnTol: 21, minRoadKm: 16546, streets: 30 },
  { D: PLO_TRUE_SIZE, slug: 'opole', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Opole", spawn: "Opole", spawnElev: 20, flag: "/flags/europe/pl-opole.png", registered: 1227, inside: 1154, farOutliers: 0, seats: 9, peak: [50.25669, 17.42858, 667], lake: [50.57036, 17.63994, "Komora biologiczna label"], airport: "EPKN", runway: 900, airports: 6, stations: 8, railKm: 2513, routes: 295, spawnTol: 21, minRoadKm: 3432, streets: 30 },
  { D: PLP_TRUE_SIZE, slug: 'podlachian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Podlachian", spawn: "Białystok", spawnElev: 20, flag: "/flags/europe/pl-podlachian.png", registered: 3139, inside: 3052, farOutliers: 0, seats: 2, peak: [54.35358, 22.88654, 224], lake: [53.83733, 22.25625, "Jezioro Czarne label"], airport: "EPHN", runway: 1495, airports: 8, stations: 8, railKm: 1846, routes: 299, spawnTol: 21, minRoadKm: 5319, streets: 30 },
  { D: PLP2_TRUE_SIZE, slug: 'pomeranian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Pomeranian", spawn: "Gdańsk", spawnElev: 10, flag: "/flags/europe/pl-pomeranian.png", registered: 2118, inside: 2031, farOutliers: 5, seats: 6, peak: [54.18323, 17.95594, 247], lake: [54.00235, 17.94626, "Jezioro Łąkie label"], airport: "GDN", runway: 2800, airports: 8, stations: 8, railKm: 3398, routes: 773, spawnTol: 21, minRoadKm: 7401, streets: 30 },
  { D: PLS_TRUE_SIZE, slug: 'silesian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Silesian", spawn: "Katowice", spawnElev: 266, flag: "/flags/europe/pl-silesian.png", registered: 1886, inside: 1763, farOutliers: 2, seats: 15, peak: [49.52797, 19.3168, 1168], lake: [49.87564, 18.81391, "Nowy label"], airport: "KTW", runway: 3200, airports: 8, stations: 8, railKm: 8397, routes: 796, spawnTol: 21, minRoadKm: 5330, streets: 30 },
  { D: PLS2_TRUE_SIZE, slug: 'subcarpathian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Subcarpathian", spawn: "Rzeszów", spawnElev: 20, flag: "/flags/europe/pl-subcarpathian.png", registered: 2365, inside: 2269, farOutliers: 1, seats: 17, peak: [49.074, 22.727, 1010], lake: [50.40933, 21.95256, "Zbiornik przeciwpożarowy label"], airport: "RZE", runway: 3200, airports: 8, stations: 8, railKm: 2364, routes: 194, spawnTol: 21, minRoadKm: 3689, streets: 30 },
  { D: PLWM_TRUE_SIZE, slug: 'warmian-masurian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Warmian-Masurian", spawn: "Olsztyn", spawnElev: 20, flag: "/flags/europe/pl-warmian-masurian.png", registered: 2963, inside: 2806, farOutliers: 1, seats: 5, peak: [53.55049, 19.9399, 234], lake: [53.77, 21.72, "Lake Sniardwy label"], airport: "SZY", runway: 2500, airports: 8, stations: 8, railKm: 3262, routes: 232, spawnTol: 21, minRoadKm: 5066, streets: 30 },
  { D: PLWP_TRUE_SIZE, slug: 'west-pomeranian', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "West Pomeranian", spawn: "Szczecin", spawnElev: 149, flag: "/flags/europe/pl-west-pomeranian.png", registered: 1869, inside: 1841, farOutliers: 0, seats: 10, peak: [53.92288, 16.79478, 184], lake: [53.34695, 15.97739, "Jezioro Młyńskie label"], airport: "SZZ", runway: 2500, airports: 8, stations: 8, railKm: 3827, routes: 162, spawnTol: 21, minRoadKm: 4803, streets: 30 },
  { D: PLO2_TRUE_SIZE, slug: 'odz', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Łódź", spawn: "Łódź", spawnElev: 200, flag: "/flags/europe/pl-odz.png", registered: 4233, inside: 4022, farOutliers: 0, seats: 15, peak: [51.20784, 19.43431, 304], lake: [51.18092, 19.57351, "Biały Ług label"], airport: "LCJ", runway: 2500, airports: 8, stations: 8, railKm: 3500, routes: 754, spawnTol: 21, minRoadKm: 8734, streets: 30 },
  { D: PLS3_TRUE_SIZE, slug: 'swietokrzyskie', iso: 'PL', country: "Poland", kind: "voivodeship", captype: "Voivodeship capital", name: "Świętokrzyskie", spawn: "Kielce", spawnElev: 20, flag: "/flags/europe/pl-swietokrzyskie.png", registered: 2567, inside: 2420, farOutliers: 0, seats: 11, peak: [50.92264, 21.30945, 459], lake: [51.07963, 20.89541, "Piachy label"], airport: "EPKA", runway: 1155, airports: 7, stations: 8, railKm: 2124, routes: 297, spawnTol: 21, minRoadKm: 3544, streets: 30 },
  { D: SKB_TRUE_SIZE, slug: 'banskobystricky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Banskobystrický", spawn: "Banská Bystrica", spawnElev: 20, flag: "/flags/europe/sk-banskobystricky.png", registered: 1006, inside: 993, farOutliers: 0, seats: 10, peak: [48.84324, 19.89361, 1532], lake: [48.53368, 18.83053, "Tajch label"], airport: "SLD", runway: 2400, airports: 8, stations: 8, railKm: 1324, routes: 47, spawnTol: 21, minRoadKm: 1373, streets: 30 },
  { D: SKB2_TRUE_SIZE, slug: 'bratislavsky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Bratislavský", spawn: "Bratislava", spawnElev: 134, flag: "/flags/europe/sk-bratislavsky.png", registered: 159, inside: 159, farOutliers: 0, seats: 3, peak: [48.44973, 17.23224, 569], lake: [48.49383, 16.92426, "Stará Morava label"], airport: "BTS", runway: 3190, airports: 5, stations: 8, railKm: 1003, routes: 190, spawnTol: 21, minRoadKm: 1120, streets: 30 },
  { D: SKK_TRUE_SIZE, slug: 'kosicky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Košický", spawn: "Košice", spawnElev: 208, flag: "/flags/europe/sk-kosicky.png", registered: 610, inside: 604, farOutliers: 0, seats: 6, peak: [48.77, 20.2, 1107], lake: [48.78, 21.95, "Zemplinska sirava label"], airport: "KSC", runway: 3100, airports: 8, stations: 8, railKm: 2186, routes: 43, spawnTol: 21, minRoadKm: 1002, streets: 30 },
  { D: SKN_TRUE_SIZE, slug: 'nitriansky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Nitriansky", spawn: "Nitra", spawnElev: 20, flag: "/flags/europe/sk-nitriansky.png", registered: 676, inside: 657, farOutliers: 0, seats: 5, peak: [48.37537, 18.76323, 675], lake: [48.31904, 18.34843, "Rybník label"], airport: "SK-0017", runway: 1685, airports: 8, stations: 8, railKm: 1133, routes: 32, spawnTol: 21, minRoadKm: 1007, streets: 30 },
  { D: SKP_TRUE_SIZE, slug: 'presov', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Prešov", spawn: "Prešov", spawnElev: 20, flag: "/flags/europe/sk-presov.png", registered: 841, inside: 818, farOutliers: 0, seats: 11, peak: [49.164, 20.134, 1991], lake: [49.03, 21.67, "Domasa Reservoir label"], airport: "TAT", runway: 2600, airports: 8, stations: 8, railKm: 772, routes: 174, spawnTol: 21, minRoadKm: 1796, streets: 30 },
  { D: SKT_TRUE_SIZE, slug: 'trenciansky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Trenciansky", spawn: "Trenčín", spawnElev: 217, flag: "/flags/europe/sk-trenciansky.png", registered: 627, inside: 623, farOutliers: 0, seats: 6, peak: [48.63, 18.635, 1010], lake: [49.00037, 18.21033, "Kočkovský kanál label"], airport: "LZTN", runway: 2000, airports: 8, stations: 8, railKm: 804, routes: 36, spawnTol: 21, minRoadKm: 767, streets: 30 },
  { D: SKT2_TRUE_SIZE, slug: 'trnavsky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Trnavský", spawn: "Trnava", spawnElev: 20, flag: "/flags/europe/sk-trnavsky.png", registered: 474, inside: 468, farOutliers: 0, seats: 4, peak: [48.71317, 17.14098, 575], lake: [48.40551, 17.75206, "Štrkovka label"], airport: "PZY", runway: 2000, airports: 8, stations: 8, railKm: 852, routes: 136, spawnTol: 21, minRoadKm: 1325, streets: 30 },
  { D: SKZ_TRUE_SIZE, slug: 'zilinsky', iso: 'SK', country: "Slovakia", kind: "region", captype: "Regional capital", name: "Žilinský", spawn: "Žilina", spawnElev: 20, flag: "/flags/europe/sk-zilinsky.png", registered: 676, inside: 668, farOutliers: 0, seats: 9, peak: [49.18862, 19.84259, 1686], lake: [49.1, 19.5, "Liptovska Mara label"], airport: "ILZ", runway: 1150, airports: 7, stations: 8, railKm: 1124, routes: 103, spawnTol: 21, minRoadKm: 1305, streets: 30 },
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
  ok(D.rail.summary.passengerStations === stations && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Europe PL/CZ/SK/HU.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["PL", 16, 47935, 16], ["CZ", 14, 16637, 12], ["SK", 8, 5069, 8], ["HU", 43, 16023, 43]]) {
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
  ['AT', 9], ['LI', 11], ['SM', 9], ['VA', 1]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const pl = europe.countries.find((x) => x.iso2 === 'PL');
  ok(pl.admin1.length === 16, 'Poland 16 voivodeships exact');
  ok(pl.admin1.find((a) => a.slug === 'masovian').route === '/masovian'
    && pl.admin1.find((a) => a.slug === 'masovian').spawn === 'Warsaw',
    'Masovian ENTER spawn Warsaw register name');
  ok(pl.admin1.find((a) => a.slug === 'odz').spawn === 'Łódź',
    'odz slug layer spelling, spawn Łódź');
  const cz = europe.countries.find((x) => x.iso2 === 'CZ');
  ok(cz.admin1.length === 14, 'Czechia 14 regions exact');
  ok(cz.admin1.find((a) => a.slug === 'prague').spawn === 'Prague'
    && cz.admin1.find((a) => a.slug === 'stredocesky').spawn === 'Horoměřice',
    'Prague spawn + Stredocesky Horomerice inside spawn named');
  ok(cz.admin1.find((a) => a.slug === 'plzensky').spawn === 'Pilsen',
    'Plzensky spawn Pilsen register name');
  const sk = europe.countries.find((x) => x.iso2 === 'SK');
  ok(sk.admin1.length === 8
    && sk.admin1.find((a) => a.slug === 'bratislavsky').spawn === 'Bratislava',
    'Slovakia 8 regions, Bratislava spawn');
  const hu = europe.countries.find((x) => x.iso2 === 'HU');
  ok(hu.admin1.length === 43, 'Hungary 43 units exact');
  ok(hu.admin1.find((a) => a.slug === 'budapest').spawn === 'Budapest'
    && hu.admin1.find((a) => a.slug === 'pest').spawn === 'Budaörs',
    'Budapest spawn + Pest Budaors inside spawn named');
  ok(hu.admin1.find((a) => a.slug === 'veszprem-2').route === '/veszprem-2'
    && hu.admin1.find((a) => a.slug === 'baranya').spawn === 'Kozármisleny',
    'veszprem-2 urban route + Baranya Kozarmisleny inside spawn named');
}
for (const [iso, lat, lon, route] of [["PL", 52.22977, 21.01178, "/masovian"], ["PL", 50.06143, 19.93658, "/lesser-poland"], ["PL", 52.40692, 16.92993, "/greater-poland"], ["PL", 51.77058, 19.47395, "/odz"], ["PL", 51.10286, 17.03006, "/lower-silesian"], ["PL", 54.35227, 18.64912, "/pomeranian"], ["PL", 50.2597, 19.02173, "/silesian"], ["CZ", 50.08804, 14.42076, "/prague"], ["CZ", 49.19522, 16.60796, "/jihomoravsky"], ["CZ", 49.83465, 18.28204, "/moravskoslezsky"], ["CZ", 49.74747, 13.37759, "/plzensky"], ["SK", 48.14816, 17.10674, "/bratislavsky"], ["SK", 48.71441, 21.25802, "/kosicky"], ["SK", 48.99923, 21.2355, "/presov"], ["HU", 47.49835, 19.04045, "/budapest"], ["HU", 47.53167, 21.62444, "/debrecen"], ["HU", 48.10327, 20.77806, "/miskolc"], ["HU", 46.253, 20.14824, "/szeged"], ["HU", 46.07617, 18.22814, "/pecs"], ["HU", 47.68333, 17.63512, "/gyor"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Poland', 'pl-greater-poland', '/greater-poland'],
  ['Warsaw', 'pl-masovian', '/masovian'],
  ['Krakow', 'pl-lesser-poland', '/lesser-poland'],
  ['Gdansk', 'pl-pomeranian', '/pomeranian'],
  ['Lodz', 'pl-odz', '/odz'],
  ['Czechia', 'cz-jihocesky', '/jihocesky'],
  ['Prague', 'cz-prague', '/prague'],
  ['Brno', 'cz-jihomoravsky', '/jihomoravsky'],
  ['Slovakia', 'sk-banskobystricky', '/banskobystricky'],
  ['Bratislava', 'sk-bratislavsky', '/bratislavsky'],
  ['Kosice', 'sk-kosicky', '/kosicky'],
  ['Hungary', 'hu-baranya', '/baranya'],
  ['Budapest', 'hu-budapest', '/budapest'],
  ['Debrecen', 'hu-debrecen', '/debrecen'],
  ['Szeged', 'hu-szeged', '/szeged']]) {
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

console.log(`europe-poland-czechia-slovakia-hungary-true-size: ${checks} checks pass`);
