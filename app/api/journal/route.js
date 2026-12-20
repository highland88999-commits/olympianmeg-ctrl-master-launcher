// app/api/journal/route.js — the Journal API (Merlin, 2026-10-22).
//   GET    /api/journal?q=&order=desc|asc  -> { ok: true, entries, order, metaStored }
//   POST   /api/journal { title?, body, meta? }   -> { ok: true, entry, metaStored } (201)
//   PATCH  /api/journal { id, title?, body?, meta? } -> { ok: true, entry, metaStored }
//   DELETE /api/journal?id=<uuid>          -> { ok: true }
//
// meta is { mood, weather, tags, photo, stickers } (Dec 20): it syncs
// to the account columns from supabase/journal-meta-columns.sql and
// the page keeps a device copy. Until that SQL runs, writes retry
// without the meta fields and answer metaStored:false — the entry
// still saves, the device copy carries the metadata, nothing is
// fake-saved.
//
// Mirrors the per-user pattern of app/api/ui-state/route.js: the caller
// is resolved from the Supabase bearer token (getUserFromRequest) and
// every query is explicitly scoped to that user_id — users can only
// ever see or touch their own entries (RLS in supabase/journal.sql is
// the second lock; the service client bypasses RLS, this scoping does
// not). Timestamps are the database's job: created_at comes from the
// column default now() and is NEVER read from the request; updated_at
// is bumped here on edit.
//
// Honest degradation: until supabase/journal.sql is run (Merlin's
// green light), the table is absent and every method answers
// 503 { ok: false, setupRequired: true } — the page shows its
// setup-pending state and nothing is ever fake-saved.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  JOURNAL_META_FIELDS,
  normalizeOrder,
  buildSearchOrFilter,
  sanitizeEntryInput,
  isMissingColumnError,
  isMissingTableError,
} from '@/lib/journal/entries';

const TABLE = 'journal_entries';
const BASE_COLUMNS = 'id, title, body, created_at, updated_at';
const COLUMNS = `${BASE_COLUMNS}, mood, weather, tags, photo, stickers`;
const LIST_LIMIT = 500;

// Once the meta columns are seen they never go away, so a positive
// probe is cached for the life of this server instance; a negative
// probe is re-checked on every write until the SQL lands.
let metaColumnsKnown = false;

function setupPending() {
  return NextResponse.json(
    { ok: false, setupRequired: true, error: 'Journal storage is still being set up.' },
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

function withoutMeta(value) {
  const out = { ...value };
  for (const field of JOURNAL_META_FIELDS) delete out[field];
  return out;
}

/**
 * Are the meta columns there yet? Probed with a read BEFORE any
 * write, so a missing column can never half-apply an insert/update
 * that then needs a retry. Returns true/false, or 'setup' when the
 * whole table is absent.
 */
async function metaColumnsAvailable(admin, userId) {
  if (metaColumnsKnown) return true;
  const { error } = await admin
    .from(TABLE)
    .select('mood')
    .eq('user_id', userId)
    .limit(1);
  if (!error) {
    metaColumnsKnown = true;
    return true;
  }
  if (isMissingColumnError(error)) return false;
  if (isMissingTableError(error)) return 'setup';
  throw error;
}

export const GET = noCache(
  apiGuard(async function GET(req) {
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    const params = new URL(req.url).searchParams;
    const order = normalizeOrder(params.get('order'));
    const orFilter = buildSearchOrFilter(params.get('q'));

    const runQuery = (columns) => {
      let query = admin
        .from(TABLE)
        .select(columns)
        .eq('user_id', user.id)
        .order('created_at', { ascending: order === 'asc' })
        .limit(LIST_LIMIT);
      if (orFilter) query = query.or(orFilter);
      return query;
    };

    let { data, error } = await runQuery(COLUMNS);
    let metaStored = true;
    if (error && isMissingColumnError(error)) {
      // Meta columns not landed yet: list without them, device copy wins.
      ({ data, error } = await runQuery(BASE_COLUMNS));
      metaStored = false;
    } else if (!error) {
      metaColumnsKnown = true;
    }
    if (error) {
      if (isMissingTableError(error)) return setupPending();
      throw error;
    }
    return NextResponse.json({ ok: true, entries: data || [], order, metaStored });
  })
);

export const POST = noCache(
  apiGuard(async function POST(req) {
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    const payload = await req.json().catch(() => null);
    const clean = sanitizeEntryInput(payload);
    if (!clean.ok) return NextResponse.json({ error: clean.error }, { status: 400 });

    const metaStored = await metaColumnsAvailable(admin, user.id);
    if (metaStored === 'setup') return setupPending();

    // Only the sanitised title/body/meta plus the caller's own id are
    // inserted — created_at/updated_at come from the DB defaults.
    // Without the meta columns the meta fields are dropped here and
    // the page's device copy carries them (metaStored:false).
    const row = metaStored ? clean.value : withoutMeta(clean.value);
    const { data, error } = await admin
      .from(TABLE)
      .insert({ user_id: user.id, ...row })
      .select(metaStored ? COLUMNS : BASE_COLUMNS)
      .single();
    if (error) {
      if (isMissingTableError(error)) return setupPending();
      throw error;
    }
    return NextResponse.json({ ok: true, entry: data, metaStored }, { status: 201 });
  })
);

export const PATCH = noCache(
  apiGuard(async function PATCH(req) {
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    const payload = await req.json().catch(() => null);
    const id = payload && typeof payload.id === 'string' ? payload.id : '';
    if (!id) return NextResponse.json({ error: 'An entry id is required.' }, { status: 400 });

    const clean = sanitizeEntryInput(payload, { partial: true });
    if (!clean.ok) return NextResponse.json({ error: clean.error }, { status: 400 });

    const metaStored = await metaColumnsAvailable(admin, user.id);
    if (metaStored === 'setup') return setupPending();

    const value = metaStored ? clean.value : withoutMeta(clean.value);
    const patch = { ...value, updated_at: new Date().toISOString() };
    const { data, error } = await admin
      .from(TABLE)
      .update(patch)
      .eq('id', id)
      .eq('user_id', user.id)
      .select(metaStored ? COLUMNS : BASE_COLUMNS)
      .maybeSingle();
    if (error) {
      if (isMissingTableError(error)) return setupPending();
      throw error;
    }
    if (!data) return NextResponse.json({ error: 'That entry is not yours to edit.' }, { status: 404 });
    return NextResponse.json({ ok: true, entry: data, metaStored });
  })
);

export const DELETE = noCache(
  apiGuard(async function DELETE(req) {
    const ctx = await requireUserAndDb(req);
    if (ctx.response) return ctx.response;
    const { user, admin } = ctx;

    const id = new URL(req.url).searchParams.get('id') || '';
    if (!id) return NextResponse.json({ error: 'An entry id is required.' }, { status: 400 });

    const { error } = await admin
      .from(TABLE)
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) {
      if (isMissingTableError(error)) return setupPending();
      throw error;
    }
    return NextResponse.json({ ok: true });
  })
);
