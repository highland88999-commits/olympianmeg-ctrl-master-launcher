// Headless tests for app/middle-earth/gondor.js — the Great
// Hall, the tunnels, the chest chamber, and the ring chest
// itself. Real THREE, no DOM: the builders take R as a parameter.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const G = await import('../gondor.js');

test('constants: hall, tunnel and chamber sit far from the city', () => {
  assert.deepEqual(G.HALL_DOOR_HOME, { x: 0, z: -103 });
  assert.equal(G.HALL.cx, -1200);
  assert.equal(G.HALL.cz, -1200);
  assert.equal(G.HALL.w, 34);
  assert.equal(G.HALL.d, 22);
  assert.equal(G.TUNNEL.x0, -1183);
  assert.equal(G.TUNNEL.x1, -1106);
  assert.equal(G.CHAMBER.cx, -1100);
  assert.ok(G.HALL.cx !== 0 && G.CHAMBER.cx !== 0, 'interiors live at a far spot, not on the city');
});

test('interiorFloorY seats the floor at the highest terrain + 0.05', () => {
  // a height field with a known peak at the sampled centre (0, 0)
  const h = (x, z) => (x === 0 && z === 0 ? 3 : 1);
  const y = G.interiorFloorY(h, { kind: 'rect', x0: -10, x1: 10, z0: -10, z1: 10 });
  assert.equal(y, 3.05);
  const yc = G.interiorFloorY(h, { kind: 'circle', cx: 0, cz: 0, r: 5 });
  assert.equal(yc, 3.05);
  const flat = G.interiorFloorY(() => 2, { kind: 'rect', x0: -10, x1: 10, z0: -10, z1: 10 });
  assert.equal(flat, 2.05);
});

test('the Great Hall builds: a hall full of meshes, walled', () => {
  const built = G.buildGreatHall(THREE);
  assert.ok(built.group && built.group.isGroup);
  assert.equal(built.group.name, 'gondor:great-hall');
  assert.ok(built.group.children.length >= 20, `${built.group.children.length} meshes`);
  assert.ok(built.colliders.length >= 4, 'walls colliders');
  assert.ok(built.group.children.every((c) => c.isMesh || c.isGroup || c.isLight), 'only scene objects');
});

test('the tunnel builds: a corridor, not a room', () => {
  const built = G.buildTunnel(THREE);
  assert.ok(built.group && built.group.isGroup);
  assert.ok(built.colliders.length >= 2, 'tunnel walls colliders');
  assert.ok(built.group.children.length >= 4, 'floor, ceiling, torches');
});

test('the chest chamber builds with a ring chest on a plinth', () => {
  const built = G.buildChestChamber(THREE);
  assert.ok(built.group && built.group.isGroup);
  assert.equal(built.group.name, 'gondor:chest-chamber');
  assert.ok(built.chest, 'a chest');
  assert.equal(built.chest.opened, false);
  assert.ok(built.chest.ringMesh, 'a hovering ring mesh');
  assert.equal(built.chest.ringMesh.visible, false, 'the ring hides until the lid opens');
  // open() only starts the lid animation — opened flips when
  // the lid finishes, in update(); the reveal arms at the same
  // moment, rising to the eye target in front of the walker.
  built.chest.open({ x: 0, y: 1.6, z: 2 });
  assert.equal(built.chest.opened, false, 'still swinging');
  built.chest.update(1.0);
  assert.equal(built.chest.opened, true, 'the lid opens');
  assert.equal(built.chest.ringMesh.visible, true, 'the ring shows');
  /* the ring rises toward the eye: the chest sits 0.92 up on its
   * plinth, so in chest-local space the eye is only 0.68 up — the
   * rise reads in the move toward the walker (z) as well as up. */
  assert.ok(built.chest.ringMesh.position.y > 0.5, 'the ring rises from the chest mouth');
  assert.ok(built.chest.ringMesh.position.z > 1.0, 'the ring moves toward the walker');
  assert.equal(built.chest.revealActive, true, 'the reveal is running');
  assert.equal(built.chest.revealDone, false, 'not done mid-rise');
  // step through the rest of the reveal: rise finishes, one full
  // turn, then the flow into the backpack — the ring hides.
  built.chest.update(1.0);
  assert.equal(built.chest.revealActive, true, 'still revealing (rotating)');
  built.chest.update(2.2);
  assert.equal(built.chest.revealActive, true, 'still revealing (flowing)');
  built.chest.update(1.2);
  assert.equal(built.chest.revealDone, true, 'the reveal completes');
  assert.equal(built.chest.ringMesh.visible, false, 'the ring has flowed into the backpack');
});

test('walking away mid-reveal fast-forwards the claim', () => {
  const built = G.buildChestChamber(THREE);
  built.chest.open({ x: 0, y: 1.6, z: 2 });
  built.chest.update(1.0);
  assert.equal(built.chest.revealActive, true, 'mid-reveal');
  // the walker is 100 m away now: the reveal jumps to done so the
  // claim still lands — the ring is never lost, never floating.
  built.chest.update(0.1, { x: 100, y: 1.6, z: 100 });
  assert.equal(built.chest.revealDone, true, 'fast-forwarded to done');
  assert.equal(built.chest.ringMesh.visible, false, 'the ring is gone from the chest');
});

test('buildRingChest: the Gondor ring and the One Ring differ', () => {
  const gondor = G.buildRingChest(THREE, {});
  const one = G.buildRingChest(THREE, { oneRing: true });
  assert.equal(gondor.group.name, 'chest:gondor-ring');
  assert.equal(one.group.name, 'chest:one-ring');
  assert.equal(gondor.opened, false);
  assert.equal(one.opened, false);
  gondor.open({ x: 0, y: 1.6, z: 2 });
  assert.equal(gondor.opened, false, 'the lid is still swinging');
  gondor.update(1.0);
  assert.equal(gondor.opened, true);
  assert.equal(one.opened, false, 'opening one chest does not open the other');
  assert.equal(gondor.revealActive, true, 'the Gondor reveal runs');
  assert.equal(one.revealActive, false, 'the One Ring has no reveal yet');
  // run the Gondor reveal to its end
  gondor.update(1.0);
  gondor.update(2.2);
  gondor.update(1.2);
  assert.equal(gondor.revealDone, true);
  assert.equal(gondor.ringMesh.visible, false);
  assert.equal(one.revealDone, false, 'the untouched chest stays shut');
});
