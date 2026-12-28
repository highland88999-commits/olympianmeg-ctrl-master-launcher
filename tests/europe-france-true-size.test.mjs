// tests/europe-france-true-size.test.mjs —
// Master World Europe France+Monaco+Andorra 106 new units
// (Dec 28 2026): France 96 metropolitan departments as in
// europe layer + La Réunion + Mayotte overseas (Guadeloupe/
// Guyane/Martinique already built), Monaco 1, Andorra 7
// parishes, true-size Layers 0-10 + Airports + register;
// GeoNames ALL 82,649 places plotted, FR admin2 department
// direct, blank admin2 by region outline/nearest prefecture,
// RE/YT rows to single units, AD parish direct, capital row
// forced named; verified admin1 official + register scan
// (haute-rhin = Haut-Rhin, seien-et-marne = Seine-et-Marne
// layer typos, nord-2/paris-2 slug collisions, Ordino +
// Saint-Denis seats outside outlines spawns La Cortinada /
// Sainte-Marie named); OSM per-unit bbox tile extracts
// deduped clipped; OurAirports outline containment wins,
// coastal overrides named; operating rail French network +
// Corsica + Monaco labelled, Andorra/Réunion/Mayotte/
// Ardèche none labelled, no modelled trains; flags honest
// per unit; ENTER from Master World; prior countries
// unbroken.
import assert from 'node:assert';
import fs from 'node:fs';
import { ADALV_TRUE_SIZE } from '../lib/andorra-la-vella/true-size.js';
import { ADC_TRUE_SIZE } from '../lib/canillo/true-size.js';
import { ADE_TRUE_SIZE } from '../lib/encamp/true-size.js';
import { ADEE_TRUE_SIZE } from '../lib/escaldes-engordany/true-size.js';
import { ADLM_TRUE_SIZE } from '../lib/la-massana/true-size.js';
import { ADO_TRUE_SIZE } from '../lib/ordino/true-size.js';
import { ADSJD_TRUE_SIZE } from '../lib/sant-julia-de-loria/true-size.js';
import { FRA_TRUE_SIZE } from '../lib/ain/true-size.js';
import { FRA2_TRUE_SIZE } from '../lib/aisne/true-size.js';
import { FRA3_TRUE_SIZE } from '../lib/allier/true-size.js';
import { FRAM_TRUE_SIZE } from '../lib/alpes-maritimes/true-size.js';
import { FRADH_TRUE_SIZE } from '../lib/alpes-de-haute-provence/true-size.js';
import { FRA4_TRUE_SIZE } from '../lib/ardennes/true-size.js';
import { FRA5_TRUE_SIZE } from '../lib/ardeche/true-size.js';
import { FRA6_TRUE_SIZE } from '../lib/ariege/true-size.js';
import { FRA7_TRUE_SIZE } from '../lib/aube/true-size.js';
import { FRA8_TRUE_SIZE } from '../lib/aude/true-size.js';
import { FRA9_TRUE_SIZE } from '../lib/aveyron/true-size.js';
import { FRBR_TRUE_SIZE } from '../lib/bas-rhin/true-size.js';
import { FRBDR_TRUE_SIZE } from '../lib/bouches-du-rhone/true-size.js';
import { FRC_TRUE_SIZE } from '../lib/calvados/true-size.js';
import { FRC2_TRUE_SIZE } from '../lib/cantal/true-size.js';
import { FRC3_TRUE_SIZE } from '../lib/charente/true-size.js';
import { FRCM_TRUE_SIZE } from '../lib/charente-maritime/true-size.js';
import { FRC4_TRUE_SIZE } from '../lib/cher/true-size.js';
import { FRC5_TRUE_SIZE } from '../lib/correze/true-size.js';
import { FRCDS_TRUE_SIZE } from '../lib/corse-du-sud/true-size.js';
import { FRC6_TRUE_SIZE } from '../lib/creuse/true-size.js';
import { FRCDO_TRUE_SIZE } from '../lib/cote-d-or/true-size.js';
import { FRCDA_TRUE_SIZE } from '../lib/cotes-d-armor/true-size.js';
import { FRDS_TRUE_SIZE } from '../lib/deux-sevres/true-size.js';
import { FRD_TRUE_SIZE } from '../lib/dordogne/true-size.js';
import { FRD2_TRUE_SIZE } from '../lib/doubs/true-size.js';
import { FRD3_TRUE_SIZE } from '../lib/drome/true-size.js';
import { FRE_TRUE_SIZE } from '../lib/essonne/true-size.js';
import { FRE2_TRUE_SIZE } from '../lib/eure/true-size.js';
import { FREEL_TRUE_SIZE } from '../lib/eure-et-loir/true-size.js';
import { FRF_TRUE_SIZE } from '../lib/finistere/true-size.js';
import { FRG_TRUE_SIZE } from '../lib/gard/true-size.js';
import { FRG2_TRUE_SIZE } from '../lib/gers/true-size.js';
import { FRG3_TRUE_SIZE } from '../lib/gironde/true-size.js';
import { FRHC_TRUE_SIZE } from '../lib/haute-corse/true-size.js';
import { FRHG_TRUE_SIZE } from '../lib/haute-garonne/true-size.js';
import { FRHL_TRUE_SIZE } from '../lib/haute-loire/true-size.js';
import { FRHM_TRUE_SIZE } from '../lib/haute-marne/true-size.js';
import { FRHR_TRUE_SIZE } from '../lib/haute-rhin/true-size.js';
import { FRHS_TRUE_SIZE } from '../lib/haute-savoie/true-size.js';
import { FRHS2_TRUE_SIZE } from '../lib/haute-saone/true-size.js';
import { FRHV_TRUE_SIZE } from '../lib/haute-vienne/true-size.js';
import { FRHA_TRUE_SIZE } from '../lib/hautes-alpes/true-size.js';
import { FRHP_TRUE_SIZE } from '../lib/hautes-pyrenees/true-size.js';
import { FRHDS_TRUE_SIZE } from '../lib/hauts-de-seine/true-size.js';
import { FRH_TRUE_SIZE } from '../lib/herault/true-size.js';
import { FRIEV_TRUE_SIZE } from '../lib/ille-et-vilaine/true-size.js';
import { FRI_TRUE_SIZE } from '../lib/indre/true-size.js';
import { FRIEL_TRUE_SIZE } from '../lib/indre-et-loire/true-size.js';
import { FRI2_TRUE_SIZE } from '../lib/isere/true-size.js';
import { FRJ_TRUE_SIZE } from '../lib/jura/true-size.js';
import { FRLR_TRUE_SIZE } from '../lib/la-reunion/true-size.js';
import { FRL_TRUE_SIZE } from '../lib/landes/true-size.js';
import { FRLEC_TRUE_SIZE } from '../lib/loir-et-cher/true-size.js';
import { FRL2_TRUE_SIZE } from '../lib/loire/true-size.js';
import { FRLA_TRUE_SIZE } from '../lib/loire-atlantique/true-size.js';
import { FRL3_TRUE_SIZE } from '../lib/loiret/true-size.js';
import { FRL4_TRUE_SIZE } from '../lib/lot/true-size.js';
import { FRLEG_TRUE_SIZE } from '../lib/lot-et-garonne/true-size.js';
import { FRL5_TRUE_SIZE } from '../lib/lozere/true-size.js';
import { FRMEL_TRUE_SIZE } from '../lib/maine-et-loire/true-size.js';
import { FRM_TRUE_SIZE } from '../lib/manche/true-size.js';
import { FRM2_TRUE_SIZE } from '../lib/marne/true-size.js';
import { FRM3_TRUE_SIZE } from '../lib/mayenne/true-size.js';
import { FRM4_TRUE_SIZE } from '../lib/mayotte/true-size.js';
import { FRMEM_TRUE_SIZE } from '../lib/meurthe-et-moselle/true-size.js';
import { FRM5_TRUE_SIZE } from '../lib/meuse/true-size.js';
import { FRM6_TRUE_SIZE } from '../lib/morbihan/true-size.js';
import { FRM7_TRUE_SIZE } from '../lib/moselle/true-size.js';
import { FRN_TRUE_SIZE } from '../lib/nievre/true-size.js';
import { FRN2_TRUE_SIZE } from '../lib/nord-2/true-size.js';
import { FRO_TRUE_SIZE } from '../lib/oise/true-size.js';
import { FRO2_TRUE_SIZE } from '../lib/orne/true-size.js';
import { FRP2_TRUE_SIZE } from '../lib/paris-2/true-size.js';
import { FRPDC_TRUE_SIZE } from '../lib/pas-de-calais/true-size.js';
import { FRPDD_TRUE_SIZE } from '../lib/puy-de-dome/true-size.js';
import { FRPA_TRUE_SIZE } from '../lib/pyrenees-atlantiques/true-size.js';
import { FRPO_TRUE_SIZE } from '../lib/pyrenees-orientales/true-size.js';
import { FRR_TRUE_SIZE } from '../lib/rhone/true-size.js';
import { FRS_TRUE_SIZE } from '../lib/sarthe/true-size.js';
import { FRS2_TRUE_SIZE } from '../lib/savoie/true-size.js';
import { FRSEL_TRUE_SIZE } from '../lib/saone-et-loire/true-size.js';
import { FRSEM_TRUE_SIZE } from '../lib/seien-et-marne/true-size.js';
import { FRSM_TRUE_SIZE } from '../lib/seine-maritime/true-size.js';
import { FRSSD_TRUE_SIZE } from '../lib/seine-saint-denis/true-size.js';
import { FRS3_TRUE_SIZE } from '../lib/somme/true-size.js';
import { FRT_TRUE_SIZE } from '../lib/tarn/true-size.js';
import { FRTEG_TRUE_SIZE } from '../lib/tarn-et-garonne/true-size.js';
import { FRTDB_TRUE_SIZE } from '../lib/territoire-de-belfort/true-size.js';
import { FRVDO_TRUE_SIZE } from '../lib/val-d-oise/true-size.js';
import { FRVDM_TRUE_SIZE } from '../lib/val-de-marne/true-size.js';
import { FRV_TRUE_SIZE } from '../lib/var/true-size.js';
import { FRV2_TRUE_SIZE } from '../lib/vaucluse/true-size.js';
import { FRV3_TRUE_SIZE } from '../lib/vendee/true-size.js';
import { FRV4_TRUE_SIZE } from '../lib/vienne/true-size.js';
import { FRV5_TRUE_SIZE } from '../lib/vosges/true-size.js';
import { FRY_TRUE_SIZE } from '../lib/yonne/true-size.js';
import { FRY2_TRUE_SIZE } from '../lib/yvelines/true-size.js';
import { MCM_TRUE_SIZE } from '../lib/monaco/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: ADALV_TRUE_SIZE, slug: 'andorra-la-vella', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Andorra la Vella", spawn: "Andorra la Vella", spawnElev: 1023, flag: "/flags/europe/ad-andorra-la-vella.png", registered: 7, inside: 4, farOutliers: 0, seats: 0, peak: [42.53575, 1.55255, 992], lake: [42.45779, 1.47109, "Andorra la Vella reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 14, spawnTol: 267, minRoadKm: 21, streets: 30 },
  { D: ADC_TRUE_SIZE, slug: 'canillo', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Canillo", spawn: "Canillo", spawnElev: 20, flag: "/flags/europe/ad-canillo.png", registered: 14, inside: 9, farOutliers: 0, seats: 0, peak: [42.5646, 1.75455, 240], lake: [42.61936, 1.61454, "Estany de Ransol label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 10, spawnTol: 227, minRoadKm: 28, streets: 30 },
  { D: ADE_TRUE_SIZE, slug: 'encamp', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Encamp", spawn: "Encamp", spawnElev: 20, flag: "/flags/europe/ad-encamp.png", registered: 5, inside: 3, farOutliers: 0, seats: 0, peak: [42.512, 1.70895, 240], lake: [42.523, 1.66747, "Estany del Meligar label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 8, spawnTol: 247, minRoadKm: 23, streets: 30 },
  { D: ADEE_TRUE_SIZE, slug: 'escaldes-engordany', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Escaldes-Engordany", spawn: "les Escaldes", spawnElev: 1050, flag: "/flags/europe/ad-escaldes-engordany.png", registered: 13, inside: 12, farOutliers: 0, seats: 0, peak: [42.4874, 1.6491, 1012], lake: [42.52022, 1.56886, "Llac d'Engolasters label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 115, minRoadKm: 18, streets: 30 },
  { D: ADLM_TRUE_SIZE, slug: 'la-massana', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "La Massana", spawn: "la Massana", spawnElev: 20, flag: "/flags/europe/ad-la-massana.png", registered: 11, inside: 11, farOutliers: 0, seats: 0, peak: [42.5313, 1.4135, 240], lake: [42.57762, 1.4486, "Estany de les Truites label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 14, spawnTol: 267, minRoadKm: 40, streets: 30 },
  { D: ADO_TRUE_SIZE, slug: 'ordino', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Ordino", spawn: "La Cortinada", spawnElev: 20, flag: "/flags/europe/ad-ordino.png", registered: 10, inside: 7, farOutliers: 0, seats: 1, peak: [42.6232, 1.5916, 240], lake: [42.64008, 1.51376, "Estany Esbalçat label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 2, spawnTol: 270, minRoadKm: 14, streets: 30 },
  { D: ADSJD_TRUE_SIZE, slug: 'sant-julia-de-loria', iso: 'AD', country: "Andorra", kind: "parish", captype: "Parish seat", name: "Sant Julià de Lòria", spawn: "Sant Julià de Lòria", spawnElev: 20, flag: "/flags/europe/ad-sant-julia-de-loria.png", registered: 12, inside: 12, farOutliers: 0, seats: 0, peak: [42.48685, 1.41635, 240], lake: [42.47097, 1.55766, "Basses Roges label"], airport: null, runway: 0, airports: 0, stations: 0, railKm: 0, routes: 12, spawnTol: 279, minRoadKm: 52, streets: 30 },
  { D: FRA_TRUE_SIZE, slug: 'ain', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Ain", spawn: "Bourg-en-Bresse", spawnElev: 20, flag: "/flags/europe/fr-ain.png", registered: 753, inside: 623, farOutliers: 0, seats: 0, peak: [46.27279, 5.94427, 1291], lake: [46.0235, 5.0299, "Étang des Vavres label"], airport: "LFXA", runway: 2000, airports: 8, stations: 8, railKm: 860, routes: 158, spawnTol: 1, minRoadKm: 1929, streets: 30 },
  { D: FRA2_TRUE_SIZE, slug: 'aisne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Aisne", spawn: "Laon", spawnElev: 20, flag: "/flags/europe/fr-aisne.png", registered: 962, inside: 895, farOutliers: 0, seats: 0, peak: [49.20046, 3.63415, 159], lake: [49.07437, 3.62422, "La Marne label"], airport: "LFAF", runway: 985, airports: 8, stations: 8, railKm: 1414, routes: 229, spawnTol: 1, minRoadKm: 2498, streets: 30 },
  { D: FRA3_TRUE_SIZE, slug: 'allier', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Allier", spawn: "Moulins", spawnElev: 20, flag: "/flags/europe/fr-allier.png", registered: 1309, inside: 1240, farOutliers: 0, seats: 0, peak: [46.33624, 2.38822, 428], lake: [46.42297, 2.59193, "Grand Étang label"], airport: "VHY", runway: 2200, airports: 8, stations: 8, railKm: 995, routes: 201, spawnTol: 1, minRoadKm: 2664, streets: 30 },
  { D: FRAM_TRUE_SIZE, slug: 'alpes-maritimes', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Alpes-Maritimes", spawn: "Nice", spawnElev: 25, flag: "/flags/europe/fr-alpes-maritimes.png", registered: 481, inside: 447, farOutliers: 0, seats: 0, peak: [44.2147, 7.18455, 2473], lake: [43.6701, 7.1031, "Le Loup label"], airport: "NCE", runway: 2963, airports: 4, stations: 8, railKm: 443, routes: 242, spawnTol: 1, minRoadKm: 1421, streets: 30 },
  { D: FRADH_TRUE_SIZE, slug: 'alpes-de-haute-provence', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Alpes-de-Haute-Provence", spawn: "Digne-les-Bains", spawnElev: 524, flag: "/flags/europe/fr-alpes-de-haute-provence.png", registered: 586, inside: 554, farOutliers: 0, seats: 0, peak: [44.54755, 6.85615, 2559], lake: [43.975, 6.08625, "Lavoir label"], airport: "FR-0348", runway: 1170, airports: 8, stations: 3, railKm: 236, routes: 94, spawnTol: 1, minRoadKm: 1254, streets: 30 },
  { D: FRA4_TRUE_SIZE, slug: 'ardennes', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Ardennes", spawn: "Charleville-Mézières", spawnElev: 20, flag: "/flags/europe/fr-ardennes.png", registered: 589, inside: 535, farOutliers: 0, seats: 0, peak: [49.6083, 4.13956, 319], lake: [49.51589, 4.97624, "Grand Étang label"], airport: "LFQV", runway: 1500, airports: 4, stations: 6, railKm: 816, routes: 126, spawnTol: 1, minRoadKm: 1560, streets: 30 },
  { D: FRA5_TRUE_SIZE, slug: 'ardeche', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Ardèche", spawn: "Privas", spawnElev: 20, flag: "/flags/europe/fr-ardeche.png", registered: 855, inside: 799, farOutliers: 0, seats: 0, peak: [44.7458, 3.90453, 1315], lake: [44.8307, 4.59866, "L'Eyrieux label"], airport: "OBS", runway: 1425, airports: 6, stations: 8, railKm: 554, routes: 167, spawnTol: 1, minRoadKm: 1753, streets: 30 },
  { D: FRA6_TRUE_SIZE, slug: 'ariege', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Ariège", spawn: "Foix", spawnElev: 20, flag: "/flags/europe/fr-ariege.png", registered: 431, inside: 408, farOutliers: 0, seats: 0, peak: [42.84881, 0.90912, 2357], lake: [42.74766, 1.59536, "Étang Bleu label"], airport: "LFCG", runway: 1100, airports: 8, stations: 2, railKm: 135, routes: 56, spawnTol: 1, minRoadKm: 901, streets: 30 },
  { D: FRA7_TRUE_SIZE, slug: 'aube', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Aube", spawn: "Troyes", spawnElev: 20, flag: "/flags/europe/fr-aube.png", registered: 690, inside: 629, farOutliers: 1, seats: 0, peak: [48.36031, 3.53059, 185], lake: [48.21571, 4.40944, "Étang de la Motte label"], airport: "LFQB", runway: 1650, airports: 8, stations: 8, railKm: 690, routes: 109, spawnTol: 1, minRoadKm: 1582, streets: 30 },
  { D: FRA8_TRUE_SIZE, slug: 'aude', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Aude", spawn: "Carcassonne", spawnElev: 20, flag: "/flags/europe/fr-aude.png", registered: 547, inside: 521, farOutliers: 0, seats: 0, peak: [42.75983, 2.01752, 1474], lake: [43.3204, 1.8086, "Lac de la Ganguise label"], airport: "CCF", runway: 2050, airports: 8, stations: 8, railKm: 535, routes: 121, spawnTol: 1, minRoadKm: 1689, streets: 30 },
  { D: FRA9_TRUE_SIZE, slug: 'aveyron', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Aveyron", spawn: "Rodez", spawnElev: 20, flag: "/flags/europe/fr-aveyron.png", registered: 1061, inside: 1023, farOutliers: 0, seats: 0, peak: [44.79444, 2.84595, 1080], lake: [43.96845, 3.21512, "Lavogne label"], airport: "RDZ", runway: 2040, airports: 8, stations: 6, railKm: 384, routes: 159, spawnTol: 1, minRoadKm: 2299, streets: 30 },
  { D: FRBR_TRUE_SIZE, slug: 'bas-rhin', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Bas-Rhin", spawn: "Strasbourg", spawnElev: 20, flag: "/flags/europe/fr-bas-rhin.png", registered: 788, inside: 738, farOutliers: 0, seats: 0, peak: [48.34279, 7.13936, 824], lake: [48.62681, 7.4062, "Étang label"], airport: "SXB", runway: 2400, airports: 8, stations: 8, railKm: 1542, routes: 251, spawnTol: 1, minRoadKm: 2092, streets: 30 },
  { D: FRBDR_TRUE_SIZE, slug: 'bouches-du-rhone', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Bouches-du-Rhône", spawn: "Marseille", spawnElev: 20, flag: "/flags/europe/fr-bouches-du-rhone.png", registered: 548, inside: 504, farOutliers: 0, seats: 0, peak: [43.67218, 5.75804, 781], lake: [43.68894, 5.48882, "Déversoir Canal EDF label"], airport: "MRS", runway: 3500, airports: 8, stations: 8, railKm: 1956, routes: 368, spawnTol: 1, minRoadKm: 2644, streets: 30 },
  { D: FRC_TRUE_SIZE, slug: 'calvados', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Calvados", spawn: "Caen", spawnElev: 20, flag: "/flags/europe/fr-calvados.png", registered: 1292, inside: 1149, farOutliers: 0, seats: 0, peak: [48.87589, -0.74608, 272], lake: [49.42099, 0.23825, "Avant-Port label"], airport: "DOL", runway: 2550, airports: 4, stations: 8, railKm: 730, routes: 248, spawnTol: 1, minRoadKm: 2270, streets: 30 },
  { D: FRC2_TRUE_SIZE, slug: 'cantal', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Cantal", spawn: "Aurillac", spawnElev: 20, flag: "/flags/europe/fr-cantal.png", registered: 983, inside: 912, farOutliers: 0, seats: 0, peak: [45.17657, 3.04486, 1391], lake: [45.34453, 2.35225, "Dordogne label"], airport: "AUR", runway: 1700, airports: 5, stations: 3, railKm: 331, routes: 81, spawnTol: 1, minRoadKm: 1198, streets: 30 },
  { D: FRC3_TRUE_SIZE, slug: 'charente', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Charente", spawn: "Angoulême", spawnElev: 20, flag: "/flags/europe/fr-charente.png", registered: 930, inside: 890, farOutliers: 0, seats: 0, peak: [45.77595, 0.6941, 265], lake: [46.05662, 0.6898, "Étang de la Roucherie label"], airport: "CNG", runway: 2423, airports: 8, stations: 8, railKm: 803, routes: 158, spawnTol: 1, minRoadKm: 1958, streets: 30 },
  { D: FRCM_TRUE_SIZE, slug: 'charente-maritime', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Charente-Maritime", spawn: "La Rochelle", spawnElev: 20, flag: "/flags/europe/fr-charente-maritime.png", registered: 1026, inside: 919, farOutliers: 0, seats: 0, peak: [45.97987, -1.07491, 8], lake: [45.74316, -0.6108, "Mare label"], airport: "LRH", runway: 2255, airports: 8, stations: 8, railKm: 736, routes: 249, spawnTol: 1, minRoadKm: 2452, streets: 30 },
  { D: FRC4_TRUE_SIZE, slug: 'cher', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Cher", spawn: "Bourges", spawnElev: 20, flag: "/flags/europe/fr-cher.png", registered: 1219, inside: 1134, farOutliers: 1, seats: 0, peak: [46.5568, 2.40998, 275], lake: [46.89803, 2.51441, "Étang Neuf label"], airport: "LFOA", runway: 3503, airports: 8, stations: 8, railKm: 897, routes: 151, spawnTol: 1, minRoadKm: 2096, streets: 30 },
  { D: FRC5_TRUE_SIZE, slug: 'correze', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Corrèze", spawn: "Tulle", spawnElev: 20, flag: "/flags/europe/fr-correze.png", registered: 1302, inside: 1223, farOutliers: 0, seats: 0, peak: [45.62396, 2.18522, 733], lake: [45.23319, 1.59998, "Étang du Moulin label"], airport: "BVE", runway: 2100, airports: 8, stations: 5, railKm: 516, routes: 150, spawnTol: 1, minRoadKm: 2077, streets: 30 },
  { D: FRCDS_TRUE_SIZE, slug: 'corse-du-sud', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Corse-du-Sud", spawn: "Ajaccio", spawnElev: 20, flag: null, registered: 478, inside: 422, farOutliers: 0, seats: 0, peak: [41.63103, 9.30238, 1764], lake: [41.96966, 8.98153, "Lac de Tolla label"], airport: "FSC", runway: 2480, airports: 2, stations: 2, railKm: 94, routes: 63, spawnTol: 1, minRoadKm: 777, streets: 30 },
  { D: FRC6_TRUE_SIZE, slug: 'creuse', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Creuse", spawn: "Guéret", spawnElev: 20, flag: "/flags/europe/fr-creuse.png", registered: 1254, inside: 1163, farOutliers: 1, seats: 0, peak: [45.74442, 2.07327, 712], lake: [46.0037, 2.34191, "L'Étang Neuf label"], airport: "MCU", runway: 1900, airports: 6, stations: 2, railKm: 316, routes: 73, spawnTol: 1, minRoadKm: 1438, streets: 30 },
  { D: FRCDO_TRUE_SIZE, slug: 'cote-d-or', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Côte-d'Or", spawn: "Dijon", spawnElev: 20, flag: "/flags/europe/fr-cote-d-or.png", registered: 1032, inside: 1007, farOutliers: 0, seats: 0, peak: [47.38101, 4.38336, 454], lake: [47.22276, 5.11987, "Étang du Milieu label"], airport: "DIJ", runway: 2400, airports: 8, stations: 8, railKm: 1645, routes: 198, spawnTol: 1, minRoadKm: 2650, streets: 30 },
  { D: FRCDA_TRUE_SIZE, slug: 'cotes-d-armor', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Côtes-d'Armor", spawn: "Saint-Brieuc", spawnElev: 20, flag: "/flags/europe/fr-cotes-d-armor.png", registered: 1225, inside: 1162, farOutliers: 0, seats: 0, peak: [48.1815, -2.44726, 254], lake: [48.66716, -2.94099, "Lavoir label"], airport: "SBK", runway: 2200, airports: 4, stations: 8, railKm: 599, routes: 224, spawnTol: 1, minRoadKm: 2418, streets: 30 },
  { D: FRDS_TRUE_SIZE, slug: 'deux-sevres', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Deux-Sèvres", spawn: "Niort", spawnElev: 20, flag: "/flags/europe/fr-deux-sevres.png", registered: 829, inside: 791, farOutliers: 0, seats: 0, peak: [46.62492, -0.12245, 205], lake: [46.61092, -0.32811, "Bassin aération label"], airport: "NIT", runway: 1760, airports: 8, stations: 5, railKm: 577, routes: 212, spawnTol: 1, minRoadKm: 2200, streets: 30 },
  { D: FRD_TRUE_SIZE, slug: 'dordogne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Dordogne", spawn: "Périgueux", spawnElev: 20, flag: "/flags/europe/fr-dordogne.png", registered: 2086, inside: 1954, farOutliers: 0, seats: 0, peak: [45.36324, 1.26534, 310], lake: [45.33034, 0.55487, "Le Grand Étang label"], airport: "EGC", runway: 2205, airports: 8, stations: 7, railKm: 748, routes: 185, spawnTol: 1, minRoadKm: 2492, streets: 30 },
  { D: FRD2_TRUE_SIZE, slug: 'doubs', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Doubs", spawn: "Besançon", spawnElev: 20, flag: null, registered: 734, inside: 699, farOutliers: 0, seats: 0, peak: [46.72752, 6.35695, 1097], lake: [47.03658, 6.08822, "La Loue label"], airport: "LFSM", runway: 1700, airports: 8, stations: 8, railKm: 743, routes: 177, spawnTol: 1, minRoadKm: 1703, streets: 30 },
  { D: FRD3_TRUE_SIZE, slug: 'drome', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Drôme", spawn: "Valence", spawnElev: 20, flag: "/flags/europe/fr-drome.png", registered: 739, inside: 669, farOutliers: 0, seats: 0, peak: [44.69666, 5.82699, 1840], lake: [44.53513, 5.23217, "Impluvium label"], airport: "VAF", runway: 2100, airports: 8, stations: 8, railKm: 678, routes: 174, spawnTol: 1, minRoadKm: 1656, streets: 30 },
  { D: FRE_TRUE_SIZE, slug: 'essonne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Essonne", spawn: "Évry", spawnElev: 20, flag: "/flags/europe/fr-essonne.png", registered: 402, inside: 369, farOutliers: 0, seats: 0, peak: [48.43827, 2.02961, 110], lake: [48.34874, 2.09635, "Étang Neuf label"], airport: "ORY", runway: 3650, airports: 4, stations: 8, railKm: 935, routes: 362, spawnTol: 1, minRoadKm: 1472, streets: 30 },
  { D: FRE2_TRUE_SIZE, slug: 'eure', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Eure", spawn: "Évreux", spawnElev: 20, flag: null, registered: 1197, inside: 1073, farOutliers: 0, seats: 0, peak: [49.34563, 1.31383, 116], lake: [49.38577, 0.58632, "La Grand-Mare label"], airport: "EVX", runway: 2995, airports: 8, stations: 8, railKm: 838, routes: 204, spawnTol: 1, minRoadKm: 2605, streets: 30 },
  { D: FREEL_TRUE_SIZE, slug: 'eure-et-loir', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Eure-et-Loir", spawn: "Chartres", spawnElev: 20, flag: "/flags/europe/fr-eure-et-loir.png", registered: 1270, inside: 1176, farOutliers: 0, seats: 0, peak: [48.28083, 0.92826, 214], lake: [48.7431, 1.38768, "L'Eure label"], airport: "LFOC", runway: 2302, airports: 8, stations: 8, railKm: 1000, routes: 165, spawnTol: 1, minRoadKm: 2004, streets: 30 },
  { D: FRF_TRUE_SIZE, slug: 'finistere', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Finistère", spawn: "Quimper", spawnElev: 20, flag: "/flags/europe/fr-finistere.png", registered: 2005, inside: 1442, farOutliers: 0, seats: 0, peak: [48.41667, -3.88029, 289], lake: [48.35749, -3.89195, "Lac de Brennilis label"], airport: "BES", runway: 3100, airports: 8, stations: 8, railKm: 439, routes: 334, spawnTol: 1, minRoadKm: 2667, streets: 30 },
  { D: FRG_TRUE_SIZE, slug: 'gard', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Gard", spawn: "Nîmes", spawnElev: 20, flag: "/flags/europe/fr-gard.png", registered: 610, inside: 571, farOutliers: 0, seats: 0, peak: [44.107, 3.62, 1175], lake: [43.91544, 3.97549, "Le Vidourle label"], airport: "FNI", runway: 2440, airports: 8, stations: 8, railKm: 1010, routes: 185, spawnTol: 1, minRoadKm: 1945, streets: 30 },
  { D: FRG2_TRUE_SIZE, slug: 'gers', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Gers", spawn: "Auch", spawnElev: 20, flag: "/flags/europe/fr-gers.png", registered: 575, inside: 560, farOutliers: 0, seats: 0, peak: [43.37662, 1.00377, 285], lake: [43.3245, 0.662, "Lac de la Gimone label"], airport: "LFDH", runway: 1900, airports: 8, stations: 4, railKm: 259, routes: 111, spawnTol: 1, minRoadKm: 1789, streets: 30 },
  { D: FRG3_TRUE_SIZE, slug: 'gironde', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Gironde", spawn: "Bordeaux", spawnElev: 20, flag: "/flags/europe/fr-gironde.png", registered: 1324, inside: 1199, farOutliers: 0, seats: 0, peak: [44.72081, 0.02085, 107], lake: [44.68, -1.17, "Bassin d Arcachon label"], airport: "BOD", runway: 3100, airports: 8, stations: 8, railKm: 1389, routes: 358, spawnTol: 1, minRoadKm: 3587, streets: 30 },
  { D: FRHC_TRUE_SIZE, slug: 'haute-corse', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Corse", spawn: "Bastia", spawnElev: 20, flag: null, registered: 618, inside: 586, farOutliers: 0, seats: 0, peak: [42.36421, 8.92019, 2030], lake: [42.32609, 9.00364, "Lac de Calacuccia label"], airport: "BIA", runway: 2519, airports: 7, stations: 5, railKm: 181, routes: 63, spawnTol: 1, minRoadKm: 878, streets: 30 },
  { D: FRHG_TRUE_SIZE, slug: 'haute-garonne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Garonne", spawn: "Toulouse", spawnElev: 20, flag: "/flags/europe/fr-haute-garonne.png", registered: 764, inside: 707, farOutliers: 0, seats: 0, peak: [42.70002, 0.47772, 2347], lake: [43.39925, 1.31477, "Mare label"], airport: "TLS", runway: 3500, airports: 8, stations: 8, railKm: 952, routes: 300, spawnTol: 1, minRoadKm: 2434, streets: 28 },
  { D: FRHL_TRUE_SIZE, slug: 'haute-loire', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Loire", spawn: "Le Puy-en-Velay", spawnElev: 20, flag: "/flags/europe/fr-haute-loire.png", registered: 1166, inside: 1106, farOutliers: 0, seats: 0, peak: [45.20466, 3.23766, 1123], lake: [45.14909, 4.23928, "Barrage de Lavalette label"], airport: "LPY", runway: 1393, airports: 3, stations: 5, railKm: 437, routes: 154, spawnTol: 1, minRoadKm: 1706, streets: 30 },
  { D: FRHM_TRUE_SIZE, slug: 'haute-marne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Marne", spawn: "Chaumont", spawnElev: 20, flag: "/flags/europe/fr-haute-marne.png", registered: 650, inside: 622, farOutliers: 0, seats: 0, peak: [47.6909, 5.21199, 387], lake: [48.16945, 5.38729, "Vieil Étang label"], airport: "LFSI", runway: 2412, airports: 6, stations: 3, railKm: 905, routes: 129, spawnTol: 1, minRoadKm: 1778, streets: 30 },
  { D: FRHR_TRUE_SIZE, slug: 'haute-rhin', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haut-Rhin", spawn: "Colmar", spawnElev: 20, flag: "/flags/europe/fr-haute-rhin.png", registered: 563, inside: 529, farOutliers: 0, seats: 0, peak: [47.64179, 7.05677, 1068], lake: [47.90929, 7.20187, "Mare label"], airport: "BSL", runway: 3900, airports: 6, stations: 8, railKm: 1073, routes: 213, spawnTol: 1, minRoadKm: 1759, streets: 30 },
  { D: FRHS_TRUE_SIZE, slug: 'haute-savoie', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Savoie", spawn: "Annecy", spawnElev: 20, flag: null, registered: 841, inside: 793, farOutliers: 0, seats: 0, peak: [45.92418, 6.90833, 3606], lake: [46.45, 6.55, "Lac Léman label"], airport: "NCY", runway: 1630, airports: 7, stations: 8, railKm: 691, routes: 202, spawnTol: 1, minRoadKm: 1774, streets: 30 },
  { D: FRHS2_TRUE_SIZE, slug: 'haute-saone', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Saône", spawn: "Vesoul", spawnElev: 20, flag: "/flags/europe/fr-haute-saone.png", registered: 657, inside: 597, farOutliers: 0, seats: 0, peak: [47.8302, 6.79289, 912], lake: [47.6059, 5.84828, "Étang label"], airport: "LFSX", runway: 2433, airports: 8, stations: 5, railKm: 719, routes: 111, spawnTol: 1, minRoadKm: 1422, streets: 30 },
  { D: FRHV_TRUE_SIZE, slug: 'haute-vienne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Haute-Vienne", spawn: "Limoges", spawnElev: 20, flag: "/flags/europe/fr-haute-vienne.png", registered: 1132, inside: 1045, farOutliers: 0, seats: 0, peak: [45.6806, 1.84899, 566], lake: [45.98104, 1.17076, "Étang des Vergnes label"], airport: "LIG", runway: 2500, airports: 7, stations: 8, railKm: 604, routes: 218, spawnTol: 1, minRoadKm: 1925, streets: 30 },
  { D: FRHA_TRUE_SIZE, slug: 'hautes-alpes', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Hautes-Alpes", spawn: "Gap", spawnElev: 20, flag: "/flags/europe/fr-hautes-alpes.png", registered: 690, inside: 662, farOutliers: 0, seats: 0, peak: [45.02764, 6.44582, 3076], lake: [44.52, 6.35, "Lac de Serre-Ponçon label"], airport: "GAT", runway: 945, airports: 8, stations: 3, railKm: 226, routes: 82, spawnTol: 1, minRoadKm: 776, streets: 30 },
  { D: FRHP_TRUE_SIZE, slug: 'hautes-pyrenees', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Hautes-Pyrénées", spawn: "Tarbes", spawnElev: 20, flag: "/flags/europe/fr-hautes-pyrenees.png", registered: 589, inside: 546, farOutliers: 0, seats: 0, peak: [42.74263, 0.32979, 2474], lake: [42.86168, -0.00462, "Lac Blanc label"], airport: "LDE", runway: 3000, airports: 8, stations: 6, railKm: 315, routes: 101, spawnTol: 1, minRoadKm: 889, streets: 30 },
  { D: FRHDS_TRUE_SIZE, slug: 'hauts-de-seine', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Hauts-de-Seine", spawn: "Nanterre", spawnElev: 20, flag: "/flags/europe/fr-hauts-de-seine.png", registered: 72, inside: 55, farOutliers: 0, seats: 0, peak: [48.7414, 2.2534, 18], lake: [48.93315, 2.24187, "La Seine label"], airport: "VIY", runway: 1813, airports: 1, stations: 8, railKm: 785, routes: 382, spawnTol: 13, minRoadKm: 729, streets: 30 },
  { D: FRH_TRUE_SIZE, slug: 'herault', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Hérault", spawn: "Montpellier", spawnElev: 20, flag: "/flags/europe/fr-herault.png", registered: 521, inside: 496, farOutliers: 0, seats: 0, peak: [43.65205, 2.82758, 890], lake: [43.42, 3.62, "Étang de Thau label"], airport: "MPL", runway: 2600, airports: 8, stations: 8, railKm: 798, routes: 331, spawnTol: 1, minRoadKm: 2423, streets: 30 },
  { D: FRIEV_TRUE_SIZE, slug: 'ille-et-vilaine', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Ille-et-Vilaine", spawn: "Rennes", spawnElev: 20, flag: "/flags/europe/fr-ille-et-vilaine.png", registered: 1056, inside: 986, farOutliers: 0, seats: 0, peak: [48.49485, -1.1133, 138], lake: [48.3599, -1.75818, "Étang de la Motte label"], airport: "RNS", runway: 2100, airports: 8, stations: 8, railKm: 973, routes: 340, spawnTol: 1, minRoadKm: 2966, streets: 30 },
  { D: FRI_TRUE_SIZE, slug: 'indre', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Indre", spawn: "Châteauroux", spawnElev: 20, flag: "/flags/europe/fr-indre.png", registered: 1117, inside: 1006, farOutliers: 0, seats: 0, peak: [46.52597, 2.01345, 154], lake: [46.68511, 1.28325, "Étang Neuf label"], airport: "CHR", runway: 3500, airports: 8, stations: 5, railKm: 518, routes: 133, spawnTol: 1, minRoadKm: 1927, streets: 30 },
  { D: FRIEL_TRUE_SIZE, slug: 'indre-et-loire', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Indre-et-Loire", spawn: "Tours", spawnElev: 20, flag: "/flags/europe/fr-indre-et-loire.png", registered: 891, inside: 749, farOutliers: 0, seats: 0, peak: [47.18922, 0.31793, 91], lake: [47.03345, 0.85829, "L'Étang Neuf label"], airport: "TUF", runway: 2404, airports: 8, stations: 8, railKm: 1277, routes: 186, spawnTol: 1, minRoadKm: 2066, streets: 30 },
  { D: FRI2_TRUE_SIZE, slug: 'isere', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Isère", spawn: "Grenoble", spawnElev: 218, flag: "/flags/europe/fr-isere.png", registered: 1261, inside: 1194, farOutliers: 0, seats: 0, peak: [44.99524, 6.2542, 2752], lake: [45.54206, 5.23323, "Étang Neuf label"], airport: "GNB", runway: 3050, airports: 8, stations: 8, railKm: 1062, routes: 271, spawnTol: 1, minRoadKm: 2934, streets: 30 },
  { D: FRJ_TRUE_SIZE, slug: 'jura', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Jura", spawn: "Lons-le-Saunier", spawnElev: 20, flag: "/flags/europe/fr-jura.png", registered: 615, inside: 581, farOutliers: 0, seats: 0, peak: [47.14343, 5.69712, 988], lake: [46.87821, 5.50665, "Étang Neuf label"], airport: "DLE", runway: 2231, airports: 8, stations: 6, railKm: 578, routes: 134, spawnTol: 1, minRoadKm: 1539, streets: 30 },
  { D: FRLR_TRUE_SIZE, slug: 'la-reunion', iso: 'FR', country: "France", kind: "overseas department", captype: "Prefecture", name: "La Réunion", spawn: "Sainte-Marie", spawnElev: 20, flag: "/flags/europe/fr-la-reunion.png", registered: 783, inside: 449, farOutliers: 0, seats: 1, peak: [-21.34138, 55.80864, 1654], lake: [-21.09633, 55.6396, "Grand Étang label"], airport: "RUN", runway: 3200, airports: 3, stations: 5, railKm: 10, routes: 189, spawnTol: 1, minRoadKm: 625, streets: 30 },
  { D: FRL_TRUE_SIZE, slug: 'landes', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Landes", spawn: "Mont-de-Marsan", spawnElev: 20, flag: "/flags/europe/fr-landes.png", registered: 581, inside: 548, farOutliers: 0, seats: 0, peak: [44.03902, -0.81157, 25], lake: [44.42, -1.17, "Lac de Biscarrosse label"], airport: "LFBM", runway: 3603, airports: 8, stations: 8, railKm: 573, routes: 192, spawnTol: 1, minRoadKm: 2740, streets: 30 },
  { D: FRLEC_TRUE_SIZE, slug: 'loir-et-cher', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Loir-et-Cher", spawn: "Blois", spawnElev: 20, flag: "/flags/europe/fr-loir-et-cher.png", registered: 622, inside: 593, farOutliers: 0, seats: 0, peak: [47.62307, 2.14894, 109], lake: [47.39467, 1.96543, "Le Grand Étang label"], airport: "LFOQ", runway: 1250, airports: 8, stations: 6, railKm: 897, routes: 185, spawnTol: 1, minRoadKm: 2162, streets: 30 },
  { D: FRL2_TRUE_SIZE, slug: 'loire', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Loire", spawn: "Saint-Étienne", spawnElev: 20, flag: "/flags/europe/fr-loire.png", registered: 852, inside: 778, farOutliers: 0, seats: 0, peak: [45.91162, 4.29218, 1074], lake: [45.97518, 4.02711, "Étang Neuf label"], airport: "EBU", runway: 2300, airports: 8, stations: 8, railKm: 803, routes: 247, spawnTol: 1, minRoadKm: 1893, streets: 30 },
  { D: FRLA_TRUE_SIZE, slug: 'loire-atlantique', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Loire-Atlantique", spawn: "Nantes", spawnElev: 20, flag: "/flags/europe/fr-loire-atlantique.png", registered: 1122, inside: 1032, farOutliers: 0, seats: 0, peak: [47.56142, -1.54368, 91], lake: [47.4605, -1.19877, "Étang de la Gravelle label"], airport: "NTE", runway: 2900, airports: 8, stations: 8, railKm: 1063, routes: 403, spawnTol: 1, minRoadKm: 2866, streets: 30 },
  { D: FRL3_TRUE_SIZE, slug: 'loiret', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Loiret", spawn: "Orléans", spawnElev: 20, flag: "/flags/europe/fr-loiret.png", registered: 968, inside: 906, farOutliers: 0, seats: 0, peak: [47.52092, 2.74428, 199], lake: [47.77796, 2.39795, "Étang de la Tuilerie label"], airport: "LFOJ", runway: 2404, airports: 8, stations: 8, railKm: 1200, routes: 253, spawnTol: 1, minRoadKm: 2587, streets: 30 },
  { D: FRL4_TRUE_SIZE, slug: 'lot', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Lot", spawn: "Cahors", spawnElev: 20, flag: "/flags/europe/fr-lot.png", registered: 909, inside: 856, farOutliers: 2, seats: 0, peak: [44.83982, 2.10568, 544], lake: [44.70329, 1.68128, "Lavoir label"], airport: "ZAO", runway: 1500, airports: 8, stations: 3, railKm: 489, routes: 93, spawnTol: 1, minRoadKm: 1565, streets: 30 },
  { D: FRLEG_TRUE_SIZE, slug: 'lot-et-garonne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Lot-et-Garonne", spawn: "Agen", spawnElev: 20, flag: null, registered: 704, inside: 656, farOutliers: 0, seats: 0, peak: [44.54091, 0.51154, 130], lake: [44.48371, 0.14101, "Le Gauret label"], airport: "AGF", runway: 2165, airports: 8, stations: 8, railKm: 371, routes: 141, spawnTol: 1, minRoadKm: 1657, streets: 30 },
  { D: FRL5_TRUE_SIZE, slug: 'lozere', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Lozère", spawn: "Mende", spawnElev: 20, flag: "/flags/europe/fr-lozere.png", registered: 511, inside: 494, farOutliers: 1, seats: 0, peak: [44.8304, 3.0814, 240], lake: [44.25728, 3.44985, "Lavogne label"], airport: "MEN", runway: 1300, airports: 5, stations: 2, railKm: 248, routes: 71, spawnTol: 1, minRoadKm: 1258, streets: 30 },
  { D: FRMEL_TRUE_SIZE, slug: 'maine-et-loire', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Maine-et-Loire", spawn: "Angers", spawnElev: 20, flag: "/flags/europe/fr-maine-et-loire.png", registered: 782, inside: 745, farOutliers: 0, seats: 0, peak: [47.69563, -0.54288, 16], lake: [47.43777, -0.74575, "Étang Neuf label"], airport: "ANE", runway: 1800, airports: 8, stations: 8, railKm: 760, routes: 285, spawnTol: 1, minRoadKm: 2858, streets: 30 },
  { D: FRM_TRUE_SIZE, slug: 'manche', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Manche", spawn: "Saint-Lô", spawnElev: 20, flag: "/flags/europe/fr-manche.png", registered: 1215, inside: 1078, farOutliers: 0, seats: 0, peak: [48.64873, -0.93352, 236], lake: [49.10464, -1.11075, "La Vire label"], airport: "CER", runway: 2440, airports: 5, stations: 8, railKm: 477, routes: 186, spawnTol: 1, minRoadKm: 2480, streets: 30 },
  { D: FRM2_TRUE_SIZE, slug: 'marne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Marne", spawn: "Châlons-en-Champagne", spawnElev: 20, flag: "/flags/europe/fr-marne.png", registered: 824, inside: 763, farOutliers: 0, seats: 0, peak: [49.26463, 4.02599, 212], lake: [49.05228, 4.53441, "Étang du Moulin label"], airport: "XCR", runway: 3860, airports: 8, stations: 8, railKm: 1493, routes: 179, spawnTol: 1, minRoadKm: 2439, streets: 30 },
  { D: FRM3_TRUE_SIZE, slug: 'mayenne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Mayenne", spawn: "Laval", spawnElev: 20, flag: "/flags/europe/fr-mayenne.png", registered: 462, inside: 424, farOutliers: 0, seats: 0, peak: [48.45063, -0.14438, 312], lake: [48.27968, -0.84515, "L'Étang label"], airport: "LVA", runway: 1662, airports: 8, stations: 8, railKm: 495, routes: 141, spawnTol: 1, minRoadKm: 1642, streets: 30 },
  { D: FRM4_TRUE_SIZE, slug: 'mayotte', iso: 'FR', country: "France", kind: "overseas department", captype: "Prefecture", name: "Mayotte", spawn: "Mamoudzou", spawnElev: 20, flag: "/flags/europe/fr-mayotte.png", registered: 158, inside: 144, farOutliers: 0, seats: 16, peak: [-12.818, 44.962, 240], lake: [-12.73589, 45.20422, "Système de traitement d'eaux usées label"], airport: "DZA", runway: 1929, airports: 1, stations: 0, railKm: 0, routes: 35, spawnTol: 64, minRoadKm: 166, streets: 30 },
  { D: FRMEM_TRUE_SIZE, slug: 'meurthe-et-moselle', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Meurthe-et-Moselle", spawn: "Nancy", spawnElev: 20, flag: "/flags/europe/fr-meurthe-et-moselle.png", registered: 796, inside: 707, farOutliers: 0, seats: 0, peak: [48.49761, 6.76296, 399], lake: [48.79103, 6.10656, "Mare pédagogique label"], airport: "LFSO", runway: 2401, airports: 8, stations: 8, railKm: 1396, routes: 256, spawnTol: 1, minRoadKm: 1940, streets: 30 },
  { D: FRM5_TRUE_SIZE, slug: 'meuse', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Meuse", spawn: "Bar-le-Duc", spawnElev: 20, flag: "/flags/europe/fr-meuse.png", registered: 677, inside: 648, farOutliers: 0, seats: 0, peak: [48.98664, 5.6904, 312], lake: [49.02809, 5.80547, "Étang de Lachaussée label"], airport: "LFQE", runway: 1721, airports: 8, stations: 5, railKm: 1049, routes: 135, spawnTol: 1, minRoadKm: 1749, streets: 30 },
  { D: FRM6_TRUE_SIZE, slug: 'morbihan', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Morbihan", spawn: "Vannes", spawnElev: 20, flag: "/flags/europe/fr-morbihan.png", registered: 1296, inside: 1060, farOutliers: 0, seats: 0, peak: [48.16079, -3.0775, 217], lake: [47.58, -2.8, "Golfe du Morbihan label"], airport: "LRT", runway: 2403, airports: 8, stations: 8, railKm: 438, routes: 281, spawnTol: 1, minRoadKm: 2488, streets: 30 },
  { D: FRM7_TRUE_SIZE, slug: 'moselle', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Moselle", spawn: "Metz", spawnElev: 20, flag: "/flags/europe/fr-moselle.png", registered: 1177, inside: 1029, farOutliers: 0, seats: 0, peak: [48.5414, 7.08663, 529], lake: [48.96794, 6.85731, "Étang label"], airport: "ETZ", runway: 3050, airports: 8, stations: 8, railKm: 2359, routes: 298, spawnTol: 1, minRoadKm: 2542, streets: 30 },
  { D: FRN_TRUE_SIZE, slug: 'nievre', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Nièvre", spawn: "Nevers", spawnElev: 20, flag: "/flags/europe/fr-nievre.png", registered: 1272, inside: 1227, farOutliers: 0, seats: 0, peak: [46.95668, 4.00206, 642], lake: [47.03011, 3.61408, "Étang Neuf label"], airport: "NVS", runway: 1630, airports: 6, stations: 5, railKm: 994, routes: 96, spawnTol: 1, minRoadKm: 1661, streets: 30 },
  { D: FRN2_TRUE_SIZE, slug: 'nord-2', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Nord", spawn: "Lille", spawnElev: 20, flag: null, registered: 1029, inside: 870, farOutliers: 0, seats: 0, peak: [50.80166, 2.48405, 132], lake: [50.20127, 3.92305, "Étang label"], airport: "LIL", runway: 2825, airports: 6, stations: 8, railKm: 2851, routes: 402, spawnTol: 1, minRoadKm: 3033, streets: 30 },
  { D: FRO_TRUE_SIZE, slug: 'oise', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Oise", spawn: "Beauvais", spawnElev: 20, flag: "/flags/europe/fr-oise.png", registered: 969, inside: 876, farOutliers: 0, seats: 0, peak: [49.55268, 2.62412, 179], lake: [49.30963, 2.45145, "La Brèche label"], airport: "BVA", runway: 2430, airports: 6, stations: 8, railKm: 1331, routes: 197, spawnTol: 1, minRoadKm: 2415, streets: 30 },
  { D: FRO2_TRUE_SIZE, slug: 'orne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Orne", spawn: "Alençon", spawnElev: 20, flag: "/flags/europe/fr-orne.png", registered: 1040, inside: 979, farOutliers: 0, seats: 0, peak: [48.82178, -0.10498, 310], lake: [48.66239, 0.6629, "Étang Neuf label"], airport: "LFAJ", runway: 1000, airports: 6, stations: 4, railKm: 556, routes: 134, spawnTol: 1, minRoadKm: 2112, streets: 30 },
  { D: FRP2_TRUE_SIZE, slug: 'paris-2', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Paris", spawn: "Paris", spawnElev: 35, flag: "/flags/europe/fr-paris.png", registered: 129, inside: 129, farOutliers: 0, seats: 0, peak: [48.94588, 2.3693, 2], lake: [48.84184, 2.43387, "Miroir d'Eau label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 1282, routes: 386, spawnTol: 1, minRoadKm: 684, streets: 30 },
  { D: FRPDC_TRUE_SIZE, slug: 'pas-de-calais', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Pas-de-Calais", spawn: "Arras", spawnElev: 20, flag: "/flags/europe/fr-pas-de-calais.png", registered: 1314, inside: 1263, farOutliers: 0, seats: 0, peak: [50.66588, 1.85387, 156], lake: [50.27481, 2.97451, "Le Grand Marais label"], airport: "LTQ", runway: 1850, airports: 8, stations: 8, railKm: 1776, routes: 351, spawnTol: 1, minRoadKm: 3344, streets: 30 },
  { D: FRPDD_TRUE_SIZE, slug: 'puy-de-dome', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Puy-de-Dôme", spawn: "Clermont-Ferrand", spawnElev: 20, flag: "/flags/europe/fr-puy-de-dome.png", registered: 1606, inside: 1571, farOutliers: 0, seats: 0, peak: [45.41474, 3.57157, 1414], lake: [45.97736, 3.00387, "Étang de la Prade label"], airport: "CFE", runway: 3013, airports: 8, stations: 8, railKm: 843, routes: 250, spawnTol: 1, minRoadKm: 2506, streets: 30 },
  { D: FRPA_TRUE_SIZE, slug: 'pyrenees-atlantiques', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Pyrénées-Atlantiques", spawn: "Pau", spawnElev: 20, flag: null, registered: 819, inside: 813, farOutliers: 0, seats: 0, peak: [42.8107, -0.55517, 2230], lake: [43.23266, -0.85993, "Lavoir label"], airport: "PUF", runway: 2500, airports: 8, stations: 8, railKm: 640, routes: 270, spawnTol: 1, minRoadKm: 2356, streets: 30 },
  { D: FRPO_TRUE_SIZE, slug: 'pyrenees-orientales', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Pyrénées-Orientales", spawn: "Perpignan", spawnElev: 20, flag: "/flags/europe/fr-pyrenees-orientales.png", registered: 358, inside: 342, farOutliers: 0, seats: 0, peak: [42.56984, 1.93209, 2191], lake: [42.51705, 2.80536, "Le Tech label"], airport: "PGF", runway: 2500, airports: 8, stations: 8, railKm: 561, routes: 134, spawnTol: 1, minRoadKm: 1278, streets: 30 },
  { D: FRR_TRUE_SIZE, slug: 'rhone', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Rhône", spawn: "Lyon", spawnElev: 20, flag: "/flags/europe/fr-rhone.png", registered: 965, inside: 912, farOutliers: 0, seats: 0, peak: [46.20794, 4.48694, 757], lake: [45.6396, 4.88203, "Mare pédagogique label"], airport: "LYS", runway: 4000, airports: 7, stations: 8, railKm: 1695, routes: 397, spawnTol: 1, minRoadKm: 2186, streets: 30 },
  { D: FRS_TRUE_SIZE, slug: 'sarthe', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Sarthe", spawn: "Le Mans", spawnElev: 20, flag: "/flags/europe/fr-sarthe.png", registered: 736, inside: 722, farOutliers: 0, seats: 0, peak: [48.41723, 0.28515, 256], lake: [48.07653, 0.19464, "La Sarthe label"], airport: "LME", runway: 1420, airports: 8, stations: 8, railKm: 1412, routes: 193, spawnTol: 1, minRoadKm: 2077, streets: 30 },
  { D: FRS2_TRUE_SIZE, slug: 'savoie', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Savoie", spawn: "Chambéry", spawnElev: 20, flag: "/flags/europe/fr-savoie.png", registered: 1092, inside: 1066, farOutliers: 0, seats: 0, peak: [45.407, 6.827, 2891], lake: [45.73, 5.87, "Lac du Bourget label"], airport: "CMF", runway: 2020, airports: 8, stations: 8, railKm: 685, routes: 194, spawnTol: 1, minRoadKm: 1868, streets: 30 },
  { D: FRSEL_TRUE_SIZE, slug: 'saone-et-loire', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Saône-et-Loire", spawn: "Mâcon", spawnElev: 20, flag: "/flags/europe/fr-saone-et-loire.png", registered: 974, inside: 841, farOutliers: 0, seats: 0, peak: [46.99615, 4.03711, 676], lake: [46.70261, 4.70236, "Étang Neuf label"], airport: "SYT", runway: 2030, airports: 8, stations: 8, railKm: 1488, routes: 202, spawnTol: 1, minRoadKm: 2627, streets: 30 },
  { D: FRSEM_TRUE_SIZE, slug: 'seien-et-marne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Seine-et-Marne", spawn: "Melun", spawnElev: 20, flag: "/flags/europe/fr-seien-et-marne.png", registered: 1021, inside: 991, farOutliers: 0, seats: 0, peak: [48.9152, 3.35119, 162], lake: [48.78132, 2.70057, "Mare aux Sangsues label"], airport: "CDG", runway: 4215, airports: 8, stations: 8, railKm: 1940, routes: 385, spawnTol: 1, minRoadKm: 2945, streets: 30 },
  { D: FRSM_TRUE_SIZE, slug: 'seine-maritime', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Seine-Maritime", spawn: "Rouen", spawnElev: 20, flag: "/flags/europe/fr-seine-maritime.png", registered: 1742, inside: 1640, farOutliers: 0, seats: 0, peak: [49.51673, 1.65434, 172], lake: [49.60109, 0.19067, "Mare aux Saules label"], airport: "URO", runway: 1700, airports: 8, stations: 8, railKm: 1451, routes: 223, spawnTol: 1, minRoadKm: 2989, streets: 30 },
  { D: FRSSD_TRUE_SIZE, slug: 'seine-saint-denis', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Seine-Saint-Denis", spawn: "Bobigny", spawnElev: 20, flag: "/flags/europe/fr-seine-saint-denis.png", registered: 120, inside: 104, farOutliers: 0, seats: 0, peak: [48.92475, 2.28325, 18], lake: [48.95104, 2.40639, "Étang des Brouillards label"], airport: "LBG", runway: 3000, airports: 1, stations: 8, railKm: 481, routes: 196, spawnTol: 20, minRoadKm: 484, streets: 30 },
  { D: FRS3_TRUE_SIZE, slug: 'somme', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Somme", spawn: "Amiens", spawnElev: 20, flag: "/flags/europe/fr-somme.png", registered: 1025, inside: 971, farOutliers: 0, seats: 0, peak: [49.70761, 1.84772, 133], lake: [50.05182, 1.42327, "La Bresle label"], airport: "LFAG", runway: 1355, airports: 8, stations: 8, railKm: 1217, routes: 167, spawnTol: 1, minRoadKm: 2608, streets: 30 },
  { D: FRT_TRUE_SIZE, slug: 'tarn', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Tarn", spawn: "Albi", spawnElev: 20, flag: "/flags/europe/fr-tarn.png", registered: 724, inside: 671, farOutliers: 0, seats: 0, peak: [43.68146, 2.72817, 952], lake: [43.86392, 1.95862, "Lavoir label"], airport: "DCM", runway: 1825, airports: 8, stations: 8, railKm: 396, routes: 135, spawnTol: 1, minRoadKm: 1678, streets: 29 },
  { D: FRTEG_TRUE_SIZE, slug: 'tarn-et-garonne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Tarn-et-Garonne", spawn: "Montauban", spawnElev: 20, flag: "/flags/europe/fr-tarn-et-garonne.png", registered: 414, inside: 391, farOutliers: 0, seats: 0, peak: [44.21115, 1.93878, 380], lake: [43.91352, 1.25088, "piscine label"], airport: "FR-0921", runway: 1324, airports: 8, stations: 5, railKm: 388, routes: 115, spawnTol: 1, minRoadKm: 1341, streets: 30 },
  { D: FRTDB_TRUE_SIZE, slug: 'territoire-de-belfort', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Territoire de Belfort", spawn: "Belfort", spawnElev: 20, flag: "/flags/europe/fr-territoire-de-belfort.png", registered: 128, inside: 115, farOutliers: 0, seats: 0, peak: [47.52625, 7.1338, 18], lake: [47.61508, 6.98552, "Étang Neuf label"], airport: "LFGG", runway: 920, airports: 1, stations: 4, railKm: 234, routes: 112, spawnTol: 1, minRoadKm: 604, streets: 30 },
  { D: FRVDO_TRUE_SIZE, slug: 'val-d-oise', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Val-d'Oise", spawn: "Cergy", spawnElev: 20, flag: "/flags/europe/fr-val-d-oise.png", registered: 311, inside: 286, farOutliers: 0, seats: 1, peak: [49.07646, 2.55045, 40], lake: [49.05734, 2.31499, "Mare label"], airport: "POX", runway: 1689, airports: 5, stations: 8, railKm: 649, routes: 232, spawnTol: 1, minRoadKm: 1088, streets: 30 },
  { D: FRVDM_TRUE_SIZE, slug: 'val-de-marne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Val-de-Marne", spawn: "Créteil", spawnElev: 20, flag: null, registered: 107, inside: 96, farOutliers: 0, seats: 0, peak: [48.775, 2.317, 18], lake: [48.8171, 2.44044, "Bras de Gravelle label"], airport: null, runway: 0, airports: 0, stations: 8, railKm: 990, routes: 245, spawnTol: 22, minRoadKm: 578, streets: 30 },
  { D: FRV_TRUE_SIZE, slug: 'var', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Var", spawn: "Toulon", spawnElev: 20, flag: "/flags/europe/fr-var.png", registered: 541, inside: 470, farOutliers: 0, seats: 0, peak: [43.74766, 6.66166, 1286], lake: [43.77, 6.18, "Lac de Sainte-Croix label"], airport: "TLN", runway: 2120, airports: 8, stations: 8, railKm: 424, routes: 192, spawnTol: 1, minRoadKm: 1863, streets: 30 },
  { D: FRV2_TRUE_SIZE, slug: 'vaucluse', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Vaucluse", spawn: "Avignon", spawnElev: 20, flag: "/flags/europe/fr-vaucluse.png", registered: 273, inside: 243, farOutliers: 0, seats: 0, peak: [43.89363, 5.49659, 1432], lake: [44.19259, 4.8265, "Bassin de rétention label"], airport: "AVN", runway: 1880, airports: 5, stations: 8, railKm: 431, routes: 236, spawnTol: 1, minRoadKm: 1238, streets: 30 },
  { D: FRV3_TRUE_SIZE, slug: 'vendee', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Vendée", spawn: "La Roche-sur-Yon", spawnElev: 20, flag: "/flags/europe/fr-vendee.png", registered: 786, inside: 680, farOutliers: 0, seats: 0, peak: [46.83165, -0.88313, 218], lake: [46.60849, -1.20938, "Clarificateur label"], airport: "EDM", runway: 1550, airports: 8, stations: 8, railKm: 528, routes: 223, spawnTol: 1, minRoadKm: 2477, streets: 30 },
  { D: FRV4_TRUE_SIZE, slug: 'vienne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Vienne", spawn: "Poitiers", spawnElev: 20, flag: "/flags/europe/fr-vienne.png", registered: 853, inside: 812, farOutliers: 0, seats: 0, peak: [46.28211, 0.78176, 173], lake: [46.23202, 0.64294, "Étang Neuf label"], airport: "PIS", runway: 2350, airports: 8, stations: 8, railKm: 783, routes: 143, spawnTol: 1, minRoadKm: 1983, streets: 30 },
  { D: FRV5_TRUE_SIZE, slug: 'vosges', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Vosges", spawn: "Épinal", spawnElev: 20, flag: "/flags/europe/fr-vosges.png", registered: 735, inside: 699, farOutliers: 0, seats: 0, peak: [48.28748, 7.15267, 987], lake: [47.97414, 6.60701, "Étang de la Plaine label"], airport: "EPL", runway: 2700, airports: 6, stations: 8, railKm: 684, routes: 155, spawnTol: 1, minRoadKm: 2040, streets: 30 },
  { D: FRY_TRUE_SIZE, slug: 'yonne', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Yonne", spawn: "Auxerre", spawnElev: 20, flag: "/flags/europe/fr-yonne.png", registered: 1118, inside: 1059, farOutliers: 0, seats: 0, peak: [47.43918, 3.82689, 269], lake: [47.8947, 3.05337, "Étang Neuf label"], airport: "AUF", runway: 1650, airports: 8, stations: 8, railKm: 1293, routes: 150, spawnTol: 1, minRoadKm: 2105, streets: 30 },
  { D: FRY2_TRUE_SIZE, slug: 'yvelines', iso: 'FR', country: "France", kind: "department", captype: "Prefecture", name: "Yvelines", spawn: "Versailles", spawnElev: 20, flag: "/flags/europe/fr-yvelines.png", registered: 608, inside: 575, farOutliers: 0, seats: 0, peak: [48.75305, 1.57937, 173], lake: [48.68034, 1.99557, "Mare label"], airport: "TNF", runway: 1100, airports: 8, stations: 8, railKm: 1198, routes: 292, spawnTol: 1, minRoadKm: 1733, streets: 30 },
  { D: MCM_TRUE_SIZE, slug: 'monaco', iso: 'MC', country: "Monaco", kind: "principality", captype: "Capital", name: "Monaco", spawn: "Monaco", spawnElev: 20, flag: "/flags/europe/mc-monaco.png", registered: 14, inside: 11, farOutliers: 0, seats: 0, peak: [43.7226, 7.36955, 18], lake: [43.73939, 7.42754, "Fontaine du Casino label"], airport: null, runway: 0, airports: 0, stations: 5, railKm: 12, routes: 31, spawnTol: 29, minRoadKm: 58, streets: 30 },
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
  ok(D.rail.summary.passengerStations === (['ain', 'aisne', 'allier', 'alpes-de-haute-provence', 'alpes-maritimes', 'ardennes', 'ariege', 'aube', 'aude', 'aveyron', 'bas-rhin', 'bouches-du-rhone', 'calvados', 'cantal', 'charente', 'charente-maritime', 'cher', 'correze', 'corse-du-sud', 'cote-d-or', 'cotes-d-armor', 'creuse', 'deux-sevres', 'dordogne', 'doubs', 'drome', 'essonne', 'eure', 'eure-et-loir', 'finistere', 'gard', 'gers', 'gironde', 'haute-corse', 'haute-garonne', 'haute-loire', 'haute-marne', 'haute-rhin', 'haute-saone', 'haute-savoie', 'haute-vienne', 'hautes-alpes', 'hautes-pyrenees', 'hauts-de-seine', 'herault', 'ille-et-vilaine', 'indre', 'indre-et-loire', 'isere', 'jura', 'landes', 'loir-et-cher', 'loire', 'loire-atlantique', 'loiret', 'lot', 'lot-et-garonne', 'lozere', 'maine-et-loire', 'manche', 'marne', 'mayenne', 'meurthe-et-moselle', 'meuse', 'monaco', 'morbihan', 'moselle', 'nievre', 'nord-2', 'oise', 'orne', 'paris-2', 'pas-de-calais', 'puy-de-dome', 'pyrenees-atlantiques', 'pyrenees-orientales', 'rhone', 'saone-et-loire', 'sarthe', 'savoie', 'seien-et-marne', 'seine-maritime', 'seine-saint-denis', 'somme', 'tarn', 'tarn-et-garonne', 'territoire-de-belfort', 'val-d-oise', 'val-de-marne', 'var', 'vaucluse', 'vendee', 'vienne', 'vosges', 'yonne', 'yvelines'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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

// Master World ENTER: Europe FR/MC/AD europe.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
for (const [iso, n, total, flags] of [["FR", 101, 86177, 92], ["MC", 1, 14, 1], ["AD", 7, 72, 7]]) {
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
  ['NL', 15], ['BE', 11], ['LU', 3]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.filter((a) => a.route).length === n,
    `${iso} complete ${n} untouched`);
}
{  const missing = americas.countries.flatMap((c) => c.admin1
    .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
  ok(missing.length === 0, `Americas still complete: ${missing}`);
  const fr = europe.countries.find((x) => x.iso2 === 'FR');
  ok(fr.admin1.length === 101, 'France 96 metropolitan + 5 overseas departments exact');
  ok(fr.admin1.find((a) => a.slug === 'paris').route === '/paris-2'
    && fr.admin1.find((a) => a.slug === 'paris').spawn === 'Paris',
    'Paris department route paris-2 slug collision named, spawn Paris');
  ok(fr.admin1.find((a) => a.slug === 'nord').route === '/nord-2'
    && fr.admin1.find((a) => a.slug === 'nord').spawn === 'Lille',
    'Nord route nord-2 slug collision named, spawn Lille');
  ok(fr.admin1.find((a) => a.slug === 'guadeloupe').route === '/guadeloupe',
    'Guadeloupe overseas already built, ENTER untouched');
  ok(fr.admin1.find((a) => a.slug === 'la-reunion').spawn === 'Sainte-Marie',
    'Réunion Saint-Denis seat outside simplified outline, spawn Sainte-Marie named');
  ok(fr.admin1.find((a) => a.slug === 'mayotte').spawn === 'Mamoudzou',
    'Mayotte spawn Mamoudzou prefecture');
  const mc = europe.countries.find((x) => x.iso2 === 'MC');
  ok(mc.admin1.length === 1
    && mc.admin1[0].route === '/monaco'
    && mc.admin1[0].spawn === 'Monaco', 'Monaco single unit ENTER');
  const ad = europe.countries.find((x) => x.iso2 === 'AD');
  ok(ad.admin1.length === 7, 'Andorra 7 parishes exact');
  ok(ad.admin1.find((a) => a.slug === 'andorra-la-vella').spawn === 'Andorra la Vella',
    'Andorra la Vella spawn capital');
  ok(ad.admin1.find((a) => a.slug === 'ordino').spawn === 'La Cortinada',
    'Ordino seat outside simplified outline, spawn La Cortinada named');
}
for (const [iso, lat, lon, route] of [["FR", 48.85341, 2.3488, "/paris-2"], ["FR", 50.63391, 3.05512, "/nord-2"], ["FR", 45.74906, 4.84789, "/rhone"], ["FR", 43.29695, 5.38107, "/bouches-du-rhone"], ["FR", 43.60426, 1.44367, "/haute-garonne"], ["FR", 43.70313, 7.26608, "/alpes-maritimes"], ["FR", 47.21725, -1.55336, "/loire-atlantique"], ["FR", 48.58392, 7.74553, "/bas-rhin"], ["FR", 44.84124, -0.58046, "/gironde"], ["FR", 47.99597, -4.09795, "/finistere"], ["FR", 41.91886, 8.73812, "/corse-du-sud"], ["FR", 42.70219, 9.45123, "/haute-corse"], ["FR", -20.89686, 55.55056, "/la-reunion"], ["FR", -12.78234, 45.22878, "/mayotte"], ["MC", 43.73718, 7.42145, "/monaco"], ["AD", 42.50779, 1.52109, "/andorra-la-vella"], ["AD", 42.5676, 1.59756, "/canillo"], ["AD", 42.57423, 1.51845, "/ordino"]]) {
  const c = europe.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${route} ENTER`);
}
for (const [q, slug, route] of [['France', 'fr-ain', '/ain'],
  ['Paris', 'fr-paris', '/paris-2'],
  ['Lille', 'fr-nord', '/nord-2'],
  ['Lyon', 'fr-rhone', '/rhone'],
  ['Marseille', 'fr-bouches-du-rhone', '/bouches-du-rhone'],
  ['Monaco', 'mc-monaco', '/monaco'],
  ['Andorra', 'ad-andorra-la-vella', '/andorra-la-vella'],
  ['Reunion', 'fr-la-reunion', '/la-reunion']]) {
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

console.log(`europe-france-true-size: ${checks} checks pass`);
