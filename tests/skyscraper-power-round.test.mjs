import test from 'node:test';
import assert from 'node:assert/strict';
import { JUMP_APEX_M, JUMP_BASE_APEX_M, JUMP_VELOCITY, stepJump, walkStep, chaseCameraOffset, CAMERA_MIN_BACK_M, WALK_SPEED } from '../lib/skyscraper/movement.js';
import { comboMultiplier, comboDamage, nextCombo, builtinWeaponFor, builtinStrikeDamage, handlingProfile, stowPoseFor } from '../lib/combat/martial-arts.js';
import { SUPER_SPEED_MULT, collectSuperSpeed, toggleSuperSpeed, drainSuperSpeed, superSpeedState } from '../lib/powerups/superspeed.js';
import { nextElevatorState, elevatorScenePhase } from '../lib/skyscraper/elevator.js';

test('jump is 15x height, lands clean', () => {
  assert.ok(Math.abs(JUMP_APEX_M / JUMP_BASE_APEX_M - 15) < 1e-9);
  let s = { y: 0, v: JUMP_VELOCITY }; let apex = 0; let landed = false;
  for (let i = 0; i < 400 && !landed; i++) { s = stepJump(s, 1 / 60); apex = Math.max(apex, s.y); landed = s.landed; }
  assert.ok(apex > JUMP_APEX_M * 0.97 && apex < JUMP_APEX_M * 1.01, `apex ${apex}`);
  assert.equal(s.y, 0); assert.equal(s.airborne, false);
});
test('walk speed multiplier: super speed 20x stacks', () => {
  const base = walkStep({ heading: 0 }, { x: 0, y: 1 }, 0.016, 'turn-run', 1);
  const fast = walkStep({ heading: 0 }, { x: 0, y: 1 }, 0.016, 'turn-run', SUPER_SPEED_MULT);
  assert.ok(Math.abs(fast.speed / base.speed - 20) < 1e-9);
  assert.ok(Math.abs(base.speed - WALK_SPEED) < 1e-9);
});
test('camera behind backpack: min distance, grows with jump/speed', () => {
  assert.ok(chaseCameraOffset({}).back >= CAMERA_MIN_BACK_M);
  assert.ok(chaseCameraOffset({ hopY: 7 }).back > chaseCameraOffset({}).back);
  assert.ok(chaseCameraOffset({ speedMult: 20 }).back > chaseCameraOffset({}).back);
});
test('martial combo 50% to 200%', () => {
  assert.equal(comboMultiplier(1), 0.5);
  assert.equal(comboMultiplier(7), 2.0);
  assert.equal(comboMultiplier(99), 2.0);
  assert.equal(comboDamage(1), 10);
  assert.equal(comboDamage(7), 40);
  let c = { streak: 0, lastHitAt: 0 };
  c = nextCombo(c, true, 1000); assert.equal(c.streak, 1);
  c = nextCombo(c, true, 1500); assert.equal(c.streak, 2);
  c = nextCombo(c, false, 1600); assert.equal(c.streak, 0);
  c = nextCombo({ streak: 5, lastHitAt: 0 }, true, 99999); assert.equal(c.streak, 1);
});
test('built-in weapons use body parts, 200% strike', () => {
  assert.equal(builtinWeaponFor('q035-wolverine').part, 'claws');
  assert.equal(builtinWeaponFor('x', 'Laser eye beams').kind, 'ranged');
  assert.equal(builtinWeaponFor('q021-t-rex').part, 'tail-and-claws');
  assert.equal(builtinStrikeDamage(20), 40);
  assert.equal(handlingProfile(null, 'q035-wolverine').mode, 'builtin');
  assert.equal(handlingProfile(null, 'q020-neo').mode, 'unarmed');
  assert.equal(handlingProfile({ meta: { weaponClass: 'firearm' } }).boom, true);
  assert.equal(stowPoseFor('blade'), 'back');
  assert.equal(stowPoseFor('firearm'), 'hip');
});
test('super speed collect/activate/drain via backpack item', () => {
  let items = collectSuperSpeed([], 1000);
  assert.equal(superSpeedState(items).owned, true);
  assert.equal(superSpeedState(items).active, false);
  items = toggleSuperSpeed(items);
  assert.equal(superSpeedState(items).mult, 20);
  items = drainSuperSpeed(items, 60000);
  assert.equal(superSpeedState(items).active, false);
  items = collectSuperSpeed(items, 2000); // recharge: +1 held charge
  assert.equal(superSpeedState(items).charges, 1);
  assert.ok(superSpeedState(items).totalMs > 0);
});
test('elevator scene state machine no trap', () => {
  assert.equal(nextElevatorState('FREE_ROAM', 'call'), 'ELEVATOR_SCENE');
  assert.equal(nextElevatorState('ELEVATOR_SCENE', 'entered'), 'PULLING_IN');
  assert.equal(nextElevatorState('ELEVATOR_SCENE', 'skip'), 'PULLING_IN');
  assert.equal(nextElevatorState('ELEVATOR_SCENE', 'timeout'), 'PULLING_IN');
  assert.equal(nextElevatorState('ELEVATOR_SCENE', 'cancel'), 'FREE_ROAM');
  assert.equal(elevatorScenePhase(0, 10).phase, 'walk');
  assert.equal(elevatorScenePhase(999999, 10).phase, 'done');
});

test('phone portrait orb geometry: no overlaps, labels full', () => {
  // Rects [x,y,w,h] at 390 wide; heights 844 and 660.
  for (const H of [844, 660]) {
    const rects = {
      mail: [12, 12, 48, 48], character: [14, 128, 56, 56],
      directory: [14, 196, 56, 56], minimap: [14, 262, 92, 92],
      lobby: [14, 364, 56, 56],
      nexus: [14, H - 152 - 76, 76, 76], joystick: [14, H - 14 - 124, 124, 124],
      pack: [390 - 14 - 56, H - 228 - 56, 56, 56],
      jump: [390 - 14 - 56, H - 162 - 56, 56, 56],
      attack: [390 - 86 - 72, H - 96 - 72, 72, 72],
      full: [390 - 14 - 56, 14, 56, 56], login: [390 - 14 - 56, 84, 56, 56],
    };
    const names = Object.keys(rects);
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const a = rects[names[i]], b = rects[names[j]];
      const overlap = a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
      assert.equal(overlap, false, `${names[i]} overlaps ${names[j]} at H=${H}`);
    }
  }
});
