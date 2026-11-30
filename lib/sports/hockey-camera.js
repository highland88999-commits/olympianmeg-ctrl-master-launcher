// lib/sports/hockey-camera.js — hockey follow-camera rigs (Hockey Round 3).
// Pure geometry: no THREE, no DOM, so node tests can pin the numbers.
//
// Why this exists: the round-2 camera sat 21.3 m from the anchor, so a
// 1.8 m player read ~8% of screen height on a phone — Merlin's verdict
// video showed players as ~6% stick-figures. A real sports-game follow
// cam puts the player at ~20% of the frame.

export const HOCKEY_PLAYER_HEIGHT_M = 1.76;

// Follow rig: tight on the anchor (the human player, or the puck while
// anyone is in the penalty box). Height/back/ahead in metres from the
// anchor; fov in degrees. Player at the anchor fills ~19% of the frame.
// Round 5: eased to {5.0, 7.0, 7} — the player sits lower in the frame
// with more ice ahead (verdict #3: his own player filled the middle of the
// screen at spawn); the player still fills ~17.7% of the frame.
export const HOCKEY_CAMERA_FOLLOW = { height: 5.0, back: 7.0, ahead: 7, fov: 60 };

// Cinematic rig: the round-2 wide hold on the goal end, so the jumbotron
// + goal animation stay in frame for the full 3.6 s. (Proven by the
// round-2 probe: board on screen during the cinematic, top 11–bottom 123
// at 390.) Player at the anchor fills ~8% — a wide shot, and the board
// is the subject there, not the players.
export const HOCKEY_CAMERA_CINEMATIC = { height: 16.5, back: 13.5, ahead: 6, fov: 55 };

/**
 * Camera pose for an anchor position + rig: where the camera sits and
 * where it looks. Pure data — the page lerps toward these targets.
 */
export function hockeyCameraPose(anchorX, anchorZ, rig) {
  return {
    position: { x: anchorX, y: rig.height, z: anchorZ + rig.back },
    lookAt: { x: anchorX, y: 0, z: anchorZ - rig.ahead },
    fov: rig.fov,
  };
}

/**
 * Fraction of the vertical frame a player of `playerHeight` fills when
 * standing at the anchor (the camera's closest subject, directly ahead).
 * dist is the straight-line camera→anchor distance; the vertical half-FOV
 * sets how much world height one screen height covers at that distance.
 */
export function hockeyPlayerFrameFraction(rig, playerHeight = HOCKEY_PLAYER_HEIGHT_M) {
  const dist = Math.hypot(rig.height, rig.back);
  const halfFovRad = (rig.fov / 2) * Math.PI / 180;
  return playerHeight / (2 * dist * Math.tan(halfFovRad));
}

// ---- Net keep-out (Hockey Round 5) ----
// A goal is 4 m wide x 1.8 m tall; the net box extends 1.1 m behind the
// goal line (the netting). When the follow-cam sits 7 m behind an anchor at
// the goal line, the camera ends up BEHIND the net (z 33) and the net mesh
// fills the screen over the players (verdict #2). Clamping the camera's z
// does not work: 1 m behind the player the player fills the frame, and at
// the goal line the player is below the frame bottom. The fix is lateral:
// when the anchor is near a goal line, shift the camera sideways (toward
// the boards, smallest offset that clears the net) so the sightline passes
// BESIDE the net — a 3/4 angle, the way a broadcast corner camera shoots.
// The camera may sit outside the boards (it sees over them, 1.2 m tall);
// the only hard constraint is that the sightline never crosses a net box.
export const HOCKEY_NET = { halfWidth: 2, height: 1.8, depth: 1.1 };
export const HOCKEY_GOAL_LINE_Z = 26;
export const HOCKEY_CAMERA_MAX_X = 20;
export const HOCKEY_CAMERA_MAX_Z = 34;

/** Net boxes: [minX, minY, minZ, maxX, maxY, maxZ] for both goals. */
export function hockeyNetBoxes() {
  const { halfWidth, height, depth } = HOCKEY_NET;
  const z = HOCKEY_GOAL_LINE_Z;
  return [
    [-halfWidth, 0, z, halfWidth, height, z + depth],
    [-halfWidth, 0, -z - depth, halfWidth, height, -z],
  ];
}

/** True if the segment from `a` to `b` crosses the axis-aligned box. */
export function segmentHitsBox(a, b, box) {
  let tmin = 0;
  let tmax = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    const lo = box[i];
    const hi = box[i + 3];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < lo || a[i] > hi) return false;
    } else {
      let t0 = (lo - a[i]) / d;
      let t1 = (hi - a[i]) / d;
      if (t0 > t1) { const tmp = t0; t0 = t1; t1 = tmp; }
      tmin = Math.max(tmin, t0);
      tmax = Math.min(tmax, t1);
      if (tmin > tmax) return false;
    }
  }
  return true;
}

/** True if the sightline from the camera to the PLAYER crosses either net.
 * The subject is the player, not the lookAt point 7 m ahead of him — the
 * lookAt sightline passes OVER the net while the player behind it is
 * hidden. Targets the player's chest (y 1.0). */
export function sightlineHitsNet(cam, anchor) {
  const a = [cam.x, cam.y, cam.z];
  // anchor is [x, z]; the target is the player's chest (y 1.0).
  const b = [anchor[0], 1.0, anchor[1]];
  return hockeyNetBoxes().some((box) => segmentHitsBox(a, b, box));
}

/**
 * Camera pose for an anchor + rig, with the net keep-out applied.
 *
 * Geometry (measured): when the anchor is within ~4 m of a goal line the
 * camera sits 2–3 m behind the net and the net subtends up to ~77° of the
 * frame, hiding the player behind it. The lookAt sightline passes OVER the
 * net, so a sightline test never fires — the keep-out is zone-based: when
 * the anchor is near a goal line AND near the goal mouth (|x| < 6), the
 * camera shifts sideways (away from the goal's centre) so the net is
 * foreshortened and off-axis. The shift grows as the anchor closes on the
 * goal line (4 m at |z| = 22, 12 m at |z| = 26).
 *
 * Limit, honestly recorded: a player dead-centre in the goal mouth is
 * co-located with the net from ANY behind-the-net camera — no lateral
 * offset separates them. The shift foreshortens the net (4 m → ~1.4 m
 * apparent at 12 m offset) and the player reads above it; the goal
 * cinematic (high, wide) already owns the goal moment itself.
 * Pure — node-tested.
 */
export function hockeyCameraPoseKeepOut(anchorX, anchorZ, rig) {
  const base = hockeyCameraPose(anchorX, anchorZ, rig);
  const nearGoal = Math.abs(anchorZ) > 22;
  const nearMouth = Math.abs(anchorX) < 6;
  if (!nearGoal || !nearMouth) return { ...base, keepOutX: 0 };
  const dir = anchorX >= 0 ? 1 : -1;
  const mag = Math.min(12, 4 + (Math.abs(anchorZ) - 22) * 2);
  const cx = Math.max(-HOCKEY_CAMERA_MAX_X, Math.min(HOCKEY_CAMERA_MAX_X, base.position.x + dir * mag));
  return {
    position: { x: cx, y: base.position.y, z: Math.max(-HOCKEY_CAMERA_MAX_Z, Math.min(HOCKEY_CAMERA_MAX_Z, base.position.z)) },
    lookAt: base.lookAt,
    fov: base.fov,
    keepOutX: cx - base.position.x,
  };
}
