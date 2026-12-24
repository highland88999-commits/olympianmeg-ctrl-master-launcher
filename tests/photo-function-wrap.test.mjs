// tests/photo-function-wrap.test.mjs
// Merlin Dec 23 2026 23:39 CST: "Create a wrap for this photo
// function and wrap the words in the same graphic".
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import {
  PHOTO_WRAP_ID, PHOTO_WRAP_FILE, PHOTO_WRAP_SURFACES,
  PHOTO_WORD, PHOTO_SIGN_CANVAS, drawPhotoWordSign,
} from '../lib/skyscraper/photo-wrap.js';
import { textureById, texturePath } from '../lib/textures/catalog.js';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

describe('photo function wrap graphic', () => {
  it('is registered in the texture catalog, file byte-identical', () => {
    const entry = textureById(PHOTO_WRAP_ID);
    assert.ok(entry, 'catalog entry exists');
    assert.equal(entry.file, PHOTO_WRAP_FILE);
    assert.equal(texturePath(PHOTO_WRAP_ID), PHOTO_WRAP_FILE);
    assert.equal(entry.status, 'current');
    const treePath = join(ROOT, 'public', PHOTO_WRAP_FILE.slice(1));
    assert.equal(statSync(treePath).size, entry.bytes);
    assert.equal(
      createHash('md5').update(readFileSync(treePath)).digest('hex'),
      entry.md5,
    );
    assert.equal(entry.width, 1024);
    assert.equal(entry.height, 1024);
  });

  it('one graphic for the whole function: orb, post, plate, words', () => {
    assert.deepEqual(PHOTO_WRAP_SURFACES, [
      'photo-orb', 'photo-post', 'photo-sign-plate', 'photo-sign-words',
    ]);
    const src = read('app/skyscraper/components/PlazaChristmasTree.jsx');
    assert.match(src, /texturePath\(PHOTO_WRAP_ID\)/);
    assert.match(src, /map=\{photoWrap \? photoWrap\.orb : null\}/);
    assert.match(src, /emissiveMap=\{photoWrap \? photoWrap\.orb : null\}/);
    assert.match(src, /map=\{photoWrap \? photoWrap\.post : null\}/);
    assert.match(src, /map=\{photoWrap\.plate\}/);
    assert.match(src, /map=\{photoWrap\.words\}/);
    // Mirrored in every edge (wrap law) + animated orb light.
    assert.match(src, /MirroredRepeatWrapping/);
    assert.match(src, /emissiveIntensity = 0\.55 \+ 0\.18 \* Math\.sin/);
    // Capture behaviour untouched; plain sign only as load fallback.
    assert.match(src, /toDataURL/);
    assert.match(src, /<SignText position=\{\[0, 1\.65, 0\]\}/);
    // Back word face turned, never mirrored (sign law).
    assert.match(src, /rotation=\{\[0, Math\.PI, 0\]\}/);
  });

  it('the PHOTO words are filled with the same graphic', () => {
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
    const img = { id: 'the-one-graphic' };
    assert.equal(drawPhotoWordSign(ctx, img), true);
    // Plate painted from the graphic at canvas size.
    assert.deepEqual(calls.find((c) => c[0] === 'drawImage'),
      ['drawImage', img, PHOTO_SIGN_CANVAS.width, PHOTO_SIGN_CANVAS.height]);
    // Letters filled with a repeat pattern of the SAME graphic.
    assert.deepEqual(calls.find((c) => c[0] === 'createPattern'),
      ['createPattern', img, 'repeat']);
    const fills = calls.filter((c) => c[0] === 'fillText');
    assert.ok(fills.length >= 2 && fills.every((c) => c[1] === PHOTO_WORD));
    assert.equal(fills[fills.length - 1][2], pattern,
      'final word fill is the graphic pattern, not a flat colour');
    assert.equal(drawPhotoWordSign(null, img), false);
    assert.equal(drawPhotoWordSign(ctx, null), false);
  });
});
