// lib/greeting-globes/stripe-helpers.js
// Pure Stripe decisions for Greeting Globes: one idempotency key per
// globe, the checkout-reuse decision, and the refund decision. No I/O,
// no framework dependencies — fully headless-testable. The checkout and
// webhook routes do the Stripe/DB calls and ask these helpers what to do.

/**
 * The idempotency key for a globe's checkout. Stable — derived from the
 * globe id only, never from Date.now() — so a second checkout attempt
 * for the same globe replays the first session instead of minting a
 * second payable session (and a second charge) for one globe.
 */
export function globeIdempotencyKey(globeId) {
  return `greeting_globe_${globeId}`;
}

/**
 * What to do when a globe already has a Stripe session id stored.
 * `session` is the retrieved Checkout Session, or null when Stripe
 * could not return it (in which case creating is safe: the stable
 * idempotency key replays the original session when it still exists).
 *
 *   - { action: 'reuse', url }       — the stored session is still open
 *     and payable: send the buyer back to it, create nothing.
 *   - { action: 'settle_paid' }     — Stripe says the stored session is
 *     paid but the globe was never marked paid: settle it inline, then
 *     tell the buyer it is already paid for.
 *   - { action: 'create' }          — the old session expired, failed,
 *     or is unreachable: mint a fresh one.
 */
export function decideGlobeCheckoutReuse(session) {
  if (!session) return { action: 'create' };
  if (session.payment_status === 'paid') return { action: 'settle_paid' };
  if (session.status === 'open' && typeof session.url === 'string' && session.url) {
    return { action: 'reuse', url: session.url };
  }
  return { action: 'create' };
}

/**
 * What to do with a `charge.refunded` event. `charge` is the event's
 * charge object; `session` is the Checkout Session found for the
 * charge's payment intent, or null when none was found.
 *
 * Only a FULL refund revokes the globe: the share token is cleared (the
 * friend's link stops working) and the globe becomes unpaid and
 * buyable again. A partial refund leaves the globe paid — a $1.00
 * globe has no meaningful partial refund, and revoking on a partial
 * would take the gift away over pennies.
 *
 *   - { action: 'revoke', globeId }  — full refund of a Greeting Globe.
 *   - { action: 'ignore', reason }   — anything else (foreign charge,
 *     partial refund, no session found, no globe on the session).
 */
export function decideGlobeRefund({ charge, session }) {
  const paymentIntent =
    typeof charge?.payment_intent === 'string'
      ? charge.payment_intent
      : charge?.payment_intent?.id || null;
  if (!paymentIntent) return { action: 'ignore', reason: 'no_payment_intent' };
  const amount = Number(charge?.amount);
  const refunded = Number(charge?.amount_refunded);
  if (!Number.isFinite(amount) || !Number.isFinite(refunded) || refunded < amount) {
    return { action: 'ignore', reason: 'partial_refund' };
  }
  if (!session) return { action: 'ignore', reason: 'no_session' };
  const meta = session?.metadata || {};
  if (meta.surface !== 'greeting-globes') return { action: 'ignore', reason: 'foreign_surface' };
  if (!meta.globe_id) return { action: 'ignore', reason: 'missing_globe' };
  return { action: 'revoke', globeId: meta.globe_id };
}
