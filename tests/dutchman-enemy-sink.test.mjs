/* Enemy ships sink like the player (Merlin, Dec 29 2026).
 * Root cause: stepAI returned early for a dead ship, so enemy
 * sinkT never advanced — the wreck hung burning at sinkT 0,
 * never listed, never went under, never pruned, wave never
 * cleared. Player (stepShip always) and fleet (stepFleetShip
 * dead branch) already sank; enemies now ride the same law. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  makeWorld, makeAI, stepWorld, stepAI, damageShip, spawnWave,
  sinkDropK, sinkPoseK, sinkSignsFor, SHIP,
} from '../app/flying-dutchman/engine.js';

const here = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(here, p), 'utf8');
const seaSrc = read('../app/flying-dutchman/sea3d.js');
const pageSrc = read('../app/flying-dutchman/page.jsx');

test('a dead enemy advances sinkT through stepAI like the player', () => {
  const world = makeWorld(7);
  spawnWave(world, 1);
  const e = world.enemies[0];
  assert.ok(e, 'wave spawns an enemy');
  e.speed = 8;
  damageShip(e, 9999, [], world.souls, world.rng, e.x, e.z);
  assert.equal(e.alive, false);
  assert.equal(e.sinking, true);
  assert.equal(e.sinkT, 0);
  const x0 = e.x, z0 = e.z;
  for (let i = 0; i < 60; i++) stepAI(e, world.player, world.wind, 1 / 60);
  assert.ok(e.sinkT > 0.9, `enemy sinkT must advance, got ${e.sinkT}`);
  assert.ok(Math.hypot(e.x - x0, e.z - z0) > 1, 'wreck keeps her way while sinking');
});

test('stepWorld prunes the fully-sunk enemy and clears the wave', () => {
  const world = makeWorld(11);
  spawnWave(world, 1);
  world.enemies.length = 1;
  const e = world.enemies[0];
  damageShip(e, 9999, [], world.souls, world.rng, e.x, e.z);
  const input = { rudder: 0, sails: 'battle', fire: null, throttle: 0, anchored: false };
  for (let i = 0; i < 60 * (SHIP.sinkTime + 3); i++) stepWorld(world, input, 1 / 60);
  assert.ok(!world.enemies.includes(e), 'sunk enemy must be removed after the cinematic');
});

test('sink pose: list and bow/stern ease in, signs per ship', () => {
  assert.deepEqual(sinkPoseK(0, 1, 1), { roll: 0, pitch: 0 });
  const full = sinkPoseK(1, 1, 1);
  assert.ok(Math.abs(full.roll - 0.95) < 1e-9);
  assert.ok(Math.abs(full.pitch - 0.5) < 1e-9);
  const neg = sinkPoseK(1, -1, -1);
  assert.ok(neg.roll < 0 && neg.pitch < 0, 'signs flip list and bow/stern');
  const mid = sinkPoseK(0.5, 1, 1);
  assert.ok(mid.roll > 0 && mid.roll < full.roll, 'list grows with progress');
  // Deterministic per id, and both signs occur across ids.
  assert.deepEqual(sinkSignsFor('enemy-3'), sinkSignsFor('enemy-3'));
  const rolls = new Set(), pitches = new Set();
  for (let i = 0; i < 40; i++) { const s = sinkSignsFor(`enemy-${i}`); rolls.add(s.roll); pitches.add(s.pitch); }
  assert.equal(rolls.size, 2); assert.equal(pitches.size, 2);
  // Drop still clears the masthead at k=1.
  assert.ok(sinkDropK(1) > SHIP.mastheadY);
});

test('damageShip stamps sink signs; poseShip and bubbles wired for all', () => {
  const e = makeAI(2, 0, 0, 1);
  damageShip(e, 9999, [], [], () => 0.5, 0, 0);
  assert.ok(e._sinkRoll === 1 || e._sinkRoll === -1);
  assert.ok(e._sinkPitch === 1 || e._sinkPitch === -1);
  assert.ok(seaSrc.includes('sinkPoseK(k, ship._sinkRoll, ship._sinkPitch)'),
    'poseShip must list/pitch on the per-ship sink law');
  assert.ok(pageSrc.includes('for (const e of world.enemies) bubble(e)'),
    'enemy wrecks bubble as they go under');
  assert.ok(pageSrc.includes('for (const f of world.fleet || []) gulp(f)'),
    'fleet wrecks get the gulp splash too');
});
