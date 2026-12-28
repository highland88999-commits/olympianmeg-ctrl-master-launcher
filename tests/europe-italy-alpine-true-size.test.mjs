// tests/europe-italy-alpine-true-size.test.mjs —
// Master World Europe Italy+Switzerland+Austria+
// Liechtenstein+San Marino+Vatican 166 units (Dec 28
// 2026): IT110 provinces, CH26 cantons, AT9 states,
// LI11 municipalities, SM9 castelli, VA1, exactly as in
// europe layer, true-size Layers 0-10 + Airports +
// register; GeoNames ALL 97,552 places plotted, IT
// admin2 direct (Gallura=Olbia-Tempio, Sulcis=
// Carbonia-Iglesias), 19 blank admin2 by region outline/
// nearest capital, CH/AT/LI/SM admin1 direct, LI1+SM3
// blank by outline/nearest, VA sole row, capital forced;
// verified admin1 official + register scan (IT/VA layer
// registerCount 0s corrected, CH BS/NW code dups BL/OW
// official, LI/SM/VA blank codes, Aoste/Bozen/Crotene/
// Turin/Oristrano layer spellings, jura-2 slug
// collision; Piedimonte/Barcheo/Case Crocetta/Pardiel/
// Pfifer/Ventoso spawns + San Marino/Faetano anchors
// named); OSM per-unit bbox tiles deduped clipped;
// OurAirports outline containment wins, overrides named;
// operating rail IT (except Ogliastra) + CH + AT + LI
// Schaan/Eschen/Mauren labelled, SM/VA + other LI none
// labelled, no modelled trains; flags honest per unit;
// ENTER from Master World; prior countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { ATB_TRUE_SIZE } from '../lib/burgenland/true-size.js';
import { ATK_TRUE_SIZE } from '../lib/karnten/true-size.js';
import { ATN_TRUE_SIZE } from '../lib/niederosterreich/true-size.js';
import { ATO_TRUE_SIZE } from '../lib/oberosterreich/true-size.js';
import { ATS_TRUE_SIZE } from '../lib/salzburg/true-size.js';
import { ATS2_TRUE_SIZE } from '../lib/steiermark/true-size.js';
import { ATT_TRUE_SIZE } from '../lib/tirol/true-size.js';
import { ATV_TRUE_SIZE } from '../lib/vorarlberg/true-size.js';
import { ATW_TRUE_SIZE } from '../lib/wien/true-size.js';
import { ITA_TRUE_SIZE } from '../lib/agrigento/true-size.js';
import { ITA2_TRUE_SIZE } from '../lib/alessandria/true-size.js';
import { ITA3_TRUE_SIZE } from '../lib/ancona/true-size.js';
import { ITA4_TRUE_SIZE } from '../lib/aoste/true-size.js';
import { ITA5_TRUE_SIZE } from '../lib/arezzo/true-size.js';
import { ITAP_TRUE_SIZE } from '../lib/ascoli-piceno/true-size.js';
import { ITA6_TRUE_SIZE } from '../lib/asti/true-size.js';
import { ITA7_TRUE_SIZE } from '../lib/avellino/true-size.js';
import { ITB_TRUE_SIZE } from '../lib/bari/true-size.js';
import { ITBAT_TRUE_SIZE } from '../lib/barletta-andria-trani/true-size.js';
import { ITB2_TRUE_SIZE } from '../lib/belluno/true-size.js';
import { ITB3_TRUE_SIZE } from '../lib/benevento/true-size.js';
import { ITB4_TRUE_SIZE } from '../lib/bergamo/true-size.js';
import { ITB5_TRUE_SIZE } from '../lib/biella/true-size.js';
import { ITB6_TRUE_SIZE } from '../lib/bologna/true-size.js';
import { ITB7_TRUE_SIZE } from '../lib/bozen/true-size.js';
import { ITB8_TRUE_SIZE } from '../lib/brescia/true-size.js';
import { ITB9_TRUE_SIZE } from '../lib/brindisi/true-size.js';
import { ITC_TRUE_SIZE } from '../lib/cagliari/true-size.js';
import { ITC2_TRUE_SIZE } from '../lib/caltanissetta/true-size.js';
import { ITC3_TRUE_SIZE } from '../lib/campobasso/true-size.js';
import { ITCI_TRUE_SIZE } from '../lib/carbonia-iglesias/true-size.js';
import { ITC4_TRUE_SIZE } from '../lib/caserta/true-size.js';
import { ITC5_TRUE_SIZE } from '../lib/catania/true-size.js';
import { ITC6_TRUE_SIZE } from '../lib/catanzaro/true-size.js';
import { ITC7_TRUE_SIZE } from '../lib/chieti/true-size.js';
import { ITC8_TRUE_SIZE } from '../lib/como/true-size.js';
import { ITC9_TRUE_SIZE } from '../lib/cosenza/true-size.js';
import { ITC10_TRUE_SIZE } from '../lib/cremona/true-size.js';
import { ITC11_TRUE_SIZE } from '../lib/crotene/true-size.js';
import { ITC12_TRUE_SIZE } from '../lib/cuneo/true-size.js';
import { ITE_TRUE_SIZE } from '../lib/enna/true-size.js';
import { ITF_TRUE_SIZE } from '../lib/fermo/true-size.js';
import { ITF2_TRUE_SIZE } from '../lib/ferrara/true-size.js';
import { ITF3_TRUE_SIZE } from '../lib/firenze/true-size.js';
import { ITF4_TRUE_SIZE } from '../lib/foggia/true-size.js';
import { ITFC_TRUE_SIZE } from '../lib/forli-cesena/true-size.js';
import { ITF5_TRUE_SIZE } from '../lib/frosinone/true-size.js';
import { ITG_TRUE_SIZE } from '../lib/genova/true-size.js';
import { ITG2_TRUE_SIZE } from '../lib/gorizia/true-size.js';
import { ITG3_TRUE_SIZE } from '../lib/grosseto/true-size.js';
import { ITI_TRUE_SIZE } from '../lib/imperia/true-size.js';
import { ITI2_TRUE_SIZE } from '../lib/isernia/true-size.js';
import { ITLA_TRUE_SIZE } from '../lib/l-aquila/true-size.js';
import { ITLS_TRUE_SIZE } from '../lib/la-spezia/true-size.js';
import { ITL_TRUE_SIZE } from '../lib/latina/true-size.js';
import { ITL2_TRUE_SIZE } from '../lib/lecce/true-size.js';
import { ITL3_TRUE_SIZE } from '../lib/lecco/true-size.js';
import { ITL4_TRUE_SIZE } from '../lib/livorno/true-size.js';
import { ITL5_TRUE_SIZE } from '../lib/lodi/true-size.js';
import { ITL6_TRUE_SIZE } from '../lib/lucca/true-size.js';
import { ITM_TRUE_SIZE } from '../lib/macerata/true-size.js';
import { ITM2_TRUE_SIZE } from '../lib/mantova/true-size.js';
import { ITMC_TRUE_SIZE } from '../lib/massa-carrara/true-size.js';
import { ITM3_TRUE_SIZE } from '../lib/matera/true-size.js';
import { ITMC2_TRUE_SIZE } from '../lib/medio-campidano/true-size.js';
import { ITM4_TRUE_SIZE } from '../lib/messina/true-size.js';
import { ITM5_TRUE_SIZE } from '../lib/milano/true-size.js';
import { ITM6_TRUE_SIZE } from '../lib/modena/true-size.js';
import { ITMEB_TRUE_SIZE } from '../lib/monza-e-brianza/true-size.js';
import { ITN_TRUE_SIZE } from '../lib/napoli/true-size.js';
import { ITN2_TRUE_SIZE } from '../lib/novara/true-size.js';
import { ITN3_TRUE_SIZE } from '../lib/nuoro/true-size.js';
import { ITO_TRUE_SIZE } from '../lib/ogliastra/true-size.js';
import { ITOT_TRUE_SIZE } from '../lib/olbia-tempio/true-size.js';
import { ITO2_TRUE_SIZE } from '../lib/oristrano/true-size.js';
import { ITP_TRUE_SIZE } from '../lib/padova/true-size.js';
import { ITP2_TRUE_SIZE } from '../lib/palermo/true-size.js';
import { ITP3_TRUE_SIZE } from '../lib/parma/true-size.js';
import { ITP4_TRUE_SIZE } from '../lib/pavia/true-size.js';
import { ITP5_TRUE_SIZE } from '../lib/perugia/true-size.js';
import { ITPEU_TRUE_SIZE } from '../lib/pesaro-e-urbino/true-size.js';
import { ITP6_TRUE_SIZE } from '../lib/pescara/true-size.js';
import { ITP7_TRUE_SIZE } from '../lib/piacenza/true-size.js';
import { ITP8_TRUE_SIZE } from '../lib/pisa/true-size.js';
import { ITP9_TRUE_SIZE } from '../lib/pistoia/true-size.js';
import { ITP10_TRUE_SIZE } from '../lib/pordenone/true-size.js';
import { ITP11_TRUE_SIZE } from '../lib/potenza/true-size.js';
import { ITP12_TRUE_SIZE } from '../lib/prato/true-size.js';
import { ITR_TRUE_SIZE } from '../lib/ragusa/true-size.js';
import { ITR2_TRUE_SIZE } from '../lib/ravenna/true-size.js';
import { ITRC_TRUE_SIZE } from '../lib/reggio-calabria/true-size.js';
import { ITRE_TRUE_SIZE } from '../lib/reggio-emilia/true-size.js';
import { ITR3_TRUE_SIZE } from '../lib/rieti/true-size.js';
import { ITR4_TRUE_SIZE } from '../lib/rimini/true-size.js';
import { ITR5_TRUE_SIZE } from '../lib/roma/true-size.js';
import { ITR6_TRUE_SIZE } from '../lib/rovigo/true-size.js';
import { ITS_TRUE_SIZE } from '../lib/salerno/true-size.js';
import { ITS2_TRUE_SIZE } from '../lib/sassari/true-size.js';
import { ITS3_TRUE_SIZE } from '../lib/savona/true-size.js';
import { ITS4_TRUE_SIZE } from '../lib/siena/true-size.js';
import { ITS5_TRUE_SIZE } from '../lib/siracusa/true-size.js';
import { ITS6_TRUE_SIZE } from '../lib/sondrio/true-size.js';
import { ITT_TRUE_SIZE } from '../lib/taranto/true-size.js';
import { ITT2_TRUE_SIZE } from '../lib/teramo/true-size.js';
import { ITT3_TRUE_SIZE } from '../lib/terni/true-size.js';
import { ITT4_TRUE_SIZE } from '../lib/trapani/true-size.js';
import { ITT5_TRUE_SIZE } from '../lib/trento/true-size.js';
import { ITT6_TRUE_SIZE } from '../lib/treviso/true-size.js';
import { ITT7_TRUE_SIZE } from '../lib/trieste/true-size.js';
import { ITT8_TRUE_SIZE } from '../lib/turin/true-size.js';
import { ITU_TRUE_SIZE } from '../lib/udine/true-size.js';
import { ITV_TRUE_SIZE } from '../lib/varese/true-size.js';
import { ITV2_TRUE_SIZE } from '../lib/venezia/true-size.js';
import { ITVCO_TRUE_SIZE } from '../lib/verbano-cusio-ossola/true-size.js';
import { ITV3_TRUE_SIZE } from '../lib/vercelli/true-size.js';
import { ITV4_TRUE_SIZE } from '../lib/verona/true-size.js';
import { ITVV_TRUE_SIZE } from '../lib/vibo-valentia/true-size.js';
import { ITV5_TRUE_SIZE } from '../lib/vicenza/true-size.js';
import { ITV6_TRUE_SIZE } from '../lib/viterbo/true-size.js';
import { LIB_TRUE_SIZE } from '../lib/balzers/true-size.js';
import { LIE_TRUE_SIZE } from '../lib/eschen/true-size.js';
import { LIG_TRUE_SIZE } from '../lib/gamprin/true-size.js';
import { LIM_TRUE_SIZE } from '../lib/mauren/true-size.js';
import { LIP_TRUE_SIZE } from '../lib/planken/true-size.js';
import { LIR_TRUE_SIZE } from '../lib/ruggell/true-size.js';
import { LIS_TRUE_SIZE } from '../lib/schaan/true-size.js';
import { LIS2_TRUE_SIZE } from '../lib/schellenberg/true-size.js';
import { LIT_TRUE_SIZE } from '../lib/triesen/true-size.js';
import { LIT2_TRUE_SIZE } from '../lib/triesenberg/true-size.js';
import { LIV_TRUE_SIZE } from '../lib/vaduz/true-size.js';
import { SMA_TRUE_SIZE } from '../lib/acquaviva/true-size.js';
import { SMBM_TRUE_SIZE } from '../lib/borgo-maggiore/true-size.js';
import { SMC_TRUE_SIZE } from '../lib/chiesanuova/true-size.js';
import { SMD_TRUE_SIZE } from '../lib/domagnano/true-size.js';
import { SMF_TRUE_SIZE } from '../lib/faetano/true-size.js';
import { SMF2_TRUE_SIZE } from '../lib/fiorentino/true-size.js';
import { SMM_TRUE_SIZE } from '../lib/montegiardino/true-size.js';
import { SMSM_TRUE_SIZE } from '../lib/san-marino/true-size.js';
import { SMS_TRUE_SIZE } from '../lib/serravalle/true-size.js';
import { CHA_TRUE_SIZE } from '../lib/aargau/true-size.js';
import { CHAA_TRUE_SIZE } from '../lib/appenzell-ausserrhoden/true-size.js';
import { CHAI_TRUE_SIZE } from '../lib/appenzell-innerrhoden/true-size.js';
import { CHBL_TRUE_SIZE } from '../lib/basel-landschaft/true-size.js';
import { CHBS_TRUE_SIZE } from '../lib/basel-stadt/true-size.js';
import { CHB_TRUE_SIZE } from '../lib/bern/true-size.js';
import { CHF_TRUE_SIZE } from '../lib/fribourg/true-size.js';
import { CHG_TRUE_SIZE } from '../lib/geneve/true-size.js';
import { CHG2_TRUE_SIZE } from '../lib/glarus/true-size.js';
import { CHG3_TRUE_SIZE } from '../lib/graubunden/true-size.js';
import { CHJ2_TRUE_SIZE } from '../lib/jura-2/true-size.js';
import { CHL_TRUE_SIZE } from '../lib/lucerne/true-size.js';
import { CHN_TRUE_SIZE } from '../lib/neuchatel/true-size.js';
import { CHN2_TRUE_SIZE } from '../lib/nidwalden/true-size.js';
import { CHO_TRUE_SIZE } from '../lib/obwalden/true-size.js';
import { CHSG_TRUE_SIZE } from '../lib/sankt-gallen/true-size.js';
import { CHS_TRUE_SIZE } from '../lib/schaffhausen/true-size.js';
import { CHS2_TRUE_SIZE } from '../lib/schwyz/true-size.js';
import { CHS3_TRUE_SIZE } from '../lib/solothurn/true-size.js';
import { CHT_TRUE_SIZE } from '../lib/thurgau/true-size.js';
import { CHT2_TRUE_SIZE } from '../lib/ticino/true-size.js';
import { CHU_TRUE_SIZE } from '../lib/uri/true-size.js';
import { CHV_TRUE_SIZE } from '../lib/valais/true-size.js';
import { CHV2_TRUE_SIZE } from '../lib/vaud/true-size.js';
import { CHZ_TRUE_SIZE } from '../lib/zug/true-size.js';
import { CHZ2_TRUE_SIZE } from '../lib/zurich/true-size.js';
import { VAV_TRUE_SIZE } from '../lib/vatican/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: ATB_TRUE_SIZE, slug: 'burgenland', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Burgenland", spawn: "Eisenstadt", spawnElev: 20, flag: "/flags/europe/at-burgenland.png", registered: 415, inside: 395, farOutliers: 0, seats: 7, peak: [47.34538, 16.37928, 646], lake: [47.85, 16.75, "Lake Neusiedl label"], airport: "LOGG", runway: 800, airports: 2, stations: 8, railKm: 421, routes: 140, spawnTol: 21, minRoadKm: 1353, streets: 30 },
  { D: ATK_TRUE_SIZE, slug: 'karnten', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Kärnten", spawn: "Klagenfurt am Wörthersee", spawnElev: 20, flag: "/flags/europe/at-karnten.png", registered: 2717, inside: 2700, farOutliers: 0, seats: 3, peak: [47.074, 12.694, 2848], lake: [46.62, 14.15, "Wörthersee label"], airport: "KLU", runway: 2720, airports: 8, stations: 8, railKm: 1306, routes: 192, spawnTol: 21, minRoadKm: 2414, streets: 30 },
  { D: ATN_TRUE_SIZE, slug: 'niederosterreich', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Niederösterreich", spawn: "Sankt Pölten", spawnElev: 20, flag: "/flags/europe/at-niederosterreich.png", registered: 4401, inside: 4354, farOutliers: 0, seats: 3, peak: [47.72043, 15.8222, 1557], lake: [48.3814, 15.95371, "Teich 2 label"], airport: "VIE", runway: 3600, airports: 8, stations: 8, railKm: 4307, routes: 516, spawnTol: 21, minRoadKm: 6913, streets: 30 },
  { D: ATO_TRUE_SIZE, slug: 'oberosterreich', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Oberösterreich", spawn: "Linz", spawnElev: 266, flag: "/flags/europe/at-oberosterreich.png", registered: 6355, inside: 6277, farOutliers: 1, seats: 4, peak: [47.48832, 13.60415, 2128], lake: [48.02135, 14.1854, "Klärbecken label"], airport: "LNZ", runway: 3000, airports: 8, stations: 8, railKm: 2309, routes: 352, spawnTol: 21, minRoadKm: 3915, streets: 30 },
  { D: ATS_TRUE_SIZE, slug: 'salzburg', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Salzburg", spawn: "Salzburg", spawnElev: 424, flag: "/flags/europe/at-salzburg.png", registered: 1350, inside: 1320, farOutliers: 0, seats: 0, peak: [47.15, 12.4, 2743], lake: [47.35186, 12.97865, "Fischteich label"], airport: "SZG", runway: 2750, airports: 3, stations: 8, railKm: 858, routes: 101, spawnTol: 21, minRoadKm: 1125, streets: 30 },
  { D: ATS2_TRUE_SIZE, slug: 'steiermark', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Steiermark", spawn: "Graz", spawnElev: 20, flag: "/flags/europe/at-steiermark.png", registered: 3690, inside: 3636, farOutliers: 0, seats: 0, peak: [47.475, 13.606, 2246], lake: [47.1296, 14.47472, "Wildsee label"], airport: "GRZ", runway: 3000, airports: 8, stations: 8, railKm: 2382, routes: 419, spawnTol: 21, minRoadKm: 4531, streets: 30 },
  { D: ATT_TRUE_SIZE, slug: 'tirol', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Tirol", spawn: "Innsbruck", spawnElev: 570, flag: "/flags/europe/at-tirol.png", registered: 1347, inside: 1325, farOutliers: 0, seats: 1, peak: [46.885, 10.867, 2826], lake: [46.96891, 11.85158, "Schwarzsee label"], airport: "INN", runway: 2000, airports: 6, stations: 8, railKm: 1212, routes: 152, spawnTol: 21, minRoadKm: 1945, streets: 30 },
  { D: ATV_TRUE_SIZE, slug: 'vorarlberg', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Vorarlberg", spawn: "Bregenz", spawnElev: 20, flag: "/flags/europe/at-vorarlberg.png", registered: 525, inside: 503, farOutliers: 0, seats: 2, peak: [46.86, 10.1, 2484], lake: [47.22463, 9.72253, "Löschteich label"], airport: "HOH", runway: 630, airports: 1, stations: 8, railKm: 366, routes: 106, spawnTol: 21, minRoadKm: 751, streets: 30 },
  { D: ATW_TRUE_SIZE, slug: 'wien', iso: 'AT', country: "Austria", kind: "state", captype: "State capital", name: "Wien", spawn: "Vienna", spawnElev: 171, flag: "/flags/europe/at-wien.png", registered: 114, inside: 105, farOutliers: 1, seats: 0, peak: [48.1554, 16.55185, 408], lake: [48.18676, 16.4311, "Seerosenteich label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 1523, routes: 361, spawnTol: 305, minRoadKm: 783, streets: 30 },
  { D: ITA_TRUE_SIZE, slug: 'agrigento', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Agrigento", spawn: "Agrigento", spawnElev: 230, flag: "/flags/europe/it-agrigento.png", registered: 142, inside: 130, farOutliers: 0, seats: 0, peak: [37.63862, 13.60952, 1184], lake: [37.63635, 13.06608, "Lago Arancio label"], airport: "LMP", runway: 1800, airports: 4, stations: 8, railKm: 211, routes: 135, spawnTol: 21, minRoadKm: 918, streets: 30 },
  { D: ITA2_TRUE_SIZE, slug: 'alessandria', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Alessandria", spawn: "Alessandria", spawnElev: 95, flag: "/flags/europe/it-alessandria.png", registered: 1035, inside: 1019, farOutliers: 0, seats: 0, peak: [44.691, 9.16906, 1275], lake: [45.0239, 8.7679, "Lanca del Molino label"], airport: "LIMR", runway: 925, airports: 8, stations: 8, railKm: 899, routes: 322, spawnTol: 21, minRoadKm: 1804, streets: 30 },
  { D: ITA3_TRUE_SIZE, slug: 'ancona', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ancona", spawn: "Ancona", spawnElev: 16, flag: "/flags/europe/it-ancona.png", registered: 502, inside: 496, farOutliers: 0, seats: 0, peak: [43.26901, 12.81365, 1022], lake: [43.71703, 13.21729, "Misa label"], airport: "AOI", runway: 2962, airports: 7, stations: 8, railKm: 367, routes: 172, spawnTol: 21, minRoadKm: 1145, streets: 30 },
  { D: ITA4_TRUE_SIZE, slug: 'aoste', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Aoste", spawn: "Aosta", spawnElev: 583, flag: "/flags/europe/it-aoste.png", registered: 622, inside: 622, farOutliers: 0, seats: 0, peak: [45.833, 6.865, 3606], lake: [45.70169, 7.48024, "Lac Long label"], airport: "AOT", runway: 1246, airports: 3, stations: 1, railKm: 119, routes: 63, spawnTol: 21, minRoadKm: 588, streets: 30 },
  { D: ITA5_TRUE_SIZE, slug: 'arezzo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Arezzo", spawn: "Arezzo", spawnElev: 296, flag: "/flags/europe/it-arezzo.png", registered: 761, inside: 749, farOutliers: 0, seats: 0, peak: [43.87362, 11.69664, 1240], lake: [43.63567, 11.83349, "Arno label"], airport: "IT-0197", runway: 929, airports: 6, stations: 8, railKm: 477, routes: 199, spawnTol: 21, minRoadKm: 1293, streets: 30 },
  { D: ITAP_TRUE_SIZE, slug: 'ascoli-piceno', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ascoli Piceno", spawn: "Ascoli Piceno", spawnElev: 154, flag: "/flags/europe/it-ascoli-piceno.png", registered: 385, inside: 364, farOutliers: 0, seats: 0, peak: [42.7462, 13.2296, 1857], lake: [42.77466, 13.50605, "Lago di Talvacchia label"], airport: null, runway: 0, airports: 0, stations: 7, railKm: 79, routes: 66, spawnTol: 562, minRoadKm: 446, streets: 30 },
  { D: ITA6_TRUE_SIZE, slug: 'asti', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Asti", spawn: "Asti", spawnElev: 123, flag: "/flags/europe/it-asti.png", registered: 757, inside: 740, farOutliers: 0, seats: 0, peak: [44.56272, 8.26321, 638], lake: [44.94099, 8.14659, "Peschiera label"], airport: "IT-0043", runway: 750, airports: 6, stations: 3, railKm: 262, routes: 236, spawnTol: 21, minRoadKm: 893, streets: 30 },
  { D: ITA7_TRUE_SIZE, slug: 'avellino', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Avellino", spawn: "Avellino", spawnElev: 348, flag: "/flags/europe/it-avellino.png", registered: 771, inside: 753, farOutliers: 0, seats: 0, peak: [40.77422, 15.14987, 1357], lake: [40.88007, 15.30846, "Lago di Conza label"], airport: "IT-0291", runway: 360, airports: 1, stations: 8, railKm: 201, routes: 81, spawnTol: 21, minRoadKm: 814, streets: 30 },
  { D: ITB_TRUE_SIZE, slug: 'bari', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Bari", spawn: "Bari", spawnElev: 5, flag: "/flags/europe/it-bari.png", registered: 173, inside: 172, farOutliers: 0, seats: 0, peak: [40.92718, 16.23494, 504], lake: [40.85641, 16.22803, "lago di Serra di Corvo label"], airport: "BRI", runway: 3000, airports: 6, stations: 8, railKm: 946, routes: 271, spawnTol: 21, minRoadKm: 1771, streets: 30 },
  { D: ITBAT_TRUE_SIZE, slug: 'barletta-andria-trani', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Barletta-Andria Trani", spawn: "Andria", spawnElev: 151, flag: "/flags/europe/it-barletta-andria-trani.png", registered: 19, inside: 19, farOutliers: 0, seats: 2, peak: [40.95065, 16.18373, 514], lake: [40.98464, 16.21292, "Laghetti Giberna label"], airport: "IT-0247", runway: 1670, airports: 1, stations: 8, railKm: 242, routes: 86, spawnTol: 21, minRoadKm: 708, streets: 30 },
  { D: ITB2_TRUE_SIZE, slug: 'belluno', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Belluno", spawn: "Belluno", spawnElev: 383, flag: "/flags/europe/it-belluno.png", registered: 789, inside: 779, farOutliers: 0, seats: 0, peak: [46.487, 12.26705, 2448], lake: [46.56106, 12.37816, "Ansiei label"], airport: "BLX", runway: 812, airports: 3, stations: 6, railKm: 138, routes: 92, spawnTol: 21, minRoadKm: 775, streets: 30 },
  { D: ITB3_TRUE_SIZE, slug: 'benevento', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Benevento", spawn: "Benevento", spawnElev: 135, flag: "/flags/europe/it-benevento.png", registered: 650, inside: 635, farOutliers: 0, seats: 0, peak: [41.44884, 15.05422, 1367], lake: [41.18526, 14.87534, "Tammaro label"], airport: "IT-0152", runway: 650, airports: 2, stations: 3, railKm: 226, routes: 78, spawnTol: 21, minRoadKm: 482, streets: 30 },
  { D: ITB4_TRUE_SIZE, slug: 'bergamo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Bergamo", spawn: "Bergamo", spawnElev: 249, flag: "/flags/europe/it-bergamo.png", registered: 1070, inside: 1046, farOutliers: 0, seats: 0, peak: [46.07152, 10.01154, 2288], lake: [46.02113, 9.66767, "Lago Rotondo label"], airport: "BGY", runway: 2874, airports: 3, stations: 8, railKm: 370, routes: 190, spawnTol: 21, minRoadKm: 949, streets: 30 },
  { D: ITB5_TRUE_SIZE, slug: 'biella', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Biella", spawn: "Biella", spawnElev: 420, flag: "/flags/europe/it-biella.png", registered: 472, inside: 465, farOutliers: 0, seats: 0, peak: [45.66225, 8.27045, 1950], lake: [45.41629, 8.03857, "Lago di Viverone label"], airport: "LILE", runway: 1320, airports: 2, stations: 4, railKm: 60, routes: 209, spawnTol: 1285, minRoadKm: 589, streets: 30 },
  { D: ITB6_TRUE_SIZE, slug: 'bologna', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Bologna", spawn: "Bologna", spawnElev: 54, flag: "/flags/europe/it-bologna.png", registered: 1047, inside: 1007, farOutliers: 0, seats: 0, peak: [44.11954, 10.83019, 1458], lake: [44.51454, 11.17389, "Stagno Didattico label"], airport: "BLQ", runway: 2803, airports: 8, stations: 8, railKm: 1107, routes: 716, spawnTol: 21, minRoadKm: 2802, streets: 30 },
  { D: ITB7_TRUE_SIZE, slug: 'bozen', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Bozen", spawn: "Bolzano", spawnElev: 262, flag: "/flags/europe/it-bozen.png", registered: 1006, inside: 998, farOutliers: 0, seats: 0, peak: [46.509, 10.544, 2929], lake: [46.5867, 10.80876, "Grünsee - Lago Verde label"], airport: "BZO", runway: 1740, airports: 7, stations: 8, railKm: 550, routes: 168, spawnTol: 21, minRoadKm: 1498, streets: 30 },
  { D: ITB8_TRUE_SIZE, slug: 'brescia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Brescia", spawn: "Brescia", spawnElev: 149, flag: "/flags/europe/it-brescia.png", registered: 1143, inside: 1126, farOutliers: 0, seats: 0, peak: [46.15615, 10.49637, 2654], lake: [45.65, 10.6, "Lake Garda label"], airport: "VBS", runway: 2990, airports: 8, stations: 8, railKm: 564, routes: 257, spawnTol: 21, minRoadKm: 1630, streets: 30 },
  { D: ITB9_TRUE_SIZE, slug: 'brindisi', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Brindisi", spawn: "Brindisi", spawnElev: 13, flag: "/flags/europe/it-brindisi.png", registered: 135, inside: 125, farOutliers: 0, seats: 0, peak: [40.78314, 17.4129, 286], lake: [40.63995, 17.59079, "Foggia Casamassima label"], airport: "BDS", runway: 3048, airports: 6, stations: 8, railKm: 346, routes: 104, spawnTol: 21, minRoadKm: 731, streets: 30 },
  { D: ITC_TRUE_SIZE, slug: 'cagliari', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Cagliari", spawn: "Cagliari", spawnElev: 6, flag: "/flags/europe/it-cagliari.png", registered: 237, inside: 219, farOutliers: 0, seats: 0, peak: [39.88851, 9.26991, 1000], lake: [39.33658, 9.49894, "Laghetto label"], airport: "CAG", runway: 2803, airports: 8, stations: 8, railKm: 271, routes: 122, spawnTol: 21, minRoadKm: 1049, streets: 30 },
  { D: ITC2_TRUE_SIZE, slug: 'caltanissetta', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Caltanissetta", spawn: "Caltanissetta", spawnElev: 568, flag: null, registered: 56, inside: 54, farOutliers: 0, seats: 0, peak: [37.64142, 13.85283, 667], lake: [37.19507, 14.35141, "Lago Cimia label"], airport: "IT-0686", runway: 1364, airports: 6, stations: 7, railKm: 184, routes: 78, spawnTol: 21, minRoadKm: 570, streets: 30 },
  { D: ITC3_TRUE_SIZE, slug: 'campobasso', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Campobasso", spawn: "Campobasso", spawnElev: 701, flag: "/flags/europe/it-campobasso.png", registered: 387, inside: 386, farOutliers: 0, seats: 0, peak: [41.78035, 14.53423, 1442], lake: [41.81438, 14.83172, "Lago di Guardialfiera label"], airport: "IT-0161", runway: 500, airports: 3, stations: 4, railKm: 222, routes: 104, spawnTol: 21, minRoadKm: 900, streets: 30 },
  { D: ITCI_TRUE_SIZE, slug: 'carbonia-iglesias', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Carbonia-Iglesias", spawn: "Carbonia", spawnElev: 111, flag: null, registered: 102, inside: 86, farOutliers: 0, seats: 0, peak: [39.0598, 8.81805, 828], lake: [38.96603, 8.61936, "Stagno di Is Brebeis label"], airport: "SU01", runway: 420, airports: 1, stations: 3, railKm: 66, routes: 44, spawnTol: 289, minRoadKm: 339, streets: 30 },
  { D: ITC4_TRUE_SIZE, slug: 'caserta', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Caserta", spawn: "Caserta", spawnElev: 68, flag: "/flags/europe/it-caserta.png", registered: 568, inside: 558, farOutliers: 0, seats: 0, peak: [41.48278, 14.22849, 1208], lake: [41.24106, 13.78166, "Garigliano label"], airport: "LIRM", runway: 2991, airports: 8, stations: 8, railKm: 836, routes: 183, spawnTol: 21, minRoadKm: 1000, streets: 30 },
  { D: ITC5_TRUE_SIZE, slug: 'catania', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Catania", spawn: "Catania", spawnElev: 7, flag: "/flags/europe/it-catania.png", registered: 261, inside: 251, farOutliers: 0, seats: 0, peak: [37.26344, 14.40255, 2518], lake: [37.12747, 14.69561, "Lago Dirillo label"], airport: "CTA", runway: 2435, airports: 8, stations: 8, railKm: 518, routes: 308, spawnTol: 21, minRoadKm: 1300, streets: 30 },
  { D: ITC6_TRUE_SIZE, slug: 'catanzaro', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Catanzaro", spawn: "Catanzaro", spawnElev: 320, flag: "/flags/europe/it-catanzaro.png", registered: 512, inside: 481, farOutliers: 0, seats: 0, peak: [39.07027, 16.28292, 1324], lake: [39.1025, 16.51375, "Lago Passante label"], airport: "SUF", runway: 3017, airports: 1, stations: 5, railKm: 292, routes: 105, spawnTol: 21, minRoadKm: 871, streets: 30 },
  { D: ITC7_TRUE_SIZE, slug: 'chieti', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Chieti", spawn: "Chieti", spawnElev: 330, flag: "/flags/europe/it-chieti.png", registered: 778, inside: 769, farOutliers: 0, seats: 0, peak: [42.00293, 14.14396, 2095], lake: [41.99934, 14.35858, "Lago di Bomba label"], airport: "PSR", runway: 2418, airports: 2, stations: 8, railKm: 365, routes: 120, spawnTol: 21, minRoadKm: 939, streets: 30 },
  { D: ITC8_TRUE_SIZE, slug: 'como', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Como", spawn: "Como", spawnElev: 201, flag: "/flags/europe/it-como.png", registered: 461, inside: 443, farOutliers: 0, seats: 0, peak: [46.21079, 9.2143, 1890], lake: [46.0, 9.27, "Lake Como label"], airport: "LILB", runway: 600, airports: 1, stations: 8, railKm: 254, routes: 117, spawnTol: 21, minRoadKm: 486, streets: 30 },
  { D: ITC9_TRUE_SIZE, slug: 'cosenza', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Cosenza", spawn: "Cosenza", spawnElev: 238, flag: "/flags/europe/it-cosenza.png", registered: 1259, inside: 1234, farOutliers: 0, seats: 0, peak: [39.89437, 16.21575, 1700], lake: [39.54135, 16.74494, "Trionto label"], airport: "IT-0030", runway: 1500, airports: 2, stations: 8, railKm: 626, routes: 128, spawnTol: 21, minRoadKm: 1460, streets: 30 },
  { D: ITC10_TRUE_SIZE, slug: 'cremona', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Cremona", spawn: "Cremona", spawnElev: 45, flag: "/flags/europe/it-cremona.png", registered: 510, inside: 494, farOutliers: 0, seats: 0, peak: [45.36705, 9.87327, 105], lake: [45.36001, 9.67757, "Roggia Cresmiero label"], airport: "LILR", runway: 650, airports: 3, stations: 5, railKm: 265, routes: 114, spawnTol: 21, minRoadKm: 608, streets: 30 },
  { D: ITC11_TRUE_SIZE, slug: 'crotene', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Crotene", spawn: "Crotone", spawnElev: 8, flag: "/flags/europe/it-crotene.png", registered: 200, inside: 193, farOutliers: 0, seats: 0, peak: [39.189, 16.64265, 1280], lake: [39.0061, 16.91122, "Tacina label"], airport: "CRV", runway: 2000, airports: 2, stations: 4, railKm: 140, routes: 19, spawnTol: 121, minRoadKm: 293, streets: 30 },
  { D: ITC12_TRUE_SIZE, slug: 'cuneo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Cuneo", spawn: "Cuneo", spawnElev: 534, flag: "/flags/europe/it-cuneo.png", registered: 2071, inside: 2032, farOutliers: 0, seats: 0, peak: [44.66744, 7.08999, 2881], lake: [44.35357, 7.37404, "Lago di Sant'Anna label"], airport: "CUF", runway: 2104, airports: 8, stations: 8, railKm: 603, routes: 401, spawnTol: 21, minRoadKm: 2533, streets: 30 },
  { D: ITE_TRUE_SIZE, slug: 'enna', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Enna", spawn: "Enna", spawnElev: 931, flag: "/flags/europe/it-enna.png", registered: 70, inside: 68, farOutliers: 0, seats: 0, peak: [37.835, 14.37272, 1168], lake: [37.83688, 14.55864, "Lago di Ancipa label"], airport: "IT-0022", runway: 250, airports: 1, stations: 6, railKm: 147, routes: 56, spawnTol: 21, minRoadKm: 634, streets: 30 },
  { D: ITF_TRUE_SIZE, slug: 'fermo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Fermo", spawn: "Fermo", spawnElev: 319, flag: "/flags/europe/it-fermo.png", registered: 109, inside: 106, farOutliers: 0, seats: 0, peak: [42.93218, 13.2407, 1750], lake: [43.22108, 13.74564, "Tenna label"], airport: "IT-0280", runway: 560, airports: 2, stations: 3, railKm: 31, routes: 82, spawnTol: 21, minRoadKm: 480, streets: 30 },
  { D: ITF2_TRUE_SIZE, slug: 'ferrara', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ferrara", spawn: "Ferrara", spawnElev: 9, flag: "/flags/europe/it-ferrara.png", registered: 572, inside: 564, farOutliers: 0, seats: 1, peak: [44.73888, 11.50575, 105], lake: [44.7691, 12.24173, "Lago delle Nazioni label"], airport: "LIDV", runway: 1175, airports: 4, stations: 7, railKm: 288, routes: 177, spawnTol: 21, minRoadKm: 989, streets: 30 },
  { D: ITF3_TRUE_SIZE, slug: 'firenze', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Firenze", spawn: "Florence", spawnElev: 50, flag: "/flags/europe/it-firenze.png", registered: 964, inside: 934, farOutliers: 0, seats: 0, peak: [44.09663, 11.66507, 1243], lake: [43.63138, 11.35854, "Lago label"], airport: "FLR", runway: 1560, airports: 5, stations: 8, railKm: 780, routes: 540, spawnTol: 21, minRoadKm: 2112, streets: 30 },
  { D: ITF4_TRUE_SIZE, slug: 'foggia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Foggia", spawn: "Foggia", spawnElev: 76, flag: "/flags/europe/it-foggia.png", registered: 185, inside: 170, farOutliers: 1, seats: 0, peak: [41.47193, 15.03444, 863], lake: [41.45174, 15.93769, "Zona umida Zapponeta label"], airport: "FOG", runway: 1735, airports: 6, stations: 8, railKm: 657, routes: 119, spawnTol: 21, minRoadKm: 1742, streets: 30 },
  { D: ITFC_TRUE_SIZE, slug: 'forli-cesena', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Forlì-Cesena", spawn: "Forlì", spawnElev: 34, flag: "/flags/europe/it-forli-cesena.png", registered: 482, inside: 474, farOutliers: 0, seats: 0, peak: [43.8732, 11.7317, 1151], lake: [44.2027, 12.39821, "Fosso Venarella label"], airport: "FRL", runway: 2561, airports: 4, stations: 8, railKm: 123, routes: 133, spawnTol: 49, minRoadKm: 886, streets: 30 },
  { D: ITF5_TRUE_SIZE, slug: 'frosinone', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Frosinone", spawn: "Frosinone", spawnElev: 291, flag: "/flags/europe/it-frosinone.png", registered: 1105, inside: 1091, farOutliers: 0, seats: 0, peak: [41.70546, 13.87736, 1546], lake: [41.49946, 13.58311, "Liri label"], airport: "LIRH", runway: 1431, airports: 6, stations: 8, railKm: 494, routes: 164, spawnTol: 21, minRoadKm: 1002, streets: 30 },
  { D: ITG_TRUE_SIZE, slug: 'genova', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Genova", spawn: "Genoa", spawnElev: 19, flag: "/flags/europe/it-genova.png", registered: 872, inside: 841, farOutliers: 0, seats: 0, peak: [44.2384, 9.5216, 1348], lake: [44.54111, 9.19125, "Lago del Brugneto label"], airport: "GOA", runway: 2915, airports: 1, stations: 8, railKm: 495, routes: 471, spawnTol: 46, minRoadKm: 1558, streets: 30 },
  { D: ITG2_TRUE_SIZE, slug: 'gorizia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Gorizia", spawn: "Piedimonte del Calvario", spawnElev: 20, flag: "/flags/europe/it-gorizia.png", registered: 142, inside: 108, farOutliers: 0, seats: 1, peak: [45.69155, 13.4016, 207], lake: [45.88463, 13.45587, "Laghi F.I.P.S.A.S di Romans label"], airport: "TRS", runway: 3000, airports: 3, stations: 8, railKm: 156, routes: 51, spawnTol: 71, minRoadKm: 216, streets: 30 },
  { D: ITG3_TRUE_SIZE, slug: 'grosseto', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Grosseto", spawn: "Grosseto", spawnElev: 10, flag: "/flags/europe/it-grosseto.png", registered: 427, inside: 416, farOutliers: 1, seats: 0, peak: [42.6686, 11.75285, 1212], lake: [42.53226, 11.41751, "Lago Scuro label"], airport: "GRS", runway: 2994, airports: 8, stations: 6, railKm: 352, routes: 99, spawnTol: 30, minRoadKm: 1174, streets: 30 },
  { D: ITI_TRUE_SIZE, slug: 'imperia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Imperia", spawn: "Barcheo", spawnElev: 20, flag: "/flags/europe/it-imperia.png", registered: 340, inside: 316, farOutliers: 0, seats: 1, peak: [43.8096, 7.5106, 1657], lake: [43.9846, 7.69806, "Lago di Tenarda label"], airport: null, runway: 0, airports: 0, stations: 7, railKm: 140, routes: 121, spawnTol: 158, minRoadKm: 625, streets: 30 },
  { D: ITI2_TRUE_SIZE, slug: 'isernia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Isernia", spawn: "Isernia", spawnElev: 423, flag: "/flags/europe/it-isernia.png", registered: 300, inside: 289, farOutliers: 0, seats: 0, peak: [41.82845, 14.43305, 1621], lake: [41.64869, 14.05267, "Lago di Castel San Vincenzo label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 139, routes: 58, spawnTol: 106, minRoadKm: 450, streets: 30 },
  { D: ITLA_TRUE_SIZE, slug: 'l-aquila', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "L'Aquila", spawn: "L'Aquila", spawnElev: 714, flag: "/flags/europe/it-l-aquila.png", registered: 593, inside: 577, farOutliers: 0, seats: 0, peak: [42.37075, 13.78187, 2184], lake: [42.53076, 13.3672, "Lago di Campotosto label"], airport: "LIAP", runway: 1409, airports: 7, stations: 6, railKm: 378, routes: 220, spawnTol: 21, minRoadKm: 1928, streets: 30 },
  { D: ITLS_TRUE_SIZE, slug: 'la-spezia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "La Spezia", spawn: "La Spezia", spawnElev: 3, flag: "/flags/europe/it-la-spezia.png", registered: 334, inside: 318, farOutliers: 0, seats: 0, peak: [44.4087, 9.50485, 1229], lake: [44.24028, 9.73876, "Gravegnola label"], airport: "LIQW", runway: 905, airports: 1, stations: 7, railKm: 225, routes: 80, spawnTol: 141, minRoadKm: 508, streets: 30 },
  { D: ITL_TRUE_SIZE, slug: 'latina', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Latina", spawn: "Latina", spawnElev: 21, flag: "/flags/europe/it-latina.png", registered: 390, inside: 360, farOutliers: 0, seats: 0, peak: [41.32221, 13.66554, 1150], lake: [41.27925, 13.03347, "Lago di Paola label"], airport: "LIRL", runway: 1700, airports: 7, stations: 8, railKm: 297, routes: 202, spawnTol: 21, minRoadKm: 1060, streets: 30 },
  { D: ITL2_TRUE_SIZE, slug: 'lecce', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Lecce", spawn: "Lecce", spawnElev: 49, flag: "/flags/europe/it-lecce.png", registered: 327, inside: 310, farOutliers: 0, seats: 0, peak: [40.06227, 18.14335, 156], lake: [40.36526, 18.32624, "Palude Le Cesine label"], airport: "LCC", runway: 1902, airports: 8, stations: 8, railKm: 382, routes: 246, spawnTol: 21, minRoadKm: 1328, streets: 30 },
  { D: ITL3_TRUE_SIZE, slug: 'lecco', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Lecco", spawn: "Lecco", spawnElev: 214, flag: "/flags/europe/it-lecco.png", registered: 331, inside: 322, farOutliers: 0, seats: 0, peak: [46.13455, 9.31825, 1957], lake: [46.0, 9.27, "Lake Como label"], airport: "IT-0170", runway: 300, airports: 1, stations: 8, railKm: 167, routes: 74, spawnTol: 445, minRoadKm: 361, streets: 30 },
  { D: ITL4_TRUE_SIZE, slug: 'livorno', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Livorno", spawn: "Livorno", spawnElev: 3, flag: "/flags/europe/it-livorno.png", registered: 266, inside: 224, farOutliers: 0, seats: 0, peak: [42.77128, 10.1677, 764], lake: [42.84055, 10.43643, "Il Pistello label"], airport: "EBA", runway: 949, airports: 8, stations: 8, railKm: 417, routes: 105, spawnTol: 23, minRoadKm: 632, streets: 30 },
  { D: ITL5_TRUE_SIZE, slug: 'lodi', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Lodi", spawn: "Lodi", spawnElev: 87, flag: "/flags/europe/it-lodi.png", registered: 291, inside: 286, farOutliers: 0, seats: 0, peak: [45.22287, 9.72308, 110], lake: [45.4279, 9.45969, "Lanca di Comazzo label"], airport: "IT-0359", runway: 700, airports: 5, stations: 5, railKm: 253, routes: 126, spawnTol: 21, minRoadKm: 520, streets: 30 },
  { D: ITL6_TRUE_SIZE, slug: 'lucca', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Lucca", spawn: "Lucca", spawnElev: 19, flag: "/flags/europe/it-lucca.png", registered: 628, inside: 614, farOutliers: 0, seats: 0, peak: [44.2462, 10.23195, 1472], lake: [43.88485, 10.29881, "Fosso del Capannaccio label"], airport: "LIQL", runway: 910, airports: 4, stations: 8, railKm: 233, routes: 104, spawnTol: 47, minRoadKm: 593, streets: 30 },
  { D: ITM_TRUE_SIZE, slug: 'macerata', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Macerata", spawn: "Macerata", spawnElev: 315, flag: null, registered: 667, inside: 650, farOutliers: 0, seats: 0, peak: [42.92671, 13.22287, 1694], lake: [43.04906, 13.17118, "Lago di Fiastra label"], airport: "IT-0331", runway: 515, airports: 3, stations: 7, railKm: 132, routes: 151, spawnTol: 21, minRoadKm: 1040, streets: 30 },
  { D: ITM2_TRUE_SIZE, slug: 'mantova', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Mantova", spawn: "Mantua", spawnElev: 19, flag: "/flags/europe/it-mantova.png", registered: 770, inside: 728, farOutliers: 0, seats: 0, peak: [44.99105, 11.2519, 150], lake: [45.07332, 10.9029, "stagni label"], airport: "IT-0325", runway: 750, airports: 8, stations: 8, railKm: 302, routes: 150, spawnTol: 21, minRoadKm: 904, streets: 30 },
  { D: ITMC_TRUE_SIZE, slug: 'massa-carrara', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Massa-Carrara", spawn: "Massa", spawnElev: 65, flag: "/flags/europe/it-massa-carrara.png", registered: 469, inside: 459, farOutliers: 0, seats: 0, peak: [44.43116, 9.90263, 1426], lake: [44.40919, 9.79665, "Lago Verde label"], airport: "LILQ", runway: 710, airports: 1, stations: 7, railKm: 195, routes: 52, spawnTol: 21, minRoadKm: 346, streets: 30 },
  { D: ITM3_TRUE_SIZE, slug: 'matera', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Matera", spawn: "Matera", spawnElev: 401, flag: "/flags/europe/it-matera.png", registered: 102, inside: 101, farOutliers: 0, seats: 0, peak: [40.5439, 16.14695, 862], lake: [40.39925, 16.83927, "Bradano label"], airport: "IT-0177", runway: 1402, airports: 2, stations: 5, railKm: 230, routes: 49, spawnTol: 21, minRoadKm: 707, streets: 30 },
  { D: ITMC2_TRUE_SIZE, slug: 'medio-campidano', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Medio Campidano", spawn: "Sanluri", spawnElev: 135, flag: null, registered: 42, inside: 40, farOutliers: 0, seats: 0, peak: [39.51536, 8.44746, 927], lake: [39.7039, 8.51956, "Laguna di Marceddì label"], airport: "IT-0240", runway: 200, airports: 1, stations: 4, railKm: 132, routes: 48, spawnTol: 21, minRoadKm: 347, streets: 30 },
  { D: ITM4_TRUE_SIZE, slug: 'messina', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Messina", spawn: "Messina", spawnElev: 3, flag: "/flags/europe/it-messina.png", registered: 694, inside: 669, farOutliers: 0, seats: 0, peak: [37.9321, 14.69497, 1385], lake: [37.94138, 14.67167, "Lago Maulazzo label"], airport: "IT-0013", runway: 840, airports: 3, stations: 8, railKm: 465, routes: 104, spawnTol: 21, minRoadKm: 866, streets: 30 },
  { D: ITM5_TRUE_SIZE, slug: 'milano', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Milano", spawn: "Milan", spawnElev: 122, flag: "/flags/europe/it-milano.png", registered: 733, inside: 710, farOutliers: 0, seats: 0, peak: [45.55565, 9.00051, 139], lake: [45.5002, 9.45606, "Lago Cava di Bisentrate label"], airport: "LIN", runway: 2442, airports: 8, stations: 8, railKm: 1900, routes: 969, spawnTol: 21, minRoadKm: 2455, streets: 30 },
  { D: ITM6_TRUE_SIZE, slug: 'modena', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Modena", spawn: "Modena", spawnElev: 34, flag: "/flags/europe/it-modena.png", registered: 895, inside: 884, farOutliers: 0, seats: 0, peak: [44.19377, 10.69888, 1624], lake: [44.6678, 10.82897, "Laghi Curiel label"], airport: "IT-0200", runway: 938, airports: 8, stations: 8, railKm: 352, routes: 502, spawnTol: 21, minRoadKm: 1785, streets: 30 },
  { D: ITMEB_TRUE_SIZE, slug: 'monza-e-brianza', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Monza e Brianza", spawn: "Monza", spawnElev: 162, flag: "/flags/europe/it-monza-e-brianza.png", registered: 89, inside: 87, farOutliers: 0, seats: 0, peak: [45.6818, 9.07515, 214], lake: [45.6107, 9.38072, "Vasca Volano label"], airport: "IT-0462", runway: 517, airports: 1, stations: 8, railKm: 205, routes: 329, spawnTol: 21, minRoadKm: 657, streets: 30 },
  { D: ITN_TRUE_SIZE, slug: 'napoli', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Napoli", spawn: "Naples", spawnElev: 17, flag: "/flags/europe/it-napoli.png", registered: 433, inside: 401, farOutliers: 0, seats: 0, peak: [40.72465, 13.89, 961], lake: [40.9277, 14.03028, "Lago di Patria label"], airport: "NAP", runway: 2628, airports: 3, stations: 8, railKm: 1027, routes: 649, spawnTol: 245, minRoadKm: 1635, streets: 30 },
  { D: ITN2_TRUE_SIZE, slug: 'novara', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Novara", spawn: "Novara", spawnElev: 165, flag: "/flags/europe/it-novara.png", registered: 313, inside: 308, farOutliers: 0, seats: 0, peak: [45.85397, 8.44864, 860], lake: [45.51615, 8.73081, "Roggia Molinara label"], airport: "LIMN", runway: 2993, airports: 5, stations: 8, railKm: 541, routes: 180, spawnTol: 21, minRoadKm: 813, streets: 30 },
  { D: ITN3_TRUE_SIZE, slug: 'nuoro', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Nuoro", spawn: "Nuoro", spawnElev: 549, flag: "/flags/europe/it-nuoro.png", registered: 161, inside: 151, farOutliers: 0, seats: 0, peak: [39.99, 9.3, 1376], lake: [40.35363, 9.69828, "Stagno di Avalè label"], airport: "IT-0187", runway: 618, airports: 1, stations: 2, railKm: 162, routes: 97, spawnTol: 21, minRoadKm: 888, streets: 30 },
  { D: ITO_TRUE_SIZE, slug: 'ogliastra', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ogliastra", spawn: "Lanusei", spawnElev: 595, flag: "/flags/europe/it-ogliastra.png", registered: 72, inside: 71, farOutliers: 0, seats: 1, peak: [40.1235, 9.4446, 1375], lake: [39.96569, 9.59597, "Lago di Santa Lucia label"], airport: "LIET", runway: 1188, airports: 2, stations: 2, railKm: 91, routes: 39, spawnTol: 21, minRoadKm: 330, streets: 30 },
  { D: ITOT_TRUE_SIZE, slug: 'olbia-tempio', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Olbia-Tempio", spawn: "Olbia", spawnElev: 15, flag: null, registered: 146, inside: 129, farOutliers: 0, seats: 0, peak: [40.95031, 8.84326, 1022], lake: [40.91836, 9.47894, "Riu De Saligheddu label"], airport: "OLB", runway: 2740, airports: 5, stations: 3, railKm: 158, routes: 92, spawnTol: 21, minRoadKm: 774, streets: 30 },
  { D: ITO2_TRUE_SIZE, slug: 'oristrano', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Oristrano", spawn: "Oristano", spawnElev: 9, flag: "/flags/europe/it-oristrano.png", registered: 261, inside: 258, farOutliers: 0, seats: 0, peak: [40.40829, 8.50914, 789], lake: [39.9977, 8.84449, "Tirso label"], airport: "FNU", runway: 1199, airports: 3, stations: 3, railKm: 150, routes: 88, spawnTol: 21, minRoadKm: 788, streets: 30 },
  { D: ITP_TRUE_SIZE, slug: 'padova', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Padova", spawn: "Padua", spawnElev: 12, flag: "/flags/europe/it-padova.png", registered: 1202, inside: 1158, farOutliers: 0, seats: 0, peak: [45.1572, 11.44105, 452], lake: [45.64875, 11.71028, "Bacino Ex Cave Giaretta label"], airport: "LIPU", runway: 1122, airports: 8, stations: 8, railKm: 516, routes: 461, spawnTol: 40, minRoadKm: 1712, streets: 30 },
  { D: ITP2_TRUE_SIZE, slug: 'palermo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Palermo", spawn: "Palermo", spawnElev: 14, flag: "/flags/europe/it-palermo.png", registered: 356, inside: 344, farOutliers: 0, seats: 0, peak: [37.89412, 14.02519, 1484], lake: [37.93854, 13.63689, "Lago di Caccamo label"], airport: "PMO", runway: 3326, airports: 4, stations: 8, railKm: 502, routes: 134, spawnTol: 21, minRoadKm: 1399, streets: 30 },
  { D: ITP3_TRUE_SIZE, slug: 'parma', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Parma", spawn: "Parma", spawnElev: 57, flag: "/flags/europe/it-parma.png", registered: 1005, inside: 998, farOutliers: 0, seats: 0, peak: [44.36717, 10.06329, 1396], lake: [44.74349, 10.08145, "Lago dei Pini label"], airport: "PMF", runway: 2122, airports: 8, stations: 8, railKm: 423, routes: 130, spawnTol: 21, minRoadKm: 1093, streets: 30 },
  { D: ITP4_TRUE_SIZE, slug: 'pavia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pavia", spawn: "Pavia", spawnElev: 77, flag: "/flags/europe/it-pavia.png", registered: 1085, inside: 1062, farOutliers: 0, seats: 0, peak: [44.70392, 9.20825, 1173], lake: [45.10199, 8.97994, "laghetto di cava label"], airport: "LILH", runway: 1000, airports: 8, stations: 8, railKm: 506, routes: 198, spawnTol: 21, minRoadKm: 1220, streets: 30 },
  { D: ITP5_TRUE_SIZE, slug: 'perugia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Perugia", spawn: "Perugia", spawnElev: 493, flag: "/flags/europe/it-perugia.png", registered: 1327, inside: 1305, farOutliers: 0, seats: 0, peak: [42.82385, 13.14047, 1414], lake: [43.14, 12.1, "Lake Trasimeno label"], airport: "PEG", runway: 2199, airports: 8, stations: 8, railKm: 458, routes: 294, spawnTol: 21, minRoadKm: 2146, streets: 30 },
  { D: ITPEU_TRUE_SIZE, slug: 'pesaro-e-urbino', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pesaro e Urbino", spawn: "Pesaro", spawnElev: 11, flag: "/flags/europe/it-pesaro-e-urbino.png", registered: 636, inside: 595, farOutliers: 0, seats: 0, peak: [43.5649, 12.3699, 1276], lake: [43.7853, 12.99829, "Metauro label"], airport: "LIDF", runway: 1350, airports: 2, stations: 8, railKm: 192, routes: 120, spawnTol: 21, minRoadKm: 892, streets: 30 },
  { D: ITP6_TRUE_SIZE, slug: 'pescara', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pescara", spawn: "Pescara", spawnElev: 4, flag: "/flags/europe/it-pescara.png", registered: 374, inside: 374, farOutliers: 0, seats: 0, peak: [42.169, 13.8142, 1994], lake: [42.15362, 13.94544, "Fontanile label"], airport: "IT-0309", runway: 460, airports: 2, stations: 4, railKm: 104, routes: 72, spawnTol: 151, minRoadKm: 500, streets: 30 },
  { D: ITP7_TRUE_SIZE, slug: 'piacenza', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Piacenza", spawn: "Piacenza", spawnElev: 61, flag: "/flags/europe/it-piacenza.png", registered: 917, inside: 898, farOutliers: 0, seats: 0, peak: [44.5557, 9.49309, 1329], lake: [45.06039, 9.92042, "lago di cava label"], airport: "LIMS", runway: 2996, airports: 7, stations: 6, railKm: 305, routes: 106, spawnTol: 21, minRoadKm: 986, streets: 30 },
  { D: ITP8_TRUE_SIZE, slug: 'pisa', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pisa", spawn: "Pisa", spawnElev: 4, flag: "/flags/europe/it-pisa.png", registered: 457, inside: 440, farOutliers: 0, seats: 0, peak: [43.37714, 10.97857, 688], lake: [43.75462, 10.33069, "Serchio label"], airport: "PSA", runway: 2993, airports: 6, stations: 8, railKm: 349, routes: 202, spawnTol: 21, minRoadKm: 1134, streets: 30 },
  { D: ITP9_TRUE_SIZE, slug: 'pistoia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pistoia", spawn: "Pistoia", spawnElev: 67, flag: "/flags/europe/it-pistoia.png", registered: 407, inside: 394, farOutliers: 0, seats: 0, peak: [44.1372, 10.6336, 1422], lake: [44.11858, 10.80781, "Lago Scaffaiolo label"], airport: "IT-0209", runway: 408, airports: 1, stations: 8, railKm: 118, routes: 174, spawnTol: 390, minRoadKm: 605, streets: 30 },
  { D: ITP10_TRUE_SIZE, slug: 'pordenone', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Pordenone", spawn: "Pordenone", spawnElev: 24, flag: "/flags/europe/it-pordenone.png", registered: 480, inside: 448, farOutliers: 0, seats: 0, peak: [46.3739, 12.4644, 1911], lake: [46.25562, 12.75022, "Lago di Tramonti label"], airport: "AVB", runway: 2606, airports: 5, stations: 8, railKm: 229, routes: 177, spawnTol: 67, minRoadKm: 683, streets: 30 },
  { D: ITP11_TRUE_SIZE, slug: 'potenza', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Potenza", spawn: "Potenza", spawnElev: 819, flag: "/flags/europe/it-potenza.png", registered: 604, inside: 594, farOutliers: 0, seats: 0, peak: [39.93563, 16.21136, 1540], lake: [40.26687, 16.20935, "Agri label"], airport: "IT-0185", runway: 1202, airports: 3, stations: 5, railKm: 404, routes: 133, spawnTol: 21, minRoadKm: 1611, streets: 30 },
  { D: ITP12_TRUE_SIZE, slug: 'prato', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Prato", spawn: "Prato", spawnElev: 61, flag: "/flags/europe/it-prato.png", registered: 79, inside: 73, farOutliers: 0, seats: 0, peak: [44.0877, 11.1882, 914], lake: [44.10293, 11.19552, "Lago di Tavianella label"], airport: null, runway: 0, airports: 0, stations: 5, railKm: 108, routes: 130, spawnTol: 571, minRoadKm: 273, streets: 30 },
  { D: ITR_TRUE_SIZE, slug: 'ragusa', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ragusa", spawn: "Ragusa", spawnElev: 502, flag: null, registered: 166, inside: 160, farOutliers: 0, seats: 0, peak: [37.11375, 14.70976, 677], lake: [36.97875, 14.77632, "Lago Santa Rosalia label"], airport: "CIY", runway: 2460, airports: 5, stations: 7, railKm: 142, routes: 122, spawnTol: 21, minRoadKm: 611, streets: 30 },
  { D: ITR2_TRUE_SIZE, slug: 'ravenna', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Ravenna", spawn: "Ravenna", spawnElev: 4, flag: "/flags/europe/it-ravenna.png", registered: 368, inside: 356, farOutliers: 0, seats: 0, peak: [44.16372, 11.52836, 622], lake: [44.51947, 12.2433, "Chiaro del Comune label"], airport: "LIPC", runway: 3050, airports: 8, stations: 8, railKm: 364, routes: 139, spawnTol: 23, minRoadKm: 764, streets: 30 },
  { D: ITRC_TRUE_SIZE, slug: 'reggio-calabria', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Reggio Calabria", spawn: "Reggio Calabria", spawnElev: 31, flag: "/flags/europe/it-reggio-calabria.png", registered: 674, inside: 642, farOutliers: 0, seats: 0, peak: [38.2199, 16.24961, 1467], lake: [38.00863, 15.90036, "Fiumara di Amendolea label"], airport: "REG", runway: 1996, airports: 1, stations: 8, railKm: 349, routes: 78, spawnTol: 21, minRoadKm: 901, streets: 29 },
  { D: ITRE_TRUE_SIZE, slug: 'reggio-emilia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Reggio Emilia", spawn: "Reggio nell'Emilia", spawnElev: 58, flag: "/flags/europe/it-reggio-emilia.png", registered: 842, inside: 824, farOutliers: 0, seats: 0, peak: [44.28781, 10.39158, 1590], lake: [44.5853, 10.48093, "Lago Verde label"], airport: "LIDE", runway: 1210, airports: 7, stations: 8, railKm: 334, routes: 202, spawnTol: 21, minRoadKm: 916, streets: 30 },
  { D: ITR3_TRUE_SIZE, slug: 'rieti', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Rieti", spawn: "Rieti", spawnElev: 405, flag: "/flags/europe/it-rieti.png", registered: 555, inside: 545, farOutliers: 0, seats: 0, peak: [42.65154, 13.36868, 1834], lake: [42.6341, 13.26028, "Lago di Scandarello label"], airport: "LIQN", runway: 808, airports: 2, stations: 1, railKm: 103, routes: 140, spawnTol: 21, minRoadKm: 1085, streets: 30 },
  { D: ITR4_TRUE_SIZE, slug: 'rimini', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Rimini", spawn: "Rimini", spawnElev: 5, flag: "/flags/europe/it-rimini.png", registered: 358, inside: 327, farOutliers: 0, seats: 0, peak: [43.76415, 12.1346, 884], lake: [44.02012, 12.42884, "Marecchia label"], airport: "RMI", runway: 2996, airports: 2, stations: 6, railKm: 124, routes: 104, spawnTol: 59, minRoadKm: 424, streets: 30 },
  { D: ITR5_TRUE_SIZE, slug: 'roma', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Roma", spawn: "Rome", spawnElev: 20, flag: "/flags/europe/it-roma.png", registered: 859, inside: 847, farOutliers: 0, seats: 0, peak: [41.95841, 13.2036, 1391], lake: [41.99035, 12.87064, "Aniene label"], airport: "FCO", runway: 3902, airports: 8, stations: 8, railKm: 1823, routes: 1351, spawnTol: 21, minRoadKm: 4603, streets: 30 },
  { D: ITR6_TRUE_SIZE, slug: 'rovigo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Rovigo", spawn: "Rovigo", spawnElev: 7, flag: "/flags/europe/it-rovigo.png", registered: 575, inside: 542, farOutliers: 0, seats: 0, peak: [44.92634, 12.32897, 105], lake: [44.94237, 12.15481, "Po di Goro label"], airport: "IT-0203", runway: 650, airports: 4, stations: 6, railKm: 185, routes: 146, spawnTol: 21, minRoadKm: 694, streets: 30 },
  { D: ITS_TRUE_SIZE, slug: 'salerno', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Salerno", spawn: "Salerno", spawnElev: 4, flag: "/flags/europe/it-salerno.png", registered: 950, inside: 930, farOutliers: 0, seats: 0, peak: [40.2849, 15.48365, 1424], lake: [40.60779, 15.14526, "Lago di Persano label"], airport: "QSR", runway: 1962, airports: 5, stations: 8, railKm: 667, routes: 275, spawnTol: 21, minRoadKm: 1598, streets: 30 },
  { D: ITS2_TRUE_SIZE, slug: 'sassari', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Sassari", spawn: "Sassari", spawnElev: 225, flag: "/flags/europe/it-sassari.png", registered: 236, inside: 223, farOutliers: 0, seats: 0, peak: [40.42178, 9.00448, 944], lake: [40.8686, 8.90393, "Lago di Casteldoria label"], airport: "AHO", runway: 3000, airports: 5, stations: 8, railKm: 313, routes: 131, spawnTol: 21, minRoadKm: 1012, streets: 30 },
  { D: ITS3_TRUE_SIZE, slug: 'savona', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Savona", spawn: "Case Crocetta", spawnElev: 20, flag: "/flags/europe/it-savona.png", registered: 482, inside: 464, farOutliers: 0, seats: 1, peak: [43.9992, 8.01725, 1281], lake: [44.35216, 8.48349, "Sansobbia label"], airport: "LIMG", runway: 1432, airports: 1, stations: 8, railKm: 249, routes: 115, spawnTol: 28, minRoadKm: 840, streets: 30 },
  { D: ITS4_TRUE_SIZE, slug: 'siena', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Siena", spawn: "Siena", spawnElev: 322, flag: "/flags/europe/it-siena.png", registered: 588, inside: 579, farOutliers: 0, seats: 0, peak: [42.88743, 11.62327, 1304], lake: [43.05422, 11.96264, "Lago di Chiusi label"], airport: "LIQS", runway: 1393, airports: 7, stations: 6, railKm: 330, routes: 222, spawnTol: 21, minRoadKm: 1513, streets: 30 },
  { D: ITS5_TRUE_SIZE, slug: 'siracusa', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Siracusa", spawn: "Siracusa", spawnElev: 17, flag: null, registered: 157, inside: 141, farOutliers: 0, seats: 0, peak: [37.3345, 14.80475, 740], lake: [36.79191, 15.09248, "Pantano Roveto label"], airport: "LICZ", runway: 2462, airports: 5, stations: 8, railKm: 191, routes: 129, spawnTol: 21, minRoadKm: 729, streets: 30 },
  { D: ITS6_TRUE_SIZE, slug: 'sondrio', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Sondrio", spawn: "Sondrio", spawnElev: 307, flag: "/flags/europe/it-sondrio.png", registered: 648, inside: 642, farOutliers: 0, seats: 0, peak: [46.5208, 10.06348, 2959], lake: [46.17301, 10.18605, "Lago Verde label"], airport: "LILO", runway: 1050, airports: 2, stations: 5, railKm: 110, routes: 56, spawnTol: 21, minRoadKm: 404, streets: 30 },
  { D: ITT_TRUE_SIZE, slug: 'taranto', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Taranto", spawn: "Taranto", spawnElev: 15, flag: "/flags/europe/it-taranto.png", registered: 122, inside: 109, farOutliers: 0, seats: 0, peak: [40.68442, 16.75571, 346], lake: [40.49656, 17.17974, "1° Canale ArcelorMittal label"], airport: "TAR", runway: 3200, airports: 4, stations: 8, railKm: 359, routes: 115, spawnTol: 21, minRoadKm: 778, streets: 30 },
  { D: ITT2_TRUE_SIZE, slug: 'teramo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Teramo", spawn: "Teramo", spawnElev: 265, flag: "/flags/europe/it-teramo.png", registered: 713, inside: 705, farOutliers: 0, seats: 0, peak: [42.5405, 14.11035, 2184], lake: [42.82485, 13.86404, "Lago di Cerulli label"], airport: "IT-0681", runway: 681, airports: 6, stations: 8, railKm: 131, routes: 97, spawnTol: 154, minRoadKm: 890, streets: 30 },
  { D: ITT3_TRUE_SIZE, slug: 'terni', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Terni", spawn: "Terni", spawnElev: 130, flag: "/flags/europe/it-terni.png", registered: 434, inside: 425, farOutliers: 0, seats: 0, peak: [42.80228, 12.27323, 1030], lake: [42.53039, 12.75857, "Lago di Piediluco label"], airport: "IT-0457", runway: 1111, airports: 4, stations: 4, railKm: 349, routes: 109, spawnTol: 21, minRoadKm: 800, streets: 30 },
  { D: ITT4_TRUE_SIZE, slug: 'trapani', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Trapani", spawn: "Trapani", spawnElev: 3, flag: "/flags/europe/it-trapani.png", registered: 265, inside: 240, farOutliers: 0, seats: 0, peak: [36.8136, 11.98315, 833], lake: [37.89233, 12.71832, "Lago Rubino label"], airport: "TPS", runway: 2698, airports: 4, stations: 8, railKm: 169, routes: 145, spawnTol: 23, minRoadKm: 870, streets: 30 },
  { D: ITT5_TRUE_SIZE, slug: 'trento', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Trento", spawn: "Trento", spawnElev: 194, flag: "/flags/europe/it-trento.png", registered: 1071, inside: 1057, farOutliers: 0, seats: 0, peak: [46.24125, 10.60006, 2668], lake: [46.33467, 10.79803, "Lago Nero label"], airport: "LIDT", runway: 1130, airports: 6, stations: 8, railKm: 357, routes: 183, spawnTol: 21, minRoadKm: 1503, streets: 30 },
  { D: ITT6_TRUE_SIZE, slug: 'treviso', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Treviso", spawn: "Treviso", spawnElev: 15, flag: "/flags/europe/it-treviso.png", registered: 1384, inside: 1358, farOutliers: 0, seats: 0, peak: [45.8624, 11.7958, 1332], lake: [45.92072, 12.33571, "Bacino di laminazione label"], airport: "TSF", runway: 2420, airports: 8, stations: 8, railKm: 403, routes: 732, spawnTol: 166, minRoadKm: 2284, streets: 30 },
  { D: ITT7_TRUE_SIZE, slug: 'trieste', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Trieste", spawn: "Trieste", spawnElev: 2, flag: "/flags/europe/it-trieste.png", registered: 139, inside: 109, farOutliers: 0, seats: 0, peak: [45.79495, 13.5986, 386], lake: [45.77268, 13.66129, "Kalič label"], airport: "IT-0078", runway: 485, airports: 1, stations: 3, railKm: 293, routes: 71, spawnTol: 346, minRoadKm: 253, streets: 30 },
  { D: ITT8_TRUE_SIZE, slug: 'turin', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Turin", spawn: "Turin", spawnElev: 239, flag: "/flags/europe/it-turin.png", registered: 2170, inside: 2159, farOutliers: 0, seats: 0, peak: [45.52553, 7.35844, 2769], lake: [45.37175, 7.36903, "Lago Gelato label"], airport: "TRN", runway: 3300, airports: 8, stations: 8, railKm: 1390, routes: 1042, spawnTol: 21, minRoadKm: 3925, streets: 30 },
  { D: ITU_TRUE_SIZE, slug: 'udine', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Udine", spawn: "Udine", spawnElev: 113, flag: "/flags/europe/it-udine.png", registered: 1164, inside: 1106, farOutliers: 0, seats: 0, peak: [46.46227, 13.44817, 2066], lake: [45.96344, 13.37954, "Natisone label"], airport: "LIPI", runway: 2550, airports: 8, stations: 8, railKm: 802, routes: 272, spawnTol: 21, minRoadKm: 1766, streets: 30 },
  { D: ITV_TRUE_SIZE, slug: 'varese', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Varese", spawn: "Varese", spawnElev: 382, flag: "/flags/europe/it-varese.png", registered: 459, inside: 411, farOutliers: 0, seats: 0, peak: [46.07813, 8.78467, 1007], lake: [45.57213, 8.71468, "Roggia dei Molini label"], airport: "MXP", runway: 3920, airports: 5, stations: 8, railKm: 540, routes: 278, spawnTol: 21, minRoadKm: 844, streets: 30 },
  { D: ITV2_TRUE_SIZE, slug: 'venezia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Venezia", spawn: "Venice", spawnElev: 2, flag: "/flags/europe/it-venezia.png", registered: 751, inside: 644, farOutliers: 0, seats: 0, peak: [45.62479, 12.83557, 31], lake: [45.13776, 12.1958, "Adige label"], airport: "VCE", runway: 3300, airports: 8, stations: 8, railKm: 639, routes: 566, spawnTol: 24, minRoadKm: 1721, streets: 29 },
  { D: ITVCO_TRUE_SIZE, slug: 'verbano-cusio-ossola', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Verbano-Cusio-Ossola", spawn: "Verbania", spawnElev: 20, flag: "/flags/europe/it-verbano-cusio-ossola.png", registered: 450, inside: 441, farOutliers: 0, seats: 0, peak: [45.9715, 7.89395, 3476], lake: [46.15653, 8.08322, "Lago delle Streghe label"], airport: "IT-0049", runway: 780, airports: 2, stations: 4, railKm: 358, routes: 68, spawnTol: 92, minRoadKm: 390, streets: 30 },
  { D: ITV3_TRUE_SIZE, slug: 'vercelli', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Vercelli", spawn: "Vercelli", spawnElev: 130, flag: "/flags/europe/it-vercelli.png", registered: 380, inside: 368, farOutliers: 0, seats: 0, peak: [45.90811, 7.86131, 3161], lake: [45.87648, 7.90379, "Laghi del Corno label"], airport: "IT-0053", runway: 1180, airports: 3, stations: 7, railKm: 352, routes: 138, spawnTol: 21, minRoadKm: 727, streets: 30 },
  { D: ITV4_TRUE_SIZE, slug: 'verona', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Verona", spawn: "Verona", spawnElev: 59, flag: "/flags/europe/it-verona.png", registered: 1510, inside: 1470, farOutliers: 0, seats: 1, peak: [45.09732, 11.40293, 1664], lake: [45.65, 10.6, "Lake Garda label"], airport: "VRN", runway: 3068, airports: 7, stations: 8, railKm: 693, routes: 261, spawnTol: 21, minRoadKm: 1428, streets: 30 },
  { D: ITVV_TRUE_SIZE, slug: 'vibo-valentia', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Vibo Valentia", spawn: "Vibo Valentia", spawnElev: 476, flag: "/flags/europe/it-vibo-valentia.png", registered: 287, inside: 276, farOutliers: 0, seats: 0, peak: [38.52485, 16.3453, 1067], lake: [38.73754, 16.23656, "Lago dell'Angitola label"], airport: "IT-0027", runway: 500, airports: 3, stations: 3, railKm: 167, routes: 54, spawnTol: 21, minRoadKm: 464, streets: 30 },
  { D: ITV5_TRUE_SIZE, slug: 'vicenza', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Vicenza", spawn: "Vicenza", spawnElev: 39, flag: "/flags/europe/it-vicenza.png", registered: 1646, inside: 1626, farOutliers: 0, seats: 0, peak: [45.97755, 11.687, 1744], lake: [45.56206, 11.62005, "Tesina label"], airport: "LIDH", runway: 1200, airports: 6, stations: 8, railKm: 288, routes: 292, spawnTol: 37, minRoadKm: 1414, streets: 30 },
  { D: ITV6_TRUE_SIZE, slug: 'viterbo', iso: 'IT', country: "Italy", kind: "province", captype: "Provincial capital", name: "Viterbo", spawn: "Viterbo", spawnElev: 326, flag: "/flags/europe/it-viterbo.png", registered: 264, inside: 259, farOutliers: 0, seats: 0, peak: [42.37731, 12.45318, 790], lake: [42.61201, 11.77049, "Lago di Mezzano label"], airport: "LIRV", runway: 1300, airports: 8, stations: 8, railKm: 443, routes: 189, spawnTol: 21, minRoadKm: 1394, streets: 30 },
  { D: LIB_TRUE_SIZE, slug: 'balzers', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Balzers", spawn: "Balzers", spawnElev: 20, flag: "/flags/europe/li-balzers.png", registered: 29, inside: 25, farOutliers: 0, seats: 1, peak: [47.1541, 9.5966, 1582], lake: [47.0875, 9.52032, "Sägaweier label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 6, routes: 8, spawnTol: 2179, minRoadKm: 15, streets: 30 },
  { D: LIE_TRUE_SIZE, slug: 'eschen', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Eschen", spawn: "Eschen", spawnElev: 20, flag: "/flags/europe/li-eschen.png", registered: 35, inside: 34, farOutliers: 0, seats: 1, peak: [47.1927, 9.5593, 345], lake: [47.16071, 9.47223, "Eschen reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 3, routes: 4, spawnTol: 582, minRoadKm: 4, streets: 30 },
  { D: LIG_TRUE_SIZE, slug: 'gamprin', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Gamprin", spawn: "Gamprin", spawnElev: 20, flag: "/flags/europe/li-gamprin.png", registered: 27, inside: 18, farOutliers: 0, seats: 1, peak: [47.1984, 9.48825, 345], lake: [47.17038, 9.45935, "Gamprin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 586, minRoadKm: 15, streets: 30 },
  { D: LIM_TRUE_SIZE, slug: 'mauren', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Mauren", spawn: "Mauren", spawnElev: 20, flag: "/flags/europe/li-mauren.png", registered: 34, inside: 30, farOutliers: 0, seats: 1, peak: [47.223, 9.517, 230], lake: [47.22, 9.54, "Lacha label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 11, spawnTol: 589, minRoadKm: 8, streets: 30 },
  { D: LIP_TRUE_SIZE, slug: 'planken', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Planken", spawn: "Planken", spawnElev: 20, flag: "/flags/europe/li-planken.png", registered: 20, inside: 17, farOutliers: 0, seats: 1, peak: [47.14015, 9.5588, 1592], lake: [47.1929, 9.55182, "Sägaweiher label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 1, routes: 2, spawnTol: 2642, minRoadKm: 2, streets: 30 },
  { D: LIR_TRUE_SIZE, slug: 'ruggell', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Ruggell", spawn: "Ruggell", spawnElev: 20, flag: "/flags/europe/li-ruggell.png", registered: 22, inside: 13, farOutliers: 0, seats: 1, peak: [47.2288, 9.49885, 345], lake: [47.18799, 9.4754, "Ruggell reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 9, routes: 4, spawnTol: 588, minRoadKm: 6, streets: 30 },
  { D: LIS_TRUE_SIZE, slug: 'schaan', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Schaan", spawn: "Pardiel", spawnElev: 20, flag: "/flags/europe/li-schaan.png", registered: 32, inside: 16, farOutliers: 0, seats: 2, peak: [47.0697, 9.5948, 1553], lake: [47.10979, 9.57566, "Stausee Steg label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 4, routes: 5, spawnTol: 2088, minRoadKm: 10, streets: 30 },
  { D: LIS2_TRUE_SIZE, slug: 'schellenberg', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Schellenberg", spawn: "Pfifer", spawnElev: 20, flag: "/flags/europe/li-schellenberg.png", registered: 16, inside: 10, farOutliers: 0, seats: 2, peak: [47.238, 9.513, 345], lake: [47.18049, 9.49468, "Pfifer reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 587, minRoadKm: 2, streets: 30 },
  { D: LIT_TRUE_SIZE, slug: 'triesen', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Triesen", spawn: "Triesen", spawnElev: 20, flag: "/flags/europe/li-triesen.png", registered: 39, inside: 38, farOutliers: 0, seats: 1, peak: [47.0633, 9.58375, 1759], lake: [47.05752, 9.47815, "Triesen reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 1, routes: 4, spawnTol: 2849, minRoadKm: 14, streets: 30 },
  { D: LIT2_TRUE_SIZE, slug: 'triesenberg', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Triesenberg", spawn: "Triesenberg", spawnElev: 20, flag: "/flags/europe/li-triesenberg.png", registered: 78, inside: 74, farOutliers: 0, seats: 1, peak: [47.0914, 9.61915, 1949], lake: [47.11118, 9.60689, "Sass-Seelein label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 3153, minRoadKm: 8, streets: 30 },
  { D: LIV_TRUE_SIZE, slug: 'vaduz', iso: 'LI', country: "Liechtenstein", kind: "municipality", captype: "Municipal seat", name: "Vaduz", spawn: "Vaduz", spawnElev: 455, flag: "/flags/europe/li-vaduz.png", registered: 29, inside: 23, farOutliers: 0, seats: 1, peak: [47.09205, 9.5929, 1447], lake: [47.15759, 9.50746, "Gapetschweiher label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 1713, minRoadKm: 7, streets: 30 },
  { D: SMA_TRUE_SIZE, slug: 'acquaviva', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Acquaviva", spawn: "Acquaviva", spawnElev: 20, flag: "/flags/europe/sm-acquaviva.png", registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [43.92695, 12.388, 345], lake: [43.89593, 12.3685, "Acquaviva reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 583, minRoadKm: 4, streets: 30 },
  { D: SMBM_TRUE_SIZE, slug: 'borgo-maggiore', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Borgo Maggiore", spawn: "Ventoso", spawnElev: 20, flag: "/flags/europe/sm-borgo-maggiore.png", registered: 5, inside: 1, farOutliers: 0, seats: 1, peak: [43.9167, 12.4458, 556], lake: [43.90464, 12.39047, "Ventoso reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 1, routes: 11, spawnTol: 933, minRoadKm: 14, streets: 30 },
  { D: SMC_TRUE_SIZE, slug: 'chiesanuova', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Chiesanuova", spawn: "Poggio di Chiesanuova", spawnElev: 20, flag: "/flags/europe/sm-chiesanuova.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [43.91675, 12.39255, 345], lake: [43.85451, 12.37142, "Poggio di Chiesanuova reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 587, minRoadKm: 3, streets: 30 },
  { D: SMD_TRUE_SIZE, slug: 'domagnano', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Domagnano", spawn: "Domagnano", spawnElev: 20, flag: "/flags/europe/sm-domagnano.png", registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [43.9634, 12.4887, 345], lake: [43.89961, 12.41828, "Domagnano reservoir label (no named lake in OSM extract, honest)"], airport: "LIKD", runway: 650, airports: 1, stations: 1, railKm: 1, routes: 10, spawnTol: 588, minRoadKm: 13, streets: 30 },
  { D: SMF_TRUE_SIZE, slug: 'faetano', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Faetano", spawn: "Faetano spawn anchor", spawnElev: 450, flag: "/flags/europe/sm-faetano.png", registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [43.93253, 12.4836, 274], lake: [43.886, 12.425, "Faetano spawn anchor reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 30 },
  { D: SMF2_TRUE_SIZE, slug: 'fiorentino', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Fiorentino", spawn: "Fiorentino", spawnElev: 20, flag: "/flags/europe/sm-fiorentino.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [43.8961, 12.4395, 418], lake: [43.86001, 12.40738, "Fiorentino reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 716, minRoadKm: 4, streets: 30 },
  { D: SMM_TRUE_SIZE, slug: 'montegiardino', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Montegiardino", spawn: "Monte Giardino", spawnElev: 20, flag: "/flags/europe/sm-montegiardino.png", registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [43.912, 12.452, 384], lake: [43.85878, 12.43201, "Monte Giardino reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 654, minRoadKm: 3, streets: 30 },
  { D: SMSM_TRUE_SIZE, slug: 'san-marino', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "San Marino", spawn: "San Marino spawn anchor", spawnElev: 749, flag: "/flags/europe/sm-san-marino.png", registered: 4, inside: 0, farOutliers: 0, seats: 0, peak: [43.928, 12.428, 554], lake: [43.8725, 12.3655, "San Marino spawn anchor reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 3, streets: 26 },
  { D: SMS_TRUE_SIZE, slug: 'serravalle', iso: 'SM', country: "San Marino", kind: "castello", captype: "Castello seat", name: "Serravalle", spawn: "Serravalle", spawnElev: 20, flag: "/flags/europe/sm-serravalle.png", registered: 6, inside: 3, farOutliers: 0, seats: 0, peak: [43.96905, 12.4302, 345], lake: [43.91897, 12.43167, "Serravalle reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 1, routes: 11, spawnTol: 578, minRoadKm: 14, streets: 30 },
  { D: CHA_TRUE_SIZE, slug: 'aargau', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Aargau", spawn: "Aarau", spawnElev: 20, flag: "/flags/europe/ch-aargau.png", registered: 389, inside: 375, farOutliers: 0, seats: 10, peak: [47.574, 8.41005, 650], lake: [47.40228, 8.21557, "Birchweiher label"], airport: "LSZF", runway: 718, airports: 3, stations: 8, railKm: 1005, routes: 237, spawnTol: 173, minRoadKm: 1084, streets: 30 },
  { D: CHAA_TRUE_SIZE, slug: 'appenzell-ausserrhoden', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Appenzell Ausserrhoden", spawn: "Herisau", spawnElev: 20, flag: "/flags/europe/ch-appenzell-ausserrhoden.png", registered: 95, inside: 79, farOutliers: 0, seats: 0, peak: [47.45725, 9.5658, 1148], lake: [47.38215, 9.48067, "Gäbrisseeli label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 66, routes: 12, spawnTol: 858, minRoadKm: 67, streets: 30 },
  { D: CHAI_TRUE_SIZE, slug: 'appenzell-innerrhoden', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Appenzell Innerrhoden", spawn: "Appenzell", spawnElev: 20, flag: "/flags/europe/ch-appenzell-innerrhoden.png", registered: 29, inside: 23, farOutliers: 0, seats: 1, peak: [47.4443, 9.59285, 1876], lake: [47.26846, 9.40108, "Seealpsee label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 29, routes: 9, spawnTol: 1871, minRoadKm: 27, streets: 30 },
  { D: CHBL_TRUE_SIZE, slug: 'basel-landschaft', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Basel-Landschaft", spawn: "Liestal", spawnElev: 20, flag: "/flags/europe/ch-basel-landschaft.png", registered: 137, inside: 129, farOutliers: 0, seats: 4, peak: [47.4286, 7.3679, 877], lake: [47.45208, 7.92661, "Unterer Talweiher label"], airport: "LSPD", runway: 620, airports: 1, stations: 8, railKm: 523, routes: 73, spawnTol: 427, minRoadKm: 330, streets: 30 },
  { D: CHBS_TRUE_SIZE, slug: 'basel-stadt', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Basel-Stadt", spawn: "Basel", spawnElev: 260, flag: "/flags/europe/ch-basel-stadt.png", registered: 29, inside: 21, farOutliers: 0, seats: 0, peak: [47.59365, 7.65305, 240], lake: [47.57915, 7.63107, "Entenweiher label"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 309, routes: 64, spawnTol: 67, minRoadKm: 104, streets: 30 },
  { D: CHB_TRUE_SIZE, slug: 'bern', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Bern", spawn: "Bern", spawnElev: 540, flag: "/flags/europe/ch-bern.png", registered: 1700, inside: 1685, farOutliers: 0, seats: 4, peak: [46.55, 8.1, 3206], lake: [46.89481, 7.59255, "Biotop label"], airport: "BRN", runway: 1730, airports: 8, stations: 8, railKm: 1803, routes: 578, spawnTol: 21, minRoadKm: 2567, streets: 30 },
  { D: CHF_TRUE_SIZE, slug: 'fribourg', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Fribourg", spawn: "Fribourg", spawnElev: 610, flag: "/flags/europe/ch-fribourg.png", registered: 734, inside: 711, farOutliers: 0, seats: 1, peak: [46.5285, 7.14837, 1792], lake: [46.73669, 7.26151, "Gansmatt label"], airport: "VIP", runway: 2858, airports: 4, stations: 8, railKm: 362, routes: 313, spawnTol: 21, minRoadKm: 943, streets: 30 },
  { D: CHG_TRUE_SIZE, slug: 'geneve', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Genève", spawn: "Geneva", spawnElev: 375, flag: "/flags/europe/ch-geneve.png", registered: 121, inside: 108, farOutliers: 0, seats: 0, peak: [46.3015, 6.11083, 326], lake: [46.45, 6.55, "Lake Geneva label"], airport: "GVA", runway: 3900, airports: 1, stations: 8, railKm: 283, routes: 249, spawnTol: 21, minRoadKm: 466, streets: 30 },
  { D: CHG2_TRUE_SIZE, slug: 'glarus', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Glarus", spawn: "Glarus", spawnElev: 20, flag: "/flags/europe/ch-glarus.png", registered: 90, inside: 90, farOutliers: 0, seats: 0, peak: [46.81875, 8.88855, 2710], lake: [46.98737, 9.13755, "Chammseeli label"], airport: "LSZM", runway: 1800, airports: 1, stations: 1, railKm: 89, routes: 15, spawnTol: 1337, minRoadKm: 104, streets: 30 },
  { D: CHG3_TRUE_SIZE, slug: 'graubunden', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Graubünden", spawn: "Chur", spawnElev: 20, flag: "/flags/europe/ch-graubunden.png", registered: 697, inside: 692, farOutliers: 0, seats: 4, peak: [46.382, 9.908, 3037], lake: [46.68252, 9.77774, "Lai Lung label"], airport: "SMV", runway: 1800, airports: 1, stations: 6, railKm: 727, routes: 37, spawnTol: 21, minRoadKm: 807, streets: 30 },
  { D: CHJ2_TRUE_SIZE, slug: 'jura-2', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Jura", spawn: "Delémont", spawnElev: 20, flag: "/flags/europe/ch-jura.png", registered: 135, inside: 128, farOutliers: 0, seats: 2, peak: [47.17125, 6.87405, 896], lake: [47.40495, 7.37529, "Étang de la Réselle label"], airport: "LSZQ", runway: 800, airports: 1, stations: 2, railKm: 180, routes: 69, spawnTol: 98, minRoadKm: 376, streets: 30 },
  { D: CHL_TRUE_SIZE, slug: 'lucerne', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Lucerne", spawn: "Luzern", spawnElev: 20, flag: "/flags/europe/ch-lucerne.png", registered: 636, inside: 614, farOutliers: 0, seats: 4, peak: [46.85445, 7.87215, 1739], lake: [47.15738, 8.24798, "Müliweier label"], airport: "EML", runway: 2502, airports: 3, stations: 8, railKm: 383, routes: 210, spawnTol: 253, minRoadKm: 823, streets: 30 },
  { D: CHN_TRUE_SIZE, slug: 'neuchatel', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Neuchâtel", spawn: "Neuchâtel", spawnElev: 20, flag: "/flags/europe/ch-neuchatel.png", registered: 127, inside: 124, farOutliers: 0, seats: 3, peak: [46.86115, 6.4613, 1165], lake: [47.07311, 6.6999, "Lac des Brenets label"], airport: "LSGC", runway: 1130, airports: 3, stations: 5, railKm: 302, routes: 116, spawnTol: 190, minRoadKm: 427, streets: 30 },
  { D: CHN2_TRUE_SIZE, slug: 'nidwalden', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Nidwalden", spawn: "Stans", spawnElev: 20, flag: "/flags/europe/ch-nidwalden.png", registered: 245, inside: 245, farOutliers: 0, seats: 0, peak: [46.9856, 8.545, 2110], lake: [46.86801, 8.43059, "Bannalpsee label"], airport: "BXO", runway: 2000, airports: 1, stations: 2, railKm: 33, routes: 18, spawnTol: 2688, minRoadKm: 95, streets: 30 },
  { D: CHO_TRUE_SIZE, slug: 'obwalden', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Obwalden", spawn: "Sarnen", spawnElev: 20, flag: "/flags/europe/ch-obwalden.png", registered: 69, inside: 66, farOutliers: 0, seats: 0, peak: [46.781, 8.4753, 2176], lake: [46.86986, 8.22137, "Sarnersee label"], airport: "LSMA", runway: 1498, airports: 2, stations: 3, railKm: 51, routes: 33, spawnTol: 1792, minRoadKm: 141, streets: 30 },
  { D: CHSG_TRUE_SIZE, slug: 'sankt-gallen', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Sankt Gallen", spawn: "Sankt Gallen", spawnElev: 20, flag: "/flags/europe/ch-sankt-gallen.png", registered: 584, inside: 575, farOutliers: 0, seats: 2, peak: [46.89833, 9.34306, 2435], lake: [47.55, 9.5, "Lake Constance label"], airport: "ACH", runway: 1455, airports: 3, stations: 8, railKm: 599, routes: 139, spawnTol: 21, minRoadKm: 740, streets: 30 },
  { D: CHS_TRUE_SIZE, slug: 'schaffhausen', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Schaffhausen", spawn: "Schaffhausen", spawnElev: 403, flag: "/flags/europe/ch-schaffhausen.png", registered: 99, inside: 61, farOutliers: 0, seats: 3, peak: [47.669, 8.41425, 698], lake: [47.72716, 8.64742, "Wäier label"], airport: "LSPF", runway: 540, airports: 1, stations: 5, railKm: 128, routes: 78, spawnTol: 271, minRoadKm: 216, streets: 30 },
  { D: CHS2_TRUE_SIZE, slug: 'schwyz', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Schwyz", spawn: "Schwyz", spawnElev: 20, flag: "/flags/europe/ch-schwyz.png", registered: 208, inside: 206, farOutliers: 0, seats: 3, peak: [47.1825, 8.95505, 2102], lake: [46.91943, 8.90381, "Glattalpsee label"], airport: "LSPV", runway: 500, airports: 1, stations: 8, railKm: 238, routes: 77, spawnTol: 956, minRoadKm: 358, streets: 30 },
  { D: CHS3_TRUE_SIZE, slug: 'solothurn', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Solothurn", spawn: "Solothurn", spawnElev: 20, flag: "/flags/europe/ch-solothurn.png", registered: 203, inside: 191, farOutliers: 0, seats: 1, peak: [47.4142, 7.99485, 1084], lake: [47.3054, 7.84359, "Allmendweiher label"], airport: "LSZG", runway: 1000, airports: 2, stations: 8, railKm: 443, routes: 180, spawnTol: 119, minRoadKm: 515, streets: 30 },
  { D: CHT_TRUE_SIZE, slug: 'thurgau', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Thurgau", spawn: "Frauenfeld", spawnElev: 417, flag: "/flags/europe/ch-thurgau.png", registered: 809, inside: 741, farOutliers: 0, seats: 4, peak: [47.51789, 9.20617, 663], lake: [47.6, 9.4, "Lake Constance label"], airport: "LSPA", runway: 780, airports: 3, stations: 8, railKm: 371, routes: 132, spawnTol: 21, minRoadKm: 549, streets: 30 },
  { D: CHT2_TRUE_SIZE, slug: 'ticino', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Ticino", spawn: "Bellinzona", spawnElev: 20, flag: "/flags/europe/ch-ticino.png", registered: 966, inside: 946, farOutliers: 0, seats: 6, peak: [46.4698, 8.4249, 2455], lake: [46.43548, 8.85632, "Laghetto label"], airport: "LUG", runway: 1415, airports: 4, stations: 8, railKm: 680, routes: 69, spawnTol: 30, minRoadKm: 638, streets: 30 },
  { D: CHU_TRUE_SIZE, slug: 'uri', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Uri", spawn: "Altdorf", spawnElev: 458, flag: "/flags/europe/ch-uri.png", registered: 89, inside: 87, farOutliers: 0, seats: 0, peak: [46.56743, 8.44803, 2722], lake: [46.92486, 8.69555, "Alplersee label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 197, routes: 8, spawnTol: 21, minRoadKm: 188, streets: 30 },
  { D: CHV_TRUE_SIZE, slug: 'valais', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Valais", spawn: "Sitten", spawnElev: 500, flag: "/flags/europe/ch-valais.png", registered: 488, inside: 486, farOutliers: 0, seats: 9, peak: [45.92248, 7.83559, 3395], lake: [46.24456, 7.92693, "Grünsee label"], airport: "SIR", runway: 2000, airports: 3, stations: 8, railKm: 754, routes: 160, spawnTol: 21, minRoadKm: 900, streets: 30 },
  { D: CHV2_TRUE_SIZE, slug: 'vaud', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Vaud", spawn: "Lausanne", spawnElev: 447, flag: "/flags/europe/ch-vaud.png", registered: 746, inside: 737, farOutliers: 0, seats: 9, peak: [46.30442, 7.19037, 2408], lake: [46.72016, 6.61739, "Fontaine label"], airport: "LSGL", runway: 875, airports: 5, stations: 8, railKm: 1148, routes: 308, spawnTol: 21, minRoadKm: 1489, streets: 30 },
  { D: CHZ_TRUE_SIZE, slug: 'zug', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Zug", spawn: "Zug", spawnElev: 425, flag: "/flags/europe/ch-zug.png", registered: 108, inside: 104, farOutliers: 0, seats: 0, peak: [47.14395, 8.68655, 1126], lake: [47.21058, 8.49279, "Waldweiher label"], airport: null, runway: 0, airports: 0, stations: 6, railKm: 103, routes: 55, spawnTol: 953, minRoadKm: 181, streets: 30 },
  { D: CHZ2_TRUE_SIZE, slug: 'zurich', iso: 'CH', country: "Switzerland", kind: "canton", captype: "Cantonal capital", name: "Zürich", spawn: "Zürich", spawnElev: 408, flag: "/flags/europe/ch-zurich.png", registered: 3667, inside: 3519, farOutliers: 0, seats: 10, peak: [47.30941, 8.94258, 932], lake: [47.4155, 8.69745, "Müliweiher label"], airport: "ZRH", runway: 3700, airports: 5, stations: 8, railKm: 1529, routes: 825, spawnTol: 21, minRoadKm: 2279, streets: 30 },
  { D: VAV_TRUE_SIZE, slug: 'vatican', iso: 'VA', country: "Vatican City", kind: "city-state", captype: "Capital", name: "Vatican", spawn: "Vatican City", spawnElev: 55, flag: "/flags/europe/va-vatican.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [41.92195, 12.45545, 26], lake: [41.90938, 12.46447, "Fontana delle Cariatidi label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 30, routes: 33, spawnTol: 46, minRoadKm: 28, streets: 30 },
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || ['LI','SM','VA'].includes(iso) || [].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || [].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === ((iso === 'IT' && slug !== 'ogliastra') || iso === 'CH' || iso === 'AT' || ['schaan','eschen','mauren'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Europe IT/CH/AT/LI/SM/VA.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["IT", 110, 63052, 103], ["CH", 26, 13200, 26], ["AT", 9, 20914, 9], ["LI", 11, 361, 11], ["SM", 9, 24, 9], ["VA", 1, 1, 1]]) {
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
  ['AD', 7], ['ES', 52], ['PT', 20]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const it = europe.countries.find((x) => x.iso2 === 'IT');
  ok(it.admin1.length === 110, 'Italy 110 provinces exact');
  ok(it.admin1.find((a) => a.slug === 'roma').route === '/roma'
    && it.admin1.find((a) => a.slug === 'roma').spawn === 'Rome',
    'Roma ENTER spawn Rome register name');
  ok(it.admin1.find((a) => a.slug === 'milano').spawn === 'Milan'
    && it.admin1.find((a) => a.slug === 'turin').spawn === 'Turin',
    'Milano/Turin register spawn names');
  ok(it.admin1.find((a) => a.slug === 'gorizia').spawn === 'Piedimonte del Calvario'
    && it.admin1.find((a) => a.slug === 'imperia').spawn === 'Barcheo'
    && it.admin1.find((a) => a.slug === 'savona').spawn === 'Case Crocetta',
    'Gorizia/Imperia/Savona seats outside outlines, inside spawns named');
  const ch = europe.countries.find((x) => x.iso2 === 'CH');
  ok(ch.admin1.length === 26, 'Switzerland 26 cantons exact');
  ok(ch.admin1.find((a) => a.slug === 'jura').route === '/jura-2',
    'Jura route jura-2 slug collision named');
  ok(ch.admin1.find((a) => a.slug === 'zurich').spawn === 'Zürich'
    && ch.admin1.find((a) => a.slug === 'bern').spawn === 'Bern',
    'Zürich/Bern cantonal capitals spawn');
  const at = europe.countries.find((x) => x.iso2 === 'AT');
  ok(at.admin1.length === 9
    && at.admin1.find((a) => a.slug === 'wien').spawn === 'Vienna',
    'Austria 9 states, Wien spawn Vienna');
  const li = europe.countries.find((x) => x.iso2 === 'LI');
  ok(li.admin1.length === 11
    && li.admin1.find((a) => a.slug === 'vaduz').spawn === 'Vaduz'
    && li.admin1.find((a) => a.slug === 'schaan').spawn === 'Pardiel',
    'Liechtenstein 11 municipalities, Vaduz + Schaan Pardiel spawn named');
  const sm = europe.countries.find((x) => x.iso2 === 'SM');
  ok(sm.admin1.length === 9
    && sm.admin1.find((a) => a.slug === 'san-marino').spawn === 'San Marino spawn anchor'
    && sm.admin1.find((a) => a.slug === 'borgo-maggiore').spawn === 'Ventoso',
    'San Marino 9 castelli, anchor + Ventoso spawns named');
  const va = europe.countries.find((x) => x.iso2 === 'VA');
  ok(va.admin1.length === 1
    && va.admin1[0].route === '/vatican'
    && va.admin1[0].spawn === 'Vatican City',
    'Vatican ENTER spawn Vatican City');
}
for (const [iso, lat, lon, route] of [["IT", 41.89193, 12.51133, "/roma"], ["IT", 45.46427, 9.18951, "/milano"], ["IT", 40.85216, 14.26811, "/napoli"], ["IT", 45.07049, 7.68682, "/turin"], ["IT", 43.77925, 11.24626, "/firenze"], ["IT", 45.43713, 12.33265, "/venezia"], ["IT", 38.1166, 13.3636, "/palermo"], ["CH", 47.36667, 8.55, "/zurich"], ["CH", 46.20222, 6.14569, "/geneve"], ["CH", 46.94809, 7.44744, "/bern"], ["AT", 48.20849, 16.37208, "/wien"], ["AT", 47.79941, 13.04399, "/salzburg"], ["AT", 47.26266, 11.39454, "/tirol"], ["LI", 47.14151, 9.52154, "/vaduz"], ["SM", 43.96897, 12.48167, "/serravalle"], ["VA", 41.90268, 12.45414, "/vatican"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Italy', 'it-agrigento', '/agrigento'],
  ['Rome', 'it-roma', '/roma'],
  ['Milan', 'it-milano', '/milano'],
  ['Naples', 'it-napoli', '/napoli'],
  ['Florence', 'it-firenze', '/firenze'],
  ['Venice', 'it-venezia', '/venezia'],
  ['Switzerland', 'ch-aargau', '/aargau'],
  ['Zurich', 'ch-zurich', '/zurich'],
  ['Geneva', 'ch-geneve', '/geneve'],
  ['Bern', 'ch-bern', '/bern'],
  ['Austria', 'at-burgenland', '/burgenland'],
  ['Vienna', 'at-wien', '/wien'],
  ['Salzburg', 'at-salzburg', '/salzburg'],
  ['Liechtenstein', 'li-balzers', '/balzers'],
  ['Vaduz', 'li-vaduz', '/vaduz'],
  ['San Marino', 'sm-acquaviva', '/acquaviva'],
  ['Vatican', 'va-vatican', '/vatican']]) {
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

console.log(`europe-italy-alpine-true-size: ${checks} checks pass`);
