// tests/target-lock.test.mjs — universal target lock (Merlin,
// Dec 23 2026: "Can you add target targeting or target
// locking?"). Pure law + wiring pins + HUD no-overlap.
// Run: node --test tests/target-lock.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LOCK_ACQUIRE_RANGE_M, LOCK_BREAK_RANGE_M, LOCK_ORB,
  normalizeCandidate, scoreCandidates, acquireTarget,
  lockOrbTap, validateLock, lockLook, dampLockLook,
  lockLeadPoint, projectLockMarker, targetLockStamp,
  registerTargetProvider, targetFrameFor, setCurrentLock,
  getCurrentLock,
} from '../lib/combat/target-lock.js';
import { HUD_RIGHT, hudRects, rectsOverlap } from '../lib/world/hud-layout.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
// Player at origin looking -Z (cameraYaw 0 = forward -Z).
const frame = { player: { x: 0, y: 0, z: 0 }, eye: { x: 0, y: 1.6, z: 0 }, cameraYaw: 0, cameraPitch: 0 };
const ahead = { id: 'a', name: 'Ahead', pos: [0, 0, -20], hp: 100 };
const nearSide = { id: 'b', name: 'Near side', pos: [6, 0, -6], hp: 100 };
const behind = { id: 'c', name: 'Behind', pos: [0, 0, 10], hp: 100 };
const far = { id: 'd', name: 'Far', pos: [0, 0, -(LOCK_ACQUIRE_RANGE_M + 5)], hp: 100 };
const dead = { id: 'e', name: 'Dead', pos: [0, 0, -10], hp: 0 };
const friendly = { id: 'f', name: 'Friend', pos: [0, 0, -8], hp: 100, friendly: true };

test('acquire: looked-at target wins over nearer side target', () => {
  const best = acquireTarget(frame, [nearSide, ahead]);
  assert.equal(best.candidate.id, 'a');
  assert.ok(Math.abs(best.distanceM - 20) < 1);
});

test('acquire refuses behind, out of range, dead, friendly', () => {
  assert.equal(acquireTarget(frame, [behind]), null);
  assert.equal(acquireTarget(frame, [far]), null);
  assert.equal(acquireTarget(frame, [dead]), null);
  assert.equal(acquireTarget(frame, [friendly]), null);
  // Explicitly lockable neutral (sentinel) locks, named invulnerable.
  const sentinel = { id: 's', name: 'Sentinel (invulnerable)', pos: [0, 0, -15], lockable: true, invulnerable: true };
  const got = acquireTarget(frame, [sentinel]);
  assert.equal(got.candidate.id, 's');
  assert.equal(got.candidate.invulnerable, true);
});

test('orb tap: acquire -> cycle -> release past the last', () => {
  let r = lockOrbTap({ targetId: null, seenIds: [] }, frame, [ahead, nearSide]);
  assert.equal(r.action, 'acquire');
  assert.equal(r.targetId, 'a');
  r = lockOrbTap({ targetId: r.targetId, seenIds: r.seenIds }, frame, [ahead, nearSide]);
  assert.equal(r.action, 'cycle');
  assert.equal(r.targetId, 'b');
  r = lockOrbTap({ targetId: r.targetId, seenIds: r.seenIds }, frame, [ahead, nearSide]);
  assert.equal(r.action, 'release');
  assert.equal(r.targetId, null);
  // Nothing lockable: honest none.
  assert.equal(lockOrbTap({ targetId: null, seenIds: [] }, frame, [behind]).action, 'none');
});

test('held lock: holds behind camera + past acquire range, drops dead/gone/break-range', () => {
  // Circled behind: still held (cone waived for held locks).
  assert.equal(validateLock('c', frame, [behind]).held, true);
  // Between acquire and break range: held (hysteresis).
  const edge = { id: 'g', pos: [0, 0, -(LOCK_ACQUIRE_RANGE_M + 5)], hp: 10 };
  assert.equal(validateLock('g', frame, [edge]).held, true);
  const gone = { id: 'g', pos: [0, 0, -(LOCK_BREAK_RANGE_M + 5)], hp: 10 };
  assert.equal(validateLock('g', frame, [gone]).reason, 'range');
  assert.equal(validateLock('e', frame, [dead]).reason, 'dead');
  assert.equal(validateLock('zz', frame, [ahead]).reason, 'gone');
});

test('lock look: yaw/pitch to aim point, capped shortest-arc ease', () => {
  const look = lockLook(frame.eye, { x: 0, y: 1.6, z: -20 });
  assert.ok(Math.abs(look.yaw) < 0.001 && Math.abs(look.pitch) < 0.001);
  const right = lockLook(frame.eye, { x: 20, y: 1.6, z: 0 });
  assert.ok(Math.abs(right.yaw - (-Math.PI / 2)) < 0.001, 'target right = yaw -90deg');
  // Ease never exceeds the cap in one frame, takes short arc.
  const eased = dampLockLook({ yaw: 3.0, pitch: 0 }, { yaw: -3.0, pitch: 0.5 }, 0.016);
  assert.ok(Math.abs(eased.yaw - 3.0) < 0.06, 'short arc across the wrap');
  assert.ok(eased.pitch > 0 && eased.pitch < 0.06);
});

test('lead point + stamp carry id/aim/direction for the host strike', () => {
  const moving = { id: 'm', name: 'Runner', pos: [0, 0, -40], vel: [10, 0, 0], hp: 50 };
  const lead = lockLeadPoint(frame.eye, moving, 40);
  assert.ok(lead.x > 9 && lead.x < 11, `lead ~10m at 40m/40mps, got ${lead.x}`);
  const scored = acquireTarget(frame, [moving]);
  const stamp = targetLockStamp(frame, scored, { projectileSpeedMps: 40 });
  assert.equal(stamp.id, 'm');
  assert.ok(stamp.aimDirection.x > 0.2, 'aim leads the runner');
  assert.ok(Math.abs(Math.hypot(stamp.aimDirection.x, stamp.aimDirection.y, stamp.aimDirection.z) - 1) < 0.001);
});

test('marker projection: centre ahead, hides behind', () => {
  const c = normalizeCandidate(ahead);
  const m = projectLockMarker(frame, c, { fovDeg: 62, aspect: 0.5 });
  assert.equal(m.visible, true);
  assert.ok(Math.abs(m.x - 0.5) < 0.02);
  const b = projectLockMarker(frame, normalizeCandidate(behind), { fovDeg: 62, aspect: 0.5 });
  assert.equal(b.visible, false);
  assert.equal(b.behind, true);
});

test('provider registry + current lock round-trip, broken provider safe', () => {
  const off = registerTargetProvider('test-realm', () => ({ ...frame, candidates: [ahead] }));
  assert.equal(targetFrameFor('test-realm').candidates.length, 1);
  setCurrentLock('test-realm', { id: 'a', name: 'Ahead' });
  assert.equal(getCurrentLock('test-realm').id, 'a');
  setCurrentLock('test-realm', null);
  assert.equal(getCurrentLock('test-realm'), null);
  off();
  assert.equal(targetFrameFor('test-realm'), null);
  registerTargetProvider('broken', () => { throw new Error('boom'); });
  assert.equal(targetFrameFor('broken'), null);
});

test('LOCK orb slot overlaps nothing at phone sizes', () => {
  assert.deepEqual({ ...HUD_RIGHT.lock }, { ...LOCK_ORB });
  for (const [w, h] of [[390, 844], [390, 660], [360, 640]]) {
    const r = hudRects(w, h);
    for (const [name, rect] of Object.entries(r)) {
      if (name === 'lock') continue;
      assert.ok(!rectsOverlap(r.lock, rect), `lock overlaps ${name} at ${w}x${h}`);
    }
  }
});

test('wiring: orb in universal set, hook state machine, Skyscraper host + camera lean', () => {
  const hud = read('components/combat/AttackOrbCombat.jsx');
  assert.ok(hud.includes('target-lock-bracket'), 'bracket marker');
  assert.ok(hud.includes('onLockTap') && hud.includes('HUD_RIGHT.lock'), 'LOCK orb');
  assert.ok(hud.includes("'NO TARGET'"), 'honest miss label');
  const hook = read('components/combat/useCombatMode.js');
  assert.ok(hook.includes('lockOrbTap') && hook.includes('validateLock'), 'state machine in hook');
  assert.ok(hook.includes('fireProfile.targetLock'), 'FIRE stamps the lock');
  assert.ok(hook.includes("e.code === 'KeyT'"), 'desktop T parity');
  assert.ok(hook.includes('emitLock'), 'lock events + registry');
  const page = read('app/skyscraper/page.jsx');
  assert.ok(page.includes('registerTargetProvider'), 'Skyscraper registers provider');
  assert.ok(page.includes('profile.targetLock'), 'locked strike wins the pick');
  const engine = read('app/skyscraper/components/NexusEngine.jsx');
  assert.ok(engine.includes('dampLockLook'), 'camera leans to lock');
  assert.ok(engine.includes("getCurrentLock('skyscraper')"), 'engine reads current lock');
  assert.ok(engine.includes("'locked'"), 'character faces lock (strafe law)');
});
