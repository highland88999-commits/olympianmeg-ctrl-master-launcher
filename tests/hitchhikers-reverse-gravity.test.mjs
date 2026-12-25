// Hitchhiker's Guide reverse gravity (Merlin, Dec 25 2026):
// the Reverse orb flips the hole from pull-in to push-out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  createWorld,
  spawnBody,
  stepWorld,
  toggleGravity,
  gravityReversed,
  mulberry32,
} from '../app/hitchhikers-guide/singularity.js';
import {
  createInterceptor,
  pickTarget,
  stepInterceptor,
} from '../app/hitchhikers-guide/interceptor.js';

const here = dirname(fileURLToPath(import.meta.url));
const appDir = join(here, '..', 'app', 'hitchhikers-guide');
const pageSrc = readFileSync(join(appDir, 'page.jsx'), 'utf8');
const sceneSrc = readFileSync(join(appDir, 'hole3d.js'), 'utf8');

function stillBody(w, dist) {
  const b = spawnBody(w, 0, mulberry32(7));
  b.x = w.hole.x + dist;
  b.y = w.hole.y;
  b.vx = 0;
  b.vy = 0;
  return b;
}
const distOf = (w, b) => Math.hypot(b.x - w.hole.x, b.y - w.hole.y);

test('gravity starts normal; toggle flips sign both ways', () => {
  const w = createWorld(800, 600);
  assert.equal(w.gravitySign, 1);
  assert.equal(gravityReversed(w), false);
  assert.equal(toggleGravity(w), -1);
  assert.equal(gravityReversed(w), true);
  assert.equal(toggleGravity(w), 1);
  assert.equal(gravityReversed(w), false);
});

test('normal gravity pulls in, reversed gravity pushes out', () => {
  const wIn = createWorld(800, 600);
  const bIn = stillBody(wIn, 200);
  for (let i = 0; i < 120; i += 1) stepWorld(wIn, 0.016);
  assert.ok(distOf(wIn, bIn) < 200, 'normal gravity did not pull inward');

  const wOut = createWorld(800, 600);
  toggleGravity(wOut);
  const bOut = stillBody(wOut, 200);
  for (let i = 0; i < 120; i += 1) stepWorld(wOut, 0.016);
  assert.ok(distOf(wOut, bOut) > 200, 'reversed gravity did not push outward');
  assert.ok(bOut.vx > 0, 'push is away from the hole');
});

test('reversed gravity consumes nothing — horizon bodies are flung out', () => {
  const w = createWorld(800, 600);
  toggleGravity(w);
  const b = stillBody(w, w.hole.r + 2); // inside the consume radius
  for (let i = 0; i < 180; i += 1) stepWorld(w, 0.016);
  assert.equal(w.consumed, 0, 'reversed hole consumed a body');
  assert.ok(w.bodies.includes(b), 'body was removed while reversed');
  assert.ok(distOf(w, b) > w.hole.r + 40, 'body was not ejected from the horizon');

  // restoring gravity makes the hole hungry again
  toggleGravity(w);
  const doomed = stillBody(w, w.hole.r + 2);
  stepWorld(w, 0.016);
  assert.equal(w.consumed, 1, 'restored gravity did not consume at the horizon');
  assert.ok(!w.bodies.includes(doomed));
});

test('interceptor stands down while gravity is reversed, resumes after', () => {
  const w = createWorld(800, 600);
  const b = stillBody(w, 120);
  const ship = createInterceptor(800, 600);
  ship.active = true;
  assert.equal(pickTarget(w), b, 'normal gravity: body in danger is targeted');

  toggleGravity(w);
  assert.equal(pickTarget(w), null, 'reversed gravity: nothing to intercept');
  ship.target = b;
  stepInterceptor(w, ship, 0.016);
  assert.equal(ship.target, null, 'lock dropped the moment gravity reversed');
  assert.equal(ship.rescued, 0, 'no rescue farmed while reversed');

  toggleGravity(w);
  assert.equal(pickTarget(w), b, 'restored gravity: targeting resumes');
});

test('page: Reverse circle orb wired to toggleGravity with status line', () => {
  assert.ok(/label="Reverse"/.test(pageSrc), 'Reverse orb present');
  assert.ok(/toggleGravity/.test(pageSrc), 'toggleGravity wired');
  assert.ok(/gravityReversed/.test(pageSrc), 'reversed state tracked');
  assert.ok(/Gravity reversed/.test(pageSrc), 'reversed status shown');
  assert.ok(/Gravity normal/.test(pageSrc), 'normal status shown');
  assert.ok(/aria-pressed/.test(pageSrc), 'orb pressed state exposed');
});

test('view: disk, flow and streaks run backwards while reversed', () => {
  assert.ok(/_gravitySign/.test(sceneSrc), 'scene tracks gravity sign');
  assert.ok(/gravitySign \* p\.w/.test(sceneSrc), 'accretion flow reverses');
  assert.ok(/gravitySign \* dt \* 0\.12/.test(sceneSrc), 'disk spin reverses');
  assert.ok(/gravitySign \* s\.speed/.test(sceneSrc), 'warp streaks reverse');
  assert.ok(/0xb388ff/.test(sceneSrc), 'violet reversed glow');
});
