// tests/omega-tower-sign.test.mjs
// Merlin Dec 28 2026: wrap the OMEGA TOWER words (Skyscraper
// landing entrance lettering). Letters = omega-letter title wrap
// over bright gold, frameless omega-background backing, gold glow,
// mirrored edges, words readable and never mirrored.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  OMEGA_TOWER_WORD, OMEGA_TOWER_GLOW,
  OMEGA_TOWER_LETTER_WRAP_ID, OMEGA_TOWER_LETTER_WRAP_FILE,
  OMEGA_TOWER_BACKING_WRAP_ID, OMEGA_TOWER_BACKING_WRAP_FILE,
  OMEGA_TOWER_SIGN_PLATE, OMEGA_TOWER_SIGN_CANVAS,
  OMEGA_TOWER_FLOW_DIRECTION, OMEGA_TOWER_FLOW_SPEED,
  drawOmegaTowerSign,
} from '../lib/skyscraper/omega-tower-sign.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

function stubCtx(calls) {
  const pattern = { setTransform() { calls.push(['patternTransform']); } };
  return {
    save() {}, restore() {},
    scale(x, y) { calls.push(['scale', x, y]); },
    drawImage(img, x, y, w, h) { calls.push(['drawImage', img, x, y, w, h]); },
    fillRect() { calls.push(['fillRect']); },
    strokeRect() { calls.push(['strokeRect']); },
    createPattern(img, mode) { calls.push(['createPattern', img, mode]); return pattern; },
    strokeText(word) { calls.push(['strokeText', word, this.strokeStyle]); },
    fillText(word) { calls.push(['fillText', word, this.fillStyle, this.globalAlpha]); },
    pattern,
  };
}

describe('OMEGA TOWER wrapped words (Merlin Dec 28 2026)', () => {
  it('builder pick registered in catalog, files on disk', () => {
    assert.equal(OMEGA_TOWER_WORD, 'OMEGA TOWER');
    assert.equal(OMEGA_TOWER_LETTER_WRAP_ID, 'omega-letter');
    assert.equal(OMEGA_TOWER_BACKING_WRAP_ID, 'omega-background');
    for (const [id, file] of [
      [OMEGA_TOWER_LETTER_WRAP_ID, OMEGA_TOWER_LETTER_WRAP_FILE],
      [OMEGA_TOWER_BACKING_WRAP_ID, OMEGA_TOWER_BACKING_WRAP_FILE],
    ]) {
      const entry = textureById(id);
      assert.ok(entry, `catalog entry ${id}`);
      assert.equal(entry.file, file);
      assert.equal(texturePath(id), file);
      assert.equal(entry.status, 'current');
      assert.match(entry.use, /mirrored every edge/);
      assert.equal(statSync(join(ROOT, 'public', file.slice(1))).size, entry.bytes);
    }
  });

  it('same footprint the plain sign held, nothing moves', () => {
    // Was SignText fontSize 5: plate 11*5*0.62 x 5*1.7.
    assert.deepEqual(OMEGA_TOWER_SIGN_PLATE, { width: 34.1, height: 8.5 });
    assert.equal(OMEGA_TOWER_SIGN_CANVAS.width / OMEGA_TOWER_SIGN_CANVAS.height, 4);
    const ext = read('app/skyscraper/components/Exterior.jsx');
    assert.match(ext, /<OmegaTowerSign position=\{\[0, -462, -4\]\} \/>/);
    assert.doesNotMatch(ext, />OMEGA TOWER<\/SignText>/);
  });

  it('face: frameless backing, gold words wearing the letter wrap', () => {
    const calls = [];
    const ctx = stubCtx(calls);
    const bg = { id: 'omega-background' };
    const letter = { id: 'omega-letter' };
    assert.equal(drawOmegaTowerSign(ctx, bg, letter), true);
    // Backing tiled square across the face, never stretched.
    const draws = calls.filter((c) => c[0] === 'drawImage');
    assert.ok(draws.length >= 4 && draws.every((c) => c[1] === bg && c[4] === c[5]));
    // Frameless: no rim/frame stroke anywhere.
    assert.equal(calls.some((c) => c[0] === 'strokeRect'), false);
    // Letters: bright gold base first, then the omega-letter
    // pattern over it at partial alpha (readable, not darkened).
    assert.deepEqual(calls.find((c) => c[0] === 'createPattern'),
      ['createPattern', letter, 'repeat']);
    const fills = calls.filter((c) => c[0] === 'fillText');
    assert.ok(fills.every((c) => c[1] === OMEGA_TOWER_WORD));
    assert.equal(fills[0][2], OMEGA_TOWER_GLOW);
    assert.equal(fills[fills.length - 1][2], ctx.pattern);
    assert.ok(fills[fills.length - 1][3] < 1, 'wrap over gold, words stay bright');
    assert.equal(drawOmegaTowerSign(null, bg), false);
    assert.equal(drawOmegaTowerSign(ctx, null, letter), false);
  });

  it('flow up at beam rate, mirrored seam, word stays put', () => {
    assert.equal(OMEGA_TOWER_FLOW_DIRECTION, 'up');
    assert.equal(OMEGA_TOWER_FLOW_SPEED, 0.12);
    const calls = [];
    const ctx = stubCtx(calls);
    const bg = { id: 'omega-background' };
    assert.equal(drawOmegaTowerSign(ctx, bg, null,
      OMEGA_TOWER_SIGN_CANVAS.width, OMEGA_TOWER_SIGN_CANVAS.height, 0.25), true);
    const quarter = OMEGA_TOWER_SIGN_CANVAS.height * 0.25;
    const draws = calls.filter((c) => c[0] === 'drawImage');
    // Main row moved up a quarter height...
    assert.ok(draws.some((c) => c[3] === -quarter));
    // ...with a vertically mirrored row below the seam.
    assert.ok(calls.some((c) => c[0] === 'scale' && c[1] === 1 && c[2] === -1));
  });

  it('component: glow, fog-free faces, back turned, plain fallback', () => {
    const src = read('app/skyscraper/components/OmegaTowerSign.jsx');
    assert.match(src, /load\(OMEGA_TOWER_BACKING_WRAP_ID, OMEGA_TOWER_BACKING_WRAP_FILE\)/);
    assert.match(src, /load\(OMEGA_TOWER_LETTER_WRAP_ID, OMEGA_TOWER_LETTER_WRAP_FILE\)/);
    // Mirrored in every edge (wrap law) on the plate.
    assert.match(src, /plate\.wrapS = THREE\.MirroredRepeatWrapping/);
    assert.match(src, /plate\.wrapT = THREE\.MirroredRepeatWrapping/);
    // God-glow halo, additive + fog-free, breathing.
    assert.match(src, /AdditiveBlending/);
    assert.match(src, /0\.13 \+ 0\.05 \* Math\.sin/);
    assert.ok((src.match(/fog=\{false\}/g) || []).length >= 4);
    // Back face turned, never mirrored text; plate never a wall.
    assert.match(src, /rotation=\{\[0, Math\.PI, 0\]\}/);
    assert.match(src, /IGNORE_OmegaTowerSignPlate/);
    // No new lights; plain sign only as load fallback.
    assert.doesNotMatch(src, /pointLight|spotLight|directionalLight/);
    assert.match(src, /<SignText position=\{position\} fontSize=\{5\} color="#00f0ff">/);
    // Light animates: plate scrolls up, face redrawn throttled.
    assert.match(src, /scrollGraphic\(wrap\.plate, step, 'omega', OMEGA_TOWER_FLOW_SPEED\)/);
    assert.match(src, /flowTimer >= 1 \/ 15/);
  });
});
