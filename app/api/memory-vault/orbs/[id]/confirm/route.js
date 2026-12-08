// app/api/memory-vault/orbs/[id]/confirm/route.js — confirm the maker upload.
//   POST /api/memory-vault/orbs/[id]/confirm -> { ok, orb }
// The browser PUTs the memory file to its signed URL first; this
// confirms the file landed in Storage, and the orb becomes 'ready' —
// fully rendered and ready for pickup. Until then the orb is still
// forming and cannot be picked up (Vault plan: the orb's render state
// IS the upload's progress). Owner only. Before the Vault SQL runs,
// 503 with a plain-English message.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { VAULT_PENDING_MESSAGE } from '@/lib/blade-runner/memory-vault';
import {
  vaultAdmin,
  vaultOrbToClient,
  vaultUser,
  VAULT_STORAGE_BUCKET,
} from '@/lib/blade-runner/memory-vault-server';

function pendingResponse() {
  return NextResponse.json({ ok: false, error: VAULT_PENDING_MESSAGE }, { status: 503 });
}

export const POST = noCache(apiGuard(async function POST(req, { params }) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  try {
    const { data: row, error } = await admin
      .from('memory_vault_orbs')
      .select('id, owner_id, title, creator_name, memory_type, storage_path, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
      .eq('id', params.id)
      .maybeSingle();
    if (error) throw error;
    if (!row) return NextResponse.json({ error: 'No such orb.' }, { status: 404 });
    if (row.owner_id !== auth.user.id) return NextResponse.json({ error: 'Only the owner can confirm this memory.' }, { status: 403 });
    if (row.status === 'ready') return NextResponse.json({ ok: true, orb: vaultOrbToClient(row, auth.user.id) });
    // The file must actually be in the bucket before the orb is ready.
    const dir = row.storage_path.split('/').slice(0, -1).join('/');
    const file = row.storage_path.split('/').pop();
    const { data: listed, error: listError } = await admin.storage
      .from(VAULT_STORAGE_BUCKET)
      .list(dir, { limit: 10, search: file });
    if (listError) throw listError;
    if (!Array.isArray(listed) || !listed.some((f) => f.name === file)) {
      return NextResponse.json({ error: 'The memory file has not finished uploading yet — the orb is still forming.' }, { status: 409 });
    }
    const { data: ready, error: updateError } = await admin
      .from('memory_vault_orbs')
      .update({ status: 'ready' })
      .eq('id', row.id)
      .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
      .single();
    if (updateError) throw updateError;
    return NextResponse.json({ ok: true, orb: vaultOrbToClient(ready, auth.user.id) });
  } catch (e) {
    if (e && e.code === '42P01') return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not confirm the memory.' }, { status: 500 });
  }
}));
