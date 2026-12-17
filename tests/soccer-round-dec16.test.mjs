// tests/soccer-round-dec16.test.mjs — Merlin Dec 16 soccer round:
// true directions (both halves + guest), hold-SHOOT power, ball
// camera, foul/penalty loop + stuck banner, proper bodies, Veins
// fallback, seated crowd, normal ball, wraps package.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createSoccer, stepSoccer, kickoff, attackGoalZ, BALL_RADIUS, RESTART_GRACE_S } from '../lib/sports/soccer.js';
import { screenToWorldInput, ballCameraAnchor, chargePower, bannerExpired, shotSpeed } from '../lib/sports/soccer-input.js';
import { SOCCER_WRAPS, soccerWrap } from '../lib/sports/soccer-wraps.js';
import { makeJerseyShell, drawJerseyFront } from '../lib/sports/hockey-player-look.js';
import { makeProceduralSoccerPlayer } from '../lib/sports/soccer-player-look.js';
import { makeCrowd } from '../lib/sports/cgi.js';

const page = fs.readFileSync(new URL('../app/soccer/page.jsx', import.meta.url), 'utf8');

test('true directions: right/up true looking -z (blue 1st half) and +z (2nd half / guest)', () => {
  // Looking -z: screen right = +x, up-screen = -z.
  let w = screenToWorldInput({ x: 1, y: 1 }, -1);
  assert.equal(w.mx, 1); assert.equal(w.mz, -1); assert.equal(w.aim, 1);
  // Looking +z: screen right = -x, up-screen = +z. Old fixed mapping inverted both.
  w = screenToWorldInput({ x: 1, y: 1 }, 1);
  assert.equal(w.mx, -1); assert.equal(w.mz, 1); assert.equal(w.aim, -1);
  w = screenToWorldInput({ x: -1, y: -1 }, 1);
  assert.equal(w.mx, 1); assert.equal(w.mz, -1);
});

test('shoot right: aim sends the ball to the aimed side, power scales speed', () => {
  for (const aim of [1, -1]) {
    const s = createSoccer(); kickoff(s);
    const you = s.players.find((p) => p.id === 'blue-f1');
    you.x = 0; you.z = -20; s.ball.holder = you.id; s.ball.x = 0; s.ball.z = -20;
    stepSoccer(s, 0.016, { mx: 0, mz: 0, act: true, aim, power: 1 }, () => 0.5);
    assert.equal(Math.sign(s.ball.vx), aim, `aim ${aim} -> vx sign`);
    assert.ok(s.ball.vz < 0, 'toward attacked goal');
    assert.ok(Math.hypot(s.ball.vx, s.ball.vz) > 30, 'full power rips it');
  }
  const s = createSoccer(); kickoff(s);
  const you = s.players.find((p) => p.id === 'blue-f1');
  s.ball.holder = you.id;
  stepSoccer(s, 0.016, { mx: 0, mz: 0, act: true, aim: 0, power: 0 }, () => 0.5);
  assert.ok(Math.hypot(s.ball.vx, s.ball.vz) < 20, 'tap is a soft strike');
  assert.ok(chargePower(0) >= 0.3 && chargePower(5000) === 1);
  assert.ok(shotSpeed(1) > shotSpeed(0));
});

test('camera follows the ball, biased to the human, clamped to the bowl', () => {
  const a = ballCameraAnchor({ x: 10, z: -25 }, { x: 0, z: 0 });
  assert.ok(a.x > 5 && a.z < -15, 'anchor tracks ball');
  const b = ballCameraAnchor({ x: 100, z: 100 }, { x: 100, z: 100 });
  assert.ok(Math.abs(b.x) <= 16 && Math.abs(b.z) <= 26, 'clamped');
  assert.match(page, /ballCameraAnchor\(state\.ball, you/);
});

test('foul loop: restart grace blocks tackles, opponents back off, human takes penalty', () => {
  const s = createSoccer(); kickoff(s);
  // Force a penalty: red fouls blue inside red box (red defends -z half 1? sides red=-1 own goal -34)
  const victim = s.players.find((p) => p.id === 'blue-f1');
  victim.x = 0; victim.z = -28; s.ball.holder = victim.id; s.ball.x = 0; s.ball.z = -28;
  const tackler = s.players.find((p) => p.id === 'red-d1');
  tackler.x = 0.5; tackler.z = -27;
  // Drive deadball directly through steps: set foul via slide? Use rng sequence:
  // AI tackle path is probabilistic; instead simulate whistle result state:
  s.deadball = { kind: 'penalty', team: 'blue', x: 0, z: -28, t: 0.01 };
  for (const q of s.players) if (q.team === 'red' && q.role !== 'gk') { q.x = 1; q.z = -27; }
  stepSoccer(s, 0.02, { mx: 0, mz: 0 }, () => 0.99);
  assert.equal(s.ball.holder, 'blue-f1', 'human takes own penalty');
  assert.ok(s.restartGraceT > 0 && s.restartGraceT <= RESTART_GRACE_S, 'grace armed');
  for (const q of s.players) {
    if (q.team === 'red' && q.role !== 'gk' && !q.off) {
      assert.ok(Math.hypot(q.x - s.ball.x, q.z - s.ball.z) >= 4.9, `${q.id} backed off`);
    }
  }
  // During grace a slide tackle cannot foul/steal.
  const before = s.ball.holder;
  const slider = s.players.find((p) => p.id === 'red-f1');
  slider.isHuman = true; slider.x = victim.x + 1; slider.z = victim.z;
  stepSoccer(s, 0.016, { mx: 0, mz: 0 }, () => 0, { 'blue-f1': { mx: 0, mz: 0 }, 'red-f1': { mx: 0, mz: 0, slide: true } });
  for (let i = 0; i < 30; i++) stepSoccer(s, 0.016, { mx: 0, mz: 0 }, () => 0, { 'blue-f1': { mx: 0, mz: 0 }, 'red-f1': { mx: 0, mz: 0 } });
  assert.equal(s.ball.holder, before, 'no steal/foul during grace');
  assert.ok(!s.events.some((e) => e.type === 'foul'), 'no foul event in grace');
});

test('banner expires; result banner stays', () => {
  assert.equal(bannerExpired(0, 1000, 'Free kick'), false);
  assert.equal(bannerExpired(0, 5000, 'Free kick'), true);
  assert.equal(bannerExpired(0, 99999, 'YOU WIN!'), false);
  assert.match(page, /bannerExpired\(msgAtRef\.current/);
});

test('normal ball', () => {
  assert.ok(BALL_RADIUS >= 0.14 && BALL_RADIUS <= 0.2, `radius ${BALL_RADIUS}`);
  assert.match(page, /SphereGeometry\(BALL_RADIUS/);
});

test('proper bodies: rounded shell has no box torso; procedural has neck/shoulders/segments', () => {
  const shell = makeJerseyShell({ teamColor: '#2563eb', number: 9, bodyShape: 'rounded', design: { name: 'Veins in the Mountains Hoodie', image: '' } });
  let boxes = 0; let wraps = 0;
  shell.group.traverse((o) => {
    if (o.isMesh && o.geometry.type === 'BoxGeometry') boxes++;
    if (o.name === 'jersey-chest-wrap' || o.name === 'jersey-back-wrap') wraps++;
  });
  assert.equal(boxes, 0, 'no box torso/sleeves');
  assert.equal(wraps, 2, 'hoodie design wraps chest + back');
  const proc = makeProceduralSoccerPlayer('#2563eb', false, { number: 9 });
  let meshes = 0; proc.traverse((o) => { if (o.isMesh) meshes++; });
  assert.ok(meshes >= 14, `segmented body meshes ${meshes}`);
});

test('Veins missing graphic: topographic fallback art drawn', () => {
  const calls = [];
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', textBaseline: '',
    fillRect() {}, fillText(t) { calls.push(['text', t]); },
    arc() { calls.push(['arc']); }, beginPath() {}, moveTo() {}, lineTo() { calls.push(['line']); },
    fill() {}, stroke() { calls.push(['stroke']); }, save() {}, restore() {},
    createLinearGradient() { return { addColorStop() {} }; },
  };
  drawJerseyFront(ctx, 512, 512, { teamColor: '#2563eb', number: 9, designName: 'Veins in the Mountains Hoodie' });
  assert.ok(calls.filter((c) => c[0] === 'stroke').length >= 7, 'contour veins stroked');
  assert.ok(calls.some((c) => c[0] === 'text' && c[1] === '9'), 'number still drawn');
  assert.match(page, /brokenKits/, 'picker fallback tile wired');
});

test('seated crowd: seat/thigh/shin instances, heads lower than standing', () => {
  const scene = new THREE.Scene();
  const spots = [[26, 5.15, 0], [-26, 5.15, 3], [0, 5.15, 38]];
  const crowd = makeCrowd(scene, { seed: 3, spots, seated: true });
  const inst = [];
  crowd.group.traverse((o) => { if (o.isInstancedMesh) inst.push(o); });
  assert.equal(inst.length, 5, 'bodies+heads+thighs+shins+seats');
  assert.ok(inst.some((m) => m.count === spots.length * 2), 'two thighs/shins per figure');
  crowd.update(1.2);
  assert.match(page, /seated: true/);
});

test('wraps package registry', () => {
  assert.equal(SOCCER_WRAPS.length, 16);
  assert.ok(soccerWrap('veins-hoodie-art'));
  assert.ok(SOCCER_WRAPS.every((w) => w.path.startsWith('/textures/soccer/') && w.fallback.base));
  assert.match(page, /loadWrap\('pitch-grass'/);
});

test('menu scrolls over a fixed backdrop, never the pitch', () => {
  assert.match(page, /overscrollBehavior: 'contain'/);
  assert.match(page, /position: 'fixed', inset: 0, backgroundImage: 'url\(\/images\/soccer\/soccer-menu-bg\.webp\)'/);
});
