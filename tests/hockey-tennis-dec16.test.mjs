// tests/hockey-tennis-dec16.test.mjs — Merlin Dec 16: hockey proper
// bodies (no box torso, hoodie jerseys) + tennis/table-tennis seated
// crowds + racket wrap packages in the evening bundle.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { makeJerseyShell, makeProceduralHockeyPlayer } from '../lib/sports/hockey-player-look.js';
import { makeCrowd } from '../lib/sports/cgi.js';
import { RACKET_WRAPS, racketWrap } from '../lib/sports/racket-wraps.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('hockey shell defaults to rounded proper body, zero boxes', () => {
  const shell = makeJerseyShell({ teamColor: '#2563eb', number: 9, design: { name: 'Veins in the Mountains Hoodie', image: '' } });
  let boxes = 0; const names = [];
  shell.group.traverse((o) => {
    if (o.isMesh && o.geometry.type === 'BoxGeometry') boxes++;
    if (o.name) names.push(o.name);
  });
  assert.equal(boxes, 0, 'no box torso/sleeves/cuffs/hem');
  assert.ok(names.includes('jersey-torso-rounded'));
  assert.ok(names.includes('jersey-chest-wrap') && names.includes('jersey-back-wrap'));
});

test('back wrap panel faces -z, chest faces +z (number not on chest)', () => {
  const shell = makeJerseyShell({ teamColor: '#2563eb', number: 9 });
  const byName = {};
  shell.group.traverse((o) => { if (o.name) byName[o.name] = o; });
  const centreZ = (mesh) => {
    mesh.geometry.computeBoundingBox();
    const c = new THREE.Vector3();
    mesh.geometry.boundingBox.getCenter(c);
    return c.z;
  };
  assert.ok(centreZ(byName['jersey-chest-wrap']) > 0, 'chest panel front');
  assert.ok(centreZ(byName['jersey-back-wrap']) < 0, 'back panel behind');
});

test('hockey page asks for rounded; black pants kept', () => {
  const page = read('app/hockey/page.jsx');
  assert.match(page, /bodyShape: 'rounded'/);
  assert.match(page, /pants\.color\.set\('#0a0a0a'\)/);
});

test('procedural hockey player: shoulders/neck/arms/gloves, no box torso', () => {
  const proc = makeProceduralHockeyPlayer('#2563eb', false, {});
  let meshes = 0; const names = [];
  proc.traverse((o) => { if (o.isMesh) meshes++; if (o.name) names.push(o.name); });
  assert.ok(names.includes('jersey-torso-rounded'));
  assert.equal(names.filter((n) => n === 'jersey-sleeve').length, 2, 'two capsule sleeves');
  assert.ok(meshes >= 12, `segmented body meshes ${meshes}`);
  const goalie = makeProceduralHockeyPlayer('#2563eb', true, {});
  let gMeshes = 0; goalie.traverse((o) => { if (o.isMesh) gMeshes++; });
  assert.ok(gMeshes > meshes, 'goalie pads add meshes');
});

test('tennis + table-tennis crowds seated with wrapped seat shells', () => {
  for (const p of ['app/tennis/page.jsx', 'app/table-tennis/page.jsx']) {
    const page = read(p);
    assert.match(page, /seated: true, seatMat/, p);
    assert.match(page, /wireRacketWrap/, p);
  }
  const scene = new THREE.Scene();
  const seatMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8' });
  const crowd = makeCrowd(scene, { seed: 7, spots: [[0, 0.6, 12], [2, 1.4, 14]], seated: true, seatMat });
  const inst = [];
  crowd.group.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
  // bodies, heads, thighs, shins, seats
  assert.equal(inst.length, 5, 'seated instanced parts');
  assert.ok(inst.some((m) => m.material === seatMat), 'seat shells use realm seatMat');
  crowd.update(1.5); // no throw
});

test('racket wraps: 16 rows, 8 per realm, unique ids/paths', () => {
  assert.equal(RACKET_WRAPS.length, 16);
  assert.equal(RACKET_WRAPS.filter((w) => w.dir === 'tennis').length, 8);
  assert.equal(RACKET_WRAPS.filter((w) => w.dir === 'table-tennis').length, 8);
  assert.equal(new Set(RACKET_WRAPS.map((w) => w.id)).size, 16);
  assert.equal(new Set(RACKET_WRAPS.map((w) => w.path)).size, 16);
  for (const w of RACKET_WRAPS) {
    assert.equal(w.path, `/textures/${w.dir}/${w.file}`);
    assert.ok(racketWrap(w.id) === w);
  }
  assert.equal(racketWrap('nope'), null);
});
