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
export const HOCKEY_CAMERA_FOLLOW = { height: 4.5, back: 6.5, ahead: 5, fov: 60 };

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
