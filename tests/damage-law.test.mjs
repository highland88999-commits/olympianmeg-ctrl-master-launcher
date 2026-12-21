// Damage ratio law (Dec 20 2026): one table, every weapon
// measured against the 20-damage native blaster (1.0x).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_DAMAGE, CLASS_LAW, ENEMY_TIERS, POWERUP_MULT_CAP,
  damageRatio, weaponDps, shotsToKill, inRarityBand,
  falloffScale, scaledHitDamage, companionBiteDamage,
} from '../lib/combat/damage-law.js';
import { COMBAT_NUMBERS } from '../lib/combat/core.js';
import { FORGE_WEAPONS } from '../lib/backpack/weapons.js';
import { backpackWeaponProfile } from '../lib/alien-predator/hunt.js';

test('class intervals in core match the law table', () => {
  for (const [cls, law] of Object.entries(CLASS_LAW)) {
    assert.equal(COMBAT_NUMBERS.fireIntervalMs[cls], law.intervalMs, cls);
  }
});

test('every forge weapon sits in its rarity band', () => {
  for (const w of FORGE_WEAPONS) {
    assert.ok(inRarityBand(w.rarity, w.damage), `${w.id} ${w.damage} ${w.rarity}`);
  }
});

test('DPS spread: best forge weapon under 4x the weakest', () => {
  const dps = FORGE_WEAPONS.map((w) => weaponDps(w.weaponClass, w.damage));
  assert.ok(Math.max(...dps) / Math.min(...dps) < 4,
    `${Math.min(...dps)}..${Math.max(...dps)}`);
});

test('enemy tiers are whole native shots', () => {
  for (const [tier, t] of Object.entries(ENEMY_TIERS)) {
    assert.equal(t.hp, t.nativeShots * BASE_DAMAGE, tier);
    assert.equal(shotsToKill(t.hp, BASE_DAMAGE), t.nativeShots, tier);
  }
});

test('Excalibur ratio 3x, chain half; portal gun utility zero', () => {
  assert.equal(damageRatio(60), 3);
  const portal = backpackWeaponProfile(
    { kind: 'weapon', name: 'Portal Gun', meta: { weaponClass: 'firearm', damage: 0 } },
    { damage: 20, range: 45, cone: 0.21 },
  );
  assert.equal(portal.damage, 0);
  assert.equal(portal.utility, true);
  assert.equal(portal.spendsAmmo, false);
});

test('falloff: full to 60% range, 70% at max, melee immune', () => {
  assert.equal(falloffScale(10, 38), 1);
  assert.equal(falloffScale(38, 38), 0.7);
  assert.equal(falloffScale(3, 3.2, 'melee'), 1);
  assert.equal(scaledHitDamage({ damage: 20, distanceM: 38, rangeM: 38 }), 14);
});

test('powerup multiplier capped at 2x in scaled hits', () => {
  assert.equal(POWERUP_MULT_CAP, 2);
  assert.equal(scaledHitDamage({ damage: 20, powerupMult: 1.725 }), 35);
  assert.equal(scaledHitDamage({ damage: 20, powerupMult: 9 }), 40);
  assert.equal(scaledHitDamage({ damage: 0, powerupMult: 2 }), 0);
});

test('companion bite is a quarter of base', () => {
  assert.equal(companionBiteDamage(20), 5);
  assert.equal(companionBiteDamage(34), 9);
});
