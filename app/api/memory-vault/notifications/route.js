// app/api/memory-vault/notifications/route.js — "who took a copy of my memory".
//   GET /api/memory-vault/notifications -> { ok, notifications }
// Every copy is recorded in memory_vault_copies with the taker's email
// address + when; this lists the copies taken from MY orbs, newest
// first — the in-app side of the copy notification (Merlin, Dec 8).
// The email-or-both channel question is still open; no email-sending
// service is invented here. Before the Vault SQL runs, 503.
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { apiGuard } from '@/lib/api-guard';
import { noCache } from '@/lib/no-cache';
import { VAULT_PENDING_MESSAGE } from '@/lib/blade-runner/memory-vault';
import { vaultAdmin, vaultUser } from '@/lib/blade-runner/memory-vault-server';

function pendingResponse() {
  return NextResponse.json({ ok: false, error: VAULT_PENDING_MESSAGE }, { status: 503 });
}

export const GET = noCache(apiGuard(async function GET(req) {
  const auth = await vaultUser(req);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const admin = await vaultAdmin();
  if (!admin) return pendingResponse();
  try {
    const { data: myOrbs, error: orbError } = await admin
      .from('memory_vault_orbs')
      .select('id, title')
      .eq('owner_id', auth.user.id);
    if (orbError) throw orbError;
    const byId = Object.fromEntries((myOrbs || []).map((o) => [o.id, o.title]));
    const myIds = Object.keys(byId);
    if (myIds.length === 0) return NextResponse.json({ ok: true, notifications: [] });
    const { data: copies, error } = await admin
      .from('memory_vault_copies')
      .select('id, orb_id, taker_email, taken_at')
      .in('orb_id', myIds)
      .order('taken_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({
      ok: true,
      notifications: (copies || []).map((c) => ({
        id: c.id,
        orbId: c.orb_id,
        orbTitle: byId[c.orb_id] || 'A memory',
        takerEmail: c.taker_email || '',
        takenAt: c.taken_at ? new Date(c.taken_at).getTime() : 0,
      })),
    });
  } catch (e) {
    if (e && e.code === '42P01') return pendingResponse();
    return NextResponse.json({ error: e.message || 'Could not load notifications.' }, { status: 500 });
  }
}));
