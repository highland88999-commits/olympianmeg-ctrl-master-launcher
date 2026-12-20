import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { rollPowerupDrop, grantPowerup, damageMultiplier, absorbDamage, regenPerSec, POWERUP_DROP_CHANCE } from '../lib/powerups/powerups.js';
test('drop roll occasional', () => {
  assert.equal(rollPowerupDrop(() => 0.99), null);
  assert.ok(rollPowerupDrop(() => 0.01));
  assert.equal(POWERUP_DROP_CHANCE, 0.18);
});
test('grant stacks duration, shield absorbs first', () => {
  let s = grantPowerup(null, 'shield', 1000);
  assert.equal(s.shield, 50);
  const r = absorbDamage(s, 70);
  assert.equal(r.absorbed, 50); assert.equal(r.hpDamage, 20);
  s = grantPowerup(s, 'damage', 1000);
  assert.equal(damageMultiplier(s, 2000), 1.5);
  assert.equal(damageMultiplier(s, 999999), 1);
  s = grantPowerup(s, 'regen', 1000);
  assert.equal(regenPerSec(s, 2000), 4);
});
test('hamunaptra ranged/glow/sand wiring', () => {
  const scene = fs.readFileSync(new URL('../app/skyscraper/components/HamunaptraUniverseScene.jsx', import.meta.url), 'utf8');
  assert.match(scene, /RANGE_MIN=400, RANGE_MAX=600/);
  assert.match(scene, /map=\{sandTex\}/);
  assert.match(scene, /emissiveIntensity: 0\.6/);
  assert.match(scene, /ENEMY_SCALE=0\.55/);
  assert.doesNotMatch(scene, /sandSprite/);
  const combat = fs.readFileSync(new URL('../components/combat/useCombatMode.js', import.meta.url), 'utf8');
  assert.match(combat, /damageMultiplier\(getPowerups\(\)\)/);
});
