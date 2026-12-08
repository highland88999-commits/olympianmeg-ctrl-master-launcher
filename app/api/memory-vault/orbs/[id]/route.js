// app/api/memory-vault/orbs/[id]/route.js — one Vault orb.
//   GET    /api/memory-vault/orbs/[id] -> { ok, orb }
//   DELETE /api/memory-vault/orbs/[id] -> { ok, deleted } (owner only:
//         removes the row AND the memory file)
//   PATCH  /api/memory-vault/orbs/[id] { action: 'pin', pin } — set,
//         change, or remove (pin: null) the PIN (owner only; setting a
//         PIN makes the orb private, removing it makes it public)
//   PATCH  /api/memory-vault/orbs/[id] { action: 'move', cabinet,
//         shelf, indent } — move my orb to a different indent (owner
//         only; the storage is theirs to arrange).
// Before the Vault SQL runs, all verbs answer 503.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { VAULT_PENDING_MESSAGE, isVaultAddressValid } from '@/lib/blade-runner/memory-vault';
import {
  hashPin,
  isValidPin,
  vaultAdmin,
  vaultOrbToClient,
  vaultUser,
  VAULT_STORAGE_BUCKET,
} from '@/lib/blade-runner/memory-vault-server';

function pendingResponse() {
  return NextResponse.json({ ok: false, error: VAULT_PENDING_MESSAGE }, { status: 503 });
}

function isMissingTable(e) {
  return e && e.code === '42P01';
}

async function loadOrb(admin, id) {
  const { data: row, error } = await admin
    .from('memory_vault_orbs')
    .select('id, owner_id, owner_email, title, creator_name, memory_type, storage_path, cabinet, shelf, indent, is_public, pin_salt, pin_hash, status, created_at')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return row || null;
}

export const GET = noCache(apiGuard(async function GET(req, { params }) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  try {
    const row = await loadOrb(admin, params.id);
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    return NextResponse.json({ ok: true, orb: vaultOrbToClient(row, auth.user.id) });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not load the orb.' }, { status: 500 });
  }
}));

export const DELETE = noCache(apiGuard(async function DELETE(req, { params }) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  try {
    const row = await loadOrb(admin, params.id);
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    if (row.owner_id !== auth.user.id) return NextResponse.json({ error: 'Only the owner can delete this orb.' }, { status: 403 });
    // Remove the memory file first (a missing file is fine — the row
    // is what matters); then the row (copies cascade with it).
    try {
      await admin.storage.from(VAULT_STORAGE_BUCKET).remove([row.storage_path]);
    } catch { /* the file may never have uploaded — the row still goes */ }
    const { error } = await admin.from('memory_vault_orbs').delete().eq('id', row.id);
    if (error) throw error;
    return NextResponse.json({ ok: true, deleted: row.id });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not delete the orb.' }, { status: 500 });
  }
}));

export const PATCH = noCache(apiGuard(async function PATCH(req, { params }) {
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
    const row = await loadOrb(admin, params.id);
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    if (row.owner_id !== auth.user.id) return NextResponse.json({ error: 'Only the owner can change this orb.' }, { status: 403 });

    if (body.action === 'pin') {
      // pin: null removes the PIN (the orb becomes public); a 4–8
      // digit PIN sets it (the orb becomes private). The PIN itself
      // is never stored — only its salted hash.
      if (body.pin === null) {
        const { data, error } = await admin.from('memory_vault_orbs')
          .update({ pin_salt: null, pin_hash: null, is_public: true })
          .eq('id', row.id)
          .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
          .single();
        if (error) throw error;
        return NextResponse.json({ ok: true, orb: vaultOrbToClient(data, auth.user.id) });
      }
      if (!isValidPin(body.pin)) return NextResponse.json({ error: 'A PIN is 4–8 digits.' }, { status: 400 });
      const { salt, hash } = hashPin(body.pin);
      const { data, error } = await admin.from('memory_vault_orbs')
        .update({ pin_salt: salt, pin_hash: hash, is_public: false })
        .eq('id', row.id)
        .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, orb: vaultOrbToClient(data, auth.user.id) });
    }

    if (body.action === 'move') {
      const cabinet = Number(body.cabinet);
      const shelf = Number(body.shelf);
      const indent = Number(body.indent);
      if (!isVaultAddressValid(cabinet, shelf, indent)) {
        return NextResponse.json({ error: 'Pick a cabinet (1–4), a shelf (1–2) and an indent (1–3).' }, { status: 400 });
      }
      if (cabinet === row.cabinet && shelf === row.shelf && indent === row.indent) {
        return NextResponse.json({ ok: true, orb: vaultOrbToClient(row, auth.user.id) });
      }
      const { data: taken, error: takenError } = await admin
        .from('memory_vault_orbs')
        .select('id')
        .eq('cabinet', cabinet)
        .eq('shelf', shelf)
        .eq('indent', indent)
        .maybeSingle();
      if (takenError) throw takenError;
      if (taken) return NextResponse.json({ error: 'That indent already holds an orb — pick another.' }, { status: 409 });
      const { data, error } = await admin.from('memory_vault_orbs')
        .update({ cabinet, shelf, indent })
        .eq('id', row.id)
        .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
        .single();
      if (error) throw error;
      return NextResponse.json({ ok: true, orb: vaultOrbToClient(data, auth.user.id) });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    if (e && e.code === '23505') return NextResponse.json({ error: 'That indent already holds an orb — pick another.' }, { status: 409 });
    return NextResponse.json({ error: e.message || 'Could not change the orb.' }, { status: 500 });
  }
}));
