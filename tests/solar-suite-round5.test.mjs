// tests/solar-suite-round5.test.mjs
// Solar Suite Round 5 — Muse alterations interface (plan §10B,
// §13 Round 5): connector scope addition (solar_system kind +
// solar.read/solar.direct), the alteration vocabulary executor
// through manual-building rules, costs/deletions stated before
// applying, proofed blueprints only, allowance counted.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { canChange, defaultScope, CONNECTOR_FUNCTIONS, CONNECTOR_THING_KINDS }
  from '../lib/muse-connector/scope.js';
import { SETUP_PROMPT } from '../lib/muse-connector/prompt.js';
import { createSystem } from '../lib/solar/systems.js';
import { starterSystemSpec } from '../lib/solar/planets.js';
import {
  ALTERATION_VOCABULARY, applyAlteration, alterationErrorText, systemContext,
} from '../lib/solar/alterations.js';
import { graphicsAllowance } from '../lib/solar/wraps.js';

const ALICE = '11111111-1111-1111-1111-111111111111';
const BOB = '22222222-2222-2222-2222-222222222222';

function registryFor(userId, overrides = {}) {
  const scope = defaultScope();
  return { user_id: userId, functions: scope.functions, kinds: scope.kinds, revoked_at: null, ...overrides };
}

function bornSystem() {
  const spec = starterSystemSpec();
  const res = createSystem({
    position: { x: 3000, y: 0, z: 0 },
    starType: spec.starType,
    baseInterior: spec.baseInterior,
    ownerId: ALICE,
    ringCount: spec.ringCount,
    planets: spec.planets,
    systems: [],
    nowMs: 1000,
  });
  assert.ok(res.system, JSON.stringify(res));
  return res.system;
}

describe('connector scope: solar_system kind + solar functions', () => {
  it('vocabulary carries the kind and both functions', () => {
    assert.ok(CONNECTOR_THING_KINDS.includes('solar_system'));
    assert.deepEqual(CONNECTOR_FUNCTIONS['solar.direct'].thingKinds, ['solar_system']);
    assert.deepEqual(CONNECTOR_FUNCTIONS['solar.read'].thingKinds, ['solar_system']);
    const scope = defaultScope();
    assert.ok(scope.kinds.includes('solar_system'));
    assert.ok(scope.functions.includes('solar.direct'));
    assert.ok(scope.functions.includes('solar.read'));
  });

  it('allows the owner directing their own system', () => {
    const verdict = canChange({
      registry: registryFor(ALICE), userId: ALICE,
      thing: { kind: 'solar_system', id: 'sys-1', ownerId: ALICE },
      fn: 'solar.direct',
    });
    assert.deepEqual(verdict, { ok: true, reason: 'ok' });
  });

  it('refuses a foreign system, live owner check', () => {
    const verdict = canChange({
      registry: registryFor(ALICE), userId: ALICE,
      thing: { kind: 'solar_system', id: 'sys-1', ownerId: BOB },
      fn: 'solar.direct',
    });
    assert.equal(verdict.ok, false);
    assert.equal(verdict.reason, 'not-owner');
  });

  it('refuses solar.direct on a world and world.direct on a system', () => {
    assert.equal(canChange({
      registry: registryFor(ALICE), userId: ALICE,
      thing: { kind: 'world', id: 'w-1', ownerId: ALICE }, fn: 'solar.direct',
    }).reason, 'function-out-of-scope');
    assert.equal(canChange({
      registry: registryFor(ALICE), userId: ALICE,
      thing: { kind: 'solar_system', id: 'sys-1', ownerId: ALICE }, fn: 'world.direct',
    }).reason, 'function-out-of-scope');
  });

  it('an old registry without the new scope is refused until reconnect', () => {
    const old = registryFor(ALICE, {
      functions: ['registry.read', 'world.direct'],
      kinds: ['world'],
    });
    assert.equal(canChange({
      registry: old, userId: ALICE,
      thing: { kind: 'solar_system', id: 'sys-1', ownerId: ALICE }, fn: 'solar.direct',
    }).reason, 'function-out-of-scope');
  });

  it('setup prompt teaches solar directing and the scope refresh', () => {
    assert.match(SETUP_PROMPT, /action=solar-systems/);
    assert.match(SETUP_PROMPT, /action solar-direct/);
    assert.match(SETUP_PROMPT, /system_id/);
    assert.match(SETUP_PROMPT, /refresh your scope/);
  });
});

describe('alteration vocabulary executor', () => {
  it('vocabulary is the exact direction list, no duplicates', () => {
    const ops = ALTERATION_VOCABULARY.map((v) => v.op);
    assert.equal(new Set(ops).size, ops.length);
    for (const op of ['planet.wrap', 'planet.resize', 'planet.add', 'planet.remove',
      'planet.swap', 'rings.set', 'star.add', 'star.style', 'base.interior',
      'base.wrap', 'port.wrap', 'blueprint.place', 'blueprint.resize',
      'blueprint.remove', 'blueprint.wrap']) {
      assert.ok(ops.includes(op), op);
    }
    assert.equal(applyAlteration(bornSystem(), { op: 'planet.delete' }).error, 'unknown-alteration');
  });

  it('context carries system, planets, costs, and what can change', () => {
    const ctx = systemContext(bornSystem());
    assert.equal(ctx.ringCount, 3);
    assert.equal(ctx.planets.length, 3);
    assert.equal(ctx.stars.length, 1);
    assert.equal(ctx.canChange.length, ALTERATION_VOCABULARY.length);
    assert.equal(ctx.standingCosts.extraPrebuiltPlanetUsd, 5);
    assert.equal(ctx.graphicsAllowance.freeAllowance, 20);
  });

  it('planet wrap + resize apply through manual rules, clamped', () => {
    const system = bornSystem();
    const wrapped = applyAlteration(system, {
      op: 'planet.wrap', planetId: 'planet-1', wrapId: 'solar-meadow-grass',
    });
    assert.ok(wrapped.system, JSON.stringify(wrapped));
    assert.equal(wrapped.system.planets[0].wrapId, 'solar-meadow-grass');
    assert.equal(applyAlteration(system, {
      op: 'planet.wrap', planetId: 'planet-1', wrapId: 'god-planet-zeus',
    }).error, 'unknown-wrap');
    // Round 7: own graphic is directed by id, not the sentinel
    assert.equal(applyAlteration(system, {
      op: 'planet.wrap', planetId: 'planet-1', wrapId: 'custom-graphic',
    }).error, 'custom-graphic-needs-id');
    const resized = applyAlteration(system, { op: 'planet.resize', planetId: 'planet-1', radius: 99 });
    assert.equal(resized.system.planets[0].radius, 20);
    assert.match(resized.summary, /slider range/);
  });

  it('adding a 4th pre-built planet states $5 before applying', () => {
    const system = bornSystem();
    const alt = { op: 'planet.add', pick: { archetypeId: 'ice', source: 'prebuilt' } };
    const preview = applyAlteration(system, alt);
    assert.equal(preview.needsConfirmation, true);
    assert.equal(preview.costs.recordedUsd, 5);
    assert.equal(preview.system, undefined);
    const applied = applyAlteration(system, alt, { confirm: true });
    assert.equal(applied.system.planets.length, 4);
    assert.equal(applied.system.pricing.priceDueUsd, 5);
    assert.equal(applied.system.alterationLog.at(-1).op, 'planet.add');
    // From-scratch never counts and needs no confirmation.
    const scratch = applyAlteration(system, {
      op: 'planet.add', pick: { archetypeId: 'rocky', source: 'scratch' },
    });
    assert.ok(scratch.system);
    assert.equal(scratch.costs.recordedUsd, 0);
  });

  it('removing a planet states the deletion first; last planet refused', () => {
    const system = bornSystem();
    const preview = applyAlteration(system, { op: 'planet.remove', planetId: 'planet-2' });
    assert.equal(preview.needsConfirmation, true);
    assert.match(preview.deletions[0], /Ocean/);
    const applied = applyAlteration(system, { op: 'planet.remove', planetId: 'planet-2' }, { confirm: true });
    assert.equal(applied.system.planets.length, 2);
    let one = applied.system;
    one = applyAlteration(one, { op: 'planet.remove', planetId: one.planets[0].id }, { confirm: true }).system;
    assert.equal(one.planets.length, 1);
    assert.equal(
      applyAlteration(one, { op: 'planet.remove', planetId: one.planets[0].id }, { confirm: true }).error,
      'last-planet',
    );
  });

  it('rings re-distribute within 1–5 and never delete a planet', () => {
    const system = bornSystem();
    const five = applyAlteration(system, { op: 'rings.set', ringCount: 5 });
    assert.equal(five.system.ringCount, 5);
    assert.equal(five.system.planets.length, 3);
    const clamped = applyAlteration(system, { op: 'rings.set', ringCount: 99 });
    assert.equal(clamped.system.ringCount, 5);
    const one = applyAlteration(system, { op: 'rings.set', ringCount: 1 });
    assert.equal(one.system.planets.length, 3);
    assert.ok(one.system.planets.every((p) => p.ring === 0));
  });

  it('star birth states helium first; style must fit the count', () => {
    const system = bornSystem();
    const alt = {
      op: 'star.add', starType: 'red-dwarf', style: 'twin', baseInterior: 'observatory',
    };
    const preview = applyAlteration(system, alt);
    assert.equal(preview.needsConfirmation, true);
    assert.equal(preview.costs.helium, 50);
    const applied = applyAlteration(system, alt, { confirm: true });
    assert.equal(applied.system.stars.length, 2);
    assert.equal(applied.system.stars[1].base.interiorId, 'observatory');
    assert.equal(
      applyAlteration(applied.system, { op: 'star.style', style: 'triangle' }).error,
      'style-mismatch',
    );
    const styled = applyAlteration(applied.system, { op: 'star.style', style: 'orbiting-pair' });
    assert.equal(styled.system.multiStarStyle, 'orbiting-pair');
  });

  it('base interior + base/port surface wraps apply and count allowance', () => {
    const system = bornSystem();
    const interior = applyAlteration(system, {
      op: 'base.interior', starIndex: 0, baseInterior: 'greenhouse',
    });
    assert.equal(interior.system.stars[0].base.interiorId, 'greenhouse');
    assert.equal(applyAlteration(system, {
      op: 'base.interior', starIndex: 0, baseInterior: 'nope',
    }).error, 'unknown-interior');
    const baseWrap = applyAlteration(system, {
      op: 'base.wrap', starIndex: 0, surface: 'wall', wrapId: 'solar-meadow-grass',
    });
    assert.equal(baseWrap.system.stars[0].base.surfaceWraps.wall, 'solar-meadow-grass');
    const portWrap = applyAlteration(baseWrap.system, {
      op: 'port.wrap', surface: 'dome', wrapId: 'solar-glacier-ice',
    });
    assert.equal(portWrap.system.port.surfaceWraps.dome, 'solar-glacier-ice');
    assert.equal(graphicsAllowance(portWrap.system).used, 2);
    assert.equal(applyAlteration(system, {
      op: 'port.wrap', surface: 'keel', wrapId: 'solar-glacier-ice',
    }).error, 'unknown-surface');
  });

  it('blueprints: proofed only, element-filtered, removal stated', () => {
    const system = bornSystem();
    const placed = applyAlteration(system, {
      op: 'blueprint.place', planetId: 'planet-1',
      blueprintId: 'terran-meadow-cottage', scale: 1,
    });
    assert.ok(placed.system, JSON.stringify(placed));
    const placementId = placed.system.planets[0].placements.at(-1).id;
    // Structure blueprints are house structures, never directed.
    assert.equal(applyAlteration(system, {
      op: 'blueprint.place', planetId: 'planet-1', blueprintId: 'structure-venus-port',
    }).error, 'unproofed-blueprint');
    // Element filter: volcanic building on a terran planet refused.
    const wrong = applyAlteration(system, {
      op: 'blueprint.place', planetId: 'planet-1', blueprintId: 'volcanic-obsidian-forge',
    });
    assert.ok(wrong.error, JSON.stringify(wrong));
    const resized = applyAlteration(placed.system, {
      op: 'blueprint.resize', planetId: 'planet-1', placementId, scale: 2,
    });
    assert.ok(resized.system, JSON.stringify(resized));
    const preview = applyAlteration(placed.system, {
      op: 'blueprint.remove', planetId: 'planet-1', placementId,
    });
    assert.equal(preview.needsConfirmation, true);
    assert.match(preview.deletions[0], /Meadow Cottage/);
  });

  it('swap keeps placements that fit, refuses those that do not', () => {
    const system = bornSystem();
    const placed = applyAlteration(system, {
      op: 'blueprint.place', planetId: 'planet-1',
      blueprintId: 'terran-meadow-cottage', scale: 1,
    }).system;
    const refused = applyAlteration(placed, {
      op: 'planet.swap', planetId: 'planet-1',
      pick: { archetypeId: 'volcanic', source: 'prebuilt' },
    }, { confirm: true });
    assert.equal(refused.error, 'placements-do-not-fit');
    const bare = applyAlteration(system, {
      op: 'planet.swap', planetId: 'planet-3',
      pick: { archetypeId: 'ice', source: 'prebuilt' },
    });
    assert.ok(bare.system, JSON.stringify(bare));
    assert.equal(bare.system.planets[2].archetypeId, 'ice');
  });

  it('error text is plain words', () => {
    assert.match(alterationErrorText('custom-graphic-not-verified'), /not verified/);
    assert.match(alterationErrorText('last-planet'), /at least one planet/);
  });
});
