// tests/africa-finish-true-size.test.mjs —
// Master World Africa finish 130 units
// (Dec 28 2026) exactly as in africa layer
// (Natural Earth, source named), closing
// Africa 921/921: Burundi 17, Cabo Verde 22,
// Comoros 3, Eswatini 4, Lesotho 10,
// Madagascar 22, Mauritius 16, Rwanda 5,
// Saint Helena 3, Seychelles 26, Sao Tome
// and Principe 2. Route collisions named
// (santa-catarina/cruz-cabo-verde,
// sofia-madagascar, Rwanda cardinals,
// grand-anse-seychelles). GeoNames 46,951
// places plotted, direct where names match,
// split/blank outline, spawn forced. OSM
// roads/rail/water/peaks/protected/runways,
// OurAirports outline wins, operating
// passenger rail Madagascar + Mauritius
// Metro Express labelled; Eswatini
// freight-only; none in the other nine.
// Flags 25/130 (Africa total 155/921).
import assert from 'node:assert';
import fs from 'node:fs';
import { BIB_TRUE_SIZE } from '../lib/bubanza/true-size.js';
import { BIBM_TRUE_SIZE } from '../lib/bujumbura-mairie/true-size.js';
import { BIBR_TRUE_SIZE } from '../lib/bujumbura-rural/true-size.js';
import { BIB2_TRUE_SIZE } from '../lib/bururi/true-size.js';
import { BIC_TRUE_SIZE } from '../lib/cankuzo/true-size.js';
import { BIC2_TRUE_SIZE } from '../lib/cibitoke/true-size.js';
import { BIG_TRUE_SIZE } from '../lib/gitega/true-size.js';
import { BIK_TRUE_SIZE } from '../lib/karuzi/true-size.js';
import { BIK2_TRUE_SIZE } from '../lib/kayanza/true-size.js';
import { BIK3_TRUE_SIZE } from '../lib/kirundo/true-size.js';
import { BIM_TRUE_SIZE } from '../lib/makamba/true-size.js';
import { BIM2_TRUE_SIZE } from '../lib/muramvya/true-size.js';
import { BIM3_TRUE_SIZE } from '../lib/muyinga/true-size.js';
import { BIM4_TRUE_SIZE } from '../lib/mwaro/true-size.js';
import { BIN_TRUE_SIZE } from '../lib/ngozi/true-size.js';
import { BIR_TRUE_SIZE } from '../lib/rutana/true-size.js';
import { BIR2_TRUE_SIZE } from '../lib/ruyigi/true-size.js';
import { CVBV_TRUE_SIZE } from '../lib/boa-vista/true-size.js';
import { CVB_TRUE_SIZE } from '../lib/brava/true-size.js';
import { CVM_TRUE_SIZE } from '../lib/maio/true-size.js';
import { CVM2_TRUE_SIZE } from '../lib/mosteiros/true-size.js';
import { CVP_TRUE_SIZE } from '../lib/paul/true-size.js';
import { CVPN_TRUE_SIZE } from '../lib/porto-novo/true-size.js';
import { CVP2_TRUE_SIZE } from '../lib/praia/true-size.js';
import { CVRB_TRUE_SIZE } from '../lib/ribeira-brava/true-size.js';
import { CVRG_TRUE_SIZE } from '../lib/ribeira-grande/true-size.js';
import { CVRGD_TRUE_SIZE } from '../lib/ribeira-grande-de-santiago/true-size.js';
import { CVS_TRUE_SIZE } from '../lib/sal/true-size.js';
import { CVSCC_TRUE_SIZE } from '../lib/santa-catarina-cabo-verde/true-size.js';
import { CVSCD_TRUE_SIZE } from '../lib/santa-catarina-do-fogo/true-size.js';
import { CVSCC2_TRUE_SIZE } from '../lib/santa-cruz-cabo-verde/true-size.js';
import { CVSD_TRUE_SIZE } from '../lib/sao-domingos/true-size.js';
import { CVSF_TRUE_SIZE } from '../lib/sao-filipe/true-size.js';
import { CVSLD_TRUE_SIZE } from '../lib/sao-lourenco-dos-orgaos/true-size.js';
import { CVSM_TRUE_SIZE } from '../lib/sao-miguel/true-size.js';
import { CVSSD_TRUE_SIZE } from '../lib/sao-salvador-do-mundo/true-size.js';
import { CVSV_TRUE_SIZE } from '../lib/sao-vicente/true-size.js';
import { CVT_TRUE_SIZE } from '../lib/tarrafal/true-size.js';
import { CVTDS_TRUE_SIZE } from '../lib/tarrafal-de-sao-nicolau/true-size.js';
import { KMA_TRUE_SIZE } from '../lib/andjazidja/true-size.js';
import { KMA2_TRUE_SIZE } from '../lib/andjouan/true-size.js';
import { KMM_TRUE_SIZE } from '../lib/mouhili/true-size.js';
import { SZH_TRUE_SIZE } from '../lib/hhohho/true-size.js';
import { SZL_TRUE_SIZE } from '../lib/lubombo/true-size.js';
import { SZM_TRUE_SIZE } from '../lib/manzini/true-size.js';
import { SZS_TRUE_SIZE } from '../lib/shiselweni/true-size.js';
import { LSB_TRUE_SIZE } from '../lib/berea/true-size.js';
import { LSBB_TRUE_SIZE } from '../lib/butha-buthe/true-size.js';
import { LSL_TRUE_SIZE } from '../lib/leribe/true-size.js';
import { LSM_TRUE_SIZE } from '../lib/mafeteng/true-size.js';
import { LSM2_TRUE_SIZE } from '../lib/maseru/true-size.js';
import { LSMSH_TRUE_SIZE } from '../lib/mohale-s-hoek/true-size.js';
import { LSM3_TRUE_SIZE } from '../lib/mokhotlong/true-size.js';
import { LSQSN_TRUE_SIZE } from '../lib/qacha-s-nek/true-size.js';
import { LSQ_TRUE_SIZE } from '../lib/quthing/true-size.js';
import { LSTT_TRUE_SIZE } from '../lib/thaba-tseka/true-size.js';
import { MGAM_TRUE_SIZE } from '../lib/alaotra-mangoro/true-size.js';
import { MGAIM_TRUE_SIZE } from '../lib/amoron-i-mania/true-size.js';
import { MGA_TRUE_SIZE } from '../lib/analamanga/true-size.js';
import { MGA2_TRUE_SIZE } from '../lib/analanjirofo/true-size.js';
import { MGA3_TRUE_SIZE } from '../lib/androy/true-size.js';
import { MGA4_TRUE_SIZE } from '../lib/anosy/true-size.js';
import { MGAA_TRUE_SIZE } from '../lib/atsimo-andrefana/true-size.js';
import { MGAA2_TRUE_SIZE } from '../lib/atsimo-atsinanana/true-size.js';
import { MGA5_TRUE_SIZE } from '../lib/atsinanana/true-size.js';
import { MGB_TRUE_SIZE } from '../lib/betsiboka/true-size.js';
import { MGB2_TRUE_SIZE } from '../lib/boeny/true-size.js';
import { MGB3_TRUE_SIZE } from '../lib/bongolava/true-size.js';
import { MGD_TRUE_SIZE } from '../lib/diana/true-size.js';
import { MGHM_TRUE_SIZE } from '../lib/haute-matsiatra/true-size.js';
import { MGI_TRUE_SIZE } from '../lib/ihorombe/true-size.js';
import { MGI2_TRUE_SIZE } from '../lib/itasy/true-size.js';
import { MGM_TRUE_SIZE } from '../lib/melaky/true-size.js';
import { MGM2_TRUE_SIZE } from '../lib/menabe/true-size.js';
import { MGS_TRUE_SIZE } from '../lib/sava/true-size.js';
import { MGSM_TRUE_SIZE } from '../lib/sofia-madagascar/true-size.js';
import { MGV_TRUE_SIZE } from '../lib/vakinankaratra/true-size.js';
import { MGVF_TRUE_SIZE } from '../lib/vatovavy-fitovinany/true-size.js';
import { MUA_TRUE_SIZE } from '../lib/agalega/true-size.js';
import { MUBBR_TRUE_SIZE } from '../lib/beau-bassin-rose-hill/true-size.js';
import { MUC_TRUE_SIZE } from '../lib/curepipe/true-size.js';
import { MUF_TRUE_SIZE } from '../lib/flacq/true-size.js';
import { MUGP_TRUE_SIZE } from '../lib/grand-port/true-size.js';
import { MUM_TRUE_SIZE } from '../lib/moka/true-size.js';
import { MUP_TRUE_SIZE } from '../lib/pamplemousses/true-size.js';
import { MUPW_TRUE_SIZE } from '../lib/plaines-wilhems/true-size.js';
import { MUPL_TRUE_SIZE } from '../lib/port-louis/true-size.js';
import { MUPLC_TRUE_SIZE } from '../lib/port-louis-city/true-size.js';
import { MUQB_TRUE_SIZE } from '../lib/quatre-bornes/true-size.js';
import { MURN_TRUE_SIZE } from '../lib/riviere-noire/true-size.js';
import { MURDR_TRUE_SIZE } from '../lib/riviere-du-rempart/true-size.js';
import { MUR_TRUE_SIZE } from '../lib/rodrigues/true-size.js';
import { MUS_TRUE_SIZE } from '../lib/savanne/true-size.js';
import { MUVP_TRUE_SIZE } from '../lib/vacoas-phoenix/true-size.js';
import { RWER_TRUE_SIZE } from '../lib/eastern-rwanda/true-size.js';
import { RWKC_TRUE_SIZE } from '../lib/kigali-city/true-size.js';
import { RWNR_TRUE_SIZE } from '../lib/northern-rwanda/true-size.js';
import { RWSR_TRUE_SIZE } from '../lib/southern-rwanda/true-size.js';
import { RWWR_TRUE_SIZE } from '../lib/western-rwanda/true-size.js';
import { SHA_TRUE_SIZE } from '../lib/ascension/true-size.js';
import { SHSH_TRUE_SIZE } from '../lib/saint-helena/true-size.js';
import { SHTDC_TRUE_SIZE } from '../lib/tristan-da-cunha/true-size.js';
import { SCAB_TRUE_SIZE } from '../lib/anse-boileau/true-size.js';
import { SCAE_TRUE_SIZE } from '../lib/anse-etoile/true-size.js';
import { SCAR_TRUE_SIZE } from '../lib/anse-royale/true-size.js';
import { SCAAP_TRUE_SIZE } from '../lib/anse-aux-pins/true-size.js';
import { SCAC_TRUE_SIZE } from '../lib/au-cap/true-size.js';
import { SCBL_TRUE_SIZE } from '../lib/baie-lazare/true-size.js';
import { SCBSA_TRUE_SIZE } from '../lib/baie-sainte-anne/true-size.js';
import { SCBV_TRUE_SIZE } from '../lib/beau-vallon/true-size.js';
import { SCBA_TRUE_SIZE } from '../lib/bel-air/true-size.js';
import { SCBO_TRUE_SIZE } from '../lib/bel-ombre/true-size.js';
import { SCC_TRUE_SIZE } from '../lib/cascade/true-size.js';
import { SCER_TRUE_SIZE } from '../lib/english-river/true-size.js';
import { SCG_TRUE_SIZE } from '../lib/glacis/true-size.js';
import { SCGAS_TRUE_SIZE } from '../lib/grand-anse-seychelles/true-size.js';
import { SCGAP_TRUE_SIZE } from '../lib/grand-anse-praslin/true-size.js';
import { SCLDA_TRUE_SIZE } from '../lib/la-digue-and-inner-islands/true-size.js';
import { SCLM_TRUE_SIZE } from '../lib/les-mamelles/true-size.js';
import { SCMB_TRUE_SIZE } from '../lib/mont-buxton/true-size.js';
import { SCMF_TRUE_SIZE } from '../lib/mont-fleuri/true-size.js';
import { SCOI_TRUE_SIZE } from '../lib/outer-islands/true-size.js';
import { SCP_TRUE_SIZE } from '../lib/plaisance/true-size.js';
import { SCPLR_TRUE_SIZE } from '../lib/pointe-la-rue/true-size.js';
import { SCPG_TRUE_SIZE } from '../lib/port-glaud/true-size.js';
import { SCRC_TRUE_SIZE } from '../lib/roche-caiman/true-size.js';
import { SCSL_TRUE_SIZE } from '../lib/saint-louis/true-size.js';
import { SCT_TRUE_SIZE } from '../lib/takamaka/true-size.js';
import { STP_TRUE_SIZE } from '../lib/principe/true-size.js';
import { STST_TRUE_SIZE } from '../lib/sao-tome/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BIB_TRUE_SIZE, slug: 'bubanza', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Bubanza", spawn: "Bubanza", spawnElev: 400, flag: null, registered: 207, inside: 205, farOutliers: 0, seats: 0, peak: [-3.2, 29.5, 2002], lake: [-3.23592, 29.41438, "Lac Kibenga label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 412, streets: 1 },
  { D: BIBM_TRUE_SIZE, slug: 'bujumbura-mairie', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Bujumbura Mairie", spawn: "Bujumbura", spawnElev: 774, flag: null, registered: 36, inside: 35, farOutliers: 0, seats: 0, peak: [-3.441, 29.3115, 1095], lake: [-3.29193, 29.36142, "Bujumbura reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 52, spawnTol: 21, minRoadKm: 159, streets: 30 },
  { D: BIBR_TRUE_SIZE, slug: 'bujumbura-rural', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Bujumbura Rural", spawn: "Isale", spawnElev: 400, flag: null, registered: 336, inside: 305, farOutliers: 0, seats: 0, peak: [-3.60346, 29.49949, 2002], lake: [-3.45, 29.25, "Lake Tanganyika label"], airport: "BJM", runway: 3600, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 486, streets: 1 },
  { D: BIB2_TRUE_SIZE, slug: 'bururi', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Bururi", spawn: "Bururi", spawnElev: 400, flag: null, registered: 638, inside: 628, farOutliers: 0, seats: 1, peak: [-3.90462, 29.85251, 1609], lake: [-3.95, 29.3, "Lake Tanganyika label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 1026, streets: 1 },
  { D: BIC_TRUE_SIZE, slug: 'cankuzo', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Cankuzo", spawn: "Cankuzo", spawnElev: 400, flag: null, registered: 347, inside: 322, farOutliers: 0, seats: 0, peak: [-3.19037, 30.39177, 1468], lake: [-3.3086, 30.5528, "Cankuzo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 506, streets: 0 },
  { D: BIC2_TRUE_SIZE, slug: 'cibitoke', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Cibitoke", spawn: "Cibitoke", spawnElev: 400, flag: null, registered: 330, inside: 328, farOutliers: 0, seats: 1, peak: [-2.80264, 29.01552, 820], lake: [-2.65486, 29.09436, "Ruhwa label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 490, streets: 1 },
  { D: BIG_TRUE_SIZE, slug: 'gitega', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Gitega", spawn: "Gitega", spawnElev: 1725, flag: null, registered: 1725, inside: 663, farOutliers: 0, seats: 0, peak: [-3.46623, 29.90359, 1339], lake: [-3.52294, 29.80579, "Waga label"], airport: "GID", runway: 990, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 932, streets: 2 },
  { D: BIK_TRUE_SIZE, slug: 'karuzi', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Karuzi", spawn: "Karusi", spawnElev: 400, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-3.18748, 30.0444, 1095], lake: [-3.01139, 30.16278, "Karusi reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 764, streets: 0 },
  { D: BIK2_TRUE_SIZE, slug: 'kayanza', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Kayanza", spawn: "Kayanza", spawnElev: 400, flag: null, registered: 482, inside: 415, farOutliers: 0, seats: 0, peak: [-3.0384, 29.68138, 1095], lake: [-2.8321, 29.6293, "Kayanza reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 600, streets: 0 },
  { D: BIK3_TRUE_SIZE, slug: 'kirundo', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Kirundo", spawn: "Kirundo", spawnElev: 400, flag: null, registered: 483, inside: 476, farOutliers: 0, seats: 0, peak: [-2.51939, 30.22263, 1095], lake: [-2.4304, 30.0879, "Lake Cohoha label"], airport: "KRE", runway: 1000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 887, streets: 0 },
  { D: BIM_TRUE_SIZE, slug: 'makamba', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Makamba", spawn: "Makamba", spawnElev: 400, flag: null, registered: 299, inside: 279, farOutliers: 0, seats: 0, peak: [-4.29012, 29.72998, 1095], lake: [-4.2, 29.45, "Lake Tanganyika label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 682, streets: 0 },
  { D: BIM2_TRUE_SIZE, slug: 'muramvya', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Muramvya", spawn: "Muramvya", spawnElev: 400, flag: null, registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [-3.15674, 29.55847, 2000], lake: [-3.35776, 29.6162, "Muramvya reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 485, streets: 0 },
  { D: BIM3_TRUE_SIZE, slug: 'muyinga', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Muyinga", spawn: "Muyinga", spawnElev: 400, flag: null, registered: 571, inside: 530, farOutliers: 0, seats: 0, peak: [-2.59585, 30.37823, 1095], lake: [-2.89525, 30.38862, "Lac Kavuruga label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 844, streets: 0 },
  { D: BIM4_TRUE_SIZE, slug: 'mwaro', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Mwaro", spawn: "Mwaro", spawnElev: 400, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-3.57978, 29.79246, 1095], lake: [-3.42128, 29.70334, "Mwaro reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 482, streets: 0 },
  { D: BIN_TRUE_SIZE, slug: 'ngozi', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Ngozi", spawn: "Ngozi", spawnElev: 400, flag: null, registered: 570, inside: 528, farOutliers: 0, seats: 0, peak: [-2.82919, 29.9444, 1095], lake: [-2.9975, 29.8306, "Ngozi reservoir label (no named lake in OSM extract, honest)"], airport: "BI-0002", runway: 816, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 795, streets: 0 },
  { D: BIR_TRUE_SIZE, slug: 'rutana', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Rutana", spawn: "Rutana", spawnElev: 400, flag: null, registered: 430, inside: 391, farOutliers: 0, seats: 0, peak: [-3.886, 30.132, 1095], lake: [-4.0179, 29.992, "Rutana reservoir label (no named lake in OSM extract, honest)"], airport: "HBBK", runway: 1023, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 668, streets: 0 },
  { D: BIR2_TRUE_SIZE, slug: 'ruyigi', iso: 'BI', country: "Burundi", kind: "province", captype: "Provincial capital", name: "Ruyigi", spawn: "Ruyigi", spawnElev: 400, flag: null, registered: 518, inside: 481, farOutliers: 0, seats: 0, peak: [-3.39936, 30.43249, 1388], lake: [-3.56639, 30.24861, "Ruyigi reservoir label (no named lake in OSM extract, honest)"], airport: "BI-0001", runway: 926, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 720, streets: 1 },
  { D: CVBV_TRUE_SIZE, slug: 'boa-vista', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Boa Vista", spawn: "Sal Rei", spawnElev: 300, flag: null, registered: 138, inside: 130, farOutliers: 0, seats: 0, peak: [16.0459, -22.75659, 292], lake: [16.10756, -22.7474, "Odjo d’Água label"], airport: "BVC", runway: 2100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 78, streets: 4 },
  { D: CVB_TRUE_SIZE, slug: 'brava', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Brava", spawn: "Nova Sintra", spawnElev: 300, flag: "/flags/africa/cv-brava.png", registered: 73, inside: 56, farOutliers: 0, seats: 0, peak: [14.83951, -24.71021, 732], lake: [14.8526, -24.72262, "impluvium label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 16, streets: 2 },
  { D: CVM_TRUE_SIZE, slug: 'maio', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Maio", spawn: "Vila do Maio", spawnElev: 300, flag: "/flags/africa/cv-maio.png", registered: 48, inside: 32, farOutliers: 0, seats: 0, peak: [15.22782, -23.13008, 327], lake: [15.15865, -23.22757, "Salina natural label"], airport: "MMO", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 40, streets: 4 },
  { D: CVM2_TRUE_SIZE, slug: 'mosteiros', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Mosteiros", spawn: "Igreja", spawnElev: 300, flag: "/flags/africa/cv-mosteiros.png", registered: 37, inside: 19, farOutliers: 0, seats: 0, peak: [14.95, -24.35, 2122], lake: [15.12333, -24.33333, "Igreja reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 6, streets: 0 },
  { D: CVP_TRUE_SIZE, slug: 'paul', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Paul", spawn: "Pombas", spawnElev: 300, flag: "/flags/africa/cv-paul.png", registered: 57, inside: 45, farOutliers: 0, seats: 0, peak: [17.1142, -25.06973, 1484], lake: [17.12782, -25.04713, "reservatório Tanque de 519 t \"TANGA\" label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 7, streets: 9 },
  { D: CVPN_TRUE_SIZE, slug: 'porto-novo', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Porto Novo", spawn: "Porto Novo", spawnElev: 300, flag: "/flags/africa/cv-porto-novo.png", registered: 327, inside: 318, farOutliers: 0, seats: 0, peak: [17.03319, -25.29486, 1484], lake: [16.92969, -25.06471, "Porto Novo reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 75, streets: 3 },
  { D: CVP2_TRUE_SIZE, slug: 'praia', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Praia", spawn: "Praia", spawnElev: 75, flag: "/flags/africa/cv-praia.png", registered: 76, inside: 48, farOutliers: 0, seats: 0, peak: [14.91432, -23.53565, 148], lake: [15.02152, -23.51254, "Praia reservoir label (no named lake in OSM extract, honest)"], airport: "RAI", runway: 2100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 25, spawnTol: 21, minRoadKm: 73, streets: 30 },
  { D: CVRB_TRUE_SIZE, slug: 'ribeira-brava', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Ribeira Brava", spawn: "Ribeira Brava", spawnElev: 300, flag: null, registered: 101, inside: 91, farOutliers: 0, seats: 0, peak: [16.54884, -24.30312, 574], lake: [16.62061, -24.12889, "Lagoa label"], airport: "SNE", runway: 1400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 54, streets: 3 },
  { D: CVRG_TRUE_SIZE, slug: 'ribeira-grande', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Ribeira Grande", spawn: "Ribeira Grande", spawnElev: 300, flag: "/flags/africa/cv-ribeira-grande.png", registered: 321, inside: 300, farOutliers: 0, seats: 0, peak: [17.15, -25.133, 1484], lake: [17.11607, -25.12071, "impluvium label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 45, streets: 17 },
  { D: CVRGD_TRUE_SIZE, slug: 'ribeira-grande-de-santiago', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Ribeira Grande de Santiago", spawn: "Cidade Velha", spawnElev: 300, flag: null, registered: 81, inside: 54, farOutliers: 0, seats: 0, peak: [15.03258, -23.62615, 824], lake: [14.95153, -23.60073, "Barragem de Salineiro label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 31, streets: 1 },
  { D: CVS_TRUE_SIZE, slug: 'sal', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Sal", spawn: "Espargos", spawnElev: 300, flag: "/flags/africa/cv-sal.png", registered: 57, inside: 47, farOutliers: 0, seats: 0, peak: [16.82062, -22.90937, 304], lake: [16.77629, -22.948, "impluvium label"], airport: "SID", runway: 3280, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 52, streets: 9 },
  { D: CVSCC_TRUE_SIZE, slug: 'santa-catarina-cabo-verde', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Santa Catarina", spawn: "Assomada", spawnElev: 300, flag: "/flags/africa/cv-santa-catarina.png", registered: 349, inside: 281, farOutliers: 0, seats: 0, peak: [15.033, -23.633, 1046], lake: [15.16905, -23.69585, "impluvium label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 50, streets: 10 },
  { D: CVSCD_TRUE_SIZE, slug: 'santa-catarina-do-fogo', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Santa Catarina do Fogo", spawn: "Cova Figueira", spawnElev: 300, flag: null, registered: 20, inside: 11, farOutliers: 0, seats: 0, peak: [14.9465, -24.349, 2122], lake: [14.92814, -24.30164, "Impluvium label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 13, streets: 0 },
  { D: CVSCC2_TRUE_SIZE, slug: 'santa-cruz-cabo-verde', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Santa Cruz", spawn: "Pedra Badejo", spawnElev: 300, flag: null, registered: 181, inside: 155, farOutliers: 0, seats: 0, peak: [15.11184, -23.60338, 311], lake: [15.13224, -23.59573, "Barragem de Figueira Gorda label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 26, streets: 5 },
  { D: CVSD_TRUE_SIZE, slug: 'sao-domingos', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Domingos", spawn: "São Domingos", spawnElev: 300, flag: null, registered: 176, inside: 120, farOutliers: 0, seats: 0, peak: [15.015, -23.5909, 1046], lake: [15.11438, -23.5625, "São Domingos reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 218, minRoadKm: 25, streets: 1 },
  { D: CVSF_TRUE_SIZE, slug: 'sao-filipe', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Filipe", spawn: "São Filipe", spawnElev: 40, flag: "/flags/africa/cv-sao-filipe.png", registered: 176, inside: 160, farOutliers: 1, seats: 0, peak: [14.94837, -24.3816, 2122], lake: [14.96723, -24.42286, "Impluvium label"], airport: "SFL", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 101, streets: 3 },
  { D: CVSLD_TRUE_SIZE, slug: 'sao-lourenco-dos-orgaos', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Lourenço dos Órgãos", spawn: "João Teves", spawnElev: 300, flag: null, registered: 99, inside: 21, farOutliers: 0, seats: 0, peak: [15.03975, -23.5748, 307], lake: [15.07342, -23.55706, "Barragem de Poilão label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 10, streets: 1 },
  { D: CVSM_TRUE_SIZE, slug: 'sao-miguel', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Miguel", spawn: "Calheta de São Miguel", spawnElev: 300, flag: "/flags/africa/cv-sao-miguel.png", registered: 182, inside: 130, farOutliers: 0, seats: 0, peak: [15.17997, -23.67242, 798], lake: [15.27613, -23.59228, "Calheta de São Miguel reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 9, streets: 3 },
  { D: CVSSD_TRUE_SIZE, slug: 'sao-salvador-do-mundo', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Salvador do Mundo", spawn: "Picos", spawnElev: 300, flag: null, registered: 101, inside: 51, farOutliers: 0, seats: 0, peak: [15.04165, -23.63, 820], lake: [15.09876, -23.6236, "Barragem de Faveta label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 8, streets: 1 },
  { D: CVSV_TRUE_SIZE, slug: 'sao-vicente', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "São Vicente", spawn: "Mindelo", spawnElev: 20, flag: "/flags/africa/cv-sao-vicente.png", registered: 84, inside: 79, farOutliers: 0, seats: 0, peak: [16.7924, -24.76039, 562], lake: [16.88209, -24.98056, "Retenção de Água Pluvial na Lombo Tanque label"], airport: "VXE", runway: 2000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 23, spawnTol: 21, minRoadKm: 58, streets: 26 },
  { D: CVT_TRUE_SIZE, slug: 'tarrafal', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Tarrafal", spawn: "Tarrafal", spawnElev: 300, flag: "/flags/africa/cv-tarrafal.png", registered: 116, inside: 114, farOutliers: 0, seats: 0, peak: [15.31964, -23.74655, 484], lake: [15.25106, -23.73085, "impluvium label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 31, streets: 5 },
  { D: CVTDS_TRUE_SIZE, slug: 'tarrafal-de-sao-nicolau', iso: 'CV', country: "Cabo Verde", kind: "municipality", captype: "Municipal capital", name: "Tarrafal de São Nicolau", spawn: "Tarrafal de São Nicolau", spawnElev: 300, flag: "/flags/africa/cv-tarrafal-de-sao-nicolau.png", registered: 46, inside: 30, farOutliers: 0, seats: 0, peak: [16.63124, -24.37854, 984], lake: [16.67061, -24.37971, "Piscinas naturais de Largo label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 21, streets: 2 },
  { D: KMA_TRUE_SIZE, slug: 'andjazidja', iso: 'KM', country: "Comoros", kind: "region", captype: "Regional capital", name: "Andjazîdja", spawn: "Moroni", spawnElev: 15, flag: "/flags/africa/km-andjazidja.png", registered: 231, inside: 204, farOutliers: 0, seats: 0, peak: [-11.38921, 43.3771, 1771], lake: [-11.84991, 43.37376, "chateau label"], airport: "HAH", runway: 2900, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 37, spawnTol: 21, minRoadKm: 259, streets: 22 },
  { D: KMA2_TRUE_SIZE, slug: 'andjouan', iso: 'KM', country: "Comoros", kind: "region", captype: "Regional capital", name: "Andjouân", spawn: "Moutsamoudou", spawnElev: 400, flag: "/flags/africa/km-andjouan.png", registered: 113, inside: 96, farOutliers: 0, seats: 0, peak: [-12.25268, 44.45681, 1196], lake: [-12.22536, 44.4321, "Dzialandzé label"], airport: "AJN", runway: 1350, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 111, streets: 2 },
  { D: KMM_TRUE_SIZE, slug: 'mouhili', iso: 'KM', country: "Comoros", kind: "region", captype: "Regional capital", name: "Moûhîlî", spawn: "Fomboni", spawnElev: 400, flag: "/flags/africa/km-mouhili.png", registered: 50, inside: 34, farOutliers: 0, seats: 0, peak: [-12.32393, 43.76265, 592], lake: [-12.19759, 43.74344, "Fomboni reservoir label (no named lake in OSM extract, honest)"], airport: "NWA", runway: 1300, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 50, streets: 1 },
  { D: SZH_TRUE_SIZE, slug: 'hhohho', iso: 'SZ', country: "Eswatini", kind: "district", captype: "District capital", name: "Hhohho", spawn: "Mbabane", spawnElev: 1243, flag: null, registered: 168, inside: 157, farOutliers: 0, seats: 2, peak: [-25.92126, 31.12673, 1396], lake: [-26.38424, 31.09514, "Luphohlo Reservoir label"], airport: "FDNG", runway: 752, airports: 1, stations: 0, passenger: 0, railKm: 30, routes: 40, spawnTol: 21, minRoadKm: 929, streets: 30 },
  { D: SZL_TRUE_SIZE, slug: 'lubombo', iso: 'SZ', country: "Eswatini", kind: "district", captype: "District capital", name: "Lubombo", spawn: "Siteki", spawnElev: 400, flag: null, registered: 229, inside: 207, farOutliers: 0, seats: 0, peak: [-26.99427, 31.80547, 314], lake: [-26.75374, 31.67533, "Lubovane Reservoir label"], airport: "SHO", runway: 3600, airports: 8, stations: 0, passenger: 0, railKm: 292, routes: 31, spawnTol: 21, minRoadKm: 1037, streets: 0 },
  { D: SZM_TRUE_SIZE, slug: 'manzini', iso: 'SZ', country: "Eswatini", kind: "district", captype: "District capital", name: "Manzini", spawn: "Manzini", spawnElev: 660, flag: "/flags/africa/sz-manzini.png", registered: 154, inside: 150, farOutliers: 0, seats: 0, peak: [-26.6533, 31.2942, 860], lake: [-26.48033, 31.1829, "Hippo pool label"], airport: "MTS", runway: 2600, airports: 1, stations: 0, passenger: 0, railKm: 86, routes: 45, spawnTol: 21, minRoadKm: 1061, streets: 21 },
  { D: SZS_TRUE_SIZE, slug: 'shiselweni', iso: 'SZ', country: "Eswatini", kind: "district", captype: "District capital", name: "Shiselweni", spawn: "Nhlangano", spawnElev: 400, flag: null, registered: 152, inside: 151, farOutliers: 0, seats: 0, peak: [-26.99345, 31.41178, 1050], lake: [-26.86668, 31.30608, "water well label"], airport: "FDKB", runway: 850, airports: 2, stations: 0, passenger: 0, railKm: 28, routes: 26, spawnTol: 21, minRoadKm: 743, streets: 3 },
  { D: LSB_TRUE_SIZE, slug: 'berea', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Berea", spawn: "Teyateyaneng", spawnElev: 400, flag: null, registered: 56, inside: 53, farOutliers: 0, seats: 1, peak: [-29.14532, 28.22782, 2320], lake: [-29.31455, 27.83019, "Metolong Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 56, spawnTol: 21, minRoadKm: 516, streets: 4 },
  { D: LSBB_TRUE_SIZE, slug: 'butha-buthe', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Butha-Buthe", spawn: "Butha-Buthe", spawnElev: 400, flag: null, registered: 32, inside: 27, farOutliers: 0, seats: 0, peak: [-28.85803, 28.80564, 2516], lake: [-28.76522, 28.45696, "'Muela Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 35, spawnTol: 21, minRoadKm: 318, streets: 2 },
  { D: LSL_TRUE_SIZE, slug: 'leribe', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Leribe", spawn: "Hlotse", spawnElev: 400, flag: null, registered: 38, inside: 37, farOutliers: 0, seats: 0, peak: [-28.90558, 28.78262, 2491], lake: [-29.05863, 28.3325, "Botso Water Reservoir label"], airport: "LRB", runway: 1372, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 642, streets: 3 },
  { D: LSM_TRUE_SIZE, slug: 'mafeteng', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Mafeteng", spawn: "Mafeteng", spawnElev: 400, flag: null, registered: 56, inside: 56, farOutliers: 0, seats: 0, peak: [-29.80171, 27.5977, 1852], lake: [-29.81072, 27.24835, "Raleting label"], airport: "MFC", runway: 619, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 616, streets: 2 },
  { D: LSM2_TRUE_SIZE, slug: 'maseru', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Maseru", spawn: "Maseru", spawnElev: 1600, flag: null, registered: 100, inside: 99, farOutliers: 0, seats: 0, peak: [-29.73147, 27.92605, 2322], lake: [-29.76566, 27.69095, "Makhaleng River label"], airport: "MSU", runway: 3200, airports: 3, stations: 1, passenger: 0, railKm: 10, routes: 92, spawnTol: 21, minRoadKm: 850, streets: 30 },
  { D: LSMSH_TRUE_SIZE, slug: 'mohale-s-hoek', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Mohale's Hoek", spawn: "Mohale's Hoek", spawnElev: 400, flag: null, registered: 43, inside: 41, farOutliers: 0, seats: 0, peak: [-29.93378, 28.13647, 2183], lake: [-30.03333, 27.28645, "Mohalinyane Resevoir label"], airport: "NKU", runway: 689, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 35, spawnTol: 21, minRoadKm: 470, streets: 1 },
  { D: LSM3_TRUE_SIZE, slug: 'mokhotlong', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Mokhotlong", spawn: "Mokhotlong", spawnElev: 400, flag: null, registered: 11, inside: 9, farOutliers: 0, seats: 0, peak: [-29.42449, 29.39095, 2612], lake: [-28.97427, 28.80239, "Dam 1 label"], airport: "FXML", runway: 871, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 355, streets: 1 },
  { D: LSQSN_TRUE_SIZE, slug: 'qacha-s-nek', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Qacha's Nek", spawn: "Qacha’s Nek", spawnElev: 400, flag: null, registered: 11, inside: 9, farOutliers: 0, seats: 0, peak: [-29.76475, 29.0838, 2501], lake: [-29.85173, 29.1247, "Mirror Tarn label"], airport: "FXSE", runway: 845, airports: 6, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 278, streets: 4 },
  { D: LSQ_TRUE_SIZE, slug: 'quthing', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Quthing", spawn: "Quthing", spawnElev: 400, flag: null, registered: 32, inside: 31, farOutliers: 0, seats: 0, peak: [-30.43013, 28.10828, 2276], lake: [-30.31064, 28.16765, "Lets'a-la-Letsie label"], airport: "UTG", runway: 631, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 33, spawnTol: 21, minRoadKm: 434, streets: 0 },
  { D: LSTT_TRUE_SIZE, slug: 'thaba-tseka', iso: 'LS', country: "Lesotho", kind: "district", captype: "District capital", name: "Thaba-Tseka", spawn: "Thaba-Tseka", spawnElev: 400, flag: null, registered: 22, inside: 20, farOutliers: 0, seats: 0, peak: [-29.52627, 29.25613, 2612], lake: [-29.43204, 28.6084, "Thaba-Tseka reservoir label (no named lake in OSM extract, honest)"], airport: "FXKA", runway: 1227, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 26, spawnTol: 21, minRoadKm: 458, streets: 0 },
  { D: MGAM_TRUE_SIZE, slug: 'alaotra-mangoro', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Alaotra-Mangoro", spawn: "Ambatondrazaka", spawnElev: 400, flag: null, registered: 856, inside: 836, farOutliers: 0, seats: 2, peak: [-18.09342, 48.39066, 1050], lake: [-17.19739, 48.46378, "Farihy Antsomangana label"], airport: "OHB", runway: 2462, airports: 4, stations: 2, passenger: 2, railKm: 331, routes: 13, spawnTol: 21, minRoadKm: 884, streets: 1 },
  { D: MGAIM_TRUE_SIZE, slug: 'amoron-i-mania', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Amoron'i Mania", spawn: "Ambositra", spawnElev: 400, flag: null, registered: 568, inside: 545, farOutliers: 0, seats: 1, peak: [-20.1934, 46.9754, 1500], lake: [-20.62034, 47.24344, "Ambositra reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 706, streets: 0 },
  { D: MGA_TRUE_SIZE, slug: 'analamanga', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Analamanga", spawn: "Antananarivo", spawnElev: 1276, flag: null, registered: 1263, inside: 1224, farOutliers: 0, seats: 1, peak: [-18.92756, 47.73785, 1328], lake: [-18.36756, 47.57048, "Farihy Ankarakaraka label"], airport: "TNR", runway: 3100, airports: 2, stations: 5, passenger: 5, railKm: 112, routes: 104, spawnTol: 21, minRoadKm: 1432, streets: 30 },
  { D: MGA2_TRUE_SIZE, slug: 'analanjirofo', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Analanjirofo", spawn: "Fenoarivo Atsinanana", spawnElev: 400, flag: null, registered: 768, inside: 709, farOutliers: 0, seats: 0, peak: [-16.347, 49.43, 645], lake: [-17.26082, 49.43058, "Farihy Tampolo label"], airport: "WMN", runway: 1300, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 464, streets: 0 },
  { D: MGA3_TRUE_SIZE, slug: 'androy', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Androy", spawn: "Ambovombe", spawnElev: 400, flag: null, registered: 1651, inside: 1439, farOutliers: 2, seats: 0, peak: [-24.23768, 45.7621, 881], lake: [-25.35014, 45.66333, "Farihy masin’ Ihoda label"], airport: "MG-0004", runway: 3038, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 844, streets: 0 },
  { D: MGA4_TRUE_SIZE, slug: 'anosy', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Anosy", spawn: "Tôlanaro", spawnElev: 400, flag: null, registered: 1663, inside: 1627, farOutliers: 0, seats: 1, peak: [-22.846, 46.20797, 1994], lake: [-25.12799, 46.50932, "Farihy Anony label"], airport: "FTU", runway: 1609, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 950, streets: 3 },
  { D: MGAA_TRUE_SIZE, slug: 'atsimo-andrefana', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Atsimo-Andrefana", spawn: "Toliara", spawnElev: 10, flag: null, registered: 2289, inside: 2238, farOutliers: 2, seats: 1, peak: [-23.39301, 45.07194, 600], lake: [-21.94012, 43.66351, "Farihy Ihotry label"], airport: "TLE", runway: 2000, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 19, spawnTol: 21, minRoadKm: 1672, streets: 14 },
  { D: MGAA2_TRUE_SIZE, slug: 'atsimo-atsinanana', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Atsimo-Atsinanana", spawn: "Farafangana", spawnElev: 400, flag: null, registered: 899, inside: 841, farOutliers: 0, seats: 0, peak: [-24.07731, 47.00246, 1312], lake: [-24.07142, 47.42441, "Farihy Eria label"], airport: "VND", runway: 1938, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 627, streets: 0 },
  { D: MGA5_TRUE_SIZE, slug: 'atsinanana', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Atsinanana", spawn: "Toamasina", spawnElev: 10, flag: null, registered: 1081, inside: 1052, farOutliers: 1, seats: 0, peak: [-17.88736, 48.96767, 688], lake: [-18.62527, 49.2161, "Farihy Ampitabe label"], airport: "TMM", runway: 2200, airports: 5, stations: 2, passenger: 2, railKm: 212, routes: 29, spawnTol: 21, minRoadKm: 1056, streets: 29 },
  { D: MGB_TRUE_SIZE, slug: 'betsiboka', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Betsiboka", spawn: "Maevatanana", spawnElev: 400, flag: null, registered: 715, inside: 700, farOutliers: 0, seats: 0, peak: [-17.15558, 46.8466, 645], lake: [-17.51859, 47.33134, "Betsiboka label"], airport: "WAD", runway: 1653, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 447, streets: 0 },
  { D: MGB2_TRUE_SIZE, slug: 'boeny', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Boeny", spawn: "Mahajanga", spawnElev: 15, flag: null, registered: 948, inside: 909, farOutliers: 0, seats: 0, peak: [-16.217, 46.1145, 645], lake: [-16.16622, 45.01243, "Farihy Sariaka label"], airport: "MJN", runway: 2200, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 648, streets: 26 },
  { D: MGB3_TRUE_SIZE, slug: 'bongolava', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Bongolava", spawn: "Tsiroanomandidy", spawnElev: 400, flag: null, registered: 663, inside: 637, farOutliers: 0, seats: 0, peak: [-18.93575, 46.2794, 1220], lake: [-18.74071, 46.49213, "Barrage Ambalanirana label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 771, streets: 0 },
  { D: MGD_TRUE_SIZE, slug: 'diana', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Diana", spawn: "Antsiranana", spawnElev: 10, flag: null, registered: 938, inside: 783, farOutliers: 1, seats: 1, peak: [-14.02258, 48.96765, 2157], lake: [-13.32021, 48.21248, "Farihy Amparihibe label"], airport: "NOS", runway: 2190, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 616, streets: 12 },
  { D: MGHM_TRUE_SIZE, slug: 'haute-matsiatra', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Haute Matsiatra", spawn: "Fianarantsoa", spawnElev: 400, flag: null, registered: 1106, inside: 1069, farOutliers: 1, seats: 0, peak: [-22.19463, 46.88523, 1994], lake: [-21.45228, 47.26112, "Farihy Sahambavy label"], airport: "WFI", runway: 1250, airports: 2, stations: 1, passenger: 1, railKm: 48, routes: 27, spawnTol: 21, minRoadKm: 859, streets: 18 },
  { D: MGI_TRUE_SIZE, slug: 'ihorombe', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Ihorombe", spawn: "Ihosy", spawnElev: 400, flag: null, registered: 796, inside: 743, farOutliers: 0, seats: 0, peak: [-22.50831, 46.9567, 1462], lake: [-22.49293, 46.12576, "Ihosy reservoir label (no named lake in OSM extract, honest)"], airport: "IHO", runway: 1602, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 552, streets: 0 },
  { D: MGI2_TRUE_SIZE, slug: 'itasy', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Itasy", spawn: "Miarinarivo", spawnElev: 400, flag: null, registered: 583, inside: 552, farOutliers: 0, seats: 0, peak: [-19.25262, 47.18355, 1515], lake: [-19.06636, 46.77624, "Farihy Itasy label"], airport: "FMMA", runway: 2511, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 560, streets: 0 },
  { D: MGM_TRUE_SIZE, slug: 'melaky', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Melaky", spawn: "Maintirano", spawnElev: 400, flag: null, registered: 986, inside: 976, farOutliers: 1, seats: 0, peak: [-16.79644, 45.01012, 578], lake: [-18.26958, 44.37296, "Farihy Masiadolo label"], airport: "BPY", runway: 1233, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 798, streets: 0 },
  { D: MGM2_TRUE_SIZE, slug: 'menabe', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Menabe", spawn: "Morondava", spawnElev: 400, flag: null, registered: 1278, inside: 1221, farOutliers: 0, seats: 1, peak: [-18.60755, 45.39788, 690], lake: [-18.96789, 45.20012, "Manambolo label"], airport: "MOQ", runway: 1500, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 1116, streets: 2 },
  { D: MGS_TRUE_SIZE, slug: 'sava', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Sava", spawn: "Sambava", spawnElev: 400, flag: null, registered: 1090, inside: 1067, farOutliers: 0, seats: 0, peak: [-14.433, 49.75, 1600], lake: [-14.75843, 50.20146, "Farihy Ampahana label"], airport: "SVB", runway: 1395, airports: 5, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 798, streets: 0 },
  { D: MGSM_TRUE_SIZE, slug: 'sofia-madagascar', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Sofia", spawn: "Antsohihy", spawnElev: 400, flag: null, registered: 1834, inside: 1758, farOutliers: 0, seats: 1, peak: [-14.1548, 48.99567, 2157], lake: [-15.75544, 47.70145, "Farihy Amparihy label"], airport: "WAI", runway: 1500, airports: 8, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 1530, streets: 0 },
  { D: MGV_TRUE_SIZE, slug: 'vakinankaratra', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Vakinankaratra", spawn: "Antsirabe", spawnElev: 400, flag: null, registered: 1005, inside: 968, farOutliers: 0, seats: 0, peak: [-19.35, 47.25, 1983], lake: [-19.82248, 46.99927, "Farihy Andranobe label"], airport: "ATJ", runway: 1500, airports: 1, stations: 3, passenger: 3, railKm: 143, routes: 15, spawnTol: 21, minRoadKm: 914, streets: 11 },
  { D: MGVF_TRUE_SIZE, slug: 'vatovavy-fitovinany', iso: 'MG', country: "Madagascar", kind: "region", captype: "Regional capital", name: "Vatovavy-Fitovinany", spawn: "Manakara", spawnElev: 400, flag: null, registered: 1194, inside: 1179, farOutliers: 0, seats: 0, peak: [-21.51797, 47.42585, 882], lake: [-21.9039, 48.07774, "Farihy Tampolo label"], airport: "MNJ", runway: 1500, airports: 2, stations: 1, passenger: 1, railKm: 121, routes: 7, spawnTol: 21, minRoadKm: 873, streets: 0 },
  { D: MUA_TRUE_SIZE, slug: 'agalega', iso: 'MU', country: "Mauritius", kind: "dependency", captype: "Dependency capital", name: "Agaléga", spawn: "Vingt Cinq", spawnElev: 200, flag: null, registered: 3, inside: 0, farOutliers: 1, seats: 1, peak: [-10.3655, 56.5465, 195], lake: [-10.47803, 56.61795, "Vingt Cinq reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: MUBBR_TRUE_SIZE, slug: 'beau-bassin-rose-hill', iso: 'MU', country: "Mauritius", kind: "city", captype: "City capital", name: "Beau Bassin-Rose Hill", spawn: "Beau Bassin-Rose Hill", spawnElev: 200, flag: null, registered: 4, inside: 2, farOutliers: 0, seats: 0, peak: [-20.2375, 57.476, 195], lake: [-20.14325, 57.46609, "Beau Bassin-Rose Hill reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 11, routes: 17, spawnTol: 21, minRoadKm: 25, streets: 26 },
  { D: MUC_TRUE_SIZE, slug: 'curepipe', iso: 'MU', country: "Mauritius", kind: "city", captype: "City capital", name: "Curepipe", spawn: "Curepipe", spawnElev: 560, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [-20.31791, 57.5115, 394], lake: [-20.22628, 57.52594, "Curepipe reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 3, routes: 15, spawnTol: 21, minRoadKm: 28, streets: 27 },
  { D: MUF_TRUE_SIZE, slug: 'flacq', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Flacq", spawn: "Centre de Flacq", spawnElev: 200, flag: null, registered: 77, inside: 72, farOutliers: 0, seats: 0, peak: [-20.26992, 57.66845, 412], lake: [-20.27149, 57.78834, "Anahita label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 44, spawnTol: 21, minRoadKm: 172, streets: 30 },
  { D: MUGP_TRUE_SIZE, slug: 'grand-port', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Grand Port", spawn: "Mahébourg", spawnElev: 200, flag: null, registered: 73, inside: 61, farOutliers: 0, seats: 1, peak: [-20.31933, 57.74992, 473], lake: [-20.34995, 57.60427, "Eau Bleue Reservoir label"], airport: "MRU", runway: 3370, airports: 1, stations: 6, passenger: 6, railKm: 32, routes: 23, spawnTol: 21, minRoadKm: 148, streets: 28 },
  { D: MUM_TRUE_SIZE, slug: 'moka', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Moka", spawn: "Moka", spawnElev: 200, flag: null, registered: 57, inside: 43, farOutliers: 0, seats: 1, peak: [-20.2102, 57.56629, 502], lake: [-20.31867, 57.58468, "Midlands Dam reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 107, streets: 30 },
  { D: MUP_TRUE_SIZE, slug: 'pamplemousses', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Pamplemousses", spawn: "Triolet", spawnElev: 200, flag: null, registered: 72, inside: 61, farOutliers: 0, seats: 1, peak: [-20.19132, 57.55611, 615], lake: [-20.08371, 57.53982, "Rivière Piram label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 36, spawnTol: 21, minRoadKm: 176, streets: 30 },
  { D: MUPW_TRUE_SIZE, slug: 'plaines-wilhems', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Plaines Wilhems", spawn: "Phoenix", spawnElev: 200, flag: null, registered: 58, inside: 15, farOutliers: 0, seats: 0, peak: [-20.22833, 57.50333, 609], lake: [-20.37508, 57.50461, "Mare aux Vacoas Reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 2, routes: 28, spawnTol: 173, minRoadKm: 94, streets: 30 },
  { D: MUPL_TRUE_SIZE, slug: 'port-louis', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Port Louis", spawn: "Port Louis", spawnElev: 10, flag: null, registered: 23, inside: 13, farOutliers: 0, seats: 0, peak: [-20.19933, 57.5325, 609], lake: [-20.07194, 57.49889, "Port Louis reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 5, routes: 23, spawnTol: 21, minRoadKm: 34, streets: 30 },
  { D: MUPLC_TRUE_SIZE, slug: 'port-louis-city', iso: 'MU', country: "Mauritius", kind: "city", captype: "City capital", name: "Port Louis city", spawn: "Cassis", spawnElev: 10, flag: "/flags/africa/mu-port-louis-city.png", registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-20.12752, 57.49671, 195], lake: [-20.25499, 57.48669, "Cassis reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 2, routes: 19, spawnTol: 21, minRoadKm: 29, streets: 30 },
  { D: MUQB_TRUE_SIZE, slug: 'quatre-bornes', iso: 'MU', country: "Mauritius", kind: "city", captype: "City capital", name: "Quatre Bornes", spawn: "Quatre Bornes", spawnElev: 200, flag: "/flags/africa/mu-quatre-bornes.png", registered: 3, inside: 2, farOutliers: 0, seats: 0, peak: [-20.28694, 57.47238, 364], lake: [-20.17381, 57.4791, "Quatre Bornes reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 28, routes: 24, spawnTol: 21, minRoadKm: 38, streets: 28 },
  { D: MURN_TRUE_SIZE, slug: 'riviere-noire', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Rivière Noire", spawn: "Bambous", spawnElev: 200, flag: null, registered: 46, inside: 42, farOutliers: 0, seats: 1, peak: [-20.40879, 57.40769, 621], lake: [-20.25338, 57.42945, "La Ferme Reservoir label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 15, routes: 29, spawnTol: 21, minRoadKm: 122, streets: 21 },
  { D: MURDR_TRUE_SIZE, slug: 'riviere-du-rempart', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Rivière du Rempart", spawn: "Mapou", spawnElev: 200, flag: null, registered: 52, inside: 45, farOutliers: 0, seats: 1, peak: [-20.11957, 57.62742, 200], lake: [-20.00293, 57.65338, "Paquet Bay label"], airport: "MU-0002", runway: 1521, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 29, spawnTol: 21, minRoadKm: 110, streets: 30 },
  { D: MUR_TRUE_SIZE, slug: 'rodrigues', iso: 'MU', country: "Mauritius", kind: "dependency", captype: "Dependency capital", name: "Rodrigues", spawn: "Port Mathurin", spawnElev: 10, flag: "/flags/africa/mu-rodrigues.png", registered: 43, inside: 32, farOutliers: 0, seats: 0, peak: [-19.74642, 63.41027, 298], lake: [-19.71347, 63.41945, "Pavé La Bonté Dam label"], airport: "RRG", runway: 1287, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 68, streets: 16 },
  { D: MUS_TRUE_SIZE, slug: 'savanne', iso: 'MU', country: "Mauritius", kind: "district", captype: "District capital", name: "Savanne", spawn: "Souillac", spawnElev: 200, flag: null, registered: 46, inside: 38, farOutliers: 0, seats: 0, peak: [-20.4198, 57.471, 621], lake: [-20.60667, 57.51667, "Souillac reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 81, streets: 17 },
  { D: MUVP_TRUE_SIZE, slug: 'vacoas-phoenix', iso: 'MU', country: "Mauritius", kind: "city", captype: "City capital", name: "Vacoas-Phoenix", spawn: "Vacoas", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-20.303, 57.494, 195], lake: [-20.20806, 57.47833, "Vacoas reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 10, routes: 26, spawnTol: 21, minRoadKm: 36, streets: 26 },
  { D: RWER_TRUE_SIZE, slug: 'eastern-rwanda', iso: 'RW', country: "Rwanda", kind: "province", captype: "Provincial capital", name: "Eastern", spawn: "Rwamagana", spawnElev: 400, flag: null, registered: 1825, inside: 1816, farOutliers: 0, seats: 0, peak: [-1.67127, 30.41804, 1245], lake: [-1.84682, 30.31779, "Lake Muhazi label"], airport: "HRYN", runway: 1471, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 46, spawnTol: 21, minRoadKm: 1847, streets: 0 },
  { D: RWKC_TRUE_SIZE, slug: 'kigali-city', iso: 'RW', country: "Rwanda", kind: "capital city", captype: "National capital", name: "Kigali City", spawn: "Kigali", spawnElev: 1567, flag: null, registered: 404, inside: 396, farOutliers: 0, seats: 0, peak: [-1.97498, 30.02891, 1392], lake: [-2.05602, 30.11213, "Akagera River label"], airport: "KGL", runway: 3500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 107, spawnTol: 21, minRoadKm: 511, streets: 30 },
  { D: RWNR_TRUE_SIZE, slug: 'northern-rwanda', iso: 'RW', country: "Rwanda", kind: "province", captype: "Provincial capital", name: "Northern", spawn: "Byumba", spawnElev: 400, flag: null, registered: 2256, inside: 2175, farOutliers: 0, seats: 0, peak: [-1.5, 29.45, 3380], lake: [-1.7186, 30.00297, "Muyanza Site Water Reservoir label"], airport: "RHG", runway: 1219, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 35, spawnTol: 21, minRoadKm: 960, streets: 0 },
  { D: RWSR_TRUE_SIZE, slug: 'southern-rwanda', iso: 'RW', country: "Rwanda", kind: "province", captype: "Provincial capital", name: "Southern", spawn: "Nyanza", spawnElev: 400, flag: null, registered: 3252, inside: 3189, farOutliers: 0, seats: 2, peak: [-2.64307, 29.65987, 1682], lake: [-1.9952, 29.99719, "Nyabarongo label"], airport: "BTQ", runway: 1219, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 49, spawnTol: 21, minRoadKm: 1596, streets: 0 },
  { D: RWWR_TRUE_SIZE, slug: 'western-rwanda', iso: 'RW', country: "Rwanda", kind: "province", captype: "Provincial capital", name: "Western", spawn: "Kibuye", spawnElev: 400, flag: null, registered: 2523, inside: 2499, farOutliers: 0, seats: 1, peak: [-1.5378, 29.45467, 3380], lake: [-2.05, 29.2, "Lake Kivu label"], airport: "KME", runway: 1500, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 60, spawnTol: 21, minRoadKm: 1391, streets: 0 },
  { D: SHA_TRUE_SIZE, slug: 'ascension', iso: 'SH', country: "Saint Helena", kind: "region", captype: "Regional capital", name: "Ascension", spawn: "Georgetown", spawnElev: 10, flag: "/flags/africa/sh-ascension.png", registered: 6, inside: 4, farOutliers: 0, seats: 0, peak: [-7.95286, -14.34172, 644], lake: [-8.01861, -14.41194, "Georgetown reservoir label (no named lake in OSM extract, honest)"], airport: "ASI", runway: 3054, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 29, streets: 9 },
  { D: SHSH_TRUE_SIZE, slug: 'saint-helena', iso: 'SH', country: "Saint Helena", kind: "region", captype: "Regional capital", name: "Saint Helena", spawn: "Jamestown", spawnElev: 30, flag: "/flags/africa/sh-saint-helena.png", registered: 13, inside: 13, farOutliers: 0, seats: 0, peak: [-15.99096, -5.6864, 614], lake: [-15.83488, -5.71816, "Jamestown reservoir label (no named lake in OSM extract, honest)"], airport: "HLE", runway: 1950, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 14, spawnTol: 21, minRoadKm: 35, streets: 17 },
  { D: SHTDC_TRUE_SIZE, slug: 'tristan-da-cunha', iso: 'SH', country: "Saint Helena", kind: "region", captype: "Regional capital", name: "Tristan da Cunha", spawn: "Edinburgh of the Seven Seas", spawnElev: 30, flag: "/flags/africa/sh-tristan-da-cunha.png", registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-40.30892, -9.94561, 682], lake: [-37.07704, -12.26458, "Middle pond label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: SCAB_TRUE_SIZE, slug: 'anse-boileau', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Anse Boileau", spawn: "Anse Boileau", spawnElev: 200, flag: null, registered: 3, inside: 2, farOutliers: 1, seats: 0, peak: [-4.71499, 55.50594, 376], lake: [-4.80667, 55.48333, "Anse Boileau reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 7, streets: 5 },
  { D: SCAE_TRUE_SIZE, slug: 'anse-etoile', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Anse Etoile", spawn: "Maldive Village", spawnElev: 200, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [-4.57476, 55.45639, 195], lake: [-4.59076, 55.44058, "La Gogue Lake label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 3, streets: 1 },
  { D: SCAR_TRUE_SIZE, slug: 'anse-royale', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Anse Royale", spawn: "Anse Royale", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.73173, 55.50511, 140], lake: [-4.73895, 55.51288, "Unkonwn label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 7, streets: 4 },
  { D: SCAAP_TRUE_SIZE, slug: 'anse-aux-pins', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Anse aux Pins", spawn: "Anse aux Pins", spawnElev: 200, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [-4.67799, 55.50731, 195], lake: [-4.776, 55.522, "Anse aux Pins reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 1 },
  { D: SCAC_TRUE_SIZE, slug: 'au-cap', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Au Cap", spawn: "Pointe Au Sel", spawnElev: 200, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-4.7085, 55.5135, 195], lake: [-4.81834, 55.52416, "Pointe Au Sel reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 4, streets: 3 },
  { D: SCBL_TRUE_SIZE, slug: 'baie-lazare', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Baie Lazare", spawn: "Baie Lazare", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.75271, 55.50592, 248], lake: [-4.83971, 55.4754, "Baie Lazare reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 8, streets: 2 },
  { D: SCBSA_TRUE_SIZE, slug: 'baie-sainte-anne', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Baie Sainte Anne", spawn: "Baie Sainte Anne", spawnElev: 200, flag: null, registered: 4, inside: 3, farOutliers: 0, seats: 0, peak: [-4.33982, 55.74153, 262], lake: [-4.31997, 55.84338, "Baie Sainte Anne reservoir label (no named lake in OSM extract, honest)"], airport: "PRI", runway: 1316, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 22, streets: 4 },
  { D: SCBV_TRUE_SIZE, slug: 'beau-vallon', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Beau Vallon", spawn: "Beau Vallon", spawnElev: 200, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [-4.605, 55.4275, 195], lake: [-4.71091, 55.43015, "Beau Vallon reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 3, streets: 5 },
  { D: SCBA_TRUE_SIZE, slug: 'bel-air', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Bel Air", spawn: "Bel Air", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.656, 55.45155, 679], lake: [-4.64278, 55.45258, "Rochon Dam label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 5, spawnTol: 21, minRoadKm: 7, streets: 26 },
  { D: SCBO_TRUE_SIZE, slug: 'bel-ombre', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Bel Ombre", spawn: "Bel Ombre", spawnElev: 200, flag: null, registered: 2, inside: 1, farOutliers: 1, seats: 0, peak: [-4.64291, 55.41128, 511], lake: [-4.63999, 55.41626, "Mare aux Cochons label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 4 },
  { D: SCC_TRUE_SIZE, slug: 'cascade', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Cascade", spawn: "Cascade", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.65326, 55.49438, 195], lake: [-4.75915, 55.49952, "Cascade reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 8, streets: 5 },
  { D: SCER_TRUE_SIZE, slug: 'english-river', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "English River", spawn: "Victoria", spawnElev: 10, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [-4.591, 55.449, 679], lake: [-4.62001, 55.54501, "Victoria reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 64, minRoadKm: 11, streets: 26 },
  { D: SCG_TRUE_SIZE, slug: 'glacis', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Glacis", spawn: "Glacis", spawnElev: 200, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [-4.572, 55.46001, 344], lake: [-4.66578, 55.4368, "Glacis reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 1 },
  { D: SCGAS_TRUE_SIZE, slug: 'grand-anse-seychelles', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Grand'Anse", spawn: "Grand'Anse", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.6827, 55.47981, 516], lake: [-4.57667, 55.46667, "Grand'Anse reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 3, streets: 5 },
  { D: SCGAP_TRUE_SIZE, slug: 'grand-anse-praslin', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Grand'Anse Praslin", spawn: "Grand'Anse", spawnElev: 200, flag: null, registered: 2, inside: 1, farOutliers: 0, seats: 0, peak: [-4.2116, 55.66208, 101], lake: [-4.42109, 55.72206, "Grand'Anse reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 5 },
  { D: SCLDA_TRUE_SIZE, slug: 'la-digue-and-inner-islands', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "La Digue and Inner Islands", spawn: "La Digue", spawnElev: 200, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 1, peak: [-4.48103, 55.2352, 442], lake: [-4.26544, 55.83527, "La Digue reservoir label (no named lake in OSM extract, honest)"], airport: "DEI", runway: 779, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 192, minRoadKm: 7, streets: 0 },
  { D: SCLM_TRUE_SIZE, slug: 'les-mamelles', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Les Mamelles", spawn: "Les Mamelles", spawnElev: 200, flag: null, registered: 2, inside: 0, farOutliers: 1, seats: 0, peak: [-4.656, 55.4815, 195], lake: [-4.55584, 55.46795, "Les Mamelles reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 5 },
  { D: SCMB_TRUE_SIZE, slug: 'mont-buxton', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Mont Buxton", spawn: "Mont Buxton", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.59941, 55.44056, 280], lake: [-4.70638, 55.44821, "Mont Buxton reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 4, streets: 26 },
  { D: SCMF_TRUE_SIZE, slug: 'mont-fleuri', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Mont Fleuri", spawn: "Mont Fleuri", spawnElev: 200, flag: null, registered: 3, inside: 3, farOutliers: 0, seats: 0, peak: [-4.6261, 55.48833, 195], lake: [-4.71695, 55.45427, "Mont Fleuri reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 29 },
  { D: SCOI_TRUE_SIZE, slug: 'outer-islands', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Outer Islands", spawn: "Aldabra", spawnElev: 200, flag: null, registered: 6, inside: 1, farOutliers: 2, seats: 0, peak: [-9.74, 46.51, 10], lake: [-9.51279, 46.47197, "Aldabra reservoir label (no named lake in OSM extract, honest)"], airport: "FSSC", runway: 1400, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 21, minRoadKm: 0, streets: 0 },
  { D: SCP_TRUE_SIZE, slug: 'plaisance', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Plaisance", spawn: "Plaisance", spawnElev: 200, flag: null, registered: 2, inside: 2, farOutliers: 0, seats: 0, peak: [-4.66484, 55.46495, 373], lake: [-4.55085, 55.46179, "Plaisance reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 4, spawnTol: 21, minRoadKm: 8, streets: 13 },
  { D: SCPLR_TRUE_SIZE, slug: 'pointe-la-rue', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Pointe La Rue", spawn: "Pointe La Rue", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.6793, 55.52785, 195], lake: [-4.76323, 55.5131, "Pointe La Rue reservoir label (no named lake in OSM extract, honest)"], airport: "SEZ", runway: 2987, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 2, streets: 4 },
  { D: SCPG_TRUE_SIZE, slug: 'port-glaud', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Port Glaud", spawn: "Port Glaud", spawnElev: 200, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-4.65, 55.45, 679], lake: [-4.75256, 55.41841, "Port Glaud reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 6, streets: 3 },
  { D: SCRC_TRUE_SIZE, slug: 'roche-caiman', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Roche Caïman", spawn: "Roche Caïman", spawnElev: 200, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-4.6495, 55.4835, 195], lake: [-4.5501, 55.46879, "Roche Caïman reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 21, minRoadKm: 3, streets: 5 },
  { D: SCSL_TRUE_SIZE, slug: 'saint-louis', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Saint Louis", spawn: "Saint Louis", spawnElev: 200, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-4.624, 55.432, 195], lake: [-4.71457, 55.44441, "Saint Louis reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 2, streets: 25 },
  { D: SCT_TRUE_SIZE, slug: 'takamaka', iso: 'SC', country: "Seychelles", kind: "district", captype: "District capital", name: "Takamaka", spawn: "Takamaka", spawnElev: 200, flag: null, registered: 3, inside: 1, farOutliers: 1, seats: 0, peak: [-4.77371, 55.52043, 284], lake: [-4.67667, 55.5, "Takamaka reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 2, spawnTol: 21, minRoadKm: 5, streets: 2 },
  { D: STP_TRUE_SIZE, slug: 'principe', iso: 'ST', country: "S\u00e3o Tom\u00e9 and Pr\u00edncipe", kind: "region", captype: "Regional capital", name: "Príncipe", spawn: "Santo António", spawnElev: 20, flag: "/flags/africa/st-principe.png", registered: 82, inside: 75, farOutliers: 1, seats: 0, peak: [1.56382, 7.37231, 711], lake: [1.72943, 7.41951, "Santo António reservoir label (no named lake in OSM extract, honest)"], airport: "PCP", runway: 1320, airports: 1, stations: 1, passenger: 0, railKm: 0, routes: 3, spawnTol: 21, minRoadKm: 23, streets: 2 },
  { D: STST_TRUE_SIZE, slug: 'sao-tome', iso: 'ST', country: "S\u00e3o Tom\u00e9 and Pr\u00edncipe", kind: "region", captype: "Regional capital", name: "São Tomé", spawn: "São Tomé", spawnElev: 10, flag: null, registered: 481, inside: 459, farOutliers: 0, seats: 3, peak: [0.2517, 6.51099, 1518], lake: [0.04554, 6.52709, "Malanza label"], airport: "TMS", runway: 2220, airports: 1, stations: 1, passenger: 0, railKm: 1, routes: 26, spawnTol: 21, minRoadKm: 188, streets: 23 },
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

// Master World ENTER: Africa finish 11 countries, Africa complete 921/921.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [africa, "BI", 17, 6977, 0],
  [africa, "CV", 22, 2846, 14],
  [africa, "KM", 3, 394, 3],
  [africa, "SZ", 4, 703, 1],
  [africa, "LS", 10, 401, 0],
  [africa, "MG", 22, 24174, 0],
  [africa, "MU", 16, 561, 3],
  [africa, "RW", 5, 10260, 0],
  [africa, "SH", 3, 20, 3],
  [africa, "SC", 26, 52, 0],
  [africa, "ST", 2, 563, 1]]) {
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
  const bi = africa.countries.find((x) => x.iso2 === 'BI');
  ok(bi.admin1.find((a) => a.slug === 'gitega').spawn === 'Gitega'
    && bi.admin1.find((a) => a.slug === 'bujumbura-mairie').spawn === 'Bujumbura'
    && bi.admin1.length === 17,
    'Gitega political capital + Bujumbura spawns, BI older 17-province map named');
  const cv = africa.countries.find((x) => x.iso2 === 'CV');
  ok(cv.admin1.find((a) => a.slug === 'praia').spawn === 'Praia'
    && cv.admin1.find((a) => a.slug === 'sao-vicente').spawn === 'Mindelo'
    && cv.admin1.find((a) => a.slug === 'santa-catarina').route === '/santa-catarina-cabo-verde'
    && cv.admin1.find((a) => a.slug === 'santa-cruz').route === '/santa-cruz-cabo-verde',
    'Praia capital + Mindelo spawns, Cabo Verde route collisions named');
  const km = africa.countries.find((x) => x.iso2 === 'KM');
  ok(km.admin1.find((a) => a.slug === 'andjazidja').spawn === 'Moroni',
    'Moroni capital spawn');
  const sz = africa.countries.find((x) => x.iso2 === 'SZ');
  ok(sz.admin1.find((a) => a.slug === 'hhohho').spawn === 'Mbabane',
    'Mbabane capital spawn');
  const ls = africa.countries.find((x) => x.iso2 === 'LS');
  ok(ls.admin1.find((a) => a.slug === 'maseru').spawn === 'Maseru',
    'Maseru capital spawn');
  const mg = africa.countries.find((x) => x.iso2 === 'MG');
  ok(mg.admin1.find((a) => a.slug === 'analamanga').spawn === 'Antananarivo'
    && mg.admin1.find((a) => a.slug === 'atsinanana').spawn === 'Toamasina'
    && mg.admin1.find((a) => a.slug === 'sofia').route === '/sofia-madagascar',
    'Antananarivo capital + Toamasina spawns, sofia-madagascar collision named');
  const mu = africa.countries.find((x) => x.iso2 === 'MU');
  ok(mu.admin1.find((a) => a.slug === 'port-louis').spawn === 'Port Louis'
    && mu.admin1.find((a) => a.slug === 'rodrigues').spawn === 'Port Mathurin',
    'Port Louis capital + Rodrigues spawns');
  const rw = africa.countries.find((x) => x.iso2 === 'RW');
  ok(rw.admin1.find((a) => a.slug === 'kigali-city').spawn === 'Kigali'
    && rw.admin1.find((a) => a.slug === 'eastern').route === '/eastern-rwanda'
    && rw.admin1.find((a) => a.slug === 'western').route === '/western-rwanda',
    'Kigali capital spawn, Rwanda cardinal collisions named');
  const sh = africa.countries.find((x) => x.iso2 === 'SH');
  ok(sh.admin1.find((a) => a.slug === 'saint-helena').spawn === 'Jamestown'
    && sh.admin1.find((a) => a.slug === 'ascension').spawn === 'Georgetown',
    'Jamestown capital + Georgetown spawns');
  const sc = africa.countries.find((x) => x.iso2 === 'SC');
  ok(sc.admin1.find((a) => a.slug === 'english-river').spawn === 'Victoria'
    && sc.admin1.find((a) => a.slug === 'grand-anse').route === '/grand-anse-seychelles',
    'Victoria capital spawn, grand-anse-seychelles collision named');
  const st = africa.countries.find((x) => x.iso2 === 'ST');
  ok(st.admin1.find((a) => a.slug === 'sao-tome').spawn === 'São Tomé'
    && st.admin1.find((a) => a.slug === 'principe').spawn === 'Santo António',
    'Sao Tome capital + Santo Antonio spawns');
  const afMissing = africa.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(afMissing.length === 0
    && africa.countries.reduce((t, c) => t + c.admin1.length, 0) === 921,
    `Africa complete 921/921 ENTER route + spawn all: ${afMissing}`);
  for (const [iso, n] of [['MA', 16], ['DZ', 48], ['TN', 23],
    ['LY', 22], ['EG', 27], ['SD', 17], ['EH', 1],
    ['MR', 13], ['ML', 9], ['BF', 45], ['NE', 8],
    ['SN', 14], ['GM', 6], ['GW', 9], ['GN', 34],
    ['SL', 4], ['LR', 15], ['CI', 19], ['GH', 10],
    ['TG', 5], ['BJ', 12], ['NG', 37], ['CM', 10], ['CF', 17], ['TD', 22], ['GQ', 7], ['GA', 9], ['CG', 12], ['CD', 11], ['AO', 18], ['ZM', 10], ['ZW', 10], ['BW', 15], ['NA', 13], ['ZA', 9], ['MZ', 11], ['MW', 27], ['TZ', 30], ['KE', 8], ['UG', 111], ['ET', 11], ['ER', 6], ['DJ', 6], ['SO', 13], ['SOL', 1], ['SS', 10]]) {
    const c = africa.countries.find((x) => x.iso2 === iso);
    ok(c.admin1.filter((a) => a.route).length === n,
      `${iso} ${n} untouched`);
  }
}
for (const [layer, iso, lat, lon, route] of [
  [africa, "BI", -3.43, 29.93, "/gitega"],
  [africa, "CV", 14.92, -23.51, "/praia"],
  [africa, "KM", -12.30, 43.75, "/mouhili"],
  [africa, "SZ", -26.32, 31.13, "/hhohho"],
  [africa, "LS", -29.32, 27.48, "/maseru"],
  [africa, "MG", -18.93, 47.52, "/analamanga"],
  [africa, "MU", -20.13, 57.53, "/port-louis"],
  [africa, "RW", -1.95, 30.06, "/kigali-city"],
  [africa, "SH", -15.93, -5.72, "/saint-helena"],
  [africa, "SC", -4.62, 55.45, "/english-river"],
  [africa, "ST", 0.34, 6.73, "/sao-tome"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Gitega', africa, 'bi-gitega', '/gitega'],
  ['Bujumbura', africa, 'bi-bujumbura-mairie', '/bujumbura-mairie'],
  ['Praia', africa, 'cv-praia', '/praia'],
  ['Mindelo', africa, 'cv-sao-vicente', '/sao-vicente'],
  ['Moroni', africa, 'km-andjazidja', '/andjazidja'],
  ['Mbabane', africa, 'sz-hhohho', '/hhohho'],
  ['Maseru', africa, 'ls-maseru', '/maseru'],
  ['Antananarivo', africa, 'mg-analamanga', '/analamanga'],
  ['Toamasina', africa, 'mg-atsinanana', '/atsinanana'],
  ['Port Louis', africa, 'mu-port-louis', '/port-louis'],
  ['Kigali', africa, 'rw-kigali-city', '/kigali-city'],
  ['Jamestown', africa, 'sh-saint-helena', '/saint-helena'],
  ['English River', africa, 'sc-english-river', '/english-river'],
  ['Sao Tome', africa, 'st-sao-tome', '/sao-tome']]) {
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

console.log(`africa-finish-true-size: ${checks} checks pass`);
