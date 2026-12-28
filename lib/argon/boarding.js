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
