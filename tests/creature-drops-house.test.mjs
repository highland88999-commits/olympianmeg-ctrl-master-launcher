// Creature drops + house-standard pins (Merlin, Dec 16 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  elementForPlanet, dropForKill, dropCollected, stackDrop, stackedQty,
} from '../lib/creatures/drops.js';
import { emptyBackpackRecord } from '../lib/backpack/backpack.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');

test('planet element association + seeded drop qty', () => {
  assert.equal(elementForPlanet('mars'), 'fire');
  assert.equal(elementForPlanet('earth-2'), 'earth');
  assert.equal(elementForPlanet('jupiter-1'), 'air');
  assert.equal(elementForPlanet('mercury'), 'mercury');
  const a = dropForKill({ planet: 'mars', creatureId: 'grazer_1', seed: 'MARS-PRIME' });
  const b = dropForKill({ planet: 'mars', creatureId: 'grazer_1', seed: 'MARS-PRIME' });
  assert.deepEqual(a, b);
  assert.ok(a.qty >= 1 && a.qty <= 3);
  assert.equal(dropForKill({ planet: 'hamunaptra', creatureId: 'anubis', boss: true }).qty % 5, 0);
});

test('walk-over collect + stacks merge across realms', () => {
  assert.ok(dropCollected({ x: 1, z: 0 }, { x: 0, z: 0 }, 1.8));
  assert.ok(!dropCollected({ x: 5, z: 0 }, { x: 0, z: 0 }, 1.8));
  let rec = emptyBackpackRecord();
  rec = stackDrop(rec, dropForKill({ planet: 'mars', creatureId: 'a' }));
  rec = stackDrop(rec, dropForKill({ planet: 'mars-2', creatureId: 'b' }));
  const stacks = rec.items.filter((i) => i.id === 'element-fire');
  assert.equal(stacks.length, 1, 'one merged stack');
  assert.equal(stackedQty(rec, 'element-fire'), stacks[0].qty);
});

test('earth-2 fire faces forward, drops wired', () => {
  const src = read('components/earth2/Earth2World.jsx');
  assert.ok(src.includes('const fx = -Math.sin(walker.yaw);'), 'forward facing');
  assert.ok(!src.includes('const fx = Math.sin(walker.yaw);'), 'backwards shot gone');
  assert.ok(src.includes("dropForKill({ planet: 'earth-2'"), 'earth essence drop');
});

test('mars house standard: walk default, orbs, INFO, no scroll wall', () => {
  const page = read('app/mars/page.jsx');
  assert.ok(page.includes('useState("walk")'));
  assert.ok(page.includes('AttackOrbCombat'));
  assert.ok(page.includes('aria-label="Toggle information"'));
  assert.ok(page.includes('overflow: "hidden"'));
  assert.ok(!page.includes('className="controls"'), 'rectangle control rows gone');
  const scene = read('components/mars/MarsScene.jsx');
  assert.ok(scene.includes('creatureWrapTexture') || read('lib/mars/meshes.js').includes('creatureWrapTexture'));
  assert.ok(scene.includes("dropForKill({ planet: profile.planetKey || 'mars'"));
});

test('hamunaptra: orb escape, jackals, pyramid solidity, round sand', () => {
  const page = read('app/hamunaptra/page.jsx');
  assert.ok(page.includes('AttackOrbCombat') && page.includes('BackpackHud'));
  assert.ok(!page.includes('ESCAPE THE SANDS'), 'rectangle escape gone');
  const scene = read('app/skyscraper/components/HamunaptraUniverseScene.jsx');
  assert.ok(scene.includes('pyramidSolidPush'));
  assert.ok(scene.includes('jackalRefs'));
  assert.ok(scene.includes('map={sandSprite}'), 'round sand sprite');
  assert.ok(scene.includes("dropForKill({ planet: 'hamunaptra'"));
});
