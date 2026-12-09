// tests/platform-airlock.test.mjs — the platform airlock round
// (Merlin Dec 9, 2026): the just-built ship sitting on a Venus Port
// platform carries its own gold airlock portal, so it boards
// directly — tap the frame (cockpit landing) or walk through it
// (decks landing) — without a reload. The portal is computed in
// lib (platformAirlockPortal) from the local entry + the port mount
// rotation, and shared exactly by the rendered frame
// (ShipInteriors) and the hub entry test (HomeScene), so the two
// can never drift apart. Pure lib — no three.js, no React — except
// the THREE cross-check of the mount transform below.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { platformSpawn, platformAirlockPortal, spacePortAnchor, visibleDockShipIds } from '../lib/ships/venus-port.js';
import { airlockPortalForEntry, yawForDirection, shipAirlockCrossing, SHIP_PORTAL_WIDTH_M } from '../lib/ships/mount.js';
import { SHIP_INTERIORS } from '../lib/ships/interiors.js';
import { notifyFleetChanged, FLEET_CHANGED_EVENT, emptyFleet } from '../lib/ships/fleet.js';

const SHIPS = ['astraeus', 'ixion-small', 'ixion-long', 'placeus'];
const EPS = 1e-9;

function approx(a, b, msg) {
  assert.ok(Math.abs(a - b) < 1e-6, `${msg}: ${a} !== ${b}`);
}

// The mount quaternion the port group carries (components/ships/
// VenusPort.jsx): +Y taken to the port's outward direction.
function threeMount(outward) {
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(outward.x, 0, outward.z).normalize(),
  );
  return (v) => new THREE.Vector3(v.x, v.y, v.z).applyQuaternion(q);
}

test('platformAirlockPortal returns null when there is nothing to portal', () => {
  const anchor = spacePortAnchor(0);
  assert.equal(platformAirlockPortal(null, anchor.position, anchor.outward), null);
  assert.equal(platformAirlockPortal('no-such-ship', anchor.position, anchor.outward), null);
  assert.equal(platformAirlockPortal('astraeus', null, anchor.outward), null);
  assert.equal(platformAirlockPortal('astraeus', anchor.position, null), null);
});

test('every ship gets a world portal at every port, matching a THREE mount reference', () => {
  for (const shipId of SHIPS) {
    const interiorId = shipId === 'ixion-small' || shipId === 'ixion-long' ? 'ixion' : shipId;
    const interior = SHIP_INTERIORS[interiorId];
    const [ax, ay, az] = interior.airlock.localPosition;
    const spawn = platformSpawn(shipId);
    for (let i = 0; i < 4; i++) {
      const anchor = spacePortAnchor(i);
      const portal = platformAirlockPortal(shipId, anchor.position, anchor.outward);
      assert.ok(portal, `${shipId} at port ${i} has a portal`);
      assert.equal(portal.shipId, shipId);
      assert.equal(portal.interiorId, interiorId);
      assert.equal(portal.label, interior.airlock.label);
      // The local centre (port-local frame) carried to world by
      // the mount quaternion, cross-checked with THREE.
      const localCentre = { x: ax * spawn.scale, y: spawn.position[1] + ay * spawn.scale, z: az * spawn.scale };
      const q = threeMount(anchor.outward);
      const expected = q(localCentre);
      approx(portal.x, anchor.position.x + expected.x, `${shipId} port ${i} x`);
      approx(portal.y, anchor.position.y + expected.y, `${shipId} port ${i} y`);
      approx(portal.z, anchor.position.z + expected.z, `${shipId} port ${i} z`);
      // The normal: local normal carried to world, re-normalised
      // in the horizontal plane — a unit horizontal vector. When
      // the carried normal has no horizontal part (Ixion at ports
      // 1 and 3 — its length axis stands vertical there), the
      // frame faces the hub (-outward) instead.
      const nLen = Math.hypot(ax, az);
      const expectedN = q({ x: ax / nLen, y: 0, z: az / nLen });
      const hLen = Math.hypot(expectedN.x, expectedN.z);
      if (hLen > 1e-6) {
        approx(portal.normal.x, expectedN.x / hLen, `${shipId} port ${i} normal x`);
        approx(portal.normal.z, expectedN.z / hLen, `${shipId} port ${i} normal z`);
      } else {
        const oLen = Math.hypot(anchor.outward.x, anchor.outward.z);
        approx(portal.normal.x, -anchor.outward.x / oLen, `${shipId} port ${i} fallback normal x`);
        approx(portal.normal.z, -anchor.outward.z / oLen, `${shipId} port ${i} fallback normal z`);
      }
      assert.ok(Math.abs(Math.hypot(portal.normal.x, portal.normal.z) - 1) < EPS, `${shipId} port ${i} normal is unit`);
      // The frame stands vertically in world: 3 m wide, 4 m tall.
      assert.equal(portal.width, SHIP_PORTAL_WIDTH_M);
      approx(portal.y0, portal.y - 2, `${shipId} port ${i} y0`);
      approx(portal.y1, portal.y + 2, `${shipId} port ${i} y1`);
      // Entry/exit yaws face into / out of the ship along the normal.
      approx(portal.entryYaw, yawForDirection(-portal.normal.x, -portal.normal.z), `${shipId} port ${i} entryYaw`);
      approx(portal.exitYaw, yawForDirection(portal.normal.x, portal.normal.z), `${shipId} port ${i} exitYaw`);
    }
  }
});

test('the platform portal agrees with the dock portal machinery (same local entry)', () => {
  // The local entry the platform portal is built from must give
  // the same local portal airlockPortalForEntry gives the dock —
  // the only difference is the frame it is carried into (port
  // mount vs hub world).
  for (const shipId of SHIPS) {
    const spawn = platformSpawn(shipId);
    const localEntry = {
      shipId,
      position: { x: spawn.position[0], y: spawn.position[1], z: spawn.position[2] },
      rotationY: spawn.rotationY,
      scale: spawn.scale,
    };
    const local = airlockPortalForEntry(localEntry);
    assert.ok(local, `${shipId} has a local portal`);
    const anchor = spacePortAnchor(0);
    const world = platformAirlockPortal(shipId, anchor.position, anchor.outward);
    assert.equal(world.shipId, local.shipId);
    assert.equal(world.interiorId, local.interiorId);
    assert.equal(world.width, local.width);
  }
});

test('the mount transform survives a non-unit outward (defensive normalisation)', () => {
  const anchor = spacePortAnchor(0);
  const a = platformAirlockPortal('astraeus', anchor.position, anchor.outward);
  const b = platformAirlockPortal('astraeus', anchor.position, { x: anchor.outward.x * 3, y: 0, z: anchor.outward.z * 3 });
  approx(a.x, b.x, 'non-unit outward x');
  approx(a.y, b.y, 'non-unit outward y');
  approx(a.z, b.z, 'non-unit outward z');
  approx(a.normal.x, b.normal.x, 'non-unit outward normal x');
  approx(a.normal.z, b.normal.z, 'non-unit outward normal z');
});

test('walking through the platform portal boards it, from the right side only', () => {
  const anchor = spacePortAnchor(0);
  const portal = platformAirlockPortal('astraeus', anchor.position, anchor.outward);
  const n = portal.normal;
  const at = (along, height) => ({
    x: portal.x + n.x * along,
    y: height,
    z: portal.z + n.z * along,
  });
  // Outside -> inside at frame height: boards.
  assert.equal(shipAirlockCrossing(at(2, portal.y), at(-2, portal.y), portal), 'enter');
  // Inside -> outside (walking back out the way you came): no.
  assert.equal(shipAirlockCrossing(at(-2, portal.y), at(2, portal.y), portal), null);
  // Flying over the top of the frame: no.
  assert.equal(shipAirlockCrossing(at(2, portal.y1 + 1), at(-2, portal.y1 + 1), portal), null);
  // Under the frame: no.
  assert.equal(shipAirlockCrossing(at(2, portal.y0 - 1), at(-2, portal.y0 - 1), portal), null);
  // Past the frame's edge (wider than half the 3 m width): no.
  const wide = {
    x: portal.x + n.x * 2 + -n.z * 2,
    y: portal.y,
    z: portal.z + n.z * 2 + n.x * 2,
  };
  const wideIn = {
    x: portal.x + n.x * -2 + -n.z * 2,
    y: portal.y,
    z: portal.z + n.z * -2 + n.x * 2,
  };
  assert.equal(shipAirlockCrossing(wide, wideIn, portal), null);
});

test('the platform ship still stays off the dock row until reload (no double ship)', () => {
  const fleet = { v: 1, ships: [{ shipId: 'astraeus', builtAtMs: 1 }] };
  assert.deepEqual(visibleDockShipIds(fleet, 'astraeus'), [], 'platform ship is not in the dock');
  assert.deepEqual(visibleDockShipIds(fleet, null), ['astraeus'], 'it joins the dock once the session clears');
  const empty = emptyFleet();
  assert.deepEqual(visibleDockShipIds(empty, 'astraeus'), []);
});

test('notifyFleetChanged carries the spawn port index in the event detail', () => {
  let captured = null;
  const prevWindow = globalThis.window;
  globalThis.window = {
    dispatchEvent: (e) => { captured = e; },
    CustomEvent: class {
      constructor(type, opts) { this.type = type; this.detail = (opts && opts.detail) || {}; }
    },
  };
  try {
    notifyFleetChanged('astraeus', 2);
    assert.equal(captured.type, FLEET_CHANGED_EVENT);
    assert.deepEqual(captured.detail, { builtShipId: 'astraeus', spawnPortIndex: 2 });
    notifyFleetChanged('placeus');
    assert.deepEqual(captured.detail, { builtShipId: 'placeus', spawnPortIndex: null });
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});
