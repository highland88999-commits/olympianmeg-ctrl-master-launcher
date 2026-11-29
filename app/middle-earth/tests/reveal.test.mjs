import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createReveal, revealStep, revealPose, chestEyeTarget,
  REVEAL_RISE_S, REVEAL_ROTATE_S, REVEAL_FLOW_S, REVEAL_TOTAL_S, REVEAL_NEAR_M,
} from '../reveal.js';

const FROM = { x: 0, y: 0.35, z: 0 };
const EYE = { x: 0.5, y: 1.6, z: 0.5 };
const WALKER = { x: 1, y: 1.6, z: 1 };

test('stages run idle -> rising -> rotating -> flowing -> done, in order', () => {
  let s = createReveal();
  assert.equal(s.stage, 'idle');
  let r = revealStep(s, 0.1, { near: true });
  assert.equal(r.state.stage, 'rising');
  assert.equal(r.done, false);
  r = revealStep(r.state, REVEAL_RISE_S, { near: true });
  assert.equal(r.state.stage, 'rotating');
  r = revealStep(r.state, REVEAL_ROTATE_S, { near: true });
  assert.equal(r.state.stage, 'flowing');
  r = revealStep(r.state, REVEAL_FLOW_S, { near: true });
  assert.equal(r.state.stage, 'done');
  assert.equal(r.done, true);
  // done is sticky
  r = revealStep(r.state, 5, { near: true });
  assert.equal(r.done, true);
});

test('total time is the sum of the three stages', () => {
  assert.equal(REVEAL_TOTAL_S, REVEAL_RISE_S + REVEAL_ROTATE_S + REVEAL_FLOW_S);
  assert.ok(REVEAL_TOTAL_S >= 4 && REVEAL_TOTAL_S <= 6, 'unhurried, about five seconds');
});

test('the rotation is exactly one full turn, during the rotating stage only', () => {
  const rising = revealPose({ stage: 'rising', t: REVEAL_RISE_S }, FROM, EYE, WALKER);
  assert.equal(rising.rotY, 0);
  const mid = revealPose({ stage: 'rotating', t: REVEAL_ROTATE_S / 2 }, FROM, EYE, WALKER);
  assert.ok(Math.abs(mid.rotY - Math.PI) < 1e-9, 'halfway through the spin is half a turn');
  const end = revealPose({ stage: 'rotating', t: REVEAL_ROTATE_S }, FROM, EYE, WALKER);
  assert.ok(Math.abs(end.rotY - Math.PI * 2) < 1e-9, 'the spin ends at exactly one full turn');
  const flowing = revealPose({ stage: 'flowing', t: 0 }, FROM, EYE, WALKER);
  assert.ok(Math.abs(flowing.rotY - Math.PI * 2) < 1e-9, 'the flow keeps the finished turn, never a second');
});

test('the ring rises from the chest to eye level, then flows to the walker', () => {
  const start = revealPose({ stage: 'rising', t: 0 }, FROM, EYE, WALKER);
  assert.deepEqual(start.pos, FROM);
  const top = revealPose({ stage: 'rising', t: REVEAL_RISE_S }, FROM, EYE, WALKER);
  assert.ok(Math.abs(top.pos.y - EYE.y) < 1e-9, 'the rise ends at eye level');
  const spun = revealPose({ stage: 'rotating', t: 0.5 }, FROM, EYE, WALKER);
  assert.deepEqual(spun.pos, EYE, 'the ring holds at eye level while it spins');
  const gone = revealPose({ stage: 'flowing', t: REVEAL_FLOW_S }, FROM, EYE, WALKER);
  assert.deepEqual(gone.pos, WALKER, 'the flow ends at the walker');
  assert.ok(gone.scale < 0.1, 'the ring shrinks into the backpack');
});

test('the glow is on during the rotation and fades as it flows away', () => {
  const rising = revealPose({ stage: 'rising', t: 0 }, FROM, EYE, WALKER);
  assert.equal(rising.glow, 1);
  const spinning = revealPose({ stage: 'rotating', t: REVEAL_ROTATE_S / 2 }, FROM, EYE, WALKER);
  assert.ok(spinning.glow > 2, 'the glow peaks mid-spin');
  const flowing = revealPose({ stage: 'flowing', t: REVEAL_FLOW_S }, FROM, EYE, WALKER);
  assert.ok(flowing.glow < 0.5, 'the glow fades as the ring flies in');
});

test('walking away fast-forwards the reveal to done — the claim still lands', () => {
  let s = createReveal();
  let r = revealStep(s, 0.1, { near: true });
  assert.equal(r.state.stage, 'rising');
  r = revealStep(r.state, 0.1, { near: false });
  assert.equal(r.state.stage, 'done');
  assert.equal(r.done, true);
});

test('the eye target sits halfway to the chest, at the walker eye height', () => {
  const eye = chestEyeTarget({ x: 0, z: 0 }, { x: 4, z: 0 }, 1.6);
  assert.deepEqual(eye, { x: 2, y: 1.6, z: 0 });
});

test('the near radius is a few metres — the reveal only runs beside the chest', () => {
  assert.ok(REVEAL_NEAR_M >= 5 && REVEAL_NEAR_M <= 15);
});
