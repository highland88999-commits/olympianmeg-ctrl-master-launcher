// tests/ships-interior-mount.test.mjs — ship interior mount
// (Merlin Dec 8, 2026): the airlock portals, the entry/exit
// crossing tests, the interior collision + ground step, and the
// stair span. Pure lib/ships/mount.js — no three.js, no React.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLANETS } from '../lib/god-orbits.js';
import { dockLayout } from '../lib/ships/dock.js';
import {
  SHIP_INTERIOR_POCKET,
  SHIP_INTERIOR_PRELOAD_M,
  SHIP_INTERIOR_CACHE_S,
  SHIP_INTERIOR_WALK_SPEED_M_S,
  SHIP_PORTAL_WIDTH_M,
  SHIP_PORTAL_HEIGHT_M,
  interiorIdForDockShip,
  shipAirlockPortals,
  shipInteriorEntry,
  shipInteriorExitFrame,
  shipAirlockCrossing,
  shipExitCrossing,
  wallSegments,
  wallSegmentsMulti,
  shipCockpitWindow,
  shipInteriorCollisionBoxes,
  shipInteriorObjectBoxes,
  shipInteriorGround,
  shipInteriorGroundY,
  collideShipInteriorBoxes,
  stepShipInterior,
  startShipFade,
} from '../lib/ships/mount.js';
import { SHIP_INTERIORS, shipInteriorRooms } from '../lib/ships/interiors.js';

function platformAndVenus() {
  const venus = PLANETS.find((p) => p.key === 'venus');
  // Mirrors venusPortPlatformPosition() (components/ships/VenusPort.jsx):
  // dir = normalize(venus.center), reach = radius + arm length (70).
  const len = Math.hypot(venus.center.x, venus.center.y, venus.center.z);
  const dir = { x: venus.center.x / len, y: venus.center.y / len, z: venus.center.z / len };
  const reach = venus.radius + 70;
  const platform = {
    x: venus.center.x + dir.x * reach,
    y: venus.center.y + dir.y * reach,
    z: venus.center.z + dir.z * reach,
  };
  return { platform, venus };
}

test('loading rules match the Blade Runner pattern (30 m preload, 30 s cache)', () => {
  assert.equal(SHIP_INTERIOR_PRELOAD_M, 30);
  assert.equal(SHIP_INTERIOR_CACHE_S, 30);
  assert.equal(SHIP_INTERIOR_WALK_SPEED_M_S, 4);
  assert.equal(SHIP_PORTAL_WIDTH_M, 3);
  assert.equal(SHIP_PORTAL_HEIGHT_M, 4);
  assert.deepEqual(SHIP_INTERIOR_POCKET, [0, -3000, 0]);
});

test('dock ship ids map to interior ids (ixion-small lives in ixion)', () => {
  assert.equal(interiorIdForDockShip('astraeus'), 'astraeus');
  assert.equal(interiorIdForDockShip('ixion-small'), 'ixion');
  assert.equal(interiorIdForDockShip('placeus'), 'placeus');
});

test('airlock portals: one per docked ship, on the ship side, normal points out', () => {
  const { platform, venus } = platformAndVenus();
  const portals = shipAirlockPortals(platform, venus.center);
  assert.equal(portals.length, 4);
  assert.deepEqual(portals.map((p) => p.shipId), ['astraeus', 'ixion-small', 'placeus', 'ixion-long']);
  assert.deepEqual(portals.map((p) => p.interiorId), ['astraeus', 'ixion', 'placeus', 'ixion']);
  const layout = dockLayout(platform, venus.center);
  for (const p of portals) {
    const entry = layout.find((e) => e.shipId === p.shipId);
    const interior = SHIP_INTERIORS[p.interiorId];
    const local = interior.airlock.localPosition;
    // The portal sits on the ship's side, at the dock scale.
    const dist = Math.hypot(p.x - entry.position.x, p.z - entry.position.z);
    assert.ok(Math.abs(dist - Math.hypot(local[0], local[2]) * entry.scale) < 1e-9, `${p.shipId} portal is at the airlock radius`);
    // The normal is a unit vector pointing away from the ship centre.
    assert.ok(Math.abs(Math.hypot(p.normal.x, p.normal.z) - 1) < 1e-9, `${p.shipId} normal is unit`);
    const dot = (p.x - entry.position.x) * p.normal.x + (p.z - entry.position.z) * p.normal.z;
    assert.ok(dot > 0, `${p.shipId} normal points out of the ship`);
    // The frame is 4 m tall, centred on the airlock.
    assert.equal(p.y1 - p.y0, 4);
    assert.ok(Math.abs((p.y0 + p.y1) / 2 - p.y) < 1e-9, `${p.shipId} frame centred on the airlock`);
    assert.equal(p.width, 3);
  }
  assert.deepEqual(shipAirlockPortals(null, null), []);
});

test('entry landing: inside the first room, east of the exit frame, facing in', () => {
  for (const shipId of ['astraeus', 'ixion', 'placeus']) {
    const entry = shipInteriorEntry(shipId);
    const frame = shipInteriorExitFrame(shipId);
    const first = shipInteriorRooms(shipId)[0];
    assert.ok(entry, `${shipId} has an entry`);
    // Inside the first room (with margin).
    assert.ok(entry.x > first.x - first.w / 2 + 1 && entry.x < first.x + first.w / 2 - 1, `${shipId} entry x inside first room`);
    assert.ok(entry.z > first.z - first.d / 2 + 1 && entry.z < first.z + first.d / 2 - 1, `${shipId} entry z inside first room`);
    assert.equal(entry.y, first.y0, `${shipId} entry on the first room floor`);
    // East of the exit frame (the walker enters facing in, exits back west).
    assert.ok(entry.x > frame.x, `${shipId} entry is east of the exit frame`);
    // Facing +x (east, into the interior): forward = (-sin yaw, -cos yaw).
    assert.ok(Math.abs(entry.yaw - (-Math.PI / 2)) < 1e-9, `${shipId} entry yaw faces +x`);
    // The exit frame matches the scene's frame spot (west wall + 1.5 m).
    assert.ok(Math.abs(frame.x - (first.x - first.w / 2 + 1.5)) < 1e-9, `${shipId} exit frame x matches the scene`);
    assert.equal(frame.z, first.z);
    assert.equal(frame.y0, first.y0);
    assert.equal(frame.y1, first.y0 + 4);
  }
});

test('airlock crossing: enter only from outside to inside, within the frame', () => {
  const { platform, venus } = platformAndVenus();
  const [portal] = shipAirlockPortals(platform, venus.center);
  const n = portal.normal;
  // A point outside the portal (along +normal) and one inside (-normal).
  const outside = { x: portal.x + n.x * 2, y: portal.y, z: portal.z + n.z * 2 };
  const inside = { x: portal.x - n.x * 2, y: portal.y, z: portal.z - n.z * 2 };
  assert.equal(shipAirlockCrossing(outside, inside, portal), 'enter');
  // Wrong way (inside -> outside) is not an entry.
  assert.equal(shipAirlockCrossing(inside, outside, portal), null);
  // Crossing outside the frame width is not an entry.
  const side = { x: portal.x - n.z * 5, z: portal.z + n.x * 5 };
  const outSide = { x: side.x + n.x * 2, y: portal.y, z: side.z + n.z * 2 };
  const inSide = { x: side.x - n.x * 2, y: portal.y, z: side.z - n.z * 2 };
  assert.equal(shipAirlockCrossing(outSide, inSide, portal), null);
  // Crossing above the frame is not an entry (the walker must be at frame height).
  const highOut = { ...outside, y: portal.y1 + 5 };
  const highIn = { ...inside, y: portal.y1 + 5 };
  assert.equal(shipAirlockCrossing(highOut, highIn, portal), null);
  // A step that never reaches the plane is not an entry.
  const near = { x: portal.x + n.x * 3, y: portal.y, z: portal.z + n.z * 3 };
  const nearer = { x: portal.x + n.x * 1, y: portal.y, z: portal.z + n.z * 1 };
  assert.equal(shipAirlockCrossing(near, nearer, portal), null);
});

test('exit crossing: west through the frame plane, within the frame', () => {
  const frame = shipInteriorExitFrame('astraeus');
  const at = (x, z, y) => ({ x, y: y ?? frame.y0, z });
  // Walking west across the frame plane at the frame centre exits.
  assert.equal(shipExitCrossing(at(frame.x + 1, frame.z), at(frame.x - 1, frame.z), frame), 'exit');
  // Walking east (back into the room) is not an exit.
  assert.equal(shipExitCrossing(at(frame.x - 1, frame.z), at(frame.x + 1, frame.z), frame), null);
  // Crossing outside the frame width is not an exit.
  assert.equal(shipExitCrossing(at(frame.x + 1, frame.z + 5), at(frame.x - 1, frame.z + 5), frame), null);
  // A step that never reaches the plane is not an exit.
  assert.equal(shipExitCrossing(at(frame.x + 3, frame.z), at(frame.x + 2, frame.z), frame), null);
});

test('wall segments split around the archway gap (same math as the scene)', () => {
  assert.deepEqual(wallSegments(10, null, 3), [{ centre: 0, len: 10 }]);
  const segs = wallSegments(10, 0, 3);
  assert.equal(segs.length, 2);
  // Gap from -1.5 to +1.5; segments cover [-5, -1.5] and [1.5, 5].
  assert.ok(Math.abs(segs[0].centre - (-3.25)) < 1e-9 && Math.abs(segs[0].len - 3.5) < 1e-9);
  assert.ok(Math.abs(segs[1].centre - 3.25) < 1e-9 && Math.abs(segs[1].len - 3.5) < 1e-9);
});

test('collision boxes leave the archway gaps open and the exit frame reachable', () => {
  for (const shipId of ['astraeus', 'ixion', 'placeus']) {
    const boxes = shipInteriorCollisionBoxes(shipId);
    assert.ok(boxes.length > 0, `${shipId} has wall boxes`);
    const rooms = shipInteriorRooms(shipId);
    // Every room with an archway has a gap: the gap centre is not inside any box.
    for (const room of rooms) {
      for (const a of room.archways || []) {
        let gx, gz;
        if (a.wall === 'north') { gx = room.x + a.at; gz = room.z - room.d / 2; }
        if (a.wall === 'south') { gx = room.x + a.at; gz = room.z + room.d / 2; }
        if (a.wall === 'west') { gx = room.x - room.w / 2; gz = room.z + a.at; }
        if (a.wall === 'east') { gx = room.x + room.w / 2; gz = room.z + a.at; }
        const blocked = boxes.some((b) => gx >= b.minX - 0.4 && gx <= b.maxX + 0.4 && gz >= b.minZ - 0.4 && gz <= b.maxZ + 0.4 && room.y0 >= b.minY && room.y0 < b.maxY);
        assert.equal(blocked, false, `${shipId}:${room.id} ${a.wall} archway gap is open`);
      }
    }
    // The exit frame spot (west wall + 1.5) is not inside any wall box.
    const frame = shipInteriorExitFrame(shipId);
    const entry = shipInteriorEntry(shipId);
    const blocked = boxes.some((b) => entry.x >= b.minX - 0.4 && entry.x <= b.maxX + 0.4 && entry.z >= b.minZ - 0.4 && entry.z <= b.maxZ + 0.4 && entry.y >= b.minY && entry.y < b.maxY);
    assert.equal(blocked, false, `${shipId} entry landing is not inside a wall`);
  }
});

test('ground: room floors return y0; stair flights span the decks they join', () => {
  // Placeus farm (y0 8) -> food (y0 4): the flight spans 4..8.
  const { flights } = shipInteriorGround('placeus');
  assert.equal(flights.length, 3);
  const farmFood = flights[0];
  assert.equal(farmFood.y0, 8, 'flight high end is the farm floor');
  assert.equal(farmFood.y1, 4, 'flight low end is the food floor');
  assert.equal(shipInteriorGroundY(0, 0, 8, 'placeus'), 8, 'farm floor is 8');
  assert.equal(shipInteriorGroundY(0, 0, 4, 'placeus'), 4, 'food floor is 4');
  // Mid-ramp: halfway along the farm-food flight the ground is ~6.
  const midX = (farmFood.x0 + farmFood.x1) / 2;
  const midZ = (farmFood.z0 + farmFood.z1) / 2;
  const midY = shipInteriorGroundY(midX, midZ, 6, 'placeus');
  assert.ok(midY !== null && Math.abs(midY - 6) < 0.5, `mid-ramp ground is ~6, got ${midY}`);
  // Ixion drive room is below the cockpit (y0 -4).
  assert.equal(shipInteriorGroundY(0, 0, -4, 'ixion'), -4, 'drive room floor is -4');
  // No ground over a gap returns null (a drop, not a floor).
  assert.equal(shipInteriorGroundY(500, 500, 0, 'astraeus'), null);
});

test('step: the walker stays on the floor, walls block, archways pass', () => {
  // Steps are per-frame (walk speed 4 m/s at 60 fps ≈ 0.067 m/frame) —
  // a single 20 m step would tunnel a thin wall, as in the Blade Runner
  // step, so the test walks frame by frame like the real caller.
  const FRAME = 4 * 0.016;
  const walk = (pos, dx, dz, shipId, frames = 200) => {
    let p = pos;
    for (let i = 0; i < frames; i++) {
      const next = stepShipInterior(p, dx, dz, shipId);
      // Stop when a frame makes no progress (a wall stopped the walker).
      if (Math.abs(next.x - p.x) < 1e-9 && Math.abs(next.z - p.z) < 1e-9) { p = next; break; }
      p = next;
    }
    return p;
  };
  // Astraeus bridge: walk east across the room — the floor holds y=0.
  let pos = walk({ x: -12, z: 0, y: 0, vy: 0 }, FRAME, 0, 'astraeus', 30);
  assert.ok(pos.x > -12 && pos.x <= -6, `walked east across the bridge (x=${pos.x})`);
  assert.equal(pos.y, 0, 'floor holds y=0');
  assert.ok(pos.grounded, 'grounded on the bridge floor');
  // Walk north into the bridge wall — the push-out stops the walker.
  pos = walk({ x: -12, z: 0, y: 0, vy: 0 }, 0, -FRAME, 'astraeus');
  assert.ok(pos.z > -7, `north wall blocks (z=${pos.z})`);
  assert.equal(pos.y, 0, 'still on the floor after hitting the wall');
  // Walk east through the bridge east archway into the spine corridor.
  pos = walk({ x: -7, z: 0, y: 0, vy: 0 }, FRAME, 0, 'astraeus', 60);
  assert.ok(pos.x > -6, `archway passes (x=${pos.x})`);
  // Walk west through the exit frame plane from the entry landing.
  const entry = shipInteriorEntry('astraeus');
  pos = { x: entry.x, z: entry.z, y: entry.y, vy: 0 };
  const frame = shipInteriorExitFrame('astraeus');
  const next = stepShipInterior(pos, -2, 0, 'astraeus');
  assert.ok(next.x < entry.x, 'walker moves west toward the frame');
  assert.ok(next.x >= frame.x - 0.5, 'wall stops the walker at the frame, not past it');
});

// Cockpit-godsize round (Merlin Dec 9, 2026): the walker passed
// straight through tables, consoles and cabinets — the collision
// covered walls only. Every prop, console body and orb cabinet now
// carries a solid box matching the mesh the scene renders.
test('object boxes: one per prop, console and orb cabinet, matching the scene', () => {
  for (const shipId of ['astraeus', 'ixion', 'placeus']) {
    const rooms = shipInteriorRooms(shipId);
    const boxes = shipInteriorObjectBoxes(shipId);
    const props = rooms.flatMap((r) => r.props || []);
    const consoles = rooms.filter((r) => r.console);
    const cabinets = rooms.filter((r) => r.orbCabinet);
    assert.equal(boxes.length, props.length + consoles.length + cabinets.length, `${shipId}: box count`);
    // Every prop box sits exactly on its prop (room + prop offset, w/d/h).
    for (const r of rooms) {
      for (const pr of r.props || []) {
        const hit = boxes.find((b) => Math.abs(b.minX - (r.x + pr.x - pr.w / 2)) < 1e-9 && Math.abs(b.maxY - (r.y0 + pr.h)) < 1e-9);
        assert.ok(hit, `${shipId} ${r.id} prop ${pr.kind} has its box`);
      }
      if (r.console) {
        const cx = r.x + r.console.x;
        const cz = r.z + r.console.z;
        const hit = boxes.find((b) => Math.abs(b.minX - (cx - 1.5)) < 1e-9 && Math.abs(b.minZ - (cz - 0.3)) < 1e-9);
        assert.ok(hit, `${shipId} ${r.id} console body has its box (3 x 0.6)`);
      }
      if (r.orbCabinet) {
        const cx = r.x + r.orbCabinet.x;
        const hit = boxes.find((b) => Math.abs(b.minX - (cx - 1.2)) < 1e-9 && Math.abs(b.maxY - (r.y0 + 1.8)) < 1e-9);
        assert.ok(hit, `${shipId} ${r.id} orb cabinet has its box (2.4 x 0.5 x 1.8)`);
      }
    }
  }
});

test('object boxes stop the walker: a table and a console are solid', () => {
  // Placeus food court: walk south into the middle dining table (6 x 2 at 0,0).
  let pos = { x: 0, z: -4, y: 4, vy: 0 };
  for (let i = 0; i < 200; i++) {
    const next = stepShipInterior(pos, 0, 0.06, 'placeus');
    if (Math.abs(next.z - pos.z) < 1e-9) { pos = next; break; }
    pos = next;
  }
  assert.ok(pos.z < -1, `dining table blocks the walker (z=${pos.z})`);
  // Placeus cockpit: walk north into the cockpit console (3 x 0.6 at -31,-3).
  pos = { x: -31, z: 0, y: 4, vy: 0 };
  for (let i = 0; i < 200; i++) {
    const next = stepShipInterior(pos, 0, -0.06, 'placeus');
    if (Math.abs(next.z - pos.z) < 1e-9) { pos = next; break; }
    pos = next;
  }
  assert.ok(pos.z > -2.4, `cockpit console blocks the walker (z=${pos.z})`);
  // The archway stays open: the food-court east archway still passes.
  pos = { x: 18, z: 0, y: 4, vy: 0 };
  for (let i = 0; i < 60; i++) pos = stepShipInterior(pos, 0.06, 0, 'placeus');
  assert.ok(pos.x > 20, `east archway still passes (x=${pos.x})`);
});

test('wallSegmentsMulti splits around two gaps (archway + window)', () => {
  const segs = wallSegmentsMulti(14, [{ at: 0, width: 3 }, { at: -4.5, width: 4 }]);
  assert.deepEqual(segs.map((g) => [g.centre, g.len]), [[-6.75, 0.5], [-2, 1], [4.25, 5.5]]);
  assert.deepEqual(wallSegmentsMulti(10, []), [{ centre: 0, len: 10 }]);
  assert.deepEqual(wallSegmentsMulti(9, [{ at: -3, width: 1.5 }, { at: 0, width: 3 }]), [
    { centre: -4.125, len: 0.75 },
    { centre: -1.875, len: 0.75 },
    { centre: 3, len: 3 },
  ]);
});

test('cockpit windows: one per interior, in the mirror-direction wall', () => {
  assert.deepEqual(shipCockpitWindow('astraeus'), { room: 'bridge', wall: 'west', at: -4.5, width: 4, y0: 0.8, y1: 3.2 });
  assert.deepEqual(shipCockpitWindow('ixion'), { room: 'cockpit', wall: 'east', at: -3, width: 1.5, y0: 0.8, y1: 3.2 });
  assert.deepEqual(shipCockpitWindow('placeus'), { room: 'cockpit', wall: 'west', at: 0, width: 6, y0: 0.8, y1: 3.2 });
  assert.equal(shipCockpitWindow('nope'), null);
});

test('cockpit window: solid at every height — the walker cannot pass through the glass', () => {
  // Push-out at the window plane, at foot level, mid-glass and above
  // the lintel: every height must stop the walker (sill / glass / lintel).
  for (const [shipId, y, wallX, z] of [
    ['placeus', 4, -34, 0],
    ['placeus', 6, -34, 0],
    ['placeus', 7.6, -34, 0],
    ['astraeus', 0, -18, -4.5],
    ['astraeus', 2, -18, -4.5],
    ['ixion', 0, 4.5, -3],
    ['ixion', 2, 4.5, -3],
  ]) {
    const boxes = [...shipInteriorCollisionBoxes(shipId), ...shipInteriorObjectBoxes(shipId)];
    const out = collideShipInteriorBoxes(wallX, z, y, boxes);
    assert.ok(Math.abs(out.x - wallX) > 0.1, `${shipId} window wall blocks at y=${y} (x=${out.x})`);
  }
  // ...but the archway beside the Astraeus bridge window still passes.
  const boxes = shipInteriorCollisionBoxes('astraeus');
  const out = collideShipInteriorBoxes(-18, 0, 0, boxes);
  assert.ok(Math.abs(out.x - -18) < 0.01 && Math.abs(out.z - 0) < 0.01, 'bridge west archway stays open');
});

test('startShipFade manualLift holds the fade until the caller lifts it', async () => {
  const el = { style: {} };
  let done = false;
  const lift = startShipFade(el, () => { done = true; }, { manualLift: true });
  assert.equal(typeof lift, 'function');
  assert.equal(el.style.opacity, '1');
  assert.equal(done, false);
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(done, true, 'done runs at the peak');
  assert.equal(el.style.opacity, '1', 'manual lift holds the fade down');
  lift();
  assert.equal(el.style.opacity, '0', 'caller lift clears the fade');
  // Automatic mode still lifts on its own.
  const el2 = { style: {} };
  let done2 = false;
  startShipFade(el2, () => { done2 = true; });
  await new Promise((r) => setTimeout(r, 250));
  assert.equal(done2, true);
  assert.equal(el2.style.opacity, '0', 'automatic lift clears the fade');
});
