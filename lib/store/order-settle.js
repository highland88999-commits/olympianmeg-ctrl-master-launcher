// lib/store/order-settle.js
// Store order settlement — the flip-or-insert core of the store webhook
// (app/api/store/webhook/route.js), extracted so it is headlessly testable.
//
// The old webhook only flipped an existing pending_payment row: when the
// best-effort pending insert at checkout had failed (table missing, RLS,
// transient error), the update matched 0 rows, the webhook logged
// "already handled" and returned 200 — money taken, order never marked
// paid, never fulfilled, Stripe never retries. This helper fixes that
// (AUDIT R4):
//   - flips an existing pending_payment row to paid (the claim — a Stripe
//     redelivery can never flip twice),
//   - returns { outcome: 'duplicate' } when the row is already paid or
//     fulfilled (existing duplicate-delivery behavior: 200, no second
//     fulfilment),
//   - inserts the order from session metadata when no pending row exists
//     (insert-if-absent), so the caller can fulfil it in the same delivery,
//   - THROWS on any DB failure (missing table included) or on a row in an
//     unexpected status, so the caller answers 500 and Stripe retries.
//     Never 200 for a failed fulfilment.
//
// store_orders columns (supabase/store.sql): id, user_id, stripe_session_id
// (UNIQUE — a concurrent double-insert surfaces as a unique violation and
// the re-read below resolves it to 'duplicate'), product_name, price_id,
// amount_cents, currency, size, printful_product_id, printful_variant_id,
// shipping jsonb, status ('pending_payment' | 'paid' | 'fulfilled' |
// 'refunded' | 'cancelled'), printful_order_id, customer_notes, created_at,
// paid_at, fulfilled_at.

function goldNoteFromMeta(meta) {
  const gold = Number(meta?.gold_applied_gold) || 0;
  const cents = Number(meta?.gold_applied_cents) || 0;
  if (gold <= 0 || cents <= 0) return null;
  return `Gold applied: ${gold.toLocaleString('en-US')} gold (-$${(cents / 100).toFixed(2)}).`;
}

/**
 * Settle a paid store checkout session. See the header for the contract.
 * @param {object} admin service-role Supabase client
 * @param {object} session paid Stripe checkout session (payment_status === 'paid')
 * @returns {{ outcome: 'paid'|'duplicate'|'inserted', orderId: string }}
 */
export async function settleStoreOrder(admin, session) {
  if (!admin) throw new Error('service client unavailable');
  const meta = session?.metadata || {};
  const sessionId = session?.id;
  if (!sessionId) throw new Error('missing session id');

  // Claim: only flip pending -> paid. Repeat deliveries are safe.
  const { data, error } = await admin
    .from('store_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      amount_cents: typeof session.amount_total === 'number' ? session.amount_total : undefined,
      stripe_session_id: sessionId,
      size: meta.size || undefined,
      // Shipping address for Printful: prefer shipping_details (the
      // address the buyer gave FOR SHIPPING) over the billing address in
      // customer_details.
      shipping: session.shipping_details || session.customer_details?.address || undefined,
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
    .from('store_orders')
    .select('id, status')
    .eq('stripe_session_id', sessionId)
    .maybeSingle();
  if (readError) throw readError;
  if (existing) {
    if (existing.status === 'paid' || existing.status === 'fulfilled') {
      return { outcome: 'duplicate', orderId: existing.id };
    }
    throw new Error(
      `Store order ${existing.id} has unexpected status '${existing.status}' ` +
        `for paid session ${sessionId}; needs investigation.`
    );
  }

  // Insert-if-absent: rebuild the order from the server-stamped session
  // metadata (the checkout route stamps product/variant ids, size and
  // gold note there). Without a charged amount there is no safe row to
  // write: throw so Stripe retries while the session is investigated.
  if (typeof session.amount_total !== 'number') {
    throw new Error(
      `Store session ${sessionId} has no pending order and no charged amount; needs investigation.`
    );
  }
  const { data: inserted, error: insertError } = await admin
    .from('store_orders')
    .insert([
      {
        user_id: null,
        stripe_session_id: sessionId,
        product_name: (
          typeof meta.product_name === 'string' && meta.product_name
            ? meta.product_name
            : 'Store order'
        ).slice(0, 200),
        price_id: null,
        amount_cents: session.amount_total,
        currency:
          typeof session.currency === 'string' && session.currency ? session.currency : 'cad',
        size: meta.size || null,
        printful_product_id: meta.printful_product_id || null,
        printful_variant_id: meta.printful_variant_id || null,
        shipping: session.shipping_details || session.customer_details?.address || null,
        status: 'paid',
        paid_at: new Date().toISOString(),
        customer_notes: goldNoteFromMeta(meta),
      },
    ])
    .select('id')
    .single();
  if (insertError) {
    // A concurrent delivery may have inserted first (stripe_session_id is
    // unique): re-read before failing.
    const { data: raced, error: rereadError } = await admin
      .from('store_orders')
      .select('id, status')
      .eq('stripe_session_id', sessionId)
      .maybeSingle();
    if (!rereadError && raced && (raced.status === 'paid' || raced.status === 'fulfilled')) {
      return { outcome: 'duplicate', orderId: raced.id };
    }
    throw insertError;
  }
  if (!inserted) {
    throw new Error(`Store order insert for session ${sessionId} returned no row.`);
  }
  return { outcome: 'inserted', orderId: inserted.id };
}
