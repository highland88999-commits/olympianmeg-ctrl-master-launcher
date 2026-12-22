// lib/world/grapple.js — UNIVERSAL GRAPPLE (Merlin Dec 21 2026:
// "Grapple should be universal"). Every 3D space carries the
// GRAPPLE orb in the universal controls; the law is the Earth 2
// law, unchanged: 200 m exact reach, dual alternating tethers,
// kinetic pull, 3 s reel-in. One definition — this module
// re-exports the Earth 2 pure law and adds the universal state
// machine + host bridge every scene adopts the same way.
//
// Flow (same everywhere): tap GRAPPLE to arm, tap the scene to
// throw at that point (nearest target within 200 m catches,
// past 200 m refuses with the distance), tap GRAPPLE mid-flight
// or mid-pull to release. While one tether pulls, the next
// armed throw fires the second tether; when it catches, pull
// transfers with momentum kept and the first tether frees.
//
// Host bridge (window events, vitals pattern):
//   'olympus:grapple-arm'     {world}  orb armed
//   'olympus:grapple-disarm'  {world}
//   'olympus:grapple-fire'    {world, clientX, clientY}
//   'olympus:grapple-release' {world}
// A scene host listens, raycasts its own scene, and pulls its
// own walker with grapplePullStep. Earth 2 (the origin realm)
// listens too, so the universal orb drives its real hook.
export {
  GRAPPLE_RANGE_M,
  GRAPPLE_COOLDOWN_MS,
  GRAPPLE_HOOK_SPEED_MPS,
  GRAPPLE_PULL_ACCEL,
  GRAPPLE_PULL_MAX_SPEED,
  GRAPPLE_ARRIVE_DIST_M,
  GRAPPLE_ROPE_COLOR,
  grappleButtonAction,
  grappleRangeDecision,
  grapplePickTarget,
  grappleDistanceLabel,
  grappleThrowSlot,
  grappleHookStep,
  grapplePullStep,
  grappleTapPoint,
  grappleTapHitSkipped,
  grappleHitSkipped,
  grappleReachedTarget,
} from '../earth2/grapple.js';

import { grappleButtonAction, grappleThrowSlot } from '../earth2/grapple.js';

export const GRAPPLE_EVENTS = Object.freeze({
  arm: 'olympus:grapple-arm',
  disarm: 'olympus:grapple-disarm',
  fire: 'olympus:grapple-fire',
  release: 'olympus:grapple-release',
});

/** Orb placement (hud-layout law): inner column left of SWAP,
 * above the view toggle — clear of AIM/FIRE/RELOAD/SWAP/ATTACK
 * and the left column at 390x844 and 390x660 (test-pinned). */
export const GRAPPLE_ORB = Object.freeze({ right: 98, bottom: 244, size: 56 });

/**
 * Universal grapple state machine. Pure: feed it orb taps and
 * host reports, it returns the action the host must take.
 *   state: { armed, flying, pulling, altFlying, cooling }
 *   orbTap(state) -> 'arm' | 'disarm' | 'release' | 'cooldown'
 *   throwSlot(state) -> 'main' | 'alt' | 'release' (dual tether)
 */
export function grappleOrbTap(state = {}) {
  return grappleButtonAction({
    armed: !!state.armed,
    flying: !!state.flying || !!state.altFlying,
    pulling: !!state.pulling,
    cooling: !!state.cooling,
  });
}
export function grappleNextThrow(state = {}) {
  return grappleThrowSlot({
    pulling: !!state.pulling,
    altFlying: !!state.altFlying,
  });
}
/** Next state after an orb tap action (host reports flight/pull). */
export function grappleStateAfter(state = {}, action) {
  const s = { armed: false, flying: false, pulling: false, altFlying: false, cooling: false, ...state };
  if (action === 'arm') return { ...s, armed: true };
  if (action === 'disarm') return { ...s, armed: false };
  if (action === 'release') return { armed: false, flying: false, pulling: false, altFlying: false, cooling: true };
  return s; // cooldown: nothing changes
}
