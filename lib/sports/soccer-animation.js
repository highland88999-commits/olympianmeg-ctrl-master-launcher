// lib/sports/soccer-animation.js — procedural soccer animation (pure, node-tested).
//
// The Tripo GLBs carry NO animation clips (animations: []), so the limbs can
// only move if we drive the bones ourselves. This module computes a full
// bone pose from a player's state — pure functions of their inputs, no THREE,
// no DOM, so node tests can pin every number. The page applies the pose to
// the cached bones each frame (see hockey-player-look.js cachePlayerBones /
// applyPlayerPose — the soccer GLBs are the same Mixamo 65-bone rig as
// hockey, so the same cache + apply path works).
//
// Same pattern as lib/sports/hockey-animation.js — read it first. Soccer
// runs, it does not skate: upright torso with a slight forward lean that
// grows with speed, high knee lift on the recovery, arms pumping bent at
// the elbow opposite the legs, heel-strike / toe-off feet. The kick is a
// plant + swing (wind-up, strike, follow-through) on the RIGHT foot; the
// goalie is a ready stance that shuffles, tracks the ball across the
// mouth, and dives toward it.
//
// BONE CONVENTIONS — measured in node on the real GLBs (round 5, hockey;
// re-verified on the soccer GLBs this round — same rig):
//   hip swing fwd/back  = UpLeg.rotation.z — NEGATIVE swings the foot FORWARD
//   knee flex (shin back)= Leg.rotation.z — POSITIVE
//   hip abduction       = UpLeg.rotation.x — POSITIVE swings the foot OUT
//   arm swing fwd/back  = Arm.rotation.z — NEGATIVE swings the hand FORWARD
//   arm raise           = Arm.rotation.x — POSITIVE raises the hand
//   elbow flex          = ForeArm.rotation.z — POSITIVE
//   spine lean forward  = Spine.rotation.z — NEGATIVE (chest toward +z)
//   spine lean sideways = Spine.rotation.x — POSITIVE leans the head RIGHT
//                         (toward -x; the model's left is +x)
//   hips yaw            = Hips.rotation.y

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(t) {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// Stride length (m per full leg cycle) grows with speed: short choppy
// steps at a jog, long strides at a sprint.
export function strideLengthForRun(speed) {
  const s = Math.max(0, speed);
  return 1.6 + Math.min(s, 11) * 0.12;
}

/**
 * Advance a runner's stride phase. The phase runs with speed, so the legs
 * cycle the right way and stand still when the player stands still.
 */
export function advanceRunPhase(phase, speed, dt) {
  if (!Number.isFinite(phase) || !Number.isFinite(speed) || !(dt > 0)) return phase;
  const len = strideLengthForRun(Math.abs(speed));
  return phase + (2 * Math.PI * speed * dt) / len;
}

/**
 * Compute a full bone pose for an outfield player.
 * @param {object} p
 * @param {number} p.phase - stride phase (radians; advanced by advanceRunPhase)
 * @param {number} p.speed - m/s (0 = standing)
 * @param {number} [p.kickU=0] - 0..1 kick in progress (1 = just struck, decays to 0)
 * @param {boolean} [p.celebrate=false] - scorer celebrating (arms-out run)
 * @param {boolean} [p.sliding=false] - slide tackle in progress (body low, legs out)
 * @param {number} [p.time=0] - seconds, for the idle sway
 * @returns {{ bones: Record<string,[number,number,number]>, hipsDrop: number }}
 */
export function computeRunPose(p) {
  const phase = Number.isFinite(p.phase) ? p.phase : 0;
  const speed = Math.max(0, Number.isFinite(p.speed) ? p.speed : 0);
  const kickU = clamp(Number.isFinite(p.kickU) ? p.kickU : 0, 0, 1);
  const celebrate = !!p.celebrate;
  const sliding = !!p.sliding;
  const time = Number.isFinite(p.time) ? p.time : 0;

  const bones = {};
  const set = (name, rx, ry, rz) => { bones[name] = [rx, ry, rz]; };

  // ---- Base run posture (upright, slight lean that grows with speed) ----
  let spineZ = -0.06 - Math.min(speed * 0.01, 0.08);
  let hipsZ = -0.03;
  let kneeBase = 0.25;
  let thighBase = -0.12;
  let hipsDrop = 0.02;

  // ---- Stride ----
  // Swing grows with speed; the legs alternate (right = phase + PI).
  // Knee flexes most mid-recovery (leg swinging forward through the air).
  const moving = speed > 0.5;
  const swing = moving ? clamp(0.15 + speed * 0.05, 0.15, 0.62) : 0;
  const sinL = Math.sin(phase);
  const sinR = Math.sin(phase + Math.PI);
  const kneeL = kneeBase + (moving ? 0.55 * (0.5 + 0.5 * Math.cos(phase)) : 0);
  const kneeR = kneeBase + (moving ? 0.55 * (0.5 + 0.5 * Math.cos(phase + Math.PI)) : 0);
  let upLegLZ = thighBase - swing * sinL;
  let upLegRZ = thighBase - swing * sinR;
  // Heel-strike / toe-off: the foot points as the leg leaves the ground
  // (leg back) and flattens as it lands (leg forward).
  let footLZ = 0.05 + (moving ? 0.30 * Math.max(0, -sinL) : 0);
  let footRZ = 0.05 + (moving ? 0.30 * Math.max(0, -sinR) : 0);

  // ---- Arms: bent elbows pumping opposite the legs ----
  // Left arm is forward when the RIGHT leg is forward.
  const armSwing = moving ? clamp(0.12 + speed * 0.03, 0.12, 0.38) : 0;
  let leftArmX = -0.55;
  let leftArmZ = -armSwing * sinR - 0.05;
  let rightArmX = -0.55;
  let rightArmZ = -armSwing * sinL - 0.05;
  let leftForeZ = 0.65;
  let rightForeZ = 0.65;

  // ---- Kick (RIGHT foot): wind-up 0-0.35, strike 0.35-0.6, follow 0.6-1 ----
  // The envelope fades the override out at the end so the run pose resumes
  // without a pop when kickU reaches 0.
  let hipsYaw = 0;
  let kneeR2 = kneeR;
  if (kickU > 0) {
    const wind = smoothstep(kickU / 0.35);
    const rel = smoothstep((kickU - 0.35) / 0.25);
    const fol = smoothstep((kickU - 0.6) / 0.4);
    const env = 1 - smoothstep((kickU - 0.85) / 0.15);
    // Kicking leg: back on wind-up, snaps forward on the strike, carries
    // through and settles; knee bent on wind-up, extended on the strike.
    const kickUpLegZ = 0.55 * wind * (1 - rel) - 0.85 * rel * (1 - fol) - 0.15 * fol;
    const kickKneeZ = 0.90 * wind * (1 - rel) + 0.15 * rel;
    upLegRZ = upLegRZ * (1 - env) + kickUpLegZ * env;
    // Blend the knee from the run value to the kick value.
    kneeR2 = kneeR * (1 - env) + kickKneeZ * env;
    // Plant leg: firm, slight bend, holds the body up.
    upLegLZ = upLegLZ * (1 - env) + 0.10 * env;
    // Weight transfer: hips yaw to the back foot on wind-up, unwind on release.
    hipsYaw = 0.18 * wind * (1 - rel) - 0.12 * rel;
    // Torso: leans back on wind-up, drives forward through the strike.
    spineZ += 0.10 * wind * (1 - rel) - 0.14 * rel;
    // Balance arm (left) swings out on the strike.
    leftArmZ = leftArmZ * (1 - env) + (-0.05 - 0.40 * rel + 0.20 * wind * (1 - rel)) * env;
    leftArmX = leftArmX * (1 - env) + (-0.55 - 0.30 * rel) * env;
    hipsDrop += 0.04 * wind * (1 - rel);
  }

  // ---- Celebration (scorer, goal cinematic): arms-out run ----
  if (celebrate) {
    leftArmX = 0.55;
    leftArmZ = -0.20;
    rightArmX = 0.55;
    rightArmZ = 0.20;
    leftForeZ = 0.25;
    rightForeZ = 0.25;
    spineZ = -0.05;
    hipsDrop = 0.02 + 0.03 * Math.abs(Math.sin(time * 6));
  }

  // ---- Slide tackle: body low and long, legs out in front ----
  if (sliding) {
    hipsDrop = 0.32;
    upLegLZ = -0.85;
    upLegRZ = -0.85;
    footLZ = 0.30;
    footRZ = 0.30;
    spineZ = 0.30;
    leftArmX = -0.20;
    leftArmZ = 0.60;
    rightArmX = -0.20;
    rightArmZ = -0.60;
    leftForeZ = 0.20;
    rightForeZ = 0.20;
  }

  // ---- Idle sway (standing): arms hang, a glance around, no T-pose ----
  let neckY = 0;
  if (!moving && !celebrate && !sliding && kickU <= 0) {
    neckY = 0.12 * Math.sin(time * 0.5 + phase);
    leftArmZ = -0.05 + 0.03 * Math.sin(time * 0.8 + phase);
    rightArmZ = -0.05 + 0.03 * Math.sin(time * 0.8 + phase + 1);
    leftForeZ = 0.15;
    rightForeZ = 0.15;
  }

  // ---- Assemble the run pose ----
  set('Hips', 0, hipsYaw, hipsZ);
  set('Spine', 0, 0, spineZ);
  set('Spine1', 0, 0, spineZ * 0.5);
  set('Spine2', 0, 0, spineZ * 0.3);
  set('Neck', 0, neckY, 0.04);
  set('Head', 0, 0, 0);
  set('LeftUpLeg', 0, 0, upLegLZ);
  set('RightUpLeg', 0, 0, upLegRZ);
  set('LeftLeg', 0, 0, kneeL);
  set('RightLeg', 0, 0, kneeR2);
  set('LeftFoot', 0, 0, footLZ);
  set('RightFoot', 0, 0, footRZ);
  set('LeftShoulder', 0, 0, 0);
  set('RightShoulder', 0, 0, 0);
  set('LeftArm', leftArmX, 0, leftArmZ);
  set('RightArm', rightArmX, 0, rightArmZ);
  set('LeftForeArm', 0, 0, leftForeZ);
  set('RightForeArm', 0, 0, rightForeZ);
  // Hips bob: the supporting leg sets the height; the bob reads as running.
  if (moving && !sliding) hipsDrop += 0.025 * Math.abs(Math.cos(phase));
  return { bones, hipsDrop };
}

/**
 * Goalie pose: ready stance / shuffle / dive. The keeper tracks the ball
 * across the mouth (ballX -1..1, in the keeper's own left/right frame) and
 * dives toward it when a shot is coming (saveU 0..1, diveX -1..1: the ball's
 * lateral offset in the keeper's local frame, model's left is +x).
 * Same return shape as computeRunPose.
 */
export function goaliePoseSoccer(p) {
  const phase = Number.isFinite(p.phase) ? p.phase : 0;
  const speed = Math.max(0, Number.isFinite(p.speed) ? p.speed : 0);
  const ballX = clamp(Number.isFinite(p.ballX) ? p.ballX : 0, -1, 1);
  const saveU = clamp(Number.isFinite(p.saveU) ? p.saveU : 0, 0, 1);
  const diveX = clamp(Number.isFinite(p.diveX) ? p.diveX : 0, -1, 1);
  const time = Number.isFinite(p.time) ? p.time : 0;
  const bones = {};
  const set = (name, rx, ry, rz) => { bones[name] = [rx, ry, rz]; };

  // Ready stance: low, square to the ball, weight on the balls of the feet.
  const stance = 1 - saveU;
  let hipsDrop = 0.10 * stance + 0.30 * saveU;
  const thighBase = -0.25;
  const kneeBase = 0.55;
  // Shuffle: the legs scissor a little as the keeper tracks side to side.
  const shuffle = 0.12 * Math.sin(phase) * Math.min(speed / 3, 1);
  const trackYaw = ballX * 0.15;
  // Dive: body rolls toward the ball side, arms reach that way, the
  // dive-side leg extends and the other trails.
  const spineX = -0.50 * saveU * diveX;
  const spineZ = -0.16 * stance - 0.02 * saveU;
  const splay = 0.10 * stance + 0.35 * saveU;
  const knee = kneeBase * stance + 0.30 * saveU;
  const upLegLZ = thighBase - 0.05 * stance + shuffle - 0.50 * saveU * Math.max(0, diveX);
  const upLegRZ = thighBase - 0.05 * stance - shuffle - 0.50 * saveU * Math.max(0, -diveX);
  set('Hips', 0, trackYaw, -0.05);
  set('Spine', spineX, 0, spineZ);
  set('Spine1', spineX * 0.5, 0, spineZ * 0.5);
  set('Spine2', 0, 0, spineZ * 0.3);
  set('Neck', 0, -trackYaw * 0.5, 0.02);
  set('Head', 0, 0, 0);
  set('LeftUpLeg', splay, 0, upLegLZ);
  set('RightUpLeg', -splay, 0, upLegRZ);
  set('LeftLeg', 0, 0, knee);
  set('RightLeg', 0, 0, knee);
  set('LeftFoot', 0, 0, 0.15 * stance + 0.40 * saveU);
  set('RightFoot', 0, 0, 0.15 * stance + 0.40 * saveU);
  set('LeftShoulder', 0, 0, 0);
  set('RightShoulder', 0, 0, 0);
  // Hands out in front, low — reaching toward the dive side on a save.
  const armX = -0.70 * stance + 0.30 * saveU;
  set('LeftArm', armX, 0, -0.40 - 0.30 * saveU * Math.max(0, diveX));
  set('RightArm', armX, 0, -0.40 - 0.30 * saveU * Math.max(0, -diveX));
  set('LeftForeArm', 0, 0, 0.40);
  set('RightForeArm', 0, 0, 0.40);
  // Idle tracking sway.
  if (speed < 0.5 && saveU < 0.1) {
    hipsDrop += 0.01 * Math.sin(time * 1.1 + phase);
  }
  return { bones, hipsDrop };
}
