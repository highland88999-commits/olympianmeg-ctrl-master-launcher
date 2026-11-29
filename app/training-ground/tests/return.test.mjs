// Headless tests for lib/training-ground/return.js — the
// training ground's way home: the origin travels in ?from= and
// in sessionStorage, the return consumes it (single-use), and a
// missing origin falls back to Middle-earth, never a dead end.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const R = await import('../../../lib/training-ground/return.js');

const fakeStorage = () => {
  const store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = v; },
    removeItem: (k) => { delete store[k]; },
    _store: store,
  };
};

test('only internal paths are valid return routes', () => {
  assert.equal(R.isValidReturnRoute('/middle-earth'), true);
  assert.equal(R.isValidReturnRoute('/training-ground'), true);
  assert.equal(R.isValidReturnRoute('middle-earth'), false, 'no leading slash');
  assert.equal(R.isValidReturnRoute('//evil.example.com'), false, 'protocol-relative is not internal');
  assert.equal(R.isValidReturnRoute('https://olympusverse.com/'), false, 'absolute URLs are not internal');
  assert.equal(R.isValidReturnRoute(null), false);
  assert.equal(R.isValidReturnRoute(''), false);
});

test('the origin reads from ?from=, URL first', () => {
  assert.equal(R.trainingOriginFromSearch('?from=/middle-earth'), '/middle-earth');
  assert.equal(R.trainingOriginFromSearch('from=/middle-earth'), '/middle-earth');
  assert.equal(R.trainingOriginFromSearch('?from=https://evil.example.com'), null, 'external from is refused');
  assert.equal(R.trainingOriginFromSearch(''), null);
  assert.equal(R.trainingOriginFromSearch(null), null);
});

test('the origin is stored, read, and consumed single-use', () => {
  const storage = fakeStorage();
  assert.equal(R.storeTrainingOrigin('/middle-earth', storage), true);
  assert.equal(storage._store[R.TRAINING_GROUND_STORAGE_KEY], '/middle-earth');
  assert.equal(R.readStoredTrainingOrigin(storage), '/middle-earth');
  assert.equal(R.resolveTrainingOrigin('', storage), '/middle-earth', 'storage leg survives a stripped URL');
  assert.equal(R.resolveTrainingOrigin('?from=/middle-earth', storage), '/middle-earth', 'URL wins when both are there');
  assert.equal(R.clearTrainingOrigin(storage), true);
  assert.equal(R.readStoredTrainingOrigin(storage), null, 'consumed — a later visitor goes nowhere stale');
  assert.equal(R.storeTrainingOrigin('https://evil.example.com', storage), false, 'external origins are never stored');
});

test('the return goes home, or to Middle-earth when no origin survived', () => {
  assert.equal(R.returnRouteForTrainingOrigin('/middle-earth'), '/middle-earth');
  assert.equal(R.returnRouteForTrainingOrigin(null), '/middle-earth', 'the fallback is Middle-earth');
  assert.equal(R.returnRouteForTrainingOrigin('https://evil.example.com'), '/middle-earth');
  assert.equal(R.TRAINING_GROUND_FALLBACK_ROUTE, '/middle-earth');
  assert.equal(R.TRAINING_GROUND_RETURN_RADIUS, 2.2, 'the floor-drop return radius');
});

test('the destination carries the origin', () => {
  assert.equal(R.trainingDestination('/middle-earth'), '/training-ground?from=%2Fmiddle-earth');
  assert.equal(R.trainingDestination(null), '/training-ground');
});
