// tests/earth2-grounding.test.mjs
// Earth 2 grounding round (Dec 4, 2026 — Merlin: oversized towers,
// half-buried objects, white rocks walkable, pterodactyl grounded).
// Pins: the largest-dimension normalization (via the measured
// footprint table + collider radii), the flush grounding (scene
// source), white rocks solid + stand-on-top, and the 8 grounded
// pterosaurs walking on the ground.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  STAGED_FOOTPRINT,
  STAGED_WHITE_ROCKS,
  stagedPlacements,
  stagedColliders,
  rockTopAt,
} from '../lib/earth2/staged-objects.js';
import { stagedCollidersWithDoors } from '../lib/earth2/fittings.js';
import { GROUNDED_FLYERS } from '../lib/earth2/creatures.js';
import {
  heightAt,
  parcelWorldRect,
  WORLD_CELL_M,
  groundedPterosaurRecs,
  pushOutOfCircles,
} from '../lib/earth2/world.js';
import { worldStreamUnits } from '../lib/earth2/streaming.js';

const here = dirname(fileURLToPath(import.meta.url));
const scene = readFileSync(join(here, '..', 'components', 'earth2', 'Earth2World.jsx'), 'utf8');

// The placement's world position — the same parcel + jitter math
// stagedColliders() uses, so a test can find a placement's collider.
function placementXZ(p) {
  const parcel = { col: p.parcelIndex % 50, row: Math.floor(p.parcelIndex / 50) };
  const rect = parcelWorldRect(parcel);
  return { x: rect.minX + p.jx * WORLD_CELL_M, z: rect.minZ + p.jz * WORLD_CELL_M };
}
function colliderAt(colliders, x, z) {
  return colliders.find((c) => Math.abs(c.x - x) < 1e-6 && Math.abs(c.z - z) < 1e-6);
}

describe('measured footprint ratios (largest-dimension normalization)', () => {
  it('covers all 70 staged GLBs, every ratio in (0, 1]', () => {
    assert.equal(Object.keys(STAGED_FOOTPRINT).length, 70);
    for (const [id, ratio] of Object.entries(STAGED_FOOTPRINT)) {
      assert.ok(ratio > 0 && ratio <= 1, `${id} ratio ${ratio} must be in (0, 1]`);
    }
  });
  it('tall thin towers are narrow: Big Ben 0.220, CN Tower 0.185, totem pole 0.199', () => {
    assert.equal(STAGED_FOOTPRINT['e051-big-ben'], 0.220);
    assert.equal(STAGED_FOOTPRINT['e053-cn-tower'], 0.185);
    assert.equal(STAGED_FOOTPRINT['e070-totem-pole'], 0.199);
  });
  it('wide flat things are unchanged: iceberg 1.000', () => {
    assert.equal(STAGED_FOOTPRINT['e032-iceberg'], 1.0);
  });
  it('a Big Ben collider is 4.4 m radius, not a 20 m invisible wall', () => {
    const placements = stagedPlacements();
    const bigBen = placements.find((p) => p.assetId === 'e051-big-ben');
    assert.ok(bigBen, 'there is a Big Ben placement');
    assert.equal(bigBen.scaleM, 40, 'Big Ben is capped at the 40 m landmark cap');
    const { x, z } = placementXZ(bigBen);
    const c = colliderAt(stagedColliders(), x, z);
    assert.ok(c, 'Big Ben has a collider at its placement');
    // 40 m (largest dim) x 0.220 (footprint ratio) / 2 = 4.4 m.
    assert.ok(Math.abs(c.r - 4.4) < 0.01, `Big Ben collider radius is ${c.r}, expected 4.4`);
  });
  it('a CN Tower collider is 3.7 m radius', () => {
    const placements = stagedPlacements();
    const cn = placements.find((p) => p.assetId === 'e053-cn-tower');
    assert.ok(cn, 'there is a CN Tower placement');
    const { x, z } = placementXZ(cn);
    const c = colliderAt(stagedColliders(), x, z);
    assert.ok(c, 'CN Tower has a collider at its placement');
    assert.ok(Math.abs(c.r - 3.7) < 0.01, `CN Tower collider radius is ${c.r}, expected 3.7`);
  });
});

describe('scene normalization + grounding (source-level)', () => {
  it('normalizes staged bases by their LARGEST dimension, not the horizontal extent', () => {
    const fn = scene.slice(
      scene.indexOf('async function ensureStagedBase(url)'),
      scene.indexOf('// FITTINGS (Merlin, 2026-11-13)'),
    );
    assert.ok(fn.length > 500, 'ensureStagedBase must exist in the scene');
    assert.ok(
      fn.includes('Math.max(normSize.x, normSize.y, normSize.z, 0.001)'),
      'the normalization extent must be the largest of x, y, z',
    );
    assert.ok(!fn.includes('Math.max(normSize.x, normSize.z, 0.001)'),
      'the old horizontal-only extent must be gone');
  });
  it('bakes the centering offset into the base children, not base.position', () => {
    const fn = scene.slice(
      scene.indexOf('async function ensureStagedBase(url)'),
      scene.indexOf('// FITTINGS (Merlin, 2026-11-13)'),
    );
    assert.ok(fn.includes('for (const child of base.children)'),
      'the offset must be baked into the base children');
    assert.ok(!fn.includes('base.position.x -= normCenter.x'),
      'base.position must no longer carry the centering offset (the clone position.set would overwrite it)');
  });
  it('places clones flush: base at heightAt minus 1 mm, not half buried', () => {
    const fn = scene.slice(
      scene.indexOf('function updateStagedVisibility()'),
      scene.indexOf('// The dressing\'s procedural assets'),
    );
    assert.ok(fn.length > 500, 'updateStagedVisibility must exist in the scene');
    assert.ok(fn.includes('heightAt(rec.x, rec.z) - 0.001'),
      'the clone base must sit 1 mm under the terrain surface (flush)');
  });
});

describe('white rocks — solid + walkable', () => {
  it('names exactly the three white-rock assets', () => {
    assert.equal(STAGED_WHITE_ROCKS.size, 3);
    assert.ok(STAGED_WHITE_ROCKS.has('e005-snow-dusted-ridge-rock'));
    assert.ok(STAGED_WHITE_ROCKS.has('e008-glacial-erratic'));
    assert.ok(STAGED_WHITE_ROCKS.has('e032-iceberg'));
  });
  it('keeps all 137 white-rock colliders (138 solid + 137 rocks = 275) and all 19 doors', () => {
    const withDoors = stagedCollidersWithDoors();
    assert.equal(withDoors.length, 275);
    const doored = withDoors.filter((c) => c.door);
    assert.equal(doored.length, 19);
  });
  it('every white-rock collider carries its top (topY = baseY + topH)', () => {
    const placements = stagedPlacements();
    const colliders = stagedColliders();
    const rocks = placements.filter((p) => STAGED_WHITE_ROCKS.has(p.assetId));
    assert.equal(rocks.length, 137);
    for (const p of rocks) {
      const { x, z } = placementXZ(p);
      const c = colliderAt(colliders, x, z);
      assert.ok(c, `${p.key} has a collider`);
      assert.ok(Number.isFinite(c.topY) && Number.isFinite(c.topH) && Number.isFinite(c.baseY),
        `${p.key} collider must carry topY/topH/baseY`);
      assert.ok(Math.abs(c.topY - (c.baseY + c.topH)) < 1e-6, `${p.key} topY must equal baseY + topH`);
    }
    // The iceberg stands 26.4 m tall at its 50 m cap.
    const berg = rocks.find((p) => p.assetId === 'e032-iceberg');
    const bc = colliderAt(colliders, placementXZ(berg).x, placementXZ(berg).z);
    assert.ok(Math.abs(bc.topH - 26.4) < 0.01, `iceberg topH is ${bc.topH}, expected 26.4`);
    assert.ok(Math.abs(bc.r - 25) < 0.01, `iceberg collider radius is ${bc.r}, expected 25`);
  });
  it('rockTopAt returns the dome top at a rock centre and null far from any rock', () => {
    const placements = stagedPlacements();
    const berg = placements.find((p) => p.assetId === 'e032-iceberg');
    const { x, z } = placementXZ(berg);
    const top = rockTopAt(x, z);
    assert.ok(top != null, 'rockTopAt must return a top at an iceberg centre');
    const c = colliderAt(stagedColliders(), x, z);
    assert.ok(Math.abs(top - c.topY) < 0.01, `rock top at centre is ${top}, expected ${c.topY}`);
    // A point far from every white rock (scan a grid for one whose
    // nearest white rock is > 50 m away — the biggest rock radius
    // is 25 m, so nothing covers it).
    const rocks = placements.filter((p) => STAGED_WHITE_ROCKS.has(p.assetId));
    const rockXZ = rocks.map((p) => placementXZ(p));
    let far = null;
    outer: for (let gx = -600; gx <= 600; gx += 100) {
      for (let gz = -600; gz <= 600; gz += 100) {
        const dMin = Math.min(...rockXZ.map((r) => Math.hypot(gx - r.x, gz - r.z)));
        if (dMin > 50) { far = { x: gx, z: gz }; break outer; }
      }
    }
    assert.ok(far, 'there is a point far from every white rock');
    assert.equal(rockTopAt(far.x, far.z), null, 'rockTopAt must be null off the rocks');
  });
  it('pushOutOfCircles blocks a walker on the ground but lets one standing on top stay', () => {
    const h = heightAt(0, 0);
    const rock = { x: 0, z: 0, r: 5, topY: h + 10, topH: 10, baseY: h };
    // On the ground, inside the circle: pushed out to the edge.
    const blocked = pushOutOfCircles(4, 0, [rock], 0.55, h);
    assert.ok(Math.hypot(blocked.x, blocked.z) >= 5.55 - 1e-6,
      `ground walker must be pushed out (got ${Math.hypot(blocked.x, blocked.z).toFixed(2)} m)`);
    // Standing on top (off-centre — a walker exactly at a
    // collider's centre has no push direction, so the centre is
    // not a meaningful push test): not pushed.
    const onTop = pushOutOfCircles(1, 0, [rock], 0.55, h + 10);
    assert.ok(Math.hypot(onTop.x - 1, onTop.z) < 1e-6, 'a walker on the rock top must stay put');
    // Standing on the dome near the edge (dome top at d=4 is h+3.6): not pushed.
    const dome = h + 10 * (1 - (4 / 5) * (4 / 5));
    const edge = pushOutOfCircles(4, 0, [rock], 0.55, dome);
    assert.ok(Math.hypot(edge.x - 4, edge.z) < 1e-6, 'a walker on the dome slope must stay put');
    // No groundY (old callers): the rock is solid, as before.
    const legacy = pushOutOfCircles(1, 0, [rock], 0.55);
    assert.ok(Math.hypot(legacy.x, legacy.z) >= 5.55 - 1e-6,
      'without a groundY the rock must still block');
  });
});

describe('pterosaurs grounded (the pterodactyl does not fly)', () => {
  it('grounds exactly the 8 pterosaur species — not Archaeopteryx, not the bats', () => {
    assert.equal(GROUNDED_FLYERS.size, 8);
    for (const slug of ['pteranodon', 'quetzalcoatlus', 'hatzegopteryx', 'tapejara',
      'nyctosaurus', 'pterodactylus', 'dimorphodon', 'rhamphorhynchus']) {
      assert.ok(GROUNDED_FLYERS.has(slug), `${slug} must be grounded`);
    }
    assert.ok(!GROUNDED_FLYERS.has('archaeopteryx'), 'Archaeopteryx is a bird — it keeps flying');
  });
  it('gives each grounded pterosaur a dry land record with a walk circuit', () => {
    const recs = groundedPterosaurRecs();
    assert.equal(recs.length, 8);
    for (const rec of recs) {
      assert.ok(GROUNDED_FLYERS.has(rec.slug), `${rec.slug} is a grounded pterosaur`);
      assert.equal(rec.copy, 0);
      assert.ok(heightAt(rec.x, rec.z) >= 0.3,
        `${rec.slug} must stand on dry ground (heightAt ${heightAt(rec.x, rec.z).toFixed(2)})`);
      assert.ok(rec.walk, `${rec.slug} must have a walk circuit`);
      assert.ok(rec.walk.r > 0 && rec.walk.r <= 50, `${rec.slug} walk radius ${rec.walk.r} must be in (0, 50]`);
      assert.equal(rec.walk.speed, 0.8, `${rec.slug} walks at 0.8 m/s`);
      assert.ok(Number.isFinite(rec.walk.a0), `${rec.slug} walk phase must be finite`);
    }
  });
  it('streams the 8 pterosaurs as LAND units and keeps Archaeopteryx a flyer', () => {
    const units = worldStreamUnits();
    for (const slug of GROUNDED_FLYERS) {
      const land = units.find((u) => u.kind === 'land' && u.slug === slug);
      assert.ok(land, `${slug} must stream as a land unit`);
      assert.equal(land.recs.length, 1, `${slug} land unit holds its one record`);
      assert.ok(land.recs[0].walk, `${slug} land record must carry its walk circuit`);
      const flyer = units.find((u) => u.kind === 'flyer' && u.slug === slug);
      assert.ok(!flyer, `${slug} must NOT stream as a flyer anymore`);
    }
    const bird = units.find((u) => u.kind === 'flyer' && u.slug === 'archaeopteryx');
    assert.ok(bird, 'Archaeopteryx must still stream as a flyer');
  });
});
