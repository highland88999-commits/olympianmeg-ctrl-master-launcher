// app/api/admin/ledger/reconcile/route.js
// GET /api/admin/ledger/reconcile — Merlin-only reconciliation check:
// runs the pure helper (lib/ledger/reconcile.js) over the unified
// ledger rows vs a Stripe-side list the CALLER supplies. This route
// NEVER calls the Stripe API live; the caller pastes the Stripe records
// (e.g. from a Stripe dashboard export) as JSON in the request body
// ({ stripe: [{ processor, ref, amount, status }] }) or as the ?stripe=
// query parameter (URL-encoded JSON array). Returns every mismatch
// class found — nothing is papered over. A missing ledger table
// answers 503 (migration not run yet), never a raw 500.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient } from '@/lib/economy/supabase';
import { requireOwner } from '@/lib/wallet/server';
import { reconcileLedger } from '@/lib/ledger/reconcile';

function isMissingTable(err) {
  if (!err) return false;
  if (String(err.code) === '42P01') return true;
  return /relation .* does not exist/i.test(String(err.message || ''));
}

async function readStripeRecords(req, url) {
  // 1. JSON body, when present: { stripe: [...] } or a bare array.
  try {
    const text = await req.text();
    if (text && text.trim()) {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) return parsed;
      if (Array.isArray(parsed?.stripe)) return parsed.stripe;
    }
  } catch {
    // Not JSON — fall through to the query parameter.
  }
  // 2. ?stripe=<url-encoded JSON array>
  const param = url.searchParams.get('stripe') || '';
  if (param) {
    const parsed = JSON.parse(param);
    if (Array.isArray(parsed)) return parsed;
    if (Array.isArray(parsed?.stripe)) return parsed.stripe;
  }
  return null;
}

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The ledger service is not connected yet.');
  await requireOwner(req, admin);

  const url = new URL(req.url);
  const stripeRecords = await readStripeRecords(req, url);
  if (!stripeRecords) {
    return Response.json(
      { ok: false, error: 'stripe_records_required', detail: 'Supply the Stripe-side list as JSON body { stripe: [...] } or as the ?stripe= query parameter.' },
      { status: 400 }
    );
  }

  let q = admin
    .from('unified_ledger')
    .select('processor, processor_reference, kind, gross_cents, platform_fee_cents, status')
    .order('created_at', { ascending: true })
    .limit(10000);
  const from = url.searchParams.get('from') || '';
  const to = url.searchParams.get('to') || '';
  const surface = url.searchParams.get('surface') || '';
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

  const result = reconcileLedger(stripeRecords, data || []);
  return Response.json({ ok: true, ...result });
});
