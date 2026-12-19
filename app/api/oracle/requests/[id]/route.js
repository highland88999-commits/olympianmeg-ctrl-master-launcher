// app/api/oracle/requests/[id]/route.js
// PATCH /api/oracle/requests/:id
//   Merlin-only review actions (both Merlin accounts + PIN, server-enforced):
//   { action: 'approve', note? }              pending  -> approved
//   { action: 'decline', note }               pending  -> declined (note required)
//   { action: 'build', program_slug, note? }  approved -> built
export const dynamic = 'force-dynamic';

import { apiGuard } from '@/lib/api-guard';
import { getServiceClient, requireReviewer, requireOwnerPin } from '@/lib/oracle/server';
import { oracleTransition } from '@/lib/oracle/constants';

export const PATCH = apiGuard(async function PATCH(req, ctx) {
  const admin = await getServiceClient();
  if (!admin) throw new Error('The request service is not connected yet.');
  try {
    const reviewer = await requireReviewer(req, admin);
    requireOwnerPin(req, reviewer);
  } catch (err) {
    return Response.json(
      { ok: false, error: err?.message || 'Not allowed.', code: err?.code || null },
      { status: err?.status === 403 ? 403 : 401 }
    );
  }

  const params = await ctx.params;
  const id = String(params?.id || '').trim();
  if (!id) return Response.json({ ok: false, error: 'Missing request id.' }, { status: 400 });

  let body = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: 'Send an action.' }, { status: 400 });
  }
  const action = String(body.action || '').trim();
  const note = String(body.note || '').trim().slice(0, 2000);
  const programSlug = String(body.program_slug || '').trim().toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  if (action === 'decline' && !note) {
    return Response.json({ ok: false, error: 'Give a short reason — the requester sees your note.' }, { status: 400 });
  }
  if (action === 'build' && !programSlug) {
    return Response.json({ ok: false, error: 'Link the live program: send its program_slug.' }, { status: 400 });
  }

  const { data: current, error: loadErr } = await admin
    .from('oracle_requests')
    .select('id, status')
    .eq('id', id)
    .maybeSingle();
  if (loadErr || !current) {
    return Response.json({ ok: false, error: 'Request not found.' }, { status: 404 });
  }
  const t = oracleTransition(action, current.status);
  if (!t.ok) return Response.json({ ok: false, error: t.error }, { status: 409 });

  const patch = {
    status: t.to,
    reviewer_note: note,
    reviewed_at: new Date().toISOString(),
  };
  if (action === 'build') patch.program_slug = programSlug;

  // Guard the transition in the UPDATE itself: a double-tap or a second
  // reviewer cannot move a row that already changed state.
  const { data, error } = await admin
    .from('oracle_requests')
    .update(patch)
    .eq('id', id)
    .eq('status', current.status)
    .select('*')
    .maybeSingle();
  if (error) return Response.json({ ok: false, error: 'Could not update the request. Try again.' }, { status: 500 });
  if (!data) return Response.json({ ok: false, error: 'That request just changed state — reload the queue.' }, { status: 409 });
  return Response.json({ ok: true, request: data });
});
