// Dec 28 2026 footage: tunnel freeze — view split half sky /
// half interior, joystick moved, scene didn't. Never-trap
// stuck escape to nearest mouth + camera kept inside shell.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNNELS, tunnelPoint } from '../lib/skyscraper/tunnel.js';
import {
  tunnelDeckAt, tunnelEscapePoint, stepStuckDetector, tunnelCameraClamp,
} from '../lib/skyscraper/ramp.js';

test('stuck detector: pushing still near tube escapes after 1.2s', () => {
  let s = { t: 0, x: 0, z: 0 }, esc = false;
  for (let i = 0; i < 90 && !esc; i++) {
    const r = stepStuckDetector(s, { inputMag: 1, x: 0.1, z: 0.1, dt: 1 / 60, nearTunnel: true });
    s = r.state; esc = r.escape;
  }
  assert.ok(esc, 'escapes');
});

test('stuck detector: real movement / no input / far from tube never escapes', () => {
  let s = { t: 0, x: 0, z: 0 };
  for (let i = 0; i < 300; i++) {
    const r = stepStuckDetector(s, { inputMag: 1, x: i * 0.2, z: 0, dt: 1 / 60, nearTunnel: true });
    s = r.state; assert.ok(!r.escape);
  }
  s = { t: 0, x: 0, z: 0 };
  for (let i = 0; i < 300; i++) {
    const r = stepStuckDetector(s, { inputMag: 0, x: 0, z: 0, dt: 1 / 60, nearTunnel: true });
    s = r.state; assert.ok(!r.escape);
  }
  s = { t: 0, x: 0, z: 0 };
  for (let i = 0; i < 300; i++) {
    const r = stepStuckDetector(s, { inputMag: 1, x: 0, z: 0, dt: 1 / 60, nearTunnel: false });
    s = r.state; assert.ok(!r.escape);
  }
});

test('escape point: nearest mouth, outside on funnel lane, both tunnels', () => {
  for (const t of TUNNELS) {
    for (const u of [0.15, 0.85]) {
      const p = tunnelPoint(u);
      const pos = [t.origin[0] + p[0], t.origin[1] + p[1] + 1, t.origin[2] + p[2]];
      const esc = tunnelEscapePoint(pos[0], pos[1], pos[2]);
      assert.ok(esc, `${t.id} u=${u} escape exists`);
      assert.equal(esc.u, u <= 0.5 ? 0 : 1);
      const mouth = tunnelPoint(esc.u);
      // Landing is OUTSIDE the mouth on the funnel lane
      // (Dec 28 08:52: centreline landing looped the trap),
      // ~14 m out, at mouth level, facing out.
      const outD = Math.hypot(esc.x - (t.origin[0] + mouth[0]),
        esc.z - (t.origin[2] + mouth[2]));
      assert.ok(outD > 10 && outD < 18, `outside mouth ${outD}`);
      assert.ok(Math.abs(esc.y - (t.origin[1] + 1.0)) < 0.01);
      assert.ok(Number.isFinite(esc.heading), 'faces out');
    }
  }
  assert.equal(tunnelEscapePoint(0, -478.3, 148), null, 'plaza no escape');
});

test('camera clamp: outside shell pulled in, inside untouched', () => {
  const t = TUNNELS[0];
  const p = tunnelPoint(0.3);
  const player = [t.origin[0] + p[0], t.origin[1] + p[1] + 1, t.origin[2] + p[2]];
  const farCam = [player[0] + 40, player[1] + 10, player[2]];
  const clamped = tunnelCameraClamp(farCam, player);
  assert.ok(clamped, 'clamped');
  const axis = [t.origin[0] + p[0], t.origin[1] + p[1], t.origin[2] + p[2]];
  const d = Math.hypot(clamped[0] - axis[0], clamped[1] - axis[1], clamped[2] - axis[2]);
  assert.ok(d < 40, `pulled toward shell r=${d}`); // radial-only clamp, tangent preserved
  assert.equal(tunnelCameraClamp(player, player), null, 'inside untouched');
  assert.equal(tunnelCameraClamp([0, -470, 148], [0, -478.3, 148]), null, 'plaza untouched');
});
