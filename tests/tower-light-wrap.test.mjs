// tests/tower-light-wrap.test.mjs
// Merlin Dec 27 2026 20:06 CST: "Add this wrap to those towers
// (one load instance, copies wrapping each tower)" — the 10s
// seamless light-loop video wraps the four tensegrity node
// towers in /skyscraper (Node Alpha/Beta/Gamma/Delta).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const exterior = readFileSync(join(ROOT, 'app/skyscraper/components/Exterior.jsx'), 'utf8');
const engine = readFileSync(join(ROOT, 'app/skyscraper/components/NexusEngine.jsx'), 'utf8');

describe('tower light-loop wrap (Merlin Dec 27 2026)', () => {
  it('video loads exactly once', () => {
    // Dec 27 20:21 CST: the one load moved up to NexusEngine
    // (aura + trails + towers share it); still exactly one.
    const loads = (engine + exterior).match(/useVideoTexture\('\/media\/skyscraper\/light-loop-wrap\.mp4'/g) || [];
    assert.equal(loads.length, 1);
  });

  it('all four node towers receive the one wrap texture', () => {
    for (const name of ['NodeAlpha', 'NodeBeta', 'NodeGamma', 'NodeDelta']) {
      const line = exterior.split('\n').find((l) => l.includes(`name="${name}"`));
      assert.ok(line, `${name} plot exists`);
      assert.ok(line.includes('wrapTex={towerWrapTex}'), `${name} wrapped`);
    }
    assert.equal((exterior.match(/wrapTex=\{towerWrapTex\}/g) || []).length, 4);
  });

  it('wrap mirrors every edge, solid body + platform + crown', () => {
    assert.ok((exterior.match(/MirroredRepeatWrapping/g) || []).length >= 4);
    // Dec 28 footage: thin cone legs replaced by a solid wrapped
    // body on a solid wrapped platform; crown lines keep colour.
    assert.ok(exterior.includes('baseRadius'), 'solid tapered body');
    assert.ok(exterior.includes('platformRadius'), 'solid platform');
    assert.ok(!exterior.includes('edgesCone'), 'thin legs gone');
  });

  it('wrap video file ships, real mp4, phone-light', () => {
    const p = join(ROOT, 'public/media/skyscraper/light-loop-wrap.mp4');
    const { size } = statSync(p);
    assert.ok(size > 100_000 && size < 3_000_000, `size ${size}`);
    const head = readFileSync(p).subarray(4, 8).toString('ascii');
    assert.equal(head, 'ftyp');
  });
});
