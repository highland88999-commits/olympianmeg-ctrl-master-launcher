// tests/eternal-flame-base-wrap.test.mjs
// Merlin Dec 28 2026: wrap the base of the Eternal Flame in the
// flame graphic, moving downward like the Fortress beam / PHOTO
// sign. Base only — the flame itself is untouched.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import {
  ETERNAL_FLAME_BASE_WRAP_ID, ETERNAL_FLAME_BASE_WRAP_FILE,
  ETERNAL_FLAME_BASE_FLOW_DIRECTION, ETERNAL_FLAME_BASE_FLOW_SPEED,
  ETERNAL_FLAME_BASE_TIERS, scrollEternalFlameBase,
} from '../lib/skyscraper/eternal-flame-base.js';
import { BEAM_FLOW_SPEED, FLOW_DOWN, flowDirection } from '../lib/wraps/flow.js';
import { PHOTO_WRAP_FLOW_SPEED } from '../lib/skyscraper/photo-wrap.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

describe('eternal flame base wrap (Merlin Dec 28 2026)', () => {
  it('flame graphic is the catalog fire-flames wrap, file on disk', () => {
    assert.equal(ETERNAL_FLAME_BASE_WRAP_ID, 'fire-flames');
    const entry = textureById(ETERNAL_FLAME_BASE_WRAP_ID);
    assert.ok(entry, 'catalog entry exists');
    assert.equal(entry.file, ETERNAL_FLAME_BASE_WRAP_FILE);
    assert.equal(texturePath(ETERNAL_FLAME_BASE_WRAP_ID), ETERNAL_FLAME_BASE_WRAP_FILE);
    assert.equal(entry.status, 'current');
    const treePath = join(ROOT, 'public', ETERNAL_FLAME_BASE_WRAP_FILE.slice(1));
    assert.equal(statSync(treePath).size, entry.bytes);
    assert.equal(
      createHash('md5').update(readFileSync(treePath)).digest('hex'),
      entry.md5,
    );
  });

  it('flows DOWNWARD at the Fortress beam / PHOTO sign rate', () => {
    assert.equal(ETERNAL_FLAME_BASE_FLOW_DIRECTION, 'down');
    assert.equal(ETERNAL_FLAME_BASE_FLOW_SPEED, BEAM_FLOW_SPEED);
    assert.equal(ETERNAL_FLAME_BASE_FLOW_SPEED, PHOTO_WRAP_FLOW_SPEED);
    assert.equal(ETERNAL_FLAME_BASE_FLOW_SPEED, 0.12);
    // Downward = offset.y rises (pattern falls), the flow law's
    // FLOW_DOWN direction the PHOTO sign also uses.
    assert.equal(flowDirection('water'), FLOW_DOWN);
    const tex = { offset: { y: 0.2 } };
    scrollEternalFlameBase(tex, 0.5);
    assert.ok(Math.abs(tex.offset.y - (0.2 + 0.12 * 0.5)) < 1e-9,
      'offset.y rises: flame pattern falls');
    const wrapped = { offset: { y: 0.98 } };
    scrollEternalFlameBase(wrapped, 0.5);
    assert.ok(wrapped.offset.y >= 0 && wrapped.offset.y < 1, 'offset wraps');
    // Plain-fallback safety: no texture / bad dt never throws.
    scrollEternalFlameBase(null, 0.5);
    const still = { offset: { y: 0.3 } };
    scrollEternalFlameBase(still, 0);
    scrollEternalFlameBase(still, -1);
    scrollEternalFlameBase(still, NaN);
    assert.equal(still.offset.y, 0.3);
  });

  it('both plinth tiers keep their exact plain geometry/material', () => {
    assert.deepEqual(
      ETERNAL_FLAME_BASE_TIERS.map((t) => [t.position, t.geometry, t.plainColor, t.metalness, t.roughness]),
      [
        [[0, 2, 0], [3, 4, 4, 8], '#0a0a0a', 0.9, 0.1],
        [[0, 4.5, 0], [2.5, 3, 1, 8], '#111111', 0.8, 0.4],
      ],
    );
    for (const tier of ETERNAL_FLAME_BASE_TIERS) {
      assert.ok(tier.repeat.every((r) => Number.isInteger(r) && r > 0));
      assert.ok(tier.emissiveIntensity > 0, 'wrap glows');
    }
  });

  it('base component: mirrored, glowing, plain fallback, downward scroll', () => {
    const src = read('app/skyscraper/components/EternalFlameBase.jsx');
    assert.match(src, /loadAsync\(texturePath\(ETERNAL_FLAME_BASE_WRAP_ID\) \|\| ETERNAL_FLAME_BASE_WRAP_FILE\)/);
    assert.match(src, /t\.wrapS = THREE\.MirroredRepeatWrapping/);
    assert.match(src, /t\.wrapT = THREE\.MirroredRepeatWrapping/);
    assert.match(src, /emissiveMap=\{tex\}/);
    assert.match(src, /emissive="#ff6a00"/);
    // Plain fallback stands until load / on failure.
    assert.match(src, /color=\{tier\.plainColor\}/);
    assert.match(src, /\.catch\(\(\) => \{/);
    assert.match(src, /scrollEternalFlameBase\(t, step\)/);
    assert.match(src, /Math\.min\(dt, 0\.05\)/);
  });

  it('EternalFlame mounts the wrapped base; flame markers kept (rings wrapped Dec 28)', () => {
    const src = read('app/skyscraper/components/EternalFlame.jsx');
    assert.match(src, /import EternalFlameBase from '\.\/EternalFlameBase';/);
    assert.match(src, /<EternalFlameBase \/>/);
    assert.ok(!src.includes('color="#0a0a0a"'), 'plain base moved out');
    // Flame markers exactly as before this round.
    for (const marker of [
      'texturePath(ETERNAL_FLAME_ORB_WRAP_ID)',
      'eternalFlameOrbOffset(t)',
      '<Sparkles position={[0, 8, 0]} count={150}',
      '<Sparkles position={[0, 9, 0]} count={100}',
      '<torusGeometry args={[1.9, 0.22, 12, 40]} onUpdate=',
      '<sphereGeometry args={[1.5, 32, 32]} />',
      '<torusGeometry args={[2.9, 0.17, 12, 64]} onUpdate=',
      '<torusGeometry args={[3.5, 0.09, 10, 64]} onUpdate=',
      '<pointLight position={[0, 8, 0]} color="#ffaa00" intensity={70}',
    ]) {
      assert.ok(src.includes(marker), `flame marker kept: ${marker}`);
    }
  });
});
