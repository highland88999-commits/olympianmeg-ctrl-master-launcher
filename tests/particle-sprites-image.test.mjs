// Image-backed particle sprites (Dec 2, 2026): rain drops wear the
// rain texture and sandstorm grains wear the sandstone wrap — the
// shared particle sprites for kinds 'drop' + 'sand' are built from
// the texture database instead of pure canvas drawings.
//
// Verifies lib/particles/sprites.js without a DOM: the envelope math
// that shapes each sprite (pure), the source map, and — source-level,
// the house test's style — that getParticleTexture upgrades those
// two kinds from their database photo while the canvas sprite stays
// as the first frame + the fallback. The browser path (the photo
// actually landing on the canvas) is verified by eye in the preview
// harness, not here: node has no Image.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  IMAGE_SPRITE_SOURCES,
  spriteEnvelope,
  getParticleTexture,
} from '../lib/particles/sprites.js';

function src(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

test('image-backed kinds: rain drops + sandstorm grains, nothing else', () => {
  assert.deepEqual(Object.keys(IMAGE_SPRITE_SOURCES).sort(), ['drop', 'sand']);
  assert.equal(IMAGE_SPRITE_SOURCES.drop.id, 'rain-drops');
  assert.equal(IMAGE_SPRITE_SOURCES.drop.envelope, 'streak');
  assert.equal(IMAGE_SPRITE_SOURCES.sand.id, 'rock-sandstone');
  assert.equal(IMAGE_SPRITE_SOURCES.sand.envelope, 'radial');
  // 'grain' is NOT image-backed: Moon dust, Star Wars motes and Kur
  // grain are dust, not sandstorms — the sandstone wrap is for sand
  // grains in sandstorms only.
  assert.equal(IMAGE_SPRITE_SOURCES.grain, undefined);
});

test('streak envelope: a vertical pill — bright core, fading edges', () => {
  assert.ok(Math.abs(spriteEnvelope('streak', 0.5, 0.5) - 1) < 1e-9, 'centre is full');
  assert.ok(spriteEnvelope('streak', 0.5, 0.5) > spriteEnvelope('streak', 0.5, 0.1),
    'fades toward the top/bottom');
  assert.ok(spriteEnvelope('streak', 0.5, 0.5) > spriteEnvelope('streak', 0.1, 0.5),
    'fades toward the sides');
  assert.ok(spriteEnvelope('streak', 0, 0.5) < 1e-9, 'gone at the left edge');
  assert.ok(spriteEnvelope('streak', 1, 0.5) < 1e-9, 'gone at the right edge');
  assert.ok(spriteEnvelope('streak', 0.5, 0) < 1e-9, 'gone at the top edge');
  assert.ok(spriteEnvelope('streak', 0.5, 1) < 1e-9, 'gone at the bottom edge');
  // Taller than wide: in the falloff zone the vertical fade is
  // gentler than the horizontal one at the same distance from the
  // centre (0.4 out: vertical 0.58, horizontal 0.5).
  assert.ok(spriteEnvelope('streak', 0.5, 0.1) > spriteEnvelope('streak', 0.1, 0.5),
    'the pill is taller than it is wide');
  for (const [nx, ny] of [[0.5, 0.5], [0.2, 0.4], [0.8, 0.7], [0, 0], [1, 1]]) {
    const a = spriteEnvelope('streak', nx, ny);
    assert.ok(a >= 0 && a <= 1, `streak alpha ${a} stays in [0, 1]`);
  }
});

test('radial envelope: a soft round blob — bright centre, gone at the rim', () => {
  assert.ok(Math.abs(spriteEnvelope('radial', 0.5, 0.5) - 1) < 1e-9, 'centre is full');
  assert.ok(spriteEnvelope('radial', 0.5, 0.5) > spriteEnvelope('radial', 0.5, 0.2),
    'fades toward the rim');
  assert.ok(spriteEnvelope('radial', 0, 0) < 1e-9, 'gone at the corner');
  assert.ok(spriteEnvelope('radial', 1, 0.5) < 1e-9, 'gone at the edge');
  assert.ok(
    Math.abs(spriteEnvelope('radial', 0.3, 0.5) - spriteEnvelope('radial', 0.5, 0.3)) < 1e-9,
    'radially symmetric');
  for (const [nx, ny] of [[0.5, 0.5], [0.2, 0.4], [0.8, 0.7], [0, 0], [1, 1]]) {
    const a = spriteEnvelope('radial', nx, ny);
    assert.ok(a >= 0 && a <= 1, `radial alpha ${a} stays in [0, 1]`);
  }
});

test('unknown envelope falls back to a soft blob, never a square', () => {
  assert.ok(Math.abs(spriteEnvelope('no-such-envelope', 0.5, 0.5) - 1) < 1e-9);
  assert.ok(spriteEnvelope('no-such-envelope', 0, 0) < 1e-9);
});

test('getParticleTexture is still SSR-safe: null without a document', () => {
  assert.equal(getParticleTexture('drop'), null);
  assert.equal(getParticleTexture('sand'), null);
});

test('getParticleTexture upgrades drop + sand from their database photo', () => {
  const text = src('lib/particles/sprites.js');
  // The canvas sprite is still drawn first (first frame + fallback):
  // the old drop gradient + fill are intact.
  assert.ok(text.includes('createRadialGradient(0, 0, 0, 0, 0, 58)'),
    'drop canvas sprite was changed — it is the first frame + fallback');
  assert.ok(text.includes('g.fillRect(-178, -64, 356, 128)'),
    'drop fill was changed — it is the first frame + fallback');
  // The upgrade runs for the image-backed kinds, from the catalog.
  assert.ok(text.includes("IMAGE_SPRITE_SOURCES[key]"), 'no per-kind upgrade lookup');
  assert.ok(text.includes("texturePath(src.id)"), 'upgrade does not read the database');
  assert.ok(text.includes('upgradeSpriteFromImage(tex, canvas, g, imageSrc)'),
    'upgrade is not wired into getParticleTexture');
  // The composite is luminance × envelope (bright beads read, dark
  // stone falls away) and flags the texture for upload.
  assert.ok(text.includes('tex.needsUpdate = true'), 'composite never uploads');
  assert.ok(text.includes('spriteEnvelope(envelope,'), 'composite does not apply the envelope');
});
