// Headless tests for app/middle-earth/moria.js — the Dwarven
// underground city: six rooms, five chest alcoves behind mineable
// walls, fire torches for everyday light and arkenstones for the
// great lights. Real THREE, no DOM: the builders take R.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const M = await import('../moria.js');

test('five walls, one per Dwarven ring, outline at 6 m', () => {
  assert.deepEqual(M.MORIA_WALL_IDS, [
    'moria-wall-emberstep', 'moria-wall-anvil', 'moria-wall-hoard',
    'moria-wall-oresight', 'moria-wall-stoneward',
  ]);
  assert.equal(M.MORIA_WALL_MIN_STRIKES, 10);
  assert.equal(M.MORIA_WALL_MAX_STRIKES, 20);
  assert.equal(M.MORIA_WALL_OUTLINE_M, 6);
  assert.equal(M.MORIA_CHEST_SPOTS.length, 5);
  for (const spot of M.MORIA_CHEST_SPOTS) {
    assert.ok(M.MORIA_WALL_IDS.includes(spot.wallId));
    const alcove = Object.values(M.MORIA_ALCOVES).find((a) => a.wallId === spot.wallId);
    assert.ok(alcove, 'the wall seals a real alcove');
    assert.deepEqual([spot.x, spot.z], [alcove.chest.x, alcove.chest.z], 'the chest sits inside its alcove');
  }
});

test('the roll is 10–20, rolled once, never re-rolled, never over-counted', () => {
  assert.equal(M.rollWallNeeded(() => 0), 10, 'lowest roll');
  assert.equal(M.rollWallNeeded(() => 0.999999), 20, 'highest roll');
  for (let i = 0; i < 200; i++) {
    const n = M.rollWallNeeded(() => (i * 37 % 100) / 100);
    assert.ok(n >= 10 && n <= 20, `roll ${n} in range`);
  }
  /* first strike rolls with a fixed die: needed 15, then it holds */
  let walls = M.recordMoriaWallStrike({}, 'moria-wall-hoard', () => 0.5);
  assert.deepEqual(walls['moria-wall-hoard'], { strikes: 1, needed: 15 });
  walls = M.recordMoriaWallStrike(walls, 'moria-wall-hoard', () => 0.99);
  assert.deepEqual(walls['moria-wall-hoard'], { strikes: 2, needed: 15 }, 'no re-roll');
  /* strikes to exactly the count open the wall — and stop there */
  for (let i = 0; i < 13; i++) walls = M.recordMoriaWallStrike(walls, 'moria-wall-hoard', () => 0);
  assert.deepEqual(walls['moria-wall-hoard'], { strikes: 15, needed: 15 }, 'capped at needed');
  assert.equal(M.moriaWallMined(walls, 'moria-wall-hoard'), true);
  walls = M.recordMoriaWallStrike(walls, 'moria-wall-hoard', () => 0);
  assert.deepEqual(walls['moria-wall-hoard'], { strikes: 15, needed: 15 }, 'no over-count');
  assert.equal(M.moriaWallMined(walls, 'moria-wall-anvil'), false, 'other walls untouched');
  assert.equal(M.moriaWallsMinedCount(walls), 1);
  /* unknown wall ids are ignored, not recorded */
  const same = M.recordMoriaWallStrike(walls, 'not-a-wall', () => 0);
  assert.deepEqual(same, walls);
});

test('sanitize keeps only known walls with a 10–20 roll, strikes clamped', () => {
  const clean = M.sanitizeMoriaWallState({
    'moria-wall-hoard': { strikes: 99, needed: 15 },
    'moria-wall-anvil': { strikes: 3, needed: 9 },
    'bogus': { strikes: 1, needed: 12 },
    'moria-wall-oresight': { strikes: -2, needed: 12 },
  });
  assert.deepEqual(clean, { 'moria-wall-hoard': { strikes: 15, needed: 15 } }, 'clamped, bad rolls dropped');
  assert.deepEqual(M.sanitizeMoriaWallState(null), {});
});

test('a mineable wall degrades swing by swing, then breaks open', () => {
  const wall = M.buildMineableWall(THREE, { id: 'moria-wall-hoard', along: 'x', x: -1719, z: -1808 });
  assert.ok(wall.group && wall.group.isGroup);
  assert.equal(wall.group.visible, true, 'the rock stands');
  assert.equal(wall.broken, false);
  assert.equal(wall.progress, 0);
  assert.ok(wall.colliders.length >= 1, 'the wall blocks the mouth');
  /* no state yet: no cracks */
  wall.applyState(null);
  assert.equal(wall.group.visible, true);
  /* halfway: two of five cracks show */
  wall.applyState({ strikes: 5, needed: 10 });
  assert.equal(wall.progress, 0.5);
  /* the outline only shows while the walker is near */
  wall.setOutlineVisible(true);
  assert.equal(wall.group.children.some((c) => c.visible && c.children && c.children.length === 4), true, 'outline frame on');
  wall.setOutlineVisible(false);
  /* one swing drops two chunks; they settle and clear */
  const before = wall.group.children.length;
  wall.swing();
  assert.equal(wall.group.children.length, before + 2, 'two chunks fall per swing');
  wall.update(2.0);
  assert.equal(wall.group.children.length, before, 'chunks clear after settling');
  /* mined open: the face hides, the outline can never show */
  wall.applyState({ strikes: 10, needed: 10 });
  assert.equal(wall.broken, true);
  assert.equal(wall.group.visible, false, 'the way is open');
  wall.setOutlineVisible(true);
  assert.equal(wall.group.visible, false, 'still open, no outline');
});

test('torches: a lit torch carries warm light, an unlit one burns emissive-only', () => {
  const lit = M.buildMoriaTorch(THREE, { x: 0, y: 2.4, z: 0, lit: true });
  const lights = [];
  lit.group.traverse((o) => { if (o.isPointLight) lights.push(o); });
  assert.equal(lights.length, 1, 'one real light');
  assert.equal(lights[0].color.getHex(), 0xff7733, 'warm');
  assert.equal(lights[0].intensity, 6);
  assert.equal(lights[0].distance, 14);
  assert.equal(lit.updaters.length, 1, 'the flame flickers');
  lit.updaters[0](1.0);
  assert.ok(lights[0].intensity > 4 && lights[0].intensity < 7, 'flicker stays warm');
  const unlit = M.buildMoriaTorch(THREE, { x: 0, y: 2.4, z: 0 });
  let unlitLights = 0;
  unlit.group.traverse((o) => { if (o.isPointLight) unlitLights++; });
  assert.equal(unlitLights, 0, 'no light — emissive flame only');
  assert.equal(unlit.updaters.length, 0);
});

test('arkenstones: a white jewel with cold white light — a jewel, not a lamp', () => {
  const ark = M.buildArkenstone(THREE, { x: -1747, y: 6.5, z: -1800, topY: 9, s: 1.4 });
  const lights = [];
  let jewel = null;
  ark.group.traverse((o) => {
    if (o.isPointLight) lights.push(o);
    if (o.isMesh && o.geometry && o.geometry.type === 'OctahedronGeometry') jewel = o;
  });
  assert.equal(lights.length, 1);
  assert.equal(lights[0].color.getHex(), 0xdfeaff, 'cold white');
  assert.ok(jewel, 'a faceted jewel');
  assert.equal(jewel.material.emissiveIntensity, 2.4, 'shines with its own light');
  assert.equal(ark.updaters.length, 1, 'the jewel turns slowly');
  ark.updaters[0](2.0);
  assert.ok(jewel.rotation.y > 0, 'rotating');
});

test('the six rooms build, with floors, walls, and colliders', () => {
  const rooms = [
    M.buildMoriaCauseway(THREE),
    M.buildMoriaCentral(THREE),
    M.buildMoriaForge(THREE),
    M.buildMoriaVault(THREE),
    M.buildMoriaMine(THREE),
  ];
  for (const room of rooms) {
    assert.ok(room.group && room.group.isGroup);
    assert.ok(room.group.children.length >= 6, 'floor, ceiling, walls, dressing');
    assert.ok(room.colliders.length >= 4, 'walls colliders');
  }
  /* the causeway's floor splits around the chasm; the bridge
   * builder fills it — tested with a stub landmark. */
  const T = {};
  const bridge = M.buildMoriaBridge(THREE, T, (key) => ({ group: new THREE.Group() }));
  assert.ok(bridge.group && bridge.group.isGroup);
  assert.ok(bridge.colliders.length >= 2, 'rails keep the walker on the deck');
  /* the East Gate hangs the great gate in its north wall */
  const east = M.buildMoriaEastGate(THREE, T, (key) => ({ group: new THREE.Group() }));
  assert.ok(east.group && east.group.isGroup);
  assert.ok(east.colliders.length >= 4);
});

test('each alcove builds, with a torch so the chest is never in the dark', () => {
  for (const alcove of Object.values(M.MORIA_ALCOVES)) {
    const built = M.buildMoriaAlcove(THREE, alcove);
    assert.ok(built.group && built.group.isGroup);
    assert.ok(built.group.children.length >= 4, `${alcove.name}: shell + torch`);
    let flames = 0;
    built.group.traverse((o) => { if (o.userData && o.userData.pulse) flames++; });
    assert.ok(flames >= 1, `${alcove.name} has its torch flame`);
  }
});
