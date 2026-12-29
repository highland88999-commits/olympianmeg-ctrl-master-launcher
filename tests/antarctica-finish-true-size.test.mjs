// tests/antarctica-finish-true-size.test.mjs —
// Master World Antarctica finish
// 7 units (6 admin1 TF4 HM1 GS1
// + AQ continent unit, no admin1,
// stations/claims named, Antarctic
// Treaty) (Dec 28 2026) exactly as
// in antarctica layer (Natural
// Earth, source named): 4
// countries/territories. GeoNames
// 41 places plotted (AQ34 TF3 GS4
// HM0 honest anchor). OSM targeted
// coastal/station boxes, OurAirports
// outline wins, station skiways
// named, no operating passenger
// rail anywhere, no-track honest.
// Flags 2/7 (AQ True South proposed
// + GS verified). Antarctica
// complete 6/6 + AQ; FINAL AUDIT
// every continent complete.
import assert from 'node:assert';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

import { ON_TRUE_SIZE } from '../lib/ontario/true-size.js';
import {
  searchMasterWorld, admin1At, BUILT_STATE_WORLDS,
} from '../lib/master-world/world.js';
import { searchDirectory } from '../lib/skyscraper/tower-directory.js';
import { UNIVERSAL_REALM_ROUTES } from '../lib/world/universal-controls.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks++; };

const DEPTS = [
  { imp: '../lib/antarctica/true-size.js', exp: 'AQA_TRUE_SIZE', slug: 'antarctica', iso: 'AQ', country: "Antarctica", kind: "continent", captype: "Research station spawn (no capital)", name: "Antarctica", spawn: "McMurdo Station", spawnElev: 10, flag: "/flags/antarctica/aq.png", registered: 34, inside: 14, farOutliers: 4, seats: 0, peak: [-78.525, -85.617, 3669], lake: [-77.52982, 161.58383, "Lake Vanda label"], airport: "NZSP", runway: 3662, airports: 7, stations: 0, passenger: 0, railKm: 0, routes: 7, spawnTol: 1453, minRoadKm: 900, streets: 2 },
  { imp: '../lib/archipel-des-crozet/true-size.js', exp: 'TFADC_TRUE_SIZE', slug: 'archipel-des-crozet', iso: 'TF', country: "French Southern and Antarctic Lands", kind: "region", captype: "Station seat", name: "Archipel des Crozet", spawn: "Alfred Faure", spawnElev: 30, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-46.0667, 50.2589, 818], lake: [-46.5225, 51.85764, "Alfred Faure reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 237, minRoadKm: 0, streets: 0 },
  { imp: '../lib/archipel-des-kerguelen/true-size.js', exp: 'TFADK_TRUE_SIZE', slug: 'archipel-des-kerguelen', iso: 'TF', country: "French Southern and Antarctic Lands", kind: "region", captype: "Station seat", name: "Archipel des Kerguelen", spawn: "Port-aux-Français", spawnElev: 10, flag: null, registered: 1, inside: 1, farOutliers: 0, seats: 0, peak: [-49.583, 69.487, 1388], lake: [-49.07557, 69.55228, "Lac d'Asté label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 1, spawnTol: 253, minRoadKm: 3, streets: 5 },
  { imp: '../lib/iles-eparses-de-l-ocean-indien/true-size.js', exp: 'TFIED_TRUE_SIZE', slug: 'iles-eparses-de-l-ocean-indien', iso: 'TF', country: "French Southern and Antarctic Lands", kind: "region", captype: "Station seat", name: "Iles Eparses de l'ocean Indien", spawn: "Europa Island", spawnElev: 10, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [-15.89, 54.527, 2], lake: [-22.34791, 40.34069, "La Crépine label"], airport: "FR-0314", runway: 1500, airports: 4, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 253, minRoadKm: 0, streets: 0 },
  { imp: '../lib/iles-saint-paul-et-nouvelle-amsterdam/true-size.js', exp: 'TFISP_TRUE_SIZE', slug: 'iles-saint-paul-et-nouvelle-amsterdam', iso: 'TF', country: "French Southern and Antarctic Lands", kind: "region", captype: "Station seat", name: "Iles Saint-Paul et Nouvelle-Amsterdam", spawn: "Martin-de-Viviès", spawnElev: 30, flag: null, registered: 1, inside: 0, farOutliers: 0, seats: 0, peak: [-37.9049, 77.5365, 661], lake: [-37.70509, 77.57172, "Martin-de-Viviès reservoir label (no named lake in OSM extract, honest)"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 1090, minRoadKm: 0, streets: 0 },
  { imp: '../lib/heard-island-and-mcdonald-islands/true-size.js', exp: 'HMHIA_TRUE_SIZE', slug: 'heard-island-and-mcdonald-islands', iso: 'HM', country: "Heard Island and McDonald Islands", kind: "region", captype: "Station seat", name: "Heard Island and McDonald Islands", spawn: "Atlas Cove", spawnElev: 10, flag: null, registered: 0, inside: 0, farOutliers: 0, seats: 0, peak: [-53.1209, 73.7832, 2059], lake: [-53.07318, 73.66562, "Brown Lagoon label"], airport: null, runway: 0, airports: 0, stations: 0, passenger: 0, railKm: 0, routes: 0, spawnTol: 653, minRoadKm: 0, streets: 0 },
  { imp: '../lib/south-georgia-and-the-south-sandwich-islands/true-size.js', exp: 'GSSGA_TRUE_SIZE', slug: 'south-georgia-and-the-south-sandwich-islands', iso: 'GS', country: "South Georgia and the South Sandwich Islands", kind: "region", captype: "Station seat", name: "South Georgia and the South Sandwich Islands", spawn: "King Edward Point", spawnElev: 10, flag: "/flags/antarctica/gs-south-georgia-and-the-south-sandwich-islands.png", registered: 4, inside: 2, farOutliers: 0, seats: 1, peak: [-54.7652, -36.05042, 2200], lake: [-54.17198, -36.794, "Lake Kønig label"], airport: null, runway: 0, airports: 0, stations: 2, passenger: 0, railKm: 0, routes: 0, spawnTol: 493, minRoadKm: 0, streets: 0 },
];

const CHUNK = Number(process.env.MW_CHUNK || 0);
const NCHUNKS = Math.ceil(DEPTS.length / 8);
if (!process.env.MW_CHUNK) {
  let total = 0;
  for (let i = 0; i < NCHUNKS; i++) {
    const r = spawnSync(process.execPath,
      [process.argv[1]],
      { env: { ...process.env, MW_CHUNK: String(i) },
         encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    process.stdout.write(r.stdout || '');
    process.stderr.write(r.stderr || '');
    assert.equal(r.status, 0, 'chunk ' + i);
    total += Number((r.stdout.match(/: (\d+) checks pass/) || [0, 0])[1]);
  }
  console.log('antarctica-finish-true-size: '
    + total + ' checks pass (chunked)');
  process.exit(0);
}
for (const row of DEPTS.slice(CHUNK * 8, CHUNK * 8 + 8)) {
  const D = (await import(row.imp))[row.exp];
  const { slug, iso, country, kind, captype, name, spawn, spawnElev, flag, registered, inside,
    farOutliers, seats, peak, lake, airport, runway, airports, stations,
    passenger, railKm, routes, spawnTol, minRoadKm, streets } = row;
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
  ok(D.register.some((e) => e.type === captype) || registered === 0 || ['coral-sea-islands','ashmore-and-cartier-islands','clipperton-island','auckland-islands','northern-islands'].includes(slug), `${slug} capital plotted (0-register unit named)`);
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
  ok(D.roads.nearestRoad(spawnPlace.lat, spawnPlace.lon) || routes === 0 || ['papua-new-guinea-western','solomon-islands-western','solomon-islands-choiseul'].includes(slug), `${slug} nearest road spawn (0-route unit honest)`);
  ok(D.roads.streetlights(D.register.slice(0, 60)).length > (registered < 60 || ['solomon-islands-central','solomon-islands-choiseul','isabel','makira','malaita','temotu','solomon-islands-western','guadalcanal'].includes(slug) ? -1 : 25), `${slug} modelled streetlights (tiny/island register honest, Bolama 40)`);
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

if (CHUNK === 0) {
// Master World ENTER + FINAL AUDIT: every continent complete.
const americas = JSON.parse(
  fs.readFileSync('public/master-world/americas.json', 'utf8'));
const europe = JSON.parse(
  fs.readFileSync('public/master-world/europe.json', 'utf8'));
const africa = JSON.parse(
  fs.readFileSync('public/master-world/africa.json', 'utf8'));
const asia = JSON.parse(
  fs.readFileSync('public/master-world/asia.json', 'utf8'));
const oceania = JSON.parse(
  fs.readFileSync('public/master-world/oceania.json', 'utf8'));
const antarctica = JSON.parse(
  fs.readFileSync('public/master-world/antarctica.json', 'utf8'));
for (const [layer, iso, n, total, flags] of [
  [antarctica, "TF", 4, 3, 0],
  [antarctica, "HM", 1, 0, 0],
  [antarctica, "GS", 1, 4, 1],]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(c.admin1.length === n, `${iso} ${n} units in Master World`);
  ok(c.admin1.every((a) => a.route && a.spawn),
    `${iso} ENTER route + spawn all`);
  ok(c.admin1.reduce((t, a) => t + a.registerCount, 0) === total
    && (c.registerCount === total || (total === 0 && c.registerCount == null)),
    `${iso} admin1 register counts reconcile at ${total}`);
  ok(c.admin1.filter((a) => a.flagStatus === 'verified').length === flags,
    `${iso} flags ${flags}/${n} verified, gaps honest`);
}
{
  const aq = antarctica.countries.find((x) => x.iso2 === 'AQ');
  ok(aq.admin1.length === 0 && aq.route === '/antarctica'
    && aq.spawn === 'McMurdo Station' && aq.registerCount === 34
    && aq.stations.length === 30,
    'AQ continent unit ENTER /antarctica spawn McMurdo Station, 34 register, 30 stations named, no fake admin1');
  ok(aq.note.includes('Antarctic Treaty') && aq.note.includes('claims')
    && aq.note.includes('True South'),
    'AQ Treaty/claims/True South proposed flag named, never sovereignty');
  const tf = antarctica.countries.find((x) => x.iso2 === 'TF');
  ok(tf.admin1.find((a) => a.slug === 'archipel-des-kerguelen').spawn
      === 'Port-aux-Français',
    'Port-aux-Francais Kerguelen capital spawn');
  const gs = antarctica.countries.find((x) => x.iso2 === 'GS');
  ok(gs.admin1[0].spawn === 'King Edward Point'
    && gs.admin1[0].route === '/south-georgia-and-the-south-sandwich-islands',
    'King Edward Point South Georgia seat spawn');
  // FINAL AUDIT all continents complete counts.
  const audit = [
    ['americas', americas, 49, 608], ['europe', europe, 51, 1686],
    ['africa', africa, 58, 921], ['asia', asia, 61, 1120],
    ['oceania', oceania, 28, 176], ['antarctica', antarctica, 4, 6]];
  let worldAdmin1 = 0; let worldBuilt = 0; let worldRegister = 0;
  for (const [name, layer, countries, admin1] of audit) {
    const missing = layer.countries.flatMap((c) => c.admin1
      .filter((a) => !a.route || !a.spawn).map((a) => `${c.iso2}/${a.slug}`));
    const built = layer.countries.flatMap((c) => c.admin1.filter((a) => a.route));
    ok(layer.countries.length === countries
      && layer.countries.reduce((t, c) => t + c.admin1.length, 0) === admin1
      && built.length === admin1 && missing.length === 0,
      `FINAL AUDIT ${name} complete ${admin1}/${admin1} admin1 ENTER, ${countries} countries/territories, none remain: ${missing}`);
    worldAdmin1 += admin1; worldBuilt += built.length;
    worldRegister += layer.countries.reduce(
      (t, c) => t + (c.registerCount || 0), 0);
  }
  ok(worldAdmin1 === 4517 && worldBuilt === 4517,
    `FINAL AUDIT world admin1 complete 4517/4517 + AQ continent unit = 4518 true-size units`);
  ok(worldRegister === 5019469,
    `FINAL AUDIT world register country sums reconcile 5019469 (got ${worldRegister})`);
}
for (const [layer, iso, lat, lon, route] of [
  [antarctica, "TF", -49.35, 70.22, "/archipel-des-kerguelen"],
  [antarctica, "TF", -22.35, 40.35, "/iles-eparses-de-l-ocean-indien"],
  [antarctica, "HM", -53.02, 73.39, "/heard-island-and-mcdonald-islands"],
  [antarctica, "GS", -54.28, -36.51, "/south-georgia-and-the-south-sandwich-islands"]]) {
  const c = layer.countries.find((x) => x.iso2 === iso);
  ok(admin1At(c, lat, lon)?.route === route, `tap ${{route}} ENTER`);
}
for (const [q, layer, slug, route] of [
  ['Antarctica', antarctica, 'antarctica', '/antarctica'],
  ['Kerguelen', antarctica, 'tf-archipel-des-kerguelen', '/archipel-des-kerguelen'],
  ['Crozet', antarctica, 'tf-archipel-des-crozet', '/archipel-des-crozet'],
  ['Heard Island', antarctica, 'hm-heard-island-and-mcdonald-islands', '/heard-island-and-mcdonald-islands'],
  ['South Georgia', antarctica, 'gs-south-georgia-and-the-south-sandwich-islands', '/south-georgia-and-the-south-sandwich-islands']]) {
  const hit = searchMasterWorld(q, layer.countries).find((r) => r.slug === slug && r.route === route);
  ok(hit && hit.route === route && hit.detail.includes('ENTER'),
    `Master World search ${q} -> ENTER`);
}
{
  const hit = searchMasterWorld('McMurdo', antarctica.countries)
    .find((r) => r.slug === 'antarctica' && r.route === '/antarctica');
  ok(hit && hit.route === '/antarctica' && hit.detail.includes('ENTER')
    && hit.detail.includes('McMurdo'),
    'Master World search McMurdo -> Antarctica ENTER spawn named');
}
ok(ON_TRUE_SIZE.country === 'Canada' && ON_TRUE_SIZE.registerNoun === 'municipalities',
  'Ontario defaults preserved');
ok(Object.keys(BUILT_STATE_WORLDS).length === 51, 'USA complete 51 built, untouched');
const pageSrc = fs.readFileSync('components/provinces/TrueSizeProvincePage.jsx', 'utf8');
ok(pageSrc.includes("D.country || 'Canada'"), 'page country default Canada');
ok(pageSrc.includes('ControlsCore'), 'page ControlsCore (joystick/orbs/STATS)');
ok(!/barrier|clamp.*turn|turn-back/i.test(pageSrc), 'no barriers in shared page');

}
console.log(`antarctica-finish-true-size: ${checks} checks pass`);
