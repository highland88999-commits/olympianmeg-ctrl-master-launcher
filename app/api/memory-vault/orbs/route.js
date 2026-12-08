// app/api/memory-vault/orbs/route.js — the Vault's orbs.
//   GET  /api/memory-vault/orbs -> { ok, orbs }
//   POST /api/memory-vault/orbs { title, creatorName, memoryType,
//        fileName, contentType, fileSize, isPublic, pin?, cabinet,
//        shelf, indent } -> { ok, orb, uploadUrl, path }
// The POST reserves the indent (row status 'uploading') and returns
// a signed upload URL — the browser PUTs the file bytes directly to
// Supabase Storage (the service key never leaves the server), then
// confirms at /orbs/[id]/confirm. Before the Vault SQL runs, both
// verbs answer 503 with a plain-English message and the Vault panel
// shows its honest pending state.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import {
  COPY_DISCLAIMER_CREATION,
  MEMORY_TYPES,
  VAULT_MAX_BYTES,
  VAULT_PENDING_MESSAGE,
  isVaultAddressValid,
  memoryTypeForMime,
  vaultCapLabel,
} from '@/lib/blade-runner/memory-vault';
import {
  hashPin,
  isValidPin,
  vaultAdmin,
  vaultCleanName,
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

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();

  try {
    const { data: rows, error } = await admin
      .from('memory_vault_orbs')
      .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    // Ready orbs for everyone; an 'uploading' orb only for its owner
    // (it is still forming at the maker — not in a cabinet yet).
    const orbs = (rows || [])
      .filter((r) => r.status === 'ready' || r.owner_id === auth.user.id)
      .map((r) => vaultOrbToClient(r, auth.user.id));
    return NextResponse.json({ ok: true, orbs });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not load the Vault.' }, { status: 500 });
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

  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const creatorName = typeof body.creatorName === 'string' ? body.creatorName.trim() : '';
  const memoryType = body.memoryType;
  const cabinet = Number(body.cabinet);
  const shelf = Number(body.shelf);
  const indent = Number(body.indent);
  const isPublic = body.isPublic !== false;
  const pin = typeof body.pin === 'string' ? body.pin : '';
  if (!title || title.length > 90) return NextResponse.json({ error: 'Give the memory a name (1–90 characters).' }, { status: 400 });
  if (!creatorName || creatorName.length > 60) return NextResponse.json({ error: 'Give the creator name (1–60 characters).' }, { status: 400 });
  if (!MEMORY_TYPES.includes(memoryType)) return NextResponse.json({ error: 'Pick a memory type: video, photo, text, or audio.' }, { status: 400 });
  const mimeType = memoryTypeForMime(body.contentType);
  if (mimeType !== memoryType) return NextResponse.json({ error: 'That file does not match the memory type.' }, { status: 400 });
  const fileSize = Number(body.fileSize) || 0;
  if (!fileSize || fileSize > VAULT_MAX_BYTES[memoryType]) {
    return NextResponse.json({ error: `That file is over the ${vaultCapLabel(VAULT_MAX_BYTES[memoryType])} limit for ${memoryType}.` }, { status: 413 });
  }
  if (!isVaultAddressValid(cabinet, shelf, indent)) {
    return NextResponse.json({ error: 'Pick a cabinet (1–4), a shelf (1–2) and an indent (1–3).' }, { status: 400 });
  }
  // Public means no PIN; private means a PIN is required.
  if (isPublic && pin) return NextResponse.json({ error: 'A public orb has no PIN — leave the PIN blank, or make the orb private.' }, { status: 400 });
  if (!isPublic && !isValidPin(pin)) return NextResponse.json({ error: 'A private orb needs a 4–8 digit PIN.' }, { status: 400 });

  try {
    // The indent must be free (one original per indent).
    const { data: taken, error: takenError } = await admin
      .from('memory_vault_orbs')
      .select('id')
      .eq('cabinet', cabinet)
      .eq('shelf', shelf)
      .eq('indent', indent)
      .maybeSingle();
    if (takenError) throw takenError;
    if (taken) return NextResponse.json({ error: 'That indent already holds an orb — pick another.' }, { status: 409 });

    const pinParts = isPublic ? { pin_salt: null, pin_hash: null } : hashPin(pin);
    const storagePath = `vault/${auth.user.id}/${crypto.randomUUID()}-${vaultCleanName(body.fileName)}`;
    const { data: row, error: insertError } = await admin
      .from('memory_vault_orbs')
      .insert({
        owner_id: auth.user.id,
        owner_email: auth.user.email || '',
        title,
        creator_name: creatorName,
        memory_type: memoryType,
        storage_path: storagePath,
        file_name: vaultCleanName(body.fileName),
        file_size: fileSize,
        cabinet,
        shelf,
        indent,
        is_public: isPublic,
        pin_salt: pinParts.salt,
        pin_hash: pinParts.hash,
        status: 'uploading',
      })
      .select('id, owner_id, title, creator_name, memory_type, cabinet, shelf, indent, is_public, pin_hash, status, created_at')
      .single();
    if (insertError) throw insertError;

    const { data: upload, error: uploadError } = await admin.storage
      .from(VAULT_STORAGE_BUCKET)
      .createSignedUploadUrl(storagePath, { upsert: false });
    if (uploadError || !upload?.signedUrl) {
      // The row is reserved but unusable without an upload URL — free
      // the indent again so the maker can retry.
      await admin.from('memory_vault_orbs').delete().eq('id', row.id);
      return NextResponse.json({ error: 'Could not start the upload. The Vault storage may not be set up yet.' }, { status: 502 });
    }
    return NextResponse.json({
      ok: true,
      orb: vaultOrbToClient(row, auth.user.id),
      uploadUrl: upload.signedUrl,
      path: storagePath,
      disclaimer: COPY_DISCLAIMER_CREATION,
    });
  } catch (e) {
    if (isMissingTable(e)) return pendingResponse();
    // A taken indent racing the check lands here as a unique violation.
    if (e && e.code === '23505') return NextResponse.json({ error: 'That indent already holds an orb — pick another.' }, { status: 409 });
    return NextResponse.json({ error: e.message || 'Could not start the memory.' }, { status: 500 });
  }
}));
