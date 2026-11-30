// tests/hockey-round3.test.mjs — Hockey Round 3: players must read as
// bodies on a real phone.
//
// Regression tests for Merlin's Nov 29 ~16:49 verdict ("the players still
// don't have bodies..."): the GLB players floated 0.9 m above the ice
// (loadSportPlayer shifted +0.9 on the false "centered at origin"
// reading — the mesh node's -90° X rotation makes local Z the vertical
// axis, so the POSITION accessor's y range is the arm span, not the
// height), and the round-2 camera sat 21.3 m from the anchor, so a 1.8 m
// player read ~8% of screen height. Both are pinned here with synthetic
// geometry (no GLB file needed — the test must run in code-only trees).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { groundPlayerModel } from '../lib/sports/player-models.js';
import {
  HOCKEY_CAMERA_FOLLOW,
  HOCKEY_CAMERA_CINEMATIC,
  hockeyCameraPose,
  hockeyPlayerFrameFraction,
} from '../lib/sports/hockey-camera.js';

// A box standing on y=0, ~1 m tall — like the real GLB in scene space
// (feet at 0, head at ~0.98).
function standingBox() {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2));
  mesh.position.y = 0.5;
  g.add(mesh);
  return g;
}

// A box centered at origin — the shape the old code assumed.
function centeredBox() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2)));
  return g;
}

// A box laid out like the real GLB: long axis on local Z, under a -90°
// X node rotation (local Z -> world Y) plus the file's node translation
// y≈0.49 — feet at world y≈0, head at y≈0.98, before scaling.
function tripoLayoutBox() {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.49;
  g.add(mesh);
  return g;
}

function worldBox(group) {
  group.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(group);
}

test('groundPlayerModel: a model standing on y=0 stays on the ice', () => {
  const g = groundPlayerModel(standingBox());
  const box = worldBox(g);
  assert.ok(Math.abs(box.min.y) < 0.001, `feet at y=0, got ${box.min.y}`);
  assert.ok(Math.abs(box.max.y - 1.8) < 0.01, `head at ~1.8 m, got ${box.max.y}`);
  assert.ok(Math.abs(g.position.y) < 0.001, `no shift applied, got ${g.position.y}`);
});

test('groundPlayerModel: a model centered at origin is lifted so its feet touch the ice', () => {
  const g = groundPlayerModel(centeredBox());
  const box = worldBox(g);
  assert.ok(Math.abs(box.min.y) < 0.001, `feet at y=0, got ${box.min.y}`);
  assert.ok(Math.abs(box.max.y - 1.8) < 0.01, `head at ~1.8 m, got ${box.max.y}`);
});

test('groundPlayerModel: the real Tripo layout (long axis on local Z, -90° X node) grounds feet at y=0 — the old +0.9 shift floated it', () => {
  const g = groundPlayerModel(tripoLayoutBox());
  const box = worldBox(g);
  assert.ok(Math.abs(box.min.y) < 0.001, `feet at y=0, got ${box.min.y}`);
  assert.ok(Math.abs(box.max.y - 1.8) < 0.01, `head at ~1.8 m, got ${box.max.y}`);
  // The old code's constant would have put the feet at y=0.9.
  assert.ok(Math.abs(g.position.y) < 0.05, `no +0.9 float, position.y=${g.position.y}`);
});

test('follow rig: the anchor player fills ~19% of the frame (round 2 gave ~8%)', () => {
  const frac = hockeyPlayerFrameFraction(HOCKEY_CAMERA_FOLLOW);
  assert.ok(frac >= 0.15, `follow rig fills ${Math.round(frac * 100)}% of the frame, must be >= 15%`);
  assert.ok(frac < 0.25, `follow rig fills ${Math.round(frac * 100)}% — too tight, the puck would leave the frame`);
});

test('cinematic rig: a wide hold — the board is the subject, not the players', () => {
  const frac = hockeyPlayerFrameFraction(HOCKEY_CAMERA_CINEMATIC);
  assert.ok(frac < 0.10, `cinematic rig fills ${Math.round(frac * 100)}% — must stay a wide shot`);
  assert.ok(
    hockeyPlayerFrameFraction(HOCKEY_CAMERA_FOLLOW) > 2 * frac,
    'follow rig is more than 2x tighter than the cinematic rig',
  );
});

test('hockeyCameraPose: camera sits behind + above the anchor, looking ahead past it', () => {
  const pose = hockeyCameraPose(2, -10, HOCKEY_CAMERA_FOLLOW);
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);
  // Round 5: follow rig eased to {5.0, 7.0, 7} (verdict #3 — his own
  // player filled the middle of the screen at spawn).
  close(pose.position.x, 2); close(pose.position.y, 5.0); close(pose.position.z, -3);
  close(pose.lookAt.x, 2); close(pose.lookAt.y, 0); close(pose.lookAt.z, -17);
  assert.equal(pose.fov, 60);
  const cine = hockeyCameraPose(0, -16.8, HOCKEY_CAMERA_CINEMATIC);
  close(cine.position.x, 0); close(cine.position.y, 16.5); close(cine.position.z, -3.3);
  close(cine.lookAt.x, 0); close(cine.lookAt.y, 0); close(cine.lookAt.z, -22.8);
  assert.equal(cine.fov, 55);
});

// The Nov 3 skinned-clone defect (Hockey Round 3): a plain `scene.clone(true)`
// shares the source skeleton, whose bones live in the never-rendered source
// scene with identity matrixWorlds — the skinning (and the bbox) then comes
// out at the raw file height no matter what scale is applied. SkeletonUtils
// .clone rebinds each clone to its own bones. This fixture mimics the GLB
// layout (rotated armature, hips bone, height along local z) without the
// real GLB file, so it runs in code-only trees.
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

function riggedFigure() {
  const source = new THREE.Group();
  const armature = new THREE.Group();
  armature.rotation.x = -Math.PI / 2;
  source.add(armature);
  const bone = new THREE.Bone();
  bone.position.set(0, 0, 0.5);
  bone.rotation.x = Math.PI / 2;
  armature.add(bone);
  const geo = new THREE.BoxGeometry(0.2, 0.2, 1);
  geo.translate(0, 0, 0.5); // feet at local z=0, head at local z=1
  const count = geo.attributes.position.count;
  const skinIndex = new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4);
  const skinWeight = new THREE.Float32BufferAttribute(new Float32Array(count * 4), 4);
  for (let i = 0; i < count; i++) skinWeight.setXYZW(i, 1, 0, 0, 0);
  geo.setAttribute('skinIndex', skinIndex);
  geo.setAttribute('skinWeight', skinWeight);
  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  armature.add(mesh);
  source.updateMatrixWorld(true); // correct bind-pose world matrices, once
  const skeleton = new THREE.Skeleton([bone]);
  mesh.bind(skeleton, mesh.matrixWorld);
  // Simulate the live page: the source scene is never rendered or updated
  // again, so the source bones' matrixWorlds stay identity from here on.
  bone.matrixWorld.identity();
  return source;
}

test('skinned clone: SkeletonUtils.clone grounds to full height; plain clone stays short', () => {
  const good = cloneSkeleton(riggedFigure());
  groundPlayerModel(good);
  const goodBox = new THREE.Box3().setFromObject(good);
  assert.ok(Math.abs((goodBox.max.y - goodBox.min.y) - 1.8) < 0.01, `SkeletonUtils clone is 1.8 m tall, got ${(goodBox.max.y - goodBox.min.y).toFixed(3)}`);
  assert.ok(Math.abs(goodBox.min.y) < 0.01, `SkeletonUtils clone feet at y=0, got ${goodBox.min.y.toFixed(3)}`);

  const bad = riggedFigure().clone(true);
  groundPlayerModel(bad);
  const badBox = new THREE.Box3().setFromObject(bad);
  assert.ok((badBox.max.y - badBox.min.y) < 1.5, `plain clone must stay short (the defect), got ${(badBox.max.y - badBox.min.y).toFixed(3)}`);
});
