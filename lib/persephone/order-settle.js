// lib/persephone/order-settle.js
// Persephone ticket order settlement — the flip-or-insert core of the
// Persephone webhook (app/api/persephone/webhook/route.js), extracted so
// it is headlessly testable.
//
// The old webhook only flipped an existing pending_payment row: when the
// best-effort pending insert at checkout had failed, the update matched
// 0 rows, the webhook logged "already handled" and returned 200 — the
// buyer was charged and there was NO ticket record anywhere. Persephone
// was the worse case of this hole (AUDIT R4). This helper fixes it:
//   - flips an existing pending_payment row to paid (the claim — a Stripe
//     redelivery can never flip twice),
//   - returns { outcome: 'duplicate' } when the row is already paid
//     (existing duplicate-delivery behavior: 200, no second fulfilment),
//   - inserts the order from session metadata when no pending row exists
//     (insert-if-absent), so the caller can fulfil it in the same delivery,
//   - THROWS on any DB failure (missing table included — persephone_orders
//     is DRAFT in supabase/persephone.sql until Merlin runs the
//     consolidated SQL, so a missing table must 500 and retry, never 200),
//     on unbuildable metadata, or on a row in an unexpected status.
//
// persephone_orders columns (supabase/persephone.sql): id, ticket_id
// ('ga' | 'front' | 'vip'), qty (1–8), total_cents (>= 0), currency,
// status ('pending_payment' | 'paid' | 'refunded' | 'cancelled'),
// stripe_session_id, amount_paid_cents, customer_notes, created_at,
// paid_at. There is NO unique constraint on stripe_session_id: the flip
// is the idempotency claim for the normal path, and the insert path
// re-reads before inserting; a concurrent double-insert on the same
// session is still theoretically possible until a unique constraint
// lands (SQL, not this file).

import { getTicket, MAX_QTY } from './tickets.js';

function goldNoteFromMeta(meta) {
  const gold = Number(meta?.gold_applied_gold) || 0;
  const cents = Number(meta?.gold_applied_cents) || 0;
  if (gold <= 0 || cents <= 0) return null;
  return `Gold applied: ${gold.toLocaleString('en-US')} gold (-$${(cents / 100).toFixed(2)}).`;
}

/**
 * Settle a paid Persephone checkout session. See the header for the contract.
 * @param {object} admin service-role Supabase client
 * @param {object} session paid Stripe checkout session (payment_status === 'paid')
 * @returns {{ outcome: 'paid'|'duplicate'|'inserted', orderId: string }}
 */
export async function settlePersephoneOrder(admin, session) {
  if (!admin) throw new Error('service client unavailable');
  const meta = session?.metadata || {};
  const sessionId = session?.id;
  if (!sessionId) throw new Error('missing session id');

  // Claim: only flip pending -> paid. Repeat deliveries are safe.
  const { data, error } = await admin
    .from('persephone_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      amount_paid_cents: typeof session.amount_total === 'number' ? session.amount_total : null,
      stripe_session_id: sessionId,
    })
    .eq('stripe_session_id', sessionId)
    .eq('status', 'pending_payment')
    .select('id');
  if (error) throw error;
  if (data && data.length > 0) {
    return { outcome: 'paid', orderId: data[0].id };
  }

  // No flip: duplicate delivery, or the pending row never existed.
  const { data: existing, error: readError } = await admin
    .from('persephone_orders')
    .select('id, status')
    .eq('stripe_session_id', sessionId)
    .maybeSingle();
  if (readError) throw readError;
  if (existing) {
    if (existing.status === 'paid') {
      return { outcome: 'duplicate', orderId: existing.id };
    }
    throw new Error(
      `Persephone order ${existing.id} has unexpected status '${existing.status}' ` +
        `for paid session ${sessionId}; needs investigation.`
    );
  }

  // Insert-if-absent: rebuild the order from the server-stamped session
  // metadata (the old checkout route stamped ticket_id + qty there).
  // Legacy sessions only — new tickets are artist-priced in PerSymphony.
  // The ticket id and qty are re-validated against the legacy ids — a
  // session whose metadata cannot rebuild a valid row throws, so Stripe
  // retries while the session is investigated instead of recording a
  // ticket that can never be honored.
  const ticket = getTicket(meta.ticket_id);
  const qty = Number(meta.qty);
  if (!ticket || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    throw new Error(
      `Persephone session ${sessionId} has no pending order and its metadata ` +
        `cannot rebuild one (ticket_id=${String(meta.ticket_id)}, qty=${String(meta.qty)}); ` +
        `needs investigation.`
    );
  }
  if (typeof session.amount_total !== 'number' || session.amount_total < 0) {
    throw new Error(
      `Persephone session ${sessionId} has no pending order and no charged amount; needs investigation.`
    );
  }
  const { data: inserted, error: insertError } = await admin
    .from('persephone_orders')
    .insert([
      {
        ticket_id: ticket.id,
        qty,
        total_cents: session.amount_total,
        currency: 'usd',
        status: 'paid',
        stripe_session_id: sessionId,
        amount_paid_cents: session.amount_total,
        customer_notes: goldNoteFromMeta(meta),
      },
    ])
    .select('id')
    .single();
  if (insertError) {
    // A concurrent delivery may have inserted first: re-read before failing.
    const { data: raced, error: rereadError } = await admin
      .from('persephone_orders')
      .select('id, status')
      .eq('stripe_session_id', sessionId)
      .maybeSingle();
    if (!rereadError && raced && raced.status === 'paid') {
      return { outcome: 'duplicate', orderId: raced.id };
    }
    throw insertError;
  }
  if (!inserted) {
    throw new Error(`Persephone order insert for session ${sessionId} returned no row.`);
  }
  return { outcome: 'inserted', orderId: inserted.id };
}
