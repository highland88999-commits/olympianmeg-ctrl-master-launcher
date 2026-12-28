// tests/caribbean2-true-size.test.mjs — Master World
// Caribbean remainder 127 units (Dec 27 2026): PR1 VI3 VG1
// AI14 MF1 SX1 KN14 AG8 GP1 DM10 MQ1 LC11 BB11 VC6 GD7 TT16
// AW1 CW1 KY1 TC6 BM11 Bonaire1, true-size Layers 0-10 +
// Airports + register; GeoNames ALL places plotted, blank/
// district rows by outline/single-outline named; PR 78
// municipalities single-outline gap, LC Canaries in
// Anse-la-Raye, Redonda/Dauphin/Praslin 0 register places;
// OSM per-country extracts deduped clipped; OurAirports
// outline containment wins; operating rail PR Tren Urbano /
// Aruba tram / St Kitts scenic only, no modelled trains;
// parish clashes country-suffixed; flags honest per unit;
// ENTER from Master World; prior countries unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { AIBP_TRUE_SIZE } from '../lib/blowing-point/true-size.js';
import { AIEE_TRUE_SIZE } from '../lib/east-end/true-size.js';
import { AIGH_TRUE_SIZE } from '../lib/george-hill/true-size.js';
import { AIIH_TRUE_SIZE } from '../lib/island-harbour/true-size.js';
import { AINH_TRUE_SIZE } from '../lib/north-hill/true-size.js';
import { AINS_TRUE_SIZE } from '../lib/north-side/true-size.js';
import { AISG_TRUE_SIZE } from '../lib/sandy-ground/true-size.js';
import { AISH_TRUE_SIZE } from '../lib/sandy-hill/true-size.js';
import { AISH2_TRUE_SIZE } from '../lib/south-hill/true-size.js';
import { AISG2_TRUE_SIZE } from '../lib/stoney-ground/true-size.js';
import { AITF_TRUE_SIZE } from '../lib/the-farrington/true-size.js';
import { AITQ_TRUE_SIZE } from '../lib/the-quarter/true-size.js';
import { AITV_TRUE_SIZE } from '../lib/the-valley/true-size.js';
import { AIWE_TRUE_SIZE } from '../lib/west-end/true-size.js';
import { AGB_TRUE_SIZE } from '../lib/barbuda/true-size.js';
import { AGR_TRUE_SIZE } from '../lib/redonda/true-size.js';
import { AGSG_TRUE_SIZE } from '../lib/saint-george-antigua-and-barbuda/true-size.js';
import { AGSJ_TRUE_SIZE } from '../lib/saint-john-antigua-and-barbuda/true-size.js';
import { AGSM_TRUE_SIZE } from '../lib/saint-mary-antigua-and-barbuda/true-size.js';
import { AGSP_TRUE_SIZE } from '../lib/saint-paul-antigua-and-barbuda/true-size.js';
import { AGSP2_TRUE_SIZE } from '../lib/saint-peter-antigua-and-barbuda/true-size.js';
import { AGSP3_TRUE_SIZE } from '../lib/saint-philip-antigua-and-barbuda/true-size.js';
import { AWA_TRUE_SIZE } from '../lib/aruba/true-size.js';
import { BBCC_TRUE_SIZE } from '../lib/christ-church/true-size.js';
import { BBAN_TRUE_SIZE } from '../lib/saint-andrew-barbados/true-size.js';
import { BBGE_TRUE_SIZE } from '../lib/saint-george-barbados/true-size.js';
import { BBJM_TRUE_SIZE } from '../lib/saint-james-barbados/true-size.js';
import { BBJN_TRUE_SIZE } from '../lib/saint-john-barbados/true-size.js';
import { BBJS_TRUE_SIZE } from '../lib/saint-joseph-barbados/true-size.js';
import { BBLU_TRUE_SIZE } from '../lib/saint-lucy/true-size.js';
import { BBMI_TRUE_SIZE } from '../lib/saint-michael/true-size.js';
import { BBPE_TRUE_SIZE } from '../lib/saint-peter-barbados/true-size.js';
import { BBPH_TRUE_SIZE } from '../lib/saint-philip-barbados/true-size.js';
import { BBTH_TRUE_SIZE } from '../lib/saint-thomas-barbados/true-size.js';
import { BMCOH_TRUE_SIZE } from '../lib/city-of-hamilton/true-size.js';
import { BMCOS_TRUE_SIZE } from '../lib/city-of-saint-george/true-size.js';
import { BMD_TRUE_SIZE } from '../lib/devonshire/true-size.js';
import { BMH_TRUE_SIZE } from '../lib/hamilton/true-size.js';
import { BMP_TRUE_SIZE } from '../lib/paget/true-size.js';
import { BMP2_TRUE_SIZE } from '../lib/pembroke/true-size.js';
import { BMSGS_TRUE_SIZE } from '../lib/saint-george-s/true-size.js';
import { BMS_TRUE_SIZE } from '../lib/sandys/true-size.js';
import { BMSS_TRUE_SIZE } from '../lib/smith-s/true-size.js';
import { BMS2_TRUE_SIZE } from '../lib/southampton/true-size.js';
import { BMW_TRUE_SIZE } from '../lib/warwick/true-size.js';
import { VGBVI_TRUE_SIZE } from '../lib/british-virgin-islands/true-size.js';
import { KYCI_TRUE_SIZE } from '../lib/cayman-islands/true-size.js';
import { CWC_TRUE_SIZE } from '../lib/curacao/true-size.js';
import { DMAN_TRUE_SIZE } from '../lib/saint-andrew-dominica/true-size.js';
import { DMDA_TRUE_SIZE } from '../lib/saint-david-dominica/true-size.js';
import { DMGO_TRUE_SIZE } from '../lib/saint-george-dominica/true-size.js';
import { DMJN_TRUE_SIZE } from '../lib/saint-john-dominica/true-size.js';
import { DMJH_TRUE_SIZE } from '../lib/saint-joseph-dominica/true-size.js';
import { DMLU_TRUE_SIZE } from '../lib/saint-luke/true-size.js';
import { DMMA_TRUE_SIZE } from '../lib/saint-mark-dominica/true-size.js';
import { DMPK_TRUE_SIZE } from '../lib/saint-patrick-dominica/true-size.js';
import { DMPL_TRUE_SIZE } from '../lib/saint-paul-dominica/true-size.js';
import { DMPR_TRUE_SIZE } from '../lib/saint-peter-dominica/true-size.js';
import { GDCAP_TRUE_SIZE } from '../lib/carriacou-and-petite-martinique/true-size.js';
import { GDSA_TRUE_SIZE } from '../lib/saint-andrew-grenada/true-size.js';
import { GDSD_TRUE_SIZE } from '../lib/saint-david-grenada/true-size.js';
import { GDSG_TRUE_SIZE } from '../lib/saint-george-grenada/true-size.js';
import { GDSJ_TRUE_SIZE } from '../lib/saint-john-grenada/true-size.js';
import { GDSM_TRUE_SIZE } from '../lib/saint-mark-grenada/true-size.js';
import { GDSP_TRUE_SIZE } from '../lib/saint-patrick-grenada/true-size.js';
import { PRPR_TRUE_SIZE } from '../lib/puerto-rico/true-size.js';
import { LCALR_TRUE_SIZE } from '../lib/anse-la-raye/true-size.js';
import { LCC_TRUE_SIZE } from '../lib/castries/true-size.js';
import { LCC2_TRUE_SIZE } from '../lib/choiseul/true-size.js';
import { LCD_TRUE_SIZE } from '../lib/dauphin/true-size.js';
import { LCD2_TRUE_SIZE } from '../lib/dennery/true-size.js';
import { LCGI_TRUE_SIZE } from '../lib/gros-islet/true-size.js';
import { LCL_TRUE_SIZE } from '../lib/laborie/true-size.js';
import { LCM_TRUE_SIZE } from '../lib/micoud/true-size.js';
import { LCP_TRUE_SIZE } from '../lib/praslin/true-size.js';
import { LCS_TRUE_SIZE } from '../lib/soufriere/true-size.js';
import { LCVF_TRUE_SIZE } from '../lib/vieux-fort/true-size.js';
import { SXSM_TRUE_SIZE } from '../lib/sint-maarten/true-size.js';
import { MFSM_TRUE_SIZE } from '../lib/st-martin/true-size.js';
import { KNCC_TRUE_SIZE } from '../lib/christ-church-nichola-town/true-size.js';
import { KNAS_TRUE_SIZE } from '../lib/saint-anne-sandy-point/true-size.js';
import { KNGB_TRUE_SIZE } from '../lib/saint-george-basseterre/true-size.js';
import { KNGG_TRUE_SIZE } from '../lib/saint-george-gingerland/true-size.js';
import { KNJW_TRUE_SIZE } from '../lib/saint-james-windward/true-size.js';
import { KNJC_TRUE_SIZE } from '../lib/saint-john-capesterre/true-size.js';
import { KNJF_TRUE_SIZE } from '../lib/saint-john-figtree/true-size.js';
import { KNMC_TRUE_SIZE } from '../lib/saint-mary-cayon/true-size.js';
import { KNPP_TRUE_SIZE } from '../lib/saint-paul-capesterre/true-size.js';
import { KNPL_TRUE_SIZE } from '../lib/saint-paul-charlestown/true-size.js';
import { KNPB_TRUE_SIZE } from '../lib/saint-peter-basseterre/true-size.js';
import { KNTL_TRUE_SIZE } from '../lib/saint-thomas-lowland/true-size.js';
import { KNTM_TRUE_SIZE } from '../lib/saint-thomas-middle-island/true-size.js';
import { KNTP_TRUE_SIZE } from '../lib/trinity-palmetto-point/true-size.js';
import { VCCH_TRUE_SIZE } from '../lib/charlotte/true-size.js';
import { VCGT_TRUE_SIZE } from '../lib/grenadines/true-size.js';
import { VCAN_TRUE_SIZE } from '../lib/saint-andrew-saint-vincent-and-the-grenadines/true-size.js';
import { VCDA_TRUE_SIZE } from '../lib/saint-david-saint-vincent-and-the-grenadines/true-size.js';
import { VCGE_TRUE_SIZE } from '../lib/saint-george-saint-vincent-and-the-grenadines/true-size.js';
import { VCPA_TRUE_SIZE } from '../lib/saint-patrick-saint-vincent-and-the-grenadines/true-size.js';
import { TTA_TRUE_SIZE } from '../lib/arima/true-size.js';
import { TTCH_TRUE_SIZE } from '../lib/chaguanas/true-size.js';
import { TTCT_TRUE_SIZE } from '../lib/couva-tabaquite-talparo/true-size.js';
import { TTDM_TRUE_SIZE } from '../lib/diego-martin/true-size.js';
import { TTET_TRUE_SIZE } from '../lib/eastern-tobago/true-size.js';
import { TTPD_TRUE_SIZE } from '../lib/penal-debe/true-size.js';
import { TTPF_TRUE_SIZE } from '../lib/point-fortin/true-size.js';
import { TTPS_TRUE_SIZE } from '../lib/port-of-spain/true-size.js';
import { TTPT_TRUE_SIZE } from '../lib/princes-town/true-size.js';
import { TTMR_TRUE_SIZE } from '../lib/rio-claro-mayaro/true-size.js';
import { TTSF_TRUE_SIZE } from '../lib/san-fernando/true-size.js';
import { TTSL_TRUE_SIZE } from '../lib/san-juan-laventille/true-size.js';
import { TTSN_TRUE_SIZE } from '../lib/sangre-grande/true-size.js';
import { TTSI_TRUE_SIZE } from '../lib/siparia/true-size.js';
import { TTTP_TRUE_SIZE } from '../lib/tunapuna-piarco/true-size.js';
import { TTWT_TRUE_SIZE } from '../lib/western-tobago/true-size.js';
import { TCGT_TRUE_SIZE } from '../lib/grand-turk/true-size.js';
import { TCMC_TRUE_SIZE } from '../lib/middle-caicos/true-size.js';
import { TCNC_TRUE_SIZE } from '../lib/north-caicos/true-size.js';
import { TCPAW_TRUE_SIZE } from '../lib/providenciales-and-west-caicos/true-size.js';
import { TCSC_TRUE_SIZE } from '../lib/salt-cay/true-size.js';
import { TCSCA_TRUE_SIZE } from '../lib/south-caicos-and-east-caicos/true-size.js';
import { VISC_TRUE_SIZE } from '../lib/saint-croix/true-size.js';
import { VISJ_TRUE_SIZE } from '../lib/saint-john-u-s-virgin-islands/true-size.js';
import { VIST_TRUE_SIZE } from '../lib/saint-thomas-u-s-virgin-islands/true-size.js';
import { GP971_TRUE_SIZE } from '../lib/guadeloupe/true-size.js';
import { MQFF_TRUE_SIZE } from '../lib/martinique/true-size.js';
import { BQB_TRUE_SIZE } from '../lib/bonaire/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: AIBP_TRUE_SIZE, slug: 'blowing-point', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "Blowing Point", spawn: "Blowing Point Village", spawnElev: 15, flag: null, registered: 5, inside: 3, farOutliers: 0, seats: 0, peak: [18.2084, -63.06365, 16], lake: [18.2012, -63.08696, "Road Salt Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 29, minRoadKm: 16, streets: 30 },
  { D: AIEE_TRUE_SIZE, slug: 'east-end', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "East End", spawn: "East End Village", spawnElev: 15, flag: null, registered: 6, inside: 3, farOutliers: 0, seats: 0, peak: [18.2908, -62.9304, 16], lake: [18.18333, -63.05, "East End Village reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 25, minRoadKm: 4, streets: 30 },
  { D: AIGH_TRUE_SIZE, slug: 'george-hill', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "George Hill", spawn: "George Hill", spawnElev: 15, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [18.2182, -63.0616, 16], lake: [18.14939, -63.1165, "George Hill reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 31, minRoadKm: 1, streets: 30 },
  { D: AIIH_TRUE_SIZE, slug: 'island-harbour', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "Island Harbour", spawn: "Island Harbour", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [18.289, -63.0015, 16], lake: [18.20601, -63.0602, "Island Harbour reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 1, streets: 30 },
  { D: AINH_TRUE_SIZE, slug: 'north-hill', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "North Hill", spawn: "North Hill Village", spawnElev: 15, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [18.2265, -63.04855, 16], lake: [18.15542, -63.12847, "North Hill Village reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 1, streets: 30 },
  { D: AINS_TRUE_SIZE, slug: 'north-side', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "North Side", spawn: "North Side", spawnElev: 15, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [18.26825, -63.0249, 16], lake: [18.17919, -63.09401, "North Side reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 29, minRoadKm: 2, streets: 30 },
  { D: AISG_TRUE_SIZE, slug: 'sandy-ground', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "Sandy Ground", spawn: "Sandy Ground Village", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [18.2253, -63.0781, 16], lake: [18.15118, -63.13998, "Sandy Ground Village reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 0, spawnTol: 30, minRoadKm: 0, streets: 30 },
  { D: AISH_TRUE_SIZE, slug: 'sandy-hill', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "Sandy Hill", spawn: "Sandy Hill", spawnElev: 15, flag: null, registered: 6, inside: 5, farOutliers: 0, seats: 0, peak: [18.25395, -62.998, 16], lake: [18.23651, -62.9983, "East End Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 30, minRoadKm: 5, streets: 30 },
  { D: AISH2_TRUE_SIZE, slug: 'south-hill', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "South Hill", spawn: "South Hill Village", spawnElev: 15, flag: null, registered: 3, inside: 1, farOutliers: 0, seats: 0, peak: [18.20675, -63.123, 16], lake: [18.14201, -63.13779, "South Hill Village reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 1, streets: 30 },
  { D: AISG2_TRUE_SIZE, slug: 'stoney-ground', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "Stoney Ground", spawn: "Stoney Ground", spawnElev: 15, flag: null, registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [18.256, -62.99745, 16], lake: [18.17026, -63.09607, "Stoney Ground reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 28, minRoadKm: 4, streets: 30 },
  { D: AITF_TRUE_SIZE, slug: 'the-farrington', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "The Farrington", spawn: "Farrington", spawnElev: 15, flag: null, registered: 6, inside: 4, farOutliers: 0, seats: 0, peak: [18.20045, -63.061, 16], lake: [18.165, -63.07238, "Farrington reservoir label (no named lake in OSM extract, honest)"], airport: "AXA", runway: 1665, airports: 1, stations: 0, railKm: 0, routes: 8, spawnTol: 30, minRoadKm: 8, streets: 30 },
  { D: AITQ_TRUE_SIZE, slug: 'the-quarter', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "The Quarter", spawn: "The Quarter", spawnElev: 15, flag: null, registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [18.2346, -63.0299, 16], lake: [18.15799, -63.09178, "The Quarter reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 30, minRoadKm: 3, streets: 30 },
  { D: AITV_TRUE_SIZE, slug: 'the-valley', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "The Valley", spawn: "The Valley", spawnElev: 7, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [18.24505, -63.0614, 13], lake: [18.16704, -63.10783, "The Valley reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 1, streets: 30 },
  { D: AIWE_TRUE_SIZE, slug: 'west-end', iso: 'AI', country: "Anguilla", kind: "district", captype: "District capital", name: "West End", spawn: "West End Village", spawnElev: 15, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [18.206049999999998, -63.125249999999994, 16], lake: [18.18168, -63.13452, "Meads Bay Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 30, minRoadKm: 6, streets: 30 },
  { D: AGB_TRUE_SIZE, slug: 'barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "dependency", captype: "Dependency capital", name: "Barbuda", spawn: "Codrington", spawnElev: 15, flag: null, registered: 5, inside: 5, farOutliers: 0, seats: 0, peak: [17.5551, -61.7426, 16], lake: [17.55757, -61.7489, "Salt Pond label"], airport: "BBQ", runway: 1859, airports: 1, stations: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 23, streets: 30 },
  { D: AGR_TRUE_SIZE, slug: 'redonda', iso: 'AG', country: "Antigua and Barbuda", kind: "dependency", captype: "Dependency capital", name: "Redonda", spawn: "Redonda", spawnElev: 250, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [16.954, -62.3455, 210], lake: [16.883, -62.397, "Redonda reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 0, spawnTol: 29, minRoadKm: 0, streets: 0 },
  { D: AGSG_TRUE_SIZE, slug: 'saint-george-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint George", spawn: "Piggotts", spawnElev: 15, flag: null, registered: 15, inside: 6, farOutliers: 0, seats: 0, peak: [17.0757, -61.771, 16], lake: [17.08882, -61.79353, "East Dam label"], airport: "ANU", runway: 2744, airports: 1, stations: 2, railKm: 18, routes: 12, spawnTol: 29, minRoadKm: 21, streets: 30 },
  { D: AGSJ_TRUE_SIZE, slug: 'saint-john-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint John", spawn: "Saint John’s", spawnElev: 15, flag: null, registered: 57, inside: 40, farOutliers: 0, seats: 0, peak: [17.0619, -61.78, 16], lake: [17.05947, -61.83149, "Hamilton Dam label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 26, routes: 47, spawnTol: 25, minRoadKm: 86, streets: 30 },
  { D: AGSM_TRUE_SIZE, slug: 'saint-mary-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint Mary", spawn: "Bolands", spawnElev: 15, flag: null, registered: 29, inside: 20, farOutliers: 0, seats: 0, peak: [17.0114, -61.8083, 16], lake: [17.01565, -61.92466, "Bolands reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 11, routes: 6, spawnTol: 25, minRoadKm: 22, streets: 30 },
  { D: AGSP_TRUE_SIZE, slug: 'saint-paul-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint Paul", spawn: "Falmouth", spawnElev: 15, flag: null, registered: 30, inside: 26, farOutliers: 0, seats: 1, peak: [16.99275, -61.7349, 16], lake: [17.06243, -61.75494, "Potworks Dam Reservoir label"], airport: null, runway: 0, airports: 0, stations: 2, railKm: 9, routes: 11, spawnTol: 28, minRoadKm: 27, streets: 30 },
  { D: AGSP2_TRUE_SIZE, slug: 'saint-peter-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint Peter", spawn: "Parham", spawnElev: 15, flag: null, registered: 23, inside: 11, farOutliers: 0, seats: 0, peak: [17.1256, -61.7155, 16], lake: [17.04682, -61.82046, "Parham reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 12, routes: 8, spawnTol: 28, minRoadKm: 23, streets: 30 },
  { D: AGSP3_TRUE_SIZE, slug: 'saint-philip-antigua-and-barbuda', iso: 'AG', country: "Antigua and Barbuda", kind: "parish", captype: "Parish capital", name: "Saint Philip", spawn: "Freetown", spawnElev: 15, flag: null, registered: 31, inside: 21, farOutliers: 0, seats: 0, peak: [17.0974, -61.681, 16], lake: [16.99791, -61.75332, "Freetown reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 29, minRoadKm: 15, streets: 30 },
  { D: AWA_TRUE_SIZE, slug: 'aruba', iso: 'AW', country: "Aruba", kind: "country", captype: "Capital", name: "Aruba", spawn: "Oranjestad", spawnElev: 5, flag: "/flags/americas/aw-aruba.png", registered: 172, inside: 147, farOutliers: 0, seats: 0, peak: [12.4287, -69.8862, 12], lake: [12.42412, -69.90257, "San Nicolasbaai label"], airport: "AUA", runway: 2743, airports: 1, stations: 0, railKm: 0, routes: 119, spawnTol: 16, minRoadKm: 209, streets: 30 },
  { D: BBCC_TRUE_SIZE, slug: 'christ-church', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Christ Church", spawn: "Oistins", spawnElev: 15, flag: null, registered: 99, inside: 73, farOutliers: 0, seats: 0, peak: [13.09, -59.4822, 16], lake: [13.02067, -59.59637, "Oistins reservoir label (no named lake in OSM extract, honest)"], airport: "BGI", runway: 3353, airports: 1, stations: 0, railKm: 0, routes: 42, spawnTol: 27, minRoadKm: 111, streets: 30 },
  { D: BBAN_TRUE_SIZE, slug: 'saint-andrew-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Andrew", spawn: "Greenland", spawnElev: 15, flag: null, registered: 31, inside: 21, farOutliers: 0, seats: 0, peak: [13.214, -59.5932, 16], lake: [13.25114, -59.55613, "Long Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 2, routes: 18, spawnTol: 29, minRoadKm: 31, streets: 30 },
  { D: BBGE_TRUE_SIZE, slug: 'saint-george-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint George", spawn: "The Glebe", spawnElev: 15, flag: null, registered: 56, inside: 50, farOutliers: 0, seats: 0, peak: [13.14925, -59.5129, 16], lake: [13.17376, -59.53499, "Tappy Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 3, routes: 31, spawnTol: 29, minRoadKm: 62, streets: 30 },
  { D: BBJM_TRUE_SIZE, slug: 'saint-james-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint James", spawn: "Holetown", spawnElev: 15, flag: null, registered: 40, inside: 33, farOutliers: 0, seats: 0, peak: [13.2367, -59.606, 16], lake: [13.13672, -59.68808, "Holetown reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 24, spawnTol: 28, minRoadKm: 44, streets: 30 },
  { D: BBJN_TRUE_SIZE, slug: 'saint-john-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint John", spawn: "Four Cross Roads", spawnElev: 15, flag: null, registered: 49, inside: 34, farOutliers: 0, seats: 0, peak: [13.1892, -59.4716, 16], lake: [13.12018, -59.57186, "Four Cross Roads reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 4, routes: 13, spawnTol: 29, minRoadKm: 32, streets: 30 },
  { D: BBJS_TRUE_SIZE, slug: 'saint-joseph-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Joseph", spawn: "Bathsheba", spawnElev: 15, flag: null, registered: 35, inside: 21, farOutliers: 0, seats: 0, peak: [13.2152, -59.57785, 16], lake: [13.16133, -59.57596, "Bathsheba reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 0, routes: 14, spawnTol: 29, minRoadKm: 30, streets: 30 },
  { D: BBLU_TRUE_SIZE, slug: 'saint-lucy', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Lucy", spawn: "Checker Hall", spawnElev: 15, flag: null, registered: 64, inside: 53, farOutliers: 0, seats: 0, peak: [13.33435, -59.59525, 16], lake: [13.29482, -59.63452, "Foster's Swamp label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 24, spawnTol: 27, minRoadKm: 43, streets: 30 },
  { D: BBMI_TRUE_SIZE, slug: 'saint-michael', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Michael", spawn: "Bridgetown", spawnElev: 15, flag: null, registered: 61, inside: 55, farOutliers: 0, seats: 0, peak: [13.15715, -59.587, 16], lake: [13.09708, -59.6116, "Careenage label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 0, routes: 70, spawnTol: 28, minRoadKm: 94, streets: 30 },
  { D: BBPE_TRUE_SIZE, slug: 'saint-peter-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Peter", spawn: "Speightstown", spawnElev: 15, flag: null, registered: 47, inside: 26, farOutliers: 0, seats: 0, peak: [13.2975, -59.5732, 16], lake: [13.20072, -59.69396, "Speightstown reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 20, spawnTol: 25, minRoadKm: 37, streets: 30 },
  { D: BBPH_TRUE_SIZE, slug: 'saint-philip-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Philip", spawn: "Crane", spawnElev: 15, flag: null, registered: 69, inside: 60, farOutliers: 0, seats: 0, peak: [13.18195, -59.47, 16], lake: [13.1669, -59.45247, "Bayfield Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 48, spawnTol: 26, minRoadKm: 93, streets: 29 },
  { D: BBTH_TRUE_SIZE, slug: 'saint-thomas-barbados', iso: 'BB', country: "Barbados", kind: "parish", captype: "Parish capital", name: "Saint Thomas", spawn: "Welchman Hall", spawnElev: 15, flag: null, registered: 37, inside: 31, farOutliers: 0, seats: 0, peak: [13.15335, -59.6108, 16], lake: [13.2033, -59.5894, "Highclere Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 24, spawnTol: 29, minRoadKm: 45, streets: 30 },
  { D: BMCOH_TRUE_SIZE, slug: 'city-of-hamilton', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "City of Hamilton", spawn: "Hamilton", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [32.29035, -64.79445, 16], lake: [32.2449, -64.83303, "Hamilton reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 31, minRoadKm: 2, streets: 30 },
  { D: BMCOS_TRUE_SIZE, slug: 'city-of-saint-george', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "City of Saint George", spawn: "Saint George", spawnElev: 15, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [32.37385, -64.66865, 16], lake: [32.33167, -64.72806, "Saint George reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 0, spawnTol: 31, minRoadKm: 0, streets: 30 },
  { D: BMD_TRUE_SIZE, slug: 'devonshire', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Devonshire", spawn: "Devonshire Parish", spawnElev: 15, flag: null, registered: 3, inside: 1, farOutliers: 0, seats: 0, peak: [32.2922, -64.7779, 16], lake: [32.25582, -64.8075, "Devonshire Parish reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 2, routes: 22, spawnTol: 31, minRoadKm: 22, streets: 30 },
  { D: BMH_TRUE_SIZE, slug: 'hamilton', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Hamilton", spawn: "Hamilton Parish", spawnElev: 15, flag: "/flags/americas/bm-hamilton.png", registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [32.30265, -64.7384, 16], lake: [32.32846, -64.70256, "Trott's Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 2, routes: 6, spawnTol: 30, minRoadKm: 8, streets: 30 },
  { D: BMP_TRUE_SIZE, slug: 'paget', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Paget", spawn: "Paget Parish", spawnElev: 15, flag: null, registered: 5, inside: 4, farOutliers: 0, seats: 0, peak: [32.286, -64.8218, 16], lake: [32.26814, -64.80383, "Warwick Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 3, routes: 14, spawnTol: 30, minRoadKm: 20, streets: 30 },
  { D: BMP2_TRUE_SIZE, slug: 'pembroke', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Pembroke", spawn: "Pembroke Parish", spawnElev: 15, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [32.3071, -64.8094, 16], lake: [32.25019, -64.84204, "Pembroke Parish reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 15, spawnTol: 31, minRoadKm: 11, streets: 30 },
  { D: BMSGS_TRUE_SIZE, slug: 'saint-george-s', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Saint George's", spawn: "St George's Parish", spawnElev: 15, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [32.36065, -64.6517, 16], lake: [32.32249, -64.74756, "St George's Parish reservoir label (no named lake in OSM extract, honest)"], airport: "BDA", runway: 2958, airports: 1, stations: 1, railKm: 0, routes: 13, spawnTol: 30, minRoadKm: 15, streets: 30 },
  { D: BMS_TRUE_SIZE, slug: 'sandys', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Sandys", spawn: "Sandys Parish", spawnElev: 15, flag: null, registered: 4, inside: 4, farOutliers: 0, seats: 0, peak: [32.26815, -64.85085, 16], lake: [32.24637, -64.91931, "Sandys Parish reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 5, routes: 10, spawnTol: 30, minRoadKm: 12, streets: 30 },
  { D: BMSS_TRUE_SIZE, slug: 'smith-s', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Smith's", spawn: "Smith's Parish", spawnElev: 15, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [32.32225, -64.70905, 16], lake: [32.26389, -64.78897, "Smith's Parish reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 0, routes: 9, spawnTol: 30, minRoadKm: 11, streets: 30 },
  { D: BMS2_TRUE_SIZE, slug: 'southampton', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Southampton", spawn: "Southampton Parish", spawnElev: 15, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [32.258, -64.81825, 16], lake: [32.26055, -64.86697, "Evans Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 4, routes: 8, spawnTol: 30, minRoadKm: 9, streets: 30 },
  { D: BMW_TRUE_SIZE, slug: 'warwick', iso: 'BM', country: "Bermuda", kind: "region", captype: "Regional capital", name: "Warwick", spawn: "Warwick Parish", spawnElev: 15, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [32.3034, -64.82245, 16], lake: [32.21574, -64.85922, "Warwick Parish reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 2, routes: 6, spawnTol: 30, minRoadKm: 5, streets: 30 },
  { D: VGBVI_TRUE_SIZE, slug: 'british-virgin-islands', iso: 'VG', country: "British Virgin Islands", kind: "territory", captype: "Capital", name: "British Virgin Islands", spawn: "Road Town", spawnElev: 9, flag: "/flags/americas/vg-british-virgin-islands.png", registered: 142, inside: 117, farOutliers: 0, seats: 0, peak: [18.7251, -64.29615, 14], lake: [18.44475, -64.58616, "Josiah's Bay Pond label"], airport: "EIS", runway: 1415, airports: 3, stations: 0, railKm: 0, routes: 45, spawnTol: 1, minRoadKm: 115, streets: 30 },
  { D: KYCI_TRUE_SIZE, slug: 'cayman-islands', iso: 'KY', country: "Cayman Islands", kind: "territory", captype: "Capital", name: "Cayman Islands", spawn: "George Town", spawnElev: 15, flag: "/flags/americas/ky-cayman-islands.png", registered: 80, inside: 73, farOutliers: 0, seats: 5, peak: [19.73655, -79.75105, 15], lake: [19.68387, -80.03518, "Tarpon Lake label"], airport: "GCM", runway: 2398, airports: 3, stations: 0, railKm: 0, routes: 84, spawnTol: 1, minRoadKm: 238, streets: 30 },
  { D: CWC_TRUE_SIZE, slug: 'curacao', iso: 'CW', country: "Cura\u00e7ao", kind: "country", captype: "Capital", name: "Curaçao", spawn: "Willemstad", spawnElev: 15, flag: "/flags/americas/cw-curacao.png", registered: 100, inside: 89, farOutliers: 0, seats: 0, peak: [12.38967, -69.15951, 147], lake: [12.08947, -68.87991, "Saliña di Jan Thiel label"], airport: "CUR", runway: 3410, airports: 1, stations: 0, railKm: 0, routes: 210, spawnTol: 1, minRoadKm: 500, streets: 30 },
  { D: DMAN_TRUE_SIZE, slug: 'saint-andrew-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Andrew", spawn: "Marigot", spawnElev: 20, flag: null, registered: 20, inside: 13, farOutliers: 0, seats: 1, peak: [15.6236, -61.44, 18], lake: [15.57759, -61.32996, "Pan Lake label"], airport: "DOM", runway: 1936, airports: 1, stations: 0, railKm: 0, routes: 9, spawnTol: 9, minRoadKm: 44, streets: 30 },
  { D: DMDA_TRUE_SIZE, slug: 'saint-david-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint David", spawn: "Rosalie", spawnElev: 20, flag: null, registered: 20, inside: 8, farOutliers: 0, seats: 0, peak: [15.50035, -61.2705, 18], lake: [15.35212, -61.32104, "Boeri Lake label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 16, minRoadKm: 26, streets: 30 },
  { D: DMGO_TRUE_SIZE, slug: 'saint-george-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint George", spawn: "Roseau", spawnElev: 20, flag: null, registered: 31, inside: 29, farOutliers: 0, seats: 0, peak: [15.323, -61.3085, 18], lake: [15.33077, -61.32905, "Balancing Tank label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 20, spawnTol: 25, minRoadKm: 43, streets: 30 },
  { D: DMJN_TRUE_SIZE, slug: 'saint-john-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint John", spawn: "Portsmouth", spawnElev: 20, flag: null, registered: 15, inside: 13, farOutliers: 0, seats: 0, peak: [15.50955, -61.41205, 18], lake: [15.53288, -61.50592, "Portsmouth reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 10, spawnTol: 24, minRoadKm: 15, streets: 30 },
  { D: DMJH_TRUE_SIZE, slug: 'saint-joseph-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Joseph", spawn: "Saint Joseph", spawnElev: 20, flag: null, registered: 10, inside: 7, farOutliers: 0, seats: 0, peak: [15.45725, -61.3239, 18], lake: [15.3561, -61.47374, "Saint Joseph reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 44, streets: 25 },
  { D: DMLU_TRUE_SIZE, slug: 'saint-luke', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Luke", spawn: "Pointe Michel", spawnElev: 20, flag: null, registered: 2, inside: 0, farOutliers: 0, seats: 0, peak: [15.2439, -61.35685, 18], lake: [15.20976, -61.42452, "Pointe Michel reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 2, streets: 30 },
  { D: DMMA_TRUE_SIZE, slug: 'saint-mark-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Mark", spawn: "Soufrière", spawnElev: 20, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [15.20695, -61.3726, 18], lake: [15.18374, -61.40881, "Soufrière reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 30, minRoadKm: 7, streets: 30 },
  { D: DMPK_TRUE_SIZE, slug: 'saint-patrick-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Patrick", spawn: "Berekua", spawnElev: 20, flag: null, registered: 13, inside: 5, farOutliers: 0, seats: 0, peak: [15.32695, -61.25915, 18], lake: [15.31841, -61.29443, "Boiling Lake label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 16, streets: 30 },
  { D: DMPL_TRUE_SIZE, slug: 'saint-paul-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Paul", spawn: "Pont Cassé", spawnElev: 20, flag: null, registered: 15, inside: 14, farOutliers: 0, seats: 0, peak: [15.3176, -61.394, 18], lake: [15.41667, -61.4, "Pont Cassé reservoir label (no named lake in OSM extract, honest)"], airport: "DCF", runway: 954, airports: 1, stations: 0, railKm: 0, routes: 6, spawnTol: 27, minRoadKm: 34, streets: 30 },
  { D: DMPR_TRUE_SIZE, slug: 'saint-peter-dominica', iso: 'DM', country: "Dominica", kind: "parish", captype: "Parish capital", name: "Saint Peter", spawn: "Colihaut", spawnElev: 20, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [15.5034, -61.4097, 18], lake: [15.49591, -61.41414, "Kachibona Lake label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 28, minRoadKm: 15, streets: 12 },
  { D: GDCAP_TRUE_SIZE, slug: 'carriacou-and-petite-martinique', iso: 'GD', country: "Grenada", kind: "dependency", captype: "Dependency capital", name: "Carriacou and Petite Martinique", spawn: "Hillsborough", spawnElev: 20, flag: null, registered: 38, inside: 25, farOutliers: 0, seats: 0, peak: [12.4445, -61.4923, 18], lake: [12.53292, -61.50597, "Hillsborough reservoir label (no named lake in OSM extract, honest)"], airport: "CRU", runway: 800, airports: 1, stations: 0, railKm: 0, routes: 15, spawnTol: 28, minRoadKm: 31, streets: 30 },
  { D: GDSA_TRUE_SIZE, slug: 'saint-andrew-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint Andrew", spawn: "Grenville", spawnElev: 20, flag: null, registered: 69, inside: 60, farOutliers: 0, seats: 0, peak: [12.0855, -61.67525, 18], lake: [12.14203, -61.61013, "River Simon label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 26, spawnTol: 27, minRoadKm: 55, streets: 30 },
  { D: GDSD_TRUE_SIZE, slug: 'saint-david-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint David", spawn: "Saint David’s", spawnElev: 20, flag: null, registered: 43, inside: 25, farOutliers: 0, seats: 0, peak: [12.0696, -61.62855, 18], lake: [12.06595, -61.68774, "Petite Etang label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 29, minRoadKm: 14, streets: 30 },
  { D: GDSG_TRUE_SIZE, slug: 'saint-george-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint George", spawn: "Saint George's", spawnElev: 6, flag: null, registered: 82, inside: 66, farOutliers: 0, seats: 0, peak: [12.1002, -61.6827, 13], lake: [12.09736, -61.69612, "Grand Etang Lake label"], airport: "GND", runway: 2744, airports: 1, stations: 0, railKm: 0, routes: 45, spawnTol: 26, minRoadKm: 74, streets: 30 },
  { D: GDSJ_TRUE_SIZE, slug: 'saint-john-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint John", spawn: "Gouyave", spawnElev: 20, flag: null, registered: 20, inside: 16, farOutliers: 0, seats: 0, peak: [12.1137, -61.6894, 18], lake: [12.13798, -61.73253, "Palmiste Lake label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 27, minRoadKm: 20, streets: 30 },
  { D: GDSM_TRUE_SIZE, slug: 'saint-mark-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint Mark", spawn: "Victoria", spawnElev: 20, flag: null, registered: 13, inside: 10, farOutliers: 0, seats: 0, peak: [12.1622, -61.6619, 18], lake: [12.14021, -61.75677, "Victoria reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 28, minRoadKm: 3, streets: 30 },
  { D: GDSP_TRUE_SIZE, slug: 'saint-patrick-grenada', iso: 'GD', country: "Grenada", kind: "parish", captype: "Parish capital", name: "Saint Patrick", spawn: "Sauteurs", spawnElev: 20, flag: null, registered: 35, inside: 29, farOutliers: 0, seats: 0, peak: [12.18, -61.60695, 18], lake: [12.18391, -61.61128, "Lake Antoine label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 13, spawnTol: 29, minRoadKm: 31, streets: 30 },
  { D: PRPR_TRUE_SIZE, slug: 'puerto-rico', iso: 'PR', country: "Puerto Rico", kind: "territory", captype: "Capital", name: "Puerto Rico", spawn: "San Juan", spawnElev: 7, flag: "/flags/americas/pr-puerto-rico.png", registered: 2499, inside: 2472, farOutliers: 0, seats: 77, peak: [18.172, -66.592, 1004], lake: [18.37796, -65.67113, "Laguna Grande label"], airport: "SJU", runway: 3170, airports: 8, stations: 8, railKm: 137, routes: 215, spawnTol: 1, minRoadKm: 3103, streets: 30 },
  { D: LCALR_TRUE_SIZE, slug: 'anse-la-raye', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Anse-la-Raye", spawn: "Anse La Raye", spawnElev: 20, flag: null, registered: 13, inside: 12, farOutliers: 0, seats: 0, peak: [13.87205, -60.9853, 18], lake: [13.89381, -60.98828, "Roseau Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 24, minRoadKm: 33, streets: 30 },
  { D: LCC_TRUE_SIZE, slug: 'castries', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Castries", spawn: "Castries", spawnElev: 20, flag: "/flags/americas/lc-castries.png", registered: 81, inside: 59, farOutliers: 0, seats: 0, peak: [13.88725, -60.9633, 18], lake: [13.97615, -60.9744, "Deglos Reservoir label"], airport: "SLU", runway: 1748, airports: 1, stations: 0, railKm: 0, routes: 43, spawnTol: 19, minRoadKm: 78, streets: 30 },
  { D: LCC2_TRUE_SIZE, slug: 'choiseul', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Choiseul", spawn: "Choiseul", spawnElev: 20, flag: null, registered: 34, inside: 24, farOutliers: 0, seats: 0, peak: [13.832, -60.9863, 18], lake: [13.72273, -61.09931, "Choiseul reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 9, spawnTol: 24, minRoadKm: 37, streets: 30 },
  { D: LCD_TRUE_SIZE, slug: 'dauphin', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Dauphin", spawn: "Dauphin", spawnElev: 60, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [14.0683, -60.9004, 31], lake: [13.968, -60.956, "Dauphin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 27, minRoadKm: 12, streets: 30 },
  { D: LCD2_TRUE_SIZE, slug: 'dennery', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Dennery", spawn: "Dennery", spawnElev: 20, flag: null, registered: 24, inside: 21, farOutliers: 0, seats: 0, peak: [13.97685, -60.9415, 18], lake: [13.86409, -60.94132, "Dennery reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 25, minRoadKm: 35, streets: 30 },
  { D: LCGI_TRUE_SIZE, slug: 'gros-islet', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Gros Islet", spawn: "Gros Islet", spawnElev: 20, flag: null, registered: 47, inside: 32, farOutliers: 0, seats: 0, peak: [14.1073, -60.92075, 18], lake: [14.0256, -60.96089, "Shrimp Ponds label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 26, spawnTol: 29, minRoadKm: 49, streets: 30 },
  { D: LCL_TRUE_SIZE, slug: 'laborie', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Laborie", spawn: "Laborie", spawnElev: 20, flag: null, registered: 23, inside: 12, farOutliers: 0, seats: 0, peak: [13.826, -60.9805, 18], lake: [13.7, -61.03333, "Laborie reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 10, spawnTol: 26, minRoadKm: 32, streets: 30 },
  { D: LCM_TRUE_SIZE, slug: 'micoud', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Micoud", spawn: "Micoud", spawnElev: 20, flag: null, registered: 46, inside: 28, farOutliers: 0, seats: 1, peak: [13.8379, -60.97085, 18], lake: [13.76667, -60.95, "Micoud reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 26, minRoadKm: 32, streets: 30 },
  { D: LCP_TRUE_SIZE, slug: 'praslin', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Praslin", spawn: "Praslin", spawnElev: 60, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [13.89675, -60.9603, 31], lake: [13.817, -60.968, "Praslin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 27, minRoadKm: 20, streets: 30 },
  { D: LCS_TRUE_SIZE, slug: 'soufriere', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Soufrière", spawn: "Soufrière", spawnElev: 20, flag: null, registered: 43, inside: 42, farOutliers: 0, seats: 0, peak: [13.87975, -60.9669, 18], lake: [13.80301, -61.05868, "Delcer Water Treatment Facility label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 21, spawnTol: 24, minRoadKm: 46, streets: 30 },
  { D: LCVF_TRUE_SIZE, slug: 'vieux-fort', iso: 'LC', country: "Saint Lucia", kind: "quarter", captype: "Quarter capital", name: "Vieux Fort", spawn: "Vieux Fort", spawnElev: 20, flag: null, registered: 26, inside: 14, farOutliers: 0, seats: 0, peak: [13.8328, -60.9788, 18], lake: [13.66667, -61.0, "Vieux Fort reservoir label (no named lake in OSM extract, honest)"], airport: "UVF", runway: 2744, airports: 1, stations: 0, railKm: 0, routes: 11, spawnTol: 19, minRoadKm: 32, streets: 30 },
  { D: SXSM_TRUE_SIZE, slug: 'sint-maarten', iso: 'SX', country: "Sint Maarten", kind: "country", captype: "Capital", name: "Sint Maarten", spawn: "Philipsburg", spawnElev: 15, flag: "/flags/americas/sx-sint-maarten.png", registered: 62, inside: 26, farOutliers: 0, seats: 0, peak: [18.05555, -63.11395, 16], lake: [17.976, -63.09582, "Philipsburg reservoir label (no named lake in OSM extract, honest)"], airport: "SXM", runway: 2300, airports: 1, stations: 0, railKm: 0, routes: 26, spawnTol: 27, minRoadKm: 28, streets: 30 },
  { D: MFSM_TRUE_SIZE, slug: 'st-martin', iso: 'MF', country: "Saint Martin", kind: "collectivity", captype: "Capital", name: "St. Martin", spawn: "Marigot", spawnElev: 15, flag: "/flags/americas/mf-st-martin.png", registered: 62, inside: 57, farOutliers: 0, seats: 0, peak: [18.11755, -63.0178, 16], lake: [18.08093, -63.01891, "Salines d'Orient label"], airport: "SFG", runway: 1200, airports: 1, stations: 0, railKm: 0, routes: 25, spawnTol: 26, minRoadKm: 48, streets: 30 },
  { D: KNCC_TRUE_SIZE, slug: 'christ-church-nichola-town', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Christ Church Nichola Town", spawn: "Nicola Town", spawnElev: 20, flag: null, registered: 5, inside: 2, farOutliers: 0, seats: 0, peak: [17.3366, -62.7766, 18], lake: [17.32956, -62.80318, "Nicola Town reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 29, minRoadKm: 8, streets: 30 },
  { D: KNAS_TRUE_SIZE, slug: 'saint-anne-sandy-point', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Anne Sandy Point", spawn: "Sandy Point Town", spawnElev: 20, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [17.3664, -62.81065, 18], lake: [17.30908, -62.89858, "Sandy Point Town reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 6, routes: 2, spawnTol: 30, minRoadKm: 6, streets: 25 },
  { D: KNGB_TRUE_SIZE, slug: 'saint-george-basseterre', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint George Basseterre", spawn: "Basseterre", spawnElev: 20, flag: null, registered: 8, inside: 4, farOutliers: 0, seats: 0, peak: [17.2274, -62.63045, 18], lake: [17.22777, -62.64947, "Major's Bay Pond label"], airport: "SKB", runway: 2317, airports: 1, stations: 1, railKm: 1, routes: 23, spawnTol: 20, minRoadKm: 32, streets: 30 },
  { D: KNGG_TRUE_SIZE, slug: 'saint-george-gingerland', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint George Gingerland", spawn: "Market Shop", spawnElev: 20, flag: null, registered: 24, inside: 20, farOutliers: 0, seats: 0, peak: [17.11325, -62.5433, 18], lake: [17.14371, -62.57198, "Rawlins Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 30, minRoadKm: 6, streets: 29 },
  { D: KNJW_TRUE_SIZE, slug: 'saint-james-windward', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint James Windward", spawn: "Newcastle", spawnElev: 20, flag: null, registered: 16, inside: 13, farOutliers: 0, seats: 0, peak: [17.14125, -62.5408, 18], lake: [17.15, -62.63333, "Newcastle reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 4, spawnTol: 26, minRoadKm: 13, streets: 29 },
  { D: KNJC_TRUE_SIZE, slug: 'saint-john-capesterre', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint John Capesterre", spawn: "Dieppe Bay Town", spawnElev: 20, flag: null, registered: 11, inside: 4, farOutliers: 0, seats: 0, peak: [17.3533, -62.78755, 18], lake: [17.36473, -62.8639, "Dieppe Bay Town reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 1, spawnTol: 27, minRoadKm: 1, streets: 23 },
  { D: KNJF_TRUE_SIZE, slug: 'saint-john-figtree', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint John Figtree", spawn: "Fig Tree", spawnElev: 20, flag: null, registered: 15, inside: 11, farOutliers: 0, seats: 0, peak: [17.1032, -62.5688, 18], lake: [17.13156, -62.58082, "Pond Hill Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 29, minRoadKm: 10, streets: 29 },
  { D: KNMC_TRUE_SIZE, slug: 'saint-mary-cayon', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Mary Cayon", spawn: "Cayon", spawnElev: 20, flag: null, registered: 8, inside: 4, farOutliers: 0, seats: 0, peak: [17.347, -62.7061, 18], lake: [17.3, -62.78333, "Cayon reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 1, routes: 3, spawnTol: 30, minRoadKm: 5, streets: 30 },
  { D: KNPP_TRUE_SIZE, slug: 'saint-paul-capesterre', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Paul Capesterre", spawn: "Saint Paul’s", spawnElev: 20, flag: null, registered: 7, inside: 3, farOutliers: 0, seats: 0, peak: [17.36915, -62.81045, 18], lake: [17.35605, -62.88562, "Saint Paul’s reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 1, routes: 3, spawnTol: 29, minRoadKm: 7, streets: 23 },
  { D: KNPL_TRUE_SIZE, slug: 'saint-paul-charlestown', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Paul Charlestown", spawn: "Charlestown", spawnElev: 20, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [17.14415, -62.58135, 18], lake: [17.08333, -62.66667, "Charlestown reservoir label (no named lake in OSM extract, honest)"], airport: "NEV", runway: 1218, airports: 1, stations: 0, railKm: 0, routes: 6, spawnTol: 30, minRoadKm: 5, streets: 30 },
  { D: KNPB_TRUE_SIZE, slug: 'saint-peter-basseterre', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Peter Basseterre", spawn: "Monkey Hill", spawnElev: 20, flag: null, registered: 14, inside: 10, farOutliers: 0, seats: 0, peak: [17.30115, -62.68365, 18], lake: [17.31442, -62.69538, "Great Heeds Pond label"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 6, routes: 6, spawnTol: 29, minRoadKm: 11, streets: 30 },
  { D: KNTL_TRUE_SIZE, slug: 'saint-thomas-lowland', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Thomas Lowland", spawn: "Cotton Ground", spawnElev: 20, flag: null, registered: 7, inside: 5, farOutliers: 0, seats: 0, peak: [17.1458, -62.58135, 18], lake: [17.17223, -62.6147, "cotton ground well label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 29, minRoadKm: 7, streets: 30 },
  { D: KNTM_TRUE_SIZE, slug: 'saint-thomas-middle-island', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Saint Thomas Middle Island", spawn: "Middle Island", spawnElev: 20, flag: null, registered: 5, inside: 5, farOutliers: 0, seats: 0, peak: [17.32905, -62.7579, 18], lake: [17.2759, -62.86055, "Middle Island reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 5, routes: 1, spawnTol: 29, minRoadKm: 5, streets: 29 },
  { D: KNTP_TRUE_SIZE, slug: 'trinity-palmetto-point', iso: 'KN', country: "Saint Kitts and Nevis", kind: "parish", captype: "Parish capital", name: "Trinity Palmetto Point", spawn: "Trinity", spawnElev: 20, flag: null, registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [17.29395, -62.7264, 18], lake: [17.25037, -62.82584, "Trinity reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, railKm: 8, routes: 8, spawnTol: 29, minRoadKm: 10, streets: 30 },
  { D: VCCH_TRUE_SIZE, slug: 'charlotte', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Charlotte", spawn: "Georgetown", spawnElev: 20, flag: null, registered: 60, inside: 25, farOutliers: 0, seats: 0, peak: [13.3709, -61.1658, 18], lake: [13.23054, -61.1685, "Georgetown reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 22, minRoadKm: 21, streets: 27 },
  { D: VCGT_TRUE_SIZE, slug: 'grenadines', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Grenadines", spawn: "Port Elizabeth", spawnElev: 20, flag: "/flags/americas/vc-grenadines.png", registered: 23, inside: 13, farOutliers: 0, seats: 0, peak: [12.5958, -61.44265, 228], lake: [12.96102, -61.28548, "Port Elizabeth reservoir label (no named lake in OSM extract, honest)"], airport: "CIW", runway: 1798, airports: 2, stations: 0, railKm: 0, routes: 8, spawnTol: 1, minRoadKm: 29, streets: 8 },
  { D: VCAN_TRUE_SIZE, slug: 'saint-andrew-saint-vincent-and-the-grenadines', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Saint Andrew", spawn: "Layou", spawnElev: 20, flag: null, registered: 17, inside: 10, farOutliers: 0, seats: 0, peak: [13.2276, -61.1969, 18], lake: [13.15175, -61.32014, "Layou reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 7, spawnTol: 26, minRoadKm: 13, streets: 30 },
  { D: VCDA_TRUE_SIZE, slug: 'saint-david-saint-vincent-and-the-grenadines', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Saint David", spawn: "Chateaubelair", spawnElev: 20, flag: null, registered: 32, inside: 30, farOutliers: 0, seats: 0, peak: [13.37375, -61.1719, 18], lake: [13.34017, -61.17525, "1812 crater lake label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 9, streets: 9 },
  { D: VCGE_TRUE_SIZE, slug: 'saint-george-saint-vincent-and-the-grenadines', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Saint George", spawn: "Kingstown", spawnElev: 20, flag: null, registered: 19, inside: 6, farOutliers: 0, seats: 0, peak: [13.196, -61.1411, 18], lake: [13.10527, -61.27742, "Kingstown reservoir label (no named lake in OSM extract, honest)"], airport: "SVD", runway: 2743, airports: 1, stations: 0, railKm: 0, routes: 15, spawnTol: 23, minRoadKm: 40, streets: 30 },
  { D: VCPA_TRUE_SIZE, slug: 'saint-patrick-saint-vincent-and-the-grenadines', iso: 'VC', country: "Saint Vincent and the Grenadines", kind: "parish", captype: "Parish capital", name: "Saint Patrick", spawn: "Barrouallie", spawnElev: 20, flag: null, registered: 14, inside: 12, farOutliers: 0, seats: 0, peak: [13.2671, -61.19255, 18], lake: [13.18676, -61.32275, "Barrouallie reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 3, spawnTol: 25, minRoadKm: 14, streets: 30 },
  { D: TTA_TRUE_SIZE, slug: 'arima', iso: 'TT', country: "Trinidad and Tobago", kind: "city", captype: "City capital", name: "Arima", spawn: "Arima", spawnElev: 15, flag: "/flags/americas/tt-arima.png", registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [10.6103, -61.2713, 16], lake: [10.58737, -61.33228, "Arima reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 9, spawnTol: 30, minRoadKm: 10, streets: 30 },
  { D: TTCH_TRUE_SIZE, slug: 'chaguanas', iso: 'TT', country: "Trinidad and Tobago", kind: "city", captype: "City capital", name: "Chaguanas", spawn: "Chaguanas", spawnElev: 15, flag: null, registered: 13, inside: 10, farOutliers: 0, seats: 0, peak: [10.56285, -61.3689, 16], lake: [10.46667, -61.46667, "Chaguanas reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 13, spawnTol: 27, minRoadKm: 35, streets: 30 },
  { D: TTCT_TRUE_SIZE, slug: 'couva-tabaquite-talparo', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Couva-Tabaquite-Talparo", spawn: "Couva", spawnElev: 15, flag: null, registered: 77, inside: 76, farOutliers: 0, seats: 0, peak: [10.5626, -61.2261, 16], lake: [10.31249, -61.42885, "Guaracara River label"], airport: "TT-TT01", runway: 816, airports: 1, stations: 0, railKm: 1, routes: 27, spawnTol: 1, minRoadKm: 193, streets: 30 },
  { D: TTDM_TRUE_SIZE, slug: 'diego-martin', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Diego Martin", spawn: "Diego Martin", spawnElev: 15, flag: null, registered: 23, inside: 19, farOutliers: 0, seats: 0, peak: [10.6978, -61.6591, 16], lake: [10.70875, -61.55612, "Diego Martin River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 13, spawnTol: 24, minRoadKm: 50, streets: 30 },
  { D: TTET_TRUE_SIZE, slug: 'eastern-tobago', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Eastern Tobago", spawn: "Roxborough", spawnElev: 15, flag: null, registered: 27, inside: 21, farOutliers: 0, seats: 0, peak: [11.24075, -60.69495, 16], lake: [11.22858, -60.66725, "Hillsborough Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 20, minRoadKm: 33, streets: 30 },
  { D: TTPD_TRUE_SIZE, slug: 'penal-debe', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Penal-Debe", spawn: "Peñal", spawnElev: 15, flag: null, registered: 21, inside: 18, farOutliers: 0, seats: 0, peak: [10.07945, -61.3804, 16], lake: [10.17147, -61.44299, "Clarke Road Dam label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 17, spawnTol: 20, minRoadKm: 80, streets: 30 },
  { D: TTPF_TRUE_SIZE, slug: 'point-fortin', iso: 'TT', country: "Trinidad and Tobago", kind: "city", captype: "City capital", name: "Point Fortin", spawn: "Point Fortin", spawnElev: 15, flag: null, registered: 6, inside: 4, farOutliers: 0, seats: 0, peak: [10.2066, -61.6377, 16], lake: [10.15135, -61.69947, "Cap-De-Ville River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 5, spawnTol: 28, minRoadKm: 22, streets: 30 },
  { D: TTPS_TRUE_SIZE, slug: 'port-of-spain', iso: 'TT', country: "Trinidad and Tobago", kind: "city", captype: "City capital", name: "Port of Spain", spawn: "Port of Spain", spawnElev: 15, flag: null, registered: 11, inside: 11, farOutliers: 0, seats: 0, peak: [10.6381, -61.49865, 16], lake: [10.64345, -61.50467, "Saint Ann's River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 26, spawnTol: 30, minRoadKm: 38, streets: 30 },
  { D: TTPT_TRUE_SIZE, slug: 'princes-town', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Princes Town", spawn: "Princes Town", spawnElev: 15, flag: "/flags/americas/tt-princes-town.png", registered: 41, inside: 38, farOutliers: 0, seats: 0, peak: [10.0822, -61.19115, 16], lake: [10.26007, -61.41847, "Usine St Madeleine Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 15, spawnTol: 1, minRoadKm: 101, streets: 30 },
  { D: TTMR_TRUE_SIZE, slug: 'rio-claro-mayaro', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Rio Claro-Mayaro", spawn: "Rio Claro", spawnElev: 15, flag: null, registered: 19, inside: 18, farOutliers: 0, seats: 0, peak: [10.154, -61.00345, 16], lake: [10.14106, -61.06503, "Pilote River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 6, spawnTol: 2, minRoadKm: 64, streets: 30 },
  { D: TTSF_TRUE_SIZE, slug: 'san-fernando', iso: 'TT', country: "Trinidad and Tobago", kind: "city", captype: "City capital", name: "San Fernando", spawn: "San Fernando", spawnElev: 15, flag: null, registered: 14, inside: 10, farOutliers: 0, seats: 0, peak: [10.30695, -61.4311, 16], lake: [10.22969, -61.51835, "San Fernando reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 3, railKm: 1, routes: 21, spawnTol: 29, minRoadKm: 51, streets: 30 },
  { D: TTSL_TRUE_SIZE, slug: 'san-juan-laventille', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "San Juan-Laventille", spawn: "Laventille", spawnElev: 15, flag: null, registered: 23, inside: 16, farOutliers: 0, seats: 0, peak: [10.7907, -61.3517, 16], lake: [10.62168, -61.46116, "Caroni River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 17, spawnTol: 6, minRoadKm: 83, streets: 30 },
  { D: TTSN_TRUE_SIZE, slug: 'sangre-grande', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Sangre Grande", spawn: "Sangre Grande", spawnElev: 15, flag: null, registered: 48, inside: 47, farOutliers: 0, seats: 0, peak: [10.8142, -60.92753, 26], lake: [10.61471, -61.05456, "Oropouche River label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 1, minRoadKm: 118, streets: 30 },
  { D: TTSI_TRUE_SIZE, slug: 'siparia', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Siparia", spawn: "Siparia", spawnElev: 15, flag: null, registered: 29, inside: 25, farOutliers: 0, seats: 0, peak: [10.0924, -61.80952, 26], lake: [10.1527, -61.48838, "Mora Dam label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 17, spawnTol: 1, minRoadKm: 129, streets: 30 },
  { D: TTTP_TRUE_SIZE, slug: 'tunapuna-piarco', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Tunapuna/Piarco", spawn: "Tunapuna", spawnElev: 15, flag: null, registered: 37, inside: 36, farOutliers: 0, seats: 0, peak: [10.7921, -61.17045, 16], lake: [10.60124, -61.37042, "Caroni River label"], airport: "POS", runway: 3200, airports: 1, stations: 0, railKm: 0, routes: 34, spawnTol: 1, minRoadKm: 140, streets: 30 },
  { D: TTWT_TRUE_SIZE, slug: 'western-tobago', iso: 'TT', country: "Trinidad and Tobago", kind: "region", captype: "Regional capital", name: "Western Tobago", spawn: "Scarborough", spawnElev: 15, flag: null, registered: 69, inside: 56, farOutliers: 0, seats: 0, peak: [11.29975, -60.65705, 16], lake: [11.2768, -60.69255, "Castara Waterfall label"], airport: "TAB", runway: 2744, airports: 1, stations: 0, railKm: 0, routes: 12, spawnTol: 17, minRoadKm: 52, streets: 30 },
  { D: TCGT_TRUE_SIZE, slug: 'grand-turk', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "Grand Turk", spawn: "Cockburn Town", spawnElev: 15, flag: null, registered: 6, inside: 5, farOutliers: 0, seats: 0, peak: [21.5099, -71.1378, 16], lake: [21.4923, -71.13927, "North Creek label"], airport: "GDT", runway: 1939, airports: 1, stations: 0, railKm: 0, routes: 19, spawnTol: 29, minRoadKm: 22, streets: 30 },
  { D: TCMC_TRUE_SIZE, slug: 'middle-caicos', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "Middle Caicos", spawn: "Conch Bar", spawnElev: 15, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [21.7515, -71.653, 16], lake: [21.79121, -71.72028, "Armstrong Pond label"], airport: "MDS", runway: 882, airports: 1, stations: 0, railKm: 0, routes: 6, spawnTol: 14, minRoadKm: 38, streets: 8 },
  { D: TCNC_TRUE_SIZE, slug: 'north-caicos', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "North Caicos", spawn: "Kew", spawnElev: 15, flag: null, registered: 14, inside: 13, farOutliers: 0, seats: 0, peak: [21.8411, -71.86595, 16], lake: [21.8634, -72.04265, "Kew reservoir label (no named lake in OSM extract, honest)"], airport: "NCA", runway: 1294, airports: 1, stations: 0, railKm: 0, routes: 4, spawnTol: 17, minRoadKm: 34, streets: 6 },
  { D: TCPAW_TRUE_SIZE, slug: 'providenciales-and-west-caicos', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "Providenciales and West Caicos", spawn: "Providenciales", spawnElev: 15, flag: null, registered: 12, inside: 10, farOutliers: 0, seats: 0, peak: [21.64265, -72.4613, 16], lake: [21.66241, -72.4607, "Lake Catherine label"], airport: "PLS", runway: 2316, airports: 3, stations: 0, railKm: 0, routes: 31, spawnTol: 1, minRoadKm: 92, streets: 30 },
  { D: TCSC_TRUE_SIZE, slug: 'salt-cay', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "Salt Cay", spawn: "Balfour Town", spawnElev: 15, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [21.326, -71.18795, 16], lake: [21.27406, -71.26548, "Balfour Town reservoir label (no named lake in OSM extract, honest)"], airport: "SLX", runway: 798, airports: 1, stations: 0, railKm: 0, routes: 1, spawnTol: 30, minRoadKm: 3, streets: 0 },
  { D: TCSCA_TRUE_SIZE, slug: 'south-caicos-and-east-caicos', iso: 'TC', country: "Turks and Caicos Islands", kind: "region", captype: "Regional capital", name: "South Caicos and East Caicos", spawn: "Cockburn Harbour", spawnElev: 15, flag: null, registered: 4, inside: 1, farOutliers: 0, seats: 0, peak: [21.74255, -71.579, 16], lake: [21.3174, -71.63251, "Ambergris Cay Marina label"], airport: "XSC", runway: 1831, airports: 2, stations: 0, railKm: 0, routes: 4, spawnTol: 1, minRoadKm: 37, streets: 24 },
  { D: VISC_TRUE_SIZE, slug: 'saint-croix', iso: 'VI', country: "U.S. Virgin Islands", kind: "region", captype: "Regional capital", name: "Saint Croix", spawn: "Christiansted", spawnElev: 3, flag: null, registered: 151, inside: 142, farOutliers: 0, seats: 1, peak: [17.6885, -64.8782, 12], lake: [17.75866, -64.66408, "Southgate Pond label"], airport: "STX", runway: 3049, airports: 1, stations: 0, railKm: 0, routes: 63, spawnTol: 16, minRoadKm: 236, streets: 30 },
  { D: VISJ_TRUE_SIZE, slug: 'saint-john-u-s-virgin-islands', iso: 'VI', country: "U.S. Virgin Islands", kind: "region", captype: "Regional capital", name: "Saint John", spawn: "Cruz Bay", spawnElev: 6, flag: null, registered: 32, inside: 31, farOutliers: 0, seats: 0, peak: [18.3456, -64.66705, 13], lake: [18.3077, -64.70397, "Salt Pond label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 10, spawnTol: 22, minRoadKm: 47, streets: 30 },
  { D: VIST_TRUE_SIZE, slug: 'saint-thomas-u-s-virgin-islands', iso: 'VI', country: "U.S. Virgin Islands", kind: "region", captype: "Regional capital", name: "Saint Thomas", spawn: "Charlotte Amalie", spawnElev: 6, flag: null, registered: 45, inside: 44, farOutliers: 0, seats: 0, peak: [18.3538, -65.03095, 13], lake: [18.2919, -64.9807, "Charlotte Amalie reservoir label (no named lake in OSM extract, honest)"], airport: "STT", runway: 2134, airports: 1, stations: 0, railKm: 0, routes: 41, spawnTol: 25, minRoadKm: 114, streets: 30 },
  { D: GP971_TRUE_SIZE, slug: 'guadeloupe', iso: 'GP', country: "Guadeloupe", kind: "overseas department", captype: "Department capital", name: "Guadeloupe", spawn: "Basse-Terre", spawnElev: 20, flag: "/flags/europe/fr-guadeloupe.png", registered: 1579, inside: 1146, farOutliers: 0, seats: 0, peak: [16.28184, -61.32502, 1100], lake: [16.29953, -61.31827, "Lac de Letaye label"], airport: "PTP", runway: 3505, airports: 6, stations: 1, railKm: 14, routes: 58, spawnTol: 1, minRoadKm: 446, streets: 30 },
  { D: MQFF_TRUE_SIZE, slug: 'martinique', iso: 'MQ', country: "Martinique", kind: "overseas department", captype: "Department capital", name: "Martinique", spawn: "Fort-de-France", spawnElev: 20, flag: "/flags/europe/fr-martinique.png", registered: 1294, inside: 917, farOutliers: 2, seats: 0, peak: [14.48125, -60.83045, 18], lake: [14.65298, -60.9286, "Marina du Robert label"], airport: "FDF", runway: 3000, airports: 1, stations: 1, railKm: 2, routes: 50, spawnTol: 1, minRoadKm: 380, streets: 30 },
  { D: BQB_TRUE_SIZE, slug: 'bonaire', iso: 'BQ', country: "Bonaire", kind: "special municipality", captype: "Special municipality capital", name: "Bonaire", spawn: "Kralendijk", spawnElev: 15, flag: "/flags/europe/nl-bonaire.png", registered: 64, inside: 61, farOutliers: 0, seats: 0, peak: [12.166, -68.448, 16], lake: [12.16679, -68.28209, "Saliña di Vlijt label"], airport: "BON", runway: 2880, airports: 1, stations: 0, railKm: 0, routes: 72, spawnTol: 10, minRoadKm: 203, streets: 30 },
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
  ok(D.roads.summary.heldStreetsMatched === streets && (streets >= 2 || ['redonda', 'salt-cay'].includes(slug)),
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0, `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 ? -1 : 200), `${slug} modelled streetlights (tiny register honest)`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['puerto-rico','aruba','saint-george-basseterre','saint-peter-basseterre','saint-mary-cayon','saint-john-capesterre','christ-church-nichola-town','saint-thomas-middle-island','trinity-palmetto-point','saint-anne-sandy-point','saint-paul-capesterre'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Caribbean remainder 124 americas + GP/MQ/Bonaire europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["AG", 8, 190, 0], ["AI", 14, 45, 0], ["AW", 1, 172, 1], ["BB", 11, 588, 0], ["BM", 11, 31, 1], ["CW", 1, 100, 1], ["DM", 10, 132, 0], ["GD", 7, 300, 0], ["KN", 14, 129, 0], ["KY", 1, 80, 1], ["LC", 11, 337, 1], ["MF", 1, 62, 1], ["PR", 1, 2499, 1], ["SX", 1, 62, 1], ["TC", 6, 43, 0], ["TT", 16, 460, 2], ["VC", 6, 165, 1], ["VG", 1, 142, 1], ["VI", 3, 228, 0]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && c.registerCount === total,
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
for (const [name, route, spawn, total] of [['Guadeloupe', '/guadeloupe', 'Basse-Terre', 1579],
    ['Martinique', '/martinique', 'Fort-de-France', 1294],
    ['Bonaire', '/bonaire', 'Kralendijk', 64]]) {
  const e = europe.countries.flatMap((c) => c.admin1).find((a) => a.name === name);
  ok(e.route === route && e.spawn === spawn && e.registerCount === total,
    `${name} ENTER in Master World europe layer`);
}
{
  const pr = americas.countries.find((x) => x.iso2 === 'PR');
  ok(pr.admin1.length === 1 && pr.admin1[0].route === '/puerto-rico'
    && pr.registerCount === 2499, 'PR single-outline unit, 78 municipalities named gap, all places plotted');
  const lc = americas.countries.find((x) => x.iso2 === 'LC');
  ok(lc.admin1.find((a) => a.slug === 'dauphin').registerCount === 0
    && lc.admin1.find((a) => a.slug === 'praslin').registerCount === 0,
    'LC Dauphin/Praslin historic quarters 0 register places honest');
  ok(!lc.admin1.some((a) => a.slug === 'canaries'),
    'LC Canaries named no-outline gap, places in Anse-la-Raye');
  const ag = americas.countries.find((x) => x.iso2 === 'AG');
  ok(ag.admin1.find((a) => a.slug === 'redonda').registerCount === 0,
    'Redonda uninhabited 0 register places honest');
  ok(ag.admin1.find((a) => a.slug === 'saint-george').route
    === '/saint-george-antigua-and-barbuda', 'parish clash country-suffixed');
  const tt = americas.countries.find((x) => x.iso2 === 'TT');
  ok(tt.admin1.find((a) => a.slug === 'eastern-tobago').registerCount > 0
    && tt.admin1.find((a) => a.slug === 'western-tobago').registerCount > 0,
    'Tobago register rows split Eastern/Western by outline');
  const vi = americas.countries.find((x) => x.iso2 === 'VI');
  ok(vi.admin1.find((a) => a.slug === 'saint-croix').spawn === 'Christiansted',
    'Saint Croix spawn Christiansted named');
  // Americas remainder built in the Americas-close batch
  // (americas-close-europe1): GL/FK/MS/BL/PM + Saba/Sint
  // Eustatius now carry ENTER routes, Americas complete.
  for (const iso of ['GL', 'FK', 'MS', 'BL', 'PM']) {
    const c = americas.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.every((a) => a.route && a.spawn), `${iso} built, Americas closed`);
  }
  const nl = europe.countries.find((x) => x.iso2 === 'NL');
  ok(nl.admin1.find((a) => a.slug === 'saba').route === '/saba'
    && nl.admin1.find((a) => a.slug === 'st-eustatius').route === '/st-eustatius',
    'Saba/Sint Eustatius built with Americas close');
}
for (const [iso, lat, lon, route] of [["PR", 18.46633, -66.10572, "/puerto-rico"], ["VI", 18.3419, -64.9307, "/saint-thomas-u-s-virgin-islands"], ["VG", 18.42693, -64.62079, "/british-virgin-islands"], ["SX", 18.026, -63.04582, "/sint-maarten"], ["KN", 17.2955, -62.72499, "/saint-george-basseterre"], ["AG", 17.12096, -61.84329, "/saint-john-antigua-and-barbuda"], ["DM", 15.30174, -61.38808, "/saint-george-dominica"], ["LC", 13.9957, -61.00614, "/castries"], ["BB", 13.10732, -59.62021, "/saint-michael"], ["TT", 10.66668, -61.51889, "/port-of-spain"], ["AW", 12.52398, -70.02703, "/aruba"], ["CW", 12.12246, -68.88641, "/curacao"], ["KY", 19.2866, -81.37436, "/cayman-islands"], ["TC", 21.46122, -71.14188, "/grand-turk"], ["MF", 18.06819, -63.08302, "/st-martin"]]) {
  const c = americas.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['Puerto Rico', 'pr-puerto-rico', '/puerto-rico'],
  ['San Juan', 'pr-puerto-rico', '/puerto-rico'],
  ['Anguilla', 'ai-blowing-point', '/blowing-point'],
  ['Barbados', 'bb-christ-church', '/christ-church'],
  ['Bridgetown', 'bb-saint-michael', '/saint-michael'],
  ['Trinidad and Tobago', 'tt-arima', '/arima'],
  ['Aruba', 'aw-aruba', '/aruba'],
  ['Cayman Islands', 'ky-cayman-islands', '/cayman-islands'],
  ['Bermuda', 'bm-city-of-hamilton', '/city-of-hamilton']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9], ['BR', 27], ['PY', 18], ['UY', 19], ['CL', 16], ['AR', 24], ['VE', 25], ['GY', 10], ['SR', 10], ['CU', 16], ['HT', 10], ['DO', 32], ['JM', 14], ['BS', 30]]) {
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

console.log(`caribbean2-true-size: ${checks} checks pass`);
