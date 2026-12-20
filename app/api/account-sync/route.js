// app/api/account-sync/route.js — ACCOUNT SYNC (Dec 20).
//   GET /api/account-sync?key=<app>          -> { ok: true, key, data, updated_at }
//   PUT /api/account-sync?key=<app> { data } -> { ok: true, key, data, updated_at }
//
// One JSON bundle per user per app in public.user_sync_state
// (supabase/account-sync.sql). <app> is allowlisted (notepad, calendar,
// business-services, education, housing, job-board) and data is capped
// at 512KB of JSON. The caller is resolved from the Supabase bearer
// token (getUserFromRequest) and every query is explicitly scoped to
// that user_id — users can only ever read or write their own bundles
// (RLS in the SQL is the second lock; the service client bypasses RLS,
// this scoping does not).
//
// Honest degradation: until supabase/account-sync.sql is run, the table
// is absent and both methods answer 503 { ok: false, setupRequired: true }
// — pages keep their device copy and nothing is claimed synced.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  ACCOUNT_SYNC_MAX_BYTES,
  isAccountSyncKey,
  isMissingSyncTableError,
  validateAccountSyncPayload,
} from '@/lib/account-sync';

const TABLE = 'user_sync_state';

function setupPending() {
  return NextResponse.json(
    { ok: false, setupRequired: true, error: 'Account sync storage is still being set up.' },
    { status: 503 }
  );
}

async function requireUserAndDb(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) {
    return { response: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  }
  const admin = await getServiceClient();
  if (!admin) return { response: setupPending() };
  return { user: auth.user, admin };
}

function keyOf(req) {
  return new URL(req.url).searchParams.get('key') || '';
}

export const GET = noCache(
  apiGuard(async function GET(req) {
    const key = keyOf(req);
    if (!isAccountSyncKey(key)) {
      return NextResponse.json({ error: 'Unknown sync key.' }, { status: 400 });
    }
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    const { data, error } = await admin
      .from(TABLE)
      .select('data, updated_at')
      .eq('user_id', user.id)
      .eq('app_key', key)
      .maybeSingle();
    if (error) {
      if (isMissingSyncTableError(error)) return setupPending();
      throw error;
    }
    return NextResponse.json({
      ok: true,
      key,
      data: data ? data.data : null,
      updated_at: data ? data.updated_at : null,
    });
  })
);

export const PUT = noCache(
  apiGuard(async function PUT(req) {
    const key = keyOf(req);
    if (!isAccountSyncKey(key)) {
      return NextResponse.json({ error: 'Unknown sync key.' }, { status: 400 });
    }
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    // Read the raw body first so the 512KB cap measures what was sent.
    const raw = await req.text().catch(() => '');
    if (new TextEncoder().encode(raw).length > ACCOUNT_SYNC_MAX_BYTES) {
      return NextResponse.json(
        { error: 'Sync data is too large (512KB cap).' },
        { status: 413 }
      );
    }
    let payload = null;
    try { payload = JSON.parse(raw); } catch { payload = null; }
    const data = payload && typeof payload === 'object' && 'data' in payload
      ? payload.data
      : payload;
    const check = validateAccountSyncPayload(key, data);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: check.status });
    }

    const { data: row, error } = await admin
      .from(TABLE)
      .upsert(
        { user_id: user.id, app_key: key, data, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,app_key' }
      )
      .select('data, updated_at')
      .single();
    if (error) {
      if (isMissingSyncTableError(error)) return setupPending();
      throw error;
    }
    return NextResponse.json({ ok: true, key, data: row.data, updated_at: row.updated_at });
  })
);
