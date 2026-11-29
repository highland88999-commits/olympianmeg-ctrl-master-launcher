// Headless tests for app/middle-earth/rings.js — the 19 rings,
// their invented powers (Merlin, Nov 28: "Invent their powers"),
// the One Ring as all abilities, and the pure effect math the
// hunt reads (mitigation, loot, senses, wear/toggle state).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const R = await import('../rings.js');

test('19 rings, each with its own name and its own power', () => {
  assert.equal(R.RING_COUNT, 19);
  assert.equal(R.RING_IDS.length, 19);
  assert.equal(new Set(R.RING_IDS).size, 19, 'ids distinct');
  const names = R.RING_IDS.map((id) => R.ringDef(id).name);
  assert.equal(new Set(names).size, 19, 'no two rings share a name');
  const abilities = R.RING_IDS
    .map((id) => R.ringDef(id).ability)
    .filter((a) => a && a !== 'all');
  assert.equal(new Set(abilities).size, 18, 'no two rings share a power');
  assert.equal(new Set(abilities).size, R.IMPLEMENTED_ABILITIES.length);
  for (const id of R.RING_IDS) {
    const def = R.ringDef(id);
    assert.ok(def.ability, `${id} has a power`);
    assert.ok(def.abilityLabel, `${id} has a power name`);
    assert.ok(def.abilityText, `${id} has a one-line power text`);
  }
});

test('the Gondor ring grants invisibility, nothing else', () => {
  assert.deepEqual(R.abilitiesOfRing('gondor-ring'), ['invisibility']);
  assert.equal(R.ringDef('gondor-ring').abilityLabel, 'Invisibility');
  assert.equal(R.ringDef('gondor-ring').found, 'The tunnels beneath the White City');
});

test('the One Ring grants all eighteen powers', () => {
  assert.equal(R.IMPLEMENTED_ABILITIES.length, 18);
  assert.deepEqual(R.abilitiesOfRing('one-ring'), R.IMPLEMENTED_ABILITIES);
  assert.equal(R.ringDef('one-ring').ability, 'all');
  for (const a of ['invisibility', 'dawnlight', 'mending', 'foresight', 'forgefire',
    'stoneheart', 'hoard', 'oresight', 'anvil', 'emberstep', 'stoneward',
    'command', 'dread', 'shadowstep', 'ambition', 'tyranny', 'wraith', 'secondwind']) {
    assert.ok(R.IMPLEMENTED_ABILITIES.includes(a), `the One Ring carries ${a}`);
  }
});

test('no ring ability is owed any more', () => {
  assert.equal(R.RING_IDS.filter((id) => R.ringAbilityOwed(id)).length, 0);
});

test('ringEffects: every power resolves to its number', () => {
  const fx = R.ringEffects(['invisibility']);
  assert.equal(fx.invisibility, true);
  assert.equal(fx.dmgTakenMult, 1, 'no dread, no thinning');
  assert.deepEqual(R.ringEffects([]), R.ringEffects(null), 'no abilities, no effects');
  const one = R.ringEffects(R.IMPLEMENTED_ABILITIES);
  assert.equal(one.invisibility, true);
  assert.equal(one.dragonSense, true);
  assert.equal(one.chestSense, true);
  assert.equal(one.regenPerSec, 2);
  assert.equal(one.foresight, 1.33);
  assert.equal(one.fireDmgMult, 0.5);
  assert.equal(one.maxHpBonus, 50);
  assert.equal(one.lootMult, 2);
  assert.equal(one.companionDmgMult, 1.5);
  assert.equal(one.moveSpeedMult, 1.25);
  assert.equal(one.wardSeconds, 20);
  assert.equal(one.command, true);
  assert.equal(one.dmgTakenMult, 0.75);
  assert.equal(one.sightMult, 0.5);
  assert.equal(one.xpMult, 2);
  assert.equal(one.dmgDealtMult, 1.5);
  assert.equal(one.healOnKill, 10);
  assert.equal(one.secondWind, true);
  // single powers stay single: mending heals, nothing else stirs
  const mend = R.ringEffects(['mending']);
  assert.equal(mend.regenPerSec, 2);
  assert.equal(mend.dmgDealtMult, 1);
  assert.equal(mend.secondWind, false);
});

test('resolveIncomingHit: a plain blow lands whole', () => {
  const r = R.resolveIncomingHit({
    hp: 100, dmg: 22, abilities: [], wardLastMs: null,
    secondWindUsed: false, nowMs: 1000,
  });
  assert.deepEqual(r, { hp: 78, died: false, blocked: false, secondWind: false, wardLastMs: null, dmg: 22 });
});

test('resolveIncomingHit: dread thins, forgefire halves fire breath only', () => {
  const dread = R.resolveIncomingHit({
    hp: 100, dmg: 22, abilities: ['dread'], wardLastMs: null,
    secondWindUsed: false, nowMs: 1000,
  });
  assert.equal(dread.dmg, 17, '22 x 0.75 = 16.5, rounded');
  assert.equal(dread.hp, 83);
  const breath = R.resolveIncomingHit({
    hp: 100, dmg: 22, attack: 'breath', abilities: ['forgefire', 'dread'],
    wardLastMs: null, secondWindUsed: false, nowMs: 1000,
  });
  assert.equal(breath.dmg, 8, '22 x 0.5 fire x 0.75 dread = 8.25, rounded');
  const bite = R.resolveIncomingHit({
    hp: 100, dmg: 12, attack: 'bite', abilities: ['forgefire'],
    wardLastMs: null, secondWindUsed: false, nowMs: 1000,
  });
  assert.equal(bite.dmg, 12, 'a bite is not fire — forgefire stays out');
});

test('resolveIncomingHit: the stoneward turns one blow aside, then waits 20 s', () => {
  assert.equal(R.wardReady(null, 1000), true, 'never spent: ready');
  assert.equal(R.wardReady(1000, 1000 + 19999), false, '19.999 s later: not ready');
  assert.equal(R.wardReady(1000, 1000 + 20000), true, '20 s later: ready');
  const first = R.resolveIncomingHit({
    hp: 40, dmg: 22, abilities: ['stoneward'], wardLastMs: null,
    secondWindUsed: false, nowMs: 5000,
  });
  assert.deepEqual(
    { hp: first.hp, died: first.died, blocked: first.blocked, dmg: first.dmg },
    { hp: 40, died: false, blocked: true, dmg: 0 },
  );
  assert.equal(first.wardLastMs, 5000, 'the ward spends itself');
  const second = R.resolveIncomingHit({
    hp: 40, dmg: 22, abilities: ['stoneward'], wardLastMs: 5000,
    secondWindUsed: false, nowMs: 6000,
  });
  assert.equal(second.blocked, false, 'a second blow a second later lands');
  assert.equal(second.hp, 18);
});

test('resolveIncomingHit: the second wind spends itself once per visit', () => {
  const saved = R.resolveIncomingHit({
    hp: 10, dmg: 22, abilities: ['secondwind'], wardLastMs: null,
    secondWindUsed: false, nowMs: 1000,
  });
  assert.equal(saved.hp, 1, 'a killing blow leaves 1 health');
  assert.equal(saved.died, false);
  assert.equal(saved.secondWind, true);
  const spent = R.resolveIncomingHit({
    hp: 1, dmg: 22, abilities: ['secondwind'], wardLastMs: null,
    secondWindUsed: true, nowMs: 2000,
  });
  assert.equal(spent.died, true, 'spent, the next killing blow kills');
  assert.equal(spent.hp, 0);
  const plain = R.resolveIncomingHit({
    hp: 10, dmg: 22, abilities: [], wardLastMs: null,
    secondWindUsed: false, nowMs: 1000,
  });
  assert.equal(plain.died, true, 'without the ring, the same blow kills');
});

test('scaleLoot: materials double, weapons stay one of a kind', () => {
  const loot = [
    { id: 'dragon-scale', name: 'Dragon Scale', qty: 2 },
    { id: 'fire-orb', name: 'Fire Orb', qty: 1 },
    { weapon: { id: 'orc-cleaver', name: 'Orcish Cleaver', class: 'blade' } },
  ];
  const doubled = R.scaleLoot(loot, 2);
  assert.equal(doubled[0].qty, 4);
  assert.equal(doubled[1].qty, 2);
  assert.equal(doubled[2].weapon.id, 'orc-cleaver', 'the weapon is untouched');
  assert.equal(R.scaleLoot(loot, 1), loot, 'no hoard, no copy');
  assert.equal(R.scaleLoot([], 2).length, 0);
});

test('senseReading: distance and one of the eight winds', () => {
  assert.equal(R.senseReading([], 0, 0), null);
  assert.deepEqual(R.senseReading([{ x: 0, z: -50 }], 0, 0), { distM: 50, dir: 'N' });
  assert.deepEqual(R.senseReading([{ x: 50, z: 0 }], 0, 0), { distM: 50, dir: 'E' });
  assert.deepEqual(R.senseReading([{ x: 0, z: 50 }], 0, 0), { distM: 50, dir: 'S' });
  assert.deepEqual(R.senseReading([{ x: -50, z: 0 }], 0, 0), { distM: 50, dir: 'W' });
  const near = R.senseReading([{ x: 100, z: 0 }, { x: 10, z: -10 }], 0, 0);
  assert.equal(near.dir, 'NE', 'the nearest point wins, not the first');
  assert.equal(near.distM, 14);
});

test('claim → active → enable/disable, without touching items', () => {
  let s = R.createRingState();
  assert.equal(R.invisibilityActive(s), false);
  s = R.claimRingState(s, 'gondor-ring');
  assert.equal(s.activeId, 'gondor-ring');
  assert.equal(R.invisibilityActive(s), false, 'owned is not enabled');
  s = R.setRingEnabledState(s, true);
  assert.equal(R.invisibilityActive(s), true);
  s = R.setRingEnabledState(s, false);
  assert.equal(R.invisibilityActive(s), false);
  s = R.claimRingState(s, 'one-ring');
  assert.equal(s.activeId, 'one-ring', 'the One Ring wins');
  s = R.setRingEnabledState(s, true);
  assert.deepEqual(R.activeAbilities(s), R.IMPLEMENTED_ABILITIES, 'the One Ring is every power at once');
});

test('a newly claimed ring is worn at once — the found ring is the worn ring', () => {
  let s = R.createRingState();
  s = R.claimRingState(s, 'gondor-ring');
  s = R.setRingEnabledState(s, true);
  assert.deepEqual(R.activeAbilities(s), ['invisibility']);
  s = R.claimRingState(s, 'elven-ring-2');
  assert.equal(s.activeId, 'elven-ring-2', 'the Mending ring is worn on the find');
  assert.deepEqual(R.activeAbilities(s), ['mending']);
  s = R.claimRingState(s, 'one-ring');
  assert.equal(s.activeId, 'one-ring', 'the One Ring still wins over a fresh find');
});

test('wearing a ring by hand: owned rings switch, the One Ring holds its seat', () => {
  let s = R.createRingState();
  s = R.claimRingState(s, 'gondor-ring');
  s = R.claimRingState(s, 'dwarven-ring-6');
  assert.equal(s.activeId, 'dwarven-ring-6');
  s = R.selectRingState(s, 'gondor-ring');
  assert.equal(s.activeId, 'gondor-ring', 'back to invisibility by hand');
  assert.deepEqual(R.activeAbilities(R.setRingEnabledState(s, true)), ['invisibility']);
  s = R.selectRingState(s, 'elven-ring-1');
  assert.equal(s.activeId, 'gondor-ring', 'a ring never owned cannot be worn');
  s = R.claimRingState(s, 'one-ring');
  s = R.selectRingState(s, 'gondor-ring');
  assert.equal(s.activeId, 'one-ring', 'the One Ring cannot be unseated while owned');
});

test('sanitize drops unknown ids and a dangling enabled flag, keeps a worn ring', () => {
  const s = R.sanitizeRingState({ owned: { 'gondor-ring': true, 'not-a-ring': true }, enabled: true });
  assert.deepEqual(Object.keys(s.owned), ['gondor-ring']);
  assert.equal(s.activeId, 'gondor-ring');
  const s2 = R.sanitizeRingState({ owned: {}, enabled: true });
  assert.equal(s2.enabled, false, 'enabled with no active ring is dropped');
  const s3 = R.sanitizeRingState({
    owned: { 'gondor-ring': true, 'elven-ring-2': true }, activeId: 'elven-ring-2', enabled: true,
  });
  assert.equal(s3.activeId, 'elven-ring-2', 'a stored worn ring stays worn');
  const s4 = R.sanitizeRingState({
    owned: { 'gondor-ring': true }, activeId: 'elven-ring-2', enabled: true,
  });
  assert.equal(s4.activeId, 'gondor-ring', 'a stored ring no longer owned falls back');
});

test('ringItemInput is a lawful ring-kind backpack input, power text included', () => {
  const input = R.ringItemInput('gondor-ring');
  assert.equal(input.kind, 'ring');
  assert.equal(input.qty, 1);
  assert.equal(input.meta.ability, 'invisibility');
  assert.equal(input.meta.source, 'middle-earth-ring');
  assert.equal(input.meta.abilityText, 'Unseen — orcs, dragons, Saruman and Morgoth cannot sight you.');
  const mending = R.ringItemInput('elven-ring-2');
  assert.equal(mending.name, 'The Ring of Mending');
  assert.equal(mending.meta.ability, 'mending');
  assert.equal(mending.meta.abilityText, 'Heal 2 health every second while worn.');
  assert.equal(R.ringItemInput('not-a-ring'), null);
});
