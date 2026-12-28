// tests/brazil-true-size.test.mjs — Master World
// Brazil 26 states + Distrito Federal (Dec 27 2026): every
// federal unit true-size Layers 0-10 + Airports + register,
// same stack as Canada provinces / USA states / Mexico /
// Central America / Colombia / Ecuador / Peru / Bolivia; data
// sources honest (GeoNames register ALL 72,393 places plotted,
// admin1 sums reconcile exactly, Goias 781 is the real
// GeoNames count; OpenStreetMap per-state bbox extracts
// roads/rail/peaks/water deduped + clipped, OurAirports + OSM
// runway geometry); ENTER from Master World Brazil; prior
// countries unbroken. Operating rail labelled where Brazil
// freight/metro service exists, historic/yard in Acre/
// Amazonas/Roraima/Amapa/Rondonia, no modelled trains.
// Flags all 27 verified in Master World. Route clashes:
// /amazonas-brazil (plain Colombia), /distrito-federal-brazil
// (plain Mexico City).
import assert from 'node:assert';
import fs from 'node:fs';
import { BRAC_TRUE_SIZE } from '../lib/acre/true-size.js';
import { BRAL_TRUE_SIZE } from '../lib/alagoas/true-size.js';
import { BRAP_TRUE_SIZE } from '../lib/amapa/true-size.js';
import { BRAM_TRUE_SIZE } from '../lib/amazonas-brazil/true-size.js';
import { BRBA_TRUE_SIZE } from '../lib/bahia/true-size.js';
import { BRCE_TRUE_SIZE } from '../lib/ceara/true-size.js';
import { BRDF_TRUE_SIZE } from '../lib/distrito-federal-brazil/true-size.js';
import { BRES_TRUE_SIZE } from '../lib/espirito-santo/true-size.js';
import { BRGO_TRUE_SIZE } from '../lib/goias/true-size.js';
import { BRMA_TRUE_SIZE } from '../lib/maranhao/true-size.js';
import { BRMT_TRUE_SIZE } from '../lib/mato-grosso/true-size.js';
import { BRMS_TRUE_SIZE } from '../lib/mato-grosso-do-sul/true-size.js';
import { BRMG_TRUE_SIZE } from '../lib/minas-gerais/true-size.js';
import { BRPR_TRUE_SIZE } from '../lib/parana/true-size.js';
import { BRPB_TRUE_SIZE } from '../lib/paraiba/true-size.js';
import { BRPA_TRUE_SIZE } from '../lib/para/true-size.js';
import { BRPE_TRUE_SIZE } from '../lib/pernambuco/true-size.js';
import { BRPI_TRUE_SIZE } from '../lib/piaui/true-size.js';
import { BRRN_TRUE_SIZE } from '../lib/rio-grande-do-norte/true-size.js';
import { BRRS_TRUE_SIZE } from '../lib/rio-grande-do-sul/true-size.js';
import { BRRJ_TRUE_SIZE } from '../lib/rio-de-janeiro/true-size.js';
import { BRRO_TRUE_SIZE } from '../lib/rondonia/true-size.js';
import { BRRR_TRUE_SIZE } from '../lib/roraima/true-size.js';
import { BRSC_TRUE_SIZE } from '../lib/santa-catarina/true-size.js';
import { BRSE_TRUE_SIZE } from '../lib/sergipe/true-size.js';
import { BRSP_TRUE_SIZE } from '../lib/sao-paulo/true-size.js';
import { BRTO_TRUE_SIZE } from '../lib/tocantins/true-size.js';
import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { D: BRAC_TRUE_SIZE, slug: 'acre', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Acre", spawn: "Rio Branco", spawnElev: 143, flag: "/flags/americas/br-acre.png", registered: 631, inside: 591, farOutliers: 0, seats: 4, peak: [-8.02477, -73.61605, 457], lake: [-9.9718, -67.82983, "Piscina label"], airport: "RBR", runway: 2158, airports: 8, stations: 0, railKm: 0, routes: 51, spawnTol: 1, minRoadKm: 1434, streets: 30 },
  { D: BRAL_TRUE_SIZE, slug: 'alagoas', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Alagoas", spawn: "Maceió", spawnElev: 7, flag: "/flags/americas/br-alagoas.png", registered: 1137, inside: 1082, farOutliers: 0, seats: 1, peak: [-9.13056, -37.76694, 633], lake: [-10.17251, -36.66274, "Várzea da Boacica label"], airport: "MCZ", runway: 2602, airports: 8, stations: 8, railKm: 421, routes: 203, spawnTol: 1, minRoadKm: 3189, streets: 30 },
  { D: BRAP_TRUE_SIZE, slug: 'amapa', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Amapá", spawn: "Macapá", spawnElev: 16, flag: "/flags/americas/br-amapa.png", registered: 323, inside: 278, farOutliers: 0, seats: 1, peak: [0.9, -52.0, 525], lake: [-0.10804, -51.29136, "Lago Caieira label"], airport: "MCP", runway: 2100, airports: 8, stations: 4, railKm: 212, routes: 40, spawnTol: 1, minRoadKm: 1209, streets: 30 },
  { D: BRAM_TRUE_SIZE, slug: 'amazonas-brazil', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Amazonas", spawn: "Manaus", spawnElev: 92, flag: "/flags/americas/br-amazonas.png", registered: 2521, inside: 2499, farOutliers: 0, seats: 8, peak: [0.8, -66.0075, 2246], lake: [-1.92, -59.48, "Balbina Reservoir label"], airport: "MAO", runway: 2700, airports: 8, stations: 0, railKm: 3, routes: 96, spawnTol: 1, minRoadKm: 3302, streets: 30 },
  { D: BRBA_TRUE_SIZE, slug: 'bahia', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Bahia", spawn: "Salvador", spawnElev: 8, flag: "/flags/americas/br-bahia.png", registered: 6049, inside: 5763, farOutliers: 0, seats: 41, peak: [-13.29634, -41.90745, 1525], lake: [-9.45, -40.83, "Sobradinho Reservoir label"], airport: "SSA", runway: 3005, airports: 8, stations: 8, railKm: 2342, routes: 1123, spawnTol: 1, minRoadKm: 29133, streets: 30 },
  { D: BRCE_TRUE_SIZE, slug: 'ceara', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Ceará", spawn: "Fortaleza", spawnElev: 21, flag: "/flags/americas/br-ceara.png", registered: 4577, inside: 4510, farOutliers: 0, seats: 6, peak: [-4.77139, -40.11639, 866], lake: [-4.83709, -39.01809, "Açude label"], airport: "FOR", runway: 2755, airports: 8, stations: 8, railKm: 1654, routes: 582, spawnTol: 1, minRoadKm: 11066, streets: 30 },
  { D: BRDF_TRUE_SIZE, slug: 'distrito-federal-brazil', iso: 'BR', country: "Brazil", kind: "federal district", captype: "Federal district capital", name: "Distrito Federal", spawn: "Brasília", spawnElev: 1172, flag: "/flags/americas/br-distrito-federal.png", registered: 232, inside: 228, farOutliers: 0, seats: 0, peak: [-15.5915, -48.12153, 1006], lake: [-15.8, -47.84, "Lake Paranoa label"], airport: "BSB", runway: 3300, airports: 8, stations: 8, railKm: 158, routes: 253, spawnTol: 1, minRoadKm: 2123, streets: 30 },
  { D: BRES_TRUE_SIZE, slug: 'espirito-santo', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Espírito Santo", spawn: "Vitória", spawnElev: 3, flag: "/flags/americas/br-espirito-santo.png", registered: 1227, inside: 1157, farOutliers: 0, seats: 5, peak: [-20.43492, -41.79582, 2173], lake: [-19.45761, -40.16588, "Lagoa Piabanha label"], airport: "VIX", runway: 2058, airports: 8, stations: 8, railKm: 1064, routes: 259, spawnTol: 1, minRoadKm: 5175, streets: 30 },
  { D: BRGO_TRUE_SIZE, slug: 'goias', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Goiás", spawn: "Goiânia", spawnElev: 749, flag: "/flags/americas/br-goias.png", registered: 781, inside: 767, farOutliers: 0, seats: 11, peak: [-13.99167, -47.48694, 1268], lake: [-13.83, -48.3, "Serra da Mesa Reservoir label"], airport: "GYN", runway: 2286, airports: 8, stations: 8, railKm: 1886, routes: 753, spawnTol: 1, minRoadKm: 18586, streets: 30 },
  { D: BRMA_TRUE_SIZE, slug: 'maranhao', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Maranhão", spawn: "São Luís", spawnElev: 24, flag: "/flags/americas/br-maranhao.png", registered: 3692, inside: 3595, farOutliers: 1, seats: 8, peak: [-5.5, -45.5, 600], lake: [-2.7027, -42.85639, "Lagoa do Junco label"], airport: "SLZ", runway: 2386, airports: 8, stations: 8, railKm: 2314, routes: 463, spawnTol: 1, minRoadKm: 9964, streets: 30 },
  { D: BRMT_TRUE_SIZE, slug: 'mato-grosso', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Mato Grosso", spawn: "Cuiabá", spawnElev: 165, flag: "/flags/americas/br-mato-grosso.png", registered: 1363, inside: 1349, farOutliers: 0, seats: 26, peak: [-15.04111, -60.08504, 802], lake: [-15.50552, -55.41062, "Lagoa Encantada label"], airport: "CGB", runway: 2300, airports: 8, stations: 1, railKm: 550, routes: 333, spawnTol: 1, minRoadKm: 20115, streets: 30 },
  { D: BRMS_TRUE_SIZE, slug: 'mato-grosso-do-sul', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Mato Grosso do Sul", spawn: "Campo Grande", spawnElev: 532, flag: "/flags/americas/br-mato-grosso-do-sul.png", registered: 1208, inside: 1187, farOutliers: 0, seats: 6, peak: [-19.20191, -57.59237, 799], lake: [-22.48, -52.95, "Porto Primavera Reservoir label"], airport: "CGR", runway: 2600, airports: 8, stations: 8, railKm: 1757, routes: 296, spawnTol: 1, minRoadKm: 9059, streets: 30 },
  { D: BRMG_TRUE_SIZE, slug: 'minas-gerais', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Minas Gerais", spawn: "Belo Horizonte", spawnElev: 888, flag: "/flags/americas/br-minas-gerais.png", registered: 5646, inside: 5583, farOutliers: 0, seats: 70, peak: [-22.05887, -44.67274, 1778], lake: [-20.67, -46.32, "Furnas Reservoir label"], airport: "CNF", runway: 3600, airports: 8, stations: 8, railKm: 8370, routes: 1988, spawnTol: 1, minRoadKm: 34573, streets: 30 },
  { D: BRPR_TRUE_SIZE, slug: 'parana', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Paraná", spawn: "Curitiba", spawnElev: 934, flag: "/flags/americas/br-parana.png", registered: 9574, inside: 9449, farOutliers: 1, seats: 36, peak: [-25.25274, -48.80878, 1408], lake: [-25.0, -54.6, "Itaipu Reservoir label"], airport: "IGU", runway: 2705, airports: 8, stations: 8, railKm: 3189, routes: 1447, spawnTol: 1, minRoadKm: 19238, streets: 30 },
  { D: BRPB_TRUE_SIZE, slug: 'paraiba', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Paraíba", spawn: "João Pessoa", spawnElev: 37, flag: "/flags/americas/br-paraiba.png", registered: 1833, inside: 1760, farOutliers: 0, seats: 7, peak: [-7.25282, -37.38398, 906], lake: [-6.83908, -37.19721, "Açude Novo label"], airport: "JPA", runway: 2515, airports: 8, stations: 8, railKm: 854, routes: 515, spawnTol: 1, minRoadKm: 5744, streets: 30 },
  { D: BRPA_TRUE_SIZE, slug: 'para', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Pará", spawn: "Belém", spawnElev: 10, flag: "/flags/americas/br-para.png", registered: 2548, inside: 2317, farOutliers: 0, seats: 10, peak: [-6.5, -57.5, 450], lake: [-3.83, -49.65, "Tucurui Reservoir label"], airport: "BEL", runway: 2800, airports: 8, stations: 3, railKm: 810, routes: 335, spawnTol: 1, minRoadKm: 9607, streets: 30 },
  { D: BRPE_TRUE_SIZE, slug: 'pernambuco', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Pernambuco", spawn: "Recife", spawnElev: 4, flag: "/flags/americas/br-pernambuco.png", registered: 2865, inside: 2775, farOutliers: 2, seats: 8, peak: [-7.82274, -38.05604, 945], lake: [-8.06239, -39.1178, "Reservatório Salgueiro label"], airport: "REC", runway: 3007, airports: 8, stations: 8, railKm: 1683, routes: 767, spawnTol: 1, minRoadKm: 8210, streets: 30 },
  { D: BRPI_TRUE_SIZE, slug: 'piaui', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Piauí", spawn: "Teresina", spawnElev: 72, flag: "/flags/americas/br-piaui.png", registered: 3515, inside: 3437, farOutliers: 0, seats: 90, peak: [-4.38612, -41.42564, 630], lake: [-6.60119, -41.82568, "Lagoa do Mato label"], airport: "THE", runway: 2200, airports: 8, stations: 5, railKm: 642, routes: 364, spawnTol: 1, minRoadKm: 10834, streets: 30 },
  { D: BRRN_TRUE_SIZE, slug: 'rio-grande-do-norte', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Rio Grande do Norte", spawn: "Natal", spawnElev: 30, flag: "/flags/americas/br-rio-grande-do-norte.png", registered: 1970, inside: 1918, farOutliers: 0, seats: 4, peak: [-6.85574, -36.68394, 604], lake: [-5.8795, -35.95836, "Lagoa Grande label"], airport: "NAT", runway: 3000, airports: 8, stations: 8, railKm: 715, routes: 344, spawnTol: 1, minRoadKm: 5439, streets: 30 },
  { D: BRRS_TRUE_SIZE, slug: 'rio-grande-do-sul', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Rio Grande do Sul", spawn: "Porto Alegre", spawnElev: 10, flag: "/flags/americas/br-rio-grande-do-sul.png", registered: 2518, inside: 2482, farOutliers: 0, seats: 57, peak: [-28.61867, -49.80048, 1058], lake: [-31.2, -51.3, "Lagoa dos Patos label"], airport: "POA", runway: 3200, airports: 8, stations: 8, railKm: 3888, routes: 2021, spawnTol: 1, minRoadKm: 20958, streets: 30 },
  { D: BRRJ_TRUE_SIZE, slug: 'rio-de-janeiro', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Rio de Janeiro", spawn: "Rio de Janeiro", spawnElev: 2, flag: "/flags/americas/br-rio-de-janeiro.png", registered: 4039, inside: 3881, farOutliers: 0, seats: 7, peak: [-22.38024, -44.66155, 2094], lake: [-22.67532, -42.71549, "Açude label"], airport: "GIG", runway: 4000, airports: 8, stations: 8, railKm: 2308, routes: 1165, spawnTol: 3, minRoadKm: 8051, streets: 30 },
  { D: BRRO_TRUE_SIZE, slug: 'rondonia', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Rondônia", spawn: "Porto Velho", spawnElev: 85, flag: "/flags/americas/br-rondonia.png", registered: 561, inside: 547, farOutliers: 0, seats: 11, peak: [-11.0, -63.5, 922], lake: [-12.03717, -60.64482, "Alagado label"], airport: "PVH", runway: 2400, airports: 8, stations: 2, railKm: 368, routes: 74, spawnTol: 1, minRoadKm: 3818, streets: 30 },
  { D: BRRR_TRUE_SIZE, slug: 'roraima', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Roraima", spawn: "Boa Vista", spawnElev: 85, flag: "/flags/americas/br-roraima.png", registered: 322, inside: 316, farOutliers: 0, seats: 3, peak: [5.03319, -60.61037, 1650], lake: [0.77531, -61.9825, "Catrimani label"], airport: "BVB", runway: 2700, airports: 8, stations: 0, railKm: 0, routes: 70, spawnTol: 1, minRoadKm: 1872, streets: 30 },
  { D: BRSC_TRUE_SIZE, slug: 'santa-catarina', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Santa Catarina", spawn: "Florianópolis", spawnElev: 3, flag: "/flags/americas/br-santa-catarina.png", registered: 4737, inside: 4568, farOutliers: 0, seats: 22, peak: [-27.90959, -49.32154, 1367], lake: [-26.63139, -51.04358, "Pesque e Pague label"], airport: "FLN", runway: 2400, airports: 8, stations: 8, railKm: 1252, routes: 1417, spawnTol: 1, minRoadKm: 10797, streets: 30 },
  { D: BRSE_TRUE_SIZE, slug: 'sergipe', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Sergipe", spawn: "Aracaju", spawnElev: 4, flag: "/flags/americas/br-sergipe.png", registered: 747, inside: 715, farOutliers: 0, seats: 1, peak: [-10.4, -37.5, 562], lake: [-10.50515, -37.04784, "Lagoa Grande label"], airport: "AJU", runway: 2200, airports: 7, stations: 8, railKm: 285, routes: 208, spawnTol: 1, minRoadKm: 2428, streets: 30 },
  { D: BRSP_TRUE_SIZE, slug: 'sao-paulo', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "São Paulo", spawn: "São Paulo", spawnElev: 760, flag: "/flags/americas/br-sao-paulo.png", registered: 7168, inside: 7066, farOutliers: 1, seats: 71, peak: [-22.42825, -44.84297, 2098], lake: [-20.38, -51.37, "Ilha Solteira Reservoir label"], airport: "GRU", runway: 3700, airports: 8, stations: 8, railKm: 8332, routes: 6140, spawnTol: 1, minRoadKm: 41570, streets: 30 },
  { D: BRTO_TRUE_SIZE, slug: 'tocantins', iso: 'BR', country: "Brazil", kind: "state", captype: "State capital", name: "Tocantins", spawn: "Palmas", spawnElev: 260, flag: "/flags/americas/br-tocantins.png", registered: 609, inside: 594, farOutliers: 0, seats: 15, peak: [-12.6, -47.2, 1005], lake: [-10.17, -48.4, "Palmas Lake label"], airport: "PMW", runway: 2500, airports: 8, stations: 0, railKm: 899, routes: 173, spawnTol: 1, minRoadKm: 8402, streets: 30 },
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
  ok(D.register.some((e) => e.type === captype), `${slug} capital plotted`);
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
  ok(D.roads.summary.heldStreetsMatched === streets && streets >= 2,
    `${slug} curated streets matched honest count`);
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon), `${slug} nearest road spawn`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > 200, `${slug} modelled streetlights`);
  // Layer 5 rail: operating lines labelled only where they exist
  // labelled; no modelled trains anywhere.
  ok(D.rail.summary.source.includes('OpenStreetMap'), `${slug} OSM rail source labelled`);
  ok(D.rail.summary.trackKm === railKm, `${slug} historic track km honest`);
  ok(D.rail.summary.stations === stations, `${slug} heritage stations`);
  ok(D.rail.summary.passengerStations === (['alagoas','bahia','ceara','distrito-federal-brazil','espirito-santo','goias','maranhao','mato-grosso','mato-grosso-do-sul','minas-gerais','parana','paraiba','para','pernambuco','piaui','rio-grande-do-norte','rio-grande-do-sul','rio-de-janeiro','santa-catarina','sergipe','sao-paulo','tocantins'].includes(slug) ? stations : 0) && D.rail.summary.freightStations === 0,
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
  ok(life.movers.length > 50, `${slug} population traffic/pedestrians modelled`);
  ok(D.infoLines.length === 14, `${slug} info lines per layer`);
  const info = D.infoLines.join(' ');
  for (const word of ['Register:', 'Layer 1', 'Layer 2', 'Layer 3', 'Layer 4',
    'Layer 5', 'Layer 6', 'Layer 7', 'Layer 8', 'Layer 9', 'Airports layer',
    'Layer 10', 'modelled', 'not live', 'OpenStreetMap', 'GeoNames',
    '26 of 26 states plus Distrito Federal',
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

// Master World ENTER: Brazil 26 states + Distrito Federal (27).
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
{
  const c = americas.countries.find((x) => x.iso2 === 'BR');
  ok(c.admin1.length === 27, 'BR 27 federal units in Master World');
  ok(c.admin1.every((a) => a.route && a.spawn), 'BR ENTER route + spawn all');
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === c.registerCount
    && c.registerCount === 72393,
    'BR admin1 register counts reconcile with country total 72,393');
  ok(c.admin1.find((a) => a.slug === 'goias').registerCount === 781,
    'Goias register 781 is the real GeoNames count, named not padded');
}
const br = americas.countries.find((c) => c.iso2 === 'BR');
ok(br.admin1.find((a) => a.slug === 'amazonas').route === '/amazonas-brazil', 'BR Amazonas disambiguated');
ok(br.admin1.find((a) => a.slug === 'distrito-federal').route === '/distrito-federal-brazil', 'BR Distrito Federal disambiguated');
ok(br.admin1.find((a) => a.slug === 'distrito-federal').spawn === 'Brasília', 'Brasilia capital spawn');
for (const [lat, lon, route] of [[-15.77972, -47.92972, '/distrito-federal-brazil'],
  [-23.5475, -46.63611, '/sao-paulo'], [-22.90642, -43.18223, '/rio-de-janeiro'],
  [-3.10194, -60.025, '/amazonas-brazil'], [-2.44, -54.71, '/para'],
  [-12.97563, -38.49096, '/bahia'], [-3.71722, -38.54306, '/ceara'],
  [-30.03283, -51.23019, '/rio-grande-do-sul'], [-9.97472, -67.81, '/acre'],
  [2.81972, -60.67333, '/roraima'], [-25.42778, -49.27306, '/parana'],
  [-16.67861, -49.25389, '/goias'], [-19.92083, -43.93778, '/minas-gerais'],
  [-8.76194, -63.90389, '/rondonia']])
  ok(admin1At(br, lat, lon)?.route === route, `tap ${route} ENTER`);
for (const [q, slug, route] of [['Brazil', 'br-acre', '/acre'],
  ['Sao Paulo', 'br-sao-paulo', '/sao-paulo'], ['Rio de Janeiro', 'br-rio-de-janeiro', '/rio-de-janeiro'],
  ['Manaus', 'br-amazonas', '/amazonas-brazil'], ['Brasilia', 'br-distrito-federal', '/distrito-federal-brazil'],
  ['Salvador', 'br-bahia', '/bahia'], ['Fortaleza', 'br-ceara', '/ceara'],
  ['Belem', 'br-para', '/para'], ['Curitiba', 'br-parana', '/parana'],
  ['Goiania', 'br-goias', '/goias'], ['Porto Alegre', 'br-rio-grande-do-sul', '/rio-grande-do-sul'],
  ['Recife', 'br-pernambuco', '/pernambuco']]) {
  const hit = searchMasterWorld(q, americas.countries).find((r) => r.slug === slug);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
for (const [iso, n] of [['MX', 32], ['GT', 22], ['BZ', 6], ['HN', 18], ['SV', 14], ['NI', 17], ['CR', 7], ['PA', 12], ['CO', 33], ['EC', 24], ['PE', 26], ['BO', 9]]) {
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

console.log(`brazil-true-size: ${checks} checks pass`);
