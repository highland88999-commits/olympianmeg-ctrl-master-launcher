// lib/sports/volleyball-animation.js — procedural volleyball poses
// (pure). Same measured Mixamo conventions as dodgeball/hockey:
// hanging arm ≈ Arm.rotation.x -0.9, arm swing fwd = rotation.z
// negative, elbow flex = ForeArm.rotation.z positive, hip swing fwd
// = UpLeg.rotation.z negative, knee flex positive.
// No T-pose ever (Merlin Dec 16): idle is a beach ready stance —
// knees bent, weight forward, arms down with forearms up as a
// platform. Run cycle pumps arms/legs; bump joins the platform low;
// set puts hands up at the forehead; spike cocks then whips the
// hitting arm; serve tosses and swings; celebrate throws hands up.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

export const VOLLEY_ACTION_DURATIONS = {
  bump: 0.45, set: 0.5, spike: 0.6, serve: 0.7, hit: 0.45, celebrate: 1.2,
};

/**
 * @param {object} p
 * @param {number} p.speed metres/sec ground speed
 * @param {number} p.phase run-cycle phase (radians, advances with speed)
 * @param {number} p.time seconds (idle sway)
 * @param {string|null} p.action bump|set|spike|serve|hit|celebrate
 * @param {number} p.actionU 0..1 progress through the action
 */
export function computeVolleyPose(p = {}) {
  const speed = Math.max(0, p.speed || 0);
  const phase = p.phase || 0;
  const time = p.time || 0;
  const action = p.action || null;
  const u = clamp(p.actionU || 0, 0, 1);
  const moving = speed > 0.5 && !action;
  const swing = moving ? clamp(0.2 + speed * 0.08, 0.2, 0.65) : 0;
  const sL = Math.sin(phase);
  const sR = Math.sin(phase + Math.PI);

  // Ready stance.
  let hipsDrop = 0.1;
  let spineZ = -0.2;
  let spineX = 0;
  let upL = -0.3 - swing * sL;
  let upR = -0.3 - swing * sR;
  let kneeL = 0.5 + (moving ? 0.55 * (0.5 + 0.5 * Math.cos(phase)) : 0.03 * Math.sin(time * 2));
  let kneeR = 0.5 + (moving ? 0.55 * (0.5 + 0.5 * Math.cos(phase + Math.PI)) : -0.03 * Math.sin(time * 2));
  // Arms down, forearms raised together — the passing platform.
  let armLX = -0.72, armLZ = -0.42, foreL = 0.85;
  let armRX = -0.72, armRZ = -0.42, foreR = 0.85;
  if (moving) {
    armLZ = -0.2 - swing * 0.85 * sR;
    armRZ = -0.2 - swing * 0.85 * sL;
    foreL = 0.95; foreR = 0.95;
    hipsDrop = 0.04;
    spineZ = -0.26;
  }

  if (action === 'bump' || action === 'hit') {
    const k = Math.sin(Math.PI * u);
    // Platform swings up from the knees to meet the ball.
    armLX = -0.72 + 0.15 * k; armRX = -0.72 + 0.15 * k;
    armLZ = -0.42 - 0.85 * k; armRZ = -0.42 - 0.85 * k;
    foreL = 0.85 - 0.55 * k; foreR = 0.85 - 0.55 * k;
    hipsDrop += 0.1 * (1 - k);
    spineZ -= 0.14 * k;
  } else if (action === 'set') {
    const k = Math.sin(Math.PI * u);
    // Hands up at the forehead, elbows out, push through.
    armLX = -0.72 + 1.15 * k; armRX = -0.72 + 1.15 * k;
    armLZ = -0.42 - 0.75 * k; armRZ = -0.42 - 0.75 * k;
    foreL = 0.85 + 0.75 * k; foreR = 0.85 + 0.75 * k;
    hipsDrop += 0.08 * (1 - k) - 0.05 * k;
    spineZ += 0.1 * k;
  } else if (action === 'spike' || action === 'serve') {
    const wind = smooth(u / 0.45);
    const rel = smooth((u - 0.45) / 0.3);
    const fol = smooth((u - 0.75) / 0.25);
    // Hitting (right) arm: cock back high, whip down through the ball.
    armRX = -0.72 + 1.9 * wind * (1 - rel) - 0.4 * rel;
    armRZ = -0.42 + 0.5 * wind * (1 - rel) - 1.5 * rel + 0.3 * fol;
    foreR = 0.85 + 0.9 * wind * (1 - rel) - 0.5 * rel;
    // Toss / counter arm reaches up then pulls down.
    armLX = -0.72 + 1.3 * wind * (1 - rel) - 0.2 * rel;
    armLZ = -0.42 - 0.9 * wind * (1 - rel) + 0.2 * rel;
    foreL = 0.85 - 0.4 * wind;
    spineZ += -0.18 * wind * (1 - rel) + 0.22 * rel;
    hipsDrop += 0.12 * wind * (1 - rel) - 0.06 * rel;
    upL -= 0.25 * rel; upR += 0.3 * rel;
    kneeL += 0.3 * wind * (1 - rel); kneeR += 0.3 * wind * (1 - rel);
  } else if (action === 'celebrate') {
    const k = Math.sin(Math.PI * Math.min(1, u * 1.15));
    armLX = -0.72 + 2.0 * k; armRX = -0.72 + 2.0 * k;
    armLZ = -0.42 - 0.3 * k; armRZ = -0.42 - 0.3 * k;
    foreL = 0.85 - 0.6 * k; foreR = 0.85 - 0.6 * k;
    hipsDrop -= 0.08 * k;
    spineZ += 0.12 * k;
  }

  const bones = {
    Hips: [0, 0, -0.08],
    Spine: [spineX, 0, spineZ],
    Spine1: [spineX * 0.5, 0, spineZ * 0.5],
    Spine2: [0, 0, spineZ * 0.3],
    Neck: [0, action ? 0 : 0.12 * Math.sin(time * 0.7 + phase), 0.04],
    Head: [0, 0, 0],
    LeftUpLeg: [0.1, 0, upL], RightUpLeg: [-0.1, 0, upR],
    LeftLeg: [0, 0, kneeL], RightLeg: [0, 0, kneeR],
    LeftFoot: [0, 0, 0.16], RightFoot: [0, 0, 0.16],
    LeftShoulder: [0, 0, 0], RightShoulder: [0, 0, 0],
    LeftArm: [armLX, 0, armLZ], RightArm: [armRX, 0, armRZ],
    LeftForeArm: [0, 0, foreL], RightForeArm: [0, 0, foreR],
  };
  return { bones, hipsDrop };
}
