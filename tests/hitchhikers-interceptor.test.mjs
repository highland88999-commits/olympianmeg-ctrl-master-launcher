// Hitchhiker's Guide evolved to match the Interceptor (Merlin,
// Dec 25 2026): Dart Interceptor logic + view/page pins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createWorld, spawnBody, stepWorld, mulberry32 } from '../app/hitchhikers-guide/singularity.js';
import {
  INTERCEPTOR_GREEN,
  INTERCEPTOR_MAX_SPEED,
  createInterceptor,
  pickTarget,
  stepInterceptor,
  warpIntensity,
} from '../app/hitchhikers-guide/interceptor.js';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..', 'app', 'hitchhikers-guide');
const pageSrc = readFileSync(join(appDir, 'page.jsx'), 'utf8');
const sceneSrc = readFileSync(join(appDir, 'hole3d.js'), 'utf8');

test('interceptor identity: Dart green, fastest thing in the sky', () => {
  assert.equal(INTERCEPTOR_GREEN, '#00ff88');
  assert.ok(INTERCEPTOR_MAX_SPEED > 260, 'faster than the body speed cap');
});

test('pickTarget chooses the body in most danger, skips rescued', () => {
  const w = createWorld(800, 600);
  const far = spawnBody(w, 0, mulberry32(1));
  const near = spawnBody(w, 0, mulberry32(2));
  far.x = w.hole.x + 300; far.y = w.hole.y;
  near.x = w.hole.x + 90; near.y = w.hole.y;
  assert.equal(pickTarget(w), near);
  near.rescued = true;
  assert.equal(pickTarget(w), far);
  far.rescued = true;
  assert.equal(pickTarget(w), null);
});

test('interceptor dives, deflects the body into a safe orbit, counts it', () => {
  const w = createWorld(800, 600);
  const b = spawnBody(w, 3, mulberry32(4));
  b.x = w.hole.x + 160; b.y = w.hole.y; b.vx = -40; b.vy = 10;
  const ship = createInterceptor(800, 600);
  ship.active = true;
  let result = null;
  for (let i = 0; i < 600 && result !== 'rescued'; i += 1) {
    stepWorld(w, 0.016);
    result = stepInterceptor(w, ship, 0.016);
  }
  assert.equal(result, 'rescued');
  assert.equal(ship.rescued, 1);
  assert.equal(b.rescued, true);
  // tangential rescue kick: velocity mostly perpendicular to radius
  const rx = b.x - w.hole.x; const ry = b.y - w.hole.y;
  const d = Math.hypot(rx, ry);
  const radial = Math.abs((b.vx * rx + b.vy * ry) / d);
  const speed = Math.hypot(b.vx, b.vy);
  assert.ok(speed > 100, 'rescue kick has real speed');
  assert.ok(radial < speed * 0.45, 'kick is tangential, not into the hole');
  assert.ok(w.flashes.some((f) => f.color === INTERCEPTOR_GREEN), 'green intercept flash');
});

test('inactive interceptor does nothing; active patrols with no target', () => {
  const w = createWorld(800, 600);
  const ship = createInterceptor(800, 600);
  const x0 = ship.x;
  assert.equal(stepInterceptor(w, ship, 0.016), null);
  assert.equal(ship.x, x0, 'inactive ship holds position');
  ship.active = true;
  for (let i = 0; i < 120; i += 1) stepInterceptor(w, ship, 0.016);
  assert.ok(Math.hypot(ship.x - x0, ship.y - 96) > 10, 'patrol moves the Dart');
  assert.ok(ship.speed > 0);
});

test('warp intensity rises with interceptor speed', () => {
  const ship = createInterceptor(800, 600);
  assert.equal(warpIntensity(ship), 0.25);
  ship.active = true;
  ship.speed = INTERCEPTOR_MAX_SPEED;
  assert.equal(warpIntensity(ship), 1);
  ship.speed = INTERCEPTOR_MAX_SPEED / 2;
  const mid = warpIntensity(ship);
  assert.ok(mid > 0.5 && mid < 0.85);
});

test('view: Dart hull, warp streaks, trail, slab geometry', () => {
  assert.ok(/WARP_STREAK_COUNT/.test(sceneSrc), 'warp streak field present');
  assert.ok(/LineSegments/.test(sceneSrc), 'streaks are line segments');
  assert.ok(/warpIntensity\(sync\._ship\)/.test(sceneSrc), 'streaks follow interceptor speed');
  assert.ok(/ConeGeometry/.test(sceneSrc), 'dart fuselage present');
  assert.ok(/INTERCEPTOR_GREEN/.test(sceneSrc), 'interceptor green trim');
  assert.ok(/TRAIL_POINTS/.test(sceneSrc), 'light trail present');
  assert.ok(/slabGeo/.test(sceneSrc) && /BoxGeometry\(1\.7/.test(sceneSrc), 'data slabs are slabs');
  assert.ok(!/MeshBasicMaterial/.test(sceneSrc), 'still no flat unlit materials');
});

test('page: wraps worn, circle orbs only, interceptor wired', () => {
  for (const wrap of ['background', 'letter', 'orbs', 'panel']) {
    assert.ok(pageSrc.includes(`hitchhikers-guide-${wrap}.jpg`), `${wrap} wrap worn`);
  }
  assert.ok(/backgroundClip: 'text'/.test(pageSrc), 'title letters filled with letter wrap');
  assert.ok(/rounded-full/.test(pageSrc), 'circle orbs');
  assert.ok(!/rounded font-bold/.test(pageSrc), 'old rectangle buttons gone');
  assert.ok(/stepInterceptor/.test(pageSrc), 'interceptor stepped in frame loop');
  assert.ok(/Intercept/.test(pageSrc), 'Intercept orb present');
  assert.ok(/intercepted/.test(pageSrc), 'intercepted count shown');
});
