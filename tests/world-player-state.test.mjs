// Shared player-state persistence core: the pure record
// (lib/world/player-state.js) — sanitize, merge, cap, base
// target, round-trip — plus source pins for the browser store
// and overlay contract.
// Run: node --test tests/world-player-state.test.mjs (repo root).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  COORD_LIMIT,
  MAX_WORLDS,
  PLAYER_STATE_VERSION,
  basePoseFor,
  capWorlds,
  emptyPlayerState,
  getWorldEntry,
  isValidWorldKey,
  mergePlayerStates,
  parsePlayerState,
  posesClose,
  returnToBaseTarget,
  sanitizeExtra,
  sanitizePlayerState,
  sanitizePose,
  sanitizeWorldEntry,
  upsertWorldState,
  wrapYaw,
} from '../lib/world/player-state.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

const POSE = { x: 10, y: 2, z: -5, yaw: 0.5, pitch: -0.25 };
const BASE = { x: 0, y: 1, z: 0, yaw: 0, pitch: 0 };

test('empty record shape is {v:1, worlds:{}}', () => {
  assert.deepEqual(emptyPlayerState(), { v: 1, worlds: {} });
  assert.equal(PLAYER_STATE_VERSION, 1);
});

test('round-trip: upsert -> JSON -> parse is identity', () => {
  let record = emptyPlayerState();
  record = upsertWorldState(record, 'zombies', POSE, {
    base: BASE, extra: { wave: 3 }, updatedAt: 1000,
  });
  record = upsertWorldState(record, 'mars-2', { x: 1, y: 2, z: 3 }, {
    updatedAt: 2000,
  });
  const revived = parsePlayerState(JSON.stringify(record));
  assert.deepEqual(revived, record);
  assert.deepEqual(getWorldEntry(record, 'zombies'), {
    ...POSE, base: BASE, updatedAt: 1000, extra: { wave: 3 },
  });
  // Missing yaw/pitch default to 0; no base/extra invented.
  assert.deepEqual(getWorldEntry(record, 'mars-2'), {
    x: 1, y: 2, z: 3, yaw: 0, pitch: 0, base: null, updatedAt: 2000,
  });
});

test('upsert never mutates its input', () => {
  const before = upsertWorldState(emptyPlayerState(), 'zombies', POSE, { updatedAt: 1 });
  const snapshot = JSON.stringify(before);
  upsertWorldState(before, 'zombies', BASE, { updatedAt: 2 });
  assert.equal(JSON.stringify(before), snapshot);
});

test('sanitize: junk records become an empty record, never throw', () => {
  for (const junk of [null, undefined, 42, 'nope', [], { worlds: [] }, { v: 1 }]) {
    assert.deepEqual(sanitizePlayerState(junk), { v: 1, worlds: {} });
  }
  assert.deepEqual(parsePlayerState('{not json'), { v: 1, worlds: {} });
  assert.deepEqual(parsePlayerState(''), { v: 1, worlds: {} });
  assert.deepEqual(parsePlayerState(null), { v: 1, worlds: {} });
});

test('sanitize: non-finite coordinates drop the entry', () => {
  const record = sanitizePlayerState({
    v: 1,
    worlds: {
      good: { ...POSE, base: null, updatedAt: 5 },
      nan: { x: NaN, y: 0, z: 0, updatedAt: 6 },
      inf: { x: 0, y: Infinity, z: 0, updatedAt: 7 },
      str: { x: '10', y: 0, z: 0, updatedAt: 8 },
      missing: { x: 0, y: 0, updatedAt: 9 },
    },
  });
  assert.deepEqual(Object.keys(record.worlds), ['good']);
  assert.equal(sanitizePose({ x: 0, y: 0 }), null);
  assert.equal(sanitizeWorldEntry(null), null);
});

test('sanitize: coordinates clamp, yaw wraps, pitch clamps', () => {
  const pose = sanitizePose({
    x: COORD_LIMIT * 10, y: -COORD_LIMIT * 10, z: 3,
    yaw: Math.PI * 3, pitch: Math.PI,
  });
  assert.equal(pose.x, COORD_LIMIT);
  assert.equal(pose.y, -COORD_LIMIT);
  assert.equal(pose.yaw, -Math.PI); // 3PI wraps to -PI
  assert.equal(pose.pitch, Math.PI / 2);
  assert.equal(wrapYaw(Math.PI), -Math.PI);
  assert.equal(wrapYaw(-Math.PI), -Math.PI);
  assert.equal(wrapYaw(0), 0);
  assert.equal(wrapYaw(NaN), 0);
  // Bad angles default to 0 rather than dropping the pose.
  assert.deepEqual(
    sanitizePose({ x: 1, y: 2, z: 3, yaw: 'x', pitch: Infinity }),
    { x: 1, y: 2, z: 3, yaw: 0, pitch: 0 },
  );
});

test('world keys are whitelisted slugs', () => {
  for (const ok of ['zombies', 'mars-2', 'earth_2', 'a', '9lives']) {
    assert.equal(isValidWorldKey(ok), true, ok);
  }
  for (const bad of ['', 'Mars', 'mars 2', 'mars/2', '-mars', '_mars',
    'mars.2', 'a'.repeat(65), null, 7, '__proto__']) {
    assert.equal(isValidWorldKey(bad), false, String(bad));
  }
  const record = sanitizePlayerState({
    v: 1,
    worlds: {
      'Bad Key': { ...POSE, updatedAt: 1 },
      zombies: { ...POSE, updatedAt: 1 },
    },
  });
  assert.deepEqual(Object.keys(record.worlds), ['zombies']);
  // Invalid key upsert is a no-op.
  assert.deepEqual(
    upsertWorldState(emptyPlayerState(), 'Bad Key', POSE),
    emptyPlayerState(),
  );
});

test('sanitize: bad base/updatedAt degrade, pose survives', () => {
  const entry = sanitizeWorldEntry({
    ...POSE, base: { x: NaN, y: 0, z: 0 }, updatedAt: 'soon',
  });
  assert.equal(entry.base, null);
  assert.equal(entry.updatedAt, 0);
  assert.equal(sanitizeWorldEntry({ ...POSE, updatedAt: -5 }).updatedAt, 0);
  assert.ok(sanitizeWorldEntry({ ...POSE, updatedAt: 1e20 }).updatedAt <= 4102444800000);
});

test('extra: plain JSON only, size-capped, prototype-safe', () => {
  assert.deepEqual(sanitizeExtra({ wave: 3, tags: ['a', 1, null] }),
    { wave: 3, tags: ['a', 1, null] });
  assert.equal(sanitizeExtra(null), undefined);
  assert.equal(sanitizeExtra([1, 2]), undefined);
  assert.equal(sanitizeExtra({}), undefined);
  assert.equal(sanitizeExtra({ fn: () => 1 }), undefined);
  assert.deepEqual(sanitizeExtra({ n: NaN, ok: 1 }), { ok: 1 });
  const polluted = JSON.parse('{"__proto__":{"x":1},"ok":2}');
  assert.deepEqual(sanitizeExtra(polluted), { ok: 2 });
  assert.equal({}.x, undefined);
  // Long strings truncate; an extra still over the serialized cap drops.
  assert.equal(sanitizeExtra({ blob: 'x'.repeat(5000) }).blob.length, 512);
  const fat = Object.fromEntries(
    Array.from({ length: 64 }, (_, i) => [`k${i}`, 'x'.repeat(100)]),
  );
  assert.equal(sanitizeExtra(fat), undefined);
});

test('merge: newest entry per world wins, ties go to the later record', () => {
  const local = upsertWorldState(emptyPlayerState(), 'zombies', POSE, { updatedAt: 100 });
  const account = upsertWorldState(emptyPlayerState(), 'zombies', BASE, { updatedAt: 200 });
  assert.deepEqual(getWorldEntry(mergePlayerStates(local, account), 'zombies').x, BASE.x);
  assert.deepEqual(getWorldEntry(mergePlayerStates(account, local), 'zombies').x, BASE.x);

  const tieA = upsertWorldState(emptyPlayerState(), 'zombies', POSE, { updatedAt: 100 });
  const tieB = upsertWorldState(emptyPlayerState(), 'zombies', BASE, { updatedAt: 100 });
  assert.equal(getWorldEntry(mergePlayerStates(tieA, tieB), 'zombies').x, BASE.x);
  assert.equal(getWorldEntry(mergePlayerStates(tieB, tieA), 'zombies').x, POSE.x);

  // Worlds only present on one side survive the merge.
  const other = upsertWorldState(emptyPlayerState(), 'mars-2', POSE, { updatedAt: 1 });
  const merged = mergePlayerStates(local, other);
  assert.deepEqual(Object.keys(merged.worlds).sort(), ['mars-2', 'zombies']);
  assert.deepEqual(mergePlayerStates(), emptyPlayerState());
  assert.deepEqual(mergePlayerStates(null, 'junk'), emptyPlayerState());
});

test('upsert: stale write never clobbers newer unless forced', () => {
  const record = upsertWorldState(emptyPlayerState(), 'zombies', POSE, { updatedAt: 500 });
  const stale = upsertWorldState(record, 'zombies', BASE, { updatedAt: 100 });
  assert.equal(getWorldEntry(stale, 'zombies').x, POSE.x);
  const forced = upsertWorldState(record, 'zombies', BASE, { updatedAt: 100, force: true });
  assert.equal(getWorldEntry(forced, 'zombies').x, BASE.x);
});

test('upsert: base/extra preserve, replace, and clear', () => {
  let record = upsertWorldState(emptyPlayerState(), 'zombies', POSE, {
    base: BASE, extra: { wave: 1 }, updatedAt: 1,
  });
  record = upsertWorldState(record, 'zombies', BASE, { updatedAt: 2 });
  assert.deepEqual(getWorldEntry(record, 'zombies').base, BASE);
  assert.deepEqual(getWorldEntry(record, 'zombies').extra, { wave: 1 });
  record = upsertWorldState(record, 'zombies', BASE, {
    base: POSE, extra: { wave: 2 }, updatedAt: 3,
  });
  assert.deepEqual(getWorldEntry(record, 'zombies').base, POSE);
  assert.deepEqual(getWorldEntry(record, 'zombies').extra, { wave: 2 });
  record = upsertWorldState(record, 'zombies', BASE, {
    base: null, extra: null, updatedAt: 4,
  });
  assert.equal(getWorldEntry(record, 'zombies').base, null);
  assert.equal('extra' in getWorldEntry(record, 'zombies'), false);
});

test('cap: newest MAX_WORLDS kept, oldest dropped', () => {
  assert.equal(MAX_WORLDS, 160);
  let record = emptyPlayerState();
  for (let i = 0; i < MAX_WORLDS + 40; i += 1) {
    record = upsertWorldState(record, `world-${i}`, POSE, { updatedAt: i });
  }
  const keys = Object.keys(record.worlds);
  assert.equal(keys.length, MAX_WORLDS);
  assert.equal(keys.includes('world-0'), false);
  assert.equal(keys.includes(`world-${MAX_WORLDS + 39}`), true);
  // Newest first.
  assert.equal(keys[0], `world-${MAX_WORLDS + 39}`);

  const capped = capWorlds({
    a: { updatedAt: 1 }, b: { updatedAt: 3 }, c: { updatedAt: 2 },
  }, 2);
  assert.deepEqual(Object.keys(capped), ['b', 'c']);
});

test('base target: stored base, then fallback, then null', () => {
  const record = upsertWorldState(emptyPlayerState(), 'zombies', POSE, {
    base: BASE, updatedAt: 1,
  });
  assert.deepEqual(returnToBaseTarget(record, 'zombies'), BASE);
  assert.deepEqual(returnToBaseTarget(record, 'zombies', POSE), BASE);
  assert.deepEqual(returnToBaseTarget(record, 'mars-2', POSE), POSE);
  assert.equal(returnToBaseTarget(record, 'mars-2'), null);
  assert.equal(returnToBaseTarget(null, 'zombies'), null);
  assert.deepEqual(basePoseFor(getWorldEntry(record, 'zombies')), BASE);
  assert.deepEqual(basePoseFor(null, BASE), BASE);
  assert.equal(basePoseFor(null), null);
  // The returned pose is a copy, not the stored object.
  const target = returnToBaseTarget(record, 'zombies');
  target.x = 999;
  assert.equal(returnToBaseTarget(record, 'zombies').x, BASE.x);
});

test('posesClose is wrap-aware on yaw', () => {
  assert.equal(posesClose(POSE, { ...POSE }), true);
  assert.equal(posesClose(POSE, { ...POSE, x: POSE.x + 1 }), false);
  assert.equal(
    posesClose({ ...POSE, yaw: Math.PI }, { ...POSE, yaw: -Math.PI }),
    true,
  );
  assert.equal(posesClose(null, POSE), false);
});

test('client store contract: keys, route, debounce, hide flush', () => {
  const src = read('../lib/world/player-state-client.js');
  assert.match(src, /olympus:world-state:v1/);
  assert.match(src, /WORLD_STATE_UI_STATE_KEY = 'world_state'/);
  assert.match(src, /\/api\/ui-state/);
  assert.match(src, /visibilitychange/);
  assert.match(src, /pagehide/);
  assert.match(src, /keepalive/);
  assert.match(src, /export function registerWorldAdapter/);
  assert.match(src, /export function returnToBase/);
  assert.match(src, /ACCOUNT_RESTORE_WINDOW_MS = 10000/);
  assert.match(src, /WORLD_STATE_SAVE_INTERVAL_MS = 5000/);
  // No React in the client store.
  assert.doesNotMatch(src, /from 'react'/);
});

test('overlay contract: BASE orb, left-middle, adapter-gated', () => {
  const src = read('../components/world/WorldPersistence.jsx');
  assert.match(src, /usePathname/);
  assert.match(src, /canvasCoversViewport/);
  assert.match(src, /fn="home"/);
  assert.match(src, />BASE</);
  assert.match(src, /left: 14/);
  assert.match(src, /top: '50%'/);
  assert.match(src, /translateY\(-50%\)/);
  assert.match(src, /zIndex: 40/);
  assert.match(src, /pointerEvents: 'auto'/);
  assert.match(src, /export function useWorldPersistence/);
  assert.match(src, /export default function WorldPersistence/);
});
