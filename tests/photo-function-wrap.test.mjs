// tests/photo-function-wrap.test.mjs
// Merlin Dec 23 2026 23:39 CST: "Create a wrap for this photo
// function and wrap the words in the same graphic".
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import {
  PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE,
  PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE,
  PHOTO_SIGN_BG_WRAP_ID, PHOTO_WORD_WRAP_ID, PHOTO_WORD_WRAP_FILE,
  PHOTO_WRAP_SURFACES,
  PHOTO_WORD, PHOTO_SIGN_CANVAS, drawPhotoWordSign,
  PHOTO_WRAP_FLOW_DIRECTION, PHOTO_WRAP_FLOW_SPEED,
} from '../lib/skyscraper/photo-wrap.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

describe('photo sign wraps (Merlin Dec 27 2026)', () => {
  it('wrap 1 nebula + wrap 2/3 blue registered, files byte-identical', () => {
    for (const [id, file, w, h] of [
      [PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE, 1170, 658],
      [PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE, 1170, 585],
    ]) {
      const entry = textureById(id);
      assert.ok(entry, 'catalog entry exists');
      assert.equal(entry.file, file);
      assert.equal(texturePath(id), file);
      assert.equal(entry.status, 'current');
      const treePath = join(ROOT, 'public', file.slice(1));
      assert.equal(statSync(treePath).size, entry.bytes);
      assert.equal(
        createHash('md5').update(readFileSync(treePath)).digest('hex'),
        entry.md5,
      );
      assert.equal(entry.width, w);
      assert.equal(entry.height, h);
    }
    // Wrap 3 arrived byte-identical to wrap 2; word = yellow sun.
    assert.equal(PHOTO_SIGN_BG_WRAP_ID, PHOTO_GLOBE_WRAP_ID);
    assert.equal(PHOTO_WORD_WRAP_ID, 'star-g-yellow-sun');
    assert.equal(texturePath(PHOTO_WORD_WRAP_ID), PHOTO_WORD_WRAP_FILE);
  });

  it('pole wrap1, globe wrap2, sign bg wrap3, word yellow sun', () => {
    assert.deepEqual(PHOTO_WRAP_SURFACES, [
      'photo-post:wrap-1-nebula', 'photo-orb:wrap-2-blue',
      'photo-sign-plate:wrap-3-blue', 'photo-sign-words:yellow-sun',
    ]);
    const src = read('app/skyscraper/components/PlazaChristmasTree.jsx');
    assert.match(src, /load\(PHOTO_POLE_WRAP_ID, PHOTO_POLE_WRAP_FILE\)/);
    assert.match(src, /load\(PHOTO_GLOBE_WRAP_ID, PHOTO_GLOBE_WRAP_FILE\)/);
    assert.match(src, /load\(PHOTO_WORD_WRAP_ID, PHOTO_WORD_WRAP_FILE\)/);
    assert.match(src, /map=\{photoWrap \? photoWrap\.orb : null\}/);
    assert.match(src, /emissiveMap=\{photoWrap \? photoWrap\.orb : null\}/);
    assert.match(src, /map=\{photoWrap \? photoWrap\.post : null\}/);
    assert.match(src, /map=\{photoWrap\.plate\}/);
    assert.match(src, /map=\{photoWrap\.words\}/);
    // Mirrored in every edge (wrap law) + animated orb light.
    assert.match(src, /MirroredRepeatWrapping/);
    assert.match(src, /emissiveIntensity = 0\.38 \+ 0\.12 \* Math\.sin/);
    // Capture behaviour untouched; plain sign only as load fallback.
    assert.match(src, /toDataURL/);
    assert.match(src, /<SignText position=\{\[0, 1\.65, 0\]\}/);
    // Back word face turned, never mirrored (sign law).
    assert.match(src, /rotation=\{\[0, Math\.PI, 0\]\}/);
  });

  it('sign bg is wrap 3, PHOTO words filled with yellow sun', () => {
    const calls = [];
    const pattern = { setTransform() { calls.push(['patternTransform']); } };
    const ctx = {
      save() {}, restore() {},
      drawImage(img, x, y, w, h) { calls.push(['drawImage', img, w, h]); },
      fillRect() { calls.push(['fillRect']); },
      strokeRect() { calls.push(['strokeRect']); },
      createPattern(img, mode) { calls.push(['createPattern', img, mode]); return pattern; },
      strokeText(word) { calls.push(['strokeText', word]); },
      fillText(word) { calls.push(['fillText', word, this.fillStyle]); },
    };
    const img = { id: 'wrap-3-blue' };
    const sun = { id: 'yellow-sun' };
    assert.equal(drawPhotoWordSign(ctx, img, sun), true);
    // Background painted from wrap 3 at canvas size.
    assert.deepEqual(calls.find((c) => c[0] === 'drawImage'),
      ['drawImage', img, PHOTO_SIGN_CANVAS.width, PHOTO_SIGN_CANVAS.height]);
    // Letters filled with a repeat pattern of the yellow sun.
    assert.deepEqual(calls.find((c) => c[0] === 'createPattern'),
      ['createPattern', sun, 'repeat']);
    const fills = calls.filter((c) => c[0] === 'fillText');
    assert.ok(fills.length >= 2 && fills.every((c) => c[1] === PHOTO_WORD));
    assert.equal(fills[fills.length - 1][2], pattern,
      'final word fill is the graphic pattern, not a flat colour');
    assert.equal(drawPhotoWordSign(null, img), false);
    assert.equal(drawPhotoWordSign(ctx, null, sun), false);
  });

  it('graphics flow downward like the Fortress beam (Merlin Dec 27 19:58)', () => {
    assert.equal(PHOTO_WRAP_FLOW_DIRECTION, 'down');
    assert.equal(PHOTO_WRAP_FLOW_SPEED, 0.12);
    const src = read('app/skyscraper/components/PlazaChristmasTree.jsx');
    // Pole, globe, plate scroll downward at beam rate.
    for (const part of ['post', 'orb', 'plate']) {
      assert.match(src, new RegExp(
        `scrollGraphic\\(photoWrap\\.${part}, step, 'water', PHOTO_WRAP_FLOW_SPEED\\)`));
    }
    // Sign face redrawn throttled with advancing flow phase.
    assert.match(src, /flowTimer >= 1 \/ 15/);
    assert.match(src, /photoWrap\.flowPhase/);
    assert.match(src, /words\.needsUpdate = true/);
    // Phase 0.25: bg drawn a quarter-height down + mirrored
    // copy above the seam; word still filled with sun pattern.
    const draws = [];
    const pattern = { setTransform() {} };
    const ctx = {
      save() {}, restore() {}, scale() {},
      drawImage(img, x, y, w, h) { draws.push([img, x, y, w, h]); },
      fillRect() {}, strokeRect() {},
      createPattern() { return pattern; },
      strokeText() {}, fillText() {},
    };
    const img = { id: 'wrap-3-blue' };
    const sun = { id: 'yellow-sun' };
    assert.equal(drawPhotoWordSign(ctx, img, sun,
      PHOTO_SIGN_CANVAS.width, PHOTO_SIGN_CANVAS.height, 0.25), true);
    const quarter = PHOTO_SIGN_CANVAS.height * 0.25;
    assert.ok(draws.some((d) => d[0] === img && d[2] === quarter),
      'background graphic shifted down by flow phase');
    assert.ok(draws.some((d) => d[0] === img && d[2] === -quarter),
      'mirrored copy above seam, no hole at top');
  });
});
