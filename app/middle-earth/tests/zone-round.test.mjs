// Headless zone test for the rings-powers round — buildZone with
// the real textures: the 19 chests register in their pods, Moria's
// five walls register and break under the pickaxe, the West-gate
// door fires, and the wall outlines answer proximity. Real THREE,
// no DOM. DOM stub is installed BEFORE any imports (static imports
// would hoist above it, so this file uses dynamic imports after
// the stub) — the builders.test.mjs pattern.

// --- fake canvas: every 2d-context method is a no-op -------------------------
const fakeCtx = new Proxy(
  {
    canvas: null,
    createLinearGradient: () => ({ addColorStop: () => {} }),
    createRadialGradient: () => ({ addColorStop: () => {} }),
    createPattern: () => ({}),
    getImageData: () => ({ data: [] }),
    measureText: () => ({ width: 100 }),
  },
  {
    get(target, prop) {
      if (prop in target) return target[prop];
      return () => {};
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  }
);
const fakeCanvas = {
  width: 0,
  height: 0,
  getContext: () => fakeCtx,
  style: {},
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.document = {
  createElement: (tag) => (tag === 'canvas' ? fakeCanvas : { style: {} }),
};
globalThis.window = globalThis;

import { test } from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const T = await import('../textures.js');
const { buildZone } = await import('../zone.js');
const DATA = await import('../data.js');
const M = await import('../moria.js');
const C = await import('../campaign.js');

function zoneFor(podId, opts) {
  return buildZone(THREE, DATA.PODS[podId], T, { freeRoam: true, ...(opts || {}) });
}

test('Rivendell registers eight chests and five walls', () => {
  const z = zoneFor('rivendell', { moriaWalls: {} });
  const ids = Object.keys(z.chests).sort();
  assert.deepEqual(ids, [
    'dwarven-ring-3', 'dwarven-ring-4', 'dwarven-ring-5', 'dwarven-ring-6', 'dwarven-ring-7',
    'elven-ring-1', 'elven-ring-2', 'elven-ring-3',
  ], '3 outdoor + 5 Moria');
  assert.deepEqual(Object.keys(z.walls).sort(), M.MORIA_WALL_IDS.slice().sort());
  for (const id of M.MORIA_WALL_IDS) {
    assert.equal(z.walls[id].broken, false, `${id} starts sealed`);
  }
  z.dispose();
});

test('the other pods register their chests', () => {
  const gondor = zoneFor('gondor');
  assert.deepEqual(Object.keys(gondor.chests).sort(), ['dwarven-ring-2', 'gondor-ring', 'mortal-ring-4', 'mortal-ring-5']);
  gondor.dispose();
  const mordor = zoneFor('mordor');
  assert.deepEqual(Object.keys(mordor.chests).sort(), ['dwarven-ring-1', 'mortal-ring-6', 'mortal-ring-7', 'one-ring']);
  mordor.dispose();
  const rohan = zoneFor('rohan');
  assert.deepEqual(Object.keys(rohan.chests).sort(), ['mortal-ring-1', 'mortal-ring-2']);
  rohan.dispose();
  const mirkwood = zoneFor('mirkwood');
  assert.deepEqual(Object.keys(mirkwood.chests), ['mortal-ring-3']);
  mirkwood.dispose();
});

test('the West-gate door fires when the walker steps into its mouth', () => {
  const seen = [];
  const z = zoneFor('rivendell', { moriaWalls: {}, onDoor: (id) => seen.push(id) });
  z.setObserver(217.5, 40);
  z.update(0, 0.016);
  assert.ok(seen.includes('moria-enter'), `doors fired: ${seen.join(', ')}`);
  z.dispose();
});

test('a wall outline appears only within 6 m', () => {
  const z = zoneFor('rivendell', { moriaWalls: {} });
  const wall = z.walls['moria-wall-hoard'];
  const outline = wall.group.children.find((c) => c.isGroup);
  assert.ok(outline, 'the outline frame exists');
  /* far away: no outline */
  z.setObserver(0, 0);
  z.update(0, 0.016);
  assert.equal(outline.visible, false, 'hidden at distance');
  /* beside the wall: the outline opens */
  z.setObserver(-1719, -1804);
  z.update(0, 0.016);
  assert.equal(outline.visible, true, 'glowing within 6 m');
  z.dispose();
});

test('mining a wall through the zone breaks it open and lifts its collider', () => {
  const z = zoneFor('rivendell', { moriaWalls: {} });
  const wall = z.walls['moria-wall-hoard'];
  const before = wall.colliders.filter((c) => z.colliders.includes(c)).length;
  assert.ok(before >= 1, 'the wall blocks the mouth');
  /* fifteen swings, the roll fixed at 15 (rand 0.5) */
  let walls = {};
  let res = null;
  for (let i = 0; i < 15; i++) {
    walls = M.recordMoriaWallStrike(walls, 'moria-wall-hoard', () => 0.5);
    res = z.mineWall('moria-wall-hoard', walls['moria-wall-hoard']);
  }
  assert.deepEqual(res, { broken: true, strikes: 15, needed: 15 });
  assert.equal(wall.broken, true);
  assert.equal(wall.group.visible, false, 'the way is open');
  const after = wall.colliders.filter((c) => z.colliders.includes(c)).length;
  assert.equal(after, 0, 'the walker can step into the alcove');
  /* a mined-open wall stays open when the zone rebuilds with the
   * persisted record (the campaign's moriaWalls) */
  const campaign = C.createCampaign();
  campaign.moriaWalls = walls;
  const z2 = zoneFor('rivendell', { moriaWalls: campaign.moriaWalls });
  assert.equal(z2.walls['moria-wall-hoard'].broken, true, 'still open on re-entry');
  assert.equal(z2.walls['moria-wall-anvil'].broken, false, 'the other walls stay sealed');
  z.dispose();
  z2.dispose();
});

test('a zone chest opens and its reveal runs to done', () => {
  const z = zoneFor('rivendell', { moriaWalls: {} });
  const chest = z.chests['elven-ring-1'];
  assert.ok(chest, 'Dawnlight’s chest is registered');
  assert.equal(chest.opened, false);
  const eye = { x: 155, y: 1.6, z: 93 };
  chest.open(eye);
  chest.update(1.0, { x: 152, y: 1.6, z: 90 });
  assert.equal(chest.opened, true, 'the lid opens');
  assert.equal(chest.revealActive, true, 'the reveal runs');
  chest.update(1.0, { x: 152, y: 1.6, z: 90 });
  chest.update(2.2, { x: 152, y: 1.6, z: 90 });
  chest.update(1.2, { x: 152, y: 1.6, z: 90 });
  assert.equal(chest.revealDone, true, 'the reveal completes');
  assert.equal(chest.ringMesh.visible, false, 'the ring has flowed to the backpack');
  z.dispose();
});
