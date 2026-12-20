// tests/excalibur.test.mjs — Camelot / Excalibur (Merlin,
// Dec 19 2026): pull the sword, get knighted, backpack sword at
// 300% damage shooting lightning at distance through the
// universal ATTACK bridge.
// Run: node --test tests/excalibur.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EXCALIBUR_CHAIN_DAMAGE_SCALE,
  EXCALIBUR_DAMAGE_MULTIPLIER,
  EXCALIBUR_LIGHTNING_RANGE_M,
  EXCALIBUR_RATED_DAMAGE,
  KNIGHTS,
  KNIGHT_TITLE,
  excaliburDamage,
  excaliburEntry,
  grantExcalibur,
  hasExcalibur,
  isExcaliburEntry,
  isKnighted,
  knightRecord,
  lightningChain,
  parseKnightRecord,
  pickTarget,
} from '../lib/excalibur/core.js';
import { EXCALIBUR_WRAPS, wrapById } from '../lib/excalibur/wraps.js';
import { emptyBackpackRecord, equippedWeaponEntry } from '../lib/backpack/backpack.js';
import { backpackWeaponProfile } from '../lib/alien-predator/hunt.js';
import { combatProfile } from '../lib/combat/core.js';
import { createMachine, STATES } from '../app/excalibur/stateMachine.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('damage law: exactly 300% (3x) of any realm base', () => {
  assert.equal(EXCALIBUR_DAMAGE_MULTIPLIER, 3);
  assert.equal(excaliburDamage(20), 60); // universal combat base
  assert.equal(excaliburDamage(34), 102); // hunt-world base
  assert.equal(excaliburDamage(10), 30);
  assert.equal(EXCALIBUR_RATED_DAMAGE, 60);
  assert.equal(excaliburDamage(0), 60); // junk base falls back, never 0
  assert.equal(excaliburDamage(undefined), 60);
});

test('grant: one sword, never a stack, equipped, title in meta', () => {
  const first = grantExcalibur(emptyBackpackRecord());
  assert.equal(first.granted, true);
  assert.ok(first.entry);
  assert.equal(first.entry.id, 'excalibur');
  assert.equal(first.entry.kind, 'weapon');
  assert.equal(first.entry.qty, 1);
  assert.equal(first.entry.meta.damage, 60);
  assert.equal(first.entry.meta.damageMultiplier, 3);
  assert.equal(first.entry.meta.lightning, true);
  assert.equal(first.entry.meta.title, KNIGHT_TITLE);
  assert.equal(first.entry.meta.reticle.style, 'crosshair'); // reticle law
  assert.equal(equippedWeaponEntry(first.record).id, 'excalibur');
  assert.equal(first.record.activeWeaponRealm, 'excalibur');

  const second = grantExcalibur(first.record);
  assert.equal(second.granted, false, 'second pull grants nothing');
  assert.equal(second.record.items.filter((e) => e.id === 'excalibur').length, 1);
  assert.equal(hasExcalibur(second.record), true);
  assert.ok(isExcaliburEntry(excaliburEntry(second.record)));
  assert.equal(isExcaliburEntry(null), false);
  assert.equal(isExcaliburEntry({ kind: 'material', id: 'excalibur' }), false);
});

test('universal bridge: equipped Excalibur is 3x + ranged lightning everywhere', () => {
  const { entry } = grantExcalibur(emptyBackpackRecord());
  // Universal combat core (native base 20).
  const universal = combatProfile(entry);
  assert.equal(universal.damage, 60);
  assert.equal(universal.hand, 'ranged');
  assert.equal(universal.lightning, true);
  assert.equal(universal.range, EXCALIBUR_LIGHTNING_RANGE_M);
  assert.equal(universal.spendsAmmo, false);
  assert.equal(universal.reticle, 'crosshair');
  // A realm with a different base scales with it: 3x that base.
  const hunt = backpackWeaponProfile(entry, { damage: 34, range: 34, cone: 0.5 });
  assert.equal(hunt.damage, 102);
  assert.equal(hunt.lightning, true);
  // Other weapons are untouched by the override.
  const plain = backpackWeaponProfile(
    { kind: 'weapon', id: 'preset-sword', name: 'Short Sword', meta: { weaponClass: 'blade', damage: 12 } },
    { damage: 20, range: 45, cone: 0.21 },
  );
  assert.equal(plain.damage, 12);
  assert.equal(plain.hand, 'melee');
  assert.equal(plain.lightning, false);
  assert.equal(combatProfile(null).damage, 20);
  assert.equal(combatProfile(null).lightning, false);
});

test('title: device record round-trips, junk rejected, pack is authority', () => {
  const rec = knightRecord(123456);
  assert.equal(rec.title, KNIGHT_TITLE);
  assert.deepEqual(parseKnightRecord(JSON.stringify(rec)), rec);
  assert.equal(parseKnightRecord('not json'), null);
  assert.equal(parseKnightRecord('{"title":"Peasant"}'), null);
  assert.equal(parseKnightRecord(null), null);
  const { record } = grantExcalibur(emptyBackpackRecord());
  assert.equal(isKnighted(record, null), true);
  assert.equal(isKnighted(emptyBackpackRecord(), rec), true, 'title survives losing the blade');
  assert.equal(isKnighted(emptyBackpackRecord(), null), false);
});

test('state machine: explore -> stone -> pull -> ceremony -> knighted', () => {
  const m = createMachine();
  assert.equal(m.getState(), STATES.EXPLORING);
  assert.equal(m.beginPull(), STATES.EXPLORING, 'no pull away from the stone');
  m.setNearStone(true);
  assert.equal(m.getState(), STATES.AT_STONE);
  m.setNearStone(false);
  assert.equal(m.getState(), STATES.EXPLORING);
  m.setNearStone(true);
  m.beginPull();
  assert.equal(m.getState(), STATES.PULLING);
  // Release early: worthiness decays back to at-stone.
  m.update(0.1, true);
  assert.ok(m.getWorthiness() > 0);
  for (let i = 0; i < 200 && m.getState() === STATES.PULLING; i += 1) m.update(0.1, false);
  assert.equal(m.getState(), STATES.AT_STONE);
  // Hold it out: ceremony, then knighted.
  m.beginPull();
  for (let i = 0; i < 200 && m.getState() === STATES.PULLING; i += 1) m.update(0.1, true);
  assert.equal(m.getState(), STATES.CEREMONY);
  assert.equal(m.getWorthiness(), 1);
  m.ceremonyDone();
  assert.equal(m.getState(), STATES.KNIGHTED);
  // Already-knighted arrival starts knighted.
  assert.equal(createMachine({ knighted: true }).getState(), STATES.KNIGHTED);
});

test('targeting + chain: cone/range pick, chain arcs at half damage', () => {
  const player = { x: 0, z: 0 };
  const forward = { x: 0, z: -1 };
  const foes = [
    { id: 'near', x: 0, z: -10, hp: 120 },
    { id: 'far', x: 0, z: -50, hp: 120 },
    { id: 'behind', x: 0, z: 5, hp: 120 },
    { id: 'dead', x: 0, z: -8, hp: 0 },
    { id: 'side', x: 4, z: -14, hp: 120 },
  ];
  const primary = pickTarget({ player, forward, targets: foes, rangeM: 60, coneRad: 0.42 });
  assert.equal(primary.id, 'near', 'nearest living foe in cone, dead/behind skipped');
  assert.equal(pickTarget({ player, forward, targets: foes, rangeM: 5, coneRad: 0.42 }), null);

  const chain = lightningChain({ primary, targets: foes, damage: 60 });
  assert.equal(chain[0].target.id, 'near');
  assert.equal(chain[0].damage, 60, 'primary takes the full 300%');
  assert.ok(chain.length >= 2, 'bolt chains to a neighbour');
  assert.equal(chain[1].damage, Math.round(60 * EXCALIBUR_CHAIN_DAMAGE_SCALE));
  const ids = chain.map((l) => l.target.id);
  assert.equal(new Set(ids).size, ids.length, 'never re-strikes');
  assert.ok(!ids.includes('dead') && !ids.includes('behind'));
  assert.deepEqual(lightningChain({ primary: null, targets: foes, damage: 60 }), []);
});

test('roster + wraps registry', () => {
  assert.equal(KNIGHTS.length, 13, 'Arthur + twelve knights');
  assert.equal(KNIGHTS[0].name, 'King Arthur');
  assert.equal(new Set(KNIGHTS.map((k) => k.id)).size, 13);
  for (const k of KNIGHTS) assert.ok(k.line && k.colour && k.accent, k.id);
  assert.equal(EXCALIBUR_WRAPS.length, 14);
  assert.equal(new Set(EXCALIBUR_WRAPS.map((w) => w.id)).size, 14);
  for (const w of EXCALIBUR_WRAPS) {
    assert.equal(w.planned, `public/textures/excalibur/${w.id}.jpg`);
    assert.ok(w.base && w.accent && w.pattern && w.prompt, w.id);
  }
  assert.equal(wrapById('round-table').surface, 'The Round Table top');
  assert.equal(wrapById('nope'), null);
});

test('page wiring: universal controls, INFO 7s, PULL orb, grant on ceremony', () => {
  const page = read('app/excalibur/page.jsx');
  assert.ok(page.includes('ControlsCore'), 'true joystick core');
  assert.ok(page.includes('AttackOrbCombat') && page.includes('useCombatMode'), 'universal ATTACK orb');
  assert.ok(page.includes("realm: 'excalibur'"));
  assert.ok(page.includes('BackpackHud'), 'backpack follows into Camelot');
  assert.ok(page.includes('7000'), 'INFO 7 s fade');
  assert.ok(page.includes('PULL'), 'pull orb');
  assert.ok(page.includes('grantExcalibur'), 'ceremony grants the sword');
  assert.ok(page.includes('KNIGHT_STORAGE_KEY'), 'title persisted on device');
  const scene = read('app/excalibur/scene.js');
  assert.ok(scene.includes('recenterLookOffset'), 'swipe look eases back (shared helper)');
  assert.ok(scene.includes('dragLookStep'));
  assert.ok(scene.includes('lightningChain') && scene.includes('playLightning'));
  assert.ok(scene.includes('KNIGHTS'), 'knights round the table');
});
