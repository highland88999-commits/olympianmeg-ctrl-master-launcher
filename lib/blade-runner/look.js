// lib/blade-runner/look.js — BLADE RUNNER look helpers (Merlin, Dec 6, 2026).
//
// Pure module: no three, no React, no browser APIs — node testable.
// Relative imports only ('../look-hold.js'), so `node --test` can load
// this file directly (the '@/' alias does not exist in node).
//
// The look law (Merlin, Dec 6 ~05:52 — "Look stays where left"): a drag
// turns the look and it STAYS where left — no ease-back. The same law
// covers yaw and pitch; pitch clamps to the hub's ±84° (lib/look-hold.js).
//
// Where each piece lives:
//  · page.jsx accumulates the drag deltas (lookDx / lookDy) and starts a
//    look drag for any touch on the 3D canvas that does not start on a
//    button (isOrbTouch) — the whole stage is the look area, and the
//    mode orbs sit above it, so their taps still fire.
//  · world3d.js consumes the deltas: yaw into the walker / train offset /
//    spinner heading, pitch via lookPitchStep; the chase camera tilts by
//    flyPitchLookOffset. The orb rig (OrbCraft) keeps its own damped pitch.
import { clampLookPitch } from '../look-hold.js';

/** Radians of look per dragged pixel — the rig's yaw factor (0.0035). */
export const LOOK_RAD_PER_PX = 0.0035;

/**
 * Step a held look pitch by one frame's vertical drag delta.
 * Drag UP (lookDy negative — the finger moves up the screen) looks UP:
 * pitch grows; drag down looks down. Clamped to the hub's ±84°.
 * NaN-safe: a non-finite pitch or delta is treated as 0.
 * Same sign as OrbCraft's lookPitchTarget step.
 */
export function lookPitchStep(pitch, lookDy) {
  const p = Number.isFinite(pitch) ? pitch : 0;
  const dy = Number.isFinite(lookDy) ? lookDy : 0;
  return clampLookPitch(p - dy * LOOK_RAD_PER_PX);
}

/**
 * Vertical lookAt offset for the spinner chase camera: the camera sits
 * `chaseDist` m behind the spinner, so a held pitch p tilts the view by
 * p when the look target is raised by tan(p) * chaseDist. Zero at level
 * pitch; positive pitch (look up) raises the target. The pitch is
 * clamped to the hub's ±84° first, so the offset stays finite.
 */
export function flyPitchLookOffset(pitch, chaseDist) {
  const d = Number.isFinite(chaseDist) ? chaseDist : 0;
  return Math.tan(clampLookPitch(pitch)) * d;
}

/**
 * True when a touch target is (or sits inside) a button — i.e. the
 * touch belongs to that control, never to the look. The mode orbs are
 * buttons; a drag starting on one must not turn the view.
 * DOM-light: only needs target.closest; a target without closest
 * (or a null target) is never an orb touch.
 */
export function isOrbTouch(target) {
  return !!(target && typeof target.closest === 'function' && target.closest('button'));
}
