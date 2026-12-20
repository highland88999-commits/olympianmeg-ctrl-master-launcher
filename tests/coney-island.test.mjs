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
assert.equal(ENTRY.sign, 'Entry $2 — free until Merlin switches charging on');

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

// Water-slide plaza (Dec 16 eve): six world slides, open U-flume,
// sane speed, downhill-only paths, wraps registered.
import { WATER_SLIDES, FLUME, MAX_SPEED_KMH, slideById, slidePathPoints, slideSeconds, slideSpeedKmh } from '../lib/coney-island/water-slides.js';
assert.equal(WATER_SLIDES.length, 6, 'six slides to choose');
assert.equal(new Set(WATER_SLIDES.map((s) => s.id)).size, 6);
assert.ok(new Set(WATER_SLIDES.map((s) => s.lengthM)).size >= 5, 'different lengths');
assert.ok(new Set(WATER_SLIDES.map((s) => s.world)).size === 6, 'different worlds');
assert.equal(FLUME.openTop, true, 'U-shaped open flume, never enclosed');
assert.ok(FLUME.wallHeight > FLUME.waterDepth, 'water sits inside the U');
for (const s of WATER_SLIDES) {
  assert.ok(wrapById(s.wrap), `${s.id} flume wrap registered`);
  assert.ok(wrapById(s.envWrap), `${s.id} environment wrap registered`);
  const pts = slidePathPoints(s);
  for (let i = 1; i < pts.length; i++)
    assert.ok(pts[i].y <= pts[i - 1].y + 1e-9, `${s.id} water flows downhill only`);
  assert.ok(Math.abs(pts[0].y - s.heightM) < 0.01, `${s.id} starts at advertised height`);
  const top = slideSpeedKmh(s.heightM, s);
  assert.ok(top <= MAX_SPEED_KMH && top >= 15, `${s.id} sane top speed ${top} km/h`);
  assert.equal(slideSpeedKmh(0, s), 0, 'no drop, no speed');
  assert.ok(slideSeconds(s) >= 5 && slideSeconds(s) <= 40, `${s.id} ride time sane`);
}
assert.ok(wrapById('slide-water-flow') && wrapById('slide-splash-spray') && wrapById('slide-picker-panel'));
assert.equal(slideById('nope').id, WATER_SLIDES[0].id, 'unknown slide falls back');
console.log(`water-slides: ${WATER_SLIDES.length} slides, open U-flume, max ${MAX_SPEED_KMH} km/h — all ok`);
