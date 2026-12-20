// app/api/billboard-requests/subscribe/route.js
// POST { requestId } — activate a billboard subscription from wallet
// credit. Order of gates (all server-side, all fail closed):
//   1. The request must exist, belong to the caller, and be `approved`
//      (Merlin assigned a billboard number at approval).
//   2. No existing subscription for this request (replays return the
//      existing one — never a double charge).
//   3. OWNERSHIP CAP: the caller must not already hold a billboard
//      (active or paused subscription, solo or rotating) on the
//      assigned billboard's satellite. Violation → 409 + plain message.
//   4. Wallet credit must cover one month at the LIVE tier price
//      (base $10 rotating / $100 solo CAD; million tier $50/$200 once
//      registered users reach 1,000,000 — the tier comes from the
//      cached price state, never from the client). Short → 402 +
//      shortfall, and the UI prompts Load Wallet. No card is ever
//      auto-charged.
// On success: the subscription row is created FIRST, then the first
// month is debited from credit (idempotent on the request id). The
// old order — debit before insert — left a crash window: a failed
// insert spent the credit with no subscription row, and a retry hit
// a 409 dead-end. Now a failed insert moves no money at all, and a
// failed debit deletes the just-created row (compensating rollback),
// so the purchase is either whole or nothing. A retry after a
// pre-fix orphan debit (money moved, no row) is repaired, not
// rejected: the debit is idempotent, so it moves nothing twice, and
// the retry completes the subscription instead of 409ing.
// A request left `status='subscribed'` with no subscription row
// (the old crash window) is repairable the same way. A subscription
// row that was inserted but never paid (a crash in the one gap
// between insert and debit) is stale after 10 minutes: a retry
// deletes it and buys cleanly instead of replaying an unpaid row.
// On success the request is marked subscribed and the ad is staged
// into the manager's billboard_queue for Merlin to Send (best-effort:
// a missing queue table never fails the purchase — the subscription
// still stands and the receipt says the queue is pending setup, so
// Merlin can wire the manifest directly on his word).
// Resume and renew-cron self-heal is untouched by this route.

export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { serviceClient, authedUser, isMissingTable, publicSubscription } from '@/lib/billboards/request-server';
import { getOrCreateCreditBalance, debitCadBalance } from '@/lib/billboards/credit';
import { priceForPlan, isValidPlan } from '@/lib/billboards/pricing';
import { getPriceState } from '@/lib/billboards/price-check';
import { capCheck, capMessage, addOneMonth } from '@/lib/billboards/subscriptions';
import { isValidBillboardNumber } from '@/lib/billboards/validate';

// A subscription row older than this with no first-month debit behind
// it is a crashed attempt, not a live twin: safe to delete and repair.
const STALE_ROW_MS = 10 * 60 * 1000;

/** True when the first-month debit for this request landed, false when it provably did not, null when the ledger could not be read. */
async function firstMonthPaid(admin, requestId) {
  try {
    const { data, error } = await admin.from('wallet_credit_transactions')
      .select('id').eq('reference', `billboard-sub-first:${requestId}`).maybeSingle();
    if (error) {
      if (isMissingTable(error)) return null;
      throw new Error(error.message || 'Could not read the credit ledger.');
    }
    return !!data;
  } catch (e) {
    if (isMissingTable(e)) return null;
    throw e;
  }
}

function rowIsStale(row, now = new Date()) {
  const created = Date.parse(row?.created_at || '');
  if (!Number.isFinite(created)) return false;
  return now.getTime() - created > STALE_ROW_MS;
}

export async function POST(req) {
  const admin = await serviceClient();
  if (!admin) return NextResponse.json({ ok: false, error: 'The billboard service is not connected yet.' }, { status: 503 });
  let user;
  try {
    user = await authedUser(req, admin);
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message || 'Sign in to subscribe.' }, { status: e.status || 401 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const { data: requestRow, error: reqErr } = await admin.from('billboard_requests')
    .select('*').eq('id', body?.requestId).maybeSingle();
  if (reqErr) {
    if (isMissingTable(reqErr)) return NextResponse.json({ ok: false, error: 'not_ready' }, { status: 200 });
    return NextResponse.json({ ok: false, error: 'Could not read that request.' }, { status: 502 });
  }
  if (!requestRow || requestRow.user_id !== user.id) {
    return NextResponse.json({ ok: false, error: 'Request not found.' }, { status: 404 });
  }
  // A replay finds its subscription row — but only when the first
  // month was actually paid. A request stuck 'subscribed' with NO row
  // is the old crash window — repairable, not a dead-end: fall
  // through and complete the purchase below instead of 409ing.
  let repairing = false;
  if (requestRow.status === 'subscribed') {
    const { data: existing } = await admin.from('billboard_subscriptions')
      .select('*').eq('request_id', requestRow.id).maybeSingle();
    if (existing) {
      const paid = await firstMonthPaid(admin, requestRow.id);
      if (paid === true) return NextResponse.json({ ok: true, subscription: publicSubscription(existing), queued: null, replay: true });
      if (paid === false && rowIsStale(existing)) {
        // Stale unpaid row (crash between insert and debit): remove it and repair.
        await admin.from('billboard_subscriptions').delete().eq('id', existing.id);
        repairing = true;
      } else if (paid === null) {
        return NextResponse.json({ ok: false, error: 'Could not verify that subscription.' }, { status: 502 });
      } else {
        // Fresh unpaid row: a live twin is mid-purchase — replay it.
        return NextResponse.json({ ok: true, subscription: publicSubscription(existing), queued: null, replay: true });
      }
    } else {
      repairing = true;
    }
  }
  if (requestRow.status !== 'approved' && !repairing) {
    return NextResponse.json({ ok: false, error: `That request is ${requestRow.status} — only approved requests can be subscribed.` }, { status: 409 });
  }
  const billboardNumber = Number(requestRow.assigned_number);
  if (!isValidBillboardNumber(billboardNumber)) {
    return NextResponse.json({ ok: false, error: 'Merlin has not assigned a billboard number to this request yet.' }, { status: 409 });
  }
  if (!isValidPlan(requestRow.plan)) {
    return NextResponse.json({ ok: false, error: 'That request has an unknown plan.' }, { status: 409 });
  }
  // Live tier from the cached price state (base until 1,000,000
  // registered users, million tier after — never a client claim).
  const priceState = await getPriceState(admin);
  const price = priceForPlan(requestRow.plan, priceState.tier);

  // Existing holdings (active + paused count toward the cap).
  const { data: subs, error: subErr } = await admin.from('billboard_subscriptions')
    .select('*').eq('user_id', user.id);
  if (subErr) {
    if (isMissingTable(subErr)) return NextResponse.json({ ok: false, error: 'not_ready' }, { status: 200 });
    return NextResponse.json({ ok: false, error: 'Could not read your subscriptions.' }, { status: 502 });
  }
  const violation = capCheck((subs || []).map((s) => ({
    billboardNumber: s.billboard_number, status: s.status,
  })), billboardNumber);
  if (violation) {
    return NextResponse.json({ ok: false, error: capMessage(violation) }, { status: 409 });
  }

  // Wallet credit must cover one month. No card fallback, ever.
  let creditRow;
  try {
    creditRow = await getOrCreateCreditBalance(admin, user.id);
  } catch (e) {
    if (isMissingTable(e)) return NextResponse.json({ ok: false, error: 'not_ready' }, { status: 200 });
    return NextResponse.json({ ok: false, error: 'Could not read your wallet credit.' }, { status: 502 });
  }
  const balance = Math.round(Number(creditRow.balance_cents) || 0);
  if (balance < price) {
    return NextResponse.json({
      ok: false, error: 'Not enough wallet credit for the first month.',
      needTopUp: true, priceCents: price, balanceCents: balance, shortfallCents: price - balance,
    }, { status: 402 });
  }

  // Fresh re-check: a retry (or a request whose status update failed
  // after a good purchase) finds its subscription row here and replays
  // — unless the row is a stale unpaid one, which is deleted and
  // bought cleanly instead.
  const { data: preExisting } = await admin.from('billboard_subscriptions')
    .select('*').eq('request_id', requestRow.id).maybeSingle();
  if (preExisting) {
    const paid = await firstMonthPaid(admin, requestRow.id);
    if (paid === true) {
      return NextResponse.json({ ok: true, subscription: publicSubscription(preExisting), queued: null, replay: true });
    }
    if (paid === false && rowIsStale(preExisting)) {
      await admin.from('billboard_subscriptions').delete().eq('id', preExisting.id);
      repairing = true;
    } else if (paid === null) {
      return NextResponse.json({ ok: false, error: 'Could not verify that subscription.' }, { status: 502 });
    } else {
      return NextResponse.json({ ok: true, subscription: publicSubscription(preExisting), queued: null, replay: true });
    }
  }

  const now = new Date();
  const periodEnd = addOneMonth(now);
  // INSERT FIRST, debit second. A failed insert moves no money, so the
  // old crash window (debit spent, no row) cannot happen on this path.
  const { data: sub, error: subInsertErr } = await admin.from('billboard_subscriptions').insert({
    user_id: user.id,
    request_id: requestRow.id,
    plan: requestRow.plan,
    billboard_number: billboardNumber,
    company_name: requestRow.company_name,
    link_url: requestRow.link_url,
    creative_type: requestRow.creative_type,
    creative_url: requestRow.creative_url,
    price_cents: price,
    status: 'active',
    period_start: now.toISOString(),
    period_end: periodEnd.toISOString(),
  }).select('*').single();
  if (subInsertErr) {
    return NextResponse.json({ ok: false, error: 'Could not create that subscription.' }, { status: 502 });
  }
  // Concurrent double-submit guard: if two calls inserted a row for
  // this request, the earliest row stands and this one is deleted —
  // the debit below is idempotent on the request id, so only one
  // month is ever charged.
  const { data: dupes } = await admin.from('billboard_subscriptions')
    .select('*').eq('request_id', requestRow.id);
  const sorted = (dupes || []).sort((a, b) =>
    String(a.created_at || '').localeCompare(String(b.created_at || '')) ||
    String(a.id || '').localeCompare(String(b.id || '')));
  if (sorted.length > 1 && sorted[0].id !== sub.id) {
    await admin.from('billboard_subscriptions').delete().eq('id', sub.id);
    return NextResponse.json({ ok: true, subscription: publicSubscription(sorted[0]), queued: null, replay: true });
  }

  let debit;
  try {
    debit = await debitCadBalance(admin, user.id, {
      amountCents: price,
      reference: `billboard-sub-first:${requestRow.id}`,
      reason: `Billboard ${requestRow.plan} subscription, first month, billboard ${billboardNumber}`,
    });
  } catch (e) {
    // Compensating rollback: the subscription must not stand unpaid.
    // (Best-effort delete; if it fails, the row is visible to Merlin
    // and the request stays un-subscribed, so it can be repaired —
    // never silently charged-with-no-subscription.)
    await admin.from('billboard_subscriptions').delete().eq('id', sub.id);
    return NextResponse.json({ ok: false, error: e.message || 'Could not charge wallet credit.' }, { status: 502 });
  }
  // debit.duplicate means a previous attempt already paid (the pre-fix
  // orphan-debit case): the money moved exactly once, and this call
  // completes the subscription instead of dead-ending on a 409.
  const repaired = repairing || !!debit.duplicate;

  await admin.from('billboard_requests').update({ status: 'subscribed' }).eq('id', requestRow.id);

  // Stage into the manager queue for Merlin's Send (best-effort).
  let queued = false;
  let queuePending = false;
  try {
    const { error: qErr } = await admin.from('billboard_queue').insert({
      kind: 'ad',
      billboard_number: billboardNumber,
      company_name: requestRow.company_name,
      link_url: requestRow.link_url,
      creative_type: requestRow.creative_type,
      creative_url: requestRow.creative_url,
      rotation_interval_seconds: 15,
      status: 'staged',
    });
    if (qErr && isMissingTable(qErr)) queuePending = true;
    else if (!qErr) queued = true;
    else queuePending = true;
  } catch {
    queuePending = true;
  }

  return NextResponse.json({
    ok: true,
    subscription: publicSubscription(sub),
    queued,
    queuePending,
    ...(repaired ? { repaired: true } : {}),
  });
}
