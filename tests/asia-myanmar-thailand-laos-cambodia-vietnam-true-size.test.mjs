// tests/asia-myanmar-thailand-laos-cambodia-vietnam-true-size.test.mjs —
// Master World Asia Myanmar+Thailand+Laos+
// Cambodia+Vietnam 195 units (Dec 28 2026)
// exactly as in asia layer (Natural Earth,
// source named): Myanmar 14, Thailand 77,
// Laos 17, Cambodia 24, Vietnam 63.
// VN merged-province + MM Nay Pyi Taw / LA
// Xaisomboun / KH Tboung Khmum split rows +
// blank rows outline-plotted, named. GeoNames
// 211,012 places plotted. OSM roads/rail/water/
// peaks/protected/runways, OurAirports outline
// wins, operating passenger rail MM/TH/LA/KH/VN
// labelled where service exists; no-track
// honest. Flags 82/195 honest.
import assert from 'node:assert';
import fs from 'node:fs';
import { MMA_TRUE_SIZE } from '../lib/ayeyarwady/true-size.js';
import { MMB_TRUE_SIZE } from '../lib/bago/true-size.js';
import { MMC_TRUE_SIZE } from '../lib/chin/true-size.js';
import { MMK_TRUE_SIZE } from '../lib/kachin/true-size.js';
import { MMK2_TRUE_SIZE } from '../lib/kayah/true-size.js';
import { MMK3_TRUE_SIZE } from '../lib/kayin/true-size.js';
import { MMM_TRUE_SIZE } from '../lib/magway/true-size.js';
import { MMM2_TRUE_SIZE } from '../lib/mandalay/true-size.js';
import { MMM3_TRUE_SIZE } from '../lib/mon/true-size.js';
import { MMR_TRUE_SIZE } from '../lib/rakhine/true-size.js';
import { MMS_TRUE_SIZE } from '../lib/sagaing/true-size.js';
import { MMS2_TRUE_SIZE } from '../lib/shan/true-size.js';
import { MMT_TRUE_SIZE } from '../lib/tanintharyi/true-size.js';
import { MMY_TRUE_SIZE } from '../lib/yangon/true-size.js';
import { THAC_TRUE_SIZE } from '../lib/amnat-charoen/true-size.js';
import { THAT_TRUE_SIZE } from '../lib/ang-thong/true-size.js';
import { THBM_TRUE_SIZE } from '../lib/bangkok-metropolis/true-size.js';
import { THBK_TRUE_SIZE } from '../lib/bueng-kan/true-size.js';
import { THBR_TRUE_SIZE } from '../lib/buri-ram/true-size.js';
import { THC_TRUE_SIZE } from '../lib/chachoengsao/true-size.js';
import { THCN_TRUE_SIZE } from '../lib/chai-nat/true-size.js';
import { THC2_TRUE_SIZE } from '../lib/chaiyaphum/true-size.js';
import { THC3_TRUE_SIZE } from '../lib/chanthaburi/true-size.js';
import { THCM_TRUE_SIZE } from '../lib/chiang-mai/true-size.js';
import { THCR_TRUE_SIZE } from '../lib/chiang-rai/true-size.js';
import { THCB_TRUE_SIZE } from '../lib/chon-buri/true-size.js';
import { THC4_TRUE_SIZE } from '../lib/chumphon/true-size.js';
import { THK_TRUE_SIZE } from '../lib/kalasin/true-size.js';
import { THKP_TRUE_SIZE } from '../lib/kamphaeng-phet/true-size.js';
import { THK2_TRUE_SIZE } from '../lib/kanchanaburi/true-size.js';
import { THKK_TRUE_SIZE } from '../lib/khon-kaen/true-size.js';
import { THK3_TRUE_SIZE } from '../lib/krabi/true-size.js';
import { THL_TRUE_SIZE } from '../lib/lampang/true-size.js';
import { THL2_TRUE_SIZE } from '../lib/lamphun/true-size.js';
import { THL3_TRUE_SIZE } from '../lib/loei/true-size.js';
import { THLB_TRUE_SIZE } from '../lib/lop-buri/true-size.js';
import { THMHS_TRUE_SIZE } from '../lib/mae-hong-son/true-size.js';
import { THMS_TRUE_SIZE } from '../lib/maha-sarakham/true-size.js';
import { THM_TRUE_SIZE } from '../lib/mukdahan/true-size.js';
import { THNN_TRUE_SIZE } from '../lib/nakhon-nayok/true-size.js';
import { THNP_TRUE_SIZE } from '../lib/nakhon-pathom/true-size.js';
import { THNP2_TRUE_SIZE } from '../lib/nakhon-phanom/true-size.js';
import { THNR_TRUE_SIZE } from '../lib/nakhon-ratchasima/true-size.js';
import { THNS_TRUE_SIZE } from '../lib/nakhon-sawan/true-size.js';
import { THNST_TRUE_SIZE } from '../lib/nakhon-si-thammarat/true-size.js';
import { THN_TRUE_SIZE } from '../lib/nan/true-size.js';
import { THN2_TRUE_SIZE } from '../lib/narathiwat/true-size.js';
import { THNBL_TRUE_SIZE } from '../lib/nong-bua-lam-phu/true-size.js';
import { THNK_TRUE_SIZE } from '../lib/nong-khai/true-size.js';
import { THN3_TRUE_SIZE } from '../lib/nonthaburi/true-size.js';
import { THPT_TRUE_SIZE } from '../lib/pathum-thani/true-size.js';
import { THP_TRUE_SIZE } from '../lib/pattani/true-size.js';
import { THP2_TRUE_SIZE } from '../lib/phangnga/true-size.js';
import { THP3_TRUE_SIZE } from '../lib/phatthalung/true-size.js';
import { THP4_TRUE_SIZE } from '../lib/phayao/true-size.js';
import { THP5_TRUE_SIZE } from '../lib/phetchabun/true-size.js';
import { THP6_TRUE_SIZE } from '../lib/phetchaburi/true-size.js';
import { THP7_TRUE_SIZE } from '../lib/phichit/true-size.js';
import { THP8_TRUE_SIZE } from '../lib/phitsanulok/true-size.js';
import { THPNS_TRUE_SIZE } from '../lib/phra-nakhon-si-ayutthaya/true-size.js';
import { THP9_TRUE_SIZE } from '../lib/phrae/true-size.js';
import { THP10_TRUE_SIZE } from '../lib/phuket/true-size.js';
import { THPB_TRUE_SIZE } from '../lib/prachin-buri/true-size.js';
import { THPKK_TRUE_SIZE } from '../lib/prachuap-khiri-khan/true-size.js';
import { THR_TRUE_SIZE } from '../lib/ranong/true-size.js';
import { THR2_TRUE_SIZE } from '../lib/ratchaburi/true-size.js';
import { THR3_TRUE_SIZE } from '../lib/rayong/true-size.js';
import { THRE_TRUE_SIZE } from '../lib/roi-et/true-size.js';
import { THSK_TRUE_SIZE } from '../lib/sa-kaeo/true-size.js';
import { THSN_TRUE_SIZE } from '../lib/sakon-nakhon/true-size.js';
import { THSP_TRUE_SIZE } from '../lib/samut-prakan/true-size.js';
import { THSS_TRUE_SIZE } from '../lib/samut-sakhon/true-size.js';
import { THSS2_TRUE_SIZE } from '../lib/samut-songkhram/true-size.js';
import { THS_TRUE_SIZE } from '../lib/saraburi/true-size.js';
import { THS2_TRUE_SIZE } from '../lib/satun/true-size.js';
import { THSSK_TRUE_SIZE } from '../lib/si-sa-ket/true-size.js';
import { THSB_TRUE_SIZE } from '../lib/sing-buri/true-size.js';
import { THS3_TRUE_SIZE } from '../lib/songkhla/true-size.js';
import { THS4_TRUE_SIZE } from '../lib/sukhothai/true-size.js';
import { THSB2_TRUE_SIZE } from '../lib/suphan-buri/true-size.js';
import { THST_TRUE_SIZE } from '../lib/surat-thani/true-size.js';
import { THS5_TRUE_SIZE } from '../lib/surin/true-size.js';
import { THT_TRUE_SIZE } from '../lib/tak/true-size.js';
import { THT2_TRUE_SIZE } from '../lib/trang/true-size.js';
import { THT3_TRUE_SIZE } from '../lib/trat/true-size.js';
import { THUR_TRUE_SIZE } from '../lib/ubon-ratchathani/true-size.js';
import { THUT_TRUE_SIZE } from '../lib/udon-thani/true-size.js';
import { THUT2_TRUE_SIZE } from '../lib/uthai-thani/true-size.js';
import { THU_TRUE_SIZE } from '../lib/uttaradit/true-size.js';
import { THY_TRUE_SIZE } from '../lib/yala/true-size.js';
import { THY2_TRUE_SIZE } from '../lib/yasothon/true-size.js';
import { LAA_TRUE_SIZE } from '../lib/attapu/true-size.js';
import { LAB_TRUE_SIZE } from '../lib/bokeo/true-size.js';
import { LAB2_TRUE_SIZE } from '../lib/bolikhamxai/true-size.js';
import { LAC_TRUE_SIZE } from '../lib/champasak/true-size.js';
import { LAH_TRUE_SIZE } from '../lib/houaphan/true-size.js';
import { LAK_TRUE_SIZE } from '../lib/khammouan/true-size.js';
import { LALN_TRUE_SIZE } from '../lib/louang-namtha/true-size.js';
import { LAL_TRUE_SIZE } from '../lib/louangphrabang/true-size.js';
import { LAO_TRUE_SIZE } from '../lib/oudomxai/true-size.js';
import { LAP_TRUE_SIZE } from '../lib/phongsali/true-size.js';
import { LAS_TRUE_SIZE } from '../lib/saravan/true-size.js';
import { LAS2_TRUE_SIZE } from '../lib/savannakhet/true-size.js';
import { LAV_TRUE_SIZE } from '../lib/vientiane/true-size.js';
import { LAVP_TRUE_SIZE } from '../lib/vientiane-prefecture/true-size.js';
import { LAX_TRUE_SIZE } from '../lib/xaignabouri/true-size.js';
import { LAX2_TRUE_SIZE } from '../lib/xiangkhoang/true-size.js';
import { LAX3_TRUE_SIZE } from '../lib/xekong/true-size.js';
import { KHB_TRUE_SIZE } from '../lib/batdambang/true-size.js';
import { KHBM_TRUE_SIZE } from '../lib/banteay-meanchey/true-size.js';
import { KHKK_TRUE_SIZE } from '../lib/kaoh-kong/true-size.js';
import { KHK_TRUE_SIZE } from '../lib/kep/true-size.js';
import { KHKP_TRUE_SIZE } from '../lib/krong-pailin/true-size.js';
import { KHKPS_TRUE_SIZE } from '../lib/krong-preah-sihanouk/true-size.js';
import { KHK2_TRUE_SIZE } from '../lib/kracheh/true-size.js';
import { KHKC_TRUE_SIZE } from '../lib/kampong-cham/true-size.js';
import { KHKC2_TRUE_SIZE } from '../lib/kampong-chhnang/true-size.js';
import { KHKS_TRUE_SIZE } from '../lib/kampong-sp/true-size.js';
import { KHKT_TRUE_SIZE } from '../lib/kampong-thum/true-size.js';
import { KHK3_TRUE_SIZE } from '../lib/kampot/true-size.js';
import { KHK4_TRUE_SIZE } from '../lib/kandal/true-size.js';
import { KHMK_TRUE_SIZE } from '../lib/mondol-kiri/true-size.js';
import { KHOMC_TRUE_SIZE } from '../lib/otdar-mean-chey/true-size.js';
import { KHPP_TRUE_SIZE } from '../lib/phnom-penh/true-size.js';
import { KHP_TRUE_SIZE } from '../lib/pouthisat/true-size.js';
import { KHPV_TRUE_SIZE } from '../lib/preah-vihear/true-size.js';
import { KHPV2_TRUE_SIZE } from '../lib/prey-veng/true-size.js';
import { KHR_TRUE_SIZE } from '../lib/rotanokiri/true-size.js';
import { KHS_TRUE_SIZE } from '../lib/siemreab/true-size.js';
import { KHST_TRUE_SIZE } from '../lib/stng-treng/true-size.js';
import { KHSR_TRUE_SIZE } from '../lib/svay-rieng/true-size.js';
import { KHT_TRUE_SIZE } from '../lib/takev/true-size.js';
import { VNAG_TRUE_SIZE } from '../lib/an-giang/true-size.js';
import { VNBRV_TRUE_SIZE } from '../lib/ba-ria-vung-tau/true-size.js';
import { VNBD_TRUE_SIZE } from '../lib/binh-duong/true-size.js';
import { VNBP_TRUE_SIZE } from '../lib/binh-phuoc/true-size.js';
import { VNBT_TRUE_SIZE } from '../lib/binh-thuan/true-size.js';
import { VNBI_TRUE_SIZE } from '../lib/binh-inh/true-size.js';
import { VNBL_TRUE_SIZE } from '../lib/bac-lieu/true-size.js';
import { VNBG_TRUE_SIZE } from '../lib/bac-giang/true-size.js';
import { VNBN_TRUE_SIZE } from '../lib/bac-ninh/true-size.js';
import { VNBT2_TRUE_SIZE } from '../lib/ben-tre/true-size.js';
import { VNCT_TRUE_SIZE } from '../lib/can-tho/true-size.js';
import { VNCB_TRUE_SIZE } from '../lib/cao-bang/true-size.js';
import { VNCM_TRUE_SIZE } from '../lib/ca-mau/true-size.js';
import { VNGL_TRUE_SIZE } from '../lib/gia-lai/true-size.js';
import { VNHN_TRUE_SIZE } from '../lib/ha-noi/true-size.js';
import { VNHT_TRUE_SIZE } from '../lib/ha-tinh/true-size.js';
import { VNHG_TRUE_SIZE } from '../lib/hau-giang/true-size.js';
import { VNHG2_TRUE_SIZE } from '../lib/ha-giang/true-size.js';
import { VNHN2_TRUE_SIZE } from '../lib/ha-nam/true-size.js';
import { VNHB_TRUE_SIZE } from '../lib/hoa-binh/true-size.js';
import { VNHD_TRUE_SIZE } from '../lib/hai-duong/true-size.js';
import { VNHP_TRUE_SIZE } from '../lib/hai-phong/true-size.js';
import { VNHCM_TRUE_SIZE } from '../lib/ho-chi-minh-city/true-size.js';
import { VNKH_TRUE_SIZE } from '../lib/khanh-hoa/true-size.js';
import { VNKG_TRUE_SIZE } from '../lib/kien-giang/true-size.js';
import { VNKT_TRUE_SIZE } from '../lib/kon-tum/true-size.js';
import { VNLC_TRUE_SIZE } from '../lib/lai-chau/true-size.js';
import { VNLA_TRUE_SIZE } from '../lib/long-an/true-size.js';
import { VNLC2_TRUE_SIZE } from '../lib/lao-cai/true-size.js';
import { VNLO_TRUE_SIZE } from '../lib/lam-ong/true-size.js';
import { VNLS_TRUE_SIZE } from '../lib/lang-son/true-size.js';
import { VNNI_TRUE_SIZE } from '../lib/nam-inh/true-size.js';
import { VNNA_TRUE_SIZE } from '../lib/nghe-an/true-size.js';
import { VNNB_TRUE_SIZE } from '../lib/ninh-binh/true-size.js';
import { VNNT_TRUE_SIZE } from '../lib/ninh-thuan/true-size.js';
import { VNPT_TRUE_SIZE } from '../lib/phu-tho/true-size.js';
import { VNPY_TRUE_SIZE } from '../lib/phu-yen/true-size.js';
import { VNQN_TRUE_SIZE } from '../lib/quang-nam/true-size.js';
import { VNQB_TRUE_SIZE } from '../lib/quang-binh/true-size.js';
import { VNQN2_TRUE_SIZE } from '../lib/quang-ngai/true-size.js';
import { VNQN3_TRUE_SIZE } from '../lib/quang-ninh/true-size.js';
import { VNQT_TRUE_SIZE } from '../lib/quang-tri/true-size.js';
import { VNSL_TRUE_SIZE } from '../lib/son-la/true-size.js';
import { VNST_TRUE_SIZE } from '../lib/soc-trang/true-size.js';
import { VNTH_TRUE_SIZE } from '../lib/thanh-hoa/true-size.js';
import { VNTB_TRUE_SIZE } from '../lib/thai-binh/true-size.js';
import { VNTN_TRUE_SIZE } from '../lib/thai-nguyen/true-size.js';
import { VNTTH_TRUE_SIZE } from '../lib/thua-thien-hue/true-size.js';
import { VNTG_TRUE_SIZE } from '../lib/tien-giang/true-size.js';
import { VNTV_TRUE_SIZE } from '../lib/tra-vinh/true-size.js';
import { VNTQ_TRUE_SIZE } from '../lib/tuyen-quang/true-size.js';
import { VNTN2_TRUE_SIZE } from '../lib/tay-ninh/true-size.js';
import { VNVL_TRUE_SIZE } from '../lib/vinh-long/true-size.js';
import { VNVP_TRUE_SIZE } from '../lib/vinh-phuc/true-size.js';
import { VNYB_TRUE_SIZE } from '../lib/yen-bai/true-size.js';
import { VNOT_TRUE_SIZE } from '../lib/ong-thap/true-size.js';
import { VNIB_TRUE_SIZE } from '../lib/ien-bien/true-size.js';
import { VNAN_TRUE_SIZE } from '../lib/a-nang/true-size.js';
import { VNOB_TRUE_SIZE } from '../lib/ong-bac/true-size.js';
import { VNONB_TRUE_SIZE } from '../lib/ong-nam-bo/true-size.js';
import { VNAL_TRUE_SIZE } from '../lib/ak-lak/true-size.js';
import { VNAN2_TRUE_SIZE } from '../lib/ak-nong/true-size.js';
import { VNOBS_TRUE_SIZE } from '../lib/ong-bang-song-hong/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: MMA_TRUE_SIZE, slug: 'ayeyarwady', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Ayeyarwady", spawn: "Pathein", spawnElev: 10, flag: "/flags/asia/mm-ayeyarwady.png", registered: 6556, inside: 6256, farOutliers: 0, seats: 0, peak: [17.0935, 95.1415, 40], lake: [16.6784, 95.88218, "တွံတေးတူးမြောင်း label"], airport: "BSX", runway: 1341, airports: 1, stations: 6, passenger: 6, railKm: 538, routes: 66, spawnTol: 21, minRoadKm: 4230, streets: 27 },
  { D: MMB_TRUE_SIZE, slug: 'bago', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Bago", spawn: "Bago", spawnElev: 30, flag: "/flags/asia/mm-bago.png", registered: 3661, inside: 3543, farOutliers: 0, seats: 0, peak: [18.1875, 96.151, 40], lake: [18.79809, 96.43186, "Aung Mingalar Lake label"], airport: "VYTO", runway: 3659, airports: 2, stations: 8, passenger: 8, railKm: 1048, routes: 34, spawnTol: 21, minRoadKm: 4594, streets: 8 },
  { D: MMC_TRUE_SIZE, slug: 'chin', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Chin", spawn: "Hakha", spawnElev: 1860, flag: "/flags/asia/mm-chin.png", registered: 1846, inside: 1820, farOutliers: 0, seats: 0, peak: [21.23, 93.9, 2290], lake: [21.96712, 94.04563, "မြစ်သာဆည် label"], airport: "SRU", runway: 1789, airports: 1, stations: 0, passenger: 0, railKm: 9, routes: 15, spawnTol: 21, minRoadKm: 1442, streets: 1 },
  { D: MMK_TRUE_SIZE, slug: 'kachin', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Kachin", spawn: "Myitkyina", spawnElev: 150, flag: "/flags/asia/mm-kachin.png", registered: 4111, inside: 4020, farOutliers: 0, seats: 0, peak: [28.328, 97.535, 4411], lake: [25.17, 96.35, "Indawgyi Lake label"], airport: "PBU", runway: 2134, airports: 4, stations: 4, passenger: 4, railKm: 262, routes: 21, spawnTol: 21, minRoadKm: 3023, streets: 6 },
  { D: MMK2_TRUE_SIZE, slug: 'kayah', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Kayah", spawn: "Loikaw", spawnElev: 900, flag: "/flags/asia/mm-kayah.png", registered: 1084, inside: 1040, farOutliers: 0, seats: 0, peak: [19.2395, 97.3525, 720], lake: [19.69123, 97.20378, "Htay Ngha Hlyar Lake label"], airport: "LIW", runway: 1585, airports: 1, stations: 1, passenger: 1, railKm: 18, routes: 8, spawnTol: 21, minRoadKm: 1017, streets: 1 },
  { D: MMK3_TRUE_SIZE, slug: 'kayin', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Kayin", spawn: "Hpa-An", spawnElev: 10, flag: "/flags/asia/mm-kayin.png", registered: 2374, inside: 2268, farOutliers: 0, seats: 0, peak: [16.50574, 97.92937, 542], lake: [17.76142, 97.30096, "Bilin river label"], airport: "PAA", runway: 1372, airports: 1, stations: 2, passenger: 2, railKm: 121, routes: 23, spawnTol: 21, minRoadKm: 4586, streets: 7 },
  { D: MMM_TRUE_SIZE, slug: 'magway', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Magway", spawn: "Magway", spawnElev: 60, flag: "/flags/asia/mm-magway.png", registered: 3005, inside: 2969, farOutliers: 0, seats: 0, peak: [20.08891, 94.43603, 56], lake: [20.3604, 94.34629, "ကြီးအုံကြီးဝဆည် label"], airport: "MWQ", runway: 2600, airports: 6, stations: 6, passenger: 6, railKm: 1398, routes: 71, spawnTol: 21, minRoadKm: 4261, streets: 21 },
  { D: MMM2_TRUE_SIZE, slug: 'mandalay', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Mandalay", spawn: "Mandalay", spawnElev: 80, flag: "/flags/asia/mm-mandalay.png", registered: 6153, inside: 5828, farOutliers: 0, seats: 1, peak: [22.94659, 96.56373, 1522], lake: [21.41753, 95.82103, "ရေပိုလွှဲ label"], airport: "MDL", runway: 4268, airports: 7, stations: 8, passenger: 8, railKm: 1452, routes: 256, spawnTol: 21, minRoadKm: 6575, streets: 30 },
  { D: MMM3_TRUE_SIZE, slug: 'mon', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Mon", spawn: "Mawlamyine", spawnElev: 10, flag: "/flags/asia/mm-mon.png", registered: 1269, inside: 1156, farOutliers: 0, seats: 0, peak: [15.15771, 97.95788, 745], lake: [16.6539, 97.38794, "ရေကန် label"], airport: "MNU", runway: 1603, airports: 1, stations: 8, passenger: 8, railKm: 354, routes: 29, spawnTol: 21, minRoadKm: 2853, streets: 21 },
  { D: MMR_TRUE_SIZE, slug: 'rakhine', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Rakhine", spawn: "Sittwe", spawnElev: 10, flag: "/flags/asia/mm-rakhine.png", registered: 4101, inside: 3679, farOutliers: 0, seats: 0, peak: [19.92333, 94.29849, 1252], lake: [19.4625, 94.0167, "FLOOD PLAIN label"], airport: "AKY", runway: 1829, airports: 4, stations: 2, passenger: 2, railKm: 99, routes: 37, spawnTol: 21, minRoadKm: 2864, streets: 7 },
  { D: MMS_TRUE_SIZE, slug: 'sagaing', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Sagaing", spawn: "Sagaing", spawnElev: 90, flag: "/flags/asia/mm-sagaing.png", registered: 4134, inside: 4087, farOutliers: 2, seats: 1, peak: [25.74, 95.04, 2870], lake: [22.70796, 95.36647, "ရေကန် label"], airport: "KHM", runway: 1678, airports: 4, stations: 7, passenger: 7, railKm: 799, routes: 83, spawnTol: 21, minRoadKm: 5883, streets: 9 },
  { D: MMS2_TRUE_SIZE, slug: 'shan', iso: 'MM', country: "Myanmar", kind: "state", captype: "State capital", name: "Shan", spawn: "Taunggyi", spawnElev: 1430, flag: "/flags/asia/mm-shan.png", registered: 12927, inside: 12777, farOutliers: 0, seats: 1, peak: [20.72, 98.03, 2005], lake: [21.10389, 97.42852, "ၼွင် label"], airport: "HEH", runway: 2591, airports: 7, stations: 8, passenger: 8, railKm: 955, routes: 156, spawnTol: 21, minRoadKm: 15907, streets: 10 },
  { D: MMT_TRUE_SIZE, slug: 'tanintharyi', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Tanintharyi", spawn: "Dawei", spawnElev: 10, flag: "/flags/asia/mm-tanintharyi.png", registered: 1536, inside: 1331, farOutliers: 0, seats: 0, peak: [13.46622, 98.8052, 1553], lake: [12.31206, 98.7502, "Tanintharyi River label"], airport: "TVY", runway: 3662, airports: 5, stations: 1, passenger: 1, railKm: 176, routes: 56, spawnTol: 21, minRoadKm: 3098, streets: 30 },
  { D: MMY_TRUE_SIZE, slug: 'yangon', iso: 'MM', country: "Myanmar", kind: "division", captype: "Divisional capital", name: "Yangon", spawn: "Yangon", spawnElev: 10, flag: "/flags/asia/mm-yangon.png", registered: 2573, inside: 2412, farOutliers: 0, seats: 0, peak: [17.15438, 96.32512, 40], lake: [16.92614, 96.06602, "Hlaing River label"], airport: "RGN", runway: 3414, airports: 2, stations: 8, passenger: 8, railKm: 398, routes: 399, spawnTol: 21, minRoadKm: 2200, streets: 30 },
  { D: THAC_TRUE_SIZE, slug: 'amnat-charoen', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Amnat Charoen", spawn: "Amnat Charoen", spawnElev: 50, flag: "/flags/asia/th-amnat-charoen.png", registered: 454, inside: 445, farOutliers: 0, seats: 6, peak: [16.1801, 104.83492, 96], lake: [15.90516, 104.74868, "อ่างเก็บน้ำหินกอง label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 51, spawnTol: 21, minRoadKm: 904, streets: 3 },
  { D: THAT_TRUE_SIZE, slug: 'ang-thong', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Ang Thong", spawn: "Ang Thong", spawnElev: 50, flag: "/flags/asia/th-ang-thong.png", registered: 368, inside: 350, farOutliers: 0, seats: 6, peak: [14.619, 100.3565, 28], lake: [14.56905, 100.46303, "หนองทองล้น label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 92, spawnTol: 21, minRoadKm: 683, streets: 12 },
  { D: THBM_TRUE_SIZE, slug: 'bangkok-metropolis', iso: 'TH', country: "Thailand", kind: "capital city", captype: "National capital", name: "Bangkok Metropolis", spawn: "Bangkok", spawnElev: 5, flag: "/flags/asia/th-bangkok-metropolis.png", registered: 424, inside: 388, farOutliers: 0, seats: 51, peak: [13.73535, 100.72028, 28], lake: [13.74172, 100.60252, "บ่อบำบัด label"], airport: "DMK", runway: 3700, airports: 1, stations: 8, passenger: 8, railKm: 772, routes: 640, spawnTol: 21, minRoadKm: 3101, streets: 30 },
  { D: THBK_TRUE_SIZE, slug: 'bueng-kan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Bueng Kan", spawn: "Bueng Kan", spawnElev: 50, flag: "/flags/asia/th-bueng-kan.png", registered: 568, inside: 530, farOutliers: 0, seats: 7, peak: [18.1045, 103.7185, 28], lake: [18.01772, 104.01411, "บึงโขงหลง label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 72, spawnTol: 21, minRoadKm: 1048, streets: 3 },
  { D: THBR_TRUE_SIZE, slug: 'buri-ram', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Buri Ram", spawn: "Buri Ram", spawnElev: 50, flag: null, registered: 2568, inside: 2523, farOutliers: 0, seats: 23, peak: [14.53157, 102.93945, 92], lake: [14.26917, 102.77681, "อ่างเก็บน้ำลำนางรอง label"], airport: "BFV", runway: 2100, airports: 1, stations: 4, passenger: 4, railKm: 88, routes: 196, spawnTol: 21, minRoadKm: 2889, streets: 16 },
  { D: THC_TRUE_SIZE, slug: 'chachoengsao', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chachoengsao", spawn: "Chachoengsao", spawnElev: 50, flag: null, registered: 1247, inside: 1212, farOutliers: 0, seats: 10, peak: [13.57, 101.418, 28], lake: [13.73259, 101.34068, "หนองกระทุ่ม label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 191, routes: 129, spawnTol: 21, minRoadKm: 1818, streets: 26 },
  { D: THCN_TRUE_SIZE, slug: 'chai-nat', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chai Nat", spawn: "Chai Nat", spawnElev: 50, flag: "/flags/asia/th-chai-nat.png", registered: 598, inside: 560, farOutliers: 0, seats: 7, peak: [14.92258, 99.98744, 17], lake: [15.19908, 100.0843, "บึงประจำรัง label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 86, spawnTol: 21, minRoadKm: 1007, streets: 6 },
  { D: THC2_TRUE_SIZE, slug: 'chaiyaphum', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chaiyaphum", spawn: "Chaiyaphum", spawnElev: 50, flag: "/flags/asia/th-chaiyaphum.png", registered: 1534, inside: 1501, farOutliers: 0, seats: 15, peak: [16.64422, 101.68232, 945], lake: [15.74864, 101.63843, "อ่างเก็บน้ำโปร่งขุนเพชร label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 110, routes: 146, spawnTol: 22, minRoadKm: 2441, streets: 12 },
  { D: THC3_TRUE_SIZE, slug: 'chanthaburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chanthaburi", spawn: "Chanthaburi", spawnElev: 50, flag: "/flags/asia/th-chanthaburi.png", registered: 968, inside: 892, farOutliers: 0, seats: 9, peak: [13.06121, 102.15518, 1027], lake: [13.01306, 102.30042, "อ่างเก็บน้ำคลองพระพุทธ label"], airport: "TH-0007", runway: 1104, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 88, spawnTol: 21, minRoadKm: 1285, streets: 30 },
  { D: THCM_TRUE_SIZE, slug: 'chiang-mai', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chiang Mai", spawn: "Chiang Mai", spawnElev: 310, flag: "/flags/asia/th-chiang-mai.png", registered: 2914, inside: 2770, farOutliers: 0, seats: 22, peak: [18.588, 98.487, 1924], lake: [19.01955, 99.15756, "อ่างเก็บน้ำ label"], airport: "CNX", runway: 3400, airports: 2, stations: 1, passenger: 1, railKm: 22, routes: 322, spawnTol: 21, minRoadKm: 3746, streets: 30 },
  { D: THCR_TRUE_SIZE, slug: 'chiang-rai', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chiang Rai", spawn: "Chiang Rai", spawnElev: 390, flag: "/flags/asia/th-chiang-rai.png", registered: 2285, inside: 2172, farOutliers: 1, seats: 17, peak: [19.00215, 99.40532, 1523], lake: [19.69866, 99.51806, "เขื่อนแม่สรวย label"], airport: "CEI", runway: 3000, airports: 1, stations: 1, passenger: 1, railKm: 36, routes: 217, spawnTol: 21, minRoadKm: 2755, streets: 30 },
  { D: THCB_TRUE_SIZE, slug: 'chon-buri', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chon Buri", spawn: "Chon Buri", spawnElev: 50, flag: "/flags/asia/th-chon-buri.png", registered: 1082, inside: 1035, farOutliers: 0, seats: 11, peak: [13.05525, 100.92443, 76], lake: [13.25942, 101.05245, "หนองน้ำ label"], airport: "TH-0028", runway: 1150, airports: 6, stations: 7, passenger: 7, railKm: 228, routes: 312, spawnTol: 21, minRoadKm: 2971, streets: 30 },
  { D: THC4_TRUE_SIZE, slug: 'chumphon', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Chumphon", spawn: "Chumphon", spawnElev: 50, flag: null, registered: 1107, inside: 1053, farOutliers: 0, seats: 7, peak: [9.86028, 98.71482, 755], lake: [9.98308, 99.04441, "บ่อน้ำ label"], airport: "CJM", runway: 2100, airports: 1, stations: 6, passenger: 6, railKm: 184, routes: 92, spawnTol: 21, minRoadKm: 1485, streets: 18 },
  { D: THK_TRUE_SIZE, slug: 'kalasin', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Kalasin", spawn: "Kalasin", spawnElev: 50, flag: "/flags/asia/th-kalasin.png", registered: 1201, inside: 1166, farOutliers: 0, seats: 17, peak: [16.72077, 103.965, 108], lake: [16.5551, 103.70344, "อ่างเก็บน้ำห้วยแกง label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 129, spawnTol: 21, minRoadKm: 2034, streets: 6 },
  { D: THKP_TRUE_SIZE, slug: 'kamphaeng-phet', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Kamphaeng Phet", spawn: "Kamphaeng Phet", spawnElev: 50, flag: "/flags/asia/th-kamphaeng-phet.png", registered: 1063, inside: 1015, farOutliers: 0, seats: 10, peak: [15.92448, 99.09572, 1463], lake: [16.20832, 99.27402, "อ่างเก็บน้ำคลองน้ำไหล label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 108, spawnTol: 21, minRoadKm: 1683, streets: 24 },
  { D: THK2_TRUE_SIZE, slug: 'kanchanaburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Kanchanaburi", spawn: "Kanchanaburi", spawnElev: 50, flag: "/flags/asia/th-kanchanaburi.png", registered: 1402, inside: 1389, farOutliers: 0, seats: 12, peak: [14.93, 98.57, 1348], lake: [14.29076, 99.20855, "แม่น้ำแควใหญ่ label"], airport: "TH-0037", runway: 1593, airports: 1, stations: 4, passenger: 4, railKm: 261, routes: 212, spawnTol: 21, minRoadKm: 2884, streets: 14 },
  { D: THKK_TRUE_SIZE, slug: 'khon-kaen', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Khon Kaen", spawn: "Khon Kaen", spawnElev: 190, flag: "/flags/asia/th-khon-kaen.png", registered: 1864, inside: 1798, farOutliers: 0, seats: 24, peak: [16.3495, 102.4655, 62], lake: [16.2628, 102.82064, "อ่างเก็บน้ำห้วยเตย label"], airport: "KKC", runway: 3050, airports: 2, stations: 6, passenger: 6, railKm: 282, routes: 249, spawnTol: 21, minRoadKm: 2969, streets: 30 },
  { D: THK3_TRUE_SIZE, slug: 'krabi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Krabi", spawn: "Krabi", spawnElev: 50, flag: null, registered: 786, inside: 642, farOutliers: 0, seats: 6, peak: [8.49188, 98.88354, 1035], lake: [8.3389, 98.70923, "คลองบากั้น label"], airport: "KBV", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 69, spawnTol: 21, minRoadKm: 1190, streets: 14 },
  { D: THL_TRUE_SIZE, slug: 'lampang', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Lampang", spawn: "Lampang", spawnElev: 50, flag: null, registered: 1257, inside: 1249, farOutliers: 0, seats: 12, peak: [18.86334, 99.38038, 1373], lake: [18.33465, 99.82164, "แม่จาง label"], airport: "LPT", runway: 1971, airports: 1, stations: 6, passenger: 6, railKm: 135, routes: 137, spawnTol: 21, minRoadKm: 2056, streets: 30 },
  { D: THL2_TRUE_SIZE, slug: 'lamphun', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Lamphun", spawn: "Lamphun", spawnElev: 50, flag: "/flags/asia/th-lamphun.png", registered: 688, inside: 647, farOutliers: 0, seats: 7, peak: [18.2659, 98.76075, 668], lake: [18.35095, 98.9579, "อ่างเก๊บน้ำแม่เมย label"], airport: "VTCO", runway: 1182, airports: 3, stations: 2, passenger: 2, railKm: 58, routes: 135, spawnTol: 21, minRoadKm: 1144, streets: 23 },
  { D: THL3_TRUE_SIZE, slug: 'loei', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Loei", spawn: "Loei", spawnElev: 50, flag: "/flags/asia/th-loei.png", registered: 989, inside: 937, farOutliers: 0, seats: 12, peak: [16.98622, 101.07523, 1245], lake: [17.73832, 101.67885, "แม่น้ำเลย label"], airport: "LOE", runway: 2100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 111, spawnTol: 21, minRoadKm: 1890, streets: 14 },
  { D: THLB_TRUE_SIZE, slug: 'lop-buri', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Lop Buri", spawn: "Lop Buri", spawnElev: 50, flag: null, registered: 1071, inside: 929, farOutliers: 0, seats: 9, peak: [15.13086, 100.76858, 483], lake: [14.79035, 100.6014, "Lotus Pond label"], airport: "KKM", runway: 2210, airports: 2, stations: 2, passenger: 2, railKm: 253, routes: 158, spawnTol: 21, minRoadKm: 1999, streets: 19 },
  { D: THMHS_TRUE_SIZE, slug: 'mae-hong-son', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Mae Hong Son", spawn: "Mae Hong Son", spawnElev: 270, flag: "/flags/asia/th-mae-hong-son.png", registered: 911, inside: 804, farOutliers: 0, seats: 4, peak: [19.37065, 98.33092, 1497], lake: [18.89281, 97.8973, "อ่างเก็บน้ำห้วยสอตือ label"], airport: "HGN", runway: 2000, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 74, spawnTol: 21, minRoadKm: 1115, streets: 5 },
  { D: THMS_TRUE_SIZE, slug: 'maha-sarakham', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Maha Sarakham", spawn: "Maha Sarakham", spawnElev: 50, flag: "/flags/asia/th-maha-sarakham.png", registered: 1529, inside: 1506, farOutliers: 0, seats: 12, peak: [16.01075, 103.18038, 28], lake: [16.16925, 103.26802, "แก่งเลิงจาน label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 107, spawnTol: 21, minRoadKm: 1869, streets: 7 },
  { D: THM_TRUE_SIZE, slug: 'mukdahan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Mukdahan", spawn: "Mukdahan", spawnElev: 50, flag: "/flags/asia/th-mukdahan.png", registered: 457, inside: 438, farOutliers: 0, seats: 6, peak: [16.28128, 104.79334, 110], lake: [16.34443, 104.5627, "อ่างเก็บน้ำห้วยขี้เหล็ก label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 1049, streets: 20 },
  { D: THNN_TRUE_SIZE, slug: 'nakhon-nayok', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Nayok", spawn: "Nakhon Nayok", spawnElev: 50, flag: "/flags/asia/th-nakhon-nayok.png", registered: 543, inside: 532, farOutliers: 0, seats: 3, peak: [14.38804, 101.42504, 1013], lake: [14.23284, 101.28414, "บึงแรกรัก label"], airport: "TH-0003", runway: 1002, airports: 2, stations: 1, passenger: 1, railKm: 88, routes: 62, spawnTol: 21, minRoadKm: 758, streets: 19 },
  { D: THNP_TRUE_SIZE, slug: 'nakhon-pathom', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Pathom", spawn: "Nakhon Pathom", spawnElev: 50, flag: "/flags/asia/th-nakhon-pathom.png", registered: 846, inside: 798, farOutliers: 0, seats: 6, peak: [13.9406, 100.07872, 28], lake: [13.81766, 100.05103, "สระน้ำจันทร์ label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 113, routes: 157, spawnTol: 21, minRoadKm: 1380, streets: 30 },
  { D: THNP2_TRUE_SIZE, slug: 'nakhon-phanom', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Phanom", spawn: "Nakhon Phanom", spawnElev: 50, flag: "/flags/asia/th-nakhon-phanom.png", registered: 870, inside: 861, farOutliers: 0, seats: 11, peak: [16.88703, 104.36742, 396], lake: [17.67238, 104.09103, "Huai Bo Pueai label"], airport: "KOP", runway: 2500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 86, spawnTol: 21, minRoadKm: 1650, streets: 20 },
  { D: THNR_TRUE_SIZE, slug: 'nakhon-ratchasima', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Ratchasima", spawn: "Nakhon Ratchasima", spawnElev: 190, flag: null, registered: 3854, inside: 3762, farOutliers: 0, seats: 31, peak: [14.83971, 101.5021, 509], lake: [15.09484, 102.29796, "สระแก้ว label"], airport: "NAK", runway: 2100, airports: 4, stations: 8, passenger: 8, railKm: 521, routes: 260, spawnTol: 21, minRoadKm: 5013, streets: 30 },
  { D: THNS_TRUE_SIZE, slug: 'nakhon-sawan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Sawan", spawn: "Nakhon Sawan", spawnElev: 50, flag: "/flags/asia/th-nakhon-sawan.png", registered: 1824, inside: 1742, farOutliers: 0, seats: 14, peak: [15.32287, 100.40148, 94], lake: [15.74437, 100.17412, "หนองชายครุย label"], airport: "TKH", runway: 3000, airports: 2, stations: 3, passenger: 3, railKm: 238, routes: 162, spawnTol: 21, minRoadKm: 2442, streets: 20 },
  { D: THNST_TRUE_SIZE, slug: 'nakhon-si-thammarat', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nakhon Si Thammarat", spawn: "Nakhon Si Thammarat", spawnElev: 50, flag: "/flags/asia/th-nakhon-si-thammarat.png", registered: 2514, inside: 2469, farOutliers: 0, seats: 20, peak: [8.54835, 99.54116, 1350], lake: [8.61512, 99.60423, "Khlong Din Daeng label"], airport: "NST", runway: 2100, airports: 2, stations: 7, passenger: 7, railKm: 212, routes: 147, spawnTol: 21, minRoadKm: 3137, streets: 30 },
  { D: THN_TRUE_SIZE, slug: 'nan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nan", spawn: "Nan", spawnElev: 50, flag: "/flags/asia/th-nan.png", registered: 1213, inside: 1192, farOutliers: 0, seats: 14, peak: [19.12826, 101.05989, 1485], lake: [18.72487, 100.86336, "อ่างเก็บน้ำน้ำแก่น label"], airport: "NNT", runway: 2000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 125, spawnTol: 21, minRoadKm: 1674, streets: 28 },
  { D: THN2_TRUE_SIZE, slug: 'narathiwat', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Narathiwat", spawn: "Narathiwat", spawnElev: 50, flag: "/flags/asia/th-narathiwat.png", registered: 1528, inside: 1465, farOutliers: 0, seats: 12, peak: [5.81204, 101.65851, 595], lake: [6.34828, 101.52938, "Satore Storage Pond label"], airport: "NAW", runway: 2500, airports: 1, stations: 6, passenger: 6, railKm: 85, routes: 92, spawnTol: 21, minRoadKm: 1246, streets: 10 },
  { D: THNBL_TRUE_SIZE, slug: 'nong-bua-lam-phu', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nong Bua Lam Phu", spawn: "Nong Bua Lamphu", spawnElev: 50, flag: "/flags/asia/th-nong-bua-lam-phu.png", registered: 617, inside: 589, farOutliers: 0, seats: 5, peak: [17.4394, 102.07735, 521], lake: [17.23092, 101.98647, "Ban Na Ang Kham reservoir label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 63, spawnTol: 21, minRoadKm: 928, streets: 1 },
  { D: THNK_TRUE_SIZE, slug: 'nong-khai', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nong Khai", spawn: "Nong Khai", spawnElev: 50, flag: "/flags/asia/th-nong-khai.png", registered: 624, inside: 581, farOutliers: 3, seats: 10, peak: [17.96986, 102.93941, 28], lake: [17.878, 102.5515, "ห้วยน้ำโมง label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 38, routes: 75, spawnTol: 21, minRoadKm: 1170, streets: 16 },
  { D: THN3_TRUE_SIZE, slug: 'nonthaburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Nonthaburi", spawn: "Mueang Nonthaburi", spawnElev: 50, flag: "/flags/asia/th-nonthaburi.png", registered: 294, inside: 277, farOutliers: 0, seats: 3, peak: [13.967, 100.4075, 28], lake: [13.92365, 100.54045, "ทะเลสาบเมืองทองธานี label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 77, routes: 116, spawnTol: 21, minRoadKm: 793, streets: 30 },
  { D: THPT_TRUE_SIZE, slug: 'pathum-thani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Pathum Thani", spawn: "Pathum Thani", spawnElev: 50, flag: "/flags/asia/th-pathum-thani.png", registered: 396, inside: 360, farOutliers: 0, seats: 6, peak: [14.0905, 100.626, 28], lake: [14.02366, 100.66351, "คลอง 3 label"], airport: "TH-0034", runway: 820, airports: 3, stations: 1, passenger: 1, railKm: 118, routes: 102, spawnTol: 21, minRoadKm: 1314, streets: 17 },
  { D: THP_TRUE_SIZE, slug: 'pattani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Pattani", spawn: "Pattani", spawnElev: 50, flag: "/flags/asia/th-pattani.png", registered: 1035, inside: 991, farOutliers: 0, seats: 11, peak: [6.71464, 101.40974, 19], lake: [6.68803, 101.53006, "ห้วยอ่างเก็บน้ำบ้านกลาพอ label"], airport: "PAN", runway: 1400, airports: 1, stations: 2, passenger: 2, railKm: 31, routes: 145, spawnTol: 21, minRoadKm: 1318, streets: 30 },
  { D: THP2_TRUE_SIZE, slug: 'phangnga', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phangnga", spawn: "Phang Nga", spawnElev: 50, flag: "/flags/asia/th-phangnga.png", registered: 615, inside: 569, farOutliers: 0, seats: 7, peak: [8.65754, 98.24, 386], lake: [8.67902, 98.25361, "หนองมูลตะกั่ว label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 65, spawnTol: 21, minRoadKm: 947, streets: 4 },
  { D: THP3_TRUE_SIZE, slug: 'phatthalung', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phatthalung", spawn: "Phatthalung", spawnElev: 50, flag: "/flags/asia/th-phatthalung.png", registered: 1189, inside: 1094, farOutliers: 0, seats: 10, peak: [7.84198, 99.99001, 44], lake: [7.78, 100.14, "Thale Noi label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 82, routes: 54, spawnTol: 21, minRoadKm: 1272, streets: 5 },
  { D: THP4_TRUE_SIZE, slug: 'phayao', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phayao", spawn: "Phayao", spawnElev: 50, flag: "/flags/asia/th-phayao.png", registered: 813, inside: 781, farOutliers: 0, seats: 8, peak: [18.84862, 100.15756, 1270], lake: [19.35378, 99.88517, "อ่างเก็บน้ำแม่ปืม label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 15, routes: 114, spawnTol: 21, minRoadKm: 1229, streets: 12 },
  { D: THP5_TRUE_SIZE, slug: 'phetchabun', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phetchabun", spawn: "Phetchabun", spawnElev: 50, flag: "/flags/asia/th-phetchabun.png", registered: 1698, inside: 1640, farOutliers: 0, seats: 10, peak: [16.89, 101.27, 1326], lake: [15.42984, 101.35976, "กุดตาเพชร label"], airport: "PHY", runway: 2100, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 199, spawnTol: 21, minRoadKm: 2546, streets: 16 },
  { D: THP6_TRUE_SIZE, slug: 'phetchaburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phetchaburi", spawn: "Phetchaburi", spawnElev: 50, flag: "/flags/asia/th-phetchaburi.png", registered: 874, inside: 866, farOutliers: 0, seats: 6, peak: [12.82484, 99.21065, 1091], lake: [12.76375, 99.6581, "อ่างเก็บน้ำห้วยผาก label"], airport: "HHQ", runway: 2100, airports: 1, stations: 2, passenger: 2, railKm: 171, routes: 109, spawnTol: 21, minRoadKm: 1371, streets: 24 },
  { D: THP7_TRUE_SIZE, slug: 'phichit', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phichit", spawn: "Phichit", spawnElev: 50, flag: "/flags/asia/th-phichit.png", registered: 869, inside: 786, farOutliers: 0, seats: 10, peak: [16.28486, 100.5595, 45], lake: [16.41027, 100.38988, "หนองพระนารถ label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 69, routes: 135, spawnTol: 21, minRoadKm: 1549, streets: 12 },
  { D: THP8_TRUE_SIZE, slug: 'phitsanulok', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phitsanulok", spawn: "Phitsanulok", spawnElev: 50, flag: "/flags/asia/th-phitsanulok.png", registered: 1174, inside: 1133, farOutliers: 0, seats: 8, peak: [17.61639, 100.79073, 1242], lake: [16.91738, 100.22951, "แม่น้ำแควน้อย label"], airport: "PHS", runway: 3000, airports: 1, stations: 4, passenger: 4, railKm: 86, routes: 168, spawnTol: 21, minRoadKm: 2169, streets: 30 },
  { D: THPNS_TRUE_SIZE, slug: 'phra-nakhon-si-ayutthaya', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phra Nakhon Si Ayutthaya", spawn: "Phra Nakhon Si Ayutthaya", spawnElev: 50, flag: "/flags/asia/th-phra-nakhon-si-ayutthaya.png", registered: 1019, inside: 976, farOutliers: 0, seats: 14, peak: [14.44314, 100.47146, 28], lake: [14.09064, 100.58516, "คลองเปรมประชากร label"], airport: "TH-0062", runway: 556, airports: 1, stations: 4, passenger: 4, railKm: 202, routes: 168, spawnTol: 21, minRoadKm: 1760, streets: 30 },
  { D: THP9_TRUE_SIZE, slug: 'phrae', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phrae", spawn: "Phrae", spawnElev: 50, flag: "/flags/asia/th-phrae.png", registered: 554, inside: 553, farOutliers: 0, seats: 7, peak: [17.99427, 99.57055, 823], lake: [18.48279, 100.24846, "อ่างเก็บน้ำแม่สอง label"], airport: "PRH", runway: 1500, airports: 1, stations: 3, passenger: 3, railKm: 198, routes: 142, spawnTol: 21, minRoadKm: 1442, streets: 25 },
  { D: THP10_TRUE_SIZE, slug: 'phuket', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Phuket", spawn: "Phuket", spawnElev: 10, flag: "/flags/asia/th-phuket.png", registered: 179, inside: 151, farOutliers: 0, seats: 2, peak: [8.08459, 98.33761, 68], lake: [7.88477, 98.33464, "อ่างเก็บน้ำบางวาด label"], airport: "HKT", runway: 3100, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 110, spawnTol: 21, minRoadKm: 449, streets: 30 },
  { D: THPB_TRUE_SIZE, slug: 'prachin-buri', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Prachin Buri", spawn: "Prachin Buri", spawnElev: 50, flag: "/flags/asia/th-prachin-buri.png", registered: 1243, inside: 1151, farOutliers: 0, seats: 19, peak: [14.2643, 101.53615, 85], lake: [14.22828, 101.41737, "อ่างเก็บน้ำเขาไม้ปล้อง label"], airport: "TH-0036", runway: 1317, airports: 3, stations: 8, passenger: 8, railKm: 97, routes: 96, spawnTol: 21, minRoadKm: 1378, streets: 13 },
  { D: THPKK_TRUE_SIZE, slug: 'prachuap-khiri-khan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Prachuap Khiri Khan", spawn: "Prachuap Khiri Khan", spawnElev: 50, flag: "/flags/asia/th-prachuap-khiri-khan.png", registered: 817, inside: 801, farOutliers: 0, seats: 5, peak: [12.4315, 99.42602, 1009], lake: [12.42644, 99.75614, "อ่างเก็บน้ำปราณบุรี label"], airport: "VTBP", runway: 2000, airports: 2, stations: 7, passenger: 7, railKm: 442, routes: 126, spawnTol: 21, minRoadKm: 1532, streets: 14 },
  { D: THR_TRUE_SIZE, slug: 'ranong', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Ranong", spawn: "Ranong", spawnElev: 50, flag: "/flags/asia/th-ranong.png", registered: 337, inside: 314, farOutliers: 0, seats: 4, peak: [10.14613, 98.74192, 28], lake: [9.87583, 98.63476, "Ranong reservoir label (no named lake in OSM extract, honest)"], airport: "UNN", runway: 2000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 42, spawnTol: 21, minRoadKm: 641, streets: 11 },
  { D: THR2_TRUE_SIZE, slug: 'ratchaburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Ratchaburi", spawn: "Ratchaburi", spawnElev: 50, flag: "/flags/asia/th-ratchaburi.png", registered: 1295, inside: 1264, farOutliers: 0, seats: 9, peak: [13.59846, 99.17343, 837], lake: [13.70478, 99.83487, "แม่น้ำแม่กลอง label"], airport: "VTPR", runway: 1479, airports: 1, stations: 4, passenger: 4, railKm: 196, routes: 167, spawnTol: 21, minRoadKm: 1750, streets: 20 },
  { D: THR3_TRUE_SIZE, slug: 'rayong', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Rayong", spawn: "Rayong", spawnElev: 50, flag: "/flags/asia/th-rayong.png", registered: 774, inside: 739, farOutliers: 0, seats: 7, peak: [12.95118, 101.75095, 777], lake: [13.01042, 101.56642, "อ่างเก็บน้ำประแสร์ label"], airport: "UTP", runway: 3505, airports: 3, stations: 1, passenger: 1, railKm: 31, routes: 107, spawnTol: 21, minRoadKm: 1606, streets: 16 },
  { D: THRE_TRUE_SIZE, slug: 'roi-et', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Roi Et", spawn: "Roi Et", spawnElev: 50, flag: "/flags/asia/th-roi-et.png", registered: 2019, inside: 1926, farOutliers: 0, seats: 19, peak: [15.9395, 103.8265, 28], lake: [15.65788, 103.36793, "Huai Chan Tai label"], airport: "ROI", runway: 2100, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 153, spawnTol: 21, minRoadKm: 2548, streets: 15 },
  { D: THSK_TRUE_SIZE, slug: 'sa-kaeo', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Sa Kaeo", spawn: "Sa Kaeo", spawnElev: 50, flag: "/flags/asia/th-sa-kaeo.png", registered: 920, inside: 882, farOutliers: 0, seats: 8, peak: [13.6735, 102.385, 28], lake: [13.40183, 102.07808, "อ่างเก็บน้ำคลองพระสะทึง label"], airport: "VTBW", runway: 1500, airports: 1, stations: 3, passenger: 3, railKm: 80, routes: 104, spawnTol: 21, minRoadKm: 1813, streets: 7 },
  { D: THSN_TRUE_SIZE, slug: 'sakon-nakhon', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Sakon Nakhon", spawn: "Sakon Nakhon", spawnElev: 50, flag: "/flags/asia/th-sakon-nakhon.png", registered: 1344, inside: 1328, farOutliers: 0, seats: 17, peak: [17.24007, 103.80064, 108], lake: [17.25, 104.15, "Nong Han label"], airport: "SNO", runway: 2600, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 122, spawnTol: 21, minRoadKm: 2277, streets: 19 },
  { D: THSP_TRUE_SIZE, slug: 'samut-prakan', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Samut Prakan", spawn: "Samut Prakan", spawnElev: 50, flag: "/flags/asia/th-samut-prakan.png", registered: 403, inside: 355, farOutliers: 0, seats: 5, peak: [13.595, 100.7055, 28], lake: [13.66087, 100.69354, "บึงบลูลากูน label"], airport: "BKK", runway: 4000, airports: 1, stations: 2, passenger: 2, railKm: 35, routes: 146, spawnTol: 21, minRoadKm: 931, streets: 30 },
  { D: THSS_TRUE_SIZE, slug: 'samut-sakhon', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Samut Sakhon", spawn: "Samut Sakhon", spawnElev: 50, flag: "/flags/asia/th-samut-sakhon.png", registered: 324, inside: 294, farOutliers: 0, seats: 2, peak: [13.58596, 100.20536, 28], lake: [13.45753, 100.27362, "Samut Sakhon reservoir label (no named lake in OSM extract, honest)"], airport: "TH-0015", runway: 792, airports: 1, stations: 1, passenger: 1, railKm: 41, routes: 101, spawnTol: 21, minRoadKm: 662, streets: 29 },
  { D: THSS2_TRUE_SIZE, slug: 'samut-songkhram', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Samut Songkhram", spawn: "Samut Songkhram", spawnElev: 50, flag: null, registered: 220, inside: 201, farOutliers: 0, seats: 2, peak: [13.36123, 99.96028, 28], lake: [13.50456, 100.00264, "Samut Songkhram reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 10, routes: 50, spawnTol: 21, minRoadKm: 319, streets: 18 },
  { D: THS_TRUE_SIZE, slug: 'saraburi', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Saraburi", spawn: "Saraburi", spawnElev: 50, flag: "/flags/asia/th-saraburi.png", registered: 1008, inside: 847, farOutliers: 0, seats: 12, peak: [14.47784, 101.07604, 29], lake: [14.82236, 100.78186, "อ่างซับเหล็ก label"], airport: "TH-0044", runway: 698, airports: 1, stations: 7, passenger: 7, railKm: 358, routes: 122, spawnTol: 21, minRoadKm: 1485, streets: 21 },
  { D: THS2_TRUE_SIZE, slug: 'satun', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Satun", spawn: "Satun", spawnElev: 50, flag: null, registered: 515, inside: 458, farOutliers: 0, seats: 6, peak: [6.93811, 100.07643, 544], lake: [6.99547, 99.9222, "สระน้ำบริเวณกิ่งอำเภอมะนัง label"], airport: "VTSA", runway: 1100, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 83, spawnTol: 21, minRoadKm: 918, streets: 25 },
  { D: THSSK_TRUE_SIZE, slug: 'si-sa-ket', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Si Sa Ket", spawn: "Si Sa Ket", spawnElev: 50, flag: "/flags/asia/th-si-sa-ket.png", registered: 2512, inside: 2464, farOutliers: 0, seats: 22, peak: [14.64291, 104.49264, 73], lake: [14.70482, 104.58732, "อ่างเก็บน้ำห้วยตามาย label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 80, routes: 161, spawnTol: 21, minRoadKm: 2376, streets: 15 },
  { D: THSB_TRUE_SIZE, slug: 'sing-buri', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Sing Buri", spawn: "Sing Buri", spawnElev: 50, flag: "/flags/asia/th-sing-buri.png", registered: 353, inside: 325, farOutliers: 0, seats: 5, peak: [14.9661, 100.33111, 28], lake: [14.92502, 100.27554, "แม้น้ำน้อย label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 65, spawnTol: 21, minRoadKm: 521, streets: 11 },
  { D: THS3_TRUE_SIZE, slug: 'songkhla', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Songkhla", spawn: "Songkhla", spawnElev: 10, flag: "/flags/asia/th-songkhla.png", registered: 2092, inside: 2021, farOutliers: 0, seats: 15, peak: [6.77586, 100.48238, 92], lake: [6.87263, 100.31053, "khlong la label"], airport: "HDY", runway: 3050, airports: 2, stations: 7, passenger: 7, railKm: 233, routes: 247, spawnTol: 21, minRoadKm: 2972, streets: 22 },
  { D: THS4_TRUE_SIZE, slug: 'sukhothai', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Sukhothai", spawn: "Sukhothai", spawnElev: 50, flag: "/flags/asia/th-sukhothai.png", registered: 761, inside: 746, farOutliers: 0, seats: 8, peak: [16.92179, 99.39987, 933], lake: [17.05283, 99.79325, "ทุ่งทะเลหลวง label"], airport: "THS", runway: 2100, airports: 1, stations: 2, passenger: 2, railKm: 23, routes: 133, spawnTol: 21, minRoadKm: 1772, streets: 17 },
  { D: THSB2_TRUE_SIZE, slug: 'suphan-buri', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Suphan Buri", spawn: "Suphan Buri", spawnElev: 50, flag: null, registered: 1318, inside: 1258, farOutliers: 0, seats: 10, peak: [15.00043, 99.30339, 842], lake: [14.78836, 99.42306, "อ่างเก็บน้ำลำตะเพิน label"], airport: "KDT", runway: 2743, airports: 1, stations: 2, passenger: 2, railKm: 36, routes: 222, spawnTol: 21, minRoadKm: 2311, streets: 16 },
  { D: THST_TRUE_SIZE, slug: 'surat-thani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Surat Thani", spawn: "Surat Thani", spawnElev: 50, flag: "/flags/asia/th-surat-thani.png", registered: 1564, inside: 1483, farOutliers: 0, seats: 18, peak: [8.73278, 99.46258, 1155], lake: [9.09453, 98.72796, "บึงห้าร้อยไร่ label"], airport: "USM", runway: 2060, airports: 2, stations: 8, passenger: 8, railKm: 220, routes: 156, spawnTol: 21, minRoadKm: 2975, streets: 27 },
  { D: THS5_TRUE_SIZE, slug: 'surin', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Surin", spawn: "Surin", spawnElev: 50, flag: "/flags/asia/th-surin.png", registered: 2626, inside: 2550, farOutliers: 0, seats: 16, peak: [14.67735, 103.27991, 60], lake: [14.80007, 103.498, "อ่างเก็บน้ำห้วยเสนง label"], airport: "PXR", runway: 1540, airports: 1, stations: 3, passenger: 3, railKm: 77, routes: 142, spawnTol: 21, minRoadKm: 2494, streets: 23 },
  { D: THT_TRUE_SIZE, slug: 'tak', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Tak", spawn: "Tak", spawnElev: 50, flag: "/flags/asia/th-tak.png", registered: 960, inside: 845, farOutliers: 0, seats: 8, peak: [17.17928, 98.81637, 1226], lake: [16.8415, 99.0201, "อ่างเก็บน้ำห้วยแม่ท้อ label"], airport: "MAQ", runway: 1500, airports: 3, stations: 0, passenger: 0, railKm: 0, routes: 90, spawnTol: 21, minRoadKm: 1737, streets: 7 },
  { D: THT2_TRUE_SIZE, slug: 'trang', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Trang", spawn: "Trang", spawnElev: 50, flag: "/flags/asia/th-trang.png", registered: 1191, inside: 1098, farOutliers: 0, seats: 9, peak: [7.26714, 99.91729, 1016], lake: [7.24862, 99.79576, "เขื่อนกักเก็บน้ำหมู่บ้าน label"], airport: "TST", runway: 2100, airports: 1, stations: 4, passenger: 4, railKm: 74, routes: 127, spawnTol: 21, minRoadKm: 1588, streets: 30 },
  { D: THT3_TRUE_SIZE, slug: 'trat', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Trat", spawn: "Trat", spawnElev: 50, flag: "/flags/asia/th-trat.png", registered: 710, inside: 608, farOutliers: 0, seats: 6, peak: [11.96237, 102.77631, 558], lake: [12.53289, 102.62842, "คลองโสน label"], airport: "TDX", runway: 1798, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 49, spawnTol: 21, minRoadKm: 764, streets: 3 },
  { D: THUR_TRUE_SIZE, slug: 'ubon-ratchathani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Ubon Ratchathani", spawn: "Ubon Ratchathani", spawnElev: 130, flag: "/flags/asia/th-ubon-ratchathani.png", registered: 2525, inside: 2370, farOutliers: 0, seats: 23, peak: [15.63615, 105.27686, 55], lake: [15.41839, 104.81243, "Nong Chang Yai label"], airport: "UBP", runway: 3002, airports: 1, stations: 1, passenger: 1, railKm: 39, routes: 217, spawnTol: 21, minRoadKm: 3191, streets: 30 },
  { D: THUT_TRUE_SIZE, slug: 'udon-thani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Udon Thani", spawn: "Udon Thani", spawnElev: 50, flag: "/flags/asia/th-udon-thani.png", registered: 1619, inside: 1550, farOutliers: 0, seats: 19, peak: [17.5474, 102.95584, 28], lake: [17.17244, 103.03013, "ทะเลบัวแดง label"], airport: "UTH", runway: 3048, airports: 2, stations: 3, passenger: 3, railKm: 113, routes: 208, spawnTol: 21, minRoadKm: 3021, streets: 30 },
  { D: THUT2_TRUE_SIZE, slug: 'uthai-thani', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Uthai Thani", spawn: "Uthai Thani", spawnElev: 50, flag: "/flags/asia/th-uthai-thani.png", registered: 761, inside: 700, farOutliers: 0, seats: 7, peak: [15.01753, 99.47587, 471], lake: [15.28939, 100.0245, "Uthai Thani reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 69, spawnTol: 21, minRoadKm: 918, streets: 4 },
  { D: THU_TRUE_SIZE, slug: 'uttaradit', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Uttaradit", spawn: "Uttaradit", spawnElev: 50, flag: "/flags/asia/th-uttaradit.png", registered: 669, inside: 654, farOutliers: 0, seats: 9, peak: [18.12195, 100.92198, 625], lake: [17.88695, 100.33733, "แม่รี label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 116, routes: 130, spawnTol: 21, minRoadKm: 1552, streets: 12 },
  { D: THY_TRUE_SIZE, slug: 'yala', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Yala", spawn: "Yala", spawnElev: 50, flag: "/flags/asia/th-yala.png", registered: 1189, inside: 1175, farOutliers: 0, seats: 7, peak: [6.157, 101.2185, 28], lake: [6.44995, 101.28128, "Yala reservoir label (no named lake in OSM extract, honest)"], airport: "BTZ", runway: 1800, airports: 2, stations: 2, passenger: 2, railKm: 35, routes: 94, spawnTol: 21, minRoadKm: 1142, streets: 29 },
  { D: THY2_TRUE_SIZE, slug: 'yasothon', iso: 'TH', country: "Thailand", kind: "province", captype: "Provincial capital", name: "Yasothon", spawn: "Yasothon", spawnElev: 50, flag: "/flags/asia/th-yasothon.png", registered: 709, inside: 692, farOutliers: 0, seats: 8, peak: [16.16897, 104.7724, 88], lake: [15.5427, 104.30141, "Klong Saeng label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 1006, streets: 4 },
  { D: LAA_TRUE_SIZE, slug: 'attapu', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Attapu", spawn: "Attapeu", spawnElev: 200, flag: null, registered: 263, inside: 258, farOutliers: 0, seats: 4, peak: [14.74772, 106.9422, 65], lake: [15.14606, 106.81448, "ເຊກອງ label"], airport: "AOU", runway: 1813, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 455, streets: 0 },
  { D: LAB_TRUE_SIZE, slug: 'bokeo', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Bokeo", spawn: "Ban Houayxay", spawnElev: 200, flag: null, registered: 399, inside: 376, farOutliers: 0, seats: 0, peak: [19.88351, 100.50119, 1275], lake: [20.18, 100.4178, "Ban Houayxay reservoir label (no named lake in OSM extract, honest)"], airport: "BOR", runway: 2700, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 28, spawnTol: 21, minRoadKm: 446, streets: 4 },
  { D: LAB2_TRUE_SIZE, slug: 'bolikhamxai', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Bolikhamxai", spawn: "Pakxan", spawnElev: 200, flag: null, registered: 615, inside: 609, farOutliers: 0, seats: 3, peak: [18.79627, 104.1263, 1332], lake: [18.26123, 104.57195, "Theun Hinboun label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 13, spawnTol: 21, minRoadKm: 834, streets: 2 },
  { D: LAC_TRUE_SIZE, slug: 'champasak', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Champasak", spawn: "Pakse", spawnElev: 100, flag: null, registered: 1108, inside: 1100, farOutliers: 0, seats: 3, peak: [15.16649, 106.26401, 1066], lake: [15.03313, 106.78759, "Houay Ho label"], airport: "PKZ", runway: 2400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 20, spawnTol: 21, minRoadKm: 1216, streets: 2 },
  { D: LAH_TRUE_SIZE, slug: 'houaphan', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Houaphan", spawn: "Xam Nua", spawnElev: 1200, flag: null, registered: 1343, inside: 1304, farOutliers: 0, seats: 5, peak: [20.46993, 103.70618, 1340], lake: [20.3264, 104.045, "Xam Nua reservoir label (no named lake in OSM extract, honest)"], airport: "NEU", runway: 1132, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 1193, streets: 0 },
  { D: LAK_TRUE_SIZE, slug: 'khammouan', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Khammouan", spawn: "Thakhèk", spawnElev: 200, flag: null, registered: 946, inside: 925, farOutliers: 0, seats: 1, peak: [18.15777, 105.41265, 1714], lake: [17.86412, 104.5164, "Nam Hinboun label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 7, routes: 14, spawnTol: 21, minRoadKm: 644, streets: 15 },
  { D: LALN_TRUE_SIZE, slug: 'louang-namtha', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Louang Namtha", spawn: "Luang Namtha", spawnElev: 200, flag: null, registered: 508, inside: 502, farOutliers: 0, seats: 3, peak: [20.926, 101.148, 65], lake: [20.8586, 101.40188, "Luang Namtha reservoir label (no named lake in OSM extract, honest)"], airport: "LXG", runway: 1600, airports: 1, stations: 0, passenger: 0, railKm: 39, routes: 10, spawnTol: 21, minRoadKm: 514, streets: 0 },
  { D: LAL_TRUE_SIZE, slug: 'louangphrabang', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Louangphrabang", spawn: "Luang Prabang", spawnElev: 300, flag: null, registered: 1732, inside: 1713, farOutliers: 0, seats: 1, peak: [19.65852, 102.39582, 1659], lake: [19.73636, 102.26225, "Nam Khan 3 Reservoir label"], airport: "LPQ", runway: 2500, airports: 1, stations: 1, passenger: 1, railKm: 96, routes: 26, spawnTol: 21, minRoadKm: 952, streets: 24 },
  { D: LAO_TRUE_SIZE, slug: 'oudomxai', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Oudômxai", spawn: "Muang Xay", spawnElev: 200, flag: null, registered: 886, inside: 860, farOutliers: 0, seats: 1, peak: [20.74724, 102.34789, 1381], lake: [20.78376, 102.11279, "Nam Phak River label"], airport: "ODY", runway: 1594, airports: 1, stations: 1, passenger: 1, railKm: 130, routes: 9, spawnTol: 21, minRoadKm: 781, streets: 1 },
  { D: LAP_TRUE_SIZE, slug: 'phongsali', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Phôngsali", spawn: "Phôngsali", spawnElev: 1400, flag: null, registered: 933, inside: 920, farOutliers: 0, seats: 2, peak: [21.20175, 102.02194, 1274], lake: [21.5908, 102.1003, "Phôngsali reservoir label (no named lake in OSM extract, honest)"], airport: "PCQ", runway: 887, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 541, streets: 0 },
  { D: LAS_TRUE_SIZE, slug: 'saravan', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Saravan", spawn: "Salavan", spawnElev: 200, flag: null, registered: 888, inside: 868, farOutliers: 1, seats: 0, peak: [15.9095, 106.2485, 65], lake: [15.62652, 106.41744, "Salavan reservoir label (no named lake in OSM extract, honest)"], airport: "VNA", runway: 1534, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 734, streets: 0 },
  { D: LAS2_TRUE_SIZE, slug: 'savannakhet', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Savannakhét", spawn: "Savannakhet", spawnElev: 140, flag: null, registered: 1935, inside: 1870, farOutliers: 0, seats: 2, peak: [16.90712, 106.26809, 984], lake: [16.29911, 106.18779, "Xe Tanouan label"], airport: "ZVK", runway: 1633, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 1469, streets: 21 },
  { D: LAV_TRUE_SIZE, slug: 'vientiane', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Vientiane", spawn: "Muang Phôn-Hông", spawnElev: 200, flag: "/flags/asia/la-vientiane.png", registered: 923, inside: 913, farOutliers: 0, seats: 2, peak: [18.98076, 103.15161, 2115], lake: [18.58649, 101.96439, "ອ່າງນໍ້າຕົງ label"], airport: "LA-0010", runway: 1910, airports: 1, stations: 3, passenger: 3, railKm: 156, routes: 24, spawnTol: 21, minRoadKm: 1487, streets: 1 },
  { D: LAVP_TRUE_SIZE, slug: 'vientiane-prefecture', iso: 'LA', country: "Laos", kind: "capital city", captype: "National capital", name: "Vientiane [prefecture]", spawn: "Vientiane", spawnElev: 170, flag: null, registered: 365, inside: 335, farOutliers: 0, seats: 0, peak: [18.1215, 102.5645, 65], lake: [17.91265, 102.62896, "ຫນອງບົວໄໝ່ label"], airport: "VTE", runway: 3000, airports: 2, stations: 0, passenger: 0, railKm: 110, routes: 62, spawnTol: 21, minRoadKm: 922, streets: 30 },
  { D: LAX_TRUE_SIZE, slug: 'xaignabouri', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Xaignabouri", spawn: "Sainyabuli", spawnElev: 200, flag: null, registered: 650, inside: 638, farOutliers: 0, seats: 1, peak: [17.73015, 101.00738, 1590], lake: [19.28708, 101.82306, "Mekong label"], airport: "ZBY", runway: 1006, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 1270, streets: 0 },
  { D: LAX2_TRUE_SIZE, slug: 'xiangkhoang', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Xiangkhoang", spawn: "Muang Phônsavan", spawnElev: 1100, flag: null, registered: 1263, inside: 1230, farOutliers: 0, seats: 1, peak: [19.13653, 103.194, 2114], lake: [19.24861, 103.26216, "Nam Ngiep 2 Reservoir label"], airport: "XKH", runway: 2608, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 9, spawnTol: 21, minRoadKm: 750, streets: 1 },
  { D: LAX3_TRUE_SIZE, slug: 'xekong', iso: 'LA', country: "Laos", kind: "province", captype: "Provincial capital", name: "Xékong", spawn: "Sekong", spawnElev: 200, flag: null, registered: 466, inside: 448, farOutliers: 0, seats: 1, peak: [15.6145, 106.979, 65], lake: [15.88875, 106.90527, "ເຊກອງ label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 386, streets: 1 },
  { D: KHB_TRUE_SIZE, slug: 'batdambang', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Batdâmbâng", spawn: "Battambang", spawnElev: 20, flag: null, registered: 1029, inside: 1012, farOutliers: 0, seats: 10, peak: [12.88092, 102.93876, 41], lake: [13.05, 103.65, "Tonle Sap label"], airport: "BBM", runway: 1600, airports: 1, stations: 5, passenger: 5, railKm: 117, routes: 68, spawnTol: 21, minRoadKm: 1656, streets: 30 },
  { D: KHBM_TRUE_SIZE, slug: 'banteay-meanchey', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Bântéay Méanchey", spawn: "Sisophon", spawnElev: 30, flag: null, registered: 628, inside: 556, farOutliers: 0, seats: 7, peak: [13.8235, 102.8725, 22], lake: [13.80505, 103.29657, "អាងត្រពាំងថ្ម label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 76, routes: 20, spawnTol: 21, minRoadKm: 1117, streets: 5 },
  { D: KHKK_TRUE_SIZE, slug: 'kaoh-kong', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kaôh Kong", spawn: "Koh Kong", spawnElev: 30, flag: null, registered: 217, inside: 172, farOutliers: 0, seats: 6, peak: [11.18263, 104.08208, 124], lake: [11.85522, 102.86789, "Stoeng Chhay Areng label"], airport: "DSY", runway: 3200, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 11, spawnTol: 21, minRoadKm: 751, streets: 2 },
  { D: KHK_TRUE_SIZE, slug: 'kep', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kep", spawn: "Kep", spawnElev: 30, flag: null, registered: 28, inside: 25, farOutliers: 0, seats: 1, peak: [10.54053, 104.31071, 73], lake: [10.39291, 104.31672, "Kep reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 26, routes: 4, spawnTol: 21, minRoadKm: 50, streets: 2 },
  { D: KHKP_TRUE_SIZE, slug: 'krong-pailin', iso: 'KH', country: "Cambodia", kind: "municipality", captype: "Municipal capital", name: "Krong Pailin", spawn: "Pailin", spawnElev: 30, flag: null, registered: 44, inside: 44, farOutliers: 0, seats: 1, peak: [12.98028, 102.61008, 22], lake: [12.75895, 102.60928, "Pailin reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 6, spawnTol: 21, minRoadKm: 205, streets: 1 },
  { D: KHKPS_TRUE_SIZE, slug: 'krong-preah-sihanouk', iso: 'KH', country: "Cambodia", kind: "municipality", captype: "Municipal capital", name: "Krong Preah Sihanouk", spawn: "Sihanoukville", spawnElev: 30, flag: null, registered: 143, inside: 116, farOutliers: 0, seats: 2, peak: [10.52453, 103.72975, 34], lake: [10.7515, 103.87017, "Beong Tatrav label"], airport: "KOS", runway: 2500, airports: 1, stations: 2, passenger: 2, railKm: 58, routes: 35, spawnTol: 21, minRoadKm: 266, streets: 30 },
  { D: KHK2_TRUE_SIZE, slug: 'kracheh', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Krâchéh", spawn: "Kratié", spawnElev: 30, flag: null, registered: 338, inside: 336, farOutliers: 0, seats: 2, peak: [12.70255, 106.02425, 17], lake: [12.30599, 105.79035, "បឹងធំ label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 15, spawnTol: 21, minRoadKm: 936, streets: 5 },
  { D: KHKC_TRUE_SIZE, slug: 'kampong-cham', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kâmpóng Cham", spawn: "Kampong Cham", spawnElev: 30, flag: null, registered: 952, inside: 943, farOutliers: 0, seats: 8, peak: [12.1552, 105.28025, 22], lake: [12.26239, 105.55795, "ទន្លេ​មេគង្គ label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 2182, streets: 11 },
  { D: KHKC2_TRUE_SIZE, slug: 'kampong-chhnang', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kâmpóng Chhnang", spawn: "Kampong Chhnang", spawnElev: 30, flag: null, registered: 492, inside: 476, farOutliers: 0, seats: 2, peak: [12.49896, 104.41612, 83], lake: [12.23243, 104.70302, "បឹងអាលំ label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 80, routes: 15, spawnTol: 21, minRoadKm: 940, streets: 7 },
  { D: KHKS_TRUE_SIZE, slug: 'kampong-sp', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kâmpóng Spœ", spawn: "Kampong Speu", spawnElev: 30, flag: null, registered: 750, inside: 721, farOutliers: 0, seats: 5, peak: [12.03, 104.17, 1360], lake: [11.67707, 103.97828, "អាងស្តុកទឹកតាសាល label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 11, routes: 15, spawnTol: 21, minRoadKm: 1007, streets: 5 },
  { D: KHKT_TRUE_SIZE, slug: 'kampong-thum', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kâmpóng Thum", spawn: "Kampong Thom", spawnElev: 30, flag: null, registered: 688, inside: 646, farOutliers: 0, seats: 4, peak: [12.91382, 105.03011, 22], lake: [12.82805, 104.30999, "បឹង​ទន្លេ​ឆ្មា label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 12, spawnTol: 21, minRoadKm: 1046, streets: 4 },
  { D: KHK3_TRUE_SIZE, slug: 'kampot', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kâmpôt", spawn: "Kampot", spawnElev: 30, flag: null, registered: 451, inside: 431, farOutliers: 0, seats: 5, peak: [10.90421, 103.95761, 811], lake: [10.52371, 104.66547, "Kinh Vĩnh Tế label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 84, routes: 24, spawnTol: 21, minRoadKm: 571, streets: 14 },
  { D: KHK4_TRUE_SIZE, slug: 'kandal', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Kândal", spawn: "Ta Khmau", spawnElev: 30, flag: null, registered: 573, inside: 563, farOutliers: 0, seats: 6, peak: [11.66558, 104.74865, 30], lake: [11.62085, 104.90257, "ទន្លេ​សាប label"], airport: "KTI", runway: 4000, airports: 1, stations: 0, passenger: 0, railKm: 23, routes: 54, spawnTol: 21, minRoadKm: 1384, streets: 30 },
  { D: KHMK_TRUE_SIZE, slug: 'mondol-kiri', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Môndól Kiri", spawn: "Sen Monorom", spawnElev: 800, flag: null, registered: 185, inside: 177, farOutliers: 0, seats: 2, peak: [12.46421, 107.3125, 772], lake: [13.29844, 107.47649, "ព្រែកណាមលៀវ label"], airport: "MWV", runway: 1237, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 8, spawnTol: 21, minRoadKm: 364, streets: 1 },
  { D: KHOMC_TRUE_SIZE, slug: 'otdar-mean-chey', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Otdar Mean Chey", spawn: "Samraong", spawnElev: 30, flag: null, registered: 194, inside: 131, farOutliers: 0, seats: 2, peak: [14.08548, 103.70653, 22], lake: [14.27175, 103.51761, "Samraong reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 21, minRoadKm: 680, streets: 1 },
  { D: KHPP_TRUE_SIZE, slug: 'phnom-penh', iso: 'KH', country: "Cambodia", kind: "capital city", captype: "National capital", name: "Phnom Penh", spawn: "Phnom Penh", spawnElev: 10, flag: null, registered: 224, inside: 135, farOutliers: 0, seats: 4, peak: [11.55148, 104.81367, 22], lake: [11.46509, 104.89816, "ព្រែកត្នោត label"], airport: "PNH", runway: 3000, airports: 1, stations: 6, passenger: 6, railKm: 42, routes: 203, spawnTol: 21, minRoadKm: 844, streets: 30 },
  { D: KHP_TRUE_SIZE, slug: 'pouthisat', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Pouthisat", spawn: "Pursat", spawnElev: 30, flag: null, registered: 712, inside: 707, farOutliers: 0, seats: 3, peak: [12.155, 103.04325, 1288], lake: [12.09462, 102.73433, "คลองสะพานหิน label"], airport: "KZD", runway: 1463, airports: 1, stations: 1, passenger: 1, railKm: 75, routes: 13, spawnTol: 21, minRoadKm: 1498, streets: 10 },
  { D: KHPV_TRUE_SIZE, slug: 'preah-vihear', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Preah Vihéar", spawn: "Tbeng Meanchey", spawnElev: 30, flag: null, registered: 227, inside: 212, farOutliers: 0, seats: 3, peak: [13.75621, 105.22738, 22], lake: [13.63422, 105.2674, "Ang Reservoir label"], airport: "OMY", runway: 1644, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 24, spawnTol: 21, minRoadKm: 1066, streets: 3 },
  { D: KHPV2_TRUE_SIZE, slug: 'prey-veng', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Prey Vêng", spawn: "Prey Veng", spawnElev: 30, flag: null, registered: 769, inside: 740, farOutliers: 0, seats: 8, peak: [11.32012, 105.50878, 22], lake: [11.32078, 105.34995, "បឹងខ្សាច់ស label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 632, streets: 2 },
  { D: KHR_TRUE_SIZE, slug: 'rotanokiri', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Rôtânôkiri", spawn: "Banlung", spawnElev: 350, flag: null, registered: 338, inside: 330, farOutliers: 0, seats: 7, peak: [13.935, 107.0825, 102], lake: [14.00438, 106.98178, "ទន្លេសាន label"], airport: "RBE", runway: 1200, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 16, spawnTol: 21, minRoadKm: 595, streets: 17 },
  { D: KHS_TRUE_SIZE, slug: 'siemreab', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Siemréab", spawn: "Siem Reap", spawnElev: 20, flag: null, registered: 1059, inside: 1036, farOutliers: 1, seats: 8, peak: [13.65866, 104.15463, 122], lake: [13.32741, 103.80659, "Baray Prasat Chedei   (Ancient Reservoir) label"], airport: "SAI", runway: 3605, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 66, spawnTol: 21, minRoadKm: 1678, streets: 30 },
  { D: KHST_TRUE_SIZE, slug: 'stng-treng', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Stœng Trêng", spawn: "Stung Treng", spawnElev: 30, flag: null, registered: 171, inside: 151, farOutliers: 0, seats: 2, peak: [13.853, 106.096, 22], lake: [13.74664, 106.58368, "ទន្លេសាន label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 10, spawnTol: 21, minRoadKm: 746, streets: 9 },
  { D: KHSR_TRUE_SIZE, slug: 'svay-rieng', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Svay Rieng", spawn: "Svay Rieng", spawnElev: 30, flag: null, registered: 471, inside: 446, farOutliers: 1, seats: 3, peak: [11.3127, 105.81984, 22], lake: [10.99785, 105.79935, "Svay Rieng reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 22, spawnTol: 21, minRoadKm: 547, streets: 5 },
  { D: KHT_TRUE_SIZE, slug: 'takev', iso: 'KH', country: "Cambodia", kind: "province", captype: "Provincial capital", name: "Takêv", spawn: "Takeo", spawnElev: 30, flag: null, registered: 541, inside: 524, farOutliers: 0, seats: 3, peak: [10.78089, 104.99766, 46], lake: [10.92655, 105.02305, "ព្រែកមាត់ជ្រូក label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 66, routes: 11, spawnTol: 21, minRoadKm: 483, streets: 1 },
  { D: VNAG_TRUE_SIZE, slug: 'an-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "An Giang", spawn: "Long Xuyên", spawnElev: 50, flag: null, registered: 517, inside: 508, farOutliers: 0, seats: 10, peak: [10.4972, 104.9793, 529], lake: [10.19829, 105.21351, "Kinh Rạch Giá - Long Xuyên label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 115, spawnTol: 21, minRoadKm: 1692, streets: 30 },
  { D: VNBRV_TRUE_SIZE, slug: 'ba-ria-vung-tau', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bà Rịa - Vũng Tàu", spawn: "Vũng Tàu", spawnElev: 50, flag: null, registered: 200, inside: 166, farOutliers: 0, seats: 7, peak: [10.5569, 107.1328, 378], lake: [10.47675, 107.3658, "Sông Ray label"], airport: "VTG", runway: 1812, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 208, spawnTol: 21, minRoadKm: 1593, streets: 30 },
  { D: VNBD_TRUE_SIZE, slug: 'binh-duong', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bình Dương", spawn: "Thủ Dầu Một", spawnElev: 50, flag: null, registered: 391, inside: 391, farOutliers: 0, seats: 4, peak: [11.38696, 106.39195, 71], lake: [11.10819, 106.59211, "Sông Thị Tính label"], airport: null, runway: 0, airports: 0, stations: 1, passenger: 1, railKm: 26, routes: 294, spawnTol: 21, minRoadKm: 2108, streets: 30 },
  { D: VNBP_TRUE_SIZE, slug: 'binh-phuoc', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bình Phước", spawn: "Đồng Xoài", spawnElev: 50, flag: null, registered: 471, inside: 470, farOutliers: 0, seats: 5, peak: [12.23416, 107.23534, 602], lake: [11.41267, 106.82767, "Hồ Suối Giai label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 90, spawnTol: 21, minRoadKm: 2223, streets: 29 },
  { D: VNBT_TRUE_SIZE, slug: 'binh-thuan', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bình Thuận", spawn: "Phan Thiết", spawnElev: 50, flag: null, registered: 351, inside: 345, farOutliers: 0, seats: 7, peak: [11.55061, 108.64383, 1146], lake: [11.07316, 108.40761, "Bàu Trắng label"], airport: "VN-0085", runway: 3048, airports: 1, stations: 3, passenger: 3, railKm: 204, routes: 88, spawnTol: 21, minRoadKm: 1893, streets: 29 },
  { D: VNBI_TRUE_SIZE, slug: 'binh-inh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bình Định", spawn: "Qui Nhon", spawnElev: 50, flag: null, registered: 663, inside: 658, farOutliers: 0, seats: 10, peak: [13.63273, 108.83152, 842], lake: [14.57338, 108.89501, "Sông An Lão label"], airport: "UIH", runway: 3051, airports: 1, stations: 7, passenger: 7, railKm: 160, routes: 166, spawnTol: 21, minRoadKm: 2195, streets: 30 },
  { D: VNBL_TRUE_SIZE, slug: 'bac-lieu', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bạc Liêu", spawn: "Bạc Liêu", spawnElev: 50, flag: null, registered: 240, inside: 240, farOutliers: 0, seats: 6, peak: [9.309, 105.574, 28], lake: [9.50017, 105.52818, "Kinh Quản Lộ - Phụng Hiệp label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 75, spawnTol: 21, minRoadKm: 726, streets: 30 },
  { D: VNBG_TRUE_SIZE, slug: 'bac-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bắc Giang", spawn: "Bắc Giang", spawnElev: 50, flag: null, registered: 1298, inside: 1298, farOutliers: 0, seats: 8, peak: [21.20853, 106.54349, 466], lake: [21.37787, 106.39972, "Hồ Cây Đa label"], airport: "VVKP", runway: 2204, airports: 1, stations: 5, passenger: 5, railKm: 112, routes: 118, spawnTol: 21, minRoadKm: 2076, streets: 30 },
  { D: VNBN_TRUE_SIZE, slug: 'bac-ninh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bắc Ninh", spawn: "Bắc Ninh", spawnElev: 50, flag: null, registered: 562, inside: 551, farOutliers: 0, seats: 6, peak: [21.11337, 106.00824, 32], lake: [21.12871, 105.97531, "Hồ câu Đầm sen Từ Sơn label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 23, routes: 262, spawnTol: 21, minRoadKm: 1238, streets: 30 },
  { D: VNBT2_TRUE_SIZE, slug: 'ben-tre', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Bến Tre", spawn: "Bến Tre", spawnElev: 50, flag: null, registered: 543, inside: 485, farOutliers: 0, seats: 7, peak: [10.081, 106.3765, 28], lake: [9.95025, 106.55686, "Rạch Băng Cung label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 92, spawnTol: 21, minRoadKm: 1294, streets: 30 },
  { D: VNCT_TRUE_SIZE, slug: 'can-tho', iso: 'VN', country: "Vietnam", kind: "municipality", captype: "Municipal capital", name: "Can Tho", spawn: "Cần Thơ", spawnElev: 5, flag: null, registered: 257, inside: 255, farOutliers: 0, seats: 8, peak: [10.2455, 105.578, 28], lake: [10.20426, 105.3857, "Kinh Bốn Tổng label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 80, spawnTol: 21, minRoadKm: 806, streets: 30 },
  { D: VNCB_TRUE_SIZE, slug: 'cao-bang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Cao Bằng", spawn: "Cao Bằng", spawnElev: 50, flag: null, registered: 1146, inside: 1035, farOutliers: 0, seats: 12, peak: [22.72758, 105.59076, 1483], lake: [22.71668, 106.20809, "Hồ Khuổi Khoán label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 39, spawnTol: 21, minRoadKm: 1466, streets: 30 },
  { D: VNCM_TRUE_SIZE, slug: 'ca-mau', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Cà Mau", spawn: "Cà Mau", spawnElev: 50, flag: null, registered: 260, inside: 254, farOutliers: 0, seats: 8, peak: [8.99819, 105.04267, 28], lake: [8.68955, 105.10284, "Rạch Đường Kéo label"], airport: "CAH", runway: 1500, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 92, spawnTol: 21, minRoadKm: 1299, streets: 30 },
  { D: VNGL_TRUE_SIZE, slug: 'gia-lai', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Gia Lai", spawn: "Pleiku", spawnElev: 770, flag: null, registered: 947, inside: 947, farOutliers: 0, seats: 12, peak: [14.321, 108.39758, 1311], lake: [13.33936, 107.65576, "Sông Ia Lốp label"], airport: "PXU", runway: 2400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 145, spawnTol: 21, minRoadKm: 2466, streets: 30 },
  { D: VNHN_TRUE_SIZE, slug: 'ha-noi', iso: 'VN', country: "Vietnam", kind: "capital city", captype: "National capital", name: "Ha Noi", spawn: "Hanoi", spawnElev: 10, flag: null, registered: 901, inside: 900, farOutliers: 0, seats: 27, peak: [21.058, 105.36735, 972], lake: [20.74546, 105.7083, "Hồ Bán Nguyệt label"], airport: "HAN", runway: 3800, airports: 3, stations: 8, passenger: 8, railKm: 274, routes: 894, spawnTol: 22, minRoadKm: 3986, streets: 30 },
  { D: VNHT_TRUE_SIZE, slug: 'ha-tinh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Ha Tinh", spawn: "Hà Tĩnh", spawnElev: 50, flag: null, registered: 1736, inside: 1664, farOutliers: 0, seats: 10, peak: [18.52908, 105.1959, 1018], lake: [18.45668, 105.78285, "Sông Nghèn label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 90, routes: 137, spawnTol: 21, minRoadKm: 2588, streets: 30 },
  { D: VNHG_TRUE_SIZE, slug: 'hau-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Hau Giang", spawn: "Vị Thanh", spawnElev: 50, flag: null, registered: 464, inside: 461, farOutliers: 0, seats: 10, peak: [9.855, 105.635, 28], lake: [10.01126, 105.70942, "Sông Cần Thơ label"], airport: "VCA", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 183, spawnTol: 21, minRoadKm: 1378, streets: 30 },
  { D: VNHG2_TRUE_SIZE, slug: 'ha-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Hà Giang", spawn: "Hà Giang", spawnElev: 150, flag: null, registered: 1009, inside: 987, farOutliers: 0, seats: 11, peak: [22.77315, 104.56882, 1821], lake: [23.25546, 105.28595, "Hồ Há Búa Đa label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 1684, streets: 27 },
  { D: VNHN2_TRUE_SIZE, slug: 'ha-nam', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Hà Nam", spawn: "Phủ Lý", spawnElev: 50, flag: null, registered: 289, inside: 285, farOutliers: 0, seats: 5, peak: [20.58696, 105.97443, 18], lake: [20.54322, 105.93547, "Hồ Vực Kiều label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 44, routes: 114, spawnTol: 21, minRoadKm: 1123, streets: 30 },
  { D: VNHB_TRUE_SIZE, slug: 'hoa-binh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Hòa Bình", spawn: "Hòa Bình", spawnElev: 50, flag: null, registered: 536, inside: 534, farOutliers: 0, seats: 8, peak: [20.93946, 104.96408, 1065], lake: [20.83903, 105.33653, "Hồ Dè label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 1029, streets: 30 },
  { D: VNHD_TRUE_SIZE, slug: 'hai-duong', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Hải Dương", spawn: "Hải Dương", spawnElev: 50, flag: null, registered: 378, inside: 377, farOutliers: 0, seats: 10, peak: [21.02041, 106.50592, 61], lake: [20.85142, 106.54297, "Sông Lạch Tray label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 102, routes: 167, spawnTol: 21, minRoadKm: 1494, streets: 30 },
  { D: VNHP_TRUE_SIZE, slug: 'hai-phong', iso: 'VN', country: "Vietnam", kind: "municipality", captype: "Municipal capital", name: "Hải Phòng", spawn: "Haiphong", spawnElev: 10, flag: null, registered: 341, inside: 289, farOutliers: 0, seats: 6, peak: [20.7644, 106.51845, 36], lake: [20.69961, 106.52443, "Sông Thái Bình label"], airport: "HPH", runway: 3050, airports: 2, stations: 2, passenger: 2, railKm: 35, routes: 242, spawnTol: 21, minRoadKm: 1086, streets: 30 },
  { D: VNHCM_TRUE_SIZE, slug: 'ho-chi-minh-city', iso: 'VN', country: "Vietnam", kind: "municipality", captype: "Municipal capital", name: "Hồ Chí Minh city", spawn: "Ho Chi Minh City", spawnElev: 10, flag: null, registered: 526, inside: 499, farOutliers: 0, seats: 19, peak: [10.58154, 106.82362, 28], lake: [11.02792, 106.58399, "Sông Sài Gòn label"], airport: "SGN", runway: 3800, airports: 1, stations: 8, passenger: 8, railKm: 76, routes: 830, spawnTol: 21, minRoadKm: 2768, streets: 30 },
  { D: VNKH_TRUE_SIZE, slug: 'khanh-hoa', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Khánh Hòa", spawn: "Nha Trang", spawnElev: 10, flag: null, registered: 345, inside: 330, farOutliers: 0, seats: 6, peak: [12.47759, 108.70658, 1546], lake: [12.45065, 109.24332, "Hồ Tiên Du label"], airport: "CXR", runway: 3048, airports: 1, stations: 5, passenger: 5, railKm: 154, routes: 146, spawnTol: 21, minRoadKm: 1560, streets: 30 },
  { D: VNKG_TRUE_SIZE, slug: 'kien-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Kiên Giang", spawn: "Rạch Giá", spawnElev: 50, flag: null, registered: 423, inside: 391, farOutliers: 0, seats: 12, peak: [10.37771, 104.03881, 424], lake: [10.09904, 105.20365, "Kinh Tròn label"], airport: "PQC", runway: 3300, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 142, spawnTol: 21, minRoadKm: 1581, streets: 30 },
  { D: VNKT_TRUE_SIZE, slug: 'kon-tum', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Kon Tum", spawn: "Kon Tum", spawnElev: 540, flag: null, registered: 576, inside: 576, farOutliers: 0, seats: 7, peak: [15.07, 107.98, 1948], lake: [14.67729, 107.95284, "Dak Psi 5 label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 58, spawnTol: 21, minRoadKm: 1724, streets: 30 },
  { D: VNLC_TRUE_SIZE, slug: 'lai-chau', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Lai Chau", spawn: "Lai Châu", spawnElev: 50, flag: null, registered: 724, inside: 709, farOutliers: 0, seats: 4, peak: [21.93537, 103.5368, 2287], lake: [22.38966, 103.46866, "Hồ Thuỷ Sơn label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 43, spawnTol: 21, minRoadKm: 1293, streets: 28 },
  { D: VNLA_TRUE_SIZE, slug: 'long-an', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Long An", spawn: "Tân An", spawnElev: 50, flag: null, registered: 474, inside: 464, farOutliers: 0, seats: 11, peak: [10.717, 106.132, 28], lake: [10.82523, 106.37663, "Sông Vàm Cỏ Đông label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 252, spawnTol: 21, minRoadKm: 2120, streets: 30 },
  { D: VNLC2_TRUE_SIZE, slug: 'lao-cai', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Lào Cai", spawn: "Lào Cai", spawnElev: 100, flag: null, registered: 1420, inside: 1392, farOutliers: 0, seats: 8, peak: [22.13358, 103.70669, 2360], lake: [22.24995, 103.89211, "Hồ Séo Chong Hô label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 195, routes: 107, spawnTol: 21, minRoadKm: 2218, streets: 30 },
  { D: VNLO_TRUE_SIZE, slug: 'lam-ong', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Lâm Đồng", spawn: "Ðà Lạt", spawnElev: 1500, flag: null, registered: 615, inside: 613, farOutliers: 0, seats: 11, peak: [12.09122, 108.66238, 1715], lake: [11.5792, 108.00782, "Hồ 1 label"], airport: "DLI", runway: 3250, airports: 1, stations: 1, passenger: 1, railKm: 7, routes: 156, spawnTol: 21, minRoadKm: 2065, streets: 30 },
  { D: VNLS_TRUE_SIZE, slug: 'lang-son', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Lạng Sơn", spawn: "Lạng Sơn", spawnElev: 50, flag: null, registered: 1365, inside: 1275, farOutliers: 0, seats: 10, peak: [21.67157, 107.1776, 1156], lake: [21.53016, 106.18041, "Hồ Chiến Thắng label"], airport: null, runway: 0, airports: 0, stations: 7, passenger: 7, railKm: 149, routes: 80, spawnTol: 21, minRoadKm: 2004, streets: 30 },
  { D: VNNI_TRUE_SIZE, slug: 'nam-inh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Nam Định", spawn: "Nam Định", spawnElev: 50, flag: null, registered: 378, inside: 365, farOutliers: 0, seats: 9, peak: [20.32875, 106.07638, 16], lake: [20.22195, 106.12422, "Sông Đáy label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 46, routes: 107, spawnTol: 21, minRoadKm: 1225, streets: 30 },
  { D: VNNA_TRUE_SIZE, slug: 'nghe-an', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Nghệ An", spawn: "Vinh", spawnElev: 50, flag: null, registered: 2966, inside: 2960, farOutliers: 0, seats: 15, peak: [19.19782, 104.18164, 2033], lake: [18.68986, 105.47261, "Sông Lam label"], airport: "VII", runway: 2400, airports: 1, stations: 6, passenger: 6, railKm: 148, routes: 171, spawnTol: 21, minRoadKm: 3736, streets: 30 },
  { D: VNNB_TRUE_SIZE, slug: 'ninh-binh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Ninh Bình", spawn: "Hoa Lư", spawnElev: 50, flag: null, registered: 235, inside: 231, farOutliers: 0, seats: 7, peak: [20.39343, 105.86892, 75], lake: [20.23932, 106.03714, "Sông Đáy label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 2, railKm: 43, routes: 98, spawnTol: 21, minRoadKm: 784, streets: 30 },
  { D: VNNT_TRUE_SIZE, slug: 'ninh-thuan', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Ninh Thuận", spawn: "Phan Rang-Tháp Chàm", spawnElev: 50, flag: null, registered: 229, inside: 207, farOutliers: 1, seats: 4, peak: [12.14233, 108.69582, 1442], lake: [11.65187, 108.865, "Sông Dinh label"], airport: "PHA", runway: 3045, airports: 1, stations: 1, passenger: 1, railKm: 62, routes: 65, spawnTol: 21, minRoadKm: 918, streets: 30 },
  { D: VNPT_TRUE_SIZE, slug: 'phu-tho', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Phú Thọ", spawn: "Việt Trì", spawnElev: 50, flag: null, registered: 1007, inside: 1003, farOutliers: 0, seats: 11, peak: [21.13427, 104.88077, 1040], lake: [21.23274, 105.40198, "Việt Trì reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 91, routes: 95, spawnTol: 21, minRoadKm: 1767, streets: 30 },
  { D: VNPY_TRUE_SIZE, slug: 'phu-yen', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Phú Yên", spawn: "Tuy Hòa", spawnElev: 50, flag: null, registered: 477, inside: 470, farOutliers: 0, seats: 5, peak: [12.875, 108.81514, 797], lake: [13.28739, 109.27054, "Đầm Ô Loan label"], airport: "TBB", runway: 2902, airports: 1, stations: 3, passenger: 3, railKm: 115, routes: 73, spawnTol: 21, minRoadKm: 1479, streets: 30 },
  { D: VNQN_TRUE_SIZE, slug: 'quang-nam', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Quàng Nam", spawn: "Tam Kỳ", spawnElev: 50, flag: null, registered: 852, inside: 852, farOutliers: 0, seats: 13, peak: [16.05542, 107.81698, 1284], lake: [15.91089, 108.23985, "Sông Vĩnh Điện label"], airport: "VCL", runway: 3050, airports: 1, stations: 4, passenger: 4, railKm: 98, routes: 153, spawnTol: 21, minRoadKm: 2673, streets: 30 },
  { D: VNQB_TRUE_SIZE, slug: 'quang-binh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Quảng Bình", spawn: "Đồng Hới", spawnElev: 50, flag: null, registered: 608, inside: 579, farOutliers: 0, seats: 6, peak: [16.97771, 106.49468, 951], lake: [17.68787, 106.29773, "Song River label"], airport: "VDH", runway: 2400, airports: 1, stations: 3, passenger: 3, railKm: 192, routes: 108, spawnTol: 21, minRoadKm: 1924, streets: 30 },
  { D: VNQN2_TRUE_SIZE, slug: 'quang-ngai', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Quảng Ngãi", spawn: "Quảng Ngãi", spawnElev: 50, flag: null, registered: 630, inside: 601, farOutliers: 2, seats: 14, peak: [15.23957, 108.38767, 1082], lake: [14.725, 109.05151, "Đầm An Khê label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 123, routes: 118, spawnTol: 21, minRoadKm: 1907, streets: 30 },
  { D: VNQN3_TRUE_SIZE, slug: 'quang-ninh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Quảng Ninh", spawn: "Hạ Long", spawnElev: 50, flag: null, registered: 464, inside: 387, farOutliers: 0, seats: 5, peak: [21.56642, 107.61115, 1130], lake: [21.40448, 107.56364, "Hồ Đầm Hà Động label"], airport: "VDO", runway: 3600, airports: 1, stations: 3, passenger: 3, railKm: 110, routes: 171, spawnTol: 22, minRoadKm: 1952, streets: 30 },
  { D: VNQT_TRUE_SIZE, slug: 'quang-tri', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Quảng Trị", spawn: "Ðông Hà", spawnElev: 50, flag: null, registered: 555, inside: 539, farOutliers: 0, seats: 7, peak: [16.763, 106.6604, 1276], lake: [16.66566, 106.73156, "Sông Rào Quán label"], airport: null, runway: 0, airports: 0, stations: 5, passenger: 5, railKm: 86, routes: 81, spawnTol: 21, minRoadKm: 1426, streets: 30 },
  { D: VNSL_TRUE_SIZE, slug: 'son-la', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Son La", spawn: "Sơn La", spawnElev: 670, flag: null, registered: 2287, inside: 2283, farOutliers: 0, seats: 9, peak: [21.57074, 104.30653, 2239], lake: [21.9, 103.9, "Son La Reservoir label"], airport: "SQH", runway: 2400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 64, spawnTol: 21, minRoadKm: 2726, streets: 29 },
  { D: VNST_TRUE_SIZE, slug: 'soc-trang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Sóc Trăng", spawn: "Sóc Trăng", spawnElev: 50, flag: null, registered: 362, inside: 352, farOutliers: 0, seats: 9, peak: [8.66698, 106.57904, 433], lake: [9.51084, 105.87343, "Rạch Nhu Gia label"], airport: "VCS", runway: 1830, airports: 2, stations: 0, passenger: 0, railKm: 0, routes: 111, spawnTol: 21, minRoadKm: 1371, streets: 30 },
  { D: VNTH_TRUE_SIZE, slug: 'thanh-hoa', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Thanh Hóa", spawn: "Thanh Hóa", spawnElev: 50, flag: null, registered: 1445, inside: 1428, farOutliers: 0, seats: 24, peak: [20.47765, 105.08779, 1250], lake: [19.77926, 105.83219, "Boat Canal label"], airport: "THD", runway: 3200, airports: 1, stations: 4, passenger: 4, railKm: 117, routes: 279, spawnTol: 21, minRoadKm: 4588, streets: 30 },
  { D: VNTB_TRUE_SIZE, slug: 'thai-binh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Thái Bình", spawn: "Thái Bình", spawnElev: 50, flag: null, registered: 290, inside: 270, farOutliers: 0, seats: 7, peak: [20.54323, 106.404, 28], lake: [20.43583, 106.28776, "Sông Bari label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 89, spawnTol: 21, minRoadKm: 1241, streets: 30 },
  { D: VNTN_TRUE_SIZE, slug: 'thai-nguyen', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Thái Nguyên", spawn: "Thái Nguyên", spawnElev: 50, flag: null, registered: 479, inside: 479, farOutliers: 0, seats: 5, peak: [21.72244, 105.52994, 560], lake: [21.53084, 105.64269, "Hồ Gò Miếu label"], airport: null, runway: 0, airports: 0, stations: 4, passenger: 4, railKm: 118, routes: 106, spawnTol: 21, minRoadKm: 1375, streets: 30 },
  { D: VNTTH_TRUE_SIZE, slug: 'thua-thien-hue', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Thừa Thiên - Huế", spawn: "Huế", spawnElev: 10, flag: null, registered: 401, inside: 360, farOutliers: 0, seats: 6, peak: [16.31681, 107.12845, 1330], lake: [16.23589, 108.06636, "Đầm Lập An label"], airport: "HUI", runway: 2675, airports: 1, stations: 4, passenger: 4, railKm: 118, routes: 175, spawnTol: 21, minRoadKm: 1580, streets: 30 },
  { D: VNTG_TRUE_SIZE, slug: 'tien-giang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Tiền Giang", spawn: "Mỹ Tho", spawnElev: 50, flag: null, registered: 544, inside: 523, farOutliers: 0, seats: 5, peak: [10.47512, 106.24963, 28], lake: [10.50035, 106.05645, "Kinh Nguyễn Văn Tiếp label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 202, spawnTol: 21, minRoadKm: 1481, streets: 30 },
  { D: VNTV_TRUE_SIZE, slug: 'tra-vinh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Trà Vinh", spawn: "Trà Vinh", spawnElev: 50, flag: null, registered: 351, inside: 311, farOutliers: 0, seats: 5, peak: [9.8095, 106.286, 28], lake: [9.77216, 106.15773, "Rạch Cần Chông label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 87, spawnTol: 21, minRoadKm: 1019, streets: 30 },
  { D: VNTQ_TRUE_SIZE, slug: 'tuyen-quang', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Tuyên Quang", spawn: "Tuyên Quang", spawnElev: 50, flag: null, registered: 1154, inside: 1154, farOutliers: 0, seats: 4, peak: [22.1978, 105.44003, 1194], lake: [21.74713, 105.19743, "Hồ Hoàng Khai label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 3, routes: 83, spawnTol: 21, minRoadKm: 1767, streets: 30 },
  { D: VNTN2_TRUE_SIZE, slug: 'tay-ninh', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Tây Ninh", spawn: "Tây Ninh", spawnElev: 50, flag: null, registered: 361, inside: 360, farOutliers: 0, seats: 8, peak: [11.56558, 106.36024, 740], lake: [11.0092, 106.27703, "Sông Vàm Cỏ Đông label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 152, spawnTol: 21, minRoadKm: 1781, streets: 30 },
  { D: VNVL_TRUE_SIZE, slug: 'vinh-long', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Vĩnh Long", spawn: "Vĩnh Long", spawnElev: 50, flag: null, registered: 415, inside: 392, farOutliers: 0, seats: 7, peak: [10.095, 105.969, 28], lake: [9.96874, 105.93029, "Kinh Xáng label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 124, spawnTol: 21, minRoadKm: 896, streets: 30 },
  { D: VNVP_TRUE_SIZE, slug: 'vinh-phuc', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Vĩnh Phúc", spawn: "Vĩnh Yên", spawnElev: 50, flag: null, registered: 350, inside: 347, farOutliers: 0, seats: 8, peak: [21.52079, 105.59938, 1050], lake: [21.41119, 105.64846, "Hồ Xạ Hương label"], airport: null, runway: 0, airports: 0, stations: 3, passenger: 3, railKm: 50, routes: 210, spawnTol: 21, minRoadKm: 1510, streets: 30 },
  { D: VNYB_TRUE_SIZE, slug: 'yen-bai', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Yên Bái", spawn: "Yên Bái", spawnElev: 50, flag: null, registered: 1232, inside: 1232, farOutliers: 0, seats: 5, peak: [21.9025, 104.23087, 2185], lake: [21.70934, 104.88188, "Hồ Yên Hòa label"], airport: "VN-0004", runway: 2394, airports: 1, stations: 2, passenger: 2, railKm: 97, routes: 70, spawnTol: 21, minRoadKm: 1460, streets: 30 },
  { D: VNOT_TRUE_SIZE, slug: 'ong-thap', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Ðong Tháp", spawn: "Cao Lãnh", spawnElev: 50, flag: null, registered: 228, inside: 219, farOutliers: 0, seats: 4, peak: [10.632, 105.586, 28], lake: [10.74013, 105.69349, "Kinh Phước Xuyên label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 90, spawnTol: 21, minRoadKm: 1066, streets: 30 },
  { D: VNIB_TRUE_SIZE, slug: 'ien-bien', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Điện Biên", spawn: "Dien Bien Phu", spawnElev: 480, flag: null, registered: 619, inside: 617, farOutliers: 0, seats: 7, peak: [21.64773, 103.14772, 1634], lake: [21.40666, 103.04573, "Hồ Huổi Phạ label"], airport: "DIN", runway: 2400, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 38, spawnTol: 21, minRoadKm: 1297, streets: 15 },
  { D: VNAN_TRUE_SIZE, slug: 'a-nang', iso: 'VN', country: "Vietnam", kind: "municipality", captype: "Municipal capital", name: "Đà Nẵng", spawn: "Da Nang", spawnElev: 10, flag: null, registered: 103, inside: 87, farOutliers: 0, seats: 6, peak: [16.19368, 107.96879, 1146], lake: [16.07215, 108.17579, "Sông Phú Lộc label"], airport: "DAD", runway: 3500, airports: 1, stations: 7, passenger: 7, railKm: 52, routes: 195, spawnTol: 21, minRoadKm: 721, streets: 30 },
  { D: VNOB_TRUE_SIZE, slug: 'ong-bac', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Đông Bắc", spawn: "Bắc Kạn", spawnElev: 50, flag: null, registered: 944, inside: 941, farOutliers: 0, seats: 5, peak: [22.55118, 105.68375, 1170], lake: [22.05701, 105.83481, "Bắc Kạn reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 36, spawnTol: 21, minRoadKm: 1064, streets: 26 },
  { D: VNONB_TRUE_SIZE, slug: 'ong-nam-bo', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Đông Nam Bộ", spawn: "Biên Hòa", spawnElev: 50, flag: null, registered: 313, inside: 312, farOutliers: 0, seats: 8, peak: [10.94111, 107.37937, 628], lake: [10.89339, 106.92892, "Sông Buông label"], airport: "LTH", runway: 3998, airports: 2, stations: 5, passenger: 5, railKm: 97, routes: 271, spawnTol: 21, minRoadKm: 2476, streets: 30 },
  { D: VNAL_TRUE_SIZE, slug: 'ak-lak', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Đắk Lắk", spawn: "Buôn Ma Thuột", spawnElev: 540, flag: null, registered: 1162, inside: 1162, farOutliers: 0, seats: 11, peak: [12.40614, 108.42431, 1815], lake: [12.7918, 108.5233, "Hồ Ea Knốp label"], airport: "BMV", runway: 3000, airports: 1, stations: 0, passenger: 0, railKm: 0, routes: 122, spawnTol: 21, minRoadKm: 3070, streets: 30 },
  { D: VNAN2_TRUE_SIZE, slug: 'ak-nong', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Đắk Nông", spawn: "Gia Nghĩa", spawnElev: 50, flag: null, registered: 246, inside: 242, farOutliers: 0, seats: 3, peak: [12.20193, 108.09497, 1486], lake: [11.90147, 107.86477, "Hồ Da Sre label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 42, spawnTol: 21, minRoadKm: 1552, streets: 30 },
  { D: VNOBS_TRUE_SIZE, slug: 'ong-bang-song-hong', iso: 'VN', country: "Vietnam", kind: "province", captype: "Provincial capital", name: "Đồng Bằng Sông Hồng", spawn: "Hưng Yên", spawnElev: 50, flag: null, registered: 325, inside: 308, farOutliers: 0, seats: 8, peak: [20.8075, 106.0845, 28], lake: [20.87499, 106.02403, "Sông Bắc Hưng Hải label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 9, routes: 136, spawnTol: 21, minRoadKm: 1021, streets: 30 },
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

// Master World ENTER: Asia Myanmar+Thailand+Laos+Cambodia+Vietnam 5 layer countries, 195/195.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [asia, "MM", 14, 55330, 14],
  [asia, "TH", 77, 87255, 67],
  [asia, "LA", 17, 15223, 1],
  [asia, "KH", 24, 11224, 0],
  [asia, "VN", 63, 41980, 0]]) {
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
  const mm = asia.countries.find((x) => x.iso2 === 'MM');
  ok(mm.admin1.find((a) => a.slug === 'yangon').spawn === 'Yangon'
    && mm.admin1.find((a) => a.slug === 'mandalay').spawn === 'Mandalay',
    'Yangon + Mandalay spawns, Nay Pyi Taw territory named');
  const th = asia.countries.find((x) => x.iso2 === 'TH');
  ok(th.admin1.find((a) => a.slug === 'bangkok-metropolis').spawn === 'Bangkok'
    && th.admin1.find((a) => a.slug === 'chiang-mai').spawn === 'Chiang Mai',
    'Bangkok capital + Chiang Mai spawns');
  const la = asia.countries.find((x) => x.iso2 === 'LA');
  ok(la.admin1.find((a) => a.slug === 'vientiane-prefecture').spawn === 'Vientiane'
    && la.admin1.find((a) => a.slug === 'louangphrabang').spawn === 'Luang Prabang',
    'Vientiane capital + Luang Prabang spawns');
  const kh = asia.countries.find((x) => x.iso2 === 'KH');
  ok(kh.admin1.find((a) => a.slug === 'phnom-penh').spawn === 'Phnom Penh'
    && kh.admin1.find((a) => a.slug === 'siemreab').spawn === 'Siem Reap',
    'Phnom Penh capital + Siem Reap spawns');
  const vn = asia.countries.find((x) => x.iso2 === 'VN');
  ok(vn.admin1.find((a) => a.slug === 'ha-noi').spawn === 'Hanoi'
    && vn.admin1.find((a) => a.slug === 'ho-chi-minh-city').spawn === 'Ho Chi Minh City',
    'Hanoi capital + Ho Chi Minh City spawns');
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
  ok(asiaBuilt.length === 755
    && asia.countries.reduce((t, c) => t + c.admin1.length, 0) === 1120,
    'Asia deep build 755/1120 ENTER, rest remain');
}
for (const [layer, iso, lat, lon, route] of [
  [asia, "MM", 16.80, 96.16, "/yangon"],
  [asia, "MM", 21.97, 96.08, "/mandalay"],
  [asia, "TH", 13.75, 100.50, "/bangkok-metropolis"],
  [asia, "TH", 18.79, 98.98, "/chiang-mai"],
  [asia, "LA", 17.97, 102.60, "/vientiane-prefecture"],
  [asia, "KH", 11.56, 104.92, "/phnom-penh"],
  [asia, "VN", 21.02, 105.84, "/ha-noi"],
  [asia, "VN", 10.82, 106.63, "/ho-chi-minh-city"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Yangon', asia, 'mm-yangon', '/yangon'],
  ['Bangkok', asia, 'th-bangkok-metropolis', '/bangkok-metropolis'],
  ['Chiang Mai', asia, 'th-chiang-mai', '/chiang-mai'],
  ['Vientiane', asia, 'la-vientiane-prefecture', '/vientiane-prefecture'],
  ['Phnom Penh', asia, 'kh-phnom-penh', '/phnom-penh'],
  ['Siem Reap', asia, 'kh-siemreab', '/siemreab'],
  ['Hanoi', asia, 'vn-ha-noi', '/ha-noi'],
  ['Ho Chi Minh City', asia, 'vn-ho-chi-minh-city', '/ho-chi-minh-city']]) {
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

console.log(`asia-myanmar-thailand-laos-cambodia-vietnam-true-size: ${checks} checks pass`);
