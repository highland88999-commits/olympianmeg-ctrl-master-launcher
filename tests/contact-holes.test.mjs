// Bullet contact holes (Merlin Dec 21 2026): contact leaves a
// hole in characters/creatures/world; health regeneration
// closes body holes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createContactHole, bodyHoleOpenness, worldHoleOpenness,
  holeRadiusFor, ContactHoleStore, reportContactHole,
  globalContactHoles, WORLD_HOLE_LIFE_MS, WORLD_HOLE_FADE_MS,
} from '../lib/combat/contact-holes.js';
import { pushCombatEffect } from '../lib/alien-predator/shared.js';
import {
  creatureVitalsFor, damageCreature, healCreature,
} from '../lib/combat/creature-vitals.js';
import { vitalsDamage, vitalsHeal, __resetVitalsMemory } from '../lib/vitals/bridge.js';

test('body hole closes as health regenerates, gone at full', () => {
  const hole = createContactHole({
    kind: 'body', weaponClass: 'firearm', damage: 20,
    hpDamage: 20, hpAfter: 80, maxHp: 100, now: 1000,
  });
  assert.equal(bodyHoleOpenness(hole, 80, 2000), 1); // fresh
  assert.equal(bodyHoleOpenness(hole, 90, 2000), 0.5); // half healed
  assert.equal(bodyHoleOpenness(hole, 100, 2000), 0); // full = closed
  assert.equal(bodyHoleOpenness(hole, 70, 2000), 1); // hurt more, still open
  assert.equal(bodyHoleOpenness(hole, 0, 2000), 1); // dead = open
});

test('second wound closes only its own share', () => {
  const store = new ContactHoleStore();
  const a = store.add(createContactHole({ kind: 'body', hpDamage: 20, hpAfter: 80, maxHp: 100, targetId: 'npc-1', now: 0 }));
  const b = store.add(createContactHole({ kind: 'body', hpDamage: 20, hpAfter: 60, maxHp: 100, targetId: 'npc-1', now: 0 }));
  store.updateTargetHealth('npc-1', 80, 100); // regen back to 80
  assert.equal(bodyHoleOpenness(b, b.currentHp, 1000), 0); // second wound healed
  assert.equal(bodyHoleOpenness(a, a.currentHp, 1000), 1); // first still open
  store.updateTargetHealth('npc-1', 100, 100);
  assert.equal(store.list({ now: 1000 }).length, 0); // both closed + pruned
});

test('world holes weather away, body holes do not fade on time alone', () => {
  const w = createContactHole({ kind: 'world', now: 0 });
  assert.equal(worldHoleOpenness(w, WORLD_HOLE_LIFE_MS - 1), 1);
  assert.ok(worldHoleOpenness(w, WORLD_HOLE_LIFE_MS + WORLD_HOLE_FADE_MS / 2) < 0.6);
  assert.equal(worldHoleOpenness(w, WORLD_HOLE_LIFE_MS + WORLD_HOLE_FADE_MS + 1), 0);
  const b = createContactHole({ kind: 'body', hpDamage: 20, hpAfter: 80, maxHp: 100, now: 0 });
  assert.equal(bodyHoleOpenness(b, 80, WORLD_HOLE_LIFE_MS + WORLD_HOLE_FADE_MS), 1);
});

test('hole size by weapon class and damage; slits for blades', () => {
  assert.ok(holeRadiusFor('cannon', 20) > holeRadiusFor('firearm', 20));
  assert.ok(holeRadiusFor('firearm', 80) > holeRadiusFor('firearm', 20));
  assert.equal(createContactHole({ weaponClass: 'saber' }).slit, true);
  assert.equal(createContactHole({ weaponClass: 'firearm' }).slit, false);
});

test('pool caps recycle oldest; realms never leak', () => {
  const store = new ContactHoleStore({ body: 2, world: 2 });
  for (let i = 0; i < 5; i += 1) store.add(createContactHole({ kind: 'world', realm: 'paris', now: i }));
  assert.equal(store.list({ realm: 'paris', now: 10 }).length, 2);
  assert.equal(store.list({ realm: 'new-york-city', now: 10 }).length, 0);
});

test('pushCombatEffect hit leaves body hole, surface miss leaves world hole', () => {
  globalContactHoles.clear();
  const state = { combatEffects: [], time: 0 };
  const rec = pushCombatEffect(state, {
    weaponClass: 'firearm', hit: true, damage: 20, targetId: 'alien-1',
    from: { x: 0, y: 1.4, z: 0 }, to: { x: 3, y: 1.3, z: 0 },
    hpAfter: 90, maxHp: 110,
  });
  assert.ok(rec.contactHoleId);
  let holes = globalContactHoles.list({ realm: 'combat-effects' });
  assert.equal(holes.length, 1);
  assert.equal(holes[0].kind, 'body');
  assert.equal(holes[0].targetId, 'alien-1');
  pushCombatEffect(state, {
    weaponClass: 'firearm', hit: false, damage: 20,
    from: { x: 0, y: 1.4, z: 0 }, to: { x: 9, y: 0, z: 0 },
    surfacePoint: { x: 9, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 },
  });
  holes = globalContactHoles.list({ realm: 'combat-effects' });
  assert.equal(holes.filter((h) => h.kind === 'world').length, 1);
  globalContactHoles.clear();
});

test('creature damage leaves hole, healing closes it; shield absorb leaves none', () => {
  globalContactHoles.clear();
  const c = creatureVitalsFor({ species: 'human' });
  c.id = 'creature-1';
  damageCreature(c, 20, Date.now(), {
    point: { x: 1, y: 1.2, z: 0 }, realm: 'test-realm', weaponClass: 'firearm',
  });
  let holes = globalContactHoles.list({ realm: 'test-realm' });
  assert.equal(holes.length, 1);
  assert.equal(bodyHoleOpenness(holes[0], holes[0].currentHp), 1);
  healCreature(c, 20);
  holes = globalContactHoles.list({ realm: 'test-realm' });
  assert.equal(holes.length, 0); // regenerated shut
  const shielded = creatureVitalsFor({ species: 'turtle' });
  shielded.id = 'creature-2';
  const r = damageCreature(shielded, 5, Date.now(), {
    point: { x: 0, y: 1, z: 0 }, realm: 'test-realm',
  });
  assert.equal(r.hpDamage, 0);
  assert.equal(globalContactHoles.list({ realm: 'test-realm' }).length, 0);
  globalContactHoles.clear();
});

test('player damage leaves hole, heal/regen closes it', () => {
  __resetVitalsMemory();
  globalContactHoles.clear();
  const r = vitalsDamage(30, { realm: 'test-realm', point: { x: 0, y: 1.3, z: 0 } });
  assert.ok(r.hpDamage > 0);
  let holes = globalContactHoles.list({ realm: 'test-realm' });
  assert.equal(holes.length, 1);
  assert.equal(holes[0].targetId, 'player');
  vitalsHeal(30);
  holes = globalContactHoles.list({ realm: 'test-realm' });
  assert.equal(holes.length, 0);
  globalContactHoles.clear();
});

test('reportContactHole records into the shared pool', () => {
  globalContactHoles.clear();
  const hole = reportContactHole({ kind: 'world', realm: 'paris', point: { x: 1, y: 0, z: 2 } });
  assert.equal(globalContactHoles.list({ realm: 'paris' })[0].id, hole.id);
  globalContactHoles.clear();
});
