// app/api/hitchhiker/seeds/route.js — Hitchhiker seed gallery
// per account (Merlin, Dec 29 2026).
//   GET    /api/hitchhiker/seeds -> { ok, seeds }
//   POST   /api/hitchhiker/seeds { seeds } -> merge device
//          gallery into account, { ok, seeds } (migration)
//   PUT    /api/hitchhiker/seeds { seed, name } -> save one
//   DELETE /api/hitchhiker/seeds { seed } -> remove one
//
// Stored in public.hitchhiker_seed_gallery
// (supabase/hitchhiker-seed-gallery.sql). Until that SQL runs
// this answers 503 { code: 'seed_table_missing' } and the
// Guide keeps the gallery on the device, honestly labelled.
// A user only ever touches their own rows (auth id, never
// client-supplied).

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  sanitizeSeedGallery, sanitizeSeedEntry, mergeSeedGalleries,
} from '@/lib/world-engine/seed-gallery';

function tableMissing(error) {
  return error && (error.code === '42P01' || error.code === 'PGRST205'
    || /hitchhiker_seed_gallery/.test(error.message || ''));
}

function missingResponse() {
  return NextResponse.json(
    { error: 'Account seed gallery is not switched on yet.', code: 'seed_table_missing' },
    { status: 503 },
  );
}

async function context(req) {
  const auth = await getUserFromRequest(req);
  if (auth.error) return { response: NextResponse.json({ error: auth.error }, { status: auth.status }) };
  const admin = await getServiceClient();
  if (!admin) return { response: NextResponse.json({ error: 'Seed gallery is not connected yet.' }, { status: 503 }) };
  return { auth, admin };
}

async function readSeeds(admin, userId) {
  const { data, error } = await admin
    .from('hitchhiker_seed_gallery')
    .select('seed, name, saved_at')
    .eq('user_id', userId)
    .order('saved_at', { ascending: false });
  if (error) throw error;
  return sanitizeSeedGallery((data || []).map((r) => ({ seed: r.seed, name: r.name, savedAt: r.saved_at })));
}

async function writeSeeds(admin, userId, seeds) {
  if (!seeds.length) return;
  const { error } = await admin
    .from('hitchhiker_seed_gallery')
    .upsert(seeds.map((s) => ({
      user_id: userId, seed: s.seed, name: s.name || '',
      saved_at: s.savedAt || new Date().toISOString(),
    })), { onConflict: 'user_id,seed' });
  if (error) throw error;
}

export const GET = noCache(
  apiGuard(async function GET(req) {
    const ctx = await context(req);
    if (ctx.response) return ctx.response;
    try {
      return NextResponse.json({ ok: true, seeds: await readSeeds(ctx.admin, ctx.auth.user.id) });
    } catch (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
  })
);

export const POST = noCache(
  apiGuard(async function POST(req) {
    const ctx = await context(req);
    if (ctx.response) return ctx.response;
    const body = await req.json().catch(() => null);
    const device = sanitizeSeedGallery(body && body.seeds);
    try {
      const account = await readSeeds(ctx.admin, ctx.auth.user.id);
      const merged = mergeSeedGalleries(device, account);
      await writeSeeds(ctx.admin, ctx.auth.user.id, merged);
      return NextResponse.json({ ok: true, seeds: merged });
    } catch (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
  })
);

export const PUT = noCache(
  apiGuard(async function PUT(req) {
    const ctx = await context(req);
    if (ctx.response) return ctx.response;
    const body = await req.json().catch(() => null);
    const entry = sanitizeSeedEntry({ seed: body && body.seed, name: body && body.name, savedAt: new Date().toISOString() });
    if (!entry) return NextResponse.json({ error: 'seed is required.' }, { status: 400 });
    try {
      await writeSeeds(ctx.admin, ctx.auth.user.id, [entry]);
      return NextResponse.json({ ok: true, seeds: await readSeeds(ctx.admin, ctx.auth.user.id) });
    } catch (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
  })
);

export const DELETE = noCache(
  apiGuard(async function DELETE(req) {
    const ctx = await context(req);
    if (ctx.response) return ctx.response;
    const body = await req.json().catch(() => null);
    const entry = sanitizeSeedEntry({ seed: body && body.seed });
    if (!entry) return NextResponse.json({ error: 'seed is required.' }, { status: 400 });
    try {
      const { error } = await ctx.admin
        .from('hitchhiker_seed_gallery')
        .delete()
        .eq('user_id', ctx.auth.user.id)
        .eq('seed', entry.seed);
      if (error) throw error;
      return NextResponse.json({ ok: true, seeds: await readSeeds(ctx.admin, ctx.auth.user.id) });
    } catch (error) {
      if (tableMissing(error)) return missingResponse();
      throw error;
    }
  })
);
