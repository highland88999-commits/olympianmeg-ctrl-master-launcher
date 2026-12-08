// Earth 2 — dino death round (Merlin, Dec 5 + Dec 7, 2026).
// The Dec 6 in-between push already put the body straight to the
// Land of the Dead (vanish on kill, soul via the ledger) and the
// respawn somewhere else (chooseRespawnAnchor over every creature's
// anchor — pinned in tests/earth2-lifecycle.test.mjs). This file
// pins the three pieces that were still missing from the death
// moment, plus the scene wiring that carries them:
//
//   (b) the bone pile lands clear of the body, not under its feet,
//       so it is collectable immediately;
//   (3) the walker's collision circle covers the whole body, so
//       the eye can never clip inside the neck or tail — and a
//       carcass (body gone) no longer blocks the walker at all;
//   (4) the home-base respawn is only revealed once the ground
//       around it has streamed in.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  BONE_DROP_CLEAR_M,
  boneDropPoint,
  dinoBodyRadius,
  respawnNearReady,
} from '../lib/earth2/dino-death.js';
import { chunksAround } from '../lib/earth2/terrain-streaming.js';

const here = dirname(fileURLToPath(import.meta.url));
const scene = readFileSync(join(here, '..', 'components', 'earth2', 'Earth2World.jsx'), 'utf8');

describe('the bone pile lands clear of the body', () => {
  it('drops 3 m from the death spot, perpendicular to the walker', () => {
    const death = { x: 100, z: 200 };
    const walker = { x: 100, z: 190 }; // walker due south of the death
    const p = boneDropPoint(death, walker, () => 0.2); // left side
    const dist = Math.hypot(p.x - death.x, p.z - death.z);
    assert.equal(dist, BONE_DROP_CLEAR_M);
    // Perpendicular: the offset runs east/west, the walker stands south.
    assert.ok(Math.abs(p.z - death.z) < 1e-9, 'offset must not run toward the walker');
    assert.ok(Math.abs(p.x - death.x) > 2.9, 'offset must run sideways, clear of the body');
    assert.notEqual(p.x, death.x);
  });

  it('the side flips with the rng, so piles do not always favour one side', () => {
    const death = { x: 0, z: 0 };
    const walker = { x: 0, z: -10 };
    const left = boneDropPoint(death, walker, () => 0.2);
    const right = boneDropPoint(death, walker, () => 0.8);
    assert.ok(left.x < 0 && right.x > 0, `left ${left.x} right ${right.x}`);
  });

  it('a point-blank kill still lands clear, not on the walker', () => {
    const death = { x: 50, z: 50 };
    const p = boneDropPoint(death, { x: 50, z: 50 }, () => 0.2);
    const dist = Math.hypot(p.x - death.x, p.z - death.z);
    assert.equal(dist, BONE_DROP_CLEAR_M);
  });
});

describe('the body-covering collision radius', () => {
  it('covers a Stego whole: 9 m body -> 4.5 m radius', () => {
    assert.equal(dinoBodyRadius(9), 4.5);
  });

  it('covers a T-Rex whole: 12 m body -> 6 m radius', () => {
    assert.equal(dinoBodyRadius(12), 6);
  });

  it('never shrinks below 1 m for small animals', () => {
    assert.equal(dinoBodyRadius(1.2), 1.0);
    assert.equal(dinoBodyRadius(0.4), 1.0);
  });

  it('is wider than the old 0.36 radius for every huntable size', () => {
    for (const scaleM of [3, 5, 9, 12]) {
      assert.ok(dinoBodyRadius(scaleM) > scaleM * 0.36, `scaleM ${scaleM}`);
    }
  });
});

describe('the home-base respawn settle', () => {
  it('is ready only when the centre chunk and the first ring are all loaded', () => {
    const x = 120; const z = -340;
    const keys = new Set(chunksAround(x, z).slice(0, 9).map((c) => c.key));
    assert.equal(respawnNearReady(keys, x, z), true);
    // One ring-1 chunk missing: not ready — the near ground is
    // still arriving, so the flash must stay up.
    const missing = new Set(keys);
    missing.delete(chunksAround(x, z)[3].key);
    assert.equal(respawnNearReady(missing, x, z), false);
    // Only the centre chunk loaded: not ready.
    const centreOnly = new Set([chunksAround(x, z)[0].key]);
    assert.equal(respawnNearReady(centreOnly, x, z), false);
  });

  it('the centre + first ring is exactly 9 chunks', () => {
    assert.equal(chunksAround(0, 0).slice(0, 9).length, 9);
  });
});

describe('the scene wiring (dino death round)', () => {
  it('the dynamic collider skips carcasses — a gone body must not block the walker', () => {
    assert.ok(
      scene.includes("a.state === 'carcass'"),
      'the dyn collider loop must skip carcasses',
    );
  });

  it('the dynamic collider uses the body-covering radius', () => {
    assert.ok(
      scene.includes('dinoBodyRadius(a.entry.scaleM)'),
      'the dyn collider must use dinoBodyRadius',
    );
    assert.ok(
      !scene.includes('a.entry.scaleM * 0.36'),
      'the old 0.36 radius must be gone',
    );
  });

  it('the predator kill drops bones too, not only the gun kill', () => {
    const killPrey = scene.slice(scene.indexOf('function killPrey'));
    assert.ok(
      killPrey.slice(0, 2600).includes('spawnBones('),
      'killPrey must call spawnBones',
    );
  });

  it('both bone drops land at the clear point, not at the death spot', () => {
    assert.ok(
      scene.includes('boneDropPoint(a.root.position, walker, rng)'),
      'the gun kill must drop bones at the clear point',
    );
    assert.ok(
      scene.includes('boneDropPoint(prey.root.position, walker, rng)'),
      'the predator kill must drop bones at the clear point',
    );
    assert.ok(
      !scene.includes('spawnBones(a.root.position, carcass)'),
      'no bone pile may spawn at the exact death spot any more',
    );
  });

  it('the death flash is opaque, so the unsettled view stays hidden', () => {
    assert.ok(
      scene.includes('bg-red-600 ') || scene.includes('bg-red-600"'),
      'the death flash overlay must be opaque red',
    );
    assert.ok(
      !scene.includes('bg-red-600/45'),
      'the see-through 45% flash must be gone',
    );
  });

  it('the flash clears on the settle check, not on a fixed short timer', () => {
    assert.ok(
      scene.includes('respawnNearReady(terrainChunks, walker.x, walker.z)'),
      'the frame loop must clear the flash when the home-base ground is ready',
    );
    assert.ok(
      scene.includes('respawnSettleRef'),
      'killWalker must arm the respawn settle',
    );
  });
});
