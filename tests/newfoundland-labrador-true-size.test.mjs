// tests/newfoundland-labrador-true-size.test.mjs — Newfoundland and Labrador true-size stack
// through rem (Dec 23 2026, Atlantic layer by layer same as BC).
import assert from 'node:assert';
import { NEWFOUNDLAND_LABRADOR_TRUE_SIZE as D } from '../lib/newfoundland-labrador/true-size.js';
import { NEWFOUNDLAND_LABRADOR_REGISTER_META as meta } from '../lib/newfoundland-labrador/register.js';

let n = 0; const ok = (c, m) => { assert(c, m); n += 1; };

// Layer 0+1 REM register + true-size terrain
ok(meta.remCount > 0 && meta.registerTotal === meta.remCount + meta.patchCount, 'register reconciles REM+patches');
ok(D.register.length === meta.registerTotal, 'register plotted count');
ok(D.register.filter((e) => e.remOriginal).length === meta.remCount, 'REM verbatim count');
ok(D.register.every((e) => Number.isFinite(e.lat) && Number.isFinite(e.lon)), 'all plotted');
ok(new Set(D.register.map((e) => e.name + '|' + e.type)).size === D.register.length, 'no duplicate register entries');
ok(D.placeByName(D.spawnPlace), 'spawn place exists');
const spawn = D.placeByName(D.spawnPlace);
ok(D.isProvinceLand(spawn.lat, spawn.lon), 'spawn in province');
ok(D.infoLines.length >= 2, 'honest info lines');
ok(D.fitAltM > 100000 && D.introDescent === true, 'scale-to-fit intro descent');
ok(D.portals.length >= 4, 'portals wired');

// Layer 2 water
ok(D.water.summary.lakes >= 8, 'lakes plotted');
ok(D.water.summary.rivers >= 8, 'rivers plotted');
const lake = D.water.lakes[0];
ok(D.water.waterAt(lake.lat, lake.lon)?.name === lake.name, 'waterAt lake anchor');
ok(D.water.seaAnchors.length === D.water.summary.seaAnchors, 'sea anchors reconcile');

// Layer 3 placement validation
ok(D.placementSummary.total === meta.registerTotal, 'placement covers register');
ok(D.placementSummary.inside + D.placementSummary.corrected === D.placementSummary.total, 'placement reconciles');
ok(D.register.every((e) => e.placement && e.placement.footprintRadiusM > 0), 'placement + footprint attached');
ok(D.register.every((e) => D.isProvinceLand(e.lat, e.lon)), 'every plotted point on land polygon');

// Layer 4 roads + streetlights
ok(D.roads.summary.routes >= 10, 'numbered routes');
ok(D.roads.summary.highwayKm > 500, 'highway km');
ok(D.roads.summary.streets >= 50, 'named streets');
ok(D.roads.highways.every((h) => h.route !== '0'), 'no junk route 0');
ok(D.roads.routeAnchors().length === D.roads.summary.routes, 'route anchors reconcile');
const lights = D.roads.streetlights(D.register);
ok(lights.length > 1000, 'modelled streetlights generated');
ok(lights.every((l) => l.heightM >= 7 && l.heightM <= 12), 'streetlight true spec heights');
const near = D.roads.nearestRoad(spawn.lat, spawn.lon);
ok(near && near.distM < 5000, 'nearest road at spawn');

// Layer 5 rail + stations + trains
ok(D.rail.summary.trackKm > 100, 'track km');
ok(D.rail.summary.stations >= 10, 'stations');
ok(D.rail.trainRuns().length >= 2, 'modelled train runs resolve to track');
ok(D.rail.trainRuns().every((r) => r.service.speedKmh >= 40 && r.service.speedKmh <= 100), 'true train speeds');
ok(D.rail.anchors().length >= 1, 'subdivision anchors');

// Extra layers 6-10 + airports
const extraById = Object.fromEntries(D.extraLayers.map((l) => [l.id, l]));
for (const id of ['crossings', 'utilities', 'built', 'nature', 'airports', 'life']) {
  const layer = extraById[id];
  ok(layer, id + ' layer present');
  ok(layer.markers.length > 0 && layer.markers.length <= 6500, id + ' markers within scene cap');
  ok(layer.labels.length <= 260, id + ' labels within scene cap');
  ok(layer.markers.every((m) => m.wrap), id + ' every marker names a wrap');
  ok(layer.lines.every((l) => l.wrap), id + ' every line names a wrap');
  ok(layer.movers.every((m) => m.wrap && m.speedKmh > 0), id + ' movers wrapped at true speeds');
}

ok(extraById.crossings.movers.length >= 2, 'modelled ferry movers');
ok(extraById.crossings.labels.some((l) => /bridge|causeway/i.test(l.text)), 'named bridges labelled');

ok(extraById.utilities.labels.some((l) => /MW/.test(l.sub)), 'generating MW labelled');
ok(extraById.utilities.lines.some((l) => l.wrap === 'transmission-line'), 'transmission corridors');
ok(extraById.utilities.markers.some((m) => m.wrap === 'underground-rock'), 'underground below grade');

ok(extraById.built.summary.modelledBuildings > 1000, 'modelled building clusters counted');
ok(extraById.built.labels.some((l) => /modelled buildings/.test(l.sub)), 'modelled counts labelled');

ok(extraById.nature.summary.picnicSites >= 10, 'picnic sites');
ok(extraById.nature.markers.some((m) => m.wrap === 'picnic-wood' && m.w === 1.8), 'picnic tables true 1.8 m');

ok(extraById.airports.movers.length >= 3, 'modelled air routes');
ok(extraById.airports.markers.some((m) => m.wrap === 'runway' && m.d >= 1500), 'true-length runways');
ok(extraById.airports.movers.every((m) => m.speedKmh >= 250), 'true cruise speeds');

ok(extraById.life.movers.length >= 5, 'life movers (traffic + vessels)');
ok(extraById.life.labels.some((l) => /not tracked|not live/.test(l.sub)), 'life honesty labels');

// Texture wraps every layer
const wrapIds = new Set(D.wraps.map((w) => w.id));
ok(D.wraps.length >= 59, 'wrap inventory complete');
ok(D.wrapSummary.surfaces === D.wraps.length, 'wrap summary reconciles');
for (const layer of D.extraLayers) {
  for (const item of [...layer.markers, ...layer.lines, ...layer.movers]) {
    ok(wrapIds.has(item.wrap), layer.id + ' wrap exists: ' + item.wrap);
  }
}
ok(D.wraps.every((w) => !/magenta/i.test(JSON.stringify(w))), 'no magenta wraps');

// REM connected final
ok(D.layerTitle.includes('REM connected'), 'final REM-connected title');
ok(D.infoLines.some((l) => /REM connected/.test(l)), 'REM connection labelled');
ok(D.register.every((e) => e.name && e.type), 'every REM entry searchable by name+type');

console.log('newfoundland-labrador-true-size rem: ' + n + ' checks PASS');
