// God-planet sky counter-scroll (Merlin, Dec 28 2026): sky dome +
// starfield shell wraps move opposite the portal shimmer flow,
// cheap shader UV uniform, no sky video texture, no new lights,
// mirrored edges, glow law.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PORTAL_SHIMMER_DIRECTION,
  SKY_SCROLL_DIRECTION,
  STAR_SCROLL_DIRECTION,
  SKY_SCROLL_SPEED,
  STAR_SCROLL_SPEED,
  SKY_SCROLL_PERIOD,
  SKY_SCROLL_UNIFORM,
  SKY_SCROLL_VERTEX_DECL,
  SKY_SCROLL_VERTEX_PATCH,
  STAR_OPACITY_FLOOR,
  STAR_OPACITY_MAX,
  skyScrollOffset,
  starOpacityForDistance,
} from '../lib/god-realms/sky-scroll.js';

const PAGE = readFileSync(
  new URL('../components/god-realms/GodRealmPage.jsx', import.meta.url), 'utf8');

test('sky wraps move opposite the portal shimmer flow', () => {
  assert.equal(PORTAL_SHIMMER_DIRECTION, 1);
  assert.equal(SKY_SCROLL_DIRECTION, -PORTAL_SHIMMER_DIRECTION);
  assert.equal(STAR_SCROLL_DIRECTION, -PORTAL_SHIMMER_DIRECTION);
  // Portal flow in the page is still the +offset.y scroll.
  assert.ok(PAGE.includes('shimmerTex.offset.y = (state.clock.elapsedTime * 0.03) % 1'));
  // Sky offset decreases with time (mod period): at small t it
  // sits just under the period, i.e. moving negative.
  const a = skyScrollOffset(10, SKY_SCROLL_SPEED);
  const b = skyScrollOffset(20, SKY_SCROLL_SPEED);
  assert.ok(b < a, `sky offset ${a} -> ${b} moves negative`);
  assert.ok(SKY_SCROLL_SPEED > 0 && STAR_SCROLL_SPEED > SKY_SCROLL_SPEED,
    'star layer parallaxes a touch faster, same counter-direction');
});

test('mirrored period: offset wraps seamlessly at 2 UV, never jumps at 1', () => {
  assert.equal(SKY_SCROLL_PERIOD, 2);
  for (const t of [0, 1, 100, 10000, 123456]) {
    const o = skyScrollOffset(t, STAR_SCROLL_SPEED);
    assert.ok(o >= 0 && o < 2, `offset in [0,2) at t=${t}: ${o}`);
  }
  // Continuity across the wrap: just before a full period the
  // offset is near 2 (mirrored image), just after near 0 — the
  // same picture, no seam.
  const periodT = SKY_SCROLL_PERIOD / SKY_SCROLL_SPEED;
  // Negative direction: approaching the wrap from above 0,
  // leaving it just under the period — mirrored, same picture.
  assert.ok(skyScrollOffset(periodT - 1, SKY_SCROLL_SPEED) < 0.01);
  assert.ok(skyScrollOffset(periodT + 1, SKY_SCROLL_SPEED) > 1.99);
  assert.equal(skyScrollOffset(Number.NaN), 0);
});

test('shader patch is one vec2 uniform added to the map UV', () => {
  assert.equal(SKY_SCROLL_VERTEX_DECL, `uniform vec2 ${SKY_SCROLL_UNIFORM};`);
  assert.ok(SKY_SCROLL_VERTEX_PATCH.includes(`vMapUv += ${SKY_SCROLL_UNIFORM};`));
  assert.ok(SKY_SCROLL_VERTEX_PATCH.includes('#ifdef USE_MAP'));
  assert.ok(PAGE.includes('mat.onBeforeCompile'));
  assert.ok(PAGE.includes("shader.vertexShader.replace") === false);
  assert.ok(PAGE.includes(".replace('#include <uv_vertex>'"));
  assert.ok(PAGE.includes('skyScrollUniform.value.x = skyScrollOffset('));
  assert.ok(PAGE.includes('starScrollUniform.value.x = skyScrollOffset('));
});

test('mirrored edges on both sky layers, old star rotation gone', () => {
  assert.ok(PAGE.includes("loadTex(`/textures/god-planets/${slug}-sky.jpg`, [1, 1])"),
    'sky texture mirrored-repeat');
  assert.ok(PAGE.includes("godGlowWrap('starfield').path, [3, 1]"),
    'starfield texture mirrored-repeat');
  assert.ok(PAGE.includes('tex.wrapS = THREE.MirroredRepeatWrapping'));
  assert.ok(PAGE.includes('tex.wrapT = THREE.MirroredRepeatWrapping'));
  assert.ok(!PAGE.includes('starRef'), 'no +Y star group rotation left');
});

test('no sky video texture and no new real lights', () => {
  // The only VideoTexture in the page is the settled paused
  // portal poster (Dec 15); the sky scroll adds none.
  assert.equal(PAGE.split('new THREE.VideoTexture').length - 1, 1);
  assert.ok(!/makeSkyMaterial[\s\S]{0,400}VideoTexture/.test(PAGE));
  // Light rig unchanged: ambient + hemisphere + key + rim.
  assert.equal(PAGE.split('<ambientLight').length - 1, 1);
  assert.equal(PAGE.split('<hemisphereLight').length - 1, 1);
  assert.equal(PAGE.split('<directionalLight').length - 1, 2);
  assert.ok(!PAGE.includes('<pointLight') && !PAGE.includes('<spotLight'));
});

test('glow law: starfield floor near, max moving away, never dark', () => {
  assert.ok(STAR_OPACITY_FLOOR > 0 && STAR_OPACITY_MAX > STAR_OPACITY_FLOOR);
  assert.equal(starOpacityForDistance(0), STAR_OPACITY_FLOOR);
  assert.equal(starOpacityForDistance(10000), STAR_OPACITY_MAX);
  let prev = -Infinity;
  for (const d of [0, 25, 60, 120, 250, 800]) {
    const o = starOpacityForDistance(d);
    assert.ok(o >= prev, `opacity monotonic at ${d}m`);
    prev = o;
  }
  assert.ok(PAGE.includes('starMat.opacity = starOpacityForDistance(centreD)'));
});
