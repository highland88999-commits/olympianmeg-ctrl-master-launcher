// app/api/bug-report/route.js
// User-submitted bug reports — these go straight to the database so Muse
// can see and act on them. Companion to the automatic client_errors logger:
// bug_reports are for "something's wrong" that the auto-logger didn't catch.
//
//   POST { description, steps?, page_url?, user_agent?, viewport? }
//        -> files a report. Open to everyone (signed in or not); the report
//           carries the caller's user_id when a session token is supplied.
//   GET  -> Merlin-only: lists reports, newest first.
//   PATCH { id, status } -> Merlin-only: open | in-progress | fixed | wont-fix.
//
// Dec 16 2026 root-cause fix ("something went wrong" on /admin/bug-reports):
// the gate knew only one of Merlin's accounts and every failure was thrown
// into apiGuard, which flattens thrown errors into a generic 500. Now the
// gate knows both accounts (lib/bug-reports.js, ARES pattern) and every
// known failure answers honestly with its real status. A missing
// bug_reports table answers 503 code 'bug_reports_table_missing' until
// supabase/bug-reports-setup.sql runs on Merlin's green light.
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireUser } from '@/lib/wallet/server';
import {
  BUG_REPORT_STATUSES, isMerlinEmail, isMissingTableError,
  TABLE_MISSING_CODE, TABLE_MISSING_MESSAGE,
} from '@/lib/bug-reports';

const STATUSES = new Set(BUG_REPORT_STATUSES);

function clean(v, max) {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length > max ? s.slice(0, max) : s;
}

function fail(status, error, code) {
  return Response.json({ ok: false, error, ...(code ? { code } : {}) }, { status });
}

function tableMissing() {
  return fail(503, TABLE_MISSING_MESSAGE, TABLE_MISSING_CODE);
}

// Merlin-only, both his accounts. Returns { user } or { response } —
// an honest 401/403 the page can show verbatim, never a flattened 500.
async function requireMerlin(req, admin) {
  let user;
  try {
    user = await requireUser(req, admin);
  } catch (e) {
    return { response: fail(e.status || 401, 'Sign in with one of Merlin\u2019s accounts to open the bug-report inbox.') };
  }
  if (!isMerlinEmail(user)) {
    return {
      response: fail(403, `This inbox is Merlin-only. You are signed in as ${user.email || 'an account without an email'} — switch accounts and try again.`),
    };
  }
  return { user };
}

export const POST = apiGuard(async function POST(req) {
  const admin = await getServiceClient();
  if (!admin) return fail(503, 'The bug report service is not connected yet.', 'not_connected');

  let body = {};
  try { body = await req.json(); } catch { /* validated below */ }

  const description = clean(body.description, 4000);
  if (!description) return fail(400, 'Please describe what went wrong.');

  // Best effort: attach the reporter's account when they're signed in.
  let userId = null;
  try {
    const user = await requireUser(req, admin);
    userId = user.id || null;
  } catch {
    // Anonymous reports are fine — the bug still counts.
  }

  const { data, error } = await admin.from('bug_reports').insert({
    user_id: userId,
    page_url: clean(body.page_url, 2000),
    description,
    steps: clean(body.steps, 4000),
    user_agent: clean(body.user_agent, 1000),
    viewport: clean(body.viewport, 50),
    status: 'open',
  }).select('id, created_at').single();

  if (error) {
    if (isMissingTableError(error)) {
      // Honest degrade: the report was NOT saved. Never fake a send.
      return fail(503, 'Bug reports are not set up in the database yet, so this report could not be saved. Please try again later.', TABLE_MISSING_CODE);
    }
    console.error('bug-report insert failed:', error.message || error);
    return fail(502, 'Could not save the bug report. Please try again.');
  }

  return Response.json({ ok: true, id: data.id, created_at: data.created_at });
});

export const GET = apiGuard(async function GET(req) {
  const admin = await getServiceClient();
  if (!admin) return fail(503, 'The bug report service is not connected yet.', 'not_connected');
  const gate = await requireMerlin(req, admin);
  if (gate.response) return gate.response;

  const url = new URL(req.url);
  const status = url.searchParams.get('status');
  const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get('limit') || '100', 10) || 100));

  let q = admin
    .from('bug_reports')
    .select('id, user_id, page_url, description, steps, user_agent, viewport, status, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (status && STATUSES.has(status)) q = q.eq('status', status);

  const { data, error } = await q;
  if (error) {
    if (isMissingTableError(error)) return tableMissing();
    console.error('bug-report list failed:', error.message || error);
    return fail(502, 'Could not load bug reports. Please try again.');
  }

  // Attach reporter emails for Merlin's review (best effort, deduped).
  const emailByUserId = new Map();
  const rows = [];
  for (const r of data || []) {
    let email = '';
    if (r.user_id) {
      if (!emailByUserId.has(r.user_id)) {
        try {
          const { data: u } = await admin.auth.admin.getUserById(r.user_id);
          emailByUserId.set(r.user_id, u?.user?.email || '');
        } catch {
          emailByUserId.set(r.user_id, '');
        }
      }
      email = emailByUserId.get(r.user_id);
    }
    rows.push({ ...r, reporter_email: email });
  }

  const { count: openCount, error: countError } = await admin
    .from('bug_reports')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'open');

  return Response.json({
    ok: true,
    reports: rows,
    // null (not a fake 0) when the count itself could not be read.
    open_count: countError ? null : (openCount ?? 0),
  });
});

export const PATCH = apiGuard(async function PATCH(req) {
  const admin = await getServiceClient();
  if (!admin) return fail(503, 'The bug report service is not connected yet.', 'not_connected');
  const gate = await requireMerlin(req, admin);
  if (gate.response) return gate.response;

  let body = {};
  try { body = await req.json(); } catch { /* validated below */ }

  const id = clean(body.id, 100);
  const status = clean(body.status, 20);
  if (!id || !STATUSES.has(status)) {
    return fail(400, 'A valid report id and status are required.');
  }

  const { data, error } = await admin
    .from('bug_reports')
    .update({ status })
    .eq('id', id)
    .select('id');
  if (error) {
    if (isMissingTableError(error)) return tableMissing();
    console.error('bug-report update failed:', error.message || error);
    return fail(502, 'Could not update the bug report. Please try again.');
  }
  if (!data || data.length === 0) return fail(404, 'That report no longer exists.');

  return Response.json({ ok: true, id, status });
});
