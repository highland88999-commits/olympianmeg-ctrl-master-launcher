import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GRAPPLE_RANGE_M, grapplePickTarget, grappleDistanceLabel, grappleRangeDecision,
} from '../lib/earth2/grapple.js';
import {
  earth2ArScale, earth2ArLocalToWorld, earth2ArWorldToLocal,
  earth2ArLod, earth2ArSample, EARTH2_AR_SIZES_M,
} from '../lib/ar/earth2-ar.js';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const eye = { x: 0, y: 2, z: 0 };

describe('grapple target pick (Dec 20 footage)', () => {
  it('range is exactly 200 m: 200 catches, past refuses', () => {
    assert.equal(GRAPPLE_RANGE_M, 200);
    assert.equal(grappleRangeDecision(200), 'hit');
    assert.equal(grappleRangeDecision(200.01), 'too-far');
    const at = grapplePickTarget({ x: 0, y: 2, z: -200 }, null, eye);
    assert.equal(at.decision, 'hit'); assert.equal(at.dist, 200);
    const past = grapplePickTarget({ x: 0, y: 2, z: -201 }, null, eye);
    assert.equal(past.decision, 'too-far');
  });
  it('nearer terrain beats far landform (tree tap bug)', () => {
    const pick = grapplePickTarget({ x: 0, y: 30, z: -420 }, { x: 0, y: 0, z: -18 }, eye);
    assert.equal(pick.source, 'terrain');
    assert.equal(pick.decision, 'hit');
    assert.ok(pick.dist < 20);
  });
  it('nearer tree beats farther terrain', () => {
    const pick = grapplePickTarget({ x: 0, y: 6, z: -25 }, { x: 0, y: 0, z: -90 }, eye);
    assert.equal(pick.source, 'object'); assert.equal(pick.decision, 'hit');
  });
  it('nothing and distance label', () => {
    assert.equal(grapplePickTarget(null, null, eye).decision, 'nothing');
    assert.equal(grappleDistanceLabel(42.4), '42 m / 200 m');
    assert.match(grappleDistanceLabel(Infinity), /range 200 m/);
  });
  it('scene wires pick, assist rays, camera floor, label clamp, clear HOOK', () => {
    const s = readFileSync(join(repo, 'components/earth2/Earth2World.jsx'), 'utf8');
    assert.match(s, /grapplePickTarget\(meshPoint, terrainPoint, eye\)/);
    assert.match(s, /assist rays/);
    assert.match(s, /heightAt\(walker\.x, walker\.z\) \+ 0\.45/);
    assert.match(s, /grappleArmedRef\.current\s*\n?\s*\? Math\.max\(-0\.85/);
    assert.match(s, /halfLabel/);
    assert.match(s, /toLabel\.dot\(camDir\)/);
    assert.match(s, /tracking-normal text-amber-100/);
    assert.doesNotMatch(s, /lime|tap-debug/i);
  });
});

describe('earth2 AR actual world', () => {
  it('scale maps whole 1400 m world to tabletop and back', () => {
    for (const size of EARTH2_AR_SIZES_M) {
      assert.ok(Math.abs(earth2ArScale(size) * 1400 - size) < 1e-9);
      const w = earth2ArLocalToWorld(earth2ArWorldToLocal({ x: 350, z: -700 }, size), size);
      assert.ok(Math.abs(w.x - 350) < 1e-6 && Math.abs(w.z + 700) < 1e-6);
    }
  });
  it('LOD caps and even sample', () => {
    assert.ok(earth2ArLod('high').creatures > earth2ArLod('low').creatures);
    assert.equal(earth2ArLod('bogus').terrainSeg, earth2ArLod('low').terrainSeg);
    const list = Array.from({ length: 100 }, (_, i) => i);
    const s = earth2ArSample(list, 10);
    assert.equal(s.length, 10); assert.equal(s[0], 0); assert.ok(s[9] >= 90);
  });
  it('route renders actual Earth2AR, not bubbly UniversalAR dino', () => {
    const page = readFileSync(join(repo, 'app/earth-2/ar/page.jsx'), 'utf8');
    assert.match(page, /Earth2AR/); assert.doesNotMatch(page, /UniversalAR/);
    const comp = readFileSync(join(repo, 'components/ar/Earth2AR.jsx'), 'utf8');
    for (const needle of ['heightAt', 'groundColorAt', 'parcelAtWorld', 'worldCreatures', 'worldPlants', 'GLTFLoader', 'PLACE', 'SCALE', 'ROTATE']) {
      assert.ok(comp.includes(needle), needle);
    }
  });
});
