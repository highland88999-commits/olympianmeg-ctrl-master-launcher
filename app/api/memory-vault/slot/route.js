// app/api/memory-vault/slot/route.js — slot a copy at the terminal.
//   POST /api/memory-vault/slot { orbId, pin? } -> { ok, url,
//        memoryType, title, expiresIn }
// The terminal's viewport plays the COPY the taker carries — slotting
// needs a copy record (take a copy first; the owner takes a copy of
// their own orb too). A private orb from someone else needs its PIN
// on EVERY slot: taking the copy out of the slot locks it again.
// Returns a signed view URL (1 hour) for the memory file — the file
// bytes are never public. Before the Vault SQL runs, 503.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { VAULT_PENDING_MESSAGE } from '@/lib/blade-runner/memory-vault';
import {
  vaultAdmin,
  vaultOrbToClient,
  vaultUser,
  verifyPin,
  VAULT_STORAGE_BUCKET,
} from '@/lib/blade-runner/memory-vault-server';

const SLOT_URL_SECONDS = 3600; // 1 hour

function pendingResponse() {
  return NextResponse.json({ ok: false, error: VAULT_PENDING_MESSAGE }, { status: 503 });
}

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
      .select('id, owner_id, title, creator_name, memory_type, storage_path, cabinet, shelf, indent, is_public, pin_salt, pin_hash, status, created_at')
      .eq('id', body.orbId)
      .maybeSingle();
    if (error) throw error;
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    if (row.status !== 'ready') return NextResponse.json({ error: 'That memory is still forming.' }, { status: 409 });
    // Slot the COPY you carry — a copy record must exist.
    const { data: copy, error: copyError } = await admin
      .from('memory_vault_copies')
      .select('id')
      .eq('orb_id', row.id)
      .eq('taker_id', auth.user.id)
      .order('taken_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (copyError) throw copyError;
    if (!copy) return NextResponse.json({ error: 'Take a copy of that orb first — the terminal plays your copy.' }, { status: 403 });
    // A private orb from someone else needs its PIN on every slot.
    if (row.owner_id !== auth.user.id && row.pin_hash) {
      if (!verifyPin(body.pin, row.pin_salt, row.pin_hash)) {
        return NextResponse.json({ error: 'That orb is password protected — enter its PIN to view it.' }, { status: 403 });
      }
    }
    const { data: signed, error: signError } = await admin.storage
      .from(VAULT_STORAGE_BUCKET)
      .createSignedUrl(row.storage_path, SLOT_URL_SECONDS);
    if (signError || !signed?.signedUrl) {
      return NextResponse.json({ error: 'Could not open the memory. The Vault storage may not be set up yet.' }, { status: 502 });
    }
    return NextResponse.json({
      ok: true,
      url: signed.signedUrl,
      memoryType: row.memory_type,
      title: row.title,
      orb: vaultOrbToClient(row, auth.user.id),
      expiresIn: SLOT_URL_SECONDS,
    });
  } catch (e) {
    if (e && e.code === '42P01') return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not slot the memory.' }, { status: 500 });
  }
}));
