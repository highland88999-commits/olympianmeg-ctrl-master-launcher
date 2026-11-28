// Miles' vault planet surface pins (Merlin, Nov 28, 2026): three
// videos back-to-back on a 28 s loop, pixelated transition at every
// cut, on ring 1 slot 0 straight ahead (alternate placement).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MILES_VAULT_VIDEOS,
  MILES_VAULT_LOOP_S,
  MILES_VAULT_TRANSITION_HALF_S,
  surfaceClipAt,
  pixelAmountAt,
} from '../lib/miles-vault/surface.js';
import { PLANETS, ORBIT_CENTER } from '../lib/god-orbits.js';
import { hubOrbitRingRadius, alternateRingAngle, alternateRingSlotCenter } from '../lib/hub-orbit-rings.js';

test('the surface is three videos, 10 + 10 + 8 = 28 seconds, in order', () => {
  assert.equal(MILES_VAULT_VIDEOS.length, 3);
  assert.deepEqual(MILES_VAULT_VIDEOS.map((v) => v.duration), [10, 10, 8]);
  assert.equal(MILES_VAULT_LOOP_S, 28);
  assert.deepEqual(MILES_VAULT_VIDEOS.map((v) => v.url), [
    '/videos/miles-vault/surface-traffic-energy.mp4',
    '/videos/miles-vault/surface-atlantis-seedling.mp4',
    '/videos/miles-vault/surface-aura-genesis.mp4',
  ]);
  // Durations verified by ffprobe; the 39 s video is NOT the wrap.
  assert.ok(!MILES_VAULT_VIDEOS.some((v) => v.duration === 39));
});

test('clip lookup: boundaries at 0, 10, 20, wrap at 28', () => {
  assert.deepEqual(surfaceClipAt(0), { index: 0, local: 0, url: MILES_VAULT_VIDEOS[0].url, duration: 10, loopT: 0 });
  assert.equal(surfaceClipAt(9.99).index, 0);
  assert.equal(surfaceClipAt(10).index, 1);
  assert.equal(surfaceClipAt(10).local, 0);
  assert.equal(surfaceClipAt(19.9).index, 1);
  assert.equal(surfaceClipAt(20).index, 2);
  assert.equal(surfaceClipAt(27.9).index, 2);
  assert.equal(surfaceClipAt(28).index, 0); // the loop wraps
  assert.equal(surfaceClipAt(38).index, 1); // second loop, 10 s in
  assert.equal(surfaceClipAt(-1).index, 2); // backwards wrap: 27 s in
  assert.equal(surfaceClipAt(-1).local, 7);
});

test('pixelation: 1 exactly at every cut, 0 mid-clip, symmetric around a cut', () => {
  assert.equal(pixelAmountAt(0), 1);
  assert.equal(pixelAmountAt(10), 1);
  assert.equal(pixelAmountAt(20), 1);
  assert.equal(pixelAmountAt(28), 1); // the wrap cut
  assert.equal(pixelAmountAt(5), 0); // mid-clip, full resolution
  assert.equal(pixelAmountAt(15), 0);
  assert.equal(pixelAmountAt(24), 0);
  assert.equal(pixelAmountAt(MILES_VAULT_TRANSITION_HALF_S), 0);
  // Approaching the cut at 10 s: pixelation rises, symmetric either side.
  assert.ok(pixelAmountAt(9.9) > pixelAmountAt(9.8));
  assert.ok(pixelAmountAt(9.8) > pixelAmountAt(9.6));
  assert.equal(pixelAmountAt(9.9), pixelAmountAt(10.1));
  assert.equal(pixelAmountAt(9.8), pixelAmountAt(10.2));
  // Just past the wrap cut the loop refines again.
  assert.ok(pixelAmountAt(0.1) > 0 && pixelAmountAt(0.1) < 1);
});

test('alternate placement: slot 0 straight ahead, then one each way, then two', () => {
  const step = (Math.PI * 2) / 12;
  assert.equal(alternateRingAngle(0), -Math.PI / 2);
  assert.ok(Math.abs(alternateRingAngle(1) - (-Math.PI / 2 + step)) < 1e-12);
  assert.ok(Math.abs(alternateRingAngle(2) - (-Math.PI / 2 - step)) < 1e-12);
  assert.ok(Math.abs(alternateRingAngle(3) - (-Math.PI / 2 + 2 * step)) < 1e-12);
  assert.ok(Math.abs(alternateRingAngle(4) - (-Math.PI / 2 - 2 * step)) < 1e-12);
  // Ring 1 slot 0 is straight ahead on the spawn-facing side (-Z),
  // 491.4 out from the hub centre.
  const c = alternateRingSlotCenter(hubOrbitRingRadius(1), 0, ORBIT_CENTER);
  assert.ok(Math.abs(c.x - 0) < 1e-9);
  assert.ok(Math.abs(c.y - 35) < 1e-9);
  assert.ok(Math.abs(c.z - (ORBIT_CENTER.z - hubOrbitRingRadius(1))) < 1e-9);
});

test('the vault planet sits on ring 1 slot 0, routes, and wears the video surface', () => {
  const vault = PLANETS.find((p) => p.key === 'miles-vault');
  assert.ok(vault, 'miles-vault is in PLANETS');
  assert.equal(vault.route, '/miles-vault');
  assert.equal(vault.texture, undefined); // no JPG — the surface is video
  assert.equal(vault.radius, 40);
  const slot0 = alternateRingSlotCenter(hubOrbitRingRadius(1), 0, ORBIT_CENTER);
  assert.ok(Math.abs(vault.center.x - slot0.x) < 1e-9);
  assert.ok(Math.abs(vault.center.y - slot0.y) < 1e-9);
  assert.ok(Math.abs(vault.center.z - slot0.z) < 1e-9);
  assert.ok(Math.hypot(vault.center.x - ORBIT_CENTER.x, vault.center.y - ORBIT_CENTER.y, vault.center.z - ORBIT_CENTER.z) > 300);
});
