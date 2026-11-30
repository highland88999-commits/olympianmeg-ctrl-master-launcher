// lib/sports/hockey-animation.js — procedural skating animation (Hockey Round 5).
//
// The Tripo GLBs carry NO animation clips (animations: []), so the limbs can
// only move if we drive the bones ourselves. This module computes a full
// bone pose from a player's state (speed, turn, role, shot, goalie save) —
// pure functions of their inputs, no THREE, no DOM, so node tests can pin
// every number. The page applies the pose to the cached bones each frame and
// re-anchors the helmet + skates from the moved bones (see
// hockey-player-look.js).
//
// BONE CONVENTIONS — measured in node on the real GLBs (glb_bones5, round 5,
// both the field player and the goalie, Mixamo 65-bone rig): a bone's local
// X axis is the model's +Z (forward, toe direction) and its local Z axis is
// the model's +X (sideways; the model's LEFT is +x). So, rotating a bone by
// +0.3 rad about local X moves its descendant sideways, and +0.3 about local
// Z moves it forward/back. The signs below were all verified by rotating
// each bone and reading where the foot/hand/head actually went:
//   hip swing fwd/back  = UpLeg.rotation.z — NEGATIVE swings the foot FORWARD
//   knee flex (shin back)= Leg.rotation.z — POSITIVE
//   hip abduction       = UpLeg.rotation.x — POSITIVE swings the foot OUT
//   arm swing fwd/back  = Arm.rotation.z — NEGATIVE swings the hand FORWARD
//   arm raise           = Arm.rotation.x — POSITIVE raises the hand
//   elbow flex          = ForeArm.rotation.z — POSITIVE
//   spine lean forward  = Spine.rotation.z — NEGATIVE (chest toward +z)
//   spine lean sideways = Spine.rotation.x — POSITIVE leans the head RIGHT
//                         (toward -x; the model's left is +x)
//   hips yaw (stop)     = Hips.rotation.y
//
// GROUNDING (research: hockey-positions-and-movement report + the 32-team
// YouTube pass): the universal base is a low crouch — knees/ankles ~45 deg,
// shoulders-knees-toes in one line, chest over knees, weight on the balls of
// the feet. The stride is a sideways push off the inside edge (35-40 deg
// toe-out), a glide, and a low circular recovery; crossovers lean from the
// hips; a hockey stop rotates the hips 90 deg with staggered skates;
// acceleration is short choppy first strides. Defencemen skate backwards
// facing the play; goalies live in stance / butterfly / T-push-shuffle.
// Shots share weight-transfer -> stick flex -> release -> follow-through.

// The stick lives on the model's LEFT side (page makeStick: x +0.45), so
// the LEFT arm is the stick arm and the RIGHT arm swings free.
export const STICK_ARM = 'Left';
export const FREE_ARM = 'Right';

// Stride length (m per full leg cycle) grows with speed: short choppy
// strides at acceleration, long gliding strides at full speed.
export function strideLengthFor(speed) {
  const s = Math.max(0, speed);
  return 1.0 + Math.min(s, 9) * 0.08;
}

/**
 * Advance a skater's stride phase. `signedSpeed` is positive skating
 * forward, negative skating backwards (a defenceman backskating); the phase
 * runs backwards with it, so the legs push the right way.
 */
export function advanceSkatePhase(phase, signedSpeed, dt) {
  if (!Number.isFinite(phase) || !Number.isFinite(signedSpeed) || !(dt > 0)) return phase;
  const len = strideLengthFor(Math.abs(signedSpeed));
  return phase + (2 * Math.PI * signedSpeed * dt) / len;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// Shot durations (s) — the same numbers the page's stick animation uses.
export const SHOT_DURATIONS = { wrist: 0.3, backhand: 0.4, slap: 0.55 };

/**
 * Compute a full bone pose.
 * @param {object} p
 * @param {number} p.phase - stride phase (radians; advanced by advanceSkatePhase)
 * @param {number} p.speed - m/s (0 = standing)
 * @param {number} [p.turnRate=0] - yaw rate rad/s; positive = turning LEFT
 * @param {string} [p.role='C'] - roster role; 'G' is the goalie pose
 * @param {boolean} [p.backwards=false] - skating backwards facing the play
 * @param {number} [p.stopping=0] - 0..1 hockey-stop amount
 * @param {number} [p.stopDir=1] - -1 stop to the left, +1 to the right
 * @param {{kind:string,u:number}|null} [p.shot=null] - shot in progress, u 0..1
 * @param {boolean} [p.celebrate=false] - scorer celebrating during the cinematic
 * @param {number} [p.puckX=0] - goalie only: puck x across the goal mouth, -1..1
 * @param {number} [p.saveU=0] - goalie only: 0..1 butterfly amount
 * @param {number} [p.time=0] - seconds, for the idle sway
 * @returns {{ bones: Record<string,[number,number,number]>, hipsDrop: number }}
 *   bones maps Mixamo base names (LeftUpLeg, Spine, ...) to [rx, ry, rz].
 *   hipsDrop is rendered metres the hips sit below the rest pose (the page
 *   divides by the model scale and applies it to the Hips bone's y).
 */
export function computeSkatePose(p) {
  const phase = Number.isFinite(p.phase) ? p.phase : 0;
  const speed = Math.max(0, Number.isFinite(p.speed) ? p.speed : 0);
  const turnRate = Number.isFinite(p.turnRate) ? p.turnRate : 0;
  const role = p.role || 'C';
  const backwards = !!p.backwards;
  const stopping = clamp(Number.isFinite(p.stopping) ? p.stopping : 0, 0, 1);
  const stopDir = (Number.isFinite(p.stopDir) ? p.stopDir : 1) >= 0 ? 1 : -1;
  const shot = p.shot && SHOT_DURATIONS[p.shot.kind] ? p.shot : null;
  const shotU = shot ? clamp(shot.u, 0, 1) : 0;
  const celebrate = !!p.celebrate;
  const time = Number.isFinite(p.time) ? p.time : 0;
  const isGoalie = role === 'G';

  const bones = {};
  const set = (name, rx, ry, rz) => { bones[name] = [rx, ry, rz]; };
  let stopYaw = 0;
  let shotYaw = 0;

  // ---- Base crouch (everyone, always) ----
  // Hips + spine lean forward, knees bent, weight over the balls of the feet.
  let spineZ = -0.14;
  let hipsZ = -0.06;
  let kneeBase = 0.42;
  let thighBase = -0.28;
  let hipsDrop = 0.035;
  if (backwards) {
    // Backskating: more upright, stick out toward the play, wider base.
    spineZ = -0.05;
    hipsZ = -0.03;
    thighBase = -0.20;
    kneeBase = 0.48;
  }

  // ---- Stride ----
  // swing grows with speed; the legs alternate (right = phase + PI).
  const moving = speed > 0.5 && stopping < 0.5;
  const swing = moving ? clamp(0.12 + speed * 0.045, 0.12, 0.5) : 0;
  const sinL = Math.sin(phase);
  const sinR = Math.sin(phase + Math.PI);
  // Knee flexes most mid-recovery (leg swinging forward through the air),
  // extends on the push. cos(phase) peaks at the recovery.
  const kneeL = kneeBase + (moving ? 0.30 * (0.5 + 0.5 * Math.cos(phase)) : 0);
  const kneeR = kneeBase + (moving ? 0.30 * (0.5 + 0.5 * Math.cos(phase + Math.PI)) : 0);
  let upLegLZ = thighBase - swing * sinL;
  let upLegRZ = thighBase - swing * sinR;
  let upLegLX = backwards ? 0.08 : 0;
  let upLegRX = backwards ? -0.08 : 0;
  // Toe-out on the push: the driving foot turns out 35-40 deg at the
  // bottom of the push (when that leg is back).
  let footLZ = 0.10;
  let footRZ = 0.10;
  if (moving) {
    footLZ = 0.10 + 0.25 * Math.max(0, -sinL);
    footRZ = 0.10 + 0.25 * Math.max(0, -sinR);
  }

  // ---- Turns: lean in from the hips, crossover step ----
  // turnRate > 0 = turning left. Lean left = spine.rotation.x NEGATIVE
  // (positive X leans the head right). Outside leg crosses in, inside leg
  // pushes out.
  const turn = clamp(turnRate * 0.12, -0.25, 0.25);
  const cross = clamp(turnRate * 0.08, -0.2, 0.2);
  const spineX = -turn;
  const hipsYaw = clamp(turnRate * 0.05, -0.15, 0.15);
  upLegLX += -cross;
  upLegRX += cross;
  // More forward lean at speed.
  spineZ -= Math.min(speed * 0.008, 0.07);

  // ---- Hockey stop: hips rotate 90 deg, skates staggered ----
  if (stopping > 0) {
    const s = smoothstep(stopping);
    // Hips face the stop direction; legs stagger (one forward, one back).
    stopYaw = stopDir * (Math.PI / 2) * s;
    upLegLZ = thighBase - 0.45 * s;
    upLegRZ = thighBase + 0.30 * s;
    footLZ = 0.10 + 0.5 * s;
    footRZ = 0.10 + 0.5 * s;
    hipsDrop += 0.05 * s;
  }

  // ---- Arms ----
  // Stick arm (left) holds the stick: base pose (-0.60, -0.65) puts the hand
  // 0.07 m from the stick grip on the real GLB (measured in node, round 5).
  // Free arm (right) hangs and swings opposite the same-side leg.
  const armSwing = moving ? clamp(0.10 + speed * 0.03, 0.10, 0.35) : 0;
  let stickArmX = -0.60;
  let stickArmY = 0;
  let stickArmZ = -0.65 - (moving ? 0.12 * armSwing * sinR : 0);
  let stickForeZ = 0.10;
  let freeArmX = -0.90;
  let freeArmY = 0;
  let freeArmZ = moving ? -armSwing * sinL : -0.05;
  let freeForeZ = 0.20;
  if (backwards) {
    // Stick out in front, both hands toward the play.
    stickArmZ = -0.85;
    stickForeZ = 0.25;
    freeArmZ = -0.45;
  }

  // ---- Shot (stick arm + weight transfer) ----
  if (shot) {
    const kind = shot.kind;
    // Windup 0-0.35, release 0.35-0.6, follow-through 0.6-1.
    const wind = smoothstep(shotU / 0.35);
    const rel = smoothstep((shotU - 0.35) / 0.25);
    const fol = smoothstep((shotU - 0.6) / 0.4);
    // Windup raises the stick back (hand up + back); release snaps it
    // forward; follow-through carries it across the body.
    const windX = kind === 'slap' ? 0.75 : kind === 'backhand' ? 0.20 : 0.15;
    const windZ = kind === 'slap' ? 0.60 : kind === 'backhand' ? 0.55 : 0.25;
    const relZ = kind === 'backhand' ? -0.45 : -0.60;
    stickArmZ = -0.65 + windZ * wind * (1 - rel) + relZ * rel - 0.10 * fol;
    stickArmX = -0.60 + windX * wind * (1 - rel) + 0.10 * rel - 0.05 * fol;
    if (kind === 'backhand') stickArmY = -0.25 * fol;
    stickForeZ = 0.10 + 0.30 * wind * (1 - rel);
    // Weight transfer: hips yaw to the back foot on windup, unwind on release.
    shotYaw = (kind === 'backhand' ? -1 : 1) * (0.22 * wind * (1 - rel) - 0.15 * rel);
    // Free arm counter-balances: swings back on the release.
    freeArmZ = -0.05 - 0.30 * rel + 0.15 * wind * (1 - rel);
    spineZ -= 0.06 * wind * (1 - rel);
    hipsDrop += 0.03 * wind * (1 - rel);
  }

  // ---- Celebration (scorer, goal cinematic) ----
  if (celebrate) {
    stickArmX = 0.55;
    stickArmZ = -0.20;
    stickForeZ = 0.25;
    freeArmX = 0.55;
    freeArmZ = 0.20;
    freeForeZ = 0.25;
    spineZ = -0.05;
    hipsDrop = 0.02 + 0.03 * Math.abs(Math.sin(time * 6));
  }

  // ---- Idle sway (standing): a glance around, no T-pose ----
  let neckY = 0;
  if (!moving && !celebrate && !shot) {
    neckY = 0.12 * Math.sin(time * 0.5 + phase);
    freeArmZ = -0.05 + 0.03 * Math.sin(time * 0.8 + phase);
  }

  if (isGoalie) return goaliePose(p);

  // ---- Assemble the skater pose ----
  const hipsYawTotal = hipsYaw + stopYaw + shotYaw;
  set('Hips', 0, hipsYawTotal, hipsZ);
  set('Spine', spineX, 0, spineZ);
  set('Spine1', spineX * 0.5, 0, spineZ * 0.5);
  set('Spine2', 0, 0, spineZ * 0.3);
  set('Neck', 0, neckY, 0.04);
  set('Head', 0, 0, 0);
  set('LeftUpLeg', upLegLX, 0, upLegLZ);
  set('RightUpLeg', upLegRX, 0, upLegRZ);
  set('LeftLeg', 0, 0, kneeL);
  set('RightLeg', 0, 0, kneeR);
  set('LeftFoot', 0, 0, footLZ);
  set('RightFoot', 0, 0, footRZ);
  set('LeftShoulder', 0, 0, 0);
  set('RightShoulder', 0, 0, 0);
  set('LeftArm', stickArmX, stickArmY, stickArmZ);
  set('RightArm', freeArmX, freeArmY, freeArmZ);
  set('LeftForeArm', 0, 0, stickForeZ);
  set('RightForeArm', 0, 0, freeForeZ);
  // Hips bob: the supporting leg sets the height; the bob reads as skating.
  if (moving) hipsDrop += 0.02 * Math.abs(Math.cos(phase));
  return { bones, hipsDrop };
}

/**
 * Goalie pose: stance / butterfly / T-push-shuffle. The goalie tracks the
 * puck across the mouth (puckX -1..1) and drops into the butterfly when a
 * shot is coming (saveU 0..1). Same return shape as computeSkatePose.
 */
export function goaliePose(p) {
  const phase = Number.isFinite(p.phase) ? p.phase : 0;
  const speed = Math.max(0, Number.isFinite(p.speed) ? p.speed : 0);
  const puckX = clamp(Number.isFinite(p.puckX) ? p.puckX : 0, -1, 1);
  const saveU = clamp(Number.isFinite(p.saveU) ? p.saveU : 0, 0, 1);
  const time = Number.isFinite(p.time) ? p.time : 0;
  const bones = {};
  const set = (name, rx, ry, rz) => { bones[name] = [rx, ry, rz]; };

  // Stance: low, wide, square to the puck.
  const stance = 1 - saveU;
  let hipsDrop = 0.08 * stance + 0.22 * saveU;
  const thighBase = -0.30;
  const kneeBase = 0.55;
  // Shuffle: the legs scissor a little as the goalie tracks side to side.
  const shuffle = 0.12 * Math.sin(phase) * Math.min(speed / 3, 1);
  const trackYaw = puckX * 0.18;
  // Butterfly: knees splay wide, shins flat on the ice, torso up.
  const splay = 0.18 * stance + 0.48 * saveU;
  const knee = kneeBase * stance + 0.95 * saveU;
  const spineZ = -0.16 * stance - 0.04 * saveU;
  const upLegLZ = thighBase - 0.05 * stance + shuffle;
  const upLegRZ = thighBase - 0.05 * stance - shuffle;
  set('Hips', 0, trackYaw, -0.05);
  set('Spine', 0, 0, spineZ);
  set('Spine1', 0, 0, spineZ * 0.5);
  set('Spine2', 0, 0, spineZ * 0.3);
  set('Neck', 0, -trackYaw * 0.5, 0.02);
  set('Head', 0, 0, 0);
  set('LeftUpLeg', splay, 0, upLegLZ);
  set('RightUpLeg', -splay, 0, upLegRZ);
  set('LeftLeg', 0, 0, knee);
  set('RightLeg', 0, 0, knee);
  set('LeftFoot', 0, 0, 0.15 * stance + 0.45 * saveU);
  set('RightFoot', 0, 0, 0.15 * stance + 0.45 * saveU);
  set('LeftShoulder', 0, 0, 0);
  set('RightShoulder', 0, 0, 0);
  // Glove (left) and blocker/stick (right) held out in front, low.
  set('LeftArm', -0.75 * stance - 0.45 * saveU, 0, -0.45);
  set('RightArm', -0.85 * stance - 0.45 * saveU, 0, -0.35);
  set('LeftForeArm', 0, 0, 0.45);
  set('RightForeArm', 0, 0, 0.35);
  // Idle tracking sway.
  if (speed < 0.5 && saveU < 0.1) {
    hipsDrop += 0.01 * Math.sin(time * 1.1 + phase);
  }
  return { bones, hipsDrop };
}
