// Dec 28 08:52 footage: tunnel STILL blocked on foot —
// pushing the stick at the tube wall, avatar tiny/lost at
// the shell base, scene frozen ~7 s (v1 17-24 s, v4 3.8-5.5 s).
// Roots: (1) deck rescue window claimed beside/under-tube
// walkers and sank deck ground ~3 m under the floor sheet;
// (2) camera clamp keyed on that window and pulled the
// camera onto a sphere around the axis point (tangent
// included), teleporting it ~11 m into the tube before the
// mouth / across the deck from the avatar; (3) stuck escape
// only armed onDeck and landed on the mouth centreline, so
// beside the shell it never fired and at the mouth it looped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNNELS, tunnelPoint, tunnelCapture, tunnelCaptureAllowed } from '../lib/skyscraper/tunnel.js';
import {
  tunnelDeckAt, walkGroundY, tunnelCameraClamp,
  tunnelNearShell, tunnelEscapePoint, stepStuckDetector,
} from '../lib/skyscraper/ramp.js';

test('walk ground never sinks below mouth level at either mouth / beside shell', () => {
  for (const t of TUNNELS) {
    const o = t.origin;
    for (const [x, z] of [[o[0], o[2] - 20], [o[0], o[2]], [o[0] + 12, o[2] + 50],
      [o[0] - 12, o[2] + 50], [o[0] + 600, o[2] - 100], [o[0] + 612, o[2] - 60]]) {
      const g = walkGroundY(x, o[1] + 1.7, z, false);
      assert.ok(g.targetY >= o[1] + 1.0 - 0.01,
        `${t.id} ${x},${z} eye ${g.targetY} vs mouth ${o[1] + 1.0}`);
    }
  }
});

test('under the elevated tube the band law owns the walker (no deck hijack)', () => {
  for (const t of TUNNELS) {
    const p = tunnelPoint(0.55); // axis ~200 m up
    const x = t.origin[0] + p[0], z = t.origin[2] + p[2];
    const y = t.origin[1] + 1.7; // on the floor underneath
    assert.equal(tunnelDeckAt(x, y, z), null, `${t.id} not on deck`);
    assert.equal(walkGroundY(x, y, z, false).onDeck, false);
  }
});

test('camera clamp: never in funnels, never farther from player, radial only', () => {
  for (const t of TUNNELS) {
    const o = t.origin;
    // Funnel approach 20 m before start mouth: camera behind
    // must NOT be dragged ~11 m forward into the tube.
    const funnelPlayer = [o[0], o[1] + 1.7, o[2] - 20];
    assert.equal(tunnelCameraClamp(
      [o[0], o[1] + 2.7, o[2] - 24.2], funnelPlayer), null, `${t.id} funnel`);
    // Far-mouth approach from outside: same.
    const farPlayer = [o[0] + 600, o[1] + 1.7, o[2] - 100];
    assert.equal(tunnelCameraClamp(
      [o[0] + 600, o[1] + 2.7, o[2] - 104.2], farPlayer), null, `${t.id} far mouth`);
    // Beside the shell (off deck lane): no clamp.
    const sidePlayer = [o[0] + 12, o[1] + 1.7, o[2] + 50];
    assert.equal(tunnelCameraClamp(
      [o[0] + 16.2, o[1] + 2.7, o[2] + 50], sidePlayer), null, `${t.id} side`);
    // Mid-tube on deck, camera outside shell: clamped, and
    // never farther from the player than the orbit pose.
    const p = tunnelPoint(0.3);
    const player = [o[0] + p[0], o[1] + p[1] + 1, o[2] + p[2]];
    const cam = [player[0] + 30, player[1] + 8, player[2]];
    const clamped = tunnelCameraClamp(cam, player);
    assert.ok(clamped, `${t.id} mid-tube clamp`);
    const d0 = Math.hypot(cam[0] - player[0], cam[1] - player[1], cam[2] - player[2]);
    const d1 = Math.hypot(clamped[0] - player[0], clamped[1] - player[1], clamped[2] - player[2]);
    assert.ok(d1 <= d0 + 0.01, `${t.id} not farther ${d1} <= ${d0}`);
  }
});

test('never-trap: escape arms beside the shell and lands outside a mouth', () => {
  for (const t of TUNNELS) {
    const o = t.origin;
    // Outside the shell at ground level, pushing into the wall.
    const x = o[0] + 19, y = o[1] + 1.7, z = o[2] + 50;
    assert.ok(tunnelNearShell(x, y, z), `${t.id} near shell`);
    const esc = tunnelEscapePoint(x, y, z);
    assert.ok(esc, `${t.id} escape exists beside shell`);
    assert.ok(Math.abs(esc.y - (o[1] + 1.0)) < 0.01, 'mouth level');
    // Creep along the wall (<1 m in 1.2 s) escapes; real
    // walking does not.
    let s = { t: 0, x, z }, fired = false;
    for (let i = 0; i < 120 && !fired; i++) {
      const r = stepStuckDetector(s, {
        inputMag: 1, x: x + i * 0.005, z, dt: 1 / 60, nearTunnel: true });
      s = r.state; fired = r.escape;
    }
    assert.ok(fired, `${t.id} creep escapes`);
    s = { t: 0, x, z };
    for (let i = 0; i < 120; i++) {
      const r = stepStuckDetector(s, {
        inputMag: 1, x: x + i * 0.2, z, dt: 1 / 60, nearTunnel: true });
      s = r.state; assert.ok(!r.escape, 'walking never escapes');
    }
  }
  assert.equal(tunnelNearShell(0, -478.3, 148), false, 'plaza not near');
  assert.equal(tunnelEscapePoint(0, -478.3, 148), null, 'plaza no escape');
});

test('bike: capture entering both mouths, both tunnels; exits refused', () => {
  for (const t of TUNNELS) {
    const o = t.origin;
    const startIn = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, 1]);
    assert.ok(startIn && tunnelCaptureAllowed(startIn), `${t.id} start in`);
    const farIn = tunnelCapture([o[0] + 600, o[1] + 1.5, o[2] - 100], [0.3, 0, 1]);
    assert.ok(farIn && tunnelCaptureAllowed(farIn), `${t.id} far in`);
    const startOut = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, -1]);
    assert.ok(!tunnelCaptureAllowed(startOut), `${t.id} start out refused`);
    const farOut = tunnelCapture([o[0] + 600, o[1] + 1.5, o[2] - 100], [-0.3, 0, -1]);
    assert.ok(!tunnelCaptureAllowed(farOut), `${t.id} far out refused`);
  }
});
