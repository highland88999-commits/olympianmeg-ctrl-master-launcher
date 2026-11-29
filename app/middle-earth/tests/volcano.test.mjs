// Headless tests for app/middle-earth/volcano.js — the volcano
// interior: the arena at the mountain's tip, the lava lake, and
// the cave below it where the One Ring waits.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const THREE = await import('three');
const V = await import('../volcano.js');

test('constants: door, forge, arena and cave', () => {
  assert.deepEqual(V.VOLCANO_DOOR_HOME, { x: 188, z: 128 });
  assert.deepEqual(V.VOLCANO_FORGE_HOME, { x: 170, z: 112 });
  assert.equal(V.ARENA.cx, 1200);
  assert.equal(V.ARENA.cz, 140);
  assert.equal(V.ARENA.r, 18);
  assert.equal(V.CAVE.cx, 1420);
  assert.equal(V.CAVE.cz, 140);
  assert.equal(V.CAVE.r, 10);
  assert.ok(Math.hypot(V.CAVE.cx - V.ARENA.cx, V.CAVE.cz - V.ARENA.cz) > 200, 'the cave is far from the arena');
});

test('the arena builds: walled circle, lava lake, lava light', () => {
  const built = V.buildVolcanoArena(THREE);
  assert.ok(built.group && built.group.isGroup);
  assert.equal(built.group.name, 'mordor:volcano-arena');
  assert.ok(built.colliders.length >= 8, 'crater wall segments');
  assert.ok(built.lavaLight, 'a lava light rides the lake');
  assert.ok(built.lavaLight.isPointLight, 'the lake light is a point light');
  assert.ok(built.group.children.some((c) => c.geometry && c.geometry.type === 'CircleGeometry'), 'the glowing lake disc');
  assert.ok(built.group.children.length >= 10, 'floor, lake, rim, wall segments');
});

test('the cave builds with a One Ring chest', () => {
  const built = V.buildLavaCave(THREE);
  assert.ok(built.group && built.group.isGroup);
  assert.ok(built.chest, 'a chest');
  assert.equal(built.chest.group.name, 'chest:one-ring');
  assert.equal(built.chest.opened, false);
  assert.ok(built.colliders.length >= 2, 'cave wall colliders');
});
