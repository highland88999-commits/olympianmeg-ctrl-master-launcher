export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getFortressAdmin } from '@/lib/fortress/server';
import { ensureQuotaFromMatrix } from '@/lib/fortress/quota-store';
import { checkQuota, getTier, FREE_TIER_ID } from '@/lib/fortress/tiers';
import { ensureUserBucket, signVaultUploadUrl } from '@/lib/fortress/vault-storage';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return NextResponse.json({ error: 'Missing Auth header' }, { status: 401 });

    const supabaseClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { nodeId, encrypted, fileSize } = await req.json();
    if (!nodeId) return NextResponse.json({ error: 'Crystal Node ID required' }, { status: 400 });

    const admin = await getFortressAdmin();
    if (!admin) {
      return NextResponse.json({ error: 'Storage accounting is unavailable — please try again.' }, { status: 503 });
    }

    // Hard quota gate: nothing that would exceed the vault allowance gets an
    // upload link. Replacing a file in a node doesn't double-count it — the
    // node's current bytes are subtracted before the check. When accounting
    // can't be verified, the upload is refused rather than let through blind.
    const incomingBytes = Math.max(0, Number(fileSize) || 0);
    if (incomingBytes > 0) {
      try {
        const { row } = await ensureQuotaFromMatrix(admin, user.id);
        const tier = getTier(row.tier) || getTier(FREE_TIER_ID);
        const quotaBytes = Number(row.quota_bytes) || tier.bytes;
        let currentNodeBytes = 0;
        try {
          const { data } = await admin.from('fortresses_').select('crystal_matrix').eq('id', user.id).maybeSingle();
          const node = (data?.crystal_matrix || []).find((n: any) => n?.id === nodeId);
          currentNodeBytes = Math.max(0, Number(node?.rawSize) || 0);
        } catch { /* treat as a fresh store */ }
        const effectiveUsed = Math.max(0, (Number(row.used_bytes) || 0) - currentNodeBytes);
        const gate = checkQuota({ usedBytes: effectiveUsed, quotaBytes, incomingBytes });
        if (!gate.ok) {
          return NextResponse.json({ error: gate.message }, { status: 413 });
        }
      } catch (err: any) {
        if (err?.message) {
          return NextResponse.json({ error: 'Storage accounting is unavailable — please try again.' }, { status: 503 });
        }
        throw err;
      }
    }

    // The vault is ready (on B2 this reports the shared bucket — no
    // per-user bucket to create; on Supabase it creates the private
    // per-user bucket on first use). The object name is derived
    // server-side from the caller's id — the client can never aim an
    // upload at another vault.
    await ensureUserBucket(admin, user.id);

    // Encrypted vault blobs are opaque ciphertext; legacy blobs were plain zips.
    // The write path is B2 (see lib/fortress/vault-storage.js): a presigned
    // PUT into the shared bucket under the caller's prefix. The returned
    // fileStorageKey keeps the same `fortress-<user_id>/vault/<name>`
    // format as before, so the page and the download route do not change.
    // A B2 PUT overwrites, like the old upsert: true — replacing a node's
    // file works the same way.
    const leafName = `${nodeId}_core.${encrypted ? 'enc' : 'zip'}`;
    const { uploadUrl, fileStorageKey } = await signVaultUploadUrl(
      admin,
      user.id,
      leafName,
      'application/octet-stream'
    );

    return NextResponse.json({ uploadUrl, fileStorageKey });
  } catch (error: any) {
    if (/not connected/i.test(error?.message || '')) {
      return NextResponse.json({ error: 'Vault storage is not connected yet. Please try again later.' }, { status: 503 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
