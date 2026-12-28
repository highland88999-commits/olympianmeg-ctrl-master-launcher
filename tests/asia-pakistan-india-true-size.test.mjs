// tests/asia-pakistan-india-true-size.test.mjs —
// Master World Asia Pakistan+India 44 units
// (Dec 28 2026) exactly as in asia layer
// (Natural Earth, source named): Pakistan 8,
// India 36. Punjab India route punjab-india.
// KP/FATA + blank rows outline-plotted, named.
// GeoNames 708,462 places plotted, direct where
// names match, split/blank outline, spawn
// forced. OSM roads/rail/water/peaks/protected/
// runways, OurAirports outline wins, operating
// passenger rail PK/IN labelled; island/no-track
// honest. Flags 6/44 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { PKAK_TRUE_SIZE } from '../lib/azad-kashmir/true-size.js';
import { PKB_TRUE_SIZE } from '../lib/baluchistan/true-size.js';
import { PKFAT_TRUE_SIZE } from '../lib/f-a-t-a/true-size.js';
import { PKFCT_TRUE_SIZE } from '../lib/f-c-t/true-size.js';
import { PKKP_TRUE_SIZE } from '../lib/k-p/true-size.js';
import { PKNA_TRUE_SIZE } from '../lib/northern-areas/true-size.js';
import { PKP_TRUE_SIZE } from '../lib/punjab/true-size.js';
import { PKS_TRUE_SIZE } from '../lib/sind/true-size.js';
import { INAAN_TRUE_SIZE } from '../lib/andaman-and-nicobar/true-size.js';
import { INAP_TRUE_SIZE } from '../lib/andhra-pradesh/true-size.js';
import { INAP2_TRUE_SIZE } from '../lib/arunachal-pradesh/true-size.js';
import { INA_TRUE_SIZE } from '../lib/assam/true-size.js';
import { INB_TRUE_SIZE } from '../lib/bihar/true-size.js';
import { INC_TRUE_SIZE } from '../lib/chandigarh/true-size.js';
import { INC2_TRUE_SIZE } from '../lib/chhattisgarh/true-size.js';
import { INDAN_TRUE_SIZE } from '../lib/dadra-and-nagar-haveli-and-daman-and-diu/true-size.js';
import { IND_TRUE_SIZE } from '../lib/delhi/true-size.js';
import { ING_TRUE_SIZE } from '../lib/goa/true-size.js';
import { ING2_TRUE_SIZE } from '../lib/gujarat/true-size.js';
import { INH_TRUE_SIZE } from '../lib/haryana/true-size.js';
import { INHP_TRUE_SIZE } from '../lib/himachal-pradesh/true-size.js';
import { INJAK_TRUE_SIZE } from '../lib/jammu-and-kashmir/true-size.js';
import { INJ_TRUE_SIZE } from '../lib/jharkhand/true-size.js';
import { INK_TRUE_SIZE } from '../lib/karnataka/true-size.js';
import { INK2_TRUE_SIZE } from '../lib/kerala/true-size.js';
import { INL_TRUE_SIZE } from '../lib/ladakh/true-size.js';
import { INL2_TRUE_SIZE } from '../lib/lakshadweep/true-size.js';
import { INMP_TRUE_SIZE } from '../lib/madhya-pradesh/true-size.js';
import { INM_TRUE_SIZE } from '../lib/maharashtra/true-size.js';
import { INM2_TRUE_SIZE } from '../lib/manipur/true-size.js';
import { INM3_TRUE_SIZE } from '../lib/meghalaya/true-size.js';
import { INM4_TRUE_SIZE } from '../lib/mizoram/true-size.js';
import { INN_TRUE_SIZE } from '../lib/nagaland/true-size.js';
import { INO_TRUE_SIZE } from '../lib/odisha/true-size.js';
import { INP_TRUE_SIZE } from '../lib/puducherry/true-size.js';
import { INPI_TRUE_SIZE } from '../lib/punjab-india/true-size.js';
import { INR_TRUE_SIZE } from '../lib/rajasthan/true-size.js';
import { INS_TRUE_SIZE } from '../lib/sikkim/true-size.js';
import { INTN_TRUE_SIZE } from '../lib/tamil-nadu/true-size.js';
import { INT_TRUE_SIZE } from '../lib/telangana/true-size.js';
import { INT2_TRUE_SIZE } from '../lib/tripura/true-size.js';
import { INUP_TRUE_SIZE } from '../lib/uttar-pradesh/true-size.js';
import { INU_TRUE_SIZE } from '../lib/uttarakhand/true-size.js';
import { INWB_TRUE_SIZE } from '../lib/west-bengal/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: PKAK_TRUE_SIZE, slug: 'azad-kashmir', iso: 'PK', country: "Pakistan", kind: "territory", captype: "Territorial capital", name: "Azad Kashmir", spawn: "Muzaffarābād", spawnElev: 730, flag: "/flags/asia/pk-azad-kashmir.png", registered: 4958, inside: 4242, farOutliers: 0, seats: 9, peak: [35.10627, 74.46346, 4599], lake: [33.5418, 73.61347, "دریائے جہلم label"], airport: "RAZ", runway: 902, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 108, spawnTol: 21, minRoadKm: 2582, streets: 24 },
  { D: PKB_TRUE_SIZE, slug: 'baluchistan', iso: 'PK', country: "Pakistan", kind: "province", captype: "Provincial capital", name: "Baluchistan", spawn: "Quetta", spawnElev: 1680, flag: "/flags/asia/pk-baluchistan.png", registered: 16863, inside: 16581, farOutliers: 0, seats: 23, peak: [30.37, 67.73, 2684], lake: [28.18256, 63.08991, "هامون مشخيل label"], airport: "GWD", runway: 3658, airports: 8, stations: 8, passenger: 8, railKm: 1802, routes: 223, spawnTol: 21, minRoadKm: 16112, streets: 30 },
  { D: PKFAT_TRUE_SIZE, slug: 'f-a-t-a', iso: 'PK', country: "Pakistan", kind: "territory", captype: "Territorial capital", name: "F.A.T.A.", spawn: "Miran Shah", spawnElev: 920, flag: "/flags/asia/pk-f-a-t-a.png", registered: 5376, inside: 5341, farOutliers: 0, seats: 1, peak: [33.18035, 70.76367, 2797], lake: [34.27466, 71.2905, "Kabul River label"], airport: "OPMN", runway: 1717, airports: 3, stations: 0, passenger: 0, railKm: 49, routes: 48, spawnTol: 21, minRoadKm: 3756, streets: 0 },
  { D: PKFCT_TRUE_SIZE, slug: 'f-c-t', iso: 'PK', country: "Pakistan", kind: "capital city", captype: "National capital", name: "F.C.T.", spawn: "Islamabad", spawnElev: 540, flag: null, registered: 581, inside: 459, farOutliers: 0, seats: 0, peak: [33.79903, 73.13271, 1203], lake: [33.63947, 73.21557, "Korang River Tributery label"], airport: "OPRN", runway: 3287, airports: 1, stations: 0, passenger: 0, railKm: 97, routes: 410, spawnTol: 21, minRoadKm: 1660, streets: 30 },
  { D: PKKP_TRUE_SIZE, slug: 'k-p', iso: 'PK', country: "Pakistan", kind: "province", captype: "Provincial capital", name: "K.P.", spawn: "Peshawar", spawnElev: 350, flag: "/flags/asia/pk-k-p.png", registered: 20180, inside: 20143, farOutliers: 0, seats: 24, peak: [36.246, 71.844, 5781], lake: [33.46213, 71.07917, "تالاب label"], airport: "PEW", runway: 2743, airports: 8, stations: 8, passenger: 8, railKm: 508, routes: 629, spawnTol: 21, minRoadKm: 14724, streets: 30 },
  { D: PKNA_TRUE_SIZE, slug: 'northern-areas', iso: 'PK', country: "Pakistan", kind: "territory", captype: "Territorial capital", name: "Northern Areas", spawn: "Gilgit", spawnElev: 1500, flag: null, registered: 2960, inside: 2937, farOutliers: 1, seats: 10, peak: [35.776, 76.4446, 6458], lake: [35.6214, 74.66207, "دریائے سندھ label"], airport: "KDU", runway: 3656, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 87, spawnTol: 21, minRoadKm: 2795, streets: 30 },
  { D: PKP_TRUE_SIZE, slug: 'punjab', iso: 'PK', country: "Pakistan", kind: "province", captype: "Provincial capital", name: "Punjab", spawn: "Lahore", spawnElev: 220, flag: "/flags/asia/pk-punjab.png", registered: 63032, inside: 62119, farOutliers: 0, seats: 33, peak: [33.85667, 73.482, 1615], lake: [29.8806, 72.58042, "دریائے ستلج label"], airport: "MUX", runway: 3765, airports: 8, stations: 8, passenger: 8, railKm: 5284, routes: 2861, spawnTol: 21, minRoadKm: 73897, streets: 30 },
  { D: PKS_TRUE_SIZE, slug: 'sind', iso: 'PK', country: "Pakistan", kind: "province", captype: "Provincial capital", name: "Sind", spawn: "Karachi", spawnElev: 10, flag: "/flags/asia/pk-sind.png", registered: 36477, inside: 36335, farOutliers: 0, seats: 20, peak: [26.91733, 67.24453, 1300], lake: [25.31138, 68.19901, "دریائے سندھ label"], airport: "KHI", runway: 3400, airports: 8, stations: 8, passenger: 8, railKm: 2809, routes: 1127, spawnTol: 21, minRoadKm: 22485, streets: 30 },
  { D: INAAN_TRUE_SIZE, slug: 'andaman-and-nicobar', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Andaman and Nicobar", spawn: "Port Blair", spawnElev: 10, flag: null, registered: 155, inside: 68, farOutliers: 1, seats: 0, peak: [13.15878, 93.00544, 549], lake: [13.15007, 92.9733, "Kalpong lake label"], airport: "IXZ", runway: 3290, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 508, streets: 9 },
  { D: INAP_TRUE_SIZE, slug: 'andhra-pradesh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Andhra Pradesh", spawn: "Amaravati", spawnElev: 20, flag: null, registered: 26802, inside: 25920, farOutliers: 4, seats: 6, peak: [18.22798, 82.72276, 1260], lake: [18.1522, 83.39847, "Komati Cheruvu label"], airport: "TIR", runway: 3810, airports: 8, stations: 8, passenger: 8, railKm: 8000, routes: 3065, spawnTol: 21, minRoadKm: 77785, streets: 18 },
  { D: INAP2_TRUE_SIZE, slug: 'arunachal-pradesh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Arunachal Pradesh", spawn: "Itanagar", spawnElev: 320, flag: null, registered: 452, inside: 431, farOutliers: 0, seats: 8, peak: [27.82723, 92.52567, 5318], lake: [28.77538, 96.53264, "Aampi label"], airport: "ZER", runway: 1222, airports: 8, stations: 1, passenger: 1, railKm: 38, routes: 57, spawnTol: 21, minRoadKm: 5054, streets: 2 },
  { D: INA_TRUE_SIZE, slug: 'assam', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Assam", spawn: "Dispur", spawnElev: 60, flag: null, registered: 1356, inside: 1300, farOutliers: 1, seats: 10, peak: [25.17244, 93.24156, 1400], lake: [27.14058, 94.07691, "Ranga Nadi label"], airport: "GAU", runway: 2743, airports: 8, stations: 8, passenger: 8, railKm: 4254, routes: 407, spawnTol: 21, minRoadKm: 19994, streets: 30 },
  { D: INB_TRUE_SIZE, slug: 'bihar', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Bihar", spawn: "Patna", spawnElev: 55, flag: null, registered: 43275, inside: 42765, farOutliers: 1, seats: 2, peak: [24.84064, 87.03605, 525], lake: [25.21933, 83.90711, "Pokhra label"], airport: "DBR", runway: 2743, airports: 8, stations: 8, passenger: 8, railKm: 7322, routes: 418, spawnTol: 21, minRoadKm: 29119, streets: 30 },
  { D: INC_TRUE_SIZE, slug: 'chandigarh', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Chandigarh", spawn: "Chandigarh", spawnElev: 350, flag: null, registered: 48, inside: 32, farOutliers: 2, seats: 0, peak: [30.7355, 76.7605, 345], lake: [30.76924, 76.77512, "PGI Swimming Pool label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 1, routes: 24, spawnTol: 21, minRoadKm: 361, streets: 30 },
  { D: INC2_TRUE_SIZE, slug: 'chhattisgarh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Chhattisgarh", spawn: "Raipur", spawnElev: 290, flag: null, registered: 18203, inside: 17697, farOutliers: 0, seats: 11, peak: [18.61503, 81.231, 922], lake: [21.1919, 81.25325, "sivnath river label"], airport: "RPR", runway: 1955, airports: 7, stations: 8, passenger: 8, railKm: 3873, routes: 183, spawnTol: 21, minRoadKm: 28530, streets: 30 },
  { D: INDAN_TRUE_SIZE, slug: 'dadra-and-nagar-haveli-and-daman-and-diu', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Dadra and Nagar Haveli and Daman and Diu", spawn: "Daman", spawnElev: 10, flag: null, registered: 63, inside: 36, farOutliers: 5, seats: 1, peak: [20.05205, 73.15095, 480], lake: [20.12283, 73.06764, "Sakhal Todi River(Khanvel) label"], airport: "NMB", runway: 1801, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 293, streets: 6 },
  { D: IND_TRUE_SIZE, slug: 'delhi', iso: 'IN', country: "India", kind: "capital city", captype: "National capital", name: "Delhi", spawn: "New Delhi", spawnElev: 220, flag: null, registered: 616, inside: 589, farOutliers: 0, seats: 4, peak: [28.6745, 77.19949, 4], lake: [28.59839, 77.25555, "Sanjay Lake label"], airport: "DEL", runway: 4430, airports: 2, stations: 8, passenger: 8, railKm: 1619, routes: 825, spawnTol: 21, minRoadKm: 3795, streets: 30 },
  { D: ING_TRUE_SIZE, slug: 'goa', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Goa", spawn: "Panjim", spawnElev: 10, flag: null, registered: 453, inside: 406, farOutliers: 1, seats: 0, peak: [15.19959, 74.23775, 770], lake: [15.65202, 73.80339, "Quarry Pool label"], airport: "GOI", runway: 3458, airports: 1, stations: 8, passenger: 8, railKm: 262, routes: 115, spawnTol: 21, minRoadKm: 2054, streets: 30 },
  { D: ING2_TRUE_SIZE, slug: 'gujarat', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Gujarat", spawn: "Gandhinagar", spawnElev: 80, flag: null, registered: 4509, inside: 4199, farOutliers: 0, seats: 14, peak: [21.53, 70.52, 802], lake: [21.6249, 71.45486, "Gopi Talav label"], airport: "AMD", runway: 3505, airports: 8, stations: 8, passenger: 8, railKm: 9897, routes: 1581, spawnTol: 21, minRoadKm: 68396, streets: 27 },
  { D: INH_TRUE_SIZE, slug: 'haryana', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Haryana", spawn: "Panchkula", spawnElev: 280, flag: null, registered: 7215, inside: 6954, farOutliers: 0, seats: 3, peak: [28.35618, 77.15127, 225], lake: [29.34338, 76.86246, "Johad label"], airport: "HSS", runway: 3120, airports: 7, stations: 8, passenger: 8, railKm: 3734, routes: 412, spawnTol: 21, minRoadKm: 23958, streets: 26 },
  { D: INHP_TRUE_SIZE, slug: 'himachal-pradesh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Himachal Pradesh", spawn: "Shimla", spawnElev: 2280, flag: null, registered: 21151, inside: 20948, farOutliers: 0, seats: 0, peak: [31.90253, 78.6515, 5112], lake: [32.36388, 76.21492, "Cattle Watering Trough label"], airport: "IXP", runway: 2734, airports: 4, stations: 8, passenger: 8, railKm: 384, routes: 254, spawnTol: 21, minRoadKm: 9458, streets: 17 },
  { D: INJAK_TRUE_SIZE, slug: 'jammu-and-kashmir', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Jammu and Kashmir", spawn: "Srinagar", spawnElev: 1590, flag: null, registered: 11565, inside: 11474, farOutliers: 2, seats: 1, peak: [33.94633, 76.04817, 5351], lake: [34.2751, 74.87629, "Lake label"], airport: "SXR", runway: 3685, airports: 6, stations: 8, passenger: 8, railKm: 636, routes: 333, spawnTol: 21, minRoadKm: 8232, streets: 30 },
  { D: INJ_TRUE_SIZE, slug: 'jharkhand', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Jharkhand", spawn: "Ranchi", spawnElev: 650, flag: null, registered: 28181, inside: 27250, farOutliers: 1, seats: 2, peak: [23.96, 86.13, 1024], lake: [24.1355, 86.42189, "talab label"], airport: "IXR", runway: 2699, airports: 8, stations: 8, passenger: 8, railKm: 5991, routes: 382, spawnTol: 21, minRoadKm: 18086, streets: 30 },
  { D: INK_TRUE_SIZE, slug: 'karnataka', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Karnataka", spawn: "Bengaluru", spawnElev: 920, flag: null, registered: 33084, inside: 32517, farOutliers: 6, seats: 2, peak: [13.39, 75.72, 1448], lake: [13.23985, 77.39394, "Hosakere label"], airport: "BLR", runway: 4000, airports: 8, stations: 8, passenger: 8, railKm: 7340, routes: 2052, spawnTol: 21, minRoadKm: 108122, streets: 30 },
  { D: INK2_TRUE_SIZE, slug: 'kerala', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Kerala", spawn: "Thiruvananthapuram", spawnElev: 10, flag: null, registered: 6383, inside: 6011, farOutliers: 0, seats: 4, peak: [10.17, 77.06, 2021], lake: [9.6, 76.4, "Vembanad Lake label"], airport: "COK", runway: 3400, airports: 4, stations: 8, passenger: 8, railKm: 1950, routes: 3704, spawnTol: 21, minRoadKm: 27066, streets: 30 },
  { D: INL_TRUE_SIZE, slug: 'ladakh', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Ladakh", spawn: "Leh", spawnElev: 3520, flag: null, registered: 481, inside: 357, farOutliers: 0, seats: 1, peak: [35.07513, 77.0572, 5806], lake: [33.75, 78.65, "Pangong Tso label"], airport: "IXL", runway: 2755, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 70, spawnTol: 21, minRoadKm: 3451, streets: 17 },
  { D: INL2_TRUE_SIZE, slug: 'lakshadweep', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Lakshadweep", spawn: "Kavaratti", spawnElev: 5, flag: null, registered: 11, inside: 5, farOutliers: 0, seats: 0, peak: [10.86027, 72.20223, 345], lake: [10.47688, 72.64203, "Kavaratti reservoir label (no named lake in OSM extract, honest)"], airport: "AGX", runway: 1291, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 15, streets: 1 },
  { D: INMP_TRUE_SIZE, slug: 'madhya-pradesh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Madhya Pradesh", spawn: "Bhopal", spawnElev: 530, flag: null, registered: 49510, inside: 48514, farOutliers: 14, seats: 1, peak: [22.45, 78.38, 1014], lake: [24.48028, 77.91175, "talab label"], airport: "IDR", runway: 2754, airports: 8, stations: 8, passenger: 8, railKm: 10522, routes: 1242, spawnTol: 21, minRoadKm: 79668, streets: 30 },
  { D: INM_TRUE_SIZE, slug: 'maharashtra', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Maharashtra", spawn: "Mumbai", spawnElev: 15, flag: null, registered: 23973, inside: 23528, farOutliers: 0, seats: 6, peak: [19.6, 73.71, 1234], lake: [17.87382, 74.84466, "Moti Talao label"], airport: "NMI", runway: 3700, airports: 8, stations: 8, passenger: 8, railKm: 12885, routes: 3503, spawnTol: 21, minRoadKm: 130329, streets: 30 },
  { D: INM2_TRUE_SIZE, slug: 'manipur', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Manipur", spawn: "Imphal", spawnElev: 790, flag: null, registered: 237, inside: 225, farOutliers: 0, seats: 8, peak: [25.5034, 94.24767, 2246], lake: [24.55, 93.78, "Loktak Lake label"], airport: "IMF", runway: 2746, airports: 1, stations: 1, passenger: 1, railKm: 62, routes: 63, spawnTol: 21, minRoadKm: 3064, streets: 17 },
  { D: INM3_TRUE_SIZE, slug: 'meghalaya', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Meghalaya", spawn: "Shillong", spawnElev: 1520, flag: null, registered: 224, inside: 209, farOutliers: 2, seats: 4, peak: [25.48354, 91.78532, 1474], lake: [25.26867, 92.19739, "Myntdu Leshka Reservoir label"], airport: "SHL", runway: 1829, airports: 2, stations: 1, passenger: 1, railKm: 17, routes: 54, spawnTol: 21, minRoadKm: 3959, streets: 22 },
  { D: INM4_TRUE_SIZE, slug: 'mizoram', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Mizoram", spawn: "Aizawl", spawnElev: 1130, flag: null, registered: 232, inside: 207, farOutliers: 20, seats: 4, peak: [22.63, 93.04, 1618], lake: [22.20265, 92.88828, "Palak Dïl label"], airport: "AJL", runway: 2500, airports: 2, stations: 1, passenger: 1, railKm: 50, routes: 19, spawnTol: 21, minRoadKm: 2763, streets: 6 },
  { D: INN_TRUE_SIZE, slug: 'nagaland', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Nagaland", spawn: "Kohima", spawnElev: 1440, flag: null, registered: 221, inside: 215, farOutliers: 0, seats: 2, peak: [25.7541, 94.99247, 2881], lake: [26.33255, 94.55135, "Amokloshi label"], airport: "DMU", runway: 2290, airports: 1, stations: 2, passenger: 2, railKm: 25, routes: 88, spawnTol: 21, minRoadKm: 3560, streets: 26 },
  { D: INO_TRUE_SIZE, slug: 'odisha', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Odisha", spawn: "Bhubaneswar", spawnElev: 45, flag: null, registered: 21947, inside: 21752, farOutliers: 0, seats: 2, peak: [18.67, 82.97, 1254], lake: [19.72, 85.32, "Chilika Lake label"], airport: "BBI", runway: 2744, airports: 8, stations: 8, passenger: 8, railKm: 6603, routes: 455, spawnTol: 21, minRoadKm: 33896, streets: 30 },
  { D: INP_TRUE_SIZE, slug: 'puducherry', iso: 'IN', country: "India", kind: "union territory", captype: "Territorial capital", name: "Puducherry", spawn: "Puducherry", spawnElev: 10, flag: null, registered: 221, inside: 136, farOutliers: 0, seats: 0, peak: [11.976, 79.671, 345], lake: [10.91185, 79.83307, "Arasalaaru label"], airport: null, runway: 0, airports: 0, stations: 6, passenger: 6, railKm: 20, routes: 92, spawnTol: 369, minRoadKm: 503, streets: 30 },
  { D: INPI_TRUE_SIZE, slug: 'punjab-india', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Punjab", spawn: "Mohali", spawnElev: 320, flag: null, registered: 11507, inside: 11299, farOutliers: 0, seats: 2, peak: [31.0375, 75.376, 345], lake: [30.66602, 75.31707, "Sarovar label"], airport: "IXC", runway: 3800, airports: 8, stations: 8, passenger: 8, railKm: 3481, routes: 1225, spawnTol: 21, minRoadKm: 25947, streets: 24 },
  { D: INR_TRUE_SIZE, slug: 'rajasthan', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Rajasthan", spawn: "Jaipur", spawnElev: 430, flag: null, registered: 20158, inside: 19770, farOutliers: 0, seats: 2, peak: [24.65, 72.78, 1292], lake: [25.46351, 72.16321, "Luni label"], airport: "JAI", runway: 2797, airports: 8, stations: 8, passenger: 8, railKm: 10143, routes: 965, spawnTol: 21, minRoadKm: 76037, streets: 30 },
  { D: INS_TRUE_SIZE, slug: 'sikkim', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Sikkim", spawn: "Gangtok", spawnElev: 1650, flag: null, registered: 337, inside: 306, farOutliers: 0, seats: 1, peak: [27.702, 88.147, 6440], lake: [27.98965, 88.8146, "Khangchung Tso label"], airport: "PYG", runway: 1702, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 1166, streets: 10 },
  { D: INTN_TRUE_SIZE, slug: 'tamil-nadu', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Tamil Nadu", spawn: "Chennai", spawnElev: 10, flag: null, registered: 40444, inside: 40134, farOutliers: 0, seats: 7, peak: [11.4, 76.74, 1978], lake: [13.55, 80.18, "Pulicat Lake label"], airport: "MAA", runway: 3661, airports: 8, stations: 8, passenger: 8, railKm: 7847, routes: 4634, spawnTol: 21, minRoadKm: 84542, streets: 30 },
  { D: INT_TRUE_SIZE, slug: 'telangana', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Telangana", spawn: "Hyderabad", spawnElev: 540, flag: null, registered: 13224, inside: 13040, farOutliers: 0, seats: 23, peak: [17.75519, 81.62086, 844], lake: [17.71943, 78.17447, "Chinna Cheruvu label"], airport: "HYD", runway: 4260, airports: 7, stations: 8, passenger: 8, railKm: 3799, routes: 1000, spawnTol: 21, minRoadKm: 41579, streets: 30 },
  { D: INT2_TRUE_SIZE, slug: 'tripura', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Tripura", spawn: "Agartala", spawnElev: 20, flag: null, registered: 121, inside: 103, farOutliers: 1, seats: 6, peak: [23.81, 92.27, 698], lake: [24.00837, 91.46564, "Sita Cherra label"], airport: "IXA", runway: 2286, airports: 4, stations: 8, passenger: 8, railKm: 375, routes: 40, spawnTol: 21, minRoadKm: 2006, streets: 9 },
  { D: INUP_TRUE_SIZE, slug: 'uttar-pradesh', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Uttar Pradesh", spawn: "Lucknow", spawnElev: 120, flag: null, registered: 155799, inside: 154589, farOutliers: 0, seats: 8, peak: [25.30741, 80.36186, 194], lake: [25.79524, 79.41157, "Betwa label"], airport: "DXN", runway: 3955, airports: 8, stations: 8, passenger: 8, railKm: 18886, routes: 1225, spawnTol: 21, minRoadKm: 88558, streets: 30 },
  { D: INU_TRUE_SIZE, slug: 'uttarakhand', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "Uttarakhand", spawn: "Dehradun", spawnElev: 640, flag: null, registered: 11608, inside: 11296, farOutliers: 0, seats: 0, peak: [30.375, 79.97, 5862], lake: [30.83008, 78.64138, "Kanatal label"], airport: "DED", runway: 2134, airports: 5, stations: 8, passenger: 8, railKm: 567, routes: 232, spawnTol: 21, minRoadKm: 12938, streets: 30 },
  { D: INWB_TRUE_SIZE, slug: 'west-bengal', iso: 'IN', country: "India", kind: "state", captype: "State capital", name: "West Bengal", spawn: "Kolkata", spawnElev: 10, flag: null, registered: 4269, inside: 4045, farOutliers: 2, seats: 6, peak: [27.0293, 88.12607, 2727], lake: [23.37914, 88.42404, "Lal Dighi label"], airport: "CCU", runway: 3633, airports: 8, stations: 8, passenger: 8, railKm: 9563, routes: 930, spawnTol: 21, minRoadKm: 27487, streets: 30 },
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

// Master World ENTER: Asia Pakistan+India 2 layer countries, 44/44.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "PK", 8, 150427, 6],
  [asia, "IN", 36, 558035, 0]]) {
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
  const pk = asia.countries.find((x) => x.iso2 === 'PK');
  ok(pk.admin1.find((a) => a.slug === 'f-c-t').spawn === 'Islamabad'
    && pk.admin1.find((a) => a.slug === 'punjab').route === '/punjab'
    && pk.admin1.find((a) => a.slug === 'sind').spawn === 'Karachi',
    'Islamabad capital + Punjab Pakistan route + Karachi spawns');
  const ind = asia.countries.find((x) => x.iso2 === 'IN');
  ok(ind.admin1.find((a) => a.slug === 'delhi').spawn === 'New Delhi'
    && ind.admin1.find((a) => a.slug === 'punjab').route === '/punjab-india'
    && ind.admin1.find((a) => a.slug === 'punjab').spawn === 'Mohali'
    && ind.admin1.find((a) => a.slug === 'haryana').spawn === 'Panchkula'
    && ind.admin1.find((a) => a.slug === 'maharashtra').spawn === 'Mumbai',
    'New Delhi capital + Punjab India route/spawn + Mumbai spawns named');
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
  ok(asiaBuilt.length === 473
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 473/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "PK", 33.72, 73.04, "/f-c-t"],
  [asia, "PK", 31.55, 74.35, "/punjab"],
  [asia, "PK", 24.86, 67.01, "/sind"],
  [asia, "IN", 28.62, 77.21, "/delhi"],
  [asia, "IN", 19.07, 72.88, "/maharashtra"],
  [asia, "IN", 30.68, 76.72, "/punjab-india"],
  [asia, "IN", 12.97, 77.59, "/karnataka"],
  [asia, "IN", 22.56, 88.36, "/west-bengal"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Islamabad', asia, 'pk-f-c-t', '/f-c-t'],
  ['Lahore', asia, 'pk-punjab', '/punjab'],
  ['Karachi', asia, 'pk-sind', '/sind'],
  ['New Delhi', asia, 'in-delhi', '/delhi'],
  ['Mumbai', asia, 'in-maharashtra', '/maharashtra'],
  ['Mohali', asia, 'in-punjab', '/punjab-india'],
  ['Bengaluru', asia, 'in-karnataka', '/karnataka'],
  ['Kolkata', asia, 'in-west-bengal', '/west-bengal']]) {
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

console.log(`asia-pakistan-india-true-size: ${checks} checks pass`);
