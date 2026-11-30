// tests/hockey-round4.test.mjs — Hockey Round 4: pants match the jersey,
// helmets black (CGI).
//
// Merlin, Nov 29 ~18:21: "Make the pants match the jersey they are
// wearing... make their helmets black (use cgi)". The GLB players were one
// mesh with one material, so the whole body was one flat team colour and
// the thin legs sat in the torso's shadow and read dark. Round 4 splits
// the mesh into jersey + pants material groups (by dominant skin bone, not
// by height — a height cut would slice mid-thigh) and adds a black CGI
// helmet on the head bone. All tests are synthetic (no GLB file needed —
// they must run in code-only trees).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  JERSEY_MATERIAL_INDEX,
  PANTS_MATERIAL_INDEX,
  isLegBoneName,
  normalizeBoneName,
  splitSkinnedMeshMaterials,
  makeTeamMaterials,
  applyTeamColor,
  applyTeamEmissive,
} from '../lib/sports/player-models.js';
import {
  BLACK_HELMET_RADIUS,
  BLACK_HELMET_FLATTEN,
  BLACK_HELMET_RAISE,
  findBone,
  makeBlackHelmet,
  attachHelmetToModel,
} from '../lib/sports/hockey-player-look.js';

test('leg-bone names resolve (both spellings); torso/head do not', () => {
  for (const n of ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftToe_End', 'RightToe_End']) {
    assert.equal(isLegBoneName(n), true, n);
    assert.equal(isLegBoneName(`mixamorig${n}`), true, `mixamorig${n}`);
    assert.equal(isLegBoneName(`mixamorig:${n}`), true, `mixamorig:${n}`);
  }
  for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Head', 'Neck', 'LeftArm', 'LeftShoulder', 'LeftHand']) {
    assert.equal(isLegBoneName(n), false, n);
    assert.equal(isLegBoneName(`mixamorig${n}`), false, `mixamorig${n}`);
  }
  assert.equal(normalizeBoneName('mixamorig:LeftFoot'), 'LeftFoot');
  assert.equal(normalizeBoneName('mixamorigLeftFoot'), 'LeftFoot');
  assert.equal(normalizeBoneName('LeftFoot'), 'LeftFoot');
});

// A tiny skinned mesh: 4 triangles, each with its own 3 vertices.
// Triangles 0-1 are leg-dominated (bone 0 = LeftUpLeg), 2-3 torso-dominated
// (bone 1 = Spine). No GLB file needed.
function syntheticSkinnedMesh() {
  const pos = new Float32Array([
    0, 0, 0, 1, 0, 0, 0, 1, 0, // tri 0 (leg)
    0, 0, 0, 1, 0, 0, 0, 1, 0, // tri 1 (leg)
    0, 0, 0, 1, 0, 0, 0, 1, 0, // tri 2 (torso)
    0, 0, 0, 1, 0, 0, 0, 1, 0, // tri 3 (torso)
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const skinIndex = new Uint16Array(12 * 4);
  const skinWeight = new Float32Array(12 * 4);
  for (let v = 0; v < 12; v++) {
    const bone = v < 6 ? 0 : 1; // first two triangles -> leg bone
    skinIndex[v * 4] = bone;
    skinWeight[v * 4] = 1;
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(skinWeight, 4));
  const mat = new THREE.MeshStandardMaterial({ color: '#cccccc' });
  const mesh = new THREE.SkinnedMesh(geo, mat);
  const legBone = new THREE.Bone();
  legBone.name = 'mixamorigLeftUpLeg';
  const spineBone = new THREE.Bone();
  spineBone.name = 'mixamorigSpine';
  mesh.add(legBone);
  mesh.add(spineBone);
  mesh.bind(new THREE.Skeleton([legBone, spineBone]));
  return mesh;
}

test('split partitions triangles by dominant bone into jersey + pants groups', () => {
  const mesh = syntheticSkinnedMesh();
  assert.equal(splitSkinnedMeshMaterials(mesh), true);
  const geo = mesh.geometry;
  assert.equal(geo.groups.length, 2);
  assert.equal(geo.groups[0].materialIndex, JERSEY_MATERIAL_INDEX);
  assert.equal(geo.groups[1].materialIndex, PANTS_MATERIAL_INDEX);
  // 2 jersey triangles (6 indices) then 2 pants triangles (6 indices).
  assert.equal(geo.groups[0].count, 6);
  assert.equal(geo.groups[1].count, 6);
  assert.equal(geo.index.count, 12); // no triangle lost or duplicated
  // The jersey group holds the torso triangles (indices 6..11), the pants
  // group the leg triangles (indices 0..5).
  const idx = [...geo.index.array];
  assert.deepEqual(idx.slice(0, 6), [6, 7, 8, 9, 10, 11]);
  assert.deepEqual(idx.slice(6, 12), [0, 1, 2, 3, 4, 5]);
  assert.equal(Array.isArray(mesh.material), true);
  assert.equal(mesh.material.length, 2);
  // Idempotent: a second split leaves the mesh alone.
  assert.equal(splitSkinnedMeshMaterials(mesh), false);
  assert.equal(geo.groups.length, 2);
});

test('split refuses when no triangle is leg-dominated', () => {
  const mesh = syntheticSkinnedMesh();
  // Re-point every vertex at the spine bone.
  const sIdx = mesh.geometry.attributes.skinIndex;
  for (let v = 0; v < 12; v++) sIdx.setX(v, 1);
  assert.equal(splitSkinnedMeshMaterials(mesh), false);
  assert.equal(mesh.geometry.groups.length, 0);
  assert.equal(Array.isArray(mesh.material), false);
});

test('team materials: colour + emissive follow both, independently', () => {
  const base = new THREE.MeshStandardMaterial({ color: '#cccccc' });
  const [jersey, pants] = makeTeamMaterials(base);
  assert.notEqual(jersey, pants);
  assert.notEqual(jersey, base);
  applyTeamColor([jersey, pants], '#2563eb');
  assert.equal(`#${jersey.color.getHexString()}`, '#2563eb');
  assert.equal(`#${pants.color.getHexString()}`, '#2563eb');
  // Re-pointing one team must not touch the other pair.
  const [j2, p2] = makeTeamMaterials(base);
  applyTeamColor([j2, p2], '#ea580c');
  assert.equal(`#${jersey.color.getHexString()}`, '#2563eb');
  assert.equal(`#${p2.color.getHexString()}`, '#ea580c');
  applyTeamEmissive([jersey, pants], '#2563eb', 0.3);
  assert.equal(`#${jersey.emissive.getHexString()}`, '#2563eb');
  assert.equal(`#${pants.emissive.getHexString()}`, '#2563eb');
  assert.equal(jersey.emissiveIntensity, 0.3);
  assert.equal(pants.emissiveIntensity, 0.3);
});

test('black helmet spec: black dome + lip, sized to cover the measured head', () => {
  // Measured heads (raw file units): field centre ~0.89, radius ~0.085;
  // goalie centre ~0.73, radius ~0.09. Rendered (x1.8): radius ~0.16.
  // A 0.207 dome centred 0.09 above the head bone covers either head
  // with a small shell overhang, without swallowing the neck.
  assert.equal(BLACK_HELMET_RADIUS, 0.207);
  assert.equal(BLACK_HELMET_FLATTEN, 0.88);
  assert.equal(BLACK_HELMET_RAISE, 0.09);
  assert.ok(BLACK_HELMET_RADIUS * BLACK_HELMET_FLATTEN > 0.16);
  const helmet = makeBlackHelmet();
  assert.equal(helmet.children.length, 2);
  const dome = helmet.children[0];
  assert.equal(`#${dome.material.color.getHexString()}`, '#111111');
  assert.equal(dome.scale.y, BLACK_HELMET_FLATTEN);
  assert.equal(helmet.userData.helmetColor, '#111111');
  const lip = helmet.children[1];
  assert.ok(lip.position.z > 0, 'lip sits forward');
});

test('findBone matches both the colon and the colon-less spelling', () => {
  const model = new THREE.Group();
  const a = new THREE.Bone();
  a.name = 'mixamorigLeftFoot';
  const b = new THREE.Bone();
  b.name = 'mixamorig:Head';
  model.add(a);
  model.add(b);
  assert.equal(findBone(model, 'LeftFoot'), a);
  assert.equal(findBone(model, 'Head'), b);
  assert.equal(findBone(model, 'Hips'), null);
});

test('attachHelmetToModel puts a black helmet on the head bone', () => {
  const group = new THREE.Group();
  const model = new THREE.Group();
  group.add(model);
  const head = new THREE.Bone();
  head.name = 'mixamorigHead';
  head.position.set(0, 1.52, 0); // field-player head bone, rendered units
  model.add(head);
  const helmet = attachHelmetToModel(model, group);
  assert.ok(helmet, 'helmet returned');
  assert.equal(group.children.includes(helmet), true);
  assert.ok(Math.abs(helmet.position.y - (1.52 + BLACK_HELMET_RAISE)) < 1e-6);
  assert.equal(`#${helmet.children[0].material.color.getHexString()}`, '#111111');
  // No head bone -> no helmet, no crash.
  const empty = new THREE.Group();
  const group2 = new THREE.Group();
  group2.add(empty);
  assert.equal(attachHelmetToModel(empty, group2), null);
});
