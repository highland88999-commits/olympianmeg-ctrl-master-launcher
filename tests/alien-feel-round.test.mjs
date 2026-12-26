// tests/alien-feel-round.test.mjs — Merlin's Dec 15, 2026 phone
// verdict round: joystick screen directions (repeat failure —
// asserted in SCREEN space), projectile/hit feedback, arms down,
// button press glow, backpack owns the screen, mosasaurus 50/50,
// portal doorway clear.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { screenMoveVector, pushCombatEffect, tickCombatEffects, hitFlash, isMoving } from '../lib/alien-predator/shared.js';
import { createAlienRun, tickAlien, alienFire, alienSnapshot, ALIEN_PORTAL } from '../lib/alien-predator/alien-logic.js';
import { createPredatorRun, tickPredator, predatorBlade, predatorSpear } from '../lib/alien-predator/predator-logic.js';
import { createCrossoverRun, tickCrossover } from '../lib/alien-predator/crossover-logic.js';
import { LOOP_TUNING } from '../lib/perfect-storm/loop.js';
import {
  CREATURE_TABLES, CREATURE_ARM_DROP, HUMANOID_BONE_MAP, createPoseDriver,
} from '../lib/kombat/pose-driver.js';

const read = (p) => readFileSync(p, 'utf8');

// Camera basis (shared-scene usePlayerCamera): forward is
// (sin yaw, cos yaw); screen-right is (-cos yaw, sin yaw).
const camForward = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
const camRight = (yaw) => ({ x: -Math.cos(yaw), z: Math.sin(yaw) });
const dot = (a, b) => a.x * b.x + a.z * b.z;

test('joystick: stick right moves SCREEN-right at every yaw (root-cause regression)', () => {
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7, -2.1, 2.9]) {
    const right = screenMoveVector(yaw, 0, 1);
    assert.ok(dot(right, camRight(yaw)) > 0.99, `yaw ${yaw}: strafe+ is screen-right`);
    assert.ok(Math.abs(dot(right, camForward(yaw))) < 1e-9, `yaw ${yaw}: no forward leak`);
    const left = screenMoveVector(yaw, 0, -1);
    assert.ok(dot(left, camRight(yaw)) < -0.99, `yaw ${yaw}: strafe- is screen-left`);
    const fwd = screenMoveVector(yaw, 1, 0);
    assert.ok(dot(fwd, camForward(yaw)) > 0.99, `yaw ${yaw}: stick up is forward`);
    const back = screenMoveVector(yaw, -1, 0);
    assert.ok(dot(back, camForward(yaw)) < -0.99, `yaw ${yaw}: stick down is back`);
  }
  // The exact footage case: Alien spawn yaw PI faces -z, so
  // screen-right is +x. The old basis gave -x (walked left).
  assert.ok(screenMoveVector(Math.PI, 0, 1).x > 0.99);
});

test('joystick: Alien/Predator/Crossover ticks displace screen-right', () => {
  const worlds = [
    [createAlienRun, tickAlien],
    [createPredatorRun, tickPredator],
    [createCrossoverRun, tickCrossover],
  ];
  for (const [create, tick] of worlds) {
    for (const yaw of [Math.PI, 0, Math.PI / 2, -0.8]) {
      const s = create({});
      s.player.x = 30; s.player.z = 30; s.player.yaw = yaw;
      const before = { x: s.player.x, z: s.player.z };
      tick(s, 0.1, { fwd: 0, strafe: 1, run: false });
      const disp = { x: s.player.x - before.x, z: s.player.z - before.z };
      assert.ok(dot(disp, camRight(yaw)) > 0.1, `strafe right at yaw ${yaw}`);
      assert.ok(Math.abs(dot(disp, camForward(yaw))) < 0.01, `no forward leak at yaw ${yaw}`);
    }
  }
});

test('perfect storm directions: heading, town walk, swim are screen-true', () => {
  // Compass forward/right (relativeDisplay basis): steering right
  // (heading grows) rotates forward toward screen-right.
  const fwd = (h) => ({ x: Math.sin(h), z: -Math.cos(h) });
  const right = (h) => ({ x: Math.cos(h), z: Math.sin(h) });
  for (const deg of [0, 90, 180, 270, 235]) {
    const h = (deg * Math.PI) / 180;
    assert.ok(dot(fwd(h + 0.17), right(h)) > 0.1, `heading ${deg}: right turn goes right`);
    assert.ok(dot(fwd(h - 0.17), right(h)) < -0.1, `heading ${deg}: left turn goes left`);
  }
  const scene = read('components/perfect-storm/PerfectStormScene.jsx');
  assert.match(scene, /helm\.heading = \(helm\.heading \+ input\.steer \* 26 \* step/);
  assert.match(scene, /envRef\.current\.rotation\.y \+= \(deltaDeg \* Math\.PI\) \/ 180/);
  // Town camera at w+(7.5,5.4,3) looking at w+(-6,2.6,-2):
  // screen-right in harbour frame is ~(0.35,-0.94); stick right
  // walks z-1 (dot > 0), stick up walks x-1 (toward the bar).
  const townRight = { x: 0.347, z: -0.937 };
  const townFwd = { x: -0.937, z: -0.347 };
  assert.ok(dot({ x: 0, z: -1 }, townRight) > 0.9, 'town stick right is screen-right');
  assert.ok(dot({ x: -1, z: 0 }, townFwd) > 0.9, 'town stick up is forward');
  assert.match(scene, /walk = game\.phase === 'town'\s*\n\s*\? \{ x: -\(input\.joyThrottle \|\| 0\), z: -\(input\.joySteer \|\| 0\) \}/);
  // Swimmer: stick right decreases euler yaw, which rotates the
  // -z facing toward +x (screen-right); third person orbits too.
  assert.match(scene, /player\.yaw -= \(input\.joySteer \|\| 0\) \* step \* 1\.6/);
  assert.match(scene, /Math\.sin\(player\.yaw\) \* 8\.5/);
});

test('projectiles + hit indicator: fire records effect, hit flashes, expiry cleans up', () => {
  const s = createAlienRun({});
  s.phase = 'work';
  s.player.x = 0; s.player.z = 0; s.player.yaw = Math.PI; // facing -z
  const drone = s.drones[0];
  drone.x = 0; drone.z = -10; drone.health = 500; drone.maxHealth = 500;
  for (const d of s.drones.slice(1)) { d.x = 90; d.z = 90; }
  s.queen.x = 90; s.queen.z = -90;
  const hp = drone.health;
  alienFire(s);
  assert.ok(drone.health < hp, 'hit landed');
  assert.equal(s.combatEffects.length, 1);
  assert.equal(s.combatEffects[0].hit, true);
  assert.equal(s.combatEffects[0].kind, 'projectile');
  assert.ok(hitFlash(s) > 0.9, 'reticle hit flash lit');
  assert.ok(alienSnapshot(s).hitFlash > 0.9, 'snapshot carries hit flash');
  tickCombatEffects(s, 1);
  assert.equal(s.combatEffects.length, 0, 'effects expire');

  // Miss still shows a tracer to the endpoint, no hit flash.
  const s2 = createAlienRun({});
  s2.phase = 'work';
  s2.player.x = 0; s2.player.z = 0; s2.player.yaw = Math.PI;
  for (const d of s2.drones) { d.x = 90; d.z = 90; }
  s2.queen.x = 90; s2.queen.z = -90;
  alienFire(s2);
  assert.equal(s2.combatEffects.length, 1);
  assert.equal(s2.combatEffects[0].hit, false);
  assert.ok(s2.combatEffects[0].to.z < -15, 'miss tracer flies ahead');
  assert.equal(hitFlash(s2), 0);

  // Predator blade + spear record slash/projectile effects.
  const p = createPredatorRun({});
  p.phase = 'hunt';
  p.player.x = 0; p.player.z = 0; p.player.yaw = Math.PI;
  const prey = p.prey[0];
  prey.x = 0; prey.z = -1.6; prey.health = 500;
  predatorBlade(p);
  assert.equal(p.combatEffects.at(-1).kind, 'slash');
  assert.equal(p.combatEffects.at(-1).hit, true);
  prey.x = 0; prey.z = -12; prey.health = 500;
  predatorSpear(p);
  assert.equal(p.combatEffects.at(-1).weaponClass, 'spear');
  assert.equal(p.combatEffects.at(-1).kind, 'projectile');

  // Scene renders the pool in all three worlds.
  for (const scene of ['AlienScene', 'PredatorScene', 'CrossoverScene']) {
    assert.match(read(`components/alien-predator/${scene}.jsx`), /<CombatEffects gameRef=\{gameRef\} \/>/);
  }
  const shared = read('components/alien-predator/shared-scene.jsx');
  assert.match(shared, /export function CombatEffects/);
  assert.match(shared, /export function AcidPool/);
  assert.match(shared, /export function Cocoon/);
});

test('arms hang by default: creature drop, relaxed predator, shared defaults', () => {
  assert.ok(CREATURE_ARM_DROP < -0.8, 'creature base arms dropped, not T-pose');
  const table = CREATURE_TABLES['q011-xenomorph'];
  const bones = new Map();
  for (const chain of Object.values(table)) {
    if (chain && Array.isArray(chain.bones)) {
      for (const name of chain.bones) {
        bones.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 } });
      }
    }
  }
  const creature = createPoseDriver({ kind: 'creature', bones, table, size: { x: 1, y: 2.35, z: 1 } });
  creature.apply('idle', 0.05, 0, {});
  const armCfg = table.armL.raise;
  const armBone = bones.get(table.armL.bones[0]);
  assert.ok(armCfg.sign * armBone.rotation[armCfg.axis] < -0.25,
    'xenomorph idle arms hang down/out, not horizontal');

  const humanBones = new Map();
  for (const name of Object.values(HUMANOID_BONE_MAP)) {
    humanBones.set(name, { rotation: { x: 0, y: 0, z: 0 }, position: { x: 0, y: 1, z: 0 } });
  }
  const relaxed = createPoseDriver({ kind: 'humanoid', bones: humanBones, stance: 'relaxed' });
  relaxed.apply('predator-crouch', 0.05, 0, {});
  const zR = humanBones.get(HUMANOID_BONE_MAP.upperArmR).rotation.z;
  const zL = humanBones.get(HUMANOID_BONE_MAP.upperArmL).rotation.z;
  assert.ok(Math.abs(zR) > 0.55 && Math.abs(zL) > 0.55, 'predator crouch arms hang, not out');

  assert.match(read('lib/characters/character-glb.js'), /o\.stance === 'guard' \? 'guard' : 'relaxed'/);
  assert.match(read('lib/characters/presence-embodiment.js'), /o\.stance === 'guard' \? 'guard' : 'relaxed'/);
  assert.match(read('components/alien-predator/shared-scene.jsx'), /stance: 'relaxed'/);
});

test('every button lights when pressed: shared orb + backpack', () => {
  const orb = read('components/world/OrbButton.jsx');
  assert.match(orb, /PRESS GLOW/);
  assert.match(orb, /onPointerDown: \(e\) => \{ if \(!disabled\) setPressed\(true\)/);
  assert.match(orb, /data-pressed=\{pressed \|\| undefined\}/);
  assert.match(orb, /0 0 22px \$\{accent\}/);
  const packOrb = read('components/backpack/OrbButton.jsx');
  assert.match(packOrb, /pressed = false/);
  assert.match(packOrb, /onPointerDown=\{\(\) => setPressed\(true\)\}/);
  const hud = read('components/backpack/BackpackHud.jsx');
  assert.match(hud, /PRESS_PROPS/);
  assert.match(hud, /onOpenChange/);
  assert.match(hud, /WeaponFace/);
});

test('backpack owns the screen; INFO fits; queen clear of portal', () => {
  const shell = read('components/alien-predator/GameShell.jsx');
  assert.match(shell, /const controlsLive = hudLive && !packOpen/);
  assert.match(shell, /onOpenChange=\{setPackOpen\}/);
  assert.match(shell, /maxHeight: 'calc\(100dvh - 384px\)'/);
  assert.match(shell, /data-hit-flash/);
  const s = createAlienRun({});
  const doorDist = Math.hypot(s.queen.x - ALIEN_PORTAL.x, s.queen.z - ALIEN_PORTAL.z);
  assert.ok(doorDist > 5, `queen ${doorDist.toFixed(1)}m clear of portal doorway`);
});

test('idle means idle: stopped characters stop walking (Merlin Dec 15)', () => {
  // Blocked jitter against a solid is not walking.
  assert.equal(isMoving({ x: 0, z: 0 }, { x: 0.002, z: 0.001 }, 1 / 60), false);
  assert.equal(isMoving({ x: 0, z: 0 }, { x: 0, z: 0 }, 1 / 60), false);
  // Real patrol travel is walking.
  assert.equal(isMoving({ x: 0, z: 0 }, { x: 1.6 / 60, z: 0 }, 1 / 60), true);
  // Alert prey standing still idles; patrol prey walks.
  const p = createPredatorRun({});
  p.phase = 'hunt';
  const prey = p.prey[0];
  prey.state = 'alert'; prey.leader = false; prey.panic = 0; prey.alert = 1;
  prey.x = p.player.x + 30; prey.z = p.player.z;
  tickPredator(p, 0.05, {});
  assert.equal(prey.moving, false);
  assert.equal(prey.pose, 'idle');
  // Scene guard: gait pose + no travel renders idle/freeze.
  const shared = read('components/alien-predator/shared-scene.jsx');
  assert.match(shared, /gaitPose && !travelling/);
  assert.match(shared, /track\.speed > 0\.35/);
});

test('predator indicators match alien: cannon/blade/spear effects + sky/sign', () => {
  const scene = read('components/alien-predator/PredatorScene.jsx');
  assert.match(scene, /<CombatEffects gameRef=\{gameRef\} \/>/);
  assert.match(scene, /skyTex/);
  assert.match(scene, /repeat=\{\[260, 260\]\}/);
  const shared = read('components/alien-predator/shared-scene.jsx');
  assert.match(shared, /width=\{7\.6\}/);
});

test('mosasaurus is 50/50 ship and swimmer (Merlin Dec 15)', () => {
  assert.equal(LOOP_TUNING.mosasaurusShipChance, 0.5);
  assert.equal(LOOP_TUNING.mosasaurusSwimChance, 0.5);
});

test('orb layout: no overlap, labels over art, INFO explains (Dec 16 screenshots)', () => {
  const shell = readFileSync(new URL('../components/alien-predator/GameShell.jsx', import.meta.url), 'utf8');
  assert.ok(shell.includes('grid-cols-3'), 'actions 3-wide grid');
  assert.ok(shell.includes('combatBottom = 20 + actionRows * 62 + 12'), 'combat anchors above grid');
  assert.ok(shell.includes('showPill={false}'), 'weapon pill stands down, INFO carries it');
  assert.ok(shell.includes('ORBS '), 'INFO explains every orb');
  const orb = readFileSync(new URL('../components/world/OrbButton.jsx', import.meta.url), 'utf8');
  assert.ok(orb.includes('label rides OVER the art'), 'art orbs keep their label');
});
