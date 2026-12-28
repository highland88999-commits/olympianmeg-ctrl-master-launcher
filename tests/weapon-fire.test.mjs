// tests/weapon-fire.test.mjs — projectile truth (Merlin,
// Dec 28 2026): spawn at the barrel/bow tip, direction true to
// the aim, recoil up a bit and never down, every weapon sounds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PROJECTILE_CLASSES, isProjectileClass, muzzleLocalFor,
  aimDirection, muzzleWorldOrigin, shotEndpoint,
  RECOIL_UP_RAD, recoilEnvelope, recoilPose, recoilUpRadFor,
  WEAPON_SOUND, weaponSoundFor,
} from '../lib/combat/weapon-fire.js';
import { combatShotOrigin, combatShotEndpoint } from '../lib/combat/core.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('every projectile class has a muzzle ahead of the fist', () => {
  for (const cls of PROJECTILE_CLASSES) {
    assert.ok(isProjectileClass(cls), cls);
    const m = muzzleLocalFor(cls);
    assert.ok(m[2] < 0, `${cls} muzzle forward (-Z), got ${m}`);
  }
  // Measured off the NexusEngine WeaponModel variants.
  assert.deepEqual([...muzzleLocalFor('firearm')], [0, 0.22, -0.71]);
  assert.deepEqual([...muzzleLocalFor('native')], [0, 0.2, -0.55]);
  assert.ok(!isProjectileClass('blade'));
});

test('spawn is at the barrel/bow tip: right hand, forward, never chest centre', () => {
  const player = { x: 10, y: 0, z: 20 };
  const gun = muzzleWorldOrigin({ player, yaw: 0, weaponClass: 'firearm' });
  // Facing -Z: muzzle right of centre, ~1.06 m ahead, barrel height.
  assert.ok(gun.x > player.x + 0.3, `right-hand offset ${gun.x}`);
  assert.ok(gun.z < player.z - 0.9, `barrel ahead ${gun.z}`);
  assert.ok(gun.y > 1.3 && gun.y < 1.6, `barrel height ${gun.y}`);
  const bow = muzzleWorldOrigin({ player, yaw: 0, weaponClass: 'bow' });
  assert.ok(bow.x > player.x + 0.3 && bow.z < player.z - 0.3, 'bow tip at the string hand');
  // Turning turns the muzzle with the walker — never world-fixed.
  const turned = muzzleWorldOrigin({ player, yaw: Math.PI, weaponClass: 'firearm' });
  assert.ok(turned.z > player.z + 0.9, 'facing +Z, muzzle +Z');
  assert.ok(turned.x < player.x - 0.3, 'right hand flips with facing');
  const east = muzzleWorldOrigin({ player, yaw: -Math.PI / 2, weaponClass: 'firearm' });
  assert.ok(east.x > player.x + 0.9, 'facing +X, muzzle +X');
});

test('aim direction is true: yaw, pitch, never backwards', () => {
  assert.ok(near(aimDirection(0, 0).z, -1));
  assert.ok(near(aimDirection(Math.PI, 0).z, 1));
  assert.ok(aimDirection(0, 0.5).y > 0.47, 'pitch up aims up');
  assert.ok(aimDirection(0, -0.5).y < -0.47, 'pitch down aims down');
  const clamped = aimDirection(0, 99);
  assert.ok(clamped.z < 0, 'over-pitch never loops backwards');
  const end = shotEndpoint({ x: 0, y: 1.4, z: 0 }, 0, 0.5, 24);
  assert.ok(end.y > 10 && end.z < -20, 'sky aim, sky endpoint');
});

test('core shot origin/endpoint ride the muzzle law', () => {
  const player = { x: 0, y: 0, z: 0, yaw: 0 };
  const origin = combatShotOrigin(player, 'firearm');
  assert.ok(origin.x > 0.3 && origin.z < -0.9, 'not chest centre');
  const end = combatShotEndpoint({ ...player, pitch: 0.5 }, 24, { x: 0, z: -1 }, 'firearm');
  assert.ok(end.y > origin.y + 10, 'pitch-true endpoint');
  const flat = combatShotEndpoint(player, 24, { x: 0, z: -1 }, 'bow');
  assert.ok(flat.z < -23 && near(flat.y, combatShotOrigin(player, 'bow').y), 'flat stays flat');
});

test('recoil: up a bit, never down, every projectile weapon', () => {
  for (const cls of PROJECTILE_CLASSES) {
    assert.ok(recoilUpRadFor(cls) > 0, `${cls} recoils`);
    assert.ok(recoilUpRadFor(cls) <= 0.12, `${cls} up a BIT (${recoilUpRadFor(cls)})`);
    for (let age = 0; age <= 0.5; age += 0.01) {
      assert.ok(recoilPose(cls, age).pitchUp >= 0, `${cls} never kicks down at ${age}`);
    }
    assert.ok(recoilPose(cls, 0.11).pitchUp > 0, `${cls} rises mid-recoil`);
    assert.equal(recoilPose(cls, 0.5).pitchUp, 0, `${cls} settles`);
  }
  assert.equal(recoilUpRadFor('blade'), 0, 'melee does not recoil');
  assert.equal(recoilEnvelope(0), 0);
  assert.ok(recoilEnvelope(0.11) > 0.99);
  assert.deepEqual(Object.keys(RECOIL_UP_RAD).sort(), [...PROJECTILE_CLASSES].sort());
});

test('sound: every weapon class fires and hits, none silent', () => {
  const classes = [...PROJECTILE_CLASSES, 'blade', 'saber', 'blunt', 'cane', 'axe', 'chain', 'medusa', 'unarmed'];
  for (const cls of classes) {
    for (const kind of ['fire', 'hit']) {
      const spec = weaponSoundFor(cls, kind);
      assert.ok(spec && (spec.sample || (spec.wave && spec.seconds > 0)), `${cls}/${kind}`);
    }
  }
  assert.match(weaponSoundFor('firearm', 'fire').sample, /enyo\/rifle-shot/);
  assert.match(weaponSoundFor('native', 'hit').sample, /hitmarker/);
  assert.ok(weaponSoundFor('mystery-class', 'fire'), 'unknown class still sounds');
  assert.ok(Object.keys(WEAPON_SOUND).length >= 14);
});

test('wiring: pose driver recoils up idle+walk; no down-kick remains', () => {
  const pose = read('lib/kombat/pose-driver.js');
  assert.ok(!pose.includes('-recoil * 0.38') && !pose.includes('-cRecoil * 0.38'), 'down-kick gone');
  assert.ok(pose.includes('recoilUpRadFor(ctx.weaponClass)'), 'law-driven magnitude');
  assert.ok(pose.includes("pose !== 'walk'"), 'creature idle recoil');
  const nexus = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(nexus.includes('isProjectileClass(cvStrike.weaponClass)'), 'all projectile classes recoil, none punch');
  assert.ok(nexus.includes('recoilEnvelope(strikeAge)'), 'shared envelope');
  assert.ok(!nexus.includes('position={[0.42, 0, 0]}'), 'bow string no longer floating sideways');
});

test('wiring: universal combat sounds fire+hit; hosts spawn at the muzzle', () => {
  const hook = read('components/combat/useCombatMode.js');
  assert.ok(hook.includes("playWeaponSound(fireProfile.weaponClass || c.player.weaponClass, 'fire')"));
  assert.ok(hook.includes("playWeaponSound(fireProfile.weaponClass || c.player.weaponClass, 'hit')"));
  assert.ok(hook.includes("playWeaponSound(isChain ? 'chain' : 'medusa', 'fire')"));
  const sky = read('app/skyscraper/page.jsx');
  assert.ok(sky.includes('muzzleWorldOrigin({'), 'skyscraper tracer from the barrel/bow tip');
  assert.ok(!sky.includes('es.x + fwd.x * 0.5'), 'chest-centre origin gone');
  const br = read('app/blade-runner/page.jsx');
  assert.ok(br.includes('combatShotOrigin(player, profile.weaponClass)'));
  const player = read('lib/combat/weapon-sound.js');
  assert.ok(player.includes('WORLD_SOUND_KEY'), 'explicit mute respected');
  assert.ok(!/import \{[^}]*worldSoundsOff/.test(player), 'default-off ambient mute does not silence weapons');
});
