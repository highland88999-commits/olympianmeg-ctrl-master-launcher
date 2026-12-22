// lib/world/vehicle-entry.js — UNIVERSAL vehicle entry cutscene
// (Merlin Dec 21 2026, every realm): character stops at the driver
// door, reaches, grabs the handle, pulls, the OTHER arm opens the
// door wide, enters, sits in the driver seat. Exit is the exact
// reverse. Skippable. Camera frames the door side. Hijacking an
// NPC-driven car has consequences: driver ejected and flees, heat
// rises, witnesses remember — never a silent free car.
//
// Pure timeline math: any realm feeds vehicle pose + side and poses
// its character/door/camera from vehicleEntryPose(). NYC is the
// first wired realm; every other realm adopts this same law.

export const ENTRY_PHASES = [
  { id: 'stop', from: 0, to: 0.3, label: 'Stops at the driver door' },
  { id: 'reach', from: 0.3, to: 0.85, label: 'Reaches for the handle' },
  { id: 'grab', from: 0.85, to: 1.05, label: 'Grabs the handle' },
  { id: 'pull', from: 1.05, to: 1.5, label: 'Pulls — door unlatches' },
  { id: 'open', from: 1.5, to: 2.0, label: 'Other arm opens the door wide' },
  { id: 'enter', from: 2.0, to: 2.7, label: 'Enters and sits in the driver seat' },
];
export const ENTRY_DURATION_S = 2.7;
export const SPAWN_VEHICLES = [
  { id: 'car', label: 'CAR', len: 4.4, w: 1.9, h: 1.0, topSpeed: 34, colour: 0x3a6ea8 },
  { id: 'taxi-yellow', label: 'TAXI', len: 4.6, w: 1.9, h: 1.05, topSpeed: 34, colour: 0xf5b81e, sign: true },
  { id: 'taxi-green', label: 'TAXI G', len: 4.6, w: 1.9, h: 1.05, topSpeed: 34, colour: 0x7ac43a, sign: true },
  { id: 'bus', label: 'BUS', len: 11, w: 2.5, h: 2.9, topSpeed: 24, colour: 0xe8ecf0 },
  { id: 'truck', label: 'TRUCK', len: 8, w: 2.4, h: 2.9, topSpeed: 26, colour: 0xdcd8d0 },
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);

// vehicle: { x, z, heading } heading = atan2(fx, fz) forward.
// side: -1 driver side (left of forward), +1 passenger side.
// Returns character pose in world space + arm/door angles + camera.
export function vehicleEntryPose(tS, vehicle, { side = -1, exiting = false } = {}) {
  const t = exiting ? ENTRY_DURATION_S - Math.max(0, Math.min(ENTRY_DURATION_S, tS))
    : Math.max(0, Math.min(ENTRY_DURATION_S, tS));
  const fx = Math.sin(vehicle.heading), fz = Math.cos(vehicle.heading);
  const rx = fz, rz = -fx; // right of forward
  // Driver door point: front-third, side of body.
  const doorX = vehicle.x + fx * 0.55 + rx * side * 1.0;
  const doorZ = vehicle.z + fz * 0.55 + rz * side * 1.0;
  const standX = doorX + rx * side * 0.55, standZ = doorZ + rz * side * 0.55;
  const seatX = vehicle.x + fx * 0.35 + rx * side * 0.42;
  const seatZ = vehicle.z + fz * 0.35 + rz * side * 0.42;
  const enter = ease(seg(t, 2.0, 2.7));
  const charX = standX + (seatX - standX) * enter;
  const charZ = standZ + (seatZ - standZ) * enter;
  const phase = ENTRY_PHASES.find((p) => t >= p.from && t < p.to)
    || ENTRY_PHASES[ENTRY_PHASES.length - 1];
  return {
    t, phase: phase.id, phaseLabel: phase.label,
    done: tS >= ENTRY_DURATION_S,
    char: {
      x: charX, z: charZ,
      y: 0.62 * enter, // seated hip height
      yaw: Math.atan2(-rx * side, -rz * side) * (1 - enter)
        + vehicle.heading * enter,
      seated: enter >= 1,
      // Near arm: reach -> grab -> pull. Far arm: opens door wide.
      reachArm: -1.25 * ease(seg(t, 0.3, 0.85)) + 0.35 * ease(seg(t, 1.05, 1.5))
        + 0.9 * enter,
      otherArm: -1.5 * ease(seg(t, 1.5, 2.0)) + 1.5 * enter,
      lean: 0.18 * ease(seg(t, 0.3, 0.85)) - 0.18 * enter,
    },
    doorAngle: side * (0.22 * ease(seg(t, 1.05, 1.5))
      + 0.85 * ease(seg(t, 1.5, 2.0))) * (1 - ease(seg(t, 2.45, 2.7))),
    door: { x: doorX, z: doorZ },
    camera: {
      x: doorX + rx * side * 4.2 + fx * 1.6,
      y: 2.1,
      z: doorZ + rz * side * 4.2 + fz * 1.6,
      lookX: charX, lookY: 1.1, lookZ: charZ,
    },
  };
}

export function hijackConsequence({ hadDriver = false, witnesses = 0 } = {}) {
  if (!hadDriver) return { hijack: false, driverEjected: false, heat: 0,
    notice: 'You take the parked car.' };
  return {
    hijack: true, driverEjected: true, driverFlees: true,
    heat: 1 + (witnesses > 2 ? 1 : 0),
    notice: 'Hijacked! The driver scrambles out and runs — heat is on you.',
  };
}
