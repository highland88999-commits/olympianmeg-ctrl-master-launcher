// tests/soccer-animation.test.mjs — Soccer Round: procedural run/kick/goalie
// poses (lib/sports/soccer-animation.js). Pure functions, node-tested.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  strideLengthForRun, advanceRunPhase, computeRunPose, goaliePoseSoccer,
} from '../lib/sports/soccer-animation.js';

describe('run pose: legs and arms oppose', () => {
  it('left/right legs swing opposite at mid-stride', () => {
    const pose = computeRunPose({ phase: Math.PI / 2, speed: 8, time: 0 });
    assert.ok(pose.bones.LeftUpLeg[2] * pose.bones.RightUpLeg[2] < 0,
      `legs should oppose, got L ${pose.bones.LeftUpLeg[2]} R ${pose.bones.RightUpLeg[2]}`);
  });
  it('left/right arms pump opposite the legs', () => {
    const pose = computeRunPose({ phase: Math.PI / 2, speed: 8, time: 0 });
    assert.ok(pose.bones.LeftArm[2] * pose.bones.RightArm[2] < 0,
      `arms should oppose, got L ${pose.bones.LeftArm[2]} R ${pose.bones.RightArm[2]}`);
  });
  it('stride grows with speed', () => {
    const slow = computeRunPose({ phase: Math.PI / 2, speed: 4, time: 0 });
    const fast = computeRunPose({ phase: Math.PI / 2, speed: 9, time: 0 });
    assert.ok(Math.abs(fast.bones.LeftUpLeg[2]) > Math.abs(slow.bones.LeftUpLeg[2]),
      `fast stride ${fast.bones.LeftUpLeg[2]} should exceed slow ${slow.bones.LeftUpLeg[2]}`);
    assert.ok(strideLengthForRun(9) > strideLengthForRun(4));
  });
  it('standing players are near-neutral (no T-pose march in place)', () => {
    const pose = computeRunPose({ phase: 0, speed: 0, time: 0 });
    // Idle is a symmetric ready stance (both legs -0.12), not a stride:
    // equal legs, small angles — nothing like the opposing ±0.4–0.7 of a run.
    assert.ok(Math.abs(pose.bones.LeftUpLeg[2] - pose.bones.RightUpLeg[2]) < 0.01,
      `idle legs should match, got L ${pose.bones.LeftUpLeg[2]} R ${pose.bones.RightUpLeg[2]}`);
    assert.ok(Math.abs(pose.bones.LeftUpLeg[2]) < 0.2);
  });
});

describe('kick pose: real leg swing', () => {
  it('mid-strike the kicking leg is forward with the knee extended', () => {
    const pose = computeRunPose({ phase: 0, speed: 0, kickU: 0.5, time: 0 });
    // Right foot kicks: upLeg z NEGATIVE = foot forward (hockey convention).
    assert.ok(pose.bones.RightUpLeg[2] < -0.2,
      `kick leg should swing forward, got ${pose.bones.RightUpLeg[2]}`);
    assert.ok(pose.bones.RightLeg[2] > 0.2,
      `knee should extend mid-strike, got ${pose.bones.RightLeg[2]}`);
  });
  it('no kick input means no kick swing', () => {
    const pose = computeRunPose({ phase: 0, speed: 0, kickU: 0, time: 0 });
    // Idle bend is -0.12; a kick swings past -0.2. No input, no swing.
    assert.ok(pose.bones.RightUpLeg[2] > -0.2,
      `kick leg should stay near idle, got ${pose.bones.RightUpLeg[2]}`);
  });
});

describe('goalie pose: dive rolls toward the ball', () => {
  it('full dive to the right rolls the spine right and drops the hips', () => {
    const pose = goaliePoseSoccer({ phase: 0, speed: 0, ballX: 0.8, saveU: 1, diveX: 0.8, time: 0 });
    assert.ok(pose.bones.Spine[0] < -0.3, `spine roll ${pose.bones.Spine[0]} should be < -0.3`);
    assert.ok(pose.hipsDrop > 0.2, `hips should drop, got ${pose.hipsDrop}`);
  });
  it('dive to the left rolls the other way', () => {
    const pose = goaliePoseSoccer({ phase: 0, speed: 0, ballX: -0.8, saveU: 1, diveX: -0.8, time: 0 });
    assert.ok(pose.bones.Spine[0] > 0.3, `spine roll ${pose.bones.Spine[0]} should be > 0.3`);
  });
  it('no save input means no dive', () => {
    const pose = goaliePoseSoccer({ phase: 0, speed: 0, ballX: 0, saveU: 0, diveX: 0, time: 0 });
    assert.ok(Math.abs(pose.bones.Spine[0]) < 0.05);
    // Ready stance crouches a little (0.10); a dive drops past 0.2.
    assert.ok(pose.hipsDrop < 0.15, `ready crouch should stay under 0.15, got ${pose.hipsDrop}`);
  });
});

describe('slide pose: hips drop', () => {
  it('sliding drops the hips and throws both legs forward', () => {
    const pose = computeRunPose({ phase: 0, speed: 8, sliding: true, time: 0 });
    assert.ok(pose.hipsDrop > 0.25, `hips should drop, got ${pose.hipsDrop}`);
    assert.ok(pose.bones.LeftUpLeg[2] < 0 && pose.bones.RightUpLeg[2] < 0,
      'both legs should swing forward in a slide');
  });
});

describe('celebration + phase', () => {
  it('celebrating raises both arms', () => {
    const pose = computeRunPose({ phase: 0, speed: 0, celebrate: true, time: 0 });
    assert.ok(pose.bones.LeftArm[0] > 0.5 && pose.bones.RightArm[0] > 0.5,
      `arms should be up, got L ${pose.bones.LeftArm[0]} R ${pose.bones.RightArm[0]}`);
  });
  it('phase advances with speed, and not at all standing still', () => {
    assert.equal(advanceRunPhase(0, 0, 0.5), 0);
    assert.ok(advanceRunPhase(0, 8, 0.5) > advanceRunPhase(0, 4, 0.5));
    assert.ok(advanceRunPhase(0, 8, 0.5) > 0);
  });
});
