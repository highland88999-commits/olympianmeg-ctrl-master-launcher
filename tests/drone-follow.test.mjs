// Streaming drones follow everywhere in 3D (Merlin, Dec 22 2026):
// pure screen-space formation (lib/drones/drone-follow.js) +
// source guards pinning the ControlsCore mount, the Mars 2
// opt-out, and the overlay's cheap/transparent shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  DRONE_SCREEN_SLOTS,
  DRONE_CENTRE_KEEP_OUT_X,
  DRONE_EDGE_KEEP_OUT_X,
  DRONE_TOP_KEEP_OUT_Y,
  DRONE_SWAY_MAX,
  bobOffset,
  dampFactor,
  spawnFollowState,
  swayImpulse,
  stepFollow,
  slotToWorld,
} from '../lib/drones/drone-follow.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('four slots, upper third, clear of centre / columns / top row', () => {
  assert.equal(DRONE_SCREEN_SLOTS.length, 4);
  for (const s of DRONE_SCREEN_SLOTS) {
    assert.ok(Math.abs(s.x) >= DRONE_CENTRE_KEEP_OUT_X, `${s.id} over centre character`);
    assert.ok(Math.abs(s.x) <= DRONE_EDGE_KEEP_OUT_X, `${s.id} in orb column`);
    assert.ok(s.y > 1 / 3 && s.y <= DRONE_TOP_KEEP_OUT_Y, `${s.id} not upper-third-clear`);
    assert.ok(s.scale > 0 && s.scale <= 1);
  }
  // Two per side — formation reads around the character.
  assert.equal(DRONE_SCREEN_SLOTS.filter((s) => s.x < 0).length, 2);
  assert.equal(DRONE_SCREEN_SLOTS.filter((s) => s.x > 0).length, 2);
});

test('spawn starts on-slot (no fly-in across the character)', () => {
  const st = spawnFollowState();
  st.drones.forEach((d, i) => {
    assert.equal(d.x, DRONE_SCREEN_SLOTS[i].x);
    assert.equal(d.y, DRONE_SCREEN_SLOTS[i].y);
  });
  assert.deepEqual(st.anchor, { x: 0, y: 0 });
});

test('bob is gentle, phase-shifted, and off under reduced motion', () => {
  assert.equal(bobOffset(1.5, 0, true), 0);
  assert.ok(Math.abs(bobOffset(1.5, 0)) <= 0.012);
  assert.notEqual(bobOffset(1.5, 0), bobOffset(1.5, 1));
});

test('damping is frame-rate independent and bounded', () => {
  assert.equal(dampFactor(3.2, 0), 0);
  const one = dampFactor(3.2, 1 / 30);
  const two = 1 - (1 - dampFactor(3.2, 1 / 60)) ** 2;
  assert.ok(Math.abs(one - two) < 1e-9);
  assert.ok(dampFactor(3.2, 10) < 1);
});

test('sway trails opposite the drag and clamps', () => {
  const st = spawnFollowState();
  swayImpulse(st, 100, 0);
  assert.ok(st.anchor.x < 0, 'drag right -> formation lags left');
  swayImpulse(st, 100000, 100000);
  assert.ok(Math.abs(st.anchor.x) <= DRONE_SWAY_MAX);
  assert.ok(Math.abs(st.anchor.y) <= DRONE_SWAY_MAX);
});

test('stepFollow eases onto slot+anchor and sway decays home', () => {
  const st = spawnFollowState();
  swayImpulse(st, -200, 0); // anchor pushed +x
  const startX = st.drones[0].x;
  for (let i = 0; i < 600; i++) stepFollow(st, { t: i / 60, dt: 1 / 60 });
  assert.ok(Math.abs(st.anchor.x) < 0.001, 'anchor settles to centre');
  assert.ok(Math.abs(st.drones[0].x - DRONE_SCREEN_SLOTS[0].x) < 0.01);
  assert.ok(startX === DRONE_SCREEN_SLOTS[0].x);
});

test('reduced motion pins the static formation', () => {
  const st = spawnFollowState();
  swayImpulse(st, 500, 500);
  st.drones[0].x = 0;
  stepFollow(st, { t: 99, dt: 1 / 60, reducedMotion: true });
  assert.deepEqual(st.anchor, { x: 0, y: 0 });
  assert.equal(st.drones[0].x, DRONE_SCREEN_SLOTS[0].x);
  assert.equal(st.drones[0].y, DRONE_SCREEN_SLOTS[0].y);
});

test('slotToWorld maps NDC onto the viewport', () => {
  assert.deepEqual(slotToWorld({ x: 0, y: 0 }, 4, 6), { x: 0, y: 0 });
  assert.deepEqual(slotToWorld({ x: -0.5, y: 0.5 }, 4, 6), { x: -1, y: 1.5 });
});

test('ControlsCore mounts drones by default, dynamic ssr:false, opt-out prop', () => {
  const core = read('../components/world/ControlsCore.jsx');
  assert.match(core, /dynamic\(\s*\(\) => import\('@\/components\/drones\/StreamingDronesOverlay'\)/);
  assert.match(core, /ssr: false/);
  assert.match(core, /hideStreamingDrones = false/);
  assert.match(core, /\{!hideStreamingDrones && <StreamingDronesOverlay \/>\}/);
});

test('Mars 2 opts out (exempt realm)', () => {
  const mars = read('../app/mars-2/page.jsx');
  assert.match(mars, /<ControlsCore world="mars-2"[^>]*hideStreamingDrones/);
});

test('overlay is transparent, pointer-events none, dpr 1, reduced-motion aware', () => {
  const ov = read('../components/drones/StreamingDronesOverlay.jsx');
  assert.match(ov, /dpr=\{1\}/);
  assert.match(ov, /alpha: true/);
  assert.match(ov, /pointerEvents: 'none'/);
  assert.match(ov, /prefers-reduced-motion/);
  assert.match(ov, /frameloop=\{reducedMotion \|\| hidden \? 'demand' : 'always'\}/);
  // Reuses the drone-look constants — no second look invented.
  assert.match(ov, /from '@\/lib\/drones\/drone-look'/);
  assert.match(ov, /from '@\/lib\/drones\/drone-follow'/);
});
