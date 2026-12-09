// lib/hub-angle-view.js — pure hub angle-view helpers (headless-testable).
//
// ANGLE VIEW (Merlin, Dec 8, 2026): the angled wide view of the whole
// system, as a DEDICATED function — a plain circle orb button, separate
// from the normal motion controls. Tapping it flies the user OUT along
// the angled axis (outward from the hub centre, near the system's
// plane) at a slightly faster speed than normal motion, far enough that
// the whole system fits in view; the camera looks at the hub centre the
// whole way. Tapping it AGAIN flies the user BACK to the exact camera
// pose they were in before the first tap — smoothly, eased, the
// universe back in front of them. WITHOUT tapping it, moving backwards
// just travels horizontally across the system — no angling, no zoom-out.
// Normal motion stays horizontal.
//
// FRAMING (Merlin, Dec 8, 2026 — "like looking at a plate?"): the
// angle view frames the system the way you'd look at a plate held in
// front of you — the flat disc of rings facing you, tilted just enough
// toward you that you see the whole face of it, not edge-on and not
// from above looking down. The camera sits near the system's plane
// (elevation 15°) and looks out at it, so the universe stays IN FRONT
// of the user — out and back — never underneath them. (The first build
// used 35°; that parked the camera ~1640 units above the plane and put
// the system below the user. 35° → 15° on Dec 8, 2026.)
//
// YAW (fixed Dec 8, 2026): the three.js camera looks down its local
// -Z axis, so with YXZ euler its forward is
// (-sin yaw · cos pitch, sin pitch, -cos yaw · cos pitch) — yaw 0
// faces -Z. The first build used yaw = atan2(dx, dz), which is the
// yaw for the OPPOSITE direction (verified against
// THREE.PerspectiveCamera.lookAt): the camera flew to the right spot
// but faced AWAY from the centre, and the user ended up looking at
// empty black space. The yaw here is atan2(-dx, -dz).
//
// Grounding (Dec 8, 2026 — see ~/workspace/hub-angle-view/STATE.md):
// there is NO automatic distance-based angling in the hub freeroam code
// today. The angled view the user sees now is the MANUAL combination
// (climb on the vertical axis + drag-look pitch down + pinch-zoom out).
// This module CREATES the automated version; it does not rewire an
// existing one. The FLIGHT AXIS switch (lib/flight-axis.js) is untouched
// by it — the flight moves the camera directly, never through
// flightAxisMove — so the switch keeps controlling the flight axis
// exactly as it does today.
//
// Geometry: ORBIT_CENTER = (0, 35, -80) (lib/god-orbits.js). The framed
// system is rings 1-3 (ring 3 at 1965.6, lib/hub-orbit-rings.js); ring 4
// (space ports, 3931.2) sits outside the frame — see
// ANGLE_VIEW_SYSTEM_RADIUS. The camera far plane is 5000. The target
// distance is clamped so the far edge of the framed system stays inside
// the far plane.

import { HUB_LANDING_POS, HUB_LANDING_LOOKAT, HUB_LANDING_FOV } from './hub-landing-spot.js';

/** Hub centre the camera looks at (lib/god-orbits.js ORBIT_CENTER). */
export const ANGLE_VIEW_CENTER = { x: 0, y: 35, z: -80 };

/** Radius of the system to frame (ring 3 at 1965.6 + margin).
 *  RING 4 (Dec 8, hub symmetry — live): the space-port ring at 3931.2
 *  sits OUTSIDE this frame on purpose. Framing all of ring 4 is
 *  geometrically impossible with the hub's far plane (5000) at FOV 70:
 *  the far edge rule needs d <= 5000 - 3931 = 1069, while the FOV rule
 *  needs d >= 3931 / tan(35 deg) = 5615 — and the near side would sit
 *  behind the camera. The angle view frames the planet/god system
 *  (rings 1-3). Whether Merlin wants ring 4 included is his call —
 *  it would need a far-plane raise. */
export const ANGLE_VIEW_SYSTEM_RADIUS = 2000;

/** Camera elevation above the system plane (degrees).
 *  PLATE FRAMING (Merlin, Dec 8, 2026 — "like looking at a plate?"):
 *  15° tilts the disc toward the user just enough to see the whole
 *  face of it, with the camera near the plane (739 units above it at
 *  the frame distance) so the universe sits IN FRONT of the user, not
 *  underneath. Was 35° (camera ~1640 above the plane — the system
 *  read as below the user). Recorded for Merlin to correct. */
export const ANGLE_VIEW_ELEVATION_DEG = 15;

/** Target field of view (zoom) during the angle view — wide enough
 *  that the system fits while the far edge stays inside the far plane. */
export const ANGLE_VIEW_FOV = 70;

/** Camera far plane (the hub Canvas camera far). */
export const ANGLE_VIEW_FAR_PLANE = 5000;

/** Speed multiplier over normal free-fly (FREE_FLY_SPEED = 110 u/s):
 *  slightly faster than normal motion. Applies to the outward flight
 *  and to the return flight's top speed (the return eases at both
 *  ends — see angleViewEaseFactor). */
export const ANGLE_VIEW_SPEED_MULT = 1.5;

/** Normal hub free-fly speed (lib/hub-layout.js FREE_FLY_SPEED). */
export const ANGLE_VIEW_BASE_SPEED = 110;

/** Arrival epsilon (hub units) — the flight ends this close to target. */
export const ANGLE_VIEW_ARRIVE_EPS = 5;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v || 0));
}

/**
 * Outward horizontal direction from the hub centre through the camera.
 * cameraPos: {x, z} (y ignored — the axis is horizontal). Falls back to
 * the camera's horizontal facing (yaw), then to -Z (straight ahead).
 * Returns a unit {x, z}. The facing fallback uses the three.js camera
 * forward (-sin yaw, 0, -cos yaw) — yaw 0 faces -Z.
 */
export function angleViewOutwardDir({ cameraPos, yaw } = {}) {
  const dx = (cameraPos?.x ?? 0) - ANGLE_VIEW_CENTER.x;
  const dz = (cameraPos?.z ?? 0) - ANGLE_VIEW_CENTER.z;
  const len = Math.hypot(dx, dz);
  if (len > 1) return { x: dx / len, z: dz / len };
  if (typeof yaw === 'number' && Number.isFinite(yaw)) {
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }
  return { x: 0, z: -1 };
}

/**
 * Distance from the hub centre the camera must sit to frame a system
 * of `systemRadius` at `fov` degrees, clamped so the far edge of the
 * system stays inside `farPlane`. Pure geometry: the visible half-width
 * at the centre is d * tan(fov/2); the far edge sits at d + radius.
 */
export function angleViewDistance({ systemRadius = ANGLE_VIEW_SYSTEM_RADIUS, fov = ANGLE_VIEW_FOV, farPlane = ANGLE_VIEW_FAR_PLANE } = {}) {
  const r = Math.max(0, systemRadius || 0);
  const half = toRad(Math.max(1, Math.min(179, fov || ANGLE_VIEW_FOV))) / 2;
  const fit = r / Math.max(0.01, Math.tan(half));
  const insideFar = Math.max(0, (farPlane || ANGLE_VIEW_FAR_PLANE) - r);
  return Math.min(fit, insideFar);
}

/**
 * The angle-view target pose for a camera at `cameraPos`.
 * Returns { position: [x, y, z], lookAt: [x, y, z], zoom, distance } —
 * the camera sits out along the outward horizontal direction and above
 * the system plane at ANGLE_VIEW_ELEVATION_DEG, looking at the centre.
 */
export function angleViewTarget({ cameraPos, yaw, systemRadius, fov, elevationDeg } = {}) {
  const d = angleViewDistance({ systemRadius, fov });
  const elev = toRad(elevationDeg ?? ANGLE_VIEW_ELEVATION_DEG);
  const dir = angleViewOutwardDir({ cameraPos, yaw });
  const horizontal = d * Math.cos(elev);
  const height = d * Math.sin(elev);
  return {
    position: [
      ANGLE_VIEW_CENTER.x + dir.x * horizontal,
      ANGLE_VIEW_CENTER.y + height,
      ANGLE_VIEW_CENTER.z + dir.z * horizontal,
    ],
    lookAt: [ANGLE_VIEW_CENTER.x, ANGLE_VIEW_CENTER.y, ANGLE_VIEW_CENTER.z],
    zoom: fov ?? ANGLE_VIEW_FOV,
    distance: d,
  };
}

/**
 * One flight step toward the target.
 * from/to: [x, y, z]. speed: units/s. delta: seconds.
 * Returns { pos: [x, y, z], arrived: bool } — never overshoots.
 */
export function angleViewStep({ from, to, speed = ANGLE_VIEW_BASE_SPEED * ANGLE_VIEW_SPEED_MULT, delta = 0 } = {}) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist <= ANGLE_VIEW_ARRIVE_EPS) return { pos: [...to], arrived: true };
  const step = Math.max(0, speed || 0) * Math.max(0, delta || 0);
  if (step >= dist) return { pos: [...to], arrived: true };
  const k = step / dist;
  return { pos: [from[0] + dx * k, from[1] + dy * k, from[2] + dz * k], arrived: false };
}

/**
 * Yaw/pitch (YXZ euler, radians) for a camera at `from` looking at
 * `lookAt`. The three.js camera looks down its local -Z axis, so its
 * forward is (-sin yaw · cos pitch, sin pitch, -cos yaw · cos pitch)
 * and the yaw that faces `lookAt` is atan2(-dx, -dz) — NOT atan2(dx,
 * dz), which faces the opposite way (the first build's bug: the camera
 * flew to the right spot but looked away from the centre into black
 * space). Pitch is clamped to the freeroam drag-look range
 * (±(PI/2 - 0.1)). Verified against THREE.PerspectiveCamera.lookAt.
 */
export function angleViewYawPitch({ from, lookAt } = {}) {
  const dx = lookAt[0] - from[0];
  const dy = lookAt[1] - from[1];
  const dz = lookAt[2] - from[2];
  const yaw = Math.atan2(-dx, -dz);
  const horizontal = Math.hypot(dx, dz);
  const rawPitch = Math.atan2(dy, horizontal || 1e-9);
  const pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, rawPitch));
  return { yaw, pitch };
}

/**
 * The three.js camera forward (unit {x, y, z}) for YXZ euler yaw/pitch
 * — the inverse of angleViewYawPitch. yaw 0 faces -Z.
 */
export function angleViewForward({ yaw = 0, pitch = 0 } = {}) {
  const cp = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp,
  };
}

/**
 * The return-flight target for a saved home pose.
 * home: { position: [x, y, z], yaw, pitch, zoom } — captured when the
 * outward flight was requested. Returns { position, lookAt, zoom,
 * distance } in the same shape as angleViewTarget: the position IS home
 * (the flight lands exactly where the user was), and lookAt sits 100
 * units ahead along the home forward, so the camera's look eases back
 * onto the home look direction as it arrives. Returns null for a
 * missing home.
 */
export function angleViewHomeTarget(home) {
  if (!home || !home.position) return null;
  const fwd = angleViewForward({ yaw: home.yaw || 0, pitch: home.pitch || 0 });
  const pos = [home.position[0], home.position[1], home.position[2]];
  return {
    position: pos,
    lookAt: [pos[0] + fwd.x * 100, pos[1] + fwd.y * 100, pos[2] + fwd.z * 100],
    zoom: home.zoom ?? ANGLE_VIEW_FOV,
    distance: 0,
  };
}

/**
 * The home-button flight target: the hub's initial spawn pose
 * (HUB_LANDING_POS / HUB_LANDING_LOOKAT / HUB_LANDING_FOV,
 * lib/hub-landing-spot.js) in the angle-view target shape
 * { position, lookAt, zoom } plus the yaw/pitch the camera must hold
 * on landing — derived from the landing lookAt, so the look eases
 * onto the spawn look direction as the flight arrives. The flight
 * lands exactly where a fresh load lands the user, looking the way a
 * fresh load looks. Returns fresh arrays each call, so a caller can
 * never move the spawn by mutating the result.
 */
export function hubHomeTarget() {
  const { yaw, pitch } = angleViewYawPitch({ from: HUB_LANDING_POS, lookAt: HUB_LANDING_LOOKAT });
  return {
    position: [...HUB_LANDING_POS],
    lookAt: [...HUB_LANDING_LOOKAT],
    zoom: HUB_LANDING_FOV,
    yaw,
    pitch,
  };
}

/**
 * Return-flight speed factor for leg progress 0..1 (0 = just left the
 * view, 1 = home). Eased in-out: half speed at both ends, full speed
 * in the middle — the return glides out and settles in, never jerks.
 * Always in [0.5, 1].
 */
export function angleViewEaseFactor(progress) {
  const p = clamp01(progress);
  return 0.5 + 0.5 * Math.sin(Math.PI * p);
}

/**
 * Which leg a tap on the angle-view orb starts, from the ref state.
 * state: { viewing, active, returning, home, outTarget }.
 * Returns 'back' | 'out-resume' | 'out-fresh':
 * - 'back': the user is at the view, or flying out — fly home.
 * - 'out-resume': the user is flying back and changed their mind —
 *   fly out again to the saved view (home untouched).
 * - 'out-fresh': the user is home (idle, or a flight was cancelled) —
 *   save the current pose as home and fly out to a fresh target.
 */
export function angleViewToggleLeg({ viewing, active, returning, home, outTarget } = {}) {
  if ((viewing || (active && !returning)) && home) return 'back';
  if (active && returning && outTarget) return 'out-resume';
  return 'out-fresh';
}

/** True when any stick/key/look input is live — the angle-view flight
 *  cancels the moment the user takes over. controls: the page's
 *  controls.current shape (moveX/moveY/lookDeltaX/lookDeltaY/keyW/
 *  keyS/keyA/keyD). */
export function angleViewHasInput(controls) {
  if (!controls) return false;
  return !!(
    controls.moveX
    || controls.moveY
    || controls.lookDeltaX
    || controls.lookDeltaY
    || controls.keyW
    || controls.keyS
    || controls.keyA
    || controls.keyD
  );
}
