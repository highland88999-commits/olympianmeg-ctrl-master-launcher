// Hockey player-look tests: skates attach to foot bones; fallback body is complete.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  makeSkate,
  attachSkatesToModel,
  makeProceduralHockeyPlayer,
} from '../lib/sports/hockey-player-look.js';

test('makeSkate: boot + steel blade, blade bottom on the ice', () => {
  const skate = makeSkate(0.16);
  assert.equal(skate.children.length, 2, 'boot + blade');
  const blade = skate.children[1];
  const bottom = blade.position.y - 0.025; // blade is 0.05 tall
  assert.ok(Math.abs(bottom - (-0.16)) < 0.001, 'blade bottom at -ankleHeight (the ice)');
  assert.ok(blade.geometry.parameters.depth > 0.3, 'blade runs along the foot (forward)');
});

test('attachSkatesToModel puts a skate on each foot bone', () => {
  const model = new THREE.Group();
  const footL = new THREE.Object3D();
  footL.name = 'mixamorig:LeftFoot';
  footL.position.set(0.2, 0.16, 0);
  const footR = new THREE.Object3D();
  footR.name = 'mixamorig:RightFoot';
  footR.position.set(-0.2, 0.16, 0);
  model.add(footL, footR);
  const group = new THREE.Group();
  group.add(model);
  const skates = attachSkatesToModel(model, group);
  assert.equal(skates.length, 2, 'one skate per foot');
  const positions = skates.map((s) => [s.position.x, s.position.y, s.position.z]);
  assert.ok(positions.some((p) => Math.abs(p[0] - 0.2) < 0.001 && Math.abs(p[1] - 0.16) < 0.001), 'left skate on the left foot');
  assert.ok(positions.some((p) => Math.abs(p[0] + 0.2) < 0.001 && Math.abs(p[1] - 0.16) < 0.001), 'right skate on the right foot');
});

test('attachSkatesToModel falls back to the measured stance with no foot bones', () => {
  const model = new THREE.Group(); // no bones at all
  const group = new THREE.Group();
  group.add(model);
  const skates = attachSkatesToModel(model, group);
  assert.equal(skates.length, 2, 'still two skates');
  assert.ok(skates.every((s) => s.position.y > 0), 'skates sit above the ice at ankle height');
});

test('procedural player: torso, helmet, legs, skates; goalie adds pads', () => {
  const skater = makeProceduralHockeyPlayer('#3b82f6', false);
  assert.equal(skater.children.length, 6, 'torso + helmet + 2 legs + 2 skates');
  const skateGroups = skater.children.filter((c) => c.type === 'Group');
  assert.equal(skateGroups.length, 2, 'two skates');
  assert.ok(skateGroups.every((s) => s.children.length === 2), 'each skate is boot + blade');
  const goalie = makeProceduralHockeyPlayer('#ef4444', true);
  assert.equal(goalie.children.length, 8, 'goalie adds 2 leg pads');
});
