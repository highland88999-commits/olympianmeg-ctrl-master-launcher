// Universal horse gait/summon (Merlin, Dec 16 2026) + Middle-earth
// universal ATTACK orb / dragon HP bar / view toggle wiring pins.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  GAIT_SPEEDS, gaitForSpeed, gaitPhaseRate, horseGaitPose,
  horseSummonSpot, nextGaitSpeed,
} from '../lib/horse/gait.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

test('gait bands walk/trot/gallop by speed', () => {
  assert.equal(gaitForSpeed(0), 'stand');
  assert.equal(gaitForSpeed(GAIT_SPEEDS.walk), 'walk');
  assert.equal(gaitForSpeed(GAIT_SPEEDS.trot), 'trot');
  assert.equal(gaitForSpeed(GAIT_SPEEDS.gallop), 'gallop');
  assert.ok(gaitPhaseRate(22) > gaitPhaseRate(9));
  assert.equal(gaitPhaseRate(0), 0);
});

test('gait poses differ per gait, stand is still', () => {
  assert.equal(horseGaitPose({ speed: 0, phase: 1 }).bobY, 0);
  const walk = horseGaitPose({ speed: 4, phase: 1 });
  const trot = horseGaitPose({ speed: 9, phase: 1 });
  const gallop = horseGaitPose({ speed: 22, phase: 1 });
  assert.equal(walk.gait, 'walk');
  assert.equal(trot.gait, 'trot');
  assert.equal(gallop.gait, 'gallop');
  assert.ok(Math.abs(gallop.bobY) > Math.abs(walk.bobY));
  // Trot diagonal pairs together; gallop front/rear opposed.
  assert.equal(trot.legFront, trot.legRear);
  assert.ok(Math.sign(gallop.legFront) !== Math.sign(gallop.legRear) || gallop.legRear === 0);
});

test('summon spot is beside the rider, gait cycle steps up', () => {
  const spot = horseSummonSpot({ x: 10, z: 10, yaw: 0 });
  assert.ok(Math.hypot(spot.x - 10, spot.z - 10) > 2);
  assert.equal(nextGaitSpeed(GAIT_SPEEDS.walk), GAIT_SPEEDS.trot);
  assert.equal(nextGaitSpeed(GAIT_SPEEDS.trot), GAIT_SPEEDS.gallop);
  assert.equal(nextGaitSpeed(GAIT_SPEEDS.gallop), GAIT_SPEEDS.walk);
});

test('middle-earth: universal orb, dragon HP bar, view toggle, horse summon', () => {
  const page = read('app/middle-earth/page.jsx');
  assert.ok(page.includes('AttackOrbCombat'), 'universal ATTACK orb mounted');
  assert.ok(page.includes('useCombatMode'), 'universal combat controller');
  assert.ok(!page.includes('aria-label="Strike"'), 'old Strike button retired');
  assert.ok(page.includes('data-testid="dragon-hp-bar"'), 'dragon HP bar');
  assert.ok(page.includes("useState('third')"), '3rd person default');
  assert.ok(page.includes('Switch to first person'), '1st/3rd toggle');
  assert.ok(page.includes('Summon horse'), 'horse summon orb');
  assert.ok(page.includes('horseSummonSpot'), 'summon spot math');
  assert.ok(page.includes('horseGaitPose'), 'gait pose in frame loop');
});
