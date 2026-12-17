import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGame, stepGame, forwardOf, BROOM_HITS_TO_DESTROY, STUN_TIME } from '../app/quidditch/engine.js';
import { QUIDDITCH_WRAPS } from '../lib/quidditch/wraps.js';
import { COASTER_LAPS_PER_RIDE, coasterLapState, coasterSpeedKmh, COASTER_WRAPS } from '../lib/coney-island/coaster.js';

// True joystick: yaw +1 (stick right) turns nose toward screen-right.
// Screen-right of forward f (chase cam) is (-cos yaw, sin yaw) in xz.
{
  const g = createGame(7); g.phase = 'playing'; g.player.yaw = 0; g.player.pitch = 0;
  const before = forwardOf(g.player.yaw, 0);
  for (let i = 0; i < 30; i++) stepGame(g, 1 / 60, { yaw: 1, pitch: 0 });
  const after = forwardOf(g.player.yaw, 0);
  const screenRight = { x: -Math.cos(0), z: Math.sin(0) };
  assert.ok(after.x * screenRight.x + after.z * screenRight.z > before.x * screenRight.x + before.z * screenRight.z, 'right turns right');
  const g2 = createGame(7); g2.phase = 'playing'; g2.player.pitch = 0;
  for (let i = 0; i < 30; i++) stepGame(g2, 1 / 60, { yaw: 0, pitch: 1 });
  assert.ok(g2.player.pitch > 0, 'up climbs');
}
// Bludger: knock to ground 3 s; 4 hits (flagged pick) destroys broom = lose.
assert.equal(STUN_TIME, 3);
assert.equal(BROOM_HITS_TO_DESTROY, 4);
{
  const g = createGame(11); g.phase = 'playing';
  g.player.pos = { x: 0, y: 30, z: 0 }; g.player.stunT = 3;
  for (let i = 0; i < 90; i++) stepGame(g, 1 / 60, {});
  assert.ok(g.player.pos.y < 8, `grounded, y=${g.player.pos.y}`);
  const g2 = createGame(11); g2.phase = 'playing';
  g2.player.bludgerHits = 3; g2.player.stunT = 0;
  g2.bludgers[0].state = 'homing'; g2.bludgers[0].pos = { ...g2.player.pos };
  stepGame(g2, 1 / 60, {});
  assert.equal(g2.phase, 'lost'); assert.equal(g2.loseReason, 'broom-destroyed');
}
assert.equal(QUIDDITCH_WRAPS.length, 14);
// Coaster 3 laps.
assert.equal(COASTER_LAPS_PER_RIDE, 3);
assert.deepEqual(coasterLapState(0), { lap: 1, finished: false });
assert.deepEqual(coasterLapState(2.4), { lap: 3, finished: false });
assert.deepEqual(coasterLapState(3), { lap: 3, finished: true });
assert.ok(coasterSpeedKmh(0.05) > 0);
assert.equal(COASTER_WRAPS.length, 8);
const coney = readFileSync(new URL('../app/coney-island/page.jsx', import.meta.url), 'utf8');
assert.match(coney, /LAP \{coasterHud\.lap\}/);
assert.match(coney, /tabular-nums/);
assert.match(coney, /Seat view/);
const q3d = readFileSync(new URL('../app/quidditch/quidditch3d.js', import.meta.url), 'utf8');
assert.doesNotMatch(q3d, /0x35d0ff/); // blue capsule gone
assert.match(q3d, /makeRider/);
console.log('quidditch-coaster-round: all pass');
