import assert from 'node:assert';
import { moveVector, easeLookOffset, dragLook, USER_WORLD_CONTROL_PATHS, USER_WORLD_INFO_FADE_MS } from '../lib/world/user-world-controls.js';

let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b) => Math.abs(a - b) < 1e-9;

// Facing -Z (yaw 0): up = forward (-Z), right = +X, down = +Z, left = -X.
let v = moveVector(0, 0, 1); ok(near(v.x, 0) && near(v.z, -1), 'up goes forward');
v = moveVector(0, 1, 0); ok(near(v.x, 1) && near(v.z, 0), 'right goes right');
v = moveVector(0, 0, -1); ok(near(v.z, 1), 'down goes back');
v = moveVector(0, -1, 0); ok(near(v.x, -1), 'left goes left');
// Facing +X (yaw -90deg): forward = +X, right = +Z.
v = moveVector(-Math.PI / 2, 0, 1); ok(near(v.x, 1) && near(v.z, 0), 'turned: up still forward');
v = moveVector(-Math.PI / 2, 1, 0); ok(near(v.x, 0) && near(v.z, 1), 'turned: right still screen-right');
// Diagonal capped.
v = moveVector(0, 1, 1); ok(Math.hypot(v.x, v.z) <= 1 + 1e-9, 'diagonal capped');
// Drag right looks right (offset decreases yaw = turns right in YXZ), drag up looks up.
let l = dragLook(0, 0, 100, 0); ok(l.offset < 0, 'drag right looks right');
l = dragLook(0, 0, 0, -100); ok(l.pitch > 0, 'drag up looks up');
// Ease-back only while moving.
ok(easeLookOffset(0.5, 0.016, false) === 0.5, 'standing look stays');
ok(Math.abs(easeLookOffset(0.5, 0.016, true)) < 0.5, 'moving look eases to centre');
ok(USER_WORLD_INFO_FADE_MS === 7000, 'info fade 7s');
// Registry: every walkable user-world path has joystick+info+fullscreen.
for (const p of USER_WORLD_CONTROL_PATHS) {
  if (p.joystick) ok(p.info && p.fullscreen, p.id + ' universal HUD');
}
ok(USER_WORLD_CONTROL_PATHS.length >= 8, 'all entry paths audited');
console.log(`user-world-controls ${n}/${n} pass`);
