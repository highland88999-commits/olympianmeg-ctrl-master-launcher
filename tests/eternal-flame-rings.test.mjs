// Eternal Flame rings (Merlin Dec 28 2026): every ring around
// the flame — portal arch + both gyros — wears the SAME
// graphic as the orb, one shared texture / one load, mirrored
// edges, flow matching the flame. Galaxy area + base wrap
// untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  ETERNAL_FLAME_ORB_WRAP_ID,
  ETERNAL_FLAME_ORB_RADIUS,
  ETERNAL_FLAME_ORB_REPEAT,
  ETERNAL_FLAME_RINGS,
  eternalFlameOrbOffset,
  eternalFlameRingRepeat,
  scaleEternalFlameRingUvs,
} from '../lib/skyscraper/eternal-flame-rings.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const count = (s, re) => (s.match(re) || []).length;

test('all three rings, geometry as stood, integer repeats at orb density', () => {
  assert.deepEqual(ETERNAL_FLAME_RINGS.map((r) => r.name), ['arch', 'gyro', 'gyro2']);
  assert.deepEqual(ETERNAL_FLAME_RINGS.map((r) => r.torus), [
    [1.9, 0.22, 12, 40],
    [2.9, 0.17, 12, 64],
    [3.5, 0.09, 10, 64],
  ]);
  // Orb: one graphic repeat every ~4.71 units at the equator.
  const orbDensity = (2 * Math.PI * ETERNAL_FLAME_ORB_RADIUS) / ETERNAL_FLAME_ORB_REPEAT[0];
  for (const ring of ETERNAL_FLAME_RINGS) {
    const [aroundRing, aroundTube] = eternalFlameRingRepeat(ring);
    assert.ok(Number.isInteger(aroundRing), `${ring.name} seam meets itself`);
    assert.equal(aroundTube, 1, `${ring.name} graphic wraps tube exactly once`);
    const density = (2 * Math.PI * ring.torus[0]) / aroundRing;
    assert.ok(Math.abs(density - orbDensity) / orbDensity < 0.2,
      `${ring.name} density ${density.toFixed(2)} vs orb ${orbDensity.toFixed(2)}`);
  }
});

test('UV scaling is exact, idempotent and null-safe', () => {
  const pts = [[0, 0], [0.5, 0.25], [1, 1]];
  const geo = {
    userData: {},
    attributes: {
      uv: {
        count: pts.length,
        needsUpdate: false,
        getX: (i) => pts[i][0],
        getY: (i) => pts[i][1],
        setXY: (i, x, y) => { pts[i] = [x, y]; },
      },
    },
  };
  scaleEternalFlameRingUvs(geo, ETERNAL_FLAME_RINGS[1]);
  assert.deepEqual(pts, [[0, 0], [1, 0.125], [2, 0.5]]);
  assert.equal(geo.attributes.uv.needsUpdate, true);
  scaleEternalFlameRingUvs(geo, ETERNAL_FLAME_RINGS[1]);
  assert.deepEqual(pts, [[0, 0], [1, 0.125], [2, 0.5]], 'no double scale');
  assert.equal(scaleEternalFlameRingUvs(null, ETERNAL_FLAME_RINGS[0]), null);
  assert.equal(scaleEternalFlameRingUvs({}, ETERNAL_FLAME_RINGS[0]).attributes, undefined);
});

test('flow matches the flame: existing rates, wrapped, guarded', () => {
  assert.deepEqual(eternalFlameOrbOffset(0), [0, 0]);
  const [x, y] = eternalFlameOrbOffset(10);
  assert.ok(Math.abs(x - 0.3) < 1e-12 && Math.abs(y - 0.17) < 1e-12);
  const [wx, wy] = eternalFlameOrbOffset(100);
  assert.ok(wx >= 0 && wx < 1 && wy >= 0 && wy < 1);
  assert.deepEqual(eternalFlameOrbOffset(NaN), [0, 0]);
});

test('one load, one shared texture: orb + 3 rings + fallback sample it', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  assert.equal(ETERNAL_FLAME_ORB_WRAP_ID, 'eternal-flame-golden');
  assert.equal(count(flame, /useLoader\(THREE\.TextureLoader/g), 1, 'one load');
  assert.equal(count(flame, /wrapTex\.clone\(\)/g), 1, 'one shared instance');
  // map={tex}: orb, arch, gyro, gyro2, letters-plate fallback.
  assert.equal(count(flame, /map=\{tex\}/g), 5);
  // emissiveMap={tex}: orb + all three rings, orb material params.
  assert.equal(count(flame, /emissiveMap=\{tex\}/g), 4);
  assert.equal(count(flame, /emissive="#ffaa00" emissiveMap=\{tex\} emissiveIntensity=\{1\.15\}/g), 4);
  assert.ok(!flame.includes('color="#ffd700"'), 'arch no longer flat gold');
  // Mirrored every edge on the shared texture.
  assert.ok(flame.includes('t.wrapS = THREE.MirroredRepeatWrapping'));
  assert.ok(flame.includes('t.wrapT = THREE.MirroredRepeatWrapping'));
  // Single offset drives orb + rings together.
  assert.equal(count(flame, /tex\.offset\.set\(/g), 1);
  assert.ok(flame.includes('eternalFlameOrbOffset(t)'));
  // Each ring geometry UV-scaled to orb density.
  for (const name of ['ARCH_RING', 'GYRO_RING', 'GYRO2_RING']) {
    assert.ok(flame.includes(`scaleEternalFlameRingUvs(g, ${name})`), name);
  }
});

test('galaxy area, base wrap, sparkles, tap target untouched', () => {
  const flame = read('app/skyscraper/components/EternalFlame.jsx');
  assert.ok(flame.includes('<EternalFlameBase />'));
  assert.equal(count(flame, /map=\{galaxyTex\}/g), 2, 'disc + letters plate');
  assert.equal(count(flame, /<Sparkles /g), 2);
  assert.ok(flame.includes('<sphereGeometry args={[1.5, 32, 32]} />'), 'orb geometry');
  assert.ok(flame.includes('<sphereGeometry args={[3.8, 12, 12]} />'), 'tap target');
  assert.ok(flame.includes('archRef.current.material.opacity'), 'arch pulse kept');
  assert.equal(count(flame, /onPointerDown=\{enterHub\}/g), 6, 'tap -> hub everywhere');
});
