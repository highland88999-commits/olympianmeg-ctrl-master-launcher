// lib/world/camera-law.js — STABLE CAMERA LAW (Merlin Dec 21 2026:
// "kill ricochet camera spin everywhere relevant").
//
// THE RICOCHET, named: the old tower camera derived its yaw from
// the character HEADING plus a swipe offset that auto-recentered
// on release. Heading turned toward the stick, the camera swung
// behind the heading, the offset decayed against that swing, and
// a turn-run (stick down) flipped the chase target through the
// player — the view ricocheted/spun instead of staying where the
// user put it.
//
// THE LAW that replaces it, shared by tower + ControlsCore worlds:
//  · Camera yaw/pitch are USER-OWNED and persistent. Dragging sets
//    them; releasing NEVER recenters on foot. Nothing in this
//    module decays a look angle toward heading/forward. (Vehicle
//    centre-forward ease-back is a separate standing law and keeps
//    recenterLookOffset — driving only, never walking.)
//  · Movement is CAMERA-RELATIVE: stick up always runs toward
//    where the camera looks, right always strafes/turns right of
//    the camera — while moving, while firing, while ADS. The
//    character heading eases to the movement direction (shortest
//    arc); the camera does not chase the heading, so there is no
//    feedback loop to spin.
//  · Two views, one toggle orb: stable third person (shoulder
//    offset, player semi-transparent, backpack fully visible,
//    body never blocks the aim line) and first person (eye cam,
//    body hidden). ADS is Enyo style (lib/enyo/aim.js scales):
//    shoulder cam pulls in, look steadies, movement slows,
//    character faces camera forward and strafes.
//  · Multitouch: the look drag owns exactly its pointerId
//    (lib/world/pointer-ownership.js); joystick/FIRE/AIM fingers
//    never cancel it and it never cancels them.
//  · Labels de-overlap by deterministic lanes; the Search panel
//    parks below the top-centre stats block, never over it.
//
// Pure: no DOM, no React, no THREE. Node tests drive it directly.

import { ADS_LOOK_SCALE, ADS_MOVE_SCALE } from '../enyo/aim.js';
import { HUD_STATS, SEARCH_PANEL_TOP_PX } from './hud-layout.js';

export const VIEW_THIRD = 'third';
export const VIEW_FIRST = 'first';
export function normalizeViewMode(v) { return v === VIEW_FIRST ? VIEW_FIRST : VIEW_THIRD; }
export function toggleViewMode(v) { return normalizeViewMode(v) === VIEW_FIRST ? VIEW_THIRD : VIEW_FIRST; }

/** Pitch clamp on foot (rad): look well up/down, never flip. */
export const CAMERA_PITCH_LIMIT = 1.25;
/** Full screen-width swipe turn (rad) — the shared drag law. */
export const CAMERA_FULL_SWIPE_TURN = Math.PI;
/** Third-person framing: behind + shoulder, backpack in frame. */
export const THIRD_BACK_M = 4.2;
export const THIRD_SHOULDER_M = 0.55;
export const THIRD_HEIGHT_M = 2.65;
/** ADS framing (Enyo style): pulled in over the shoulder. */
export const ADS_BACK_M = 2.1;
export const ADS_SHOULDER_M = 0.72;
export const ADS_HEIGHT_M = 2.05;
export const ADS_FOV = 52;
/** Player body opacity: semi-transparent in 3rd (never blocks
 * aim), fainter in ADS, hidden in 1st. Backpack stays opaque. */
export const PLAYER_OPACITY_THIRD = 1; // solid body (Merlin Dec 22: semi-transparent mess dropped)
export const PLAYER_OPACITY_ADS = 0.55; // ADS only: body eases so aim reads
export { ADS_LOOK_SCALE, ADS_MOVE_SCALE };

/** Wrap to [-π, π): damping/turning always takes the short arc. */
export function wrapYaw(rad) {
  let a = (Number(rad) || 0) % (Math.PI * 2);
  if (a >= Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}
export function clampPitch(p) {
  const v = Number.isFinite(p) ? p : 0;
  return Math.max(-CAMERA_PITCH_LIMIT, Math.min(CAMERA_PITCH_LIMIT, v));
}

export function createCameraState({ yaw = 0, pitch = 0, viewMode = VIEW_THIRD } = {}) {
  return { yaw: wrapYaw(yaw), pitch: clampPitch(pitch), viewMode: normalizeViewMode(viewMode) };
}

/**
 * Seed the look to where the user is ALREADY looking after a
 * transition that moved the camera for them (elevator arrival,
 * bike dismount, portal floor change). Both the drag target
 * and the live angle take the seed, so the first on-foot frame
 * continues from the transition view instead of swinging back
 * to the stale pre-transition yaw — that swing was the
 * slingshot. View mode is the user's and survives the seed.
 */
export function seedCameraLook(state, yaw, pitch = 0) {
  return {
    yaw: wrapYaw(yaw),
    pitch: clampPitch(pitch),
    viewMode: normalizeViewMode(state && state.viewMode),
  };
}

/**
 * One drag delta -> new persistent look target. Drag right looks
 * right (yaw decreases, three.js convention), drag up looks up.
 * ADS steadies the look (Enyo ADS_LOOK_SCALE). The result STAYS:
 * there is deliberately no release/recenter step in this module.
 */
export function dragCamera(state, dxPx, dyPx, viewportWidthPx, { ads = false } = {}) {
  const w = viewportWidthPx > 0 ? viewportWidthPx : 0;
  if (!w) return { ...state };
  const scale = (ads ? ADS_LOOK_SCALE : 1) * CAMERA_FULL_SWIPE_TURN / w;
  return {
    ...state,
    yaw: wrapYaw(state.yaw - (dxPx || 0) * scale),
    pitch: clampPitch(state.pitch - (dyPx || 0) * scale),
  };
}

/** Ease live look toward target, shortest arc — never the long spin. */
export function dampCamera(current, target, dt, rate = 18) {
  const t = 1 - Math.exp(-rate * Math.max(0, Math.min(0.1, Number(dt) || 0)));
  return {
    ...current,
    yaw: wrapYaw(current.yaw + wrapYaw(target.yaw - current.yaw) * t),
    pitch: current.pitch + (target.pitch - current.pitch) * t,
  };
}

/**
 * Camera-relative movement from the stick. Returns null inside
 * the dead zone. `desiredHeading` is where the character faces
 * (turn-run); in ADS/backpedal the caller keeps facing camera
 * forward and uses vx/vz as strafe. Velocity direction depends
 * ONLY on camera yaw + stick — heading never feeds back in, so
 * holding a direction can never spiral (the ricochet kill).
 */
export function cameraRelativeMove(cameraYaw, joy, { speed = 13, ads = false } = {}) {
  let x = joy && Number.isFinite(joy.x) ? joy.x : 0;
  let y = joy && Number.isFinite(joy.y) ? joy.y : 0;
  const mag = Math.hypot(x, y);
  if (mag < 0.08) return null;
  if (mag > 1) { x /= mag; y /= mag; }
  const rel = Math.atan2(x, y); // 0 = stick up, + = stick right
  const desiredHeading = wrapYaw(cameraYaw - rel);
  const v = Math.min(1, mag) * speed * (ads ? ADS_MOVE_SCALE : 1);
  return {
    desiredHeading,
    vx: -Math.sin(desiredHeading) * v,
    vz: -Math.cos(desiredHeading) * v,
    speed: v,
    rel,
  };
}

/** Heading ease toward a target, shortest arc, capped rate. */
export function turnHeadingToward(heading, target, dt, rate = 11) {
  const d = wrapYaw(target - heading);
  const maxStep = rate * Math.max(0, Math.min(0.1, Number(dt) || 0));
  if (Math.abs(d) <= maxStep) return wrapYaw(target);
  return wrapYaw(heading + Math.sign(d) * maxStep);
}

/**
 * Camera pose for a player at {x,y,z} (y = feet+eye convention of
 * the caller: tower playerPos sits ~1.6 above ground; pass eyeY
 * separately via opts). Returns position + look target + body
 * opacity + backpack visibility. Third person: shoulder offset
 * puts the semi-transparent body left of the aim line; the look
 * target is ahead of the player so aim reads true. First person:
 * eye cam, body + backpack hidden (never blocks aim).
 */
export function cameraPose(player, state, { adsBlend = 0, hopY = 0, eyeLift = 0 } = {}) {
  const yaw = state.yaw, pitch = state.pitch;
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw); // camera forward (flat)
  const rx = Math.cos(yaw), rz = -Math.sin(yaw); // camera right (flat)
  const eyeY = player.y + eyeLift + hopY;
  if (normalizeViewMode(state.viewMode) === VIEW_FIRST) {
    return {
      position: { x: player.x + fx * 0.18, y: eyeY + 0.12, z: player.z + fz * 0.18 },
      look: {
        x: player.x + fx * Math.cos(pitch) * 10,
        y: eyeY + 0.12 + Math.sin(pitch) * 10,
        z: player.z + fz * Math.cos(pitch) * 10,
      },
      playerOpacity: 0, backpackVisible: false, bodyVisible: false,
    };
  }
  const b = Math.max(0, Math.min(1, adsBlend));
  const back = THIRD_BACK_M + (ADS_BACK_M - THIRD_BACK_M) * b;
  const shoulder = THIRD_SHOULDER_M + (ADS_SHOULDER_M - THIRD_SHOULDER_M) * b;
  const height = THIRD_HEIGHT_M + (ADS_HEIGHT_M - THIRD_HEIGHT_M) * b;
  // Pitch tilts the orbit gently (look up = camera dips a little),
  // bounded so framing never dollies wildly (pitch law).
  const backFlat = back * Math.cos(pitch * 0.55);
  // Hop counts ONCE, inside eyeY (Merlin Dec 23 2026 footage:
  // "The camera is jumping, but not the character?"). The old
  // pose added hopY again here (x0.85), so the camera rose
  // ~1.85x the character's arc and the body sank out of frame
  // on double/triple jumps. Camera and look now rise exactly
  // with the follow arc — same relative framing as grounded.
  return {
    position: {
      x: player.x - fx * backFlat + rx * shoulder,
      y: eyeY - 1.6 + height - Math.sin(pitch) * 1.1,
      z: player.z - fz * backFlat + rz * shoulder,
    },
    look: {
      x: player.x + fx * Math.cos(pitch) * 6 + rx * shoulder * 0.35,
      y: eyeY - 0.08 + Math.sin(pitch) * 6,
      z: player.z + fz * Math.cos(pitch) * 6 + rz * shoulder * 0.35,
    },
    playerOpacity: PLAYER_OPACITY_THIRD + (PLAYER_OPACITY_ADS - PLAYER_OPACITY_THIRD) * b,
    backpackVisible: true, bodyVisible: true,
  };
}

/**
 * Deterministic label lanes: labels that would share a height
 * band get staggered lifts (0, 1, 2… × laneM) in stable order,
 * so companion/dummy/orb nameplates never sit on each other.
 * Input [{id, y}] -> Map id -> lift metres.
 */
export function deoverlapLabels(labels, laneM = 0.55) {
  const out = new Map();
  const bands = new Map();
  const sorted = [...(labels || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  for (const l of sorted) {
    const band = Math.round((Number(l.y) || 0) / laneM);
    const lane = bands.get(band) || 0;
    bands.set(band, lane + 1);
    out.set(l.id, lane * laneM);
  }
  return out;
}

/** Search panel top (px): clear below the top-centre stats block. */
export { SEARCH_PANEL_TOP_PX };
export function searchPanelClearsStats(panelTopPx = SEARCH_PANEL_TOP_PX) {
  return panelTopPx >= HUD_STATS.top + HUD_STATS.height;
}
