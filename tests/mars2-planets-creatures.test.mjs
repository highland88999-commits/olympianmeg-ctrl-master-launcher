// tests/mars2-planets-creatures.test.mjs
// MARS 2 PROGRAM, PART 4 (Merlin, Dec 3, 2026 — the Mars 2 program
// bundle): creatures on the newly seeded planets, grown from each
// planet's lifeSeed.fauna — hostile (stalker / mimic / leviathan)
// approach, peaceful (grazer / flyer / swarmer / burrower / drifter /
// darter / weaver) flee/graze/wander. Every seeded planet ends up
// with at least one of each side. The Moon has none: it was never
// seeded. No dinosaurs anywhere.
// Run: node --test tests/mars2-planets-creatures.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  planetCreatures,
  isHostileArchetype,
  isPeacefulArchetype,
  HOSTILE_FAUNA_ARCHETYPES,
  PEACEFUL_FAUNA_ARCHETYPES,
} from '../lib/mars2/space.js';
import { FAUNA_ARCHETYPES, LIFE_FAUNA } from '../lib/world-engine/life-seed.js';
import { PLANET_SEEDS } from '../lib/planets/planet-seeds.js';
import { carnivoreNicheFor } from '../lib/planets/profiles.js';

const SEEDED_KEYS = ['earth', 'jupiter', 'venus', 'mercury', 'saturn', 'uranus', 'neptune'];

describe('Part 4 — hostile / peaceful split', () => {
  it('the hostile set is exactly stalker, mimic, leviathan', () => {
    assert.deepEqual([...HOSTILE_FAUNA_ARCHETYPES].sort(), ['leviathan', 'mimic', 'stalker']);
    for (const a of HOSTILE_FAUNA_ARCHETYPES) {
      assert.ok(isHostileArchetype(a));
      assert.ok(!isPeacefulArchetype(a));
    }
  });

  it('the peaceful set is exactly the seven wanderers', () => {
    assert.deepEqual(
      [...PEACEFUL_FAUNA_ARCHETYPES].sort(),
      ['burrower', 'darter', 'drifter', 'flyer', 'grazer', 'swarmer', 'weaver'],
    );
    for (const a of PEACEFUL_FAUNA_ARCHETYPES) {
      assert.ok(isPeacefulArchetype(a));
      assert.ok(!isHostileArchetype(a));
    }
  });

  it('unknown archetypes are neither hostile nor peaceful', () => {
    assert.ok(!isHostileArchetype('glow-moss'));
    assert.ok(!isPeacefulArchetype('glow-moss'));
    assert.ok(!isHostileArchetype('dino'));
    assert.ok(!isPeacefulArchetype(undefined));
  });
});

describe('Part 4 — creatures per planet', () => {
  it('every seeded planet has at least one hostile AND at least one peaceful creature', () => {
    for (const key of SEEDED_KEYS) {
      const creatures = planetCreatures(key);
      assert.ok(creatures.length >= 2, `${key} has creatures`);
      assert.ok(creatures.some((c) => c.hostile), `${key} has a hostile creature`);
      assert.ok(creatures.some((c) => !c.hostile), `${key} has a peaceful creature`);
    }
  });

  it('every creature archetype is a real fauna archetype from its planet life type (or the carnivore-niche fallback)', () => {
    for (const key of SEEDED_KEYS) {
      const lifeType = PLANET_SEEDS[key].lifeType;
      const pool = LIFE_FAUNA[lifeType];
      for (const c of planetCreatures(key)) {
        assert.ok(FAUNA_ARCHETYPES.includes(c.archetype), `${key}: ${c.archetype} is a fauna archetype`);
        assert.ok(
          pool.includes(c.archetype) || c.source === 'carnivore-niche',
          `${key}: ${c.archetype} comes from the ${lifeType} pool or the carnivore niche`,
        );
        assert.equal(c.hostile, isHostileArchetype(c.archetype), `${key}: ${c.archetype} hostile flag matches`);
        assert.match(c.color, /^#[0-9a-f]{6}$/, 'hex colour');
        assert.ok(c.lat >= -65 && c.lat <= 65, 'lat in range');
        assert.ok(c.lon >= -180 && c.lon <= 180, 'lon in range');
        assert.ok(c.size > 0 && c.speed > 0 && c.count > 0, 'positive size/speed/count');
      }
    }
  });

  it("Mercury's stray 'glow-moss' is filtered out — never a creature", () => {
    const creatures = planetCreatures('mercury');
    assert.ok(!creatures.some((c) => c.archetype === 'glow-moss'), 'no glow-moss creature');
    assert.ok(creatures.length > 0, 'Mercury still has real creatures');
    for (const key of SEEDED_KEYS) {
      assert.ok(!planetCreatures(key).some((c) => c.archetype === 'glow-moss'), `${key}: no glow-moss`);
    }
  });

  it('no dinosaurs anywhere in any creature list', () => {
    for (const key of SEEDED_KEYS) {
      assert.ok(!planetCreatures(key).some((c) => /dino/i.test(c.archetype)), `${key}: no dino`);
    }
  });

  it('Jupiter hostile comes from the profile carnivore niche ("Apex Storm Hunter")', () => {
    // Jupiter's aerial-plankton pool is all peaceful, so the hostile
    // side cannot come from the pool — it comes from the profile.
    assert.deepEqual(LIFE_FAUNA['aerial-plankton'].filter(isHostileArchetype), []);
    assert.equal(carnivoreNicheFor('aerial-plankton'), 'Apex Storm Hunter');
    const hostile = planetCreatures('jupiter').filter((c) => c.hostile);
    assert.equal(hostile.length, 1);
    assert.equal(hostile[0].archetype, 'stalker');
    assert.equal(hostile[0].name, 'Apex Storm Hunter');
    assert.equal(hostile[0].source, 'carnivore-niche');
    assert.ok(planetCreatures('jupiter').some((c) => !c.hostile), 'Jupiter still has peaceful creatures');
  });

  it('creatures are deterministic: same planet twice deep-equal, positions stable', () => {
    for (const key of SEEDED_KEYS) {
      assert.deepEqual(planetCreatures(key), planetCreatures(key), `${key} twice`);
    }
  });

  it('different planets grow different creature sets', () => {
    const sets = SEEDED_KEYS.map((k) => JSON.stringify(planetCreatures(k).map((c) => c.archetype)));
    assert.ok(new Set(sets).size > 1, 'creature sets differ across planets');
  });

  it('the Moon has no creatures — it was never seeded', () => {
    assert.deepEqual(planetCreatures('moon'), []);
  });

  it('an unknown planet key has no creatures', () => {
    assert.deepEqual(planetCreatures('pluto'), []);
    assert.deepEqual(planetCreatures(''), []);
  });
});
