// app/api/memory-vault/copy/route.js — take a copy of a memory orb.
//   GET  /api/memory-vault/copy -> { ok, copies } (the copies I hold —
//        what I can slot at the terminal)
//   POST /api/memory-vault/copy { orbId, pin? } -> { ok, copy, orb,
//        disclaimer }
// COPY LOGIC (Merlin, Dec 8): taking an orb takes a COPY, never the
// whole memory. The original stays in its indent, always. A user may
// copy orbs they uploaded themselves, or orbs uploaded by someone else
// that are NOT password protected. A password-protected orb needs the
// correct PIN (verified here against the salted hash — the PIN is
// never stored in plain text). Every copy is recorded, and the
// uploader is notified with the taker's email address (the copy record
// drives the in-app notifications list). The copy is what the taker
// carries (backpack kind 'memory-orb'), slots, and views.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { COPY_DISCLAIMER_TAKE, VAULT_PENDING_MESSAGE } from '@/lib/blade-runner/memory-vault';
import {
  vaultAdmin,
  vaultCopyAllowed,
  vaultOrbToClient,
  vaultUser,
  verifyPin,
} from '@/lib/blade-runner/memory-vault-server';

function pendingResponse() {
  return NextResponse.json({ ok: false, error: VAULT_PENDING_MESSAGE }, { status: 503 });
}

function isMissingTable(e) {
  return e && e.code === '42P01';
}

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  try {
    const { data: copies, error } = await admin
      .from('memory_vault_copies')
      .select('id, orb_id, taken_at')
      .eq('taker_id', auth.user.id)
      .order('taken_at', { ascending: false });
    if (error) throw error;
    const orbIds = [...new Set((copies || []).map((c) => c.orb_id))];
    let orbsById = {};
    if (orbIds.length > 0) {
      const { data: orbs, error: orbError } = await admin
        .from('memory_vault_orbs')
        .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
        .in('id', orbIds);
      if (orbError) throw orbError;
      orbsById = Object.fromEntries((orbs || []).map((o) => [o.id, vaultOrbToClient(o, auth.user.id)]));
    }
    return NextResponse.json({
      ok: true,
      copies: (copies || []).map((c) => ({
        id: c.id,
        orbId: c.orb_id,
        takenAt: c.taken_at ? new Date(c.taken_at).getTime() : 0,
        orb: orbsById[c.orb_id] || null,
      })),
    });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not load your copies.' }, { status: 500 });
  }
}));

export const POST = noCache(apiGuard(async function POST(req) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  let body = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Bad JSON.' }, { status: 400 });
  }
  try {
    const { data: row, error } = await admin
      .from('memory_vault_orbs')
      .select('id, owner_id, owner_email, title, creator_name, memory_type, storage_path, cabinet, shelf, indent, is_public, pin_salt, pin_hash, status, created_at')
      .eq('id', body.orbId)
      .maybeSingle();
    if (error) throw error;
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    // A private orb from someone else needs its PIN; the owner and
    // public orbs never do.
    let pinOk = false;
    if (row.owner_id !== auth.user.id && row.pin_hash) {
      pinOk = verifyPin(body.pin, row.pin_salt, row.pin_hash);
    }
    const allowed = vaultCopyAllowed(row, auth.user, pinOk);
    if (!allowed.ok) return NextResponse.json({ error: allowed.error }, { status: allowed.status || 403 });
    // Every copy is recorded — this row IS the uploader's notification
    // (taker named by email address + when). Re-taking a copy you
    // already hold records a new copy + a new notification.
    const { data: copy, error: copyError } = await admin
      .from('memory_vault_copies')
      .insert({ orb_id: row.id, taker_id: auth.user.id, taker_email: auth.user.email || '' })
      .select('id, orb_id, taken_at')
      .single();
    if (copyError) throw copyError;
    return NextResponse.json({
      ok: true,
      copy: { id: copy.id, orbId: copy.orb_id, takenAt: new Date(copy.taken_at).getTime() },
      orb: vaultOrbToClient(row, auth.user.id),
      disclaimer: COPY_DISCLAIMER_TAKE,
    });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not take a copy.' }, { status: 500 });
  }
}));
