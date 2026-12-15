// tests/glow-distance.test.mjs — the glow brightness rule (Merlin, Dec 8, 2026).
// Everything that glows gets brighter as you move away from it, up to
// a maximum; all glowing things share one brightness; the suns are
// slightly brighter. Minimum floor: nothing ever goes fully dark.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GLOW_MIN, GLOW_MAX, GLOW_NEAR_DIST_M, GLOW_FAR_DIST_M,
  GLOW_SUN_MULTIPLIER, AMBIENT_FLOOR,
  BEACON_MIN_SCALE_R, BEACON_DIST_FACTOR, BEACON_MAX_SCALE_R, BEACON_MAX_OPACITY,
  glowDistanceT, distanceGlowIntensity, sunColorScale,
  beaconScale, beaconOpacity,
  ambientFloorIntensity,
  registerGlowMaterial, registerGlowBeacon, unregisterGlowMaterial, registeredGlowCount,
  updateGlowDistances, clearGlowRegistry,
} from '../lib/glow-distance.js';

test('the unified numbers are the ones Merlin was told', () => {
  assert.equal(GLOW_MIN, 0.6);
  assert.equal(GLOW_MAX, 1.0);
  assert.equal(GLOW_NEAR_DIST_M, 25);
  assert.equal(GLOW_FAR_DIST_M, 250);
  assert.equal(GLOW_SUN_MULTIPLIER, 1.25);
  assert.equal(AMBIENT_FLOOR, 0.1);
});

test('glowDistanceT: 0 up close, 1 far away, smooth in between', () => {
  assert.equal(glowDistanceT(0), 0);
  assert.equal(glowDistanceT(25), 0);
  assert.equal(glowDistanceT(250), 1);
  assert.equal(glowDistanceT(10000), 1);
  assert.equal(glowDistanceT(137.5), 0.5);
  const mid = glowDistanceT(100);
  assert.ok(mid > 0 && mid < 1, `mid-range t is between 0 and 1, got ${mid}`);
  // Smoothstep eases: the first quarter of the ramp climbs slower than linear.
  assert.ok(glowDistanceT(81.25) < 0.25, 'smoothstep eases in');
  assert.equal(glowDistanceT(NaN), 0);
});

test('distanceGlowIntensity: off stays off, on ramps MIN -> MAX', () => {
  assert.equal(distanceGlowIntensity(0, 0), 0);
  assert.equal(distanceGlowIntensity(10000, 0), 0, 'off stays off even far away');
  assert.equal(distanceGlowIntensity(0, -1), 0);
  assert.equal(distanceGlowIntensity(0, NaN), 0);
  // On: the base value does NOT carry into the result — every glowing
  // thing matches. A ship hull (old 0.3) and a Jupiter band (old 0.85)
  // read the same at the same distance.
  assert.equal(distanceGlowIntensity(0, 0.3), GLOW_MIN);
  assert.equal(distanceGlowIntensity(0, 0.85), GLOW_MIN);
  assert.equal(distanceGlowIntensity(10000, 0.3), GLOW_MAX);
  assert.equal(distanceGlowIntensity(10000, 0.85), GLOW_MAX);
  assert.equal(distanceGlowIntensity(137.5, 1), 0.8, 'midpoint is the midpoint of MIN..MAX');
});

test('distanceGlowIntensity: suns are slightly brighter at every distance', () => {
  assert.equal(distanceGlowIntensity(0, 1, true), GLOW_MIN * GLOW_SUN_MULTIPLIER);
  assert.equal(distanceGlowIntensity(10000, 1, true), GLOW_MAX * GLOW_SUN_MULTIPLIER);
  assert.equal(distanceGlowIntensity(137.5, 1, true), 1.0);
  assert.equal(distanceGlowIntensity(0, 0, true), 0, 'an off sun stays off');
});

test('sunColorScale: 0.75 up close, 1.25 far away', () => {
  assert.equal(sunColorScale(0), 0.75);
  assert.equal(sunColorScale(10000), 1.25);
  assert.equal(sunColorScale(137.5), 1.0);
});

test('ambientFloorIntensity: never below the floor', () => {
  assert.equal(ambientFloorIntensity(0), AMBIENT_FLOOR);
  assert.equal(ambientFloorIntensity(0.05), AMBIENT_FLOOR);
  assert.equal(ambientFloorIntensity(0.4), 0.4, 'an existing brighter ambient is kept');
  assert.equal(ambientFloorIntensity(NaN), AMBIENT_FLOOR);
});

function stubMaterial({ emissiveHex = 0xffffff, emissiveMap = null, intensity = 0.6 } = {}) {
  return {
    emissiveIntensity: intensity,
    emissiveMap,
    emissive: { getHex: () => emissiveHex },
  };
}

function stubAnchor(x, y, z) {
  return { getWorldPosition: () => ({ x, y, z }) };
}

test('registry: updateGlowDistances ramps registered materials by camera distance', () => {
  clearGlowRegistry();
  const near = stubMaterial();
  const far = stubMaterial();
  registerGlowMaterial(near, stubAnchor(0, 0, 0));
  registerGlowMaterial(far, stubAnchor(0, 0, 300));
  assert.equal(registeredGlowCount(), 2);
  updateGlowDistances({ x: 0, y: 0, z: 0 });
  assert.equal(near.emissiveIntensity, GLOW_MIN, 'at the anchor, the minimum');
  assert.equal(far.emissiveIntensity, GLOW_MAX, '300 m away, the maximum');
  // Move the camera halfway: the near material climbs, the far one
  // eases down from the max (162.5 m is inside the ramp, not past it).
  updateGlowDistances({ x: 0, y: 0, z: 137.5 });
  assert.equal(near.emissiveIntensity, 0.8);
  assert.ok(Math.abs(far.emissiveIntensity - 0.86557) < 0.001, `far at 162.5 m reads ~0.866, got ${far.emissiveIntensity}`);
  unregisterGlowMaterial(near);
  assert.equal(registeredGlowCount(), 1);
  clearGlowRegistry();
  assert.equal(registeredGlowCount(), 0);
});

test('registry: a material that does not glow yet is left untouched', () => {
  clearGlowRegistry();
  // A wrap that has not loaded: no emissiveMap, black emissive.
  const plain = stubMaterial({ emissiveHex: 0x000000, emissiveMap: null, intensity: 0 });
  registerGlowMaterial(plain, stubAnchor(0, 0, 0));
  updateGlowDistances({ x: 0, y: 0, z: 10000 });
  assert.equal(plain.emissiveIntensity, 0, 'plain fallback never glows early');
  // The wrap lands: emissiveMap appears, and the driver picks it up.
  plain.emissiveMap = { isTexture: true };
  updateGlowDistances({ x: 0, y: 0, z: 10000 });
  assert.equal(plain.emissiveIntensity, GLOW_MAX);
  clearGlowRegistry();
});

test('registry: basic materials (no emissiveIntensity) are never registered', () => {
  clearGlowRegistry();
  const basic = { color: { r: 1, g: 1, b: 1 } };
  const off = registerGlowMaterial(basic, stubAnchor(0, 0, 0));
  assert.equal(registeredGlowCount(), 0);
  off();
  clearGlowRegistry();
});

test('registry: first registration wins, and cleanup only removes its own entry', () => {
  clearGlowRegistry();
  const m = stubMaterial();
  const off1 = registerGlowMaterial(m, stubAnchor(0, 0, 0));
  const off2 = registerGlowMaterial(m, stubAnchor(0, 0, 1000));
  // The second registration is a no-op: the anchor stays the first one.
  updateGlowDistances({ x: 0, y: 0, z: 0 });
  assert.equal(m.emissiveIntensity, GLOW_MIN);
  // The no-op unsubscribe removes nothing.
  off2();
  assert.equal(registeredGlowCount(), 1);
  off1();
  assert.equal(registeredGlowCount(), 0);
  clearGlowRegistry();
});

test('registry: a sun entry scales its colour instead of an emissive', () => {
  clearGlowRegistry();
  const seen = [];
  const sunMat = {
    // A real sun material is basic: colour only, no emissive.
    color: {
      r: 1, g: 0.8, b: 0.4,
      setRGB(r, g, b) { seen.push([r, g, b]); this.r = r; this.g = g; this.b = b; },
    },
  };
  registerGlowMaterial(sunMat, stubAnchor(0, 0, 0), { sun: true });
  updateGlowDistances({ x: 0, y: 0, z: 10000 });
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0].map((v) => Number(v.toFixed(3))), [1.25, 1.0, 0.5]);
  clearGlowRegistry();
});

test('registry: a colorScale entry scales a basic colour by the plain ramp (no sun multiplier)', () => {
  // Billboard faces (Dec 9, 2026): a basic material wearing the
  // banner's exact pixels, its colour on the shared 0.6 -> 1.0 ramp
  // so it matches the planets — NOT the sun's 1.25x.
  clearGlowRegistry();
  const seen = [];
  const faceMat = {
    color: {
      r: 1, g: 1, b: 1,
      setRGB(r, g, b) { seen.push([r, g, b]); this.r = r; this.g = g; this.b = b; },
    },
  };
  registerGlowMaterial(faceMat, stubAnchor(0, 0, 0), { colorScale: true });
  updateGlowDistances({ x: 0, y: 0, z: 0 });
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0].map((v) => Number(v.toFixed(3))), [0.6, 0.6, 0.6]);
  updateGlowDistances({ x: 0, y: 0, z: 10000 });
  assert.deepEqual(seen[1].map((v) => Number(v.toFixed(3))), [1.0, 1.0, 1.0]);
  clearGlowRegistry();
});

// ── Beacon sprites (ships/planets glow round, Dec 15, 2026) ──
test('beacon numbers are the plan numbers', () => {
  assert.equal(BEACON_MIN_SCALE_R, 2.6);
  assert.equal(BEACON_DIST_FACTOR, 0.026);
  assert.equal(BEACON_MAX_SCALE_R, 8);
  assert.equal(BEACON_MAX_OPACITY, 0.35);
});

test('beaconScale: 2.6R floor, 0.026d growth, 8R cap', () => {
  assert.equal(beaconScale(10, 0), 26, 'floor up close');
  assert.equal(beaconScale(10, 500), 26, '0.026*500=13 still under floor');
  assert.equal(beaconScale(10, 2000), 52, '0.026*2000 between floor and cap');
  assert.equal(beaconScale(10, 100000), 80, 'capped at 8R');
  assert.equal(beaconScale(45, 1965.6), Math.max(2.6 * 45, 0.026 * 1965.6));
  assert.equal(beaconScale(0, 1000), 0);
  assert.equal(beaconScale(NaN, 1000), 0);
  assert.equal(beaconScale(10, NaN), 26, 'bad distance reads as the floor');
});

test('beaconOpacity: 0 up close, 0.35 far, half at ramp midpoint', () => {
  assert.equal(beaconOpacity(0), 0);
  assert.equal(beaconOpacity(25), 0);
  assert.equal(beaconOpacity(250), 0.35);
  assert.equal(beaconOpacity(10000), 0.35);
  assert.equal(beaconOpacity(137.5), 0.175);
});

test('registry: a beacon entry scales + fades in the same driver loop', () => {
  clearGlowRegistry();
  const seen = [];
  const sprite = {
    material: { opacity: 0 },
    scale: { set(x, y, z) { seen.push([x, y, z]); } },
  };
  const off = registerGlowBeacon(sprite, stubAnchor(0, 0, 0), 10);
  assert.equal(registeredGlowCount(), 1);
  updateGlowDistances({ x: 0, y: 0, z: 0 });
  assert.equal(sprite.material.opacity, 0, 'invisible up close');
  assert.deepEqual(seen[0], [26, 26, 1], 'floor scale up close');
  updateGlowDistances({ x: 0, y: 0, z: 2000 });
  assert.equal(sprite.material.opacity, 0.35, 'full opacity far');
  assert.deepEqual(seen[1], [52, 52, 1], 'distance scale far');
  // First registration wins; junk registrations are no-ops.
  registerGlowBeacon(sprite, stubAnchor(0, 0, 9999), 99);
  registerGlowBeacon(null, stubAnchor(0, 0, 0), 10);
  registerGlowBeacon(sprite, stubAnchor(0, 0, 0), 0);
  assert.equal(registeredGlowCount(), 1);
  off();
  assert.equal(registeredGlowCount(), 0);
  clearGlowRegistry();
});

test('solar render: white emissive wrap, ramp x flicker, sun scale, shell, beacon, DPR', () => {
  const src = readFileSync(new URL('../lib/solar/render.js', import.meta.url), 'utf8');
  // Planet emissive white + emissiveMap = wrap; volcanic orange kept.
  assert.match(src, /emissive: new THREE\.Color\(volcanic \? '#ff5a1a'/);
  assert.match(src, /emissiveMap: emissiveTex \|\| tex/);
  // Distance ramp composing multiplicatively with animated flicker.
  assert.match(src, /distanceGlowIntensity\(d, 1\) \* pl\.planetGlow\.flickerMul/);
  assert.match(src, /a\.planetGlow\.flickerMul = flickerMul/);
  // Suns on sunColorScale.
  assert.match(src, /multiplyScalar\(sunColorScale\(d\)\)/);
  // Custom-graphic swap sets emissiveMap too.
  assert.match(src, /material\.emissiveMap = tex;/);
  // Fresnel glow shell tinted archetype colour + beacon sprite in tick.
  assert.match(src, /makeGlowShell\(p\.radius, glowColor\)/);
  assert.match(src, /beaconScale\(pl\.data\.radius, d\)/);
  assert.match(src, /beaconOpacity\(d\)/);
  assert.match(src, /depthWrite: false, depthTest: true, fog: false/);
  // Shell renderOrder under beacon renderOrder.
  assert.match(src, /shell\.renderOrder = 1;/);
  assert.match(src, /beacon\.renderOrder = 2;/);
  // DPR cap 1.75, no 2 left.
  assert.equal((src.match(/devicePixelRatio \|\| 1, 1\.75/g) || []).length, 2);
  assert.doesNotMatch(src, /devicePixelRatio \|\| 1, 2\)/);
});
