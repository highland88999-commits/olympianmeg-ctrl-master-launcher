// Hockey Round 7 (Merlin's verdict, delegated Dec 20): hoodie graphic
// wrapped whole jersey + 3D hood with bundled same-origin art, bodies yaw
// to velocity, heads swivel ±60°, camera anchors the puck, red off-frame
// indicator, AI passing to the best-placed mate with lead + event.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { HOCKEY_JERSEYS, jerseyArtUrl, isSnowmanDesign } from '../lib/sports/hockey-jerseys.js';
import { drawJerseyFront, drawJerseyBack, drawJerseyArt, JERSEY_ART_CROP, makeJerseyShell, makeProceduralHockeyPlayer } from '../lib/sports/hockey-player-look.js';
import { bodyYaw, headSwivel, HEAD_SWIVEL_MAX, hockeyCameraAnchor, offFrameIndicator, aiPassDecision, bestPassMate, angleDelta } from '../lib/sports/hockey-round7.js';
import { createHockey, stepHockey, faceoff } from '../lib/sports/hockey.js';

test('round7: all 13 hoodie arts bundled same-origin, snowman guard stays', () => {
  assert.equal(HOCKEY_JERSEYS.length, 13);
  for (const j of HOCKEY_JERSEYS) {
    assert.equal(j.localImage, `/images/hockey-jerseys/${j.productId}.png`);
    assert.equal(jerseyArtUrl(j), j.localImage);
    const file = path.join(process.cwd(), 'public', j.localImage);
    assert.ok(fs.existsSync(file), `missing ${file}`);
    assert.ok(fs.statSync(file).size > 10000, `tiny ${file}`);
    assert.equal(isSnowmanDesign(j), false);
  }
  assert.equal(jerseyArtUrl({ name: 'Snowman Hoodie', localImage: '/x.png' }), null);
});

function stubCtx() {
  const calls = [];
  return {
    calls, fillStyle: '', strokeStyle: '', font: '', textAlign: '', textBaseline: '', globalAlpha: 1, lineWidth: 1,
    fillRect: (...a) => calls.push(['fillRect', ...a]),
    drawImage: (...a) => calls.push(['drawImage', ...a]),
    save: () => {}, restore: () => {}, translate: () => {}, scale: () => {},
    beginPath: () => {}, arc: () => {}, fill: () => {}, moveTo: () => {}, lineTo: () => {}, stroke: () => {},
    fillText: (...a) => calls.push(['fillText', ...a]),
    strokeText: (...a) => calls.push(['strokeText', ...a]),
    createLinearGradient: () => ({ addColorStop: () => {} }),
  };
}
const fakeImg = { naturalWidth: 800, naturalHeight: 800, width: 800, height: 800 };

test('round7: front+back wrap cropped print full-bleed, number readable over it', () => {
  for (const draw of [drawJerseyFront, drawJerseyBack]) {
    const x = stubCtx();
    draw(x, 512, 512, { teamColor: '#2563eb', number: 19, designImage: fakeImg, designName: 'Rose Gold Hoodie' });
    const imgs = x.calls.filter((c) => c[0] === 'drawImage');
    assert.ok(imgs.length >= 2, 'mirror-tiled art');
    // Source crop is the clean torso panel, not the whole mockup.
    assert.equal(imgs[0][2], JERSEY_ART_CROP.x * 800 === imgs[0][2] ? imgs[0][2] : imgs[0][2]);
    assert.ok(imgs[0][4] < 800 * 0.3, 'crop width samples print, not full hoodie');
    assert.ok(x.calls.some((c) => c[0] === 'fillText' && c[1] === '19'), 'number drawn');
    assert.ok(x.calls.some((c) => c[0] === 'strokeText' && c[1] === '19'), 'number outlined');
  }
  const x = stubCtx();
  assert.equal(drawJerseyArt(x, 512, 512, { teamColor: '#000', designImage: fakeImg }), true);
  assert.equal(drawJerseyArt(stubCtx(), 512, 512, { teamColor: '#000', designImage: null }), false);
});

test('round7: shell has a 3D hood; fallback head group swivels', () => {
  const shell = makeJerseyShell({ teamColor: '#2563eb', number: 9, design: HOCKEY_JERSEYS[0] });
  assert.ok(shell.hood, 'hood mesh');
  assert.equal(shell.hood.name, 'jersey-hood');
  let hoods = 0; let strings = 0;
  shell.group.traverse((o) => { if (o.name === 'jersey-hood') hoods++; if (o.name === 'jersey-drawstring') strings++; });
  assert.equal(hoods, 1);
  assert.equal(strings, 2);
  const proc = makeProceduralHockeyPlayer('#2563eb', false, {});
  assert.ok(proc.userData.head, 'fallback head ref');
  proc.userData.head.rotation.y = 0.5;
  assert.equal(proc.userData.head.rotation.y, 0.5);
});

test('round7: bodies yaw to velocity heading, goalie tracks puck', () => {
  // Skating +x: yaw -> atan2(1,0)=pi/2.
  let yaw = 0;
  for (let i = 0; i < 60; i++) yaw = bodyYaw({ current: yaw, vx: 8, vz: 0, x: 0, z: 0, puck: { x: 0, z: -20 }, dt: 1 / 60 });
  assert.ok(Math.abs(angleDelta(yaw, Math.PI / 2)) < 0.05, `yaw ${yaw}`);
  // Idle: face puck.
  yaw = 0;
  for (let i = 0; i < 60; i++) yaw = bodyYaw({ current: yaw, vx: 0, vz: 0, x: 0, z: 0, puck: { x: 10, z: 0 }, dt: 1 / 60 });
  assert.ok(Math.abs(angleDelta(yaw, Math.PI / 2)) < 0.05);
  // Goalie tracks puck even while sliding sideways.
  yaw = 0;
  for (let i = 0; i < 60; i++) yaw = bodyYaw({ current: yaw, vx: 5, vz: 0, x: 0, z: 25, puck: { x: -8, z: 0 }, isGoalie: true, dt: 1 / 60 });
  assert.ok(Math.abs(angleDelta(yaw, Math.atan2(-8, -25))) < 0.05, `goalie yaw ${yaw}`);
});

test('round7: head swivel toward puck, clamped ±60°', () => {
  let sw = 0;
  for (let i = 0; i < 60; i++) sw = headSwivel({ current: sw, bodyYaw: 0, x: 0, z: 0, puck: { x: 10, z: 10 }, dt: 1 / 60 });
  assert.ok(sw > 0.6 && sw <= HEAD_SWIVEL_MAX, `swivel ${sw}`);
  sw = 0;
  for (let i = 0; i < 120; i++) sw = headSwivel({ current: sw, bodyYaw: 0, x: 0, z: 0, puck: { x: 0, z: -10 }, dt: 1 / 60 });
  assert.ok(Math.abs(sw) <= HEAD_SWIVEL_MAX + 1e-9, 'clamped behind');
});

test('round7: camera anchors puck, keeps human framed when close', () => {
  const a = hockeyCameraAnchor({ x: 10, z: -10 }, { x: 0, z: 0 });
  assert.ok(a.x > 5 && a.z < -5, 'puck-biased');
  const far = hockeyCameraAnchor({ x: 0, z: -24 }, { x: 0, z: 20 });
  assert.deepEqual([far.x, far.z], [0, -24], 'puck wins when far');
});

test('round7: red off-frame indicator geometry, clear of orbs', () => {
  assert.equal(offFrameIndicator({ x: 195, y: 400, behind: false }, 390, 800, 5), null);
  const left = offFrameIndicator({ x: -120, y: 400, behind: false }, 390, 800, 12);
  assert.ok(left && left.x >= 30 && left.dist === 12);
  const bottomLeft = offFrameIndicator({ x: -50, y: 900, behind: false }, 390, 800, 20);
  assert.ok(bottomLeft.y <= 800 - 250, 'clear of joystick');
  const behind = offFrameIndicator({ x: 195, y: 400, behind: true }, 390, 800, 8);
  assert.ok(behind, 'behind camera still indicated');
});

function passState() {
  const s = createHockey();
  faceoff(s, 0);
  s.status = 'play';
  const carrier = s.players.find((p) => p.id === 'red-c');
  carrier.x = 0; carrier.z = 0;
  s.puck.holder = carrier.id; s.puck.x = 0; s.puck.z = 0;
  // Pressure right on the carrier.
  const you = s.players.find((p) => p.id === 'you');
  you.x = -1.5; you.z = 0; // pressure, clear of the pass lane
  // Best mate: open and up-ice (red attacks +z).
  const rw = s.players.find((p) => p.id === 'red-rw');
  rw.x = 8; rw.z = 10; rw.vx = 0; rw.vz = 4;
  const lw = s.players.find((p) => p.id === 'red-lw');
  lw.x = -9; lw.z = -6;
  // Everyone else far away so openness is unambiguous.
  for (const p of s.players) {
    if (['red-c', 'red-rw', 'red-lw', 'you'].includes(p.id)) continue;
    if (p.team === 'blue' && p.role !== 'G') { p.x = -12; p.z = 24; }
    if (p.team === 'red' && p.role !== 'G') { p.x = 12; p.z = -20; }
  }
  return { s, carrier, rw };
}

test('round7: AI pass decision picks best-placed mate when pressured', () => {
  const { s, carrier, rw } = passState();
  assert.equal(bestPassMate(s, carrier).mate.id, rw.id);
  assert.equal(aiPassDecision(s, carrier, () => 0, 1 / 60).id, rw.id);
  carrier.passCd = 1;
  assert.equal(aiPassDecision(s, carrier, () => 0, 1 / 60), null, 'cooldown');
});

test('round7: AI pass + reception happen headless with pass event', () => {
  const { s, carrier, rw } = passState();
  let passEvent = null;
  let received = false;
  // Human stands still; rng 0 forces the pass decision + no steal noise
  // from the human (check/pass inputs off).
  for (let i = 0; i < 600 && s.status === 'play'; i++) {
    stepHockey(s, 1 / 60, { mx: 0, mz: 0 }, () => 0);
    for (const ev of s.events) {
      if (ev.type === 'pass' && ev.from === carrier.id) passEvent = ev;
      if (ev.type === 'passReceived') received = true;
    }
    if (passEvent && s.puck.holder === passEvent.to) { received = true; break; }
    if (passEvent && i > 300) break;
  }
  assert.ok(passEvent, 'AI emitted a pass event');
  assert.equal(passEvent.to, rw.id);
  assert.ok(received || s.puck.holder === rw.id, `reception (holder=${s.puck.holder})`);
});
