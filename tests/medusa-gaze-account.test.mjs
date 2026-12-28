// tests/medusa-gaze-account.test.mjs
// GAZE ACCOUNT LIMIT (Merlin, Dec 28 2026): 10 uses per rolling
// 10 minutes per ACCOUNT (Supabase), device-local fallback
// honestly labelled when signed out / offline / SQL waiting.
// Covers lib/combat/medusa-gaze-client.js branches + pins the
// SQL / route contract in the staged files.
// Run: node --test tests/medusa-gaze-account.test.mjs

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GAZE_API_PATH, GAZE_DEVICE_NOTE, GAZE_OFFLINE_NOTE,
  GAZE_SQL_WAITING_NOTE, ageGazeSnapshot, deviceGazeSnapshot,
  peekGazeAccount, spendGazeUseAccountFirst,
} from '../lib/combat/medusa-gaze-client.js';
import { GAZE_MAX_USES, GAZE_WINDOW_MS } from '../lib/combat/medusa-gaze.js';

const t0 = 1_800_000_000_000;
const MIN = 60 * 1000;
const token = async () => 'test-token';
const noToken = async () => null;
const reply = (status, body) => async () => ({
  status, json: async () => body,
});

describe('account-first spend', () => {
  it('signed in: server verdict spends, mirrors device window', async () => {
    let seen = null;
    const fetchImpl = async (path, opts) => {
      seen = { path, opts };
      return { status: 200, json: async () => ({ ok: true, remaining: 6, retryInMs: 0, used: 4 }) };
    };
    const r = await spendGazeUseAccountFirst({
      getToken: token, fetchImpl, localUses: [t0 - MIN], nowMs: t0,
    });
    assert.equal(seen.path, GAZE_API_PATH);
    assert.equal(seen.opts.method, 'POST');
    assert.equal(seen.opts.headers.Authorization, 'Bearer test-token');
    assert.equal(r.ok, true);
    assert.equal(r.source, 'account');
    assert.equal(r.snapshot.remaining, 6); // account count, not device (would be 8)
    assert.equal(r.snapshot.label, '6/10');
    assert.equal(r.snapshot.source, 'account');
    assert.deepEqual(r.localUses, [t0 - MIN, t0]); // mirrored for offline honesty
  });

  it('signed in at cap on another device: 429 refuses, nothing spent', async () => {
    const r = await spendGazeUseAccountFirst({
      getToken: token,
      fetchImpl: reply(429, { ok: false, remaining: 0, retryInMs: 5 * MIN, used: 10 }),
      localUses: [], nowMs: t0, // this device is fresh — still refused
    });
    assert.equal(r.ok, false);
    assert.equal(r.source, 'account');
    assert.equal(r.snapshot.remaining, 0);
    assert.equal(r.snapshot.label, '5:00');
    assert.deepEqual(r.localUses, []);
  });

  it('signed out: device window enforces 10/10, labelled device-only', async () => {
    let uses = [];
    for (let i = 0; i < GAZE_MAX_USES; i += 1) {
      const r = await spendGazeUseAccountFirst({
        getToken: noToken, fetchImpl: reply(200, {}), localUses: uses, nowMs: t0 + i * 1000,
      });
      assert.equal(r.ok, true);
      assert.equal(r.source, 'device');
      assert.equal(r.note, GAZE_DEVICE_NOTE);
      uses = r.localUses;
    }
    const refused = await spendGazeUseAccountFirst({
      getToken: noToken, fetchImpl: reply(200, {}), localUses: uses, nowMs: t0 + 10 * 1000,
    });
    assert.equal(refused.ok, false);
    assert.equal(refused.snapshot.source, 'device');
    assert.ok(refused.snapshot.retryInMs > 0);
    // Rolling: first slot frees 10 min after it was spent.
    const later = await spendGazeUseAccountFirst({
      getToken: noToken, fetchImpl: reply(200, {}), localUses: uses, nowMs: t0 + GAZE_WINDOW_MS + 1,
    });
    assert.equal(later.ok, true);
  });

  it('SQL not run yet (503 gaze_sql_waiting): device fallback, named honestly', async () => {
    const r = await spendGazeUseAccountFirst({
      getToken: token,
      fetchImpl: reply(503, { ok: false, code: 'gaze_sql_waiting', fallback: 'device' }),
      localUses: [], nowMs: t0,
    });
    assert.equal(r.ok, true);
    assert.equal(r.source, 'device');
    assert.equal(r.note, GAZE_SQL_WAITING_NOTE);
    assert.match(r.note, /medusa-gaze-uses\.sql/);
  });

  it('offline / unreadable / 401: device fallback, never uncounted', async () => {
    for (const fetchImpl of [
      async () => { throw new Error('offline'); },
      reply(401, { ok: false, fallback: 'device' }),
      reply(500, null),
      async () => ({ status: 200, json: async () => { throw new Error('bad json'); } }),
    ]) {
      const r = await spendGazeUseAccountFirst({
        getToken: token, fetchImpl, localUses: [], nowMs: t0,
      });
      assert.equal(r.ok, true);
      assert.equal(r.source, 'device');
      assert.equal(r.note, GAZE_OFFLINE_NOTE);
      assert.deepEqual(r.localUses, [t0]); // the use IS counted somewhere
    }
  });

  it('token lookup throwing = signed out, device window', async () => {
    const r = await spendGazeUseAccountFirst({
      getToken: async () => { throw new Error('no session'); },
      fetchImpl: reply(200, {}), localUses: [], nowMs: t0,
    });
    assert.equal(r.source, 'device');
    assert.equal(r.note, GAZE_DEVICE_NOTE);
  });
});

describe('peek + snapshot ageing', () => {
  it('peek returns account snapshot, spends nothing', async () => {
    let method = null;
    const snap = await peekGazeAccount({
      getToken: token,
      fetchImpl: async (path, opts) => {
        method = opts.method;
        return { status: 200, json: async () => ({ ok: true, remaining: 3, retryInMs: 0 }) };
      },
      nowMs: t0,
    });
    assert.equal(method, 'GET');
    assert.equal(snap.remaining, 3);
    assert.equal(snap.source, 'account');
  });

  it('peek signed out / SQL waiting = null (device face stands)', async () => {
    assert.equal(await peekGazeAccount({
      getToken: noToken, fetchImpl: reply(200, {}), nowMs: t0,
    }), null);
    assert.equal(await peekGazeAccount({
      getToken: token,
      fetchImpl: reply(503, { ok: false, code: 'gaze_sql_waiting' }), nowMs: t0,
    }), null);
  });

  it('ageing: countdown ticks, elapsed retry frees one slot', () => {
    const server = { remaining: 0, retryInMs: 2 * MIN, atMs: t0 };
    assert.equal(ageGazeSnapshot(server, t0 + MIN).label, '1:00');
    const freed = ageGazeSnapshot(server, t0 + 2 * MIN);
    assert.equal(freed.remaining, 1);
    assert.equal(freed.ready, true);
    assert.equal(ageGazeSnapshot(null, t0), null);
    assert.equal(deviceGazeSnapshot([], t0).source, 'device');
  });
});

describe('SQL + route contract (staged files)', () => {
  const sql = readFileSync(new URL('../supabase/medusa-gaze-uses.sql', import.meta.url), 'utf8');
  const route = readFileSync(
    new URL('../app/api/combat/medusa-gaze/route.js', import.meta.url), 'utf8');

  it('table, index, RLS own-row read, no client writes', () => {
    assert.match(sql, /create table if not exists public\.medusa_gaze_uses/);
    assert.match(sql, /user_id uuid not null references auth\.users/);
    assert.match(sql, /used_at timestamptz not null default now\(\)/);
    assert.match(sql, /medusa_gaze_uses_user_used_idx[\s\S]*\(user_id, used_at desc\)/);
    assert.match(sql, /enable row level security/);
    assert.match(sql, /for select\s+using \(auth\.uid\(\) = user_id\)/);
    assert.doesNotMatch(sql, /for (insert|update|delete)/);
  });

  it('atomic spend: advisory lock, rolling window, cap 10, service-role only', () => {
    assert.match(sql, /pg_advisory_xact_lock/);
    assert.match(sql, /interval '10 minutes'/);
    assert.match(sql, /v_max integer := 10/);
    assert.match(sql, /security definer/);
    assert.match(sql, /revoke all on function public\.spend_medusa_gaze\(uuid\) from authenticated/);
    assert.match(sql, /grant execute on function public\.spend_medusa_gaze\(uuid\) to service_role/);
  });

  it('route verifies bearer, spends via RPC, honest 429/503', () => {
    assert.match(route, /getUserFromRequest/);
    assert.match(route, /admin\.rpc\('spend_medusa_gaze', \{\s+p_user_id: user\.id/);
    assert.match(route, /status: 429/);
    assert.match(route, /gaze_sql_waiting/);
    assert.match(route, /export const dynamic = 'force-dynamic'/);
    // Next route modules export handlers/config only (Dec 24 lesson).
    assert.doesNotMatch(route, /export const (?!dynamic|GET|POST)/);
  });
});
