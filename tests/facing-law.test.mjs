// tests/facing-law.test.mjs
// FACING LAW (Merlin Dec 21 2026 phone verdict: "players walking
// BACKWARDS with backpack on their CHEST; slingshot camera must
// be gone; user controls look and it PERSISTS").
//
// Root causes pinned here so they cannot return:
//  · Luke's yaw-0 model exception (measured Dec 22: his GLB
//    natives +X like the whole roster — the exception faced him
//    at the camera, backpack on chest).
//  · Peer hosts at bare heading (handle faces +Z, movement -Z:
//    every peer walked backwards).
//  · Gait lean applied with the wrong sign (leaned back toward
//    the backpack while running forward).
//  · Slingshot camera: position chord-lerp through the player
//    on fast drags + stale-yaw swing after elevator/dismount
//    transitions. Look is user-owned, persistent, seeded at
//    transitions, never recentered on foot.
// Run: node --test tests/facing-law.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  NATIVE_FACE, HANDLE_FACE_LOCAL, MEASURED_NATIVE_FACE,
  UNMEASURED_FACING_IDS, FACING_EXCEPTIONS, nativeFaceFor,
  modelYawOffset, peerHostYaw, faceVector, backVector,
  headingLocalToWorld, BACKPACK_LOCAL, backpackOnBack,
  gaitLeanRotationX, facingForMove,
} from '../lib/world/facing-law.js';
import {
  createCameraState, dragCamera, dampCamera, seedCameraLook,
  cameraPose, PLAYER_OPACITY_THIRD, PLAYER_OPACITY_ADS,
} from '../lib/world/camera-law.js';
import { CHARACTERS } from '../lib/characters/roster.js';

const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
// Rotate a local {x,z} by yaw the three.js rotation.y way.
const rotY = (v, yaw) => ({
  x: v.x * Math.cos(yaw) + v.z * Math.sin(yaw),
  z: -v.x * Math.sin(yaw) + v.z * Math.cos(yaw),
});

describe('measured facing table: no variance, no exceptions', () => {
  it('every roster character takes model yaw π inside the heading group', () => {
    for (const c of CHARACTERS) {
      assert.equal(modelYawOffset(c.id), Math.PI, c.id);
      assert.equal(nativeFaceFor(c.id), NATIVE_FACE, c.id);
    }
  });
  it('Luke specifically: measured +X, yaw π (the backwards-walk regression)', () => {
    assert.equal(MEASURED_NATIVE_FACE['q014-luke-skywalker'], '+x');
    assert.equal(modelYawOffset('q014-luke-skywalker'), Math.PI);
  });
  it('Neo (tower default) measured +X; exceptions table is empty', () => {
    assert.equal(MEASURED_NATIVE_FACE['q020-neo'], '+x');
    assert.deepEqual({ ...FACING_EXCEPTIONS }, {});
  });
  it('unmeasured ids are named and still take the pipeline default', () => {
    for (const id of UNMEASURED_FACING_IDS) {
      assert.equal(MEASURED_NATIVE_FACE[id], undefined, id);
      assert.equal(modelYawOffset(id), Math.PI, id);
    }
  });
  it('unknown / null character defaults to π, never backwards', () => {
    assert.equal(modelYawOffset(null), Math.PI);
    assert.equal(modelYawOffset(undefined), Math.PI);
    assert.equal(modelYawOffset('not-a-character'), Math.PI);
  });
});

describe('model forward == heading direction, always', () => {
  it('handle +Z face, yawed by heading + offset, lands on the heading forward', () => {
    for (const heading of [0, 0.7, -1.3, Math.PI, 2.9, -3.1]) {
      for (const id of ['q020-neo', 'q014-luke-skywalker', 'q033-hulk', null]) {
        const face = rotY(HANDLE_FACE_LOCAL, heading + modelYawOffset(id));
        const want = faceVector(heading);
        assert.ok(approx(face.x, want.x) && approx(face.z, want.z),
          `heading ${heading} id ${id}: face (${face.x},${face.z}) != (${want.x},${want.z})`);
      }
    }
  });
  it('peer host yaw puts the peer face on its broadcast heading', () => {
    for (const heading of [0, 1.1, -2.2, Math.PI]) {
      const face = rotY(HANDLE_FACE_LOCAL, peerHostYaw(heading, 'q020-neo'));
      const want = faceVector(heading);
      assert.ok(approx(face.x, want.x) && approx(face.z, want.z), `heading ${heading}`);
    }
    // Bare heading (the old peer code) faces exactly backwards.
    const old = rotY(HANDLE_FACE_LOCAL, 0);
    assert.ok(old.z > 0 && faceVector(0).z < 0);
  });
  it('turn-run: face == velocity direction for every stick angle', () => {
    for (const cameraYaw of [0, 0.9, -2.4]) {
      for (const joy of [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -0.7, y: -0.7 }, { x: 0.5, y: 0.8 }]) {
        const r = facingForMove({ cameraYaw, joy, backMode: 'turn-run' });
        const f = faceVector(r.faceYaw);
        const sp = Math.hypot(r.vx, r.vz);
        assert.ok(approx(r.vx / sp, f.x, 1e-9) && approx(r.vz / sp, f.z, 1e-9),
          `cam ${cameraYaw} joy ${JSON.stringify(joy)}`);
        assert.equal(r.mode, 'turn-run');
      }
    }
  });
  it('turn-run stick down turns 180 and runs — never walks backwards', () => {
    const r = facingForMove({ cameraYaw: 0, joy: { x: 0, y: -1 }, backMode: 'turn-run' });
    assert.ok(approx(Math.abs(r.faceYaw), Math.PI));
    assert.ok(r.vz > 0); // runs toward +Z, face first
  });
  it('backpedal (user setting): face camera-forward, velocity retreats, slower', () => {
    const r = facingForMove({ cameraYaw: 0.4, joy: { x: 0, y: -1 }, backMode: 'backpedal' });
    assert.equal(r.mode, 'backpedal');
    assert.equal(r.faceYaw, 0.4);
    const f = faceVector(0.4);
    assert.ok(r.vx * f.x + r.vz * f.z < 0, 'retreats opposite the face');
    const run = facingForMove({ cameraYaw: 0.4, joy: { x: 0, y: -1 }, backMode: 'turn-run' });
    assert.ok(Math.hypot(r.vx, r.vz) < Math.hypot(run.vx, run.vz));
  });
  it('ADS: face camera-forward while strafing', () => {
    const r = facingForMove({ cameraYaw: -0.8, joy: { x: 1, y: 0 }, aiming: true });
    assert.equal(r.mode, 'ads');
    assert.equal(r.faceYaw, -0.8);
  });
});

describe('backpack on the BACK, never the chest', () => {
  it('BACKPACK_LOCAL is +Z in heading space (opposite the -Z face)', () => {
    assert.ok(BACKPACK_LOCAL.z > 0);
    assert.equal(BACKPACK_LOCAL.x, 0);
  });
  it('backpack offset is behind the face at every heading', () => {
    for (let i = 0; i < 16; i++) {
      const heading = (i / 16) * Math.PI * 2 - Math.PI;
      assert.ok(backpackOnBack(heading), `heading ${heading}`);
      const off = headingLocalToWorld(heading, BACKPACK_LOCAL);
      const back = backVector(heading);
      assert.ok(off.x * back.x + off.z * back.z > 0, 'toward the camera behind');
    }
  });
  it('backpack stays on the back in backpedal and ADS facing', () => {
    for (const opts of [
      { cameraYaw: 1.2, joy: { x: 0, y: -1 }, backMode: 'backpedal' },
      { cameraYaw: 1.2, joy: { x: 1, y: 0 }, aiming: true },
    ]) {
      const r = facingForMove(opts);
      assert.ok(backpackOnBack(r.faceYaw));
    }
  });
  it('gait lean tips the top toward the forward, not the backpack', () => {
    // rotation.x = gaitLeanRotationX(lean); body top (0,1,0)
    // tips to z = sin(rotation.x). Forward is -Z, so z < 0.
    assert.ok(Math.sin(gaitLeanRotationX(0.3)) < 0, 'sprint lean is forward');
    assert.ok(Math.sin(gaitLeanRotationX(-0.16)) > 0, 'rising lean-back is back');
    assert.equal(gaitLeanRotationX(0), 0);
  });
});

describe('slingshot camera is gone: look persists, transitions seed', () => {
  it('drag sets the look and release never recenters (100 idle frames)', () => {
    let target = createCameraState();
    target = dragCamera(target, 220, -60, 400);
    let current = createCameraState();
    for (let i = 0; i < 100; i++) current = dampCamera(current, target, 1 / 60);
    assert.ok(approx(current.yaw, target.yaw, 1e-6));
    assert.ok(approx(current.pitch, target.pitch, 1e-6));
    assert.ok(Math.abs(target.yaw) > 1, 'the drag actually turned the look');
  });
  it('seedCameraLook continues from the transition view, keeps view mode', () => {
    const before = { yaw: 2.8, pitch: 0.5, viewMode: 'first' };
    const seeded = seedCameraLook(before, -0.4, 0);
    assert.equal(seeded.yaw, -0.4);
    assert.equal(seeded.pitch, 0);
    assert.equal(seeded.viewMode, 'first');
    // Damping from the seed goes nowhere — no swing.
    let cur = seeded;
    for (let i = 0; i < 60; i++) cur = dampCamera(cur, seeded, 1 / 60);
    assert.ok(approx(cur.yaw, -0.4, 1e-9));
  });
  it('tower source: no Luke exception, peers use peerHostYaw, transitions seed', () => {
    const engine = readFileSync(
      new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
    assert.doesNotMatch(engine, /q014-luke-skywalker' \? 0/);
    assert.match(engine, /modelYawOffset\(walkerCharacterId\)/);
    assert.match(engine, /peerHostYaw\(p\.mesh\.rotation\.y, p\.charId\)/);
    assert.match(engine, /position=\{\[BACKPACK_LOCAL\.x, BACKPACK_LOCAL\.y, BACKPACK_LOCAL\.z\]\}/);
    assert.match(engine, /gaitLeanRotationX\(pose\.lean\)/);
    // Elevator arrival + dismount + push-out all seed the look.
    assert.ok((engine.match(/seedCameraLook\(/g) || []).length >= 6,
      'seedCameraLook wired at every transition');
    // On-foot camera rides the orbit pose — no position chord-lerp.
    assert.doesNotMatch(engine, /camera\.position\.lerp\(targetCamPos, 1 - Math\.exp\(-14/);
  });
});

describe('semi-transparent body, opaque backpack (existing law, verified)', () => {
  const player = { x: 0, y: 1.6, z: 0 };
  it('third person: body 0.55, backpack visible', () => {
    const pose = cameraPose(player, createCameraState());
    assert.equal(pose.playerOpacity, PLAYER_OPACITY_THIRD);
    assert.equal(pose.backpackVisible, true);
    assert.equal(pose.bodyVisible, true);
  });
  it('ADS: body fainter, backpack still visible', () => {
    const pose = cameraPose(player, createCameraState(), { adsBlend: 1 });
    assert.equal(pose.playerOpacity, PLAYER_OPACITY_ADS);
    assert.equal(pose.backpackVisible, true);
  });
  it('first person: body and backpack hidden', () => {
    const pose = cameraPose(player, createCameraState({ viewMode: 'first' }));
    assert.equal(pose.playerOpacity, 0);
    assert.equal(pose.backpackVisible, false);
    assert.equal(pose.bodyVisible, false);
  });
  it('tower opacity pass excludes the backpack group', () => {
    const engine = readFileSync(
      new URL('../app/skyscraper/components/NexusEngine.jsx', import.meta.url), 'utf8');
    assert.match(engine, /applyOpacity\(selfModelGroupRef\.current\)/);
    assert.doesNotMatch(engine, /applyOpacity\(backpackGroupRef/);
    assert.match(engine, /backpackGroupRef\.current\.visible = pose\.backpackVisible/);
  });
});
