// Hockey Round 5 tests: procedural skating animation, player separation,
// camera net keep-out, jersey colour names, scoreboard colours, crowd
// texture (no more tile patchwork), jersey shell drawing, helmet/skate
// re-anchoring. Pure + node-testable; the GLB pose is verified separately
// in glb_pose5.mjs on the real files.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeSkatePose, goaliePose, advanceSkatePhase, strideLengthFor, SHOT_DURATIONS,
} from '../lib/sports/hockey-animation.js';
import {
  HOCKEY_CAMERA_FOLLOW, HOCKEY_CAMERA_CINEMATIC, hockeyCameraPose, hockeyCameraPoseKeepOut,
  hockeyPlayerFrameFraction, sightlineHitsNet, segmentHitsBox, hockeyNetBoxes,
} from '../lib/sports/hockey-camera.js';
import { separatePlayers, HOCKEY_SEPARATION_MIN, createHockey } from '../lib/sports/hockey.js';
import { teamColorName, JERSEY_BASE_COLORS } from '../lib/sports/hockey-jerseys.js';
import { drawHockeyScoreboard, drawHockeyGoalCinematic, drawPuckCam } from '../lib/sports/hockey-scoreboard.js';
import { crowdMaps } from '../lib/sports/cgi.js';
import {
  drawJerseyFront, drawJerseyBack, makeJerseyShell, JERSEY_SHELL,
  makeAttachmentAnchors, updateAttachmentAnchors, cachePlayerBones, applyPlayerPose,
} from '../lib/sports/hockey-player-look.js';

// ---------- Animation ----------
test('round5 animation: stride alternates legs, knees flex on recovery', () => {
  // Legs are widest apart at phase PI/2 (left forward, right back); the
  // knees differ most at phase 0 (left mid-recovery, right pushing).
  const a = computeSkatePose({ phase: Math.PI / 2, speed: 9, time: 0 });
  const b = computeSkatePose({ phase: (3 * Math.PI) / 2, speed: 9, time: 0 });
  assert.ok(a.bones.LeftUpLeg[2] < a.bones.RightUpLeg[2], 'left leg forward at phase PI/2');
  assert.ok(b.bones.RightUpLeg[2] < b.bones.LeftUpLeg[2], 'right leg forward at phase 3PI/2');
  const c = computeSkatePose({ phase: 0, speed: 9, time: 0 });
  assert.ok(c.bones.LeftLeg[2] > c.bones.RightLeg[2], 'recovering knee bends more');
  // Base crouch is always there: knees bent, spine leaned forward.
  assert.ok(a.bones.LeftLeg[2] > 0.3, 'knees bent in the base crouch');
  assert.ok(a.bones.Spine[2] < -0.1, 'chest over knees');
  // The free arm swings opposite its leg; the stick arm stays on the stick.
  assert.ok(Math.abs(a.bones.LeftArm[0] - -0.60) < 0.01, 'stick arm holds the stick low');
  assert.ok(a.bones.RightArm[2] !== a.bones.LeftArm[2], 'arms do not mirror');
});

test('round5 animation: standing is a hockey stance, not a T-pose', () => {
  const p = computeSkatePose({ phase: 0, speed: 0, time: 1 });
  assert.ok(p.bones.LeftLeg[2] > 0.3, 'knees bent standing still');
  assert.ok(p.bones.LeftArm[0] < -0.3, 'stick arm hangs down, not out sideways');
  assert.ok(p.bones.RightArm[0] < -0.3, 'free arm hangs down');
  assert.ok(p.hipsDrop > 0, 'hips sit low in the crouch');
});

test('round5 animation: backwards skating reverses the phase', () => {
  const p0 = advanceSkatePhase(1.0, 5, 0.1);
  const p1 = advanceSkatePhase(1.0, -5, 0.1);
  assert.ok(p0 > 1.0, 'forward phase advances');
  assert.ok(p1 < 1.0, 'backwards phase runs back');
  assert.ok(Math.abs((p0 - 1.0) + (p1 - 1.0)) < 1e-9, 'same stride length either way');
  const pose = computeSkatePose({ phase: 0, speed: 5, backwards: true });
  assert.ok(pose.bones.Spine[2] > -0.1, 'backskating is more upright');
  assert.ok(pose.bones.LeftArm[2] < -0.7, 'stick out toward the play');
});

test('round5 animation: turns lean in from the hips with a crossover', () => {
  const left = computeSkatePose({ phase: 0, speed: 6, turnRate: 2, time: 0 });
  const right = computeSkatePose({ phase: 0, speed: 6, turnRate: -2, time: 0 });
  // Turning left leans the spine left (negative X rotation = head left).
  assert.ok(left.bones.Spine[0] < 0, 'lean left on a left turn');
  assert.ok(right.bones.Spine[0] > 0, 'lean right on a right turn');
  // Outside leg crosses in: turning left, the left (outside) leg adducts.
  assert.ok(left.bones.LeftUpLeg[0] < 0, 'outside leg crosses in on a left turn');
  assert.ok(right.bones.RightUpLeg[0] < 0, 'outside leg crosses in on a right turn');
});

test('round5 animation: hockey stop rotates the hips 90 deg, staggers skates', () => {
  const p = computeSkatePose({ phase: 0, speed: 7, stopping: 1, stopDir: 1, time: 0 });
  assert.ok(Math.abs(p.bones.Hips[1] - Math.PI / 2) < 0.01, 'hips face the stop direction');
  assert.ok(p.bones.LeftUpLeg[2] < p.bones.RightUpLeg[2], 'skates staggered (one forward, one back)');
  assert.ok(p.hipsDrop > 0.05, 'hips drop into the stop');
});

test('round5 animation: shot sequence winds up, releases, follows through', () => {
  const wind = computeSkatePose({ phase: 0, speed: 0, shot: { kind: 'slap', u: 0.2 }, time: 0 });
  const rel = computeSkatePose({ phase: 0, speed: 0, shot: { kind: 'slap', u: 0.5 }, time: 0 });
  const fol = computeSkatePose({ phase: 0, speed: 0, shot: { kind: 'slap', u: 0.9 }, time: 0 });
  // Windup: stick arm pulls back (z up) and up (x up); release snaps forward.
  assert.ok(wind.bones.LeftArm[2] > -0.3, 'windup pulls the stick back');
  assert.ok(rel.bones.LeftArm[2] < -0.8, 'release snaps the stick forward');
  // Follow-through: the arm comes DOWN after the release and (backhand)
  // across the body — it does not spring back up.
  assert.ok(fol.bones.LeftArm[0] < rel.bones.LeftArm[0], 'follow-through lowers the arm');
  const bhFol = computeSkatePose({ phase: 0, speed: 0, shot: { kind: 'backhand', u: 0.9 }, time: 0 });
  assert.ok(bhFol.bones.LeftArm[1] < 0, 'backhand follow-through sweeps across the body');
  // A slap winds up bigger than a wrist shot.
  const wrist = computeSkatePose({ phase: 0, speed: 0, shot: { kind: 'wrist', u: 0.2 }, time: 0 });
  assert.ok(wind.bones.LeftArm[0] > wrist.bones.LeftArm[0], 'slap windup is bigger than wrist');
  assert.deepEqual(Object.keys(SHOT_DURATIONS).sort(), ['backhand', 'slap', 'wrist']);
});

test('round5 animation: scorer celebrates, goalie butterflies', () => {
  const cel = computeSkatePose({ phase: 0, speed: 0, celebrate: true, time: 0 });
  assert.ok(cel.bones.LeftArm[0] > 0.3, 'stick raised in celebration');
  assert.ok(cel.bones.RightArm[0] > 0.3, 'both arms up');
  const stance = goaliePose({ phase: 0, speed: 0, puckX: 0.5 });
  const fly = goaliePose({ phase: 0, speed: 0, saveU: 1 });
  assert.ok(fly.hipsDrop > stance.hipsDrop + 0.1, 'butterfly drops the hips');
  assert.ok(fly.bones.LeftUpLeg[0] > stance.bones.LeftUpLeg[0] + 0.2, 'butterfly splays the knees');
  assert.ok(fly.bones.LeftLeg[2] > 0.8, 'butterfly flattens the shins');
  assert.ok(stance.bones.Hips[1] > 0, 'goalie squares to the puck side');
  // Goalie stance is lower and wider than a skater's.
  const skater = computeSkatePose({ phase: 0, speed: 0 });
  assert.ok(stance.hipsDrop > skater.hipsDrop, 'goalie crouches lower');
});

test('round5 animation: stride length grows with speed, phase is deterministic', () => {
  assert.ok(strideLengthFor(9) > strideLengthFor(2), 'longer strides at speed');
  assert.equal(advanceSkatePhase(0, 0, 0.1), 0, 'standing still holds the phase');
  const a = computeSkatePose({ phase: 1, speed: 5, time: 2 });
  const b = computeSkatePose({ phase: 1, speed: 5, time: 2 });
  assert.deepEqual(a, b, 'same inputs, same pose');
});

// ---------- Camera ----------
test('round5 camera: follow rig eased (player ~17.7% of frame, more ice ahead)', () => {
  assert.deepEqual(HOCKEY_CAMERA_FOLLOW, { height: 5.0, back: 7.0, ahead: 7, fov: 60 });
  const frac = hockeyPlayerFrameFraction(HOCKEY_CAMERA_FOLLOW);
  assert.ok(frac > 0.16 && frac < 0.19, `player ${frac.toFixed(3)} of frame`);
  assert.ok(HOCKEY_CAMERA_FOLLOW.ahead > 5, 'lookAt further ahead than round 3');
});

test('round5 camera: net keep-out shifts the camera sideways at the goal line', () => {
  // Anchor at the goal line, in the goal mouth: the plain follow pose puts
  // the camera 2–3 m behind the net and the net fills the frame.
  const kept = hockeyCameraPoseKeepOut(0, 26, HOCKEY_CAMERA_FOLLOW);
  assert.ok(kept.keepOutX !== 0, 'camera shifts sideways at the goal line');
  assert.ok(Math.abs(kept.keepOutX) >= 8, 'shift is large at the goal line');
  assert.ok(Math.abs(kept.position.x) <= 20, 'camera stays in bounds');
  // The shift grows as the anchor closes on the goal line.
  const nearer = hockeyCameraPoseKeepOut(0, 23, HOCKEY_CAMERA_FOLLOW);
  assert.ok(Math.abs(nearer.keepOutX) < Math.abs(kept.keepOutX), 'shift grows toward the line');
  // A player wide of the goal needs no shift — the net is already off-axis.
  const wide = hockeyCameraPoseKeepOut(10, 26, HOCKEY_CAMERA_FOLLOW);
  assert.equal(wide.keepOutX, 0, 'no shift when the anchor is wide of the goal');
  // Far from the goal lines the pose is unchanged.
  const mid = hockeyCameraPoseKeepOut(0, 0, HOCKEY_CAMERA_FOLLOW);
  assert.equal(mid.keepOutX, 0, 'no offset at centre ice');
  assert.deepEqual(mid.position, hockeyCameraPose(0, 0, HOCKEY_CAMERA_FOLLOW).position);
  // The cinematic rig is far from the goal lines, so it needs no shift.
  const cine = hockeyCameraPoseKeepOut(0, -16.8, HOCKEY_CAMERA_CINEMATIC);
  assert.equal(cine.keepOutX, 0, 'cinematic needs no shift');
});

test('round5 camera: segment-vs-net-box is exact', () => {
  const boxes = hockeyNetBoxes();
  assert.equal(boxes.length, 2, 'two nets');
  // Straight-on, from behind the near net, to the player's chest at the
  // goal line: the segment crosses the net.
  assert.ok(segmentHitsBox([0, 5, 33], [0, 1, 26], boxes[0]), 'through the near net');
  // The lookAt sightline 7 m ahead passes OVER the net — this is why the
  // keep-out is zone-based, not sightline-based.
  assert.ok(!segmentHitsBox([0, 5, 33], [0, 0, 19], boxes[0]), 'lookAt sightline clears the net');
  // A segment well clear of both nets misses.
  assert.ok(!segmentHitsBox([0, 5, 10], [0, 0, 0], boxes[0]), 'centre ice misses');
  assert.ok(!segmentHitsBox([0, 5, 10], [0, 0, 0], boxes[1]), 'centre ice misses the far net');
  // sightlineHitsNet targets the player, not the lookAt.
  assert.ok(sightlineHitsNet({ x: 0, y: 5, z: 33 }, [0, 26]), 'player sightline hits the net');
  assert.ok(!sightlineHitsNet({ x: 0, y: 5, z: 10 }, [0, 0]), 'centre-ice sightline is clear');
});

// ---------- Separation ----------
test('round5 separation: a pile spreads to the minimum distance', () => {
  const state = createHockey('You');
  // Pile five skaters onto one spot.
  const pile = state.players.filter((p) => p.role !== 'G').slice(0, 5);
  for (const p of pile) { p.x = 0; p.z = 0; }
  separatePlayers(state);
  let min = Infinity;
  for (let i = 0; i < pile.length; i++) {
    for (let j = i + 1; j < pile.length; j++) {
      min = Math.min(min, Math.hypot(pile[i].x - pile[j].x, pile[i].z - pile[j].z));
    }
  }
  assert.ok(min >= HOCKEY_SEPARATION_MIN - 0.01, `closest pair ${min.toFixed(2)} m apart`);
});

test('round5 separation: goalie and puck holder are anchors', () => {
  const state = createHockey('You');
  const goalie = state.players.find((p) => p.role === 'G' && p.team === 'blue');
  const holder = state.players.find((p) => p.role === 'C' && p.team === 'red');
  state.puck.holder = holder.id;
  const gx = goalie.x; const gz = goalie.z;
  const hx = holder.x; const hz = holder.z;
  const chaser = state.players.find((p) => p.role === 'LW' && p.team === 'blue');
  chaser.x = gx; chaser.z = gz; // on top of the goalie
  const chaser2 = state.players.find((p) => p.role === 'RW' && p.team === 'blue');
  chaser2.x = hx; chaser2.z = hz; // on top of the holder
  separatePlayers(state);
  assert.equal(goalie.x, gx, 'goalie holds the crease');
  assert.equal(goalie.z, gz, 'goalie holds the crease');
  assert.equal(holder.x, hx, 'holder is not shoved');
  assert.equal(holder.z, hz, 'holder is not shoved');
  assert.ok(Math.hypot(chaser.x - gx, chaser.z - gz) >= HOCKEY_SEPARATION_MIN - 0.01, 'chaser pushed off the goalie');
  assert.ok(Math.hypot(chaser2.x - hx, chaser2.z - hz) >= HOCKEY_SEPARATION_MIN - 0.01, 'chaser pushed off the holder');
});

// ---------- Jersey colour names ----------
test('round5 jerseys: the board label is the design colour, not a fixed RED', () => {
  assert.equal(teamColorName('#0891b2', 'RED'), 'TEAL', 'verdict #2 teal');
  assert.equal(teamColorName('#7c3aed', 'RED'), 'VIOLET', 'verdict #3 purple');
  assert.equal(teamColorName('#2563eb', 'RED'), 'ROYAL BLUE');
  assert.equal(teamColorName('#dc2626', 'BLUE'), 'SCARLET');
  assert.equal(teamColorName('#059669'), 'EMERALD');
  assert.equal(teamColorName('#d97706'), 'AMBER');
  assert.equal(teamColorName('#db2777'), 'MAGENTA');
  assert.equal(teamColorName('#ea580c'), 'BLAZE');
  assert.equal(teamColorName('#4d7c0f'), 'LIME');
  assert.equal(teamColorName('#1e40af'), 'NAVY');
  assert.equal(teamColorName('#abcdef', 'RED'), 'RED', 'unknown hex falls back to the slot');
  assert.equal(JERSEY_BASE_COLORS.length, 10, 'palette unchanged');
});

// ---------- Scoreboard ----------
function stubCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  return {
    calls,
    fillStyle: '', strokeStyle: '', lineWidth: 0, font: '', textAlign: '', textBaseline: '',
    globalAlpha: 1,
    fillRect(x, y, w, h) { calls.push(['fillRect', x, y, w, h, this.fillStyle]); },
    strokeRect(x, y, w, h) { calls.push(['strokeRect', x, y, w, h, this.strokeStyle]); },
    fillText(t, x, y) { calls.push(['fillText', String(t), x, y, this.fillStyle, this.font]); },
    stroke() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {},
    save() { calls.push(['save']); }, restore() { calls.push(['restore']); },
    translate(x, y) { calls.push(['translate', x, y]); }, rotate(a) { calls.push(['rotate', a]); },
    scale(x, y) { calls.push(['scale', x, y]); }, closePath() {},
    createRadialGradient() { return grad; },
    createLinearGradient() { return grad; },
  };
}

test('round5 scoreboard: labels + dots wear the actual jersey colours', () => {
  const ctx = stubCtx();
  drawHockeyScoreboard(ctx, 1024, 512, {
    blue: 1, red: 0, period: 'P1', clock: '2:49',
    blueColor: '#2563eb', blueName: 'ROYAL BLUE',
    redColor: '#0891b2', redName: 'TEAL',
    feed: { players: [{ x: 0, z: 0, team: 'red', role: 'C' }], puck: { x: 0, z: 0 } },
  });
  const texts = ctx.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === 'TEAL' && c[4] === '#0891b2'), 'away label is TEAL in teal');
  assert.ok(texts.some((c) => c[1] === 'ROYAL BLUE' && c[4] === '#2563eb'), 'home label is ROYAL BLUE');
  assert.ok(!texts.some((c) => c[1] === 'RED'), 'no fixed RED label');
  assert.ok(texts.some((c) => c[1] === '1' && c[4] === '#2563eb'), 'home score in home colour');
  assert.ok(texts.some((c) => c[1] === '0' && c[4] === '#0891b2'), 'away score in away colour');
});

test('round5 scoreboard: defaults keep the old BLUE/RED when no colours passed', () => {
  const ctx = stubCtx();
  drawHockeyScoreboard(ctx, 1024, 512, { blue: 2, red: 1, period: 'P2', clock: '1:00', feed: null });
  const texts = ctx.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === 'BLUE'), 'default home label');
  assert.ok(texts.some((c) => c[1] === 'RED'), 'default away label');
});

test('round5 scoreboard: goal cinematic wears the actual jersey colour', () => {
  const ctx = stubCtx();
  drawHockeyGoalCinematic(ctx, 1024, 512, {
    team: 'red', scorer: 'TEAL #11', number: 11, blue: 1, red: 1, t: 0.6,
    blueColor: '#2563eb', redColor: '#0891b2',
  });
  const texts = ctx.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === 'GOAL!'), 'GOAL! shown');
  assert.ok(texts.some((c) => c[1] === 'TEAL #11'), 'scorer named');
});

// ---------- Crowd texture ----------
test('round5 crowd: no row structure — minifies to a dark mass, not tiles', () => {
  const maps = crowdMaps(0xc0d);
  const data = maps.map.image.data;
  const size = maps.map.image.width;
  assert.equal(size, 128, '128 px crowd texture');
  // Mean brightness per 8 px row: the old version's rowWobble made whole
  // rows brighter/darker (the bands). Rows must now agree within noise.
  const rowMeans = [];
  for (let r = 0; r < 16; r++) {
    let sum = 0;
    let n = 0;
    for (let y = r * 8; y < (r + 1) * 8; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
        n++;
      }
    }
    rowMeans.push(sum / n);
  }
  const spread = Math.max(...rowMeans) - Math.min(...rowMeans);
  assert.ok(spread < 12, `row brightness spread ${spread.toFixed(1)} (old texture: > 25)`);
  const overall = rowMeans.reduce((a, b) => a + b, 0) / rowMeans.length;
  assert.ok(overall < 60, `dark arena mass (mean ${overall.toFixed(1)})`);
});

// ---------- Jersey shell ----------
test('round5 jersey shell: front draws the number + stripes, back reads straight (round 6)', () => {
  const front = stubCtx();
  drawJerseyFront(front, 512, 512, { teamColor: '#0891b2', number: 11, designName: 'Test Hoodie' });
  const texts = front.calls.filter((c) => c[0] === 'fillText');
  assert.ok(texts.some((c) => c[1] === '11'), 'roster number on the chest');
  assert.ok(texts.some((c) => c[1] === 'TH'), 'monogram until the design image lands');
  assert.ok(front.calls.some((c) => c[0] === 'fillRect' && c[5] === '#f8fafc'), 'white stripes');
  const back = stubCtx();
  drawJerseyBack(back, 256, 256, { teamColor: '#0891b2', number: 11 });
  const backTexts = back.calls.filter((c) => c[0] === 'fillText');
  assert.ok(backTexts.some((c) => c[1] === '11'), 'number on the back');
  // Round 6: the -z face does NOT flip the texture, so the old pre-mirror
  // drew the number backwards — Merlin's phone read "19" as "er".
  assert.ok(!back.calls.some((c) => c[0] === 'scale' && c[1] === -1), 'no mirror flip on the back');
});

test('round5 jersey shell: rounded proper body (Dec 16), goalie scaled up', () => {
  const shell = makeJerseyShell({ teamColor: '#7c3aed', number: 77, isGoalie: false });
  let boxes = 0;
  shell.group.traverse((o) => { if (o.isMesh && o.geometry.type === 'BoxGeometry') boxes++; });
  assert.equal(boxes, 0, 'no box torso/sleeves/cuffs/hem');
  const names = shell.group.children.map((c) => c.name);
  assert.ok(names.includes('jersey-torso-rounded'), 'rounded torso');
  assert.ok(names.includes('jersey-chest-wrap') && names.includes('jersey-back-wrap'), 'hoodie chest + number back wraps');
  assert.equal(shell.number, 77, 'roster number kept');
  shell.setColor('#0891b2');
  assert.equal(shell.teamColor, '#0891b2', 're-tint works');
  shell.setNumber(11);
  assert.equal(shell.number, 11, 'number swaps');
  const goalie = makeJerseyShell({ teamColor: '#2563eb', number: 1, isGoalie: true });
  assert.ok(Math.abs(goalie.group.scale.x - JERSEY_SHELL.goalieScale) < 0.001, 'goalie shell scaled up');
});

// ---------- Re-anchoring ----------
test('round5 re-anchor: skates + helmet follow the moved bones', () => {
  const model = new THREE.Group();
  const mk = (name, x, y, z) => {
    const o = new THREE.Object3D();
    o.name = name;
    o.position.set(x, y, z);
    model.add(o);
    return o;
  };
  const footL = mk('mixamorig:LeftFoot', 0.2, 0.16, 0);
  const footR = mk('mixamorig:RightFoot', -0.2, 0.16, 0);
  const head = mk('mixamorig:Head', 0, 1.52, 0);
  const hips = mk('mixamorig:Hips', 0, 0.92, 0);
  const group = new THREE.Group();
  group.add(model);
  const skateL = new THREE.Group();
  const skateR = new THREE.Group();
  const helmet = new THREE.Group();
  const anchors = makeAttachmentAnchors(model, group, [skateL, skateR], helmet);
  assert.equal(anchors.skates.length, 2, 'two skate anchors');
  assert.ok(anchors.helmet, 'helmet anchor');
  // Move the left foot forward + up (a stride) and tilt the head; re-anchor.
  footL.position.set(0.25, 0.30, 0.35);
  footL.rotation.set(0, 0, -0.4);
  head.position.set(0.05, 1.45, 0.10);
  head.rotation.set(0.1, 0, -0.2);
  updateAttachmentAnchors(group, anchors);
  assert.ok(Math.abs(skateL.position.x - 0.25) < 0.01, 'skate follows the foot x');
  assert.ok(Math.abs(skateL.position.y - 0.30) < 0.01, 'skate follows the foot y');
  assert.ok(Math.abs(skateL.position.z - 0.35) < 0.01, 'skate follows the foot z');
  assert.ok(Math.abs(skateL.quaternion.z - 0) > 0.05 || Math.abs(skateL.quaternion.w - 1) > 0.01, 'skate pitches with the foot');
  assert.ok(Math.abs(helmet.position.x - 0.05) < 0.01, 'helmet follows the head');
  assert.ok(Math.abs(helmet.position.y - (1.45 + 0.09)) < 0.01, 'helmet raised above the head bone');
});

test('round5 bone cache: pose adds to the rest rotation, hips drop along down', () => {
  const model = new THREE.Group();
  const hips = new THREE.Object3D();
  hips.name = 'mixamorig:Hips';
  hips.position.set(0, 0.92, 0);
  hips.rotation.set(1.57, 0, 0); // Mixamo rest rotation
  model.add(hips);
  const group = new THREE.Group();
  group.add(model);
  const cache = cachePlayerBones(model, 1.8);
  assert.ok(cache, 'cache built');
  assert.deepEqual(cache.restRot.Hips, [1.57, 0, 0], 'rest rotation kept');
  applyPlayerPose(cache, { bones: { Hips: [0, 0, -0.06] }, hipsDrop: 0.035 });
  assert.ok(Math.abs(hips.rotation.x - 1.57) < 1e-9, 'rest rotation preserved');
  assert.ok(Math.abs(hips.rotation.z - -0.06) < 1e-9, 'pose added on top');
});
