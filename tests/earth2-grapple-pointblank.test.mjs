// tests/earth2-grapple-pointblank.test.mjs
// POINT-BLANK ATTACH (Dec 8, 2026): the hook is born at the
// gun's muzzle, ~1.20 m in front of the eye, and every attach
// check in the flying hook's step only looks forward — so a
// wall closer than the muzzle is already behind the hook when
// it spawns, flies the full 200 m, and reports "Too far". The
// fix attaches at once instead of throwing when the tapped
// point is nearer than the muzzle.
//
// Run: node --test tests/earth2-grapple-pointblank.test.mjs   (from the repo root)

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  GRAPPLE_RANGE_M,
  grappleIsPointBlank,
} from '../lib/earth2/grapple.js';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..');
const scene = readFileSync(join(repo, 'components', 'earth2', 'Earth2World.jsx'), 'utf8');
const law = readFileSync(join(repo, 'lib', 'earth2', 'grapple.js'), 'utf8');

// The measured eye-to-muzzle distance, from the gun viewmodel
// transform rebuilt in code (gunMount 0.32/-0.26/-0.55, pitch
// -90° + 0.12, roll 0.1, scale 0.35, muzzle at local
// (0, 1.75, 0)): forward 1.1551 m, right 0.2589 m, down
// 0.1870 m, full distance 1.1984 m. The scene measures it at
// runtime from gunMuzzleWorldPos(); this constant is only the
// test's stand-in for that measured value.
const MUZZLE_M = 1.1984;

describe('grappleIsPointBlank — the tapped point nearer than the muzzle', () => {
  it('a wall at 0.5 m is point-blank: attach at once', () => {
    assert.equal(grappleIsPointBlank(0.5, MUZZLE_M), true);
  });

  it('a wall at 1.0 m is point-blank: attach at once', () => {
    assert.equal(grappleIsPointBlank(1.0, MUZZLE_M), true);
  });

  it('a target just inside the muzzle (1.19 m) is point-blank', () => {
    assert.equal(grappleIsPointBlank(1.19, MUZZLE_M), true);
  });

  it('a target exactly at the muzzle throws normally — the flight arrival check catches it on step one', () => {
    assert.equal(grappleIsPointBlank(MUZZLE_M, MUZZLE_M), false);
  });

  it('a target just past the muzzle (1.21 m) throws normally', () => {
    assert.equal(grappleIsPointBlank(1.21, MUZZLE_M), false);
  });

  it('a target at 5 m throws normally', () => {
    assert.equal(grappleIsPointBlank(5, MUZZLE_M), false);
  });

  it('a target at 20 m throws normally', () => {
    assert.equal(grappleIsPointBlank(20, MUZZLE_M), false);
  });

  it('a non-finite distance never counts as point-blank', () => {
    assert.equal(grappleIsPointBlank(NaN, MUZZLE_M), false);
    assert.equal(grappleIsPointBlank(0.5, NaN), false);
    assert.equal(grappleIsPointBlank(Infinity, MUZZLE_M), false);
  });
});

describe('point-blank attach — the scene wiring', () => {
  it('startGrappleThrow checks the point-blank rule and returns attached', () => {
    assert.ok(scene.includes('grappleIsPointBlank(eyeToTarget, eyeToMuzzle)'),
      'the throw must call the point-blank decision');
    assert.ok(scene.includes("return 'attached';"),
      'the point-blank path must return attached, not thrown');
    assert.ok(scene.includes('attachGrapple(target.x, target.y, target.z);'),
      'the point-blank path must attach at the tapped point');
  });

  it('the point-blank path shows the rope and sets the cooldown, like a throw', () => {
    const block = scene.slice(scene.indexOf('POINT-BLANK ATTACH'));
    assert.ok(block.includes('showGrappleRope();'),
      'the rope must exist for the pull that follows the attach');
    assert.ok(block.includes('grapple.cooldownUntil = now + GRAPPLE_COOLDOWN_MS;'),
      'the throw happened, so the cooldown must run');
  });

  it('the point-blank check measures the muzzle at runtime, never a guessed constant', () => {
    assert.ok(scene.includes('const muzzlePos = gunMuzzleWorldPos();'),
      'the muzzle must come from gunMuzzleWorldPos()');
    assert.ok(scene.includes('camera.getWorldPosition(eye);'),
      'the eye must come from the camera, the same origin the tap ray uses');
    assert.ok(scene.includes('eye.distanceTo(muzzlePos)'),
      'the muzzle distance must be measured from the live positions');
  });

  it('fireGrappleAtTap disarms and cools the gun on an attach, like a throw', () => {
    assert.ok(scene.includes("if (status === 'thrown' || status === 'attached') {"),
      'an attach must disarm the gun and start the cooldown, exactly like a throw');
  });

  it('the point-blank path runs after the release/cooldown/availability guards', () => {
    const throwAt = scene.indexOf('function startGrappleThrow');
    const blankAt = scene.indexOf('POINT-BLANK ATTACH', throwAt);
    const releaseAt = scene.indexOf("return 'released';", throwAt);
    const cooldownAt = scene.indexOf("return 'cooldown';", throwAt);
    const unavailableAt = scene.indexOf("return 'unavailable';", throwAt);
    assert.ok(blankAt > releaseAt && blankAt > cooldownAt && blankAt > unavailableAt,
      'a tap mid-pull still releases, a cooldown still blocks, driving/building still blocks — the attach only runs once a throw is allowed');
  });

  it('the range is unchanged: 200 m, no throw-law change', () => {
    assert.equal(GRAPPLE_RANGE_M, 200);
    assert.ok(!law.includes('GRAPPLE_RANGE_M = 400'),
      'the JC3 400 m reach is a separate gated round, not this fix');
  });

  it('no tap-debug readout was added — Merlin picked the fix, not the readout', () => {
    assert.ok(!scene.includes('GRAPPLE_TAP_DEBUG'),
      'the step-0 lime readout must not ride along with this fix');
    assert.ok(!scene.includes('STEP 0 DEBUG'),
      'no debug block in the scene');
  });

  it('grappleIsPointBlank is imported by the scene and exported by the law', () => {
    assert.ok(scene.includes('  grappleIsPointBlank,'),
      'the scene must import the decision from the law module');
    assert.ok(law.includes('export function grappleIsPointBlank('),
      'the law must export the decision');
  });
});
