// Blade Runner elevator floor choice (Merlin, Dec 28 2026: "We need a
// button to choose floor on all elevators inside of blade runner").
// Pure logic shared by the HUD (page.jsx) and the lift rig
// (world3d.js). Every interior lift already declares its stops in
// lib/blade-runner/interiors.js layout.lifts — this module turns any
// of those lifts into labelled floor options, decides when the FLOOR
// orb shows (in the car, or at its door), and drives the
// summon -> board -> ride state machine. The old dwell-only ride
// (stand 1.5 s, move ONE stop) made a 59-stop tower's top floor
// practically unreachable; choosing a floor rides straight there.

export const ELEVATOR_DOOR_REACH_M = 3.5; // derived: door-side orb reach
export const ELEVATOR_RIDE_SPEED_MPS = 14; // derived
export const ELEVATOR_RIDE_MIN_S = 2; // derived
export const ELEVATOR_RIDE_MAX_S = 14; // derived: longest ride cap

// Floor label for a stop height: ground stop (nearest 0, exactly 0 in
// every layout) is G, stops above count up, below are B1, B2, ...
export function floorLabel(stops, y) {
  const sorted = [...stops].sort((a, b) => a - b);
  const gi = sorted.indexOf(0) >= 0 ? sorted.indexOf(0) : 0;
  let i = sorted.indexOf(y);
  if (i < 0) { // between stops during ride: nearest clean label, never raw float
    i = sorted.reduce((best,stop,idx)=>Math.abs(stop-y)<Math.abs(sorted[best]-y)?idx:best,0);
  }
  const rel = i - gi;
  if (rel === 0) return 'G';
  return rel > 0 ? `${rel}` : `B${-rel}`;
}

export function floorOptions(lift) {
  if (!lift || !Array.isArray(lift.stops)) return [];
  // Top floor first, like a real lift panel.
  const sorted = [...lift.stops].sort((a, b) => b - a);
  return sorted.map((y, i) => ({ y, label: floorLabel(lift.stops, y), isTop: i === 0 }));
}

export function rideDurationS(fromY, toY) {
  const d = Math.abs(toY - fromY);
  return Math.max(ELEVATOR_RIDE_MIN_S,
    Math.min(ELEVATOR_RIDE_MAX_S, d / ELEVATOR_RIDE_SPEED_MPS));
}

// Which lift (if any) the walker can operate right now: inside its
// car, or standing at its door on a stop level. carYs maps lift id ->
// current car platform y (missing = parked at ground stop).
export function liftNearPlayer(layout, player, carYs = {}) {
  if (!layout || !player || !Array.isArray(layout.lifts)) return null;
  const py = player.y ?? 0;
  for (const lift of layout.lifts) {
    const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
    const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
    const carY = carYs[lift.id] ?? (lift.stops.includes(0) ? 0 : lift.stops[0]);
    const inCar = Math.abs(player.x - cx) <= lift.car.w / 2 + 0.3
      && Math.abs(player.z - cz) <= lift.car.d / 2 + 0.3
      && Math.abs(py - carY) < 1;
    if (inCar) return { lift, inCar: true, carY };
    const atStop = lift.stops.some((s) => Math.abs(py - s) < 1);
    const doorDist = Math.hypot(player.x - cx, player.z - cz);
    if (atStop && doorDist <= Math.max(lift.car.w, lift.car.d) / 2 + ELEVATOR_DOOR_REACH_M) {
      return { lift, inCar: false, carY };
    }
  }
  return null;
}

// State machine for a chosen floor. Returns:
//  'ride'       — walker aboard (or car empty summon already done):
//                 ride the car to targetY now
//  'summon'     — walker at the door, car elsewhere: bring car to
//                 the walker's stop first, keep target pending
//  'wait-board' — car at the walker's stop, target pending, walker
//                 not aboard yet: hold the car, do not dwell-ride
//  'arrived'    — already at target: clear the request
export function nextLiftAction({ inCar, carY, targetY, playerY }) {
  if (targetY === null || targetY === undefined) return null;
  if (Math.abs(carY - targetY) <= 0.05 && (inCar || Math.abs(playerY - targetY) < 1)) {
    return 'arrived';
  }
  if (inCar) return 'ride';
  if (Math.abs(carY - playerY) > 1) return 'summon';
  return 'wait-board';
}

// Merlin Dec 29: falling out must not be possible; car waits at floor.
export function containRiderInCar(lift, walker, carY) {
  const cx=(lift.shaft.minX+lift.shaft.maxX)/2, cz=(lift.shaft.minZ+lift.shaft.maxZ)/2;
  const mx=Math.max(0.1,lift.car.w/2-0.35), mz=Math.max(0.1,lift.car.d/2-0.35);
  walker.x=Math.min(cx+mx,Math.max(cx-mx,walker.x));
  walker.z=Math.min(cz+mz,Math.max(cz-mz,walker.z));
  walker.y=carY; walker.vy=0; return walker;
}
export function liftWaitsAtStop({riding,targetY}){return !riding&&(targetY===null||targetY===undefined);}

// Merlin Dec 29: on arrival/boarding the door opens and a connecting
// floor extends to the elevator edges to walk across; retracts and
// door closes before any ride. doorT 0 shut/retracted .. 1 open/extended.
export const ELEVATOR_DOOR_S = 0.6; // derived
export function advanceDoorT(doorT, dt, open) {
  const target = open ? 1 : 0;
  const step = dt / ELEVATOR_DOOR_S;
  return doorT < target ? Math.min(target, doorT + step) : Math.max(target, doorT - step);
}
export function bridgePlate(lift, carY, doorT) {
  if (!lift || doorT <= 0) return null;
  const cx = (lift.shaft.minX + lift.shaft.maxX) / 2;
  const cz = (lift.shaft.minZ + lift.shaft.maxZ) / 2;
  const t = Math.min(1, doorT);
  if (lift.doorFace === 'east') {
    const x0 = cx + lift.car.w / 2, x1 = lift.shaft.maxX + 0.6;
    return { minX: x0, maxX: x0 + (x1 - x0) * t, minZ: cz - lift.car.d / 2, maxZ: cz + lift.car.d / 2, y: carY };
  }
  const z1 = cz - lift.car.d / 2, z0 = lift.shaft.minZ - 0.6;
  return { minX: cx - lift.car.w / 2, maxX: cx + lift.car.w / 2, minZ: z1 - (z1 - z0) * t, maxZ: z1, y: carY };
}
