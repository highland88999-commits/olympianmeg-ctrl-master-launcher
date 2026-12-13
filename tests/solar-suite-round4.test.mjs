// tests/solar-suite-round4.test.mjs
// Solar Suite Round 4: per-system Venus port + star bases +
// star helium collection (plan §8, §11, §13 Round 4; calls
// 14/15 PROPOSED shapes built reversible).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createSystem, addStarToSystem, sanitizeSystems,
  BASE_INTERIOR_OPTIONS,
} from '../lib/solar/systems.js';
import {
  BASE_INTERIOR_MAP, baseInteriorFor, PORT_SURFACES,
  PORT_BLUEPRINT_ID, BASE_BLUEPRINT_ID, portLayout, baseLayout,
  structureClearance, ensureSystemStructures, starHeliumCap,
  collectorState, systemHeliumWaiting, creditStarHelium,
  creditLiveHelium, collectStarHelium, isSystemOwner,
} from '../lib/solar/bases.js';
import {
  STRUCTURE_BLUEPRINTS, EVERY_BLUEPRINT, ALL_BLUEPRINTS,
  blueprintById, blueprintsForElement, proofBlueprint,
  proofAllBlueprints,
} from '../lib/solar/blueprints.js';
import { VENUS_PORT_WRAP_PLAN } from '../lib/ships/venus-port.js';
import { STAR_HELIUM_PER_MIN, heliumFromStar } from '../lib/ships/helium.js';
import { SHIP_INTERIORS, shipInteriorRoom } from '../lib/ships/interiors.js';
import { isOfferableWrapId } from '../lib/solar/wraps.js';
import { sanitizeSystemDefinition, systemToRow, rowToSystem } from '../lib/solar/sync.js';

function born(extra = {}) {
  const { system, error } = createSystem({
    position: { x: 2000, y: 10, z: -501 },
    starType: 'yellow',
    baseInterior: 'observatory',
    ringCount: 3,
    planets: [{ archetypeId: 'terran', source: 'prebuilt', radius: 10 }],
    systems: [],
    ownerId: 'MERLIN',
    nowMs: 1000000,
    ...extra,
  });
  assert.equal(error, undefined);
  return system;
}

test('birth auto-spawns the port and the star base + collector', () => {
  const system = born();
  assert.equal(system.port.blueprintId, PORT_BLUEPRINT_ID);
  assert.equal(system.port.builtAtMs, 1000000);
  assert.equal(system.stars[0].base.blueprintId, BASE_BLUEPRINT_ID);
  assert.equal(system.stars[0].base.interiorId, 'observatory');
  assert.deepEqual(system.stars[0].helium, { accrued: 0, lastSeenMs: 1000000 });
});

test('legacy systems gain port + bases on load, no data loss', () => {
  const legacy = {
    v: 1, id: 'sys-2000,10,-501', coordinates: { x: 2000, y: 10, z: -501 },
    ownerId: 'MERLIN', createdAtMs: 5,
    stars: [{ type: 'red-dwarf', offset: { x: 0, y: 0, z: 0 }, baseInterior: 'greenhouse' }],
    ringCount: 2,
    planets: [{ id: 'planet-1', kind: 'ocean', radius: 10, distance: 120, angle: 1 }],
    pricing: { prebuilt: 1 }, multiStarStyle: null,
  };
  const [loaded] = sanitizeSystems({ v: 1, systems: [legacy] }).systems;
  assert.equal(loaded.port.blueprintId, PORT_BLUEPRINT_ID);
  assert.equal(loaded.stars[0].base.interiorId, 'greenhouse');
  assert.equal(loaded.planets[0].kind, 'ocean');
  assert.equal(loaded.pricing.prebuilt, 1);
  // Idempotent: ensuring again changes nothing (same object).
  assert.equal(ensureSystemStructures(loaded), loaded);
  // Server definition JSON carries the new fields, no schema change.
  const definition = sanitizeSystemDefinition(legacy, 2000);
  assert.equal(definition.port.blueprintId, PORT_BLUEPRINT_ID);
  const row = systemToRow(legacy, 'uid-1', 2000);
  const back = rowToSystem(row);
  assert.equal(back.stars[0].base.blueprintId, BASE_BLUEPRINT_ID);
  assert.equal(back.ownerId, 'uid-1');
});

test('every added star gets its own base; existing collector state survives', () => {
  const system = born();
  const withHelium = {
    ...system,
    stars: [{ ...system.stars[0], helium: { accrued: 42, lastSeenMs: 900000 } }],
  };
  const { system: twin, error } = addStarToSystem(withHelium, {
    starType: 'red-dwarf', style: 'twin', baseInterior: 'hangar-bay',
  });
  assert.equal(error, undefined);
  assert.equal(twin.stars.length, 2);
  assert.equal(twin.stars[0].helium.accrued, 42);
  assert.equal(twin.stars[0].base.interiorId, 'observatory');
  assert.equal(twin.stars[1].base.interiorId, 'hangar-bay');
  assert.equal(twin.stars[1].helium.accrued, 0);
  assert.equal(structureClearance(twin).ok, true);
});

test('interior mapping: 6 starter names map to real interiors (call 14)', () => {
  assert.deepEqual(Object.keys(BASE_INTERIOR_MAP).sort(),
    [...BASE_INTERIOR_OPTIONS].sort());
  for (const id of BASE_INTERIOR_OPTIONS) {
    const mapped = baseInteriorFor(id);
    assert.ok(mapped.label && mapped.source, id);
    for (const wrapId of Object.values(mapped.surfaces)) {
      assert.ok(isOfferableWrapId(wrapId), `${id} ${wrapId} current`);
    }
    if (mapped.shipId) {
      // The mapped room is a real ship-interior room, and the
      // base wears that room's own floor/wall wraps.
      const room = shipInteriorRoom(mapped.shipId, mapped.roomId);
      assert.ok(room, `${id} -> ${mapped.shipId}/${mapped.roomId}`);
      assert.ok(SHIP_INTERIORS[mapped.shipId], id);
      if (room.floor) assert.equal(mapped.surfaces.floor, room.floor, id);
      if (room.wall) assert.equal(mapped.surfaces.wall, room.wall, id);
      assert.equal(mapped.standIn, false, id);
    } else {
      // Mars Outpost: real place, procedural surfaces — the
      // catalog stand-in is flagged, never silent.
      assert.equal(id, 'mars-outpost');
      assert.equal(mapped.standIn, true);
    }
  }
  assert.equal(baseInteriorFor('nonsense').label, 'Mars Outpost');
});

test('port wears the hub port four dark blue wraps, never drifting', () => {
  const hubIds = VENUS_PORT_WRAP_PLAN.map((r) => r.catalogId).sort();
  assert.deepEqual(Object.values(PORT_SURFACES).sort(), hubIds);
  for (const wrapId of Object.values(PORT_SURFACES)) {
    assert.ok(isOfferableWrapId(wrapId), wrapId);
  }
});

test('port + base layout clears stars, planets, rings, each other', () => {
  for (const starType of ['red-dwarf', 'white-dwarf', 'yellow', 'red-giant', 'blue-giant']) {
    const system = born({ starType, ringCount: 5 });
    const clearance = structureClearance(system);
    assert.equal(clearance.ok, true, `${starType}: ${clearance.problems.join(' ')}`);
    const port = portLayout(system);
    assert.ok(port.parkPosition.y > port.platformTopY);
    assert.equal(port.anchor.z, -120); // over the innermost ring, straight ahead
    const base = baseLayout(system, 0);
    assert.ok(base.portalPosition.z > base.centre.z); // portal faces outward (+Z single star)
  }
  // Triangle of blue giants — the worst case.
  const tri = {
    stars: ['blue-giant', 'blue-giant', 'blue-giant'].map((type, i) => ({
      type,
      offset: [{ x: 0, y: 0, z: -119 }, { x: -103, y: 0, z: 60 }, { x: 103, y: 0, z: 60 }][i],
    })),
    planets: [{ radius: 20, distance: 120 }, { radius: 20, distance: 1920 }],
  };
  assert.equal(structureClearance(tri).ok, true,
    structureClearance(tri).problems.join(' '));
});

test('structure blueprints proof through the same 5-check gate (§7B)', () => {
  assert.equal(STRUCTURE_BLUEPRINTS.length, 2);
  assert.equal(ALL_BLUEPRINTS.length, 69); // placeable set unchanged
  assert.equal(EVERY_BLUEPRINT.length, 71);
  for (const bp of STRUCTURE_BLUEPRINTS) {
    assert.equal(blueprintById(bp.id), bp);
    const proof = proofBlueprint(bp);
    assert.deepEqual(proof.checks.map((c) => c.id),
      ['places', 'sits', 'reads', 'works', 'survives'], bp.id);
    assert.equal(proof.ok, true, `${bp.id}: ${JSON.stringify(proof.checks)}`);
    // Never offered on a planet — house structures only.
    for (const element of ['terran', 'ocean', 'volcanic', 'gas-giant']) {
      assert.ok(!blueprintsForElement(element).some((b) => b.id === bp.id));
    }
  }
  const gate = proofAllBlueprints();
  assert.equal(gate.ok, true, JSON.stringify(gate.failed));
  assert.equal(gate.passed, 71);
});

test('star helium: rates unchanged, cap derived, offline 1/8 law', () => {
  assert.deepEqual({ ...STAR_HELIUM_PER_MIN }, {
    'red-dwarf': 1, 'orange-dwarf': 1, yellow: 2,
    'white-dwarf': 2, 'red-giant': 4, 'blue-giant': 5,
  });
  for (const [type, rate] of Object.entries(STAR_HELIUM_PER_MIN)) {
    assert.equal(heliumFromStar(type), rate);
    assert.equal(starHeliumCap(type), rate * 60);
  }
  const system = born(); // yellow, 2/min, cap 120, born at 1000000
  // 80 minutes away at 1/8 speed: 2 * 80 / 8 = 20.
  const after80 = 1000000 + 80 * 60000;
  assert.equal(collectorState(system, 0, after80).waiting, 20);
  // Never past cap, however long the absence.
  const afterWeek = 1000000 + 7 * 24 * 3600 * 1000;
  assert.equal(collectorState(system, 0, afterWeek).accrued, 120);
  // Crediting restarts the clock — the same span never pays twice.
  const credited = creditStarHelium(system, after80);
  assert.equal(collectorState(credited, 0, after80).waiting, 20);
  assert.equal(collectorState(credited, 0, after80 + 60000).accrued, 20.25);
});

test('collect banks whole helium, keeps the remainder, owner shape', () => {
  const system = born();
  const at = 1000000 + 83 * 60000; // 2*83/8 = 20.75 accrued
  const { system: next, collected } = collectStarHelium(system, 'all', at);
  assert.equal(collected, 20);
  assert.equal(next.stars[0].helium.accrued, 0.75);
  assert.equal(next.stars[0].helium.lastSeenMs, at);
  // Collecting again at once banks nothing more.
  assert.equal(collectStarHelium(next, 'all', at).collected, 0);
  // Live credit while in the view: full rate, capped.
  const live = creditLiveHelium(system, 30 * 60000, 1000000 + 30 * 60000);
  assert.equal(live.stars[0].helium.accrued, 60);
  const capped = creditLiveHelium(system, 999 * 60000, 1000000);
  assert.equal(capped.stars[0].helium.accrued, 120);
  assert.equal(systemHeliumWaiting(system, at), 20);
});

test('owner determination: callsign or own device store; visitor otherwise', () => {
  const system = born();
  assert.equal(isSystemOwner(system, { callsign: 'MERLIN' }), true);
  assert.equal(isSystemOwner(system, { callsign: 'SOMEONE' }), false);
  assert.equal(isSystemOwner(system, { deviceSystemIds: [system.id] }), true);
  assert.equal(isSystemOwner(system, { deviceSystemIds: ['sys-other'] }), false);
  assert.equal(isSystemOwner(system, {}), false);
  assert.equal(isSystemOwner(null, { callsign: 'MERLIN' }), false);
});

test('scene + UI wiring: structures render, orbs are plain circles', () => {
  const render = readFileSync(new URL('../lib/solar/render.js', import.meta.url), 'utf8');
  assert.ok(render.includes('portLayout(system)'));
  assert.ok(render.includes('baseLayout(system, i)'));
  assert.ok(render.includes('createBaseInteriorScene'));
  assert.ok(render.includes("id === 'port'"));
  assert.ok(render.includes('MirroredRepeatWrapping'));
  const suite = readFileSync(
    new URL('../components/solar/SolarSuite.jsx', import.meta.url), 'utf8');
  assert.ok(suite.includes('Park at your Venus port'));
  assert.ok(suite.includes('Enter the star base through its portal'));
  assert.ok(suite.includes('star-base-collector'));
  assert.ok(suite.includes('owner && ('));
  const interior = readFileSync(
    new URL('../components/solar/BaseInterior.jsx', import.meta.url), 'utf8');
  assert.ok(interior.includes('borderRadius: \'50%\''));
  assert.ok(interior.includes('Fullscreen'));
  const shared = readFileSync(
    new URL('../components/solar/SharedSystemPage.jsx', import.meta.url), 'utf8');
  assert.ok(shared.includes('isSystemOwner'));
  // Visitor parking stays at the edge (Round 3, unchanged).
  assert.ok(shared.includes('Visitors park at the edge'));
});
