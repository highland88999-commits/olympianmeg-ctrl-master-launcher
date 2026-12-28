import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import {
  discoveryPlacements, COVERED_SLUGS,
  DISCOVERY_RING_START_M, DISCOVERY_RING_STEP_M,
} from '../lib/skyscraper/discovery-rings.js';
import { PLAZA_PORTALS } from '../lib/skyscraper/plaza-portals.js';

// All 12 plaza portals wrapped (Merlin Dec 28 2026).
for (const k of ['excalibur', 'miles', 'hamunaptra', 'dragon', 'middleEarth',
  'billboards', 'descension', 'store', 'omega', 'colosseum', 'saber']) {
  const p = PLAZA_PORTALS[k];
  assert.ok(p.wrap || p.platformWrap, `${k} has a wrap`);
}
assert.ok(PLAZA_PORTALS.hermes.route === '/hermes', 'hermes mall wrap in hermes-portal lib');

const floors = Array.from({ length: 273 }, (_, i) => ({
  slug: `realm-${i}`, route: `/realm-${i}`, name: `Realm ${i}`,
  god: 'Utilities', accent: '#7ee0ff',
  graphics: { centre: `/textures/x/${i}.jpg` },
}));
floors.push({ slug: 'excalibur', route: '/excalibur', name: 'Excalibur', graphics: {} });
floors.push({ slug: 'store', route: '/store', name: 'Store', graphics: {} });
const placed = discoveryPlacements(floors);
assert.equal(placed.length, 273, 'covered skipped, rest placed');
assert.ok(!placed.some((p) => COVERED_SLUGS.has(p.slug)), 'no covered duplicates');
assert.ok(placed.every((p) => p.wrap), 'every discovery portal wrapped');
assert.ok(placed.every((p) => p.radius >= DISCOVERY_RING_START_M), 'further out than plaza');
const rings = [...new Set(placed.map((p) => p.ring))];
assert.ok(rings.length >= 4, `rings discovery: ${rings.length} rings`);
for (const r of rings) {
  const inRing = placed.filter((p) => p.ring === r);
  assert.ok(inRing.every((p) => p.radius === DISCOVERY_RING_START_M + r * DISCOVERY_RING_STEP_M));
  // Every direction: angles spread around the full circle.
  const angles = inRing.map((p) => p.angle);
  assert.ok(Math.max(...angles) - Math.min(...angles) > Math.PI * 1.8, `ring ${r} every direction`);
  // No two portals collide.
  for (let i = 0; i < inRing.length; i++) for (let j = i + 1; j < inRing.length; j++) {
    const d = Math.hypot(inRing[i].x - inRing[j].x, inRing[i].z - inRing[j].z);
    assert.ok(d > 100, `ring ${r} spacing ${d}`);
  }
}

const ext = readFileSync(new URL('../app/skyscraper/components/Exterior.jsx', import.meta.url), 'utf8');
for (const needle of ['DiscoveryRings', 'plazaWrapMat(PLAZA_PORTALS.hamunaptra.wrap',
  'plazaWrapMat(PLAZA_PORTALS.dragon.wrap', 'PLAZA_PORTALS.colosseum.wrap',
  'PLAZA_PORTALS.omega.wrap', 'PLAZA_PORTALS.saber.wrap',
  'PLAZA_PORTALS.store.wrap',
  // Merlin Dec 28 2026: all platforms share the Omega graphic.
  'sharedPlatformMaterial', 'material={sharedPlatformMat}']) {
  assert.ok(ext.includes(needle), needle);
}
const ringsSrc = readFileSync(new URL('../app/skyscraper/components/DiscoveryRings.jsx', import.meta.url), 'utf8');
assert.ok(ringsSrc.includes('REALM_FLOORS'), 'all programs from realm register');
assert.ok(ringsSrc.includes('InstancedMesh'), 'instanced discovery rings');
assert.ok(ringsSrc.includes('sharedPlatformMaterial(THREE, { fog: false })'),
  'discovery platforms wear the shared Omega graphic');
console.log(`discovery-rings ok: ${placed.length} portals, ${rings.length} rings`);
