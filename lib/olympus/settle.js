// lib/olympus/settle.js
// Olympus merch order settlement — shared by the Stripe webhook
// (app/api/olympus/webhook/route.js) and the return-trip confirm route
// (app/api/olympus/checkout/confirm/route.js).
//
// Fulfilment model (Merlin's decision, Dec 10 2026): Olympus merch is
// fulfilled MANUALLY after email confirmation — the store page already
// promises "Ships after email confirmation" and order requests already
// flow through the Supabase dashboard (supabase/olympus.sql: "fulfillment
// happens in the Supabase dashboard"). There is no Printful step here:
// Olympus sessions carry no Printful variant metadata and no shipping
// address collection, so routing them through the store webhook's
// Printful fulfilment would only mark them 'failed'. The webhook's job
// is to make a paid order VISIBLE and UNMISSABLE in that queue: status
// 'paid' plus an AWAITING FULFILMENT marker in customer_notes (and the
// buyer's email from the Stripe session, so Merlin can reach them
// without opening Stripe). No shipping flow and no notify step are
// invented here; who ships / who is emailed is still Merlin's call.
//
// settleOlympusOrder(admin, session):
//   - flips an existing pending_payment row to paid (the claim — a Stripe
//     redelivery can never flip twice),
//   - returns { outcome: 'duplicate' } when the row is already paid,
//   - inserts the order from session metadata when no pending row exists
//     (insert-if-absent — a failed best-effort pending insert at checkout
//     must never mean money taken and no order),
//   - THROWS on any DB failure (missing table included) so the caller
//     answers 500 and Stripe retries. Never 200 for a failed fulfilment.
//
// olympus_orders columns (supabase/olympus.sql): id, customer_name,
// customer_email (null or 3–120 chars — never ''), customer_notes
// (<= 500 chars), items jsonb, total_cents, currency, status
// ('requested' | 'pending_payment' | 'paid' | 'fulfilled' | 'cancelled'),
// stripe_session_id, created_at. There is NO paid_at column and NO unique
// constraint on stripe_session_id: the flip is the idempotency claim for
// the normal path, and the insert path re-reads before inserting; a
// concurrent double-insert on the same session is still theoretically
// possible until a unique constraint lands (SQL, not this file).

import { getProduct, PRICE_CENTS } from './products.js';

/** Marker written on every paid Olympus row so the fulfilment queue shows it. */
export const OLYMPUS_FULFILMENT_MARKER =
  'AWAITING FULFILMENT — paid via Stripe; email the buyer to confirm items + shipping.';

/** Compact per-line spec for Stripe session metadata (values cap at 500 chars). */
export function encodeOlympusItems(lines) {
  if (!Array.isArray(lines)) return '';
  return lines.map((l) => `${l.productId}:${l.size}:${l.qty}`).join(';');
}

/**
 * Rebuild full order lines from a compact spec, re-priced from the
 * server-side catalog (never trusted from the client). Unknown product
 * ids (removed from the catalog since checkout) keep their id/size/qty
 * without a name, so the row is still recorded. Returns null when the
 * spec is missing or malformed.
 */
export function decodeOlympusItems(spec) {
  if (typeof spec !== 'string' || !spec.trim()) return null;
  const lines = [];
  for (const part of spec.split(';')) {
    const [idRaw, size, qtyRaw] = part.split(':');
    const qty = Number(qtyRaw);
    if (!idRaw || !size || !Number.isInteger(qty) || qty < 1) return null;
    const product = getProduct(idRaw);
    if (product) {
      lines.push({
        productId: product.id,
        name: product.name,
        size,
        qty,
        unitCents: PRICE_CENTS,
        lineTotalCents: PRICE_CENTS * qty,
      });
    } else {
      lines.push({ productId: Number(idRaw) || idRaw, size, qty });
    }
  }
  return lines.length ? lines : null;
}

function goldNoteFromMeta(meta) {
  const gold = Number(meta?.gold_applied_gold) || 0;
  const cents = Number(meta?.gold_applied_cents) || 0;
  if (gold <= 0 || cents <= 0) return null;
  return `Gold applied: ${gold.toLocaleString('en-US')} gold (-$${(cents / 100).toFixed(2)}).`;
}

/** customer_notes for a paid row: any gold note, then the fulfilment marker. */
export function olympusOrderNote(meta) {
  const parts = [];
  const goldNote = goldNoteFromMeta(meta);
  if (goldNote) parts.push(goldNote);
  parts.push(OLYMPUS_FULFILMENT_MARKER);
  return parts.join(' ').slice(0, 500);
}

/**
 * Settle a paid Olympus checkout session. See the header for the contract.
 * @param {object} admin service-role Supabase client
 * @param {object} session paid Stripe checkout session (payment_status === 'paid')
 * @returns {{ outcome: 'paid'|'duplicate'|'inserted', orderId: string }}
 */
export async function settleOlympusOrder(admin, session) {
  if (!admin) throw new Error('service client unavailable');
  const meta = session?.metadata || {};
  const sessionId = session?.id;
  if (!sessionId) throw new Error('missing session id');
  const note = olympusOrderNote(meta);
  const email =
    typeof session?.customer_details?.email === 'string' && session.customer_details.email
      ? session.customer_details.email
      : null;

  // Claim: only flip pending -> paid. Repeat deliveries are safe.
  const { data, error } = await admin
    .from('olympus_orders')
    .update({
      status: 'paid',
      stripe_session_id: sessionId,
      ...(email ? { customer_email: email } : {}),
      customer_notes: note,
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
    .from('olympus_orders')
    .select('id, status')
    .eq('stripe_session_id', sessionId)
    .maybeSingle();
  if (readError) throw readError;
  if (existing) {
    if (existing.status === 'paid' || existing.status === 'fulfilled') {
      return { outcome: 'duplicate', orderId: existing.id };
    }
    throw new Error(
      `Olympus order ${existing.id} has unexpected status '${existing.status}' ` +
        `for paid session ${sessionId}; needs investigation.`
    );
  }

  // Insert-if-absent: rebuild the order from the server-stamped session
  // metadata. total_cents stays the server-priced order total (NOT the
  // charged amount — gold may have discounted the charge; the gold note
  // records that). Without a rebuildable spec there is no safe row to
  // write: throw so Stripe retries while the session is investigated.
  const lines = decodeOlympusItems(meta.items);
  const metaTotal = Number(meta.total_cents);
  const totalCents =
    Number.isInteger(metaTotal) && metaTotal >= 0
      ? metaTotal
      : typeof session.amount_total === 'number'
        ? session.amount_total
        : null;
  const currency =
    typeof meta.currency === 'string' && meta.currency
      ? meta.currency
      : typeof session.currency === 'string' && session.currency
        ? session.currency
        : 'cad';
  if (!lines || totalCents == null) {
    throw new Error(
      `Olympus session ${sessionId} has no pending order and its metadata ` +
        `cannot rebuild one; needs investigation.`
    );
  }
  const { data: inserted, error: insertError } = await admin
    .from('olympus_orders')
    .insert([
      {
        customer_name: 'card checkout',
        customer_email: email,
        customer_notes: note,
        items: lines,
        total_cents: totalCents,
        currency,
        status: 'paid',
        stripe_session_id: sessionId,
      },
    ])
    .select('id')
    .single();
  if (insertError) {
    // A concurrent delivery may have inserted first: re-read before failing.
    const { data: raced, error: rereadError } = await admin
      .from('olympus_orders')
      .select('id, status')
      .eq('stripe_session_id', sessionId)
      .maybeSingle();
    if (!rereadError && raced && (raced.status === 'paid' || raced.status === 'fulfilled')) {
      return { outcome: 'duplicate', orderId: raced.id };
    }
    throw insertError;
  }
  if (!inserted) {
    throw new Error(`Olympus order insert for session ${sessionId} returned no row.`);
  }
  return { outcome: 'inserted', orderId: inserted.id };
}
