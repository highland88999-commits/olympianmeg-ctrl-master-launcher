// tests/soccer-actions.test.mjs — Soccer Round: shoot direction (H1 + H2),
// PASS, CROSS, SLIDE. Regression for Merlin's phone verdict: shots went the
// wrong way (camera, not aim — the engine aim is pinned here), and PASS /
// CROSS / SLIDE did not exist at all. Deterministic rng (() => 0.5).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSoccer, stepSoccer, kickoff, attackGoalZ } from '../lib/sports/soccer.js';

const STEP = 0.016;
const rng = () => 0.5;
const idle = { mx: 0, mz: 0, act: false };

function withBall(s, playerId, x, z) {
  const p = s.players.find((q) => q.id === playerId);
  p.x = x; p.z = z;
  s.ball.holder = playerId; s.ball.x = x; s.ball.z = z; s.ball.vx = 0; s.ball.vz = 0;
  return p;
}

describe('shoot: toward the goal being attacked, in both halves', () => {
  it('H1 blue shoots toward -34 (the goal blue attacks)', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    assert.equal(attackGoalZ(s, 'blue'), -34);
    const you = withBall(s, 'blue-f1', 0, 10);
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: true }, rng);
    assert.equal(s.ball.holder, null, 'shot should release the ball');
    assert.ok(s.ball.vz < -20, `H1 shot vz should be < -20, got ${s.ball.vz}`);
    assert.ok(Math.abs(s.ball.vx) < 2, `H1 shot should be straight, vx ${s.ball.vx}`);
    // kickU is set to 1 by the shot, then decays in the same step
    // (1 - dt/0.45 = 0.964) — the swing is on, just already decaying.
    assert.ok(you.kickU > 0.9, `kick swing should trigger, got kickU ${you.kickU}`);
    assert.ok(s.events.some((e) => e.type === 'shot'), 'shot event missing');
  });
  it('H2 blue shoots toward +34 after the ends swap', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    // Half-time flip, as the engine does it when the clock runs out.
    s.sides = { blue: -1, red: 1 };
    s.half = 2;
    assert.equal(attackGoalZ(s, 'blue'), 34);
    const you = withBall(s, 'blue-f1', 0, -10);
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: true }, rng);
    assert.equal(s.ball.holder, null);
    assert.ok(s.ball.vz > 20, `H2 shot vz should be > 20, got ${s.ball.vz}`);
    assert.ok(Math.abs(s.ball.vx) < 2, `H2 shot should be straight, vx ${s.ball.vx}`);
    assert.ok(you.kickU > 0.9, `kick swing should trigger, got kickU ${you.kickU}`);
  });
});

describe('PASS: short pass to the best teammate ahead', () => {
  it('sends the ball to the teammate in the facing direction', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    const you = withBall(s, 'blue-f1', 0, 0);
    you.dirX = 0; you.dirZ = -1; // facing north, toward the attack goal
    const m1 = s.players.find((p) => p.id === 'blue-m1');
    m1.x = 0; m1.z = -12; // straight ahead, 12 m
    const f2 = s.players.find((p) => p.id === 'blue-f2');
    f2.x = 10; f2.z = 5; // behind/side — must NOT be picked
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: false, pass: true }, rng);
    assert.equal(s.ball.holder, null, 'pass should release the ball');
    assert.equal(s.lastPass && s.lastPass.to, 'blue-m1',
      `pass should target blue-m1, got ${s.lastPass && s.lastPass.to}`);
    assert.ok(s.events.some((e) => e.type === 'pass'), 'pass event missing');
    assert.ok(s.ball.vz < -14, `pass should travel north, vz ${s.ball.vz}`);
    assert.ok(Math.abs(s.ball.vx) < 3, `pass should be straight, vx ${s.ball.vx}`);
    assert.ok(Math.hypot(s.ball.vx, s.ball.vz) > 14, 'pass should travel at ~16 m/s');
  });
});

describe('CROSS: into the box toward the far post', () => {
  it('sends the ball across the box from the wing', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    // Wide on the left wing, attacking -34; nobody in the box, so the
    // far post (+6) is the target.
    withBall(s, 'blue-f1', -18, -20);
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: false, cross: true }, rng);
    assert.equal(s.ball.holder, null, 'cross should release the ball');
    assert.ok(s.events.some((e) => e.type === 'cross'), 'cross event missing');
    assert.ok(s.ball.vx > 15, `cross should travel toward the far post (+x), vx ${s.ball.vx}`);
    assert.ok(s.ball.vz < 0, `cross should travel toward the goal, vz ${s.ball.vz}`);
    assert.ok(Math.hypot(s.ball.vx, s.ball.vz) > 20, 'cross should travel at ~24 m/s');
  });
});

describe('SLIDE: lunge toward the ball, then a recovery that blocks spam', () => {
  it('lunges at 16 m/s, wins a loose ball, and cannot be re-triggered during recovery', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    const you = s.players.find((p) => p.id === 'blue-f1');
    you.x = 0; you.z = 0;
    s.ball.holder = null; s.ball.x = 2; s.ball.z = 0; s.ball.vx = 0; s.ball.vz = 0;
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: false, slide: true }, rng);
    assert.ok(Math.abs(you.slideT - 0.35) < 1e-9, `slide should start at 0.35 s, got ${you.slideT}`);
    assert.ok(you.slideCd > 1.1, `recovery should start at 1.2 s, got ${you.slideCd}`);
    assert.ok(Math.abs(you.slideX - 1) < 1e-9 && Math.abs(you.slideZ) < 1e-9,
      `lunge should aim at the ball (+x), got (${you.slideX}, ${you.slideZ})`);
    assert.ok(s.events.some((e) => e.type === 'slide'), 'slide event missing');
    // Second slide input during the lunge/recovery: must NOT reset the timer.
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: false, slide: true }, rng);
    assert.ok(you.slideT < 0.35 && you.slideT > 0.3,
      `second slide must not re-trigger; slideT ${you.slideT} should keep decaying from 0.35`);
    assert.ok(you.slideCd < 1.2 && you.slideCd > 1.0, `recovery should keep counting down, got ${you.slideCd}`);
    // The lunge carries the player onto the ball within a few steps.
    let won = false;
    for (let i = 0; i < 10; i++) {
      stepSoccer(s, STEP, idle, rng);
      if (s.ball.holder === 'blue-f1') { won = true; break; }
    }
    assert.ok(won, 'slide lunge never reached the ball to win it');
  });
  it('cannot slide while carrying the ball', () => {
    const s = createSoccer();
    kickoff(s, 'blue');
    const you = withBall(s, 'blue-f1', 0, 0);
    stepSoccer(s, STEP, { mx: 0, mz: 0, act: false, slide: true }, rng);
    assert.equal(you.slideT, 0, 'slide must not start while holding the ball');
    assert.equal(s.ball.holder, 'blue-f1', 'ball should stay with the carrier');
  });
});
