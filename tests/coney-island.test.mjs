// Coney Island park foundation: ride registry, layout spacing,
// entry price gated off, legacy redirects, NYC portal, wrap map.
import assert from 'node:assert';
import {
  BOARDWALK, ENTRY, GAMES_LEFT_STANDING, GATE, LEGACY_REDIRECTS,
  NYC_PORTAL, RIDES, SPAWN, nearNycPortal, nearestRide,
  overlappingRides, rideById,
} from '../lib/coney-island/park.js';
import { CONEY_WRAPS, wrapById } from '../lib/coney-island/wraps.js';

// Entry: $2 later, NOT charging while we build (Merlin Dec 16).
assert.equal(ENTRY.priceUsd, 2);
assert.equal(ENTRY.charging, false, 'no payment gate until built/worth it');
assert.match(ENTRY.sign, /coming soon, free while we build/);

// Core rides all present, incl. new Wonder Wheel + bumper/drop/swing.
const ids = RIDES.map((r) => r.id);
for (const id of ['carousel', 'cyclone', 'wonder-wheel', 'water-slide',
  'hall-of-mirrors', 'bumper-cars', 'drop-tower', 'swing-ride'])
  assert.ok(ids.includes(id), `ride ${id} in park`);
assert.equal(new Set(ids).size, ids.length, 'ride ids unique');
assert.equal(rideById('carousel').legacyRoute, '/merry-go-round');

// Layout: footprints never overlap; spawn on boardwalk facing gate.
assert.deepEqual(overlappingRides(), [], 'ride footprints do not overlap');
assert.ok(SPAWN.z >= BOARDWALK.minZ && SPAWN.z <= BOARDWALK.maxZ, 'spawn on boardwalk');
assert.ok(GATE.z < SPAWN.z, 'gate north of spawn');
for (const r of RIDES) assert.ok(r.z < GATE.z, `${r.id} inside park, north of gate`);

// Walk-up detection: standing at a ride finds it; boardwalk finds none.
assert.equal(nearestRide(-35, 12).id, 'carousel');
assert.equal(nearestRide(0, 68), null, 'no ride orb on the boardwalk spawn');

// Legacy ride programs redirect into the park; games stand.
for (const route of ['/merry-go-round', '/rollercoaster', '/water-slide', '/hall-of-mirrors'])
  assert.equal(LEGACY_REDIRECTS[route], '/coney-island', `${route} -> park`);
for (const g of GAMES_LEFT_STANDING)
  assert.ok(!(g in LEGACY_REDIRECTS), `${g} is a game, left standing`);

// NYC portal at the existing Wonder Wheel landmark in Brooklyn.
assert.equal(NYC_PORTAL.landmarkId, 'coney-wonder-wheel');
assert.ok(nearNycPortal(NYC_PORTAL.landmarkX, NYC_PORTAL.landmarkZ));
assert.ok(!nearNycPortal(0, 245), 'Battery spawn is not at the Coney gate');

// Wrap registry: ~24 surfaces, unique ids, planned paths, fallbacks.
assert.ok(CONEY_WRAPS.length >= 24, `wrap count ${CONEY_WRAPS.length}`);
assert.equal(new Set(CONEY_WRAPS.map((w) => w.id)).size, CONEY_WRAPS.length);
for (const w of CONEY_WRAPS) {
  assert.equal(w.planned, `public/textures/coney-island/${w.id}.jpg`);
  assert.match(w.base, /^#[0-9a-f]{6}$/i, `${w.id} fallback colour`);
  assert.ok(w.prompt.length > 20, `${w.id} prompt for graphics Muse`);
}
assert.equal(wrapById('carousel-canopy').pattern, 'stripes');

console.log(`coney-island: ${RIDES.length} rides, ${CONEY_WRAPS.length} wraps, entry $${ENTRY.priceUsd} gated off — all ok`);
