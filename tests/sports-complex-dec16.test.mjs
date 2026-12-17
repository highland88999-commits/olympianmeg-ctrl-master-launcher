// tests/sports-complex-dec16.test.mjs — Merlin Dec 16: camera true,
// gate open at bridge boundary, labels, magenta, lava respawn, HUD.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  OMEGA_COLORS, OMEGA_GATE_HALF_W, OMEGA_STAND_R, OMEGA_PATH_HALF_W,
  omegaStandSegments, omegaStandColliders,
  OMEGA_LABEL_W, OMEGA_GLYPH_SIZE, omegaLabelDistanceOpacity, isOnSafeGround,
} from '../lib/sports/omega.js';
import { COMPLEX_WRAPS } from '../lib/sports/complex-wraps.js';
import { createWalker, stepWalker, applyLook } from '../lib/world/walk-controls.js';

let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok', name); };

t('no magenta portal colour (magenta means wrap me)', () => {
  assert.ok(!OMEGA_COLORS.includes('#ff00ff'));
});
t('gate opening aligned with stone path, wider than path', () => {
  assert.ok(OMEGA_GATE_HALF_W > OMEGA_PATH_HALF_W);
  const south = omegaStandSegments().filter((s) => Math.abs(s.z - OMEGA_STAND_R) < 0.01);
  assert.equal(south.length, 2);
  for (const seg of south) {
    // No segment covers the walking line x in [-pathHalf, pathHalf].
    assert.ok(Math.abs(seg.x) - seg.len / 2 >= OMEGA_GATE_HALF_W - 0.01, JSON.stringify(seg));
  }
});
t('stand colliders solid either side, none in gate gap', () => {
  const cols = omegaStandColliders();
  assert.ok(cols.length > 20);
  const inGap = cols.filter((c) => Math.abs(c.z - OMEGA_STAND_R) < 3 && Math.abs(c.x) < OMEGA_GATE_HALF_W);
  assert.equal(inGap.length, 0);
  // Walker on path centre crosses z=36 unimpeded; walker into south
  // wall segment is pushed out.
  const w = createWalker({ x: 0, z: 44, yaw: 0 });
  for (let i = 0; i < 120; i++) stepWalker(w, { fwd: 1 }, 1 / 60, { speed: 10, colliders: cols, snapY: true, eye: 1.6 });
  assert.ok(w.pos.z < OMEGA_STAND_R - 4, `crossed gate z=${w.pos.z}`);
  const w2 = createWalker({ x: 12, z: 44, yaw: 0 });
  for (let i = 0; i < 120; i++) stepWalker(w2, { fwd: 1 }, 1 / 60, { speed: 10, colliders: cols, snapY: true, eye: 1.6 });
  assert.ok(w2.pos.z > OMEGA_STAND_R, `wall holds z=${w2.pos.z}`);
});
t('camera true: drag right looks right, drag up looks up', () => {
  const w = createWalker({ yaw: 0, pitch: 0 });
  applyLook(w, 100, 0); // drag right
  const fwdX = -Math.sin(w.yaw);
  assert.ok(fwdX > 0, 'facing turns toward +x (right)');
  const w2 = createWalker({ yaw: 0, pitch: 0 });
  applyLook(w2, 0, -100); // drag up
  assert.ok(w2.pitch > 0, 'pitch up');
  const w3 = createWalker({ yaw: 0, pitch: 0 });
  applyLook(w3, -100, 100);
  assert.ok(-Math.sin(w3.yaw) < 0 && w3.pitch < 0, 'left/down true');
});
t('joystick true: right strafes right, up walks forward', () => {
  const w = createWalker({ x: 0, z: 62, yaw: 0 });
  stepWalker(w, { strafe: 1 }, 0.1, { speed: 10, snapY: true, eye: 1.6 });
  assert.ok(w.pos.x > 0 && Math.abs(w.pos.z - 62) < 0.01);
  const w2 = createWalker({ x: 0, z: 62, yaw: 0 });
  stepWalker(w2, { fwd: 1 }, 0.1, { speed: 10, snapY: true, eye: 1.6 });
  assert.ok(w2.pos.z < 62, 'forward toward podium');
});
t('labels smaller, far labels fade', () => {
  assert.ok(OMEGA_LABEL_W < 6 && OMEGA_GLYPH_SIZE < 3.4);
  assert.equal(omegaLabelDistanceOpacity(10), 1);
  assert.ok(omegaLabelDistanceOpacity(60) < 0.25);
  assert.ok(omegaLabelDistanceOpacity(36) < 1 && omegaLabelDistanceOpacity(36) > 0.18);
});
t('lava respawn ground truth: path safe, lava not', () => {
  assert.ok(isOnSafeGround(0, 50));
  assert.ok(!isOnSafeGround(20, 50));
});
t('12 complex wraps, unique, no magenta', () => {
  assert.equal(COMPLEX_WRAPS.length, 12);
  assert.equal(new Set(COMPLEX_WRAPS.map((w) => w.id)).size, 12);
  for (const w of COMPLEX_WRAPS) assert.ok(w.path.startsWith('/textures/sports-complex/'));
});
t('page wiring: gate arch, INFO, FULL clear, toast explains', () => {
  const src = readFileSync(new URL('../app/sports-complex/page.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('omegaStandSegments()'));
  assert.ok(src.includes('gateOmega'));
  assert.ok(src.includes('fn="info"'));
  assert.ok(src.includes('top: 84'), 'FULL below master portal');
  assert.ok(src.includes('nothing lost'));
  assert.ok(!src.includes("whiteSpace: 'nowrap'"), 'no truncated hint/toast');
  assert.ok(src.includes("touchAction: 'none'"));
});
console.log(`${n} passed`);
