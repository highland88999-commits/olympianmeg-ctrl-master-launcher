// tests/blade-runner-compass.test.mjs — BLADE RUNNER compass
// (Merlin, Dec 6, 2026 — compass addition to the camera+light round:
// Blade Runner needs a compass that points to the cities, like Mars 2
// has).
//
// Mars 2's compass strip, adapted to Blade Runner (the Earth 2
// adaptation is the template): the same strip, the same math
// (lib/mars2/compass.js — one shared implementation, no second copy),
// Blade Runner's markers — the three cities, one colour each (colour
// is the map): Teal City CYAN, Gold City GOLD, Orange City ORANGE.
// Tapping a marker opens the minimizable overlay (distance/bearing +
// GUIDE, as Mars 2 does). The page owns the pose { headingDeg, x, z },
// throttled through the rig's HUD snap (every 15th frame). The live
// feel — the strip reads on the phone, markers swing as you turn —
// is the headless probe's job + Merlin's phone.
// Run: node --test tests/blade-runner-compass.test.mjs (from repo root)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CITIES, SPAWN, yawToHeadingDeg } from '../lib/blade-runner/world.js';
import {
  bladeRunnerCompassTargets,
  BR_COMPASS_MARKER_COLORS,
  BR_COMPASS_MARKER_NAMES,
} from '../lib/blade-runner/compass-targets.js';
import { compassMarkers } from '../lib/mars2/compass.js';

const pageSrc = readFileSync('app/blade-runner/page.jsx', 'utf8');
const sceneSrc = readFileSync('app/blade-runner/world3d.js', 'utf8');
const stripSrc = readFileSync('components/blade-runner/BladeRunnerCompass.jsx', 'utf8');

// ── 1. targets: the three cities, at their centres ───────────────────

test('bladeRunnerCompassTargets: three cities, in CITIES order, at their centres', () => {
  const targets = bladeRunnerCompassTargets();
  // Dec 7, 2026 — roofs round: the three cities first, then the big 3
  // buildings (Tyrell HQ, the Bradbury, Wallace Tower).
  assert.equal(targets.length, 9, 'three cities + three buildings + Umbrella in every city (Dec 28)');
  targets.slice(0, 3).forEach((t, i) => {
    const city = CITIES[i];
    assert.equal(t.id, `city-${city.key}`);
    assert.equal(t.kind, city.key);
    assert.equal(t.label, city.fullName);
    assert.equal(t.x, city.cx);
    assert.equal(t.z, city.cz);
  });
  assert.deepEqual(targets.map((t) => t.name), ['TEAL', 'GOLD', 'ORANGE', 'TYRELL', 'BRADBURY', 'WALLACE', 'UMBRELLA', 'UMBRELLA', 'UMBRELLA']);
  assert.deepEqual(targets.slice(3, 6).map((t) => t.kind), ['building', 'building', 'building']);
  assert.deepEqual(targets.slice(6).map((t) => t.kind), ['umbrella', 'umbrella', 'umbrella']);
});

test('bladeRunnerCompassTargets: one colour per city, all distinct', () => {
  const colors = CITIES.map((c) => BR_COMPASS_MARKER_COLORS[c.key]);
  assert.equal(new Set(colors).size, 3, 'no two cities share a colour');
  assert.equal(BR_COMPASS_MARKER_COLORS['teal-city'], '#00e5ff', 'Teal City is cyan');
  assert.equal(BR_COMPASS_MARKER_COLORS['gold-city'], '#d4af37', 'Gold City is gold');
  assert.equal(BR_COMPASS_MARKER_COLORS['orange-city'], '#ff7a1a', 'Orange City is orange');
  assert.deepEqual(Object.keys(BR_COMPASS_MARKER_NAMES).sort(), ['gold-city', 'orange-city', 'teal-city']);
});

// ── 2. markers: the strip points to the cities ───────────────────────

test('compassMarkers from spawn facing west: Teal City dead ahead, the others offscreen', () => {
  const targets = bladeRunnerCompassTargets();
  const headingDeg = yawToHeadingDeg(SPAWN.yaw); // spawn faces west
  assert.equal(headingDeg, 270, 'spawn yaw faces west');
  const markers = compassMarkers({
    headingDeg,
    position: { x: SPAWN.x, z: SPAWN.z },
    targets,
    halfWidthDeg: 60,
  });
  const teal = markers.find((m) => m.kind === 'teal-city');
  const gold = markers.find((m) => m.kind === 'gold-city');
  const orange = markers.find((m) => m.kind === 'orange-city');
  assert.equal(teal.bearing, 270, 'Teal City centre is due west of spawn');
  assert.equal(teal.relativeBearing, 0, 'dead ahead');
  assert.equal(teal.offscreen, false, 'on the strip');
  assert.ok(Math.abs(teal.xFrac - 0.5) < 1e-9, 'dead centre of the strip');
  assert.equal(teal.distance, '305 m', 'spawn is 305 m east of the Teal City centre');
  assert.equal(teal.point, 'W');
  assert.equal(gold.offscreen, true, 'Gold City is behind — offscreen');
  assert.equal(orange.offscreen, true, 'Orange City is off to the side — offscreen');
});

test('compassMarkers facing east from spawn: Gold City dead ahead', () => {
  const targets = bladeRunnerCompassTargets();
  const markers = compassMarkers({
    headingDeg: 90,
    position: { x: SPAWN.x, z: SPAWN.z },
    targets,
    halfWidthDeg: 60,
  });
  const gold = markers.find((m) => m.kind === 'gold-city');
  assert.equal(gold.bearing, 90, 'Gold City centre is due east of spawn');
  assert.equal(gold.relativeBearing, 0, 'dead ahead');
  assert.equal(gold.offscreen, false, 'on the strip');
  assert.equal(gold.distance, '995 m', 'spawn is 995 m west of the Gold City centre');
});

test('compassMarkers: distances read in km past 1 km', () => {
  const targets = bladeRunnerCompassTargets();
  const markers = compassMarkers({
    headingDeg: 0,
    position: { x: 2000, z: 2000 },
    targets,
    halfWidthDeg: 60,
  });
  for (const m of markers) {
    assert.match(m.distance, /km$/, `${m.kind} is over 1 km from (2000, 2000)`);
  }
  assert.equal(markers.find((m) => m.kind === 'teal-city').distance, '3.1 km');
});

// ── 3. wiring: the strip reuses Mars 2 math; the page feeds the pose ─

test('wiring: the strip reuses the shared Mars 2 compass math', () => {
  assert.ok(stripSrc.includes("from '@/lib/mars2/compass'"), 'one shared implementation, no second copy');
  assert.ok(stripSrc.includes('bladeRunnerCompassTargets'), 'targets come from lib/blade-runner/compass-targets');
  assert.ok(stripSrc.includes('BR_COMPASS_H_PX = 56'), 'the 56 px strip (Dec 15 label-clip fix)');
  assert.ok(stripSrc.includes('BR_COMPASS_TOP_OFFSET_PX = 64'), 'top controls drop 64 px, clear of the strip');
});

test('wiring: the strip carries heading + markers + overlay + GUIDE', () => {
  assert.ok(stripSrc.includes('headingText'), 'heading readout (N/NE/E… + degrees)');
  assert.ok(stripSrc.includes('Centre caret') || stripSrc.includes('centre caret'), 'centre caret');
  assert.ok(stripSrc.includes('GUIDE ME THERE'), 'tap a marker for the overlay with GUIDE');
  assert.ok(stripSrc.includes('onGuide'), 'GUIDE pins the target');
  assert.ok(stripSrc.includes('overlayMinimized'), 'the overlay minimizes');
  assert.ok(stripSrc.includes('role="dialog"'), 'the overlay is a dialog');
});

test('wiring: the rig feeds the compass pose through the HUD snap', () => {
  assert.ok(sceneSrc.includes('headingDeg: yawToHeadingDeg(viewYaw)'), 'the snap carries the heading');
  assert.ok(sceneSrc.includes('x: playerRef.current.x'), 'the snap carries x');
  assert.ok(sceneSrc.includes('z: playerRef.current.z'), 'the snap carries z');
  assert.ok(pageSrc.includes('<BladeRunnerCompass'), 'the page mounts the compass');
  assert.ok(pageSrc.includes('headingDeg={hud.headingDeg}'), 'the page feeds the heading');
  assert.ok(pageSrc.includes('position={{ x: hud.x, z: hud.z }}'), 'the page feeds the position');
});

test('wiring: the top controls drop below the strip', () => {
  assert.ok(pageSrc.includes('topOffsetPx={54}'), 'ControlsCore INFO/REALM drop below the compass strip (Skyscraper template)');
  assert.ok(pageSrc.includes('top-[70px]'), 'the Leave orb / soul chip drop 54 px (16 + 54)');
});
