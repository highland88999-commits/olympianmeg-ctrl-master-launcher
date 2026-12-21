// lib/liberty/world.js — Liberty Harbor world layout + pure logic
// (Merlin, Dec 20 2026: "New York is missing, I can't move around
// this world, add one of our boats to get across the water... Users
// spawn at liberty, add a minimap that shows points of interest.
// Our amusement park is supposed to live in this world.")
//
// One harbor, three shores: Liberty Island (spawn), New York across
// the water, and the amusement park (Coney Island) on its own shore.
// Pure module: node tests drive layout, collision, boat and minimap
// math directly. Units are metres; +x east, +z south, yaw 0 = north
// (-z), matching lib/world/user-world-controls.js.

/** Statue scale: procedural monument is ~13.5 units; x4 = 54 m of
 *  statue+pedestal on the island (real: 93 m ground-to-torch; the
 *  island is compressed so the harbor stays walkable/boatable). */
export const STATUE_SCALE = 4;
export const STATUE_POS = { x: 0, z: -40 };

/** Spawn: on Liberty Island, south of the statue, facing her. */
export const SPAWN = { x: 0, z: 26, yaw: 0 };

/** Land masses (circles the walker can stand on). Everything else
 *  is harbor water — walkers stop at the shore, the boat crosses. */
export const LAND = [
  { id: 'liberty-island', label: 'Liberty Island', x: 0, z: -10, r: 78 },
  { id: 'new-york', label: 'New York', x: 0, z: -430, r: 230 },
  { id: 'coney-island', label: 'Amusement Park', x: 330, z: 190, r: 120 },
];

/** Docks: where the boat ties up. Boat starts at Liberty dock. */
export const DOCKS = [
  { id: 'liberty-dock', label: 'Liberty Dock', x: 62, z: 30, yaw: -Math.PI / 2 },
  { id: 'nyc-dock', label: 'New York Dock', x: -40, z: -228, yaw: Math.PI },
  { id: 'park-dock', label: 'Park Dock', x: 238, z: 150, yaw: Math.PI / 2 },
];

/** Points of interest for the minimap + INFO. */
export const POIS = [
  { id: 'liberty', label: 'Statue of Liberty', x: STATUE_POS.x, z: STATUE_POS.z, kind: 'statue' },
  { id: 'liberty-dock', label: 'Liberty Dock', x: 62, z: 30, kind: 'dock' },
  { id: 'nyc', label: 'New York', x: 0, z: -380, kind: 'city' },
  { id: 'nyc-dock', label: 'New York Dock', x: -40, z: -228, kind: 'dock' },
  { id: 'park', label: 'Amusement Park', x: 330, z: 190, kind: 'park' },
  { id: 'park-dock', label: 'Park Dock', x: 238, z: 150, kind: 'dock' },
];

/** World bounds for the minimap (metres). */
export const WORLD_BOUNDS = { minX: -280, maxX: 480, minZ: -680, maxZ: 340 };

/** Is (x,z) on dry land (any land circle, shrunk by margin)? */
export function onLand(x, z, margin = 0) {
  return LAND.some((l) => Math.hypot(x - l.x, z - l.z) <= l.r - margin);
}

export function landAt(x, z) {
  return LAND.find((l) => Math.hypot(x - l.x, z - l.z) <= l.r) || null;
}

/**
 * Solid colliders: circles {x,z,r} and boxes {x,z,hw,hd} (axis
 * aligned). Statue pedestal + NYC towers + park structures. The
 * scene builds its meshes from the same lists the tests check, so
 * what you see is what blocks you.
 */
export const STATUE_COLLIDER = { x: STATUE_POS.x, z: STATUE_POS.z, r: 17 };

/** NYC skyline: deterministic towers on the New York shore.
 *  Rows behind the waterfront (z < -300), leaving streets. */
export function nycTowers() {
  const towers = [];
  let seed = 1886;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let gx = -7; gx <= 7; gx++) {
    for (let gz = 0; gz < 6; gz++) {
      if (rnd() < 0.18) continue; // street gaps / plazas
      const x = gx * 34 + (rnd() - 0.5) * 8;
      const z = -320 - gz * 44 - rnd() * 10;
      if (!onLand(x, z, 6)) continue;
      const centreBoost = Math.max(0, 1 - Math.abs(gx) / 8);
      const h = 34 + rnd() * 70 + centreBoost * 85;
      towers.push({ x, z, hw: 10 + rnd() * 5, hd: 10 + rnd() * 5, h, lit: 0.35 + rnd() * 0.6 });
    }
  }
  // Landmarks: one spire tower, one stepped tower, near the shore.
  towers.push({ x: -52, z: -330, hw: 13, hd: 13, h: 168, lit: 0.9, landmark: 'spire' });
  towers.push({ x: 58, z: -345, hw: 15, hd: 15, h: 142, lit: 0.85, landmark: 'stepped' });
  return towers;
}

/** Amusement park structures (Coney Island shore). */
export const PARK = {
  centre: { x: 330, z: 190 },
  wheel: { x: 292, z: 150, r: 26, hubY: 30 },
  coaster: { x: 372, z: 218, r: 34 },
  carousel: { x: 330, z: 196, r: 11 },
  tower: { x: 356, z: 150, r: 6, h: 52 },
  stalls: [
    { x: 306, z: 206 }, { x: 318, z: 224 }, { x: 344, z: 228 },
    { x: 296, z: 182 }, { x: 360, z: 186 },
  ],
};

export function parkColliders() {
  return [
    { x: PARK.wheel.x, z: PARK.wheel.z, r: 5 },
    { x: PARK.carousel.x, z: PARK.carousel.z, r: PARK.carousel.r },
    { x: PARK.tower.x, z: PARK.tower.z, r: PARK.tower.r },
    ...PARK.stalls.map((s) => ({ x: s.x, z: s.z, hw: 4, hd: 3 })),
  ];
}

export function allColliders() {
  return [STATUE_COLLIDER, ...nycTowers(), ...parkColliders()];
}

/**
 * Push a walker (circle radius pr) out of every collider it
 * overlaps. Returns corrected {x,z}. Slide-along falls out of
 * resolving axis penetration per collider.
 */
export function resolveCollisions(x, z, pr, colliders) {
  let px = x, pz = z;
  for (const c of colliders) {
    if (typeof c.r === 'number') {
      const dx = px - c.x, dz = pz - c.z;
      const d = Math.hypot(dx, dz), min = c.r + pr;
      if (d < min) {
        if (d < 1e-6) { px = c.x + min; continue; }
        px = c.x + (dx / d) * min;
        pz = c.z + (dz / d) * min;
      }
    } else {
      const dx = px - c.x, dz = pz - c.z;
      const ox = c.hw + pr - Math.abs(dx);
      const oz = c.hd + pr - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) px = c.x + Math.sign(dx || 1) * (c.hw + pr);
        else pz = c.z + Math.sign(dz || 1) * (c.hd + pr);
      }
    }
  }
  return { x: px, z: pz };
}

/**
 * Walker step: move, collide, and never walk on water — if the new
 * spot is off land, slide along the shore by trying x-only/z-only,
 * else stay. Docks count as land (planks over the water).
 */
export function walkerStep(pos, dx, dz, pr, colliders) {
  const tryPos = (x, z) => {
    const c = resolveCollisions(x, z, pr, colliders);
    return (onLand(c.x, c.z, 1.2) || onDock(c.x, c.z)) ? c : null;
  };
  return tryPos(pos.x + dx, pos.z + dz)
    || tryPos(pos.x + dx, pos.z)
    || tryPos(pos.x, pos.z + dz)
    || { x: pos.x, z: pos.z };
}

/** Dock planks: walkable rectangles from shore into the water. */
export function onDock(x, z) {
  return DOCKS.some((d) => Math.hypot(x - d.x, z - d.z) <= 13);
}

/** Nearest dock within range (for MOUNT BOAT / dismount prompts). */
export function nearestDock(x, z, range = 16) {
  let best = null, bestD = range;
  for (const d of DOCKS) {
    const dist = Math.hypot(x - d.x, z - d.z);
    if (dist < bestD) { bestD = dist; best = d; }
  }
  return best ? { dock: best, dist: bestD } : null;
}

/**
 * Boat: ours — a harbor ferry. Drive with the joystick: up =
 * throttle forward, left/right = steer. Boat stays on water: it
 * grounds (stops) at the shore instead of sailing through land,
 * except inside a dock circle where it can tie up.
 */
export const BOAT = { maxSpeed: 34, accel: 14, turnRate: 1.1, radius: 4.5 }; // 2x boat speed Dec 21, rudder tuned

export function createBoatState() {
  const d = DOCKS[0];
  return { x: d.x + 8, z: d.z, yaw: -Math.PI / 2, speed: 0, dockedAt: d.id }; // bow east, open harbor
}

export function boatStep(boat, joyX, joyY, dt) {
  const b = { ...boat };
  const throttle = Math.max(-0.45, Math.min(1, joyY || 0));
  const target = throttle * BOAT.maxSpeed;
  const dv = BOAT.accel * dt;
  b.speed += Math.max(-dv, Math.min(dv, target - b.speed));
  // Rudder bites with way on, and a touch at rest so a grounded
  // ferry can always turn herself off the shore.
  const rudder = Math.max(0.35, Math.min(1, Math.abs(b.speed) / 6));
  b.yaw -= (joyX || 0) * BOAT.turnRate * dt
    * (b.speed < -0.05 ? -1 : 1) * rudder;
  const nx = b.x - Math.sin(b.yaw) * b.speed * dt;
  const nz = b.z - Math.cos(b.yaw) * b.speed * dt;
  // Grounding: hull centre may enter a dock circle or shallow edge
  // (land shrunk by hull radius) but never sail onto dry land.
  // Slide along the shore where possible instead of dead-stopping.
  const clear = (x, z) => !onLand(x, z, BOAT.radius) || onDock(x, z);
  if (clear(nx, nz)) {
    b.x = nx; b.z = nz;
  } else if (clear(nx, b.z)) {
    b.x = nx; b.speed *= 0.6;
  } else if (clear(b.x, nz)) {
    b.z = nz; b.speed *= 0.6;
  } else {
    b.speed = 0;
  }
  const near = nearestDock(b.x, b.z, 15);
  b.dockedAt = near && Math.abs(b.speed) < 1.2 ? near.dock.id : null;
  return b;
}

/** Minimap projection: world metres -> 0..1 map coords (y down). */
export function toMinimap(x, z, bounds = WORLD_BOUNDS) {
  return {
    u: (x - bounds.minX) / (bounds.maxX - bounds.minX),
    v: (z - bounds.minZ) / (bounds.maxZ - bounds.minZ),
  };
}

/** Heading arrow angle (radians, canvas): yaw 0 = north = up. */
export function headingAngle(yaw) {
  return -yaw + 0; // +0 normalises -0
}
