// Grapple host adoption (Merlin Dec 21 2026): the reusable
// scene-side host carries Earth 2's law — 200 m exact, hook
// flight, kinetic pull, dual tethers, release, perch — into
// every realm that adopts it. Pure core + binder bridge events.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGrappleHostState, grappleHostFire, grappleHostStep,
  grappleHostRelease, grappleHostOrbState, grappleHostRopes,
  createGrappleHost,
} from '../lib/world/grapple-host.js';

const EYE = { x: 0, y: 1.7, z: 0 };
function runUntil(state, walker, pred, seconds = 12) {
  const events = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    const res = grappleHostStep(state, walker, 1 / 60, { now: t * 1000 });
    events.push(...res.events);
    if (pred(state, walker, events)) return events;
  }
  return events;
}

test('exactly 200 m catches, past 200 m refuses with distance', () => {
  const s = createGrappleHostState();
  const far = grappleHostFire(s, { origin: EYE, target: { x: 0, y: 1.7, z: -200.01 }, now: 0 });
  assert.equal(far.action, 'too-far');
  assert.ok(Math.abs(far.distM - 200.01) < 1e-9);
  assert.equal(s.hook, null);
  const ok = grappleHostFire(s, { origin: EYE, target: { x: 0, y: 1.7, z: -200 }, now: 0 });
  assert.equal(ok.action, 'thrown');
  assert.ok(s.hook);
  const none = grappleHostFire(createGrappleHostState(), { origin: EYE, target: null, now: 0 });
  assert.equal(none.action, 'nothing');
});

test('hook flies, attaches, kinetic pull lands the walker at the anchor', () => {
  const s = createGrappleHostState();
  const walker = { x: 0, y: 0, z: 0 };
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -40 }, now: 0 });
  const events = runUntil(s, walker, (st) => !st.hook && !st.pulling);
  assert.deepEqual(events, ['attached', 'arrived']);
  assert.ok(Math.hypot(walker.x - 0, walker.z + 40) <= 0.61);
  assert.equal(walker.y, 0);
  assert.equal(grappleHostOrbState(s, 99999).pulling, false);
});

test('high anchor: walker rises and perches on top, walks off to drop', () => {
  const s = createGrappleHostState();
  const walker = { x: 0, y: 0, z: 0 };
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 12, z: -20 }, now: 0 });
  runUntil(s, walker, (st) => !st.hook && !st.pulling);
  assert.ok(walker.y > 11, `perched at ${walker.y}`);
  // Still near: perch holds against the host ground snap.
  walker.y = 0;
  grappleHostStep(s, walker, 1 / 60, {});
  assert.ok(walker.y > 11);
  // Walked >6 m away: perch releases to host ground.
  walker.z = -40; walker.y = 0;
  grappleHostStep(s, walker, 1 / 60, {});
  assert.equal(s.standY, null);
  assert.equal(walker.y, 0);
});

test('dual tethers: throw mid-pull fires alt, catch transfers pull', () => {
  const s = createGrappleHostState();
  const walker = { x: 0, y: 0, z: 0 };
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -60 }, now: 0 });
  runUntil(s, walker, (st) => st.pulling);
  const eye2 = { x: walker.x, y: 1.7, z: walker.z };
  const alt = grappleHostFire(s, { origin: eye2, target: { x: 30, y: 0, z: walker.z - 30 }, now: 1000 });
  assert.equal(alt.action, 'alt-thrown');
  assert.equal(grappleHostOrbState(s, 1000).altFlying, true);
  const events = runUntil(s, walker, (st, w, ev) => ev.includes('alt-attached'));
  assert.ok(events.includes('alt-attached'));
  assert.equal(s.anchor.x, 30);
  assert.equal(s.pulling, true);
});

test('throw while alt flies, and release, cut both loose', () => {
  const s = createGrappleHostState();
  const walker = { x: 0, y: 0, z: 0 };
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -60 }, now: 0 });
  runUntil(s, walker, (st) => st.pulling);
  grappleHostFire(s, { origin: EYE, target: { x: 10, y: 0, z: -60 }, now: 500 });
  const cut = grappleHostFire(s, { origin: EYE, target: { x: 10, y: 0, z: -60 }, now: 600 });
  assert.equal(cut.action, 'release');
  assert.equal(s.pulling, false);
  assert.equal(s.alt, null);
  assert.equal(grappleHostRelease(s), false); // already loose
});

test('cooldown: 3 s reel-in between throws', () => {
  const s = createGrappleHostState();
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -10 }, now: 0 });
  grappleHostRelease(s, 100);
  assert.equal(
    grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -10 }, now: 1000 }).action,
    'cooldown',
  );
  assert.equal(
    grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -10 }, now: 3001 }).action,
    'thrown',
  );
});

test('unitScale: 200 m stays 200 m in a giant-unit scene', () => {
  const s = createGrappleHostState({ unitScale: 25 }); // Hamunaptra eye 50
  const eye = { x: 0, y: 50, z: 1000 };
  const far = grappleHostFire(s, { origin: eye, target: { x: 0, y: 50, z: 1000 - 5001 }, now: 0 });
  assert.equal(far.action, 'too-far');
  const ok = grappleHostFire(s, { origin: eye, target: { x: 0, y: 0, z: 0 }, now: 0 });
  assert.equal(ok.action, 'thrown'); // 1000 units = 40 m
  const walker = { x: 0, y: 0, z: 1000 };
  const events = runUntil(s, walker, (st) => !st.hook && !st.pulling);
  assert.deepEqual(events, ['attached', 'arrived']);
  assert.ok(Math.abs(walker.z) <= 0.61 * 25);
});

test('ropes: main while flying/pulling, alt while alt flies, linger after land', () => {
  const s = createGrappleHostState();
  const walker = { x: 0, y: 0, z: 0 };
  grappleHostFire(s, { origin: EYE, target: { x: 0, y: 0, z: -20 }, now: 0 });
  let ropes = grappleHostRopes(s, walker, 1.7, 0);
  assert.ok(ropes.main && !ropes.alt);
  runUntil(s, walker, (st) => !st.hook && !st.pulling);
  ropes = grappleHostRopes(s, walker, 1.7, performance.now());
  assert.ok(ropes.main); // 1 s linger (ropeUntil set from step now)
});

test('binder: bridge events filtered by world, orb state reported', () => {
  const listeners = {};
  const dispatched = [];
  const target = {
    addEventListener: (t, fn) => { listeners[t] = fn; },
    removeEventListener: (t) => { delete listeners[t]; },
    dispatchEvent: (e) => { dispatched.push(e); return true; },
  };
  globalThis.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init.detail; } };
  const walker = { x: 0, y: 0, z: 0 };
  const notices = [];
  const host = createGrappleHost({
    world: 'paris',
    eventTarget: target,
    getWalker: () => ({ ...walker }),
    setWalker: (w) => { walker.x = w.x; walker.y = w.y; walker.z = w.z; },
    pickTarget: () => ({ point: { x: 0, y: 0, z: -30 } }),
    onNotice: (m) => notices.push(m),
    nowFn: () => 0,
  });
  // Another world's fire is ignored.
  listeners['olympus:grapple-fire']({ detail: { world: 'nyc', clientX: 0, clientY: 0 } });
  assert.equal(host.state.hook, null);
  listeners['olympus:grapple-arm']({ detail: { world: 'paris' } });
  listeners['olympus:grapple-fire']({ detail: { world: 'paris', clientX: 10, clientY: 10 } });
  assert.ok(host.state.hook);
  const reports = dispatched.filter((e) => e.type === 'olympus:grapple-state');
  assert.ok(reports.length >= 1);
  assert.equal(reports[reports.length - 1].detail.world, 'paris');
  assert.equal(reports[reports.length - 1].detail.state.flying, true);
  // Step to attach + pull; ownsWalker while pulling.
  let owned = false;
  for (let i = 0; i < 600 && walker.z > -29; i += 1) owned = host.step(1 / 60) || owned;
  assert.equal(owned, true);
  assert.ok(walker.z <= -29);
  assert.ok(notices.some((n) => n.includes('attached')));
  host.dispose();
  assert.equal(listeners['olympus:grapple-fire'], undefined);
});

test('binder: canUse refusal notices and reports idle, never throws', () => {
  const listeners = {};
  const target = {
    addEventListener: (t, fn) => { listeners[t] = fn; },
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  const notices = [];
  const host = createGrappleHost({
    world: 'paris', eventTarget: target,
    getWalker: () => ({ x: 0, y: 0, z: 0 }), setWalker: () => {},
    pickTarget: () => ({ point: { x: 0, y: 0, z: -10 } }),
    canUse: () => '🪝 Not while riding.',
    onNotice: (m) => notices.push(m),
  });
  listeners['olympus:grapple-fire']({ detail: { world: 'paris', clientX: 0, clientY: 0 } });
  assert.equal(host.state.hook, null);
  assert.deepEqual(notices, ['🪝 Not while riding.']);
  host.dispose();
});
