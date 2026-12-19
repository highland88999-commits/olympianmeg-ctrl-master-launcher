// app/api/oracle/requests/route.js
// GET  /api/oracle/requests
//        -> public catalog: approved + built requests (no login wall to browse),
//           plus the caller's own requests at any status when signed in.
// GET  /api/oracle/requests?scope=review[&status=]
//        -> Merlin's review queue (both Merlin accounts + PIN, server-enforced).
// POST /api/oracle/requests  { title, description, god_category, bounty_cents,
//        third_party_costs, costs_variable, costs_confirmed }
//        -> submit a request (signed-in users only). Nothing is charged:
//           the bounty is an offer agreed before any build starts.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import {
  getServiceClient,
  requireUser,
  requireReviewer,
  requireOwnerPin,
} from '@/lib/oracle/server';
import { validateOracleRequest, ORACLE_STATUSES } from '@/lib/oracle/constants';

function authFail(err) {
  return Response.json(
    { ok: false, error: err?.message || 'Sign in to continue.', code: err?.code || null },
    { status: err?.status === 403 ? 403 : 401 }
  );
}

const PUBLIC_FIELDS =
  'id, title, description, god_category, bounty_cents, status, program_slug, origin, created_at, reviewed_at';

/** Table/columns not landed yet -> honest 503, never a fake empty catalog. */
function setupFail(error) {
  const msg = String(error?.message || '');
  const code = String(error?.code || '');
  if (code === '42P01' || code === 'PGRST205' || /oracle_requests/.test(msg) && /does not exist|not find|schema cache/i.test(msg)) {
    return Response.json(
      { ok: false, error: 'Program requests are not set up yet. Nothing was saved — please try again later.', code: 'oracle_setup_pending' },
      { status: 503 }
    );
  }
  return null;
}
function isMissingColumn(error) {
  const msg = String(error?.message || '');
  return String(error?.code || '') === '42703' || /third_party_costs|costs_variable|costs_confirmed/.test(msg) && /column|schema cache/i.test(msg);
}

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The request service is not connected yet.');
  const url = new URL(req.url);

  // ---- Merlin's review queue ----
  if (url.searchParams.get('scope') === 'review') {
    let reviewer;
    try {
      reviewer = await requireReviewer(req, admin);
      requireOwnerPin(req, reviewer);
    } catch (err) {
      return authFail(err);
    }
    const statusFilter = String(url.searchParams.get('status') || '').trim();
    const { data, error } = await admin
      .from('oracle_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) return setupFail(error) || Response.json({ ok: false, error: 'Could not load the review queue.' }, { status: 500 });

    const all = data || [];
    // Totals count the WHOLE queue, not just the filtered slice.
    const totals = {
      pending: all.filter((r) => r.status === 'pending').length,
      approved: all.filter((r) => r.status === 'approved').length,
      declined: all.filter((r) => r.status === 'declined').length,
      built: all.filter((r) => r.status === 'built').length,
      bounty_cents: all
        .filter((r) => r.status === 'pending' || r.status === 'approved')
        .reduce((s, r) => s + (Number(r.bounty_cents) || 0), 0),
    };
    const rows = ORACLE_STATUSES.includes(statusFilter)
      ? all.filter((r) => r.status === statusFilter)
      : all;
    return Response.json({ ok: true, requests: rows, totals });
  }

  // ---- Public catalog (+ own requests when signed in) ----
  let ownUserId = null;
  try {
    const me = await requireUser(req, admin);
    ownUserId = me.id;
  } catch {
    /* browsing stays public */
  }

  const { data: catalog, error: catErr } = await admin
    .from('oracle_requests')
    .select(PUBLIC_FIELDS)
    .in('status', ['approved', 'built'])
    .order('created_at', { ascending: false });
  if (catErr) return setupFail(catErr) || Response.json({ ok: false, error: 'Could not load the catalog. Try again.' }, { status: 500 });

  let mine = [];
  let mineError = null;
  if (ownUserId) {
    const { data, error } = await admin
      .from('oracle_requests')
      .select(PUBLIC_FIELDS + ', reviewer_note, updated_at')
      .eq('user_id', ownUserId)
      .order('created_at', { ascending: false });
    if (error) mineError = 'Could not load your requests. Try again.';
    else mine = data || [];
  }
  return Response.json({ ok: true, catalog: catalog || [], mine, mineError, signedIn: !!ownUserId });
});

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The request service is not connected yet.');
  let user;
  try {
    user = await requireUser(req, admin);
  } catch (err) {
    return authFail(err);
  }

  let body = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Send a title, description, category, and bounty.' }, { status: 400 });
  }
  const v = validateOracleRequest(body);
  if (!v.ok) return Response.json({ ok: false, error: v.error }, { status: 400 });

  // One open petition per title per person — no accidental double-filing.
  const { data: dupe, error: dupeErr } = await admin
    .from('oracle_requests')
    .select('id, status')
    .eq('user_id', user.id)
    .ilike('title', v.value.title)
    .in('status', ['pending', 'approved'])
    .limit(1);
  if (dupeErr) return setupFail(dupeErr) || Response.json({ ok: false, error: 'Could not save your request. Try again.' }, { status: 500 });
  if (dupe && dupe.length) {
    return Response.json(
      { ok: false, error: 'You already have that request in the queue — see My requests.' },
      { status: 409 }
    );
  }

  const base = {
    user_id: user.id,
    title: v.value.title,
    description: v.value.description,
    god_category: v.value.god_category,
    bounty_cents: v.value.bounty_cents,
    status: 'pending',
    origin: 'web', // server-set: chat-filed requests come via the review artifact
  };
  // Store the cost declaration WITH the row when columns exist; if the
  // costs migration has not landed, file the request and say plainly
  // that the declaration was not stored — never fake it.
  let costsStored = true;
  let { data, error } = await admin
    .from('oracle_requests')
    .insert({
      ...base,
      third_party_costs: v.value.third_party_costs,
      costs_variable: v.value.costs_variable,
      costs_confirmed: v.value.costs_confirmed,
    })
    .select('id, title, status, created_at')
    .single();
  if (error && isMissingColumn(error)) {
    costsStored = false;
    ({ data, error } = await admin
      .from('oracle_requests')
      .insert(base)
      .select('id, title, status, created_at')
      .single());
  }
  if (error) return setupFail(error) || Response.json({ ok: false, error: 'Could not save your request. Try again.' }, { status: 500 });
  return Response.json({
    ok: true,
    request: data,
    costsStored,
    warning: costsStored ? null : 'Your request is filed, but the outside-services note could not be stored yet — Merlin will ask if it matters.',
  });
});
