// lib/argon/boarding.js — Argon footage fixes (Merlin, Dec 28
// 2026): buildings solid, ships boardable on foot (gangplank +
// true deck rectangle), water graphics that move, boarding
// destination menu law, speeder summon/hijack law. Pure: no DOM,
// no React, no THREE. Node tests drive it directly.

// --- Solid buildings / landmarks / trees ---------------------------
// Colliders are oriented rectangles (buildings, sign boards) or
// circles (towers, trunks, domes-as-rings). pushOutOfColliders
// moves a point out of every collider it overlaps, sliding along
// walls instead of stopping dead, and only while the point is
// below the collider's height (jump / speeder over a roof is
// allowed; walking through a wall is not).
export function rectCollider(x, z, halfW, halfD, rotY = 0, height = Infinity) {
  return { kind: 'rect', x, z, halfW, halfD, cos: Math.cos(rotY), sin: Math.sin(rotY), height };
}
export function circleCollider(x, z, r, height = Infinity) {
  return { kind: 'circle', x, z, r, height };
}
// A dome is a ring wall: solid at its rim, open inside and out.
export function ringCollider(x, z, r, thickness = 3, height = Infinity) {
  return { kind: 'ring', x, z, r, thickness, height };
}

export function pushOutOfColliders(pos, colliders, radius = 1.6) {
  let { x, z } = pos;
  const y = Number.isFinite(pos.y) ? pos.y : 0;
  let pushed = false;
  for (const c of colliders || []) {
    if (y >= (c.height ?? Infinity)) continue;
    // Cheap reject before the exact test.
    const reach = (c.kind === 'rect' ? Math.hypot(c.halfW, c.halfD) : c.r + (c.thickness || 0)) + radius;
    const dx0 = x - c.x; const dz0 = z - c.z;
    if (dx0 * dx0 + dz0 * dz0 > reach * reach) continue;
    if (c.kind === 'circle') {
      const d = Math.hypot(dx0, dz0);
      const min = c.r + radius;
      if (d < min) {
        const s = d > 0.001 ? min / d : 0;
        x = c.x + (d > 0.001 ? dx0 * s : min);
        z = c.z + (d > 0.001 ? dz0 * s : 0);
        pushed = true;
      }
    } else if (c.kind === 'ring') {
      const d = Math.hypot(dx0, dz0);
      const half = c.thickness / 2 + radius;
      if (Math.abs(d - c.r) < half && d > 0.001) {
        const target = d >= c.r ? c.r + half : Math.max(0.001, c.r - half);
        x = c.x + (dx0 / d) * target;
        z = c.z + (dz0 / d) * target;
        pushed = true;
      }
    } else {
      // World -> collider local (rotY about Y, three.js sense).
      const lx = dx0 * c.cos - dz0 * c.sin;
      const lz = dx0 * c.sin + dz0 * c.cos;
      const px = c.halfW + radius - Math.abs(lx);
      const pz = c.halfD + radius - Math.abs(lz);
      if (px > 0 && pz > 0) {
        // Push out along the shallower axis: slide along the wall.
        let nlx = lx; let nlz = lz;
        if (px < pz) nlx = (lx >= 0 ? 1 : -1) * (c.halfW + radius);
        else nlz = (lz >= 0 ? 1 : -1) * (c.halfD + radius);
        x = c.x + nlx * c.cos + nlz * c.sin;
        z = c.z - nlx * c.sin + nlz * c.cos;
        pushed = true;
      }
    }
  }
  return { x, z, pushed };
}

// --- Boardable ships ------------------------------------------------
// A ship's deck is a true rectangle in ship-local space (length
// along local X, beam along local Z), not a circle: you can walk
// the whole deck and step off the rail anywhere. The gangplank
// hangs off the +Z side amidships and ramps from dock/land height
// up to deck height, so a ship at a dock is boardable ON FOOT —
// the old circle check demanded you already be near deck height,
// which made walking aboard impossible.
export const DECK = Object.freeze({
  lengthM: 20, beamM: 6.4, deckY: 4.9, // at ship scale 1
  plankHalfWidthM: 2.2, plankRunM: 16,
});

export function shipLocal(pos, ship) {
  const dx = pos.x - ship.x; const dz = pos.z - ship.z;
  const cos = Math.cos(ship.rotY || 0); const sin = Math.sin(ship.rotY || 0);
  return { lx: dx * cos - dz * sin, lz: dx * sin + dz * cos };
}
export function shipWorld(local, ship) {
  const cos = Math.cos(ship.rotY || 0); const sin = Math.sin(ship.rotY || 0);
  return {
    x: ship.x + local.lx * cos + local.lz * sin,
    z: ship.z - local.lx * sin + local.lz * cos,
  };
}

// Ground height a ship offers at a world point, or null.
// kind: 'deck' on the deck rectangle, 'plank' on the gangplank.
export function shipGroundAt(pos, ship) {
  const scale = ship.scale || 1;
  const { lx, lz } = shipLocal(pos, ship);
  const halfL = (DECK.lengthM / 2) * scale;
  const halfB = (DECK.beamM / 2) * scale;
  const deckY = ship.y + DECK.deckY * scale;
  if (Math.abs(lx) <= halfL && Math.abs(lz) <= halfB) {
    return { y: deckY, kind: 'deck', lx, lz };
  }
  const plankHalf = DECK.plankHalfWidthM * scale;
  const run = DECK.plankRunM * scale;
  if (Math.abs(lx) <= plankHalf && lz > halfB && lz <= halfB + run + 1e-6) {
    const f = Math.max(0, Math.min(1, 1 - (lz - halfB) / run)); // 1 at deck edge, 0 at foot
    const footY = Number.isFinite(ship.plankFootY) ? ship.plankFootY : 0;
    return { y: footY + (deckY - footY) * f, kind: 'plank', lx, lz };
  }
  return null;
}

// Hull solidity from outside: below deck height and not on the
// plank, the hull pushes you out — no walking through a ship.
export function pushOutOfHull(pos, ship, radius = 1.6) {
  const scale = ship.scale || 1;
  const deckY = ship.y + DECK.deckY * scale;
  if ((pos.y ?? 0) >= deckY - 1) return { x: pos.x, z: pos.z, pushed: false };
  const ground = shipGroundAt(pos, ship);
  if (ground && ground.kind === 'plank' && (pos.y ?? 0) >= ground.y - 3) {
    return { x: pos.x, z: pos.z, pushed: false };
  }
  const halfL = (DECK.lengthM / 2) * scale + radius;
  const halfB = (DECK.beamM / 2) * scale + radius;
  const { lx, lz } = shipLocal(pos, ship);
  if (Math.abs(lx) >= halfL || Math.abs(lz) >= halfB) {
    return { x: pos.x, z: pos.z, pushed: false };
  }
  const px = halfL - Math.abs(lx); const pz = halfB - Math.abs(lz);
  const local = px < pz
    ? { lx: (lx >= 0 ? 1 : -1) * halfL, lz }
    : { lx, lz: (lz >= 0 ? 1 : -1) * halfB };
  const w = shipWorld(local, ship);
  return { x: w.x, z: w.z, pushed: true };
}

// --- Moving water ---------------------------------------------------
// Flow offsets advance with time and wrap in [0,1): the sea, its
// overlay, and the wake all read as moving water, never a static
// graphic. Speeds derived, Merlin to ratify.
export const WATER_FLOW = Object.freeze({
  sea: { x: 0.008, y: 0.0035 },
  overlay: { x: -0.014, y: 0.006 },
  wake: { x: 0, y: -0.55 },
});
export function waterOffset(flow, timeS) {
  const wrap = (v) => ((v % 1) + 1) % 1;
  return { x: wrap(flow.x * timeS), y: wrap(flow.y * timeS) };
}

// --- Boarding destination menu --------------------------------------
// Boarding your ship opens the menu first: pick a destination
// city and sail the cargo course (pirates raid the crossing), or
// FREE ROAM and sail her yourself (pirates still come), or just
// walk her deck. The menu only opens near your own ship, on foot.
export function boardingMenuVerdict({ mode, phase, distanceM, deckRadiusM }) {
  if (mode === 'helm') return { ok: false, reason: 'at-helm' };
  if (mode === 'speeder') return { ok: false, reason: 'on-speeder' };
  if (phase === 'raid') return { ok: false, reason: 'raid' };
  if (phase === 'sailing') return { ok: false, reason: 'sailing' };
  if (!(distanceM <= deckRadiusM + 60)) return { ok: false, reason: 'ship-away' };
  return { ok: true, reason: 'open' };
}

// Free-roam pirate encounters: first raid shortly after taking
// the helm free, then on a slower drum. Derived, to ratify.
export const FREE_ROAM_RAID = Object.freeze({ firstAfterS: 22, thenEveryS: 80 });

// --- Speeder: summon / hijack ---------------------------------------
// One orb, context law: mounted -> dismount; an enemy speeder in
// reach -> hijack her (rider thrown off, killable, souls if he
// dies); your speeder near -> mount; otherwise summon yours to
// your side. Reach derived, to ratify.
export const SPEEDER = Object.freeze({
  hijackRangeM: 80, mountRangeM: 20, speedMps: 58, hoverM: 3.2,
  riderHealth: 60, riderSouls: 3,
});
export function speederOrbVerdict({ mounted, enemyDistanceM, ownDistanceM }) {
  if (mounted) return { action: 'dismount' };
  if (Number.isFinite(enemyDistanceM) && enemyDistanceM <= SPEEDER.hijackRangeM) {
    return { action: 'hijack' };
  }
  if (Number.isFinite(ownDistanceM) && ownDistanceM <= SPEEDER.mountRangeM) {
    return { action: 'mount' };
  }
  return { action: 'summon' };
}

// --- Camera-true drive + no-fight camera (Merlin Dec 28) -----------
// The fight, named: speeder/helm steering was HEADING-relative
// (stick X turned the nose, stick Y throttled along it) while the
// camera is user-look persistent. Swipe the look sideways or back
// and stick-up drove the craft across / toward the screen — the
// directions lied and you fought the camera to re-align. The law
// now matches on-foot cameraRelativeMove exactly: stick up travels
// where the CAMERA looks, right travels right of view, at every
// camera yaw; the craft heading eases (shortest arc, capped rate)
// to the travel direction and the camera never chases it.
export function cameraTrueDrive(cameraYaw, stick, { speed = 1 } = {}) {
  let x = stick && Number.isFinite(stick.x) ? stick.x : 0;
  let y = stick && Number.isFinite(stick.y) ? stick.y : 0;
  const mag = Math.hypot(x, y);
  if (mag < 0.08) return null;
  if (mag > 1) { x /= mag; y /= mag; }
  const rel = Math.atan2(x, y); // 0 = stick up, + = stick right
  const desired = cameraYaw - rel; // camera-law heading convention
  const v = Math.min(1, mag) * speed;
  const vx = -Math.sin(desired) * v;
  const vz = -Math.cos(desired) * v;
  return {
    vx, vz, speed: v, throttle: Math.min(1, mag),
    // Craft heading in Argon's math convention (atan2(z, x)):
    heading: Math.atan2(vz, vx),
  };
}

// Shortest-arc heading ease for craft (math-angle convention),
// capped rate so a ship/speeder swings, never snaps or spins long.
export function turnCraftToward(heading, target, dt, rate = 1.6) {
  let d = (target - heading) % (Math.PI * 2);
  if (d >= Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  const maxStep = rate * Math.max(0, Math.min(0.1, Number(dt) || 0));
  if (Math.abs(d) <= maxStep) return target;
  return heading + Math.sign(d) * maxStep;
}

// Exponential damp for camera distance / focus lift: mode changes
// (foot 34 m -> speeder 38 -> helm 250) used to SNAP the framing,
// which reads as the camera fighting you. It eases now.
export function dampValue(current, target, dt, rate = 3.2) {
  const t = 1 - Math.exp(-rate * Math.max(0, Math.min(0.1, Number(dt) || 0)));
  return current + (target - current) * t;
}

// --- Speeder secondary fire: LASERS (Merlin Dec 28) -----------------
// Secondary-fire orb in the chain/GAZE slot (HUD_RIGHT.secondary),
// shown only while riding — the same pattern as CHAIN/GAZE showing
// only when that secondary is active. Twin bolts, aimed where the
// CAMERA looks (true direction, pitch included), hold to keep
// firing. Numbers derived, Merlin to ratify.
export const SPEEDER_LASER = Object.freeze({
  cooldownMs: 180, rangeM: 420, speedMps: 520,
  shipDamage: 26, riderDamage: 18, twinOffsetM: 2.6, noseM: 7,
});
export function laserDirection(cameraYaw, cameraPitch) {
  const cp = Math.cos(cameraPitch || 0);
  return {
    x: -Math.sin(cameraYaw) * cp,
    y: Math.sin(cameraPitch || 0),
    z: -Math.cos(cameraYaw) * cp,
  };
}
// Twin bolt origins either side of the speeder nose, straddling the
// camera aim line so the pair converges on where you look.
export function laserVolley(pos, cameraYaw, cameraPitch) {
  const dir = laserDirection(cameraYaw, cameraPitch);
  const right = { x: Math.cos(cameraYaw), z: -Math.sin(cameraYaw) };
  const origins = [-1, 1].map((side) => ({
    x: pos.x + dir.x * SPEEDER_LASER.noseM + right.x * SPEEDER_LASER.twinOffsetM * side,
    y: pos.y + 2.2 + dir.y * SPEEDER_LASER.noseM,
    z: pos.z + dir.z * SPEEDER_LASER.noseM + right.z * SPEEDER_LASER.twinOffsetM * side,
  }));
  return { dir, origins };
}

// --- Ship health: internal only, NO visible bars (Merlin Dec 28) ----
// Every ship carries hull health and sinks at zero — own ship, NPC
// haulers, the pirate raid ship, peer captains (their client owns
// theirs). No health bar sprite, no hull number in HUD or messages:
// damage reads as a qualitative state + the ship listing harder as
// she takes water. Thresholds/list derived, Merlin to ratify.
export const RAID_SHIP_HULL = 520; // pirate ship internal hull
export const SHIP_SINK = Object.freeze({ sinkSeconds: 4, respawnSeconds: 20 });
export function shipHullState(hull, maxHull) {
  const frac = maxHull > 0 ? Math.max(0, Math.min(1, hull / maxHull)) : 0;
  if (hull <= 0) return 'sinking';
  if (frac <= 0.18) return 'breaking';
  if (frac <= 0.45) return 'holed';
  if (frac <= 0.75) return 'scuffed';
  return 'sound';
}
export const SHIP_DAMAGE_WORDS = Object.freeze({
  sound: 'still sound',
  scuffed: 'scuffed and groaning',
  holed: 'holed and taking water',
  breaking: 'breaking up — she cannot take much more',
  sinking: 'going down',
});
// List (roll) a damaged ship carries, radians: sound ships ride
// flat, a breaking ship lists hard. Visible damage, never a bar.
export function shipListAngle(hull, maxHull) {
  const frac = maxHull > 0 ? Math.max(0, Math.min(1, hull / maxHull)) : 0;
  return (1 - frac) * 0.16;
}
export function applyShipDamage(hull, damage, maxHull) {
  const next = Math.max(0, (Number(hull) || 0) - Math.max(0, Number(damage) || 0));
  return {
    hull: next,
    sunk: next <= 0,
    state: shipHullState(next, maxHull),
    words: SHIP_DAMAGE_WORDS[shipHullState(next, maxHull)],
  };
}

// LASERS orb slot: portrait phones use the exact chain/GAZE
// secondary slot (HUD_RIGHT.secondary: right 182, bottom 252,
// 56 px — clear of GRAPPLE/VIEW/SNAP/REALM panel). Compact /
// landscape viewports re-stack ControlsCore, and bottom 252 would
// park the orb up in the INFO/REALM panels — so compact gets a
// bottom slot clear of joystick, SNAP, both orb columns and the
// panels, and narrow phones get the left column above the stick.
export function laserOrbRect(width, height) {
  const w = Number.isFinite(width) ? width : 390;
  const h = Number.isFinite(height) ? height : 844;
  if (w >= 360 && h >= 700) {
    return { right: 182, bottom: 252, size: 56, x: w - 182 - 56, y: h - 252 - 56 };
  }
  if (w < 360) {
    return { left: 10, bottom: 122, size: 52, x: 10, y: h - 122 - 52 };
  }
  return { right: 196, bottom: 24, size: 52, x: w - 196 - 52, y: h - 24 - 52 };
}
