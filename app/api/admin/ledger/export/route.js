// app/api/admin/ledger/export/route.js
// GET /api/admin/ledger/export — Merlin-only CSV export of the unified
// ledger (public.unified_ledger). Filters: ?from=ISO&to=ISO&surface=art.
// A missing ledger table answers 503 (migration not run yet), never a
// raw 500 and never an empty file pretending to be the ledger.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { requireOwner } from '@/lib/wallet/server';
import { LEDGER_CSV_COLUMNS, ledgerToCsv } from '@/lib/ledger/csv';

function isMissingTable(err) {
  if (!err) return false;
  if (String(err.code) === '42P01') return true;
  return /relation .* does not exist/i.test(String(err.message || ''));
}

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The ledger service is not connected yet.');
  await requireOwner(req, admin);

  const url = new URL(req.url);
  const from = url.searchParams.get('from') || '';
  const to = url.searchParams.get('to') || '';
  const surface = url.searchParams.get('surface') || '';

  let q = admin
    .from('unified_ledger')
    .select(LEDGER_CSV_COLUMNS.join(', '))
    .order('created_at', { ascending: true })
    .limit(10000);
  if (from) q = q.gte('created_at', from);
  if (to) q = q.lte('created_at', to);
  if (surface) q = q.eq('surface', surface);

  const { data, error } = await q;
  if (error) {
    if (isMissingTable(error)) {
      return Response.json(
        { ok: false, error: 'tables_missing', detail: 'public.unified_ledger does not exist yet — run supabase/ledger.sql first.' },
        { status: 503 }
      );
    }
    throw new Error(`Could not load ledger: ${error.message}`);
  }

  const csv = ledgerToCsv(data || []);
  return new Response(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="unified-ledger.csv"',
    },
  });
});
