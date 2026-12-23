// BC Layer 7 utilities DATA module only (no scene/page wiring
// in this round — those files must not be touched here).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BC_UTILITIES, BC_UTILITIES_SUMMARY, BC_GENERATING_STATIONS,
  BC_STORAGE_DAMS, BC_MAJOR_SUBSTATIONS, BC_TRANSMISSION_CORRIDORS,
  BC_WATER_FACILITIES, BC_MODELLED_PIPES, BC_UNDERGROUND,
  BC_HELD_DAMS, BC_HELD_POWER_LINES, BC_HELD_WATER_SYSTEMS,
  BC_HELD_CAVES, BC_HELD_SUBSTATION_TOWNS, bcUtilityPathKm,
  bcModelledPylonCount, bcNearestUtility,
} from '../lib/british-columbia/utilities.js';

// Held geography reconciliation (verbatim anchors preserved).
assert.equal(BC_HELD_DAMS.length, 10);
assert.equal(BC_HELD_POWER_LINES.length, 5);
assert.equal(BC_HELD_WATER_SYSTEMS.length, 14);
assert.equal(BC_HELD_CAVES.length, 9);
assert.equal(BC_HELD_SUBSTATION_TOWNS.length, 12);
for (const town of BC_HELD_SUBSTATION_TOWNS) {
  assert.ok(BC_MAJOR_SUBSTATIONS.some((s) => s.serviceArea.includes(town)
    || s.name.includes(town)), `held substation town ${town}`);
}
for (const held of BC_HELD_WATER_SYSTEMS) {
  assert.ok(BC_WATER_FACILITIES.some((w) => w.held && w.name === held.name
    && w.lat === held.lat && w.lon === held.lon), held.name);
}
for (const cave of BC_HELD_CAVES) {
  assert.ok(BC_UNDERGROUND.some((u) => u.held && u.kind === 'cave'
    && u.name === cave.name), cave.name);
}

// Generating: 32 BC Hydro hydro + 10 other major = 42.
assert.equal(BC_UTILITIES_SUMMARY.generatingStations, 42);
assert.equal(BC_UTILITIES_SUMMARY.bcHydroHydroStations, 32);
assert.equal(BC_UTILITIES_SUMMARY.bcHydroHydroMwShareBasis, 13270.6);
assert.equal(BC_UTILITIES_SUMMARY.bcHydroTotalCapacityMwPublished, 13446.7);
const byId = Object.fromEntries(BC_GENERATING_STATIONS.map((r) => [r.id, r]));
assert.equal(byId['gm-shrum'].mw, 2857); assert.equal(byId['gm-shrum'].mwHeld, 2730);
assert.equal(byId.mica.mw, 2746.5); assert.equal(byId.revelstoke.mw, 2480);
assert.equal(byId['site-c'].mw, 1230); assert.equal(byId['site-c'].mwHeld, 1100);
assert.match(byId['site-c'].capacityNote, /expected/);
assert.equal(byId.kemano.mw, 896); assert.equal(byId['seven-mile'].mw, 805);
assert.equal(byId['arrow-lakes-gs'].mw, 185);
assert.equal(byId['waneta-expansion'].mw, 340);
assert.match(byId.waneta.capacityNote, /164\.4/);
assert.ok(BC_GENERATING_STATIONS.every((r) => r.mw > 0 && r.label.includes('MW')));
assert.ok(BC_STORAGE_DAMS.every((r) => r.mw === 0));
assert.ok(BC_STORAGE_DAMS.some((r) => r.id === 'hugh-keenleyside'));
assert.ok(BC_STORAGE_DAMS.some((r) => r.id === 'kenney'));

// Transmission: voltages, modelled honesty, published lengths
// exceed straight-anchor modelled km (bends not surveyed).
assert.equal(BC_TRANSMISSION_CORRIDORS.length, 22);
assert.deepEqual([...BC_UTILITIES_SUMMARY.voltageClassesKv], [500, 287, 230, 138, 69, 60]);
for (const c of BC_TRANSMISSION_CORRIDORS) {
  assert.equal(c.geometry, 'modelled-corridor');
  assert.match(c.label, /modelled corridor, not surveyed/);
  assert.ok([500, 287, 230, 138].includes(c.voltageKv), c.id);
  assert.ok(c.points.length >= 2 && bcUtilityPathKm(c.points) > 5, c.id);
  assert.ok(bcModelledPylonCount(c) >= 2, c.id);
  for (const p of c.points) {
    assert.ok(p.lat > 48 && p.lat < 60.1 && p.lon > -140 && p.lon < -113, c.id);
  }
}
const corr = Object.fromEntries(BC_TRANSMISSION_CORRIDORS.map((c) => [c.id, c]));
assert.ok(bcUtilityPathKm(corr['ntl-287'].points) > 250
  && bcUtilityPathKm(corr['ntl-287'].points) < 344); // published 344 km
assert.ok(bcUtilityPathKm(corr['north-coast-500'].points) < 450); // ~450 published
assert.ok(bcUtilityPathKm(corr['kemano-287'].points) < 82); // 82 published
assert.equal(corr['vi-north-500'].submarine, true);
assert.equal(corr['vi-south-230'].voltageKv, 230);
assert.match(corr['alberta-intertie-500'].note, /138 kV/);
assert.match(corr['us-intertie-500'].note, /230 kV/);
assert.ok(BC_UTILITIES_SUMMARY.transmissionCorridorKmModelled > 3500
  && BC_UTILITIES_SUMMARY.transmissionCorridorKmModelled < 4500);
assert.ok(BC_UTILITIES_SUMMARY.modelledPylons > 8000);

// Substations: major subset only, never claimed as all 292.
assert.equal(BC_MAJOR_SUBSTATIONS.length, 39);
assert.equal(BC_UTILITIES_SUMMARY.bcHydroSubstationsPublished, 292);
for (const s of BC_MAJOR_SUBSTATIONS) {
  assert.ok(s.voltagesKv.length >= 1 && s.label.includes('kV'), s.id);
  assert.ok(['town-anchor-modelled', 'published-anchor'].includes(s.placement), s.id);
}
assert.equal(BC_MAJOR_SUBSTATIONS.find((s) => s.id === 'arnott').placement, 'published-anchor');
assert.ok(BC_MAJOR_SUBSTATIONS.some((s) => s.code === 'WSN' && s.voltagesKv.includes(500)));
assert.ok(BC_MAJOR_SUBSTATIONS.some((s) => s.code === 'GLN'));
assert.ok(BC_MAJOR_SUBSTATIONS.some((s) => s.code === 'SKA' && s.voltagesKv.includes(287)));

// Water/sewer: capacities only where published, honest outfalls.
assert.equal(BC_WATER_FACILITIES.length, 30);
assert.equal(BC_MODELLED_PIPES.length, 15);
const fac = Object.fromEntries(BC_WATER_FACILITIES.map((r) => [r.id, r]));
assert.equal(fac['seymour-capilano-plant-capacity'].capacityMLd, 1800);
assert.equal(fac['coquitlam-plant-capacity'].capacityMLd, 380);
assert.equal(fac['mcloughlin-capacity'].capacityMLd, 108);
assert.equal(fac['mcloughlin-capacity'].treatment, 'tertiary');
assert.equal(fac['iona-treatment-note'].treatment, 'primary');
assert.equal(fac['lulu-island-wwtp'].treatment, 'secondary');
assert.ok(BC_WATER_FACILITIES.filter((r) => r.capacityMLd !== null).length >= 3);
for (const p of BC_MODELLED_PIPES) {
  assert.equal(p.geometry, 'modelled-pipe');
  assert.match(p.label, /modelled pipe, not surveyed/);
}
assert.ok(BC_MODELLED_PIPES.some((p) => p.kind === 'combined'
  && /overflow/.test(p.note)));
assert.ok(BC_MODELLED_PIPES.some((p) => p.kind === 'storm'
  && /untreated/.test(p.note)));
assert.ok(BC_MODELLED_PIPES.some((p) => p.id === 'mcloughlin-outfall-pipe'
  && p.diameterM === 2 && p.depthM === 60));

// Underground: 9 held caves + hydro/water bores + powerhouses.
assert.equal(BC_UNDERGROUND.length, 14);
assert.equal(BC_UNDERGROUND.filter((u) => u.kind === 'cave').length, 9);
assert.ok(BC_UNDERGROUND.some((u) => /Kemano Tunnels/.test(u.name) && u.lengthKm === 16));
assert.ok(BC_UNDERGROUND.some((u) => /Capilano/.test(u.name) && u.lengthKm === 7.1));

// Nearest + bounds + no magenta anywhere in the module.
const fraser = bcNearestUtility(54.0569, -124.8519, 'substation');
assert.ok(fraser && fraser.id === 'glenannan' && fraser.distM < 5000, JSON.stringify(fraser));
const van = bcNearestUtility(49.2827, -123.1207);
assert.ok(van && van.distM < 2000);
for (const pool of [BC_GENERATING_STATIONS, BC_MAJOR_SUBSTATIONS,
  BC_WATER_FACILITIES, BC_UNDERGROUND]) {
  for (const r of pool) {
    assert.ok(r.lat > 48 && r.lat < 60.1 && r.lon > -140 && r.lon < -113, r.id || r.name);
    assert.ok(Number.isFinite(r.x) && Number.isFinite(r.z), r.id || r.name);
  }
}
assert.equal(BC_UTILITIES.summary, BC_UTILITIES_SUMMARY);
const src = readFileSync(new URL('../lib/british-columbia/utilities.js', import.meta.url), 'utf8');
assert.ok(!src.includes('#ff00ff') && !src.toLowerCase().includes('magenta'));
assert.match(src, /NOT done here/); // scene wiring gated, data only
assert.match(src, /Open Government Licence/);
console.log(`bc-layer7-utilities PASS (${BC_UTILITIES_SUMMARY.generatingStations} generating, ${BC_UTILITIES_SUMMARY.transmissionCorridors} corridors/${BC_UTILITIES_SUMMARY.transmissionCorridorKmModelled} km modelled, ${BC_UTILITIES_SUMMARY.majorSubstations} substations, ${BC_UTILITIES_SUMMARY.waterFacilities} water facilities, ${BC_UTILITIES_SUMMARY.modelledPipes} modelled pipes, ${BC_UTILITIES_SUMMARY.underground} underground)`);
