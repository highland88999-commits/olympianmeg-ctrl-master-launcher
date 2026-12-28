// lib/blade-runner/air-taxi.js — AIR TAXI boarding (Merlin, Dec 28 2026):
// "click taxi board, 2 orbs appear PASSENGER / DRIVER, chosen mode."
//
// The realm's air taxi is the spinner — Blade Runner's flyable
// flying car (lib/blade-runner/spinner.js). (The Skyscraper's six
// circling air taxis, lib/skyscraper-cgi/life.js, are clock-driven
// traffic far from the walker with no boarding or flight rig, so
// the boardable taxi lives where the flying cars already live.)
// Tapping the parked spinner boards it and exactly two plain
// circle orbs appear — PASSENGER and DRIVER. DRIVER is the
// existing spinner flight, untouched. PASSENGER is an autopilot
// ride on the SAME spinnerStep physics: climb, cruise to the
// destination station ring, descend and land there. The route is
// simulated (a straight steering line, building collision slides
// her around towers) and the HUD says so — no fake driver, no
// fake traffic system.
//
// Pure, node-safe: the page, the rig and the tests share this math.

import { spinnerStep } from './spinner.js';

// Body wrap (Merlin Dec 28 2026: "taxis graphic wraps blend cool
// glow, builder pick"). Pick: the circuit koi — orange koi with
// circuit traces on dark water, Merlin's own photo, already a
// Blade Runner wrap in the catalog. It blends over the whole body
// (map + a low emissive of the same art, so the traces glow
// without blinding), edges mirrored (MirroredRepeatWrapping in
// the scene), and if the file ever fails to load the body falls
// back to its plain grey-blue metal. The coiled-dragon top deck
// (CAR_WRAP_TEXTURE_ID) stays exactly as Merlin placed it.
export const AIR_TAXI_WRAP_TEXTURE_ID = 'blade-runner-wrap-koi';
export const AIR_TAXI_WRAP_EMISSIVE_INTENSITY = 0.32; // glow, not blinding
export const AIR_TAXI_WRAP_REPEAT_X = 2; // mirrored seam on the long faces
export const AIR_TAXI_WRAP_REPEAT_Y = 1;
export const AIR_TAXI_BODY_COLOR = '#5a6a7a'; // plain fallback metal

// How close the walker must be for a tap on the craft to board
// her. Generous for a phone tap on a car-sized craft; the FLY orb
// summons her to your feet, so that path is always in range.
export const AIR_TAXI_BOARD_RANGE_M = 36;

// Passenger cruise: high enough to clear most of the street
// canyons, below the spinner's 240 m ceiling. Towers taller than
// this are slid around by the existing building collision.
export const AIR_TAXI_CRUISE_ALT_M = 120;
export const AIR_TAXI_ARRIVE_RADIUS_M = 16;
export const AIR_TAXI_MIN_TRIP_M = 150;

/** The choice, exactly two orbs, in the order they appear. */
export const AIR_TAXI_CHOICE_ORBS = [
  { id: 'passenger', label: 'PASSENGER' },
  { id: 'driver', label: 'DRIVER' },
];

/**
 * Can the walker board the taxi right now? On foot, on the
 * street (never inside a building), craft grounded and in range.
 */
export function canBoardAirTaxi({ mode, insideBuilding, player, spinner } = {}) {
  if (mode !== 'walk' || insideBuilding) return false;
  if (!player || !spinner) return false;
  if (spinner.mode && spinner.mode !== 'grounded') return false;
  const d = Math.hypot((player.x || 0) - (spinner.x || 0), (player.z || 0) - (spinner.z || 0));
  return d <= AIR_TAXI_BOARD_RANGE_M;
}

/**
 * Where the passenger ride goes: the nearest station ring that is
 * a real trip away (>= AIR_TAXI_MIN_TRIP_M), so boarding beside a
 * station never "arrives" instantly. Falls back to the farthest
 * station when every ring is close (never in the live world).
 */
export function taxiDestination(stations, from) {
  const list = (stations || []).filter((s) => s && Number.isFinite(s.x) && Number.isFinite(s.z));
  if (!list.length || !from) return null;
  const withDist = list
    .map((s) => ({ station: s, dist: Math.hypot(s.x - from.x, s.z - from.z) }))
    .sort((a, b) => a.dist - b.dist);
  const trip = withDist.find((e) => e.dist >= AIR_TAXI_MIN_TRIP_M);
  return (trip || withDist[withDist.length - 1]).station;
}

/**
 * A fresh passenger ride from the parked spinner to `destination`
 * ({ x, z, cityName }). Phases: climb -> cruise -> descend -> done.
 * `exitHere` (the EXIT orb) retargets the descent to wherever she
 * is, so a passenger can always get out.
 */
export function createTaxiRide(spinner, destination) {
  if (!spinner || !destination) return null;
  return {
    phase: 'climb',
    destX: destination.x,
    destZ: destination.z,
    destName: destination.cityName || destination.name || 'the station',
    cruiseAlt: Math.max(AIR_TAXI_CRUISE_ALT_M, (spinner.y || 0) + 30),
    exitHere: false,
  };
}

/** EXIT orb: land where she is instead of flying on. Pure. */
export function taxiExitHere(ride, spinner) {
  if (!ride || !spinner) return ride;
  return { ...ride, phase: 'descend', destX: spinner.x, destZ: spinner.z, exitHere: true };
}

function angleWrap(a) {
  let r = a % (Math.PI * 2);
  if (r > Math.PI) r -= Math.PI * 2;
  if (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * The autopilot's hands for one frame: the same input shape the
 * driver's stick/drag produces for spinnerStep. Steering is a
 * plain proportional turn toward the destination bearing; speed
 * eases off as she lines up and as she nears the ring.
 */
export function taxiAutopilotInput(spinner, ride) {
  const idle = { fwd: 0, strafe: 0, up: false, down: false, yawRate: 0, liftOff: false, land: false };
  if (!spinner || !ride || ride.phase === 'done') return idle;
  if (ride.phase === 'descend') {
    // Settle over the spot, then let spinnerStep's landing bring
    // her down on its own (the LAND-orb behaviour, Dec 27).
    return { ...idle, land: spinner.mode !== 'grounded' };
  }
  const dx = ride.destX - spinner.x;
  const dz = ride.destZ - spinner.z;
  const dist = Math.hypot(dx, dz);
  // Forward is (-sin yaw, -cos yaw), so the bearing yaw is atan2(-dx, -dz).
  const bearing = Math.atan2(-dx, -dz);
  const err = angleWrap(bearing - (spinner.yaw || 0));
  const yawRate = Math.max(-0.7, Math.min(0.7, err * 1.4));
  const climbing = ride.phase === 'climb';
  const up = spinner.y < ride.cruiseAlt - 2;
  // No forward push while she is still turning onto the line or
  // while the first climb is low over the street.
  const aligned = Math.max(0, Math.cos(err));
  const nearEase = Math.min(1, dist / 120);
  const fwd = climbing && spinner.y < 24 ? 0 : aligned * Math.max(0.25, nearEase);
  return {
    fwd,
    strafe: 0,
    up,
    down: !up && spinner.y > ride.cruiseAlt + 6,
    yawRate,
    liftOff: spinner.mode === 'grounded',
    land: false,
  };
}

/**
 * One passenger-ride frame: advance the phase, step the SAME
 * spinner physics the driver uses, return { spinner, ride }.
 * buildings / groundAt pass straight through to spinnerStep, so
 * collision and roof landing behave identically in both seats.
 */
export function taxiRideStep(spinner, ride, dt, buildings, groundAt) {
  if (!spinner || !ride) return { spinner, ride };
  let nextRide = ride;
  const dist = Math.hypot(ride.destX - spinner.x, ride.destZ - spinner.z);
  if (ride.phase === 'climb' && spinner.y >= ride.cruiseAlt - 4) {
    nextRide = { ...ride, phase: 'cruise' };
  } else if (ride.phase === 'cruise' && dist <= AIR_TAXI_ARRIVE_RADIUS_M) {
    nextRide = { ...ride, phase: 'descend' };
  }
  const input = taxiAutopilotInput(spinner, nextRide);
  const nextSpinner = spinnerStep(spinner, input, dt, buildings, groundAt);
  if (nextRide.phase === 'descend' && nextSpinner.mode === 'grounded') {
    nextRide = { ...nextRide, phase: 'done' };
  }
  return { spinner: nextSpinner, ride: nextRide };
}
