// tests/ships-pods.test.mjs — sleeping-pod claims (housing program,
// interiors/consoles round, Merlin Dec 8, 2026). Device-local, like
// the fleet: one pod per user per ship, no pod count decided (open
// decisions 9 and 10 stay Merlin's call).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PODS_STORAGE_KEY,
  emptyPods,
  sanitizePods,
  loadPods,
  claimPod,
  releasePod,
  hasPod,
} from '../lib/ships/pods.js';

test('empty store shape', () => {
  assert.deepEqual(emptyPods(), { v: 1, claims: [] });
  assert.equal(PODS_STORAGE_KEY, 'ships:pods:v1');
});

test('claim a pod aboard a ship, then it is held', () => {
  const { store, error } = claimPod(emptyPods(), 'placeus', 1000);
  assert.equal(error, undefined);
  assert.deepEqual(store, { v: 1, claims: [{ shipId: 'placeus', claimedAtMs: 1000 }] });
  assert.equal(hasPod(store, 'placeus'), true);
  assert.equal(hasPod(store, 'astraeus'), false);
});

test('one pod per ship: a second claim is refused', () => {
  const first = claimPod(emptyPods(), 'ixion', 1000).store;
  const second = claimPod(first, 'ixion', 2000);
  assert.equal(second.error, 'already-claimed');
  assert.equal(hasPod(first, 'ixion'), true);
});

test('claims aboard different ships are independent', () => {
  let store = claimPod(emptyPods(), 'astraeus', 1000).store;
  store = claimPod(store, 'placeus', 2000).store;
  assert.equal(hasPod(store, 'astraeus'), true);
  assert.equal(hasPod(store, 'placeus'), true);
});

test('unknown ship ids are refused', () => {
  assert.equal(claimPod(emptyPods(), 'nope').error, 'unknown-ship');
});

test('release frees the pod; releasing a free pod is a no-op', () => {
  const claimed = claimPod(emptyPods(), 'placeus', 1000).store;
  const released = releasePod(claimed, 'placeus').store;
  assert.deepEqual(released, { v: 1, claims: [] });
  assert.equal(hasPod(released, 'placeus'), false);
  assert.deepEqual(releasePod(released, 'placeus').store, { v: 1, claims: [] });
});

test('sanitize drops unknown ships and duplicate claims', () => {
  const clean = sanitizePods({
    v: 1,
    claims: [
      { shipId: 'placeus', claimedAtMs: 1000 },
      { shipId: 'placeus', claimedAtMs: 2000 },
      { shipId: 'nope', claimedAtMs: 3000 },
      null,
    ],
  });
  assert.deepEqual(clean, { v: 1, claims: [{ shipId: 'placeus', claimedAtMs: 1000 }] });
  assert.deepEqual(sanitizePods(null), { v: 1, claims: [] });
  assert.deepEqual(sanitizePods({ claims: 'junk' }), { v: 1, claims: [] });
});

test('loadPods is empty with no localStorage (node)', () => {
  assert.deepEqual(loadPods(), { v: 1, claims: [] });
});
