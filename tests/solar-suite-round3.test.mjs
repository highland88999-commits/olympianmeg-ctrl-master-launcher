// tests/solar-suite-round3.test.mjs
// Solar Suite Round 3: server storage + linking (plan §9, §13).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createSystem, findFreeSpace, isInsideSystemBoundary,
  systemSharePath, parseSystemLink, parseSharePath,
} from '../lib/solar/systems.js';
import {
  sanitizeSystemDefinition, definitionFits, systemToRow, rowToSystem,
  mergeSystems, systemsNeedingPush, boundaryEntry, travelPlan,
  isTableMissingError, MAX_TRAVEL_MS, MIN_TRAVEL_MS,
} from '../lib/solar/sync.js';

function born(x = 2000, extra = {}) {
  const { system, error } = createSystem({
    position: { x, y: 10, z: -501 },
    starType: 'yellow',
    baseInterior: 'observatory',
    ringCount: 3,
    planets: [{ archetypeId: 'terran', source: 'prebuilt', radius: 10 }],
    systems: [],
    ownerId: 'owner-1',
  });
  assert.equal(error, undefined);
  return { ...system, ...extra };
}

test('share link carries id + coordinates and parses back', () => {
  const system = born();
  const path = systemSharePath(system);
  assert.match(path, /^\/systems\//);
  const link = parseSystemLink(path);
  assert.equal(link.systemId, system.id);
  assert.deepEqual(link.coordinates, { x: 2000, y: 10, z: -501 });
  assert.deepEqual(parseSharePath(path), { x: 2000, y: 10, z: -501 });
});

test('legacy coordinates-only link still parses, id derived', () => {
  const link = parseSystemLink('/2000,10,-501');
  assert.equal(link.systemId, 'sys-2000,10,-501');
  assert.deepEqual(link.coordinates, { x: 2000, y: 10, z: -501 });
  assert.equal(parseSystemLink('/not-a-system'), null);
  assert.equal(parseSystemLink(''), null);
  assert.equal(parseSystemLink(null), null);
});

test('row mapping round-trips a system definition', () => {
  const system = born(3000, { updatedAtMs: 1700000000000 });
  const row = systemToRow(system, 'owner-1');
  assert.equal(row.id, system.id);
  assert.equal(row.owner_id, 'owner-1');
  assert.equal(row.coord_x, 3000);
  assert.ok(row.boundary_radius > 0);
  const back = rowToSystem(row);
  assert.equal(back.id, system.id);
  assert.equal(back.ownerId, 'owner-1');
  assert.deepEqual(back.coordinates, system.coordinates);
  assert.equal(back.planets.length, 1);
  assert.equal(rowToSystem(null), null);
  assert.equal(rowToSystem({ definition: { junk: true } }), null);
});

test('sanitize rejects junk and stamps updatedAtMs', () => {
  assert.equal(sanitizeSystemDefinition(null), null);
  assert.equal(sanitizeSystemDefinition({ id: 'x' }), null);
  const clean = sanitizeSystemDefinition(born(4000), 123456);
  assert.equal(clean.updatedAtMs, clean.createdAtMs);
  assert.equal(definitionFits(clean), true);
  assert.equal(definitionFits({ blob: 'x'.repeat(300000) }), false);
});

test('merge is a lossless union, newest wins', () => {
  const a = born(2000, { updatedAtMs: 100 });
  const aNewer = { ...a, updatedAtMs: 200, ringCount: 5 };
  const b = born(6000, { updatedAtMs: 100 });
  const merged = mergeSystems([a, b], [aNewer]);
  assert.equal(merged.length, 2);
  assert.equal(merged.find((s) => s.id === a.id).ringCount, 5);
  assert.ok(merged.find((s) => s.id === b.id));
  assert.deepEqual(mergeSystems([], []), []);
  assert.equal(mergeSystems([a], []).length, 1);
});

test('migration push set: missing or newer own systems only', () => {
  const mine = born(2000, { updatedAtMs: 200 });
  const synced = born(6000, { updatedAtMs: 100 });
  const foreign = { ...born(9000, { updatedAtMs: 300 }), ownerId: 'someone-else' };
  const push = systemsNeedingPush(
    [mine, synced, foreign],
    [{ ...synced }, { ...mine, updatedAtMs: 100 }],
    'owner-1',
  );
  assert.deepEqual(push.map((s) => s.id), [mine.id]);
  assert.deepEqual(systemsNeedingPush([mine], [], null), []);
});

test('boundary registry entries drive the warp search', () => {
  const system = born(2000);
  const row = systemToRow(system, 'owner-1');
  const entry = boundaryEntry(row);
  assert.equal(entry.id, system.id);
  assert.equal(isInsideSystemBoundary({ x: 2000, y: 10, z: -501 }, entry), true);
  const free = findFreeSpace({ x: 2000, y: 10, z: -501 }, [entry]);
  assert.equal(isInsideSystemBoundary(free, entry), false);
  assert.equal(boundaryEntry(null), null);
  assert.equal(boundaryEntry({ id: 'x' }), null);
});

test('travel plan flies the speed law and parks at the edge', () => {
  const plan = travelPlan(born(20000));
  assert.equal(plan.outsideSpeed, 330);
  assert.equal(plan.insideSpeed, 110);
  assert.equal(plan.parkedAt, 'edge');
  assert.ok(plan.journeySeconds > 0);
  assert.ok(plan.transitionMs >= MIN_TRAVEL_MS);
  assert.ok(plan.transitionMs <= MAX_TRAVEL_MS);
  const near = travelPlan(born(1600));
  assert.ok(near.journeySeconds < plan.journeySeconds);
  assert.equal(travelPlan(null), null);
});

test('table-missing errors are recognised for the pending state', () => {
  assert.equal(isTableMissingError({ code: '42P01', message: 'relation does not exist' }), true);
  assert.equal(isTableMissingError({ code: 'PGRST205', message: 'Could not find the table' }), true);
  assert.equal(isTableMissingError({ code: '23505', message: 'duplicate key' }), false);
  assert.equal(isTableMissingError(null), false);
});

test('migration SQL is foolproof: idempotent, nothing destructive', () => {
  const sql = readFileSync(new URL('../supabase/solar-systems.sql', import.meta.url), 'utf8');
  assert.match(sql, /create table if not exists public\.solar_systems/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /auth\.uid\(\) = owner_id/);
  for (const policy of ['read_anyone', 'insert_own', 'update_own', 'delete_own']) {
    assert.match(sql, new RegExp(`drop policy if exists solar_systems_${policy}`));
    assert.match(sql, new RegExp(`create policy solar_systems_${policy}`));
  }
  const body = sql.replace(/--.*$/gm, '').toLowerCase();
  assert.equal(/\bdrop table\b/.test(body), false);
  assert.equal(/\btruncate\b/.test(body), false);
  assert.equal(/\bdelete from\b/.test(body), false);
  assert.equal(/\balter table\b[^;]*\bdrop\b/.test(body), false);
});

test('API route exports only handlers + dynamic, honest pending', () => {
  const route = readFileSync(new URL('../app/api/solar-systems/route.js', import.meta.url), 'utf8');
  assert.match(route, /export const dynamic = 'force-dynamic'/);
  assert.match(route, /export const GET = noCache\(apiGuard/);
  assert.match(route, /export const POST = noCache\(apiGuard/);
  assert.match(route, /export const DELETE = noCache\(apiGuard/);
  assert.match(route, /pending: true/);
  assert.match(route, /status: 503/);
  const exportsFound = [...route.matchAll(/^export (?:const|function|async function) (\w+)/gm)]
    .map((m) => m[1]).sort();
  assert.deepEqual(exportsFound, ['DELETE', 'GET', 'POST', 'dynamic']);
});
