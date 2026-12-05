// Fire wrap (Dec 2, 2026): Merlin's orange wavy flames — a
// semi-transparent wrap for fire elements. Homes: the Ghost Rider's
// chain flame shell + the Rider's rising body flames (Dec 5). The
// light inside it moves VERTICALLY, rising/flickering upward like
// real flames.
//
// Verifies lib/textures/fire.js with stubbed THREE / TextureLoader
// (no DOM, no WebGL): the map comes from the database entry, the
// material is additive + semi-transparent, and scrollFire moves the
// flames UP (offset.y falls) while the opacity breathes.
import test from 'node:test';
import assert from 'node:assert/strict';

import { texturePath } from '../lib/textures/catalog.js';
import {
  FIRE_MAP,
  FIRE_OPACITY,
  FIRE_REPEAT_X,
  FIRE_REPEAT_Y,
  FIRE_SCROLL_UP,
  FIRE_FLICKER_SPEED,
  FIRE_FLICKER_AMPLITUDE,
  CHAIN_FLAME_BURST_START_S,
  CHAIN_FLAME_BURST_END_S,
  CHAIN_FLAME_ASH_END_S,
  CHAIN_FLAME_MAX_SCALE,
  BODY_FLAME_CYCLE_S,
  BODY_FLAME_LIFT,
  flameRisePose,
  makeFireMaterial,
  makeChainFlameMaterial,
  scrollFire,
  chainFlameShell,
} from '../lib/textures/fire.js';

const THREE = {
  MirroredRepeatWrapping: 1001,
  AdditiveBlending: 2,
  DoubleSide: 2,
  MeshBasicMaterial: class {
    constructor(props) {
      Object.assign(this, props);
    }
  },
};

function stubLoader() {
  return {
    load(url) {
      return {
        url,
        wrapS: 0,
        wrapT: 0,
        repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
        offset: { x: 0, y: 0 },
      };
    },
  };
}

test('fire map comes from the texture database', () => {
  assert.equal(FIRE_MAP, '/textures/fire/fire.jpg');
  assert.equal(FIRE_MAP, texturePath('fire-flames'));
});

test('fire material: mirrored banner, additive, semi-transparent', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  assert.equal(mat.map.url, FIRE_MAP);
  assert.equal(mat.map.wrapS, THREE.MirroredRepeatWrapping);
  assert.equal(mat.map.wrapT, THREE.MirroredRepeatWrapping);
  assert.deepEqual([mat.map.repeat.x, mat.map.repeat.y], [FIRE_REPEAT_X, FIRE_REPEAT_Y]);
  assert.equal(mat.transparent, true);
  assert.equal(mat.opacity, FIRE_OPACITY);
  assert.ok(FIRE_OPACITY > 0 && FIRE_OPACITY < 1, 'semi-transparent, not washed out');
  assert.equal(mat.blending, THREE.AdditiveBlending, 'fire is light: never darkens behind it');
  assert.equal(mat.depthWrite, false);
  assert.equal(mat.side, THREE.DoubleSide);
});

test('scrollFire moves the flames UP: offset.y falls with time', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  mat.map.offset.y = 0.5;
  scrollFire(mat, 1, 0);
  assert.ok(Math.abs(mat.map.offset.y - (0.5 - FIRE_SCROLL_UP)) < 1e-9,
    `offset fell to ${mat.map.offset.y}`);
  scrollFire(mat, 1, 0);
  assert.ok(Math.abs(mat.map.offset.y - (0.5 - 2 * FIRE_SCROLL_UP)) < 1e-9);
});

test('scrollFire wraps offset.y into [0, 1) so the rise loops forever', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  mat.map.offset.y = 0.05;
  scrollFire(mat, 1, 0);
  assert.ok(mat.map.offset.y >= 0 && mat.map.offset.y < 1,
    `offset wrapped to ${mat.map.offset.y}`);
});

test('scrollFire flickers the opacity around the base, never outside its band', () => {
  const mat = makeFireMaterial(THREE, stubLoader());
  scrollFire(mat, 0, 0);
  assert.ok(Math.abs(mat.opacity - FIRE_OPACITY) < 1e-9, 'no flicker at t=0');
  const peak = FIRE_OPACITY * (1 + FIRE_FLICKER_AMPLITUDE);
  const trough = FIRE_OPACITY * (1 - FIRE_FLICKER_AMPLITUDE);
  for (let t = 0; t < 10; t += 0.37) {
    scrollFire(mat, 0, t);
    assert.ok(mat.opacity <= peak + 1e-9 && mat.opacity >= trough - 1e-9,
      `opacity ${mat.opacity} stays in [${trough}, ${peak}]`);
  }
  assert.ok(FIRE_FLICKER_SPEED > 0 && FIRE_FLICKER_AMPLITUDE > 0);
});

test('chain-flame material: the fire texture as a transparent shell', () => {
  const tex = {
    wrapS: 0,
    wrapT: 0,
    repeat: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b; } },
    offset: { x: 0, y: 0 },
  };
  const mat = makeChainFlameMaterial(THREE, tex);
  assert.equal(mat.map, tex);
  assert.equal(tex.wrapS, THREE.MirroredRepeatWrapping, 'mirrored S — no seam around the chain');
  assert.equal(tex.wrapT, THREE.MirroredRepeatWrapping, 'mirrored T — no seam around the chain');
  assert.deepEqual([tex.repeat.x, tex.repeat.y], [FIRE_REPEAT_X, FIRE_REPEAT_Y]);
  assert.equal(mat.transparent, true, 'transparent — the chain shows through the flame');
  assert.equal(mat.opacity, FIRE_OPACITY);
  assert.equal(mat.blending, THREE.AdditiveBlending, 'fire is light: never darkens behind it');
  assert.equal(mat.depthWrite, false);
  assert.equal(mat.side, THREE.DoubleSide);
});

test('chainFlameShell: still before the burst, outward during it, gone with the ash', () => {
  assert.deepEqual(chainFlameShell(0), { scale: 1, fade: 1 });
  assert.deepEqual(chainFlameShell(CHAIN_FLAME_BURST_START_S), { scale: 1, fade: 1 });
  const mid = chainFlameShell(1.9);
  assert.ok(mid.scale > 1 && mid.scale < CHAIN_FLAME_MAX_SCALE, `mid-burst scale ${mid.scale}`);
  assert.equal(mid.fade, 1);
  assert.deepEqual(chainFlameShell(CHAIN_FLAME_BURST_END_S), { scale: CHAIN_FLAME_MAX_SCALE, fade: 1 });
  const fading = chainFlameShell(2.9);
  assert.equal(fading.scale, CHAIN_FLAME_MAX_SCALE);
  assert.ok(fading.fade > 0 && fading.fade < 1, `ash-phase fade ${fading.fade}`);
  assert.deepEqual(chainFlameShell(CHAIN_FLAME_ASH_END_S), { scale: CHAIN_FLAME_MAX_SCALE, fade: 0 });
  assert.deepEqual(chainFlameShell(9), { scale: CHAIN_FLAME_MAX_SCALE, fade: 0 });
});

test('flameRisePose: a lick starts low and wide, climbs tall and thin, then wraps', () => {
  const start = flameRisePose(0, 0);
  assert.equal(start.rise, 0);
  assert.ok(Math.abs(start.scaleY - 0.85) < 1e-9);
  assert.ok(Math.abs(start.scaleXZ - 1.15) < 1e-9);
  assert.equal(start.lift, 0);
  const mid = flameRisePose(BODY_FLAME_CYCLE_S / 2, 0);
  assert.ok(Math.abs(mid.rise - 0.5) < 1e-9);
  assert.ok(mid.scaleY > start.scaleY, 'stretches upward as it climbs');
  assert.ok(mid.scaleXZ < start.scaleXZ, 'thins as it climbs');
  assert.ok(mid.lift > 0 && mid.lift < BODY_FLAME_LIFT);
  const top = flameRisePose(BODY_FLAME_CYCLE_S * 0.999, 0);
  assert.ok(top.scaleY > mid.scaleY && top.lift > mid.lift);
  const wrapped = flameRisePose(BODY_FLAME_CYCLE_S, 0);
  assert.ok(Math.abs(wrapped.rise) < 1e-9, 'a new lick starts after one cycle');
});

test('flameRisePose: phase staggers the licks so they do not rise in lockstep', () => {
  const a = flameRisePose(0, 0);
  const b = flameRisePose(0, 0.5);
  assert.ok(Math.abs(b.rise - 0.5) < 1e-9);
  assert.notEqual(a.scaleY, b.scaleY);
  assert.ok(BODY_FLAME_CYCLE_S > 0 && BODY_FLAME_LIFT > 0);
});
