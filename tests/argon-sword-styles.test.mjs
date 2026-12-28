// tests/argon-sword-styles.test.mjs — Argon enhancement
// (Merlin, Dec 27 2026): free-roam on foot, pirate health bars
// killable for souls, grapple onto another ship, steal her,
// three original sword styles, character skills/styles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SWORD_STYLES, SWORD_STYLE_KEYS, styleForCharacter, nextSwordMove,
  resolveSwordHit, spawnPirateCrew, damagePirate, crewCleared,
  applyKillSouls, nearestGrappleShip, canStealShip,
  PIRATE_HEALTH, PIRATE_KILL_SOULS, SHIP_GRAPPLE_RANGE_M,
} from '../lib/argon/sword-styles.js';
import { CHARACTERS } from '../lib/characters/roster.js';
import { PIRATE_CREWS } from '../lib/argo/world.js';

test('three original styles, each a 4-move combo + parry/air abilities', () => {
  assert.deepEqual([...SWORD_STYLE_KEYS].sort(),
    ['cutlass-boarding', 'rapier-duelist', 'saber-flow']);
  for (const style of Object.values(SWORD_STYLES)) {
    assert.equal(style.combo.length, 4, style.key);
    assert.ok(style.abilities.parry, style.key);
    assert.ok(style.abilities.airborne, style.key);
    assert.ok(style.combo[3].ability === 'finisher', style.key);
    for (const move of style.combo) {
      assert.ok(move.damage > 0 && move.rangeM > 0 && move.arcDeg > 0, move.id);
    }
  }
  // Styles actually differ: rapier reaches furthest single-target,
  // cutlass hits hardest close, saber spin covers the wide arc.
  assert.ok(SWORD_STYLES['rapier-duelist'].combo[0].rangeM
    > SWORD_STYLES['cutlass-boarding'].combo[0].rangeM);
  assert.ok(SWORD_STYLES['cutlass-boarding'].combo[0].damage
    > SWORD_STYLES['rapier-duelist'].combo[0].damage);
  assert.ok(SWORD_STYLES['saber-flow'].combo[2].arcDeg >= 180);
});

test('combo cycles, parry counter and airborne beat the combo', () => {
  const a = nextSwordMove('rapier-duelist', 0);
  const b = nextSwordMove('rapier-duelist', 1);
  const wrap = nextSwordMove('rapier-duelist', 4);
  assert.notEqual(a.id, b.id);
  assert.equal(wrap.id, a.id);
  assert.equal(nextSwordMove('rapier-duelist', 2, { parried: true }).ability, 'parry-counter');
  assert.equal(nextSwordMove('saber-flow', 1, { airborne: true }).ability, 'airborne');
  assert.equal(nextSwordMove('nonsense', 0).styleKey, 'cutlass-boarding');
});

test('hit resolution: range, arc, damage multiplier', () => {
  const move = nextSwordMove('cutlass-boarding', 0);
  assert.equal(resolveSwordHit(move, { distanceM: 3, facingDot: 1 }).hit, true);
  assert.equal(resolveSwordHit(move, { distanceM: 99, facingDot: 1 }).reason, 'out-of-range');
  assert.equal(resolveSwordHit(move, { distanceM: 3, facingDot: -1 }).reason, 'outside-arc');
  const boosted = resolveSwordHit(move, { distanceM: 3, facingDot: 1, damageMult: 1.2 });
  assert.ok(boosted.damage > move.damage);
});

test('every roster character carries a style + skills', () => {
  assert.equal(CHARACTERS.length, 59);
  for (const c of CHARACTERS) {
    const prof = styleForCharacter(c.id);
    assert.ok(SWORD_STYLE_KEYS.includes(prof.styleKey), c.id);
    assert.ok(prof.signature, c.id);
    assert.ok(prof.skills.tempoMult >= 0.7 && prof.skills.tempoMult <= 1.35, c.id);
    assert.ok(prof.skills.comboWindowMs > 0, c.id);
  }
  assert.equal(styleForCharacter('q013-darth-vader').styleKey, 'saber-flow');
  assert.equal(styleForCharacter('q014-luke-skywalker').styleKey, 'saber-flow');
  assert.equal(styleForCharacter('q039-sephiroth').styleKey, 'rapier-duelist');
  assert.equal(styleForCharacter(null).styleKey, 'cutlass-boarding');
});

test('pirates: individual health, killable, souls into the ledger', () => {
  for (const crew of PIRATE_CREWS) {
    const pirates = spawnPirateCrew(crew);
    assert.equal(pirates.length, 1 + crew.crew.length);
    assert.equal(pirates[0].hp, PIRATE_HEALTH.captain);
    assert.equal(pirates[1].hp, PIRATE_HEALTH.crew);
    assert.equal(crewCleared(pirates), false);
  }
  let [captain] = spawnPirateCrew(PIRATE_CREWS[0]);
  let out = damagePirate(captain, 40);
  assert.equal(out.killed, false);
  assert.equal(out.pirate.hp, PIRATE_HEALTH.captain - 40);
  out = damagePirate(out.pirate, 999);
  assert.equal(out.killed, true);
  assert.equal(out.soulsAwarded, PIRATE_KILL_SOULS.captain);
  // Dead pirates stay dead, no double souls.
  assert.equal(damagePirate(out.pirate, 10).soulsAwarded, 0);
  // Kill souls pay down a soul debt in the same ledger.
  const ledger = applyKillSouls(-5, PIRATE_KILL_SOULS.captain);
  assert.equal(ledger.after, 3);
  assert.equal(ledger.owedToOlympus, 0);
  const cleared = spawnPirateCrew(PIRATE_CREWS[1])
    .map((pirate) => damagePirate(pirate, 999).pirate);
  assert.equal(crewCleared(cleared), true);
});

test('grapple onto another ship: 200 m reach, nearest, never own', () => {
  assert.equal(SHIP_GRAPPLE_RANGE_M, 200);
  const ships = [
    { kind: 'own', own: true, x: 10, z: 0 },
    { kind: 'hauler', x: 150, z: 0 },
    { kind: 'pirate', x: 60, z: 0 },
    { kind: 'peer', x: 500, z: 0 },
  ];
  assert.equal(nearestGrappleShip({ x: 0, z: 0 }, ships).kind, 'pirate');
  assert.equal(nearestGrappleShip({ x: 0, z: 0 }, [{ kind: 'peer', x: 500, z: 0 }]), null);
});

test('steal law: aboard + crew cleared / hauler helm / peer held', () => {
  const alive = spawnPirateCrew(PIRATE_CREWS[0]);
  const dead = alive.map((pirate) => damagePirate(pirate, 999).pirate);
  assert.equal(canStealShip({ aboard: false, kind: 'pirate', pirates: dead }).ok, false);
  assert.equal(canStealShip({ aboard: true, kind: 'pirate', pirates: alive }).reason, 'crew-aboard');
  assert.equal(canStealShip({ aboard: true, kind: 'pirate', pirates: dead }).ok, true);
  assert.equal(canStealShip({ aboard: true, kind: 'hauler' }).ok, true);
  assert.equal(canStealShip({ aboard: true, kind: 'peer' }).ok, false);
});

test('page wiring: universal controls, foot roam, health bars, steal', () => {
  const page = readFileSync(new URL('../app/argo/page.jsx', import.meta.url), 'utf8');
  assert.match(page, /<ControlsCore/);
  assert.match(page, /world="argon"/);
  assert.match(page, /fireLabel="ATTACK"/);
  assert.match(page, /onGrapple=/);
  assert.match(page, /onCharacterPick=/);
  assert.match(page, /healthBarSprite/);
  assert.match(page, /spawnPirateCrew/);
  assert.match(page, /damagePirate/);
  assert.match(page, /recordKillSouls/);
  assert.match(page, /S\.grappleShip/);
  assert.match(page, /S\.steal/);
  assert.match(page, /S\.toggleHelm/);
  assert.match(page, /sword-hit/);
  // Bespoke bottom orb row is gone (ControlsCore owns controls).
  assert.doesNotMatch(page, /hud\.showInfo/);
});
