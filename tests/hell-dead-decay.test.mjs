// Dec 27 2026 owed defects: Hell movement trap, Land of the Dead
// load, Lingering Decay weapon correction.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RIVER, stepBlockedByRiver, stepPosition, forward } from '../lib/hell/world.js';
import { LAKE_RESPAWN, LAKE_OF_FIRE } from '../lib/ghost-rider/chain.js';
import { isVictim, isWielder, KILL_RADIUS_M } from '../lib/anti-life/kill-field.js';
import { SOUL_FIELD_FIGURE_CAP, WanderingSoulField, seedSouls } from '../lib/land-of-the-dead/souls.js';

test('hell: lake respawn is on dry ground, outside the river band, facing the fire', () => {
  assert.ok(!(LAKE_RESPAWN.z > RIVER.zMin && LAKE_RESPAWN.z < RIVER.zMax && Math.abs(LAKE_RESPAWN.x) > RIVER.bridgeHalf),
    'respawn must not sit in the Phlegethon off the bridge');
  const d = Math.hypot(LAKE_RESPAWN.x - LAKE_OF_FIRE.x, LAKE_RESPAWN.z - LAKE_OF_FIRE.z);
  assert.ok(d < LAKE_OF_FIRE.r && d > 55, 'on the rim: inside the disc, outside the lake');
  const f = forward(LAKE_RESPAWN.yaw);
  const toCentre = { x: (LAKE_OF_FIRE.x - LAKE_RESPAWN.x) / d, z: (LAKE_OF_FIRE.z - LAKE_RESPAWN.z) / d };
  assert.ok(f.x * toCentre.x + f.z * toCentre.z > 0.99, 'facing the fire');
  // Walking forward from the respawn actually moves, every step.
  let p = { x: LAKE_RESPAWN.x, z: LAKE_RESPAWN.z };
  for (let i = 0; i < 60; i++) p = stepPosition(p.x, p.z, f.x * 0.8, f.z * 0.8);
  assert.ok(Math.hypot(p.x - LAKE_RESPAWN.x, p.z - LAKE_RESPAWN.z) > 40, 'the walker can walk');
});

test('hell: a walker already in the river off the bridge can always step out (never trapped)', () => {
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7]]) {
    assert.equal(stepBlockedByRiver(160, -5, 160 + dx, -5 + dz), false, `escape step ${dx},${dz}`);
  }
  // Entering the water from dry ground off the bridge stays blocked.
  assert.equal(stepBlockedByRiver(160, -30, 160, -10), true);
  assert.equal(stepBlockedByRiver(160, 30, 160, 10), true);
  // The bridge still crosses.
  assert.equal(stepBlockedByRiver(0, 30, 0, -30), false);
});

test('decay: the wielder is never the victim; only contagion drains', () => {
  assert.equal(isWielder({ source: 'anti-life' }), true);
  assert.equal(isVictim({ source: 'anti-life' }), false);
  assert.equal(isVictim({ source: 'contagion' }), true);
  assert.equal(isWielder({ source: 'contagion' }), false);
  assert.equal(isVictim(null), false);
  assert.equal(KILL_RADIUS_M, 35);
  const heartbeat = readFileSync(new URL('../components/anti-life/LingeringDecay.jsx', import.meta.url), 'utf8');
  assert.ok(heartbeat.includes('isVictim(stored)'), 'heartbeat drains victims only');
  assert.ok(!heartbeat.includes('it is draining your life; death sends you') || heartbeat.includes("view.source === 'contagion'"),
    'the draining pill is victim-only; the wielder sees the weapon line');
  assert.ok(heartbeat.includes('cannot harm you'), 'wielder pill says the weapon cannot harm them');
});

test('land of the dead: load shape — no antialias/dpr2, shared aura, capped DOM field', () => {
  const scene = readFileSync(new URL('../app/land-of-the-dead/world3d.js', import.meta.url), 'utf8');
  assert.ok(scene.includes('antialias: false'), 'antialias off (Hell canvas shape)');
  assert.ok(scene.includes('dpr={[1, 1.5]}'), 'dpr capped at 1.5');
  assert.ok(scene.includes('material={auraMat}'), 'one shared aura material for all soul figures');
  assert.ok(scene.includes('sharedDressing()'), 'shared dressing geometry/materials');
  assert.equal(SOUL_FIELD_FIGURE_CAP, 60);
  const many = Array.from({ length: 200 }, (_, i) => ({ ...seedSouls()[0], id: `soul-x-${i}` }));
  const el = WanderingSoulField({ souls: many });
  const svg = el.props.children.find((c) => c && c.type === 'svg');
  assert.equal(svg.props.children.length, 60, 'DOM figures capped');
  const count = el.props.children.find((c) => c && c.props && c.props.className === 'lotd-soul-count');
  assert.ok(String(count.props.children).includes('200 souls'), 'count names the whole field honestly');
});
