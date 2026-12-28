// Dec 28 2026 footage: tunnel under the city still blocked
// Merlin + error glitch. Roots: (1) walk ground max(band,deck)
// yanked him off the underworld deck to city level at y=-500,
// left him on air at the mouth, snapped surface deck to cloud
// level at y=-200; (2) bike capture was entry-direction only,
// far-mouth entry never captured; (3) city floor / underworld
// ceiling sheets sliced across the tube interior (no holes).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TUNNELS, tunnelPoint, tunnelLength, tunnelCapture,
  tunnelCaptureAllowed, tunnelStep, tunnelSheetHoles, pointInPolygon,
} from '../lib/skyscraper/tunnel.js';
import { walkGroundY, rampGroundYAt } from '../lib/skyscraper/ramp.js';

// Walk the deck centreline XZ at 9 m/s arc speed, y by the
// engine law (dt 1/60, rate 30 on deck / 10 else, snap > 40).
function walkTunnel(t, dir) {
  let u = dir > 0 ? 0 : 1;
  let y = t.origin[1] + 1.7;
  let maxStep = 0, snaps = 0, prevY = y, maxDeckErr = 0;
  for (let i = 0; i < 60 * 600 && u >= 0 && u <= 1; i++) {
    const p = tunnelPoint(u);
    const x = t.origin[0] + p[0], z = t.origin[2] + p[2];
    const g = walkGroundY(x, y, z, false);
    if (Math.abs(y - g.targetY) > 40) { snaps++; y = g.targetY; }
    else y += (g.targetY - y) * (1 - Math.exp(-(g.onDeck ? 30 : 10) / 60));
    maxStep = Math.max(maxStep, Math.abs(y - prevY)); prevY = y;
    if (u > 0.05 && u < 0.95) {
      maxDeckErr = Math.max(maxDeckErr, Math.abs(y - (t.origin[1] + p[1] - 0.6 + 1.6)));
    }
    u += dir * (9 / 60) / tunnelLength();
  }
  return { u, y, maxStep, snaps, maxDeckErr };
}

test('walk: both tunnels, both directions, deck is ground up and down', () => {
  for (const t of TUNNELS) {
    for (const dir of [1, -1]) {
      const r = walkTunnel(t, dir);
      assert.ok(dir > 0 ? r.u > 1 : r.u < 0, `${t.id} dir ${dir} completes u=${r.u}`);
      assert.equal(r.snaps, 0, `${t.id} dir ${dir} no teleport snaps`);
      assert.ok(r.maxStep < 1.5, `${t.id} dir ${dir} maxStep ${r.maxStep}`);
      assert.ok(r.maxDeckErr < 2.5, `${t.id} dir ${dir} stays on deck err ${r.maxDeckErr}`);
      // Exits at the tunnel's own level, never city/cloud air.
      assert.ok(Math.abs(r.y - (t.origin[1] + 1.7)) < 3,
        `${t.id} dir ${dir} exit y ${r.y} vs origin ${t.origin[1]}`);
    }
  }
});

test('walk: city walker over underworld funnel is not yanked down', () => {
  const o = TUNNELS[1].origin;
  assert.equal(rampGroundYAt(o[0], -478.3, o[2] - 20), null);
  assert.equal(walkGroundY(o[0], -478.3, o[2] - 20, false).targetY, -478.3);
  // Underworld walker at the same XZ is on the ramp.
  assert.ok(rampGroundYAt(o[0], -548.3, o[2] - 20) != null);
});

test('bike: capture allowed entering from either mouth, refused only exiting', () => {
  for (const t of TUNNELS) {
    const o = t.origin;
    const end = [o[0] + 600, o[1] + 1.5, o[2] - 100];
    const inStart = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, 1]);
    assert.ok(tunnelCaptureAllowed(inStart), `${t.id} start entry`);
    const inEnd = tunnelCapture(end, [0.3, 0, 1]); // heading back along tube
    assert.equal(inEnd.direction, -1);
    assert.ok(tunnelCaptureAllowed(inEnd), `${t.id} far-mouth entry`);
    const outStart = tunnelCapture([o[0], o[1] + 1.5, o[2] - 20], [0, 0, -1]);
    assert.ok(!tunnelCaptureAllowed(outStart), `${t.id} backing out refused`);
    const outEnd = tunnelCapture(end, [-0.3, 0, -1]);
    assert.ok(!tunnelCaptureAllowed(outEnd), `${t.id} riding out refused`);
  }
});

test('bike: reverse ride cruises the whole tube and exits start', () => {
  let s = { u: 1, speed: -12, direction: -1 };
  for (let i = 0; i < 60 * 300 && !s.exit; i++) {
    s = tunnelStep(s, 1 / 60, -0.6);
    assert.ok(s.speed <= -16, `reverse cruise floor, speed ${s.speed} u ${s.u}`);
  }
  assert.equal(s.exit, 'start');
  let f = { u: 0, speed: 12, direction: 1 };
  for (let i = 0; i < 60 * 300 && !f.exit; i++) f = tunnelStep(f, 1 / 60, 0.6);
  assert.equal(f.exit, 'end');
});

test('sheets: openings where tubes pierce city floor, plaza intact', () => {
  const holes = tunnelSheetHoles(-480);
  assert.ok(holes.length >= 4, `holes ${holes.length}`);
  const inHole = (x, z) => holes.some((h) => pointInPolygon(x, z, h));
  assert.ok(inHole(300, -190), 'surface mouth opening');
  assert.ok(inHole(-231, 597), 'underworld crossing 1 opening');
  assert.ok(inHole(310, 303), 'underworld crossing 2 opening');
  assert.ok(!inHole(0, 148), 'plaza spawn solid');
  assert.ok(!inHole(0, 0), 'tower base solid');
  assert.ok(!inHole(1000, 1000), 'far floor solid');
});
