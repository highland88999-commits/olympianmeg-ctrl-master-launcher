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
import {
  CEREMONY_PHASES,
  ceremonyPlan,
  ceremonyStateAt,
  ceremonyTotalSeconds,
  swordCreep,
  swordFreeAtSeconds,
} from '../lib/excalibur/ceremony.js';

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
  assert.equal(rec.title, 'Defender of Camelot and all its subsidiaries');
  assert.equal(rec.title, KNIGHT_TITLE);
  // Legacy title records migrate on read, never un-knight.
  const legacy = parseKnightRecord(JSON.stringify({ v: 1, title: 'Knight of the Round Table', knightedAt: 99 }));
  assert.equal(legacy.title, KNIGHT_TITLE);
  assert.equal(legacy.knightedAt, 99);
  assert.deepEqual(parseKnightRecord(JSON.stringify(rec)), rec);
  assert.equal(parseKnightRecord('not json'), null);
  assert.equal(parseKnightRecord('{"title":"Peasant"}'), null);
  assert.equal(parseKnightRecord(null), null);
  const { record } = grantExcalibur(emptyBackpackRecord());
  assert.equal(isKnighted(record, null), true);
  assert.equal(isKnighted(emptyBackpackRecord(), rec), true, 'title survives losing the blade');
  assert.equal(isKnighted(emptyBackpackRecord(), null), false);
});

test('state machine: click hilt -> ceremony -> knighted; reclaim short', () => {
  const m = createMachine();
  assert.equal(m.getState(), STATES.EXPLORING);
  assert.equal(m.beginCeremony('reclaim'), STATES.EXPLORING, 'no reclaim before knighting');
  m.setNearStone(true);
  assert.equal(m.getState(), STATES.AT_STONE);
  m.setNearStone(false);
  assert.equal(m.getState(), STATES.EXPLORING);
  // Hilt is clickable from wherever it can be seen.
  assert.equal(m.beginCeremony('full'), STATES.CEREMONY);
  assert.equal(m.getCeremonyKind(), 'full');
  assert.equal(m.beginCeremony('full'), STATES.CEREMONY, 'never double-starts');
  assert.equal(m.markKnighted(), STATES.CEREMONY, 'sync cannot cut the scene');
  assert.equal(m.ceremonyDone(), STATES.KNIGHTED);
  assert.equal(m.getCeremonyKind(), null);
  assert.equal(m.beginCeremony('full'), STATES.KNIGHTED, 'no second knighting');
  // Knight missing the sword: short reclaim ceremony.
  assert.equal(m.beginCeremony('reclaim'), STATES.CEREMONY);
  assert.equal(m.getCeremonyKind(), 'reclaim');
  assert.equal(m.ceremonyDone(), STATES.KNIGHTED);
  // Already-knighted arrival starts knighted.
  assert.equal(createMachine({ knighted: true }).getState(), STATES.KNIGHTED);
});

test('ceremony clock: phases in order, ends done, never traps', () => {
  const full = ceremonyPlan('full').map((p) => p.id);
  assert.deepEqual(full, [
    CEREMONY_PHASES.APPROACH, CEREMONY_PHASES.GRAB, CEREMONY_PHASES.STRAIN,
    CEREMONY_PHASES.FREE, CEREMONY_PHASES.PROCESSION, CEREMONY_PHASES.KNEEL,
    CEREMONY_PHASES.DUBBING, CEREMONY_PHASES.RISE,
  ]);
  const reclaim = ceremonyPlan('reclaim').map((p) => p.id);
  assert.deepEqual(reclaim, [
    CEREMONY_PHASES.APPROACH, CEREMONY_PHASES.GRAB,
    CEREMONY_PHASES.STRAIN, CEREMONY_PHASES.FREE,
  ], 'reclaim is the short pull, no procession');
  assert.ok(ceremonyTotalSeconds('reclaim') < ceremonyTotalSeconds('full') / 2);
  assert.equal(ceremonyStateAt('full', 0).phase, CEREMONY_PHASES.APPROACH);
  assert.equal(ceremonyStateAt('full', -5).phase, CEREMONY_PHASES.APPROACH, 'junk clamps');
  const total = ceremonyTotalSeconds('full');
  assert.equal(ceremonyStateAt('full', total).done, true);
  assert.equal(ceremonyStateAt('full', total + 999).phase, CEREMONY_PHASES.DONE);
  // Phase T stays inside 0..1 across the whole clock.
  for (let t = 0; t <= total; t += 0.37) {
    const st = ceremonyStateAt('full', t);
    assert.ok(st.phaseT >= 0 && st.phaseT <= 1, `t=${t}`);
  }
  // Grant moment = end of strain, before the free/raise beat.
  const freeAt = swordFreeAtSeconds('full');
  assert.equal(ceremonyStateAt('full', freeAt - 0.01).phase, CEREMONY_PHASES.STRAIN);
  assert.equal(ceremonyStateAt('full', freeAt + 0.01).phase, CEREMONY_PHASES.FREE);
});

test('sword creep: hard resistance, then the worthy ease', () => {
  assert.equal(swordCreep(0), 0);
  assert.ok(swordCreep(0.35) < 0.1, 'barely moves under strain');
  assert.ok(Math.abs(swordCreep(0.7) - 0.18) < 1e-9);
  assert.ok(swordCreep(0.85) > 0.5, 'then it slides');
  assert.equal(swordCreep(1), 1);
  assert.equal(swordCreep(2), 1, 'clamped');
  let prev = 0;
  for (let t = 0; t <= 1.001; t += 0.05) {
    assert.ok(swordCreep(t) >= prev, 'monotonic');
    prev = swordCreep(t);
  }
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

test('page wiring: universal controls, INFO 7s, hilt ceremony, SKIP, grant', () => {
  const page = read('app/excalibur/page.jsx');
  assert.ok(page.includes('ControlsCore'), 'true joystick core');
  assert.ok(page.includes('AttackOrbCombat') && page.includes('useCombatMode'), 'universal ATTACK orb');
  assert.ok(page.includes("realm: 'excalibur'"));
  assert.ok(page.includes('BackpackHud'), 'backpack follows into Camelot');
  assert.ok(page.includes('7000'), 'INFO 7 s fade');
  assert.ok(page.includes('PULL'), 'pull orb');
  assert.ok(page.includes('SKIP'), 'skip orb — ceremony never traps');
  assert.ok(page.includes('onHiltTap'), 'clicking the hilt starts the scene');
  assert.ok(page.includes('onSwordDrawn'), 'grant at the drawn moment');
  assert.ok(page.includes('grantExcalibur'), 'ceremony grants the sword');
  assert.ok(page.includes('KNIGHT_TITLE'), 'Defender title in the banner');
  assert.ok(page.includes('KNIGHT_STORAGE_KEY'), 'title persisted on device');
  const scene = read('app/excalibur/scene.js');
  assert.ok(scene.includes('recenterLookOffset'), 'swipe look eases back (shared helper)');
  assert.ok(scene.includes('dragLookStep'));
  assert.ok(scene.includes('lightningChain') && scene.includes('playLightning'));
  assert.ok(scene.includes('KNIGHTS'), 'knights round the table');
  assert.ok(scene.includes('hiltHit'), 'hilt tap target');
  assert.ok(scene.includes('poseCeremony'), 'ceremony scene poses');
  assert.ok(scene.includes('playChoirSwell'), 'choir swell on grab/free');
  assert.ok(scene.includes('crackMat'), 'cracks of light in the stone');
  assert.ok(scene.includes('lightBeam'), 'heavenly light beam');
});
