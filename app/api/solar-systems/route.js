// app/api/solar-systems/route.js — Solar Suite Round 3 server
// storage (plan §9, §13 Round 3; Merlin green-lit the migration
// Dec 13, 2026).
//
//   GET  /api/solar-systems?id=<id>        one system (anyone — visiting)
//   GET  /api/solar-systems?mine=1         the signed-in owner's systems
//   GET  /api/solar-systems?boundaries=1   boundary registry (warp search)
//   POST /api/solar-systems { system }     save one of your systems
//   POST /api/solar-systems { systems: [] } migrate/save a batch
//   DELETE /api/solar-systems?id=<id>      delete one of your systems
//
// Stored in public.solar_systems (supabase/solar-systems.sql).
// RLS: anyone reads, only the owner writes; this route re-checks
// ownership server-side in the same request and never lets one
// account overwrite another's system. Until the migration runs
// (or the service key is missing) every answer is an honest 503
// pending state and the suite keeps working device-local —
// no fake success.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/economy/auth';
import { getServiceClient } from '@/lib/economy/supabase';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  sanitizeSystemDefinition, definitionFits, systemToRow, rowToSystem,
  boundaryEntry, isTableMissingError,
  MAX_SYSTEMS_PER_SAVE, MAX_BOUNDARY_ENTRIES,
} from '@/lib/solar/sync';

const PENDING_MESSAGE =
  'Solar system storage is not set up on the server yet. '
  + 'Your systems are safe on this device and will move up once it is.';

function pending() {
  return NextResponse.json(
    { ok: false, pending: true, message: PENDING_MESSAGE },
    { status: 503 },
  );
}

function fail(status, message) {
  return NextResponse.json({ ok: false, message }, { status });
}

export const GET = noCache(apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  const url = new URL(req.url);
  const id = url.searchParams.get('id');

  try {
    if (id) {
      const { data, error } = await admin
        .from('solar_systems').select('*').eq('id', id).maybeSingle();
      if (error) return isTableMissingError(error) ? pending() : fail(502, 'Could not load that system.');
      if (!data) return fail(404, 'No system with that link exists yet.');
      const system = rowToSystem(data);
      if (!system) return fail(502, 'That system record could not be read.');
      return NextResponse.json({ ok: true, system });
    }

    if (url.searchParams.get('boundaries')) {
      const { data, error } = await admin
        .from('solar_systems')
        .select('id, coord_x, coord_y, coord_z, boundary_radius')
        .order('updated_at', { ascending: false })
        .limit(MAX_BOUNDARY_ENTRIES);
      if (error) return isTableMissingError(error) ? pending() : fail(502, 'Could not load the system registry.');
      const boundaries = (data || []).map(boundaryEntry).filter(Boolean);
      return NextResponse.json({ ok: true, boundaries });
    }

    if (url.searchParams.get('mine')) {
      const auth = await getUserFromRequest(req);
      if (auth.error) return fail(auth.status || 401, auth.error);
      const { data, error } = await admin
        .from('solar_systems').select('*')
        .eq('owner_id', auth.user.id)
        .order('updated_at', { ascending: false })
        .limit(MAX_SYSTEMS_PER_SAVE);
      if (error) return isTableMissingError(error) ? pending() : fail(502, 'Could not load your systems.');
      const systems = (data || []).map(rowToSystem).filter(Boolean);
      return NextResponse.json({ ok: true, systems });
    }

    return fail(400, 'Ask for one system (?id=), your systems (?mine=1), or the registry (?boundaries=1).');
  } catch {
    return fail(502, 'Could not reach solar system storage.');
  }
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  const auth = await getUserFromRequest(req);
  if (auth.error) return fail(auth.status || 401, auth.error);

  let body;
  try { body = await req.json(); } catch { return fail(400, 'That save could not be read.'); }
  const incoming = Array.isArray(body && body.systems)
    ? body.systems
    : (body && body.system ? [body.system] : []);
  if (incoming.length === 0) return fail(400, 'No system was sent to save.');
  if (incoming.length > MAX_SYSTEMS_PER_SAVE) {
    return fail(400, `Too many systems in one save (max ${MAX_SYSTEMS_PER_SAVE}).`);
  }

  const rows = [];
  for (const raw of incoming) {
    const definition = sanitizeSystemDefinition(raw);
    if (!definition) return fail(400, 'One of those systems could not be read.');
    if (!definitionFits(definition)) return fail(400, 'One of those systems is too large to save.');
    rows.push(systemToRow(definition, auth.user.id));
  }

  try {
    // Ownership re-check: an id that already belongs to someone
    // else is refused, never overwritten.
    const ids = rows.map((r) => r.id);
    const { data: existing, error: readError } = await admin
      .from('solar_systems').select('id, owner_id').in('id', ids);
    if (readError) return isTableMissingError(readError) ? pending() : fail(502, 'Could not check those systems.');
    const foreign = (existing || []).find((r) => r.owner_id !== auth.user.id);
    if (foreign) {
      return fail(409, 'A system already exists at those coordinates and belongs to someone else.');
    }
    const { error } = await admin
      .from('solar_systems')
      .upsert(rows, { onConflict: 'id' });
    if (error) return isTableMissingError(error) ? pending() : fail(502, 'Could not save those systems.');
    return NextResponse.json({ ok: true, saved: rows.map((r) => r.id) });
  } catch {
    return fail(502, 'Could not reach solar system storage.');
  }
}));

export const DELETE = noCache(apiGuard(async function DELETE(req) {
  const admin = await getServiceClient();
  if (!admin) return pending();
  const auth = await getUserFromRequest(req);
  if (auth.error) return fail(auth.status || 401, auth.error);
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return fail(400, 'No system was named to delete.');
  try {
    const { error } = await admin
      .from('solar_systems').delete()
      .eq('id', id).eq('owner_id', auth.user.id);
    if (error) return isTableMissingError(error) ? pending() : fail(502, 'Could not delete that system.');
    return NextResponse.json({ ok: true, deleted: id });
  } catch {
    return fail(502, 'Could not reach solar system storage.');
  }
}));
