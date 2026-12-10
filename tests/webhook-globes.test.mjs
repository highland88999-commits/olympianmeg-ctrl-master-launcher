// tests/webhook-globes.test.mjs
// Headless tests for the Greeting Globes webhook fixes (AUDIT R9): one
// idempotency key per globe, checkout reuse instead of a second charge,
// and charge.refunded revocation.
// Run: node tests/webhook-globes.test.mjs (from the repo root).
import {
  globeIdempotencyKey,
  decideGlobeCheckoutReuse,
  decideGlobeRefund,
} from '../lib/greeting-globes/stripe-helpers.js';

let passed = 0;
const failures = [];
function t(name, cond) {
  if (cond) passed++;
  else failures.push(name);
}

// --- One idempotency key per globe: stable, derived from the globe id ---
t('same globe always yields the same key', globeIdempotencyKey('globe-1') === globeIdempotencyKey('globe-1'));
t('key is derived from the globe id', globeIdempotencyKey('abc-123') === 'greeting_globe_abc-123');
t('different globes get different keys', globeIdempotencyKey('globe-1') !== globeIdempotencyKey('globe-2'));
{
  // No wall-clock in the key: two calls a moment apart must agree even
  // if Date.now() moved (the old key embedded Date.now()).
  const before = globeIdempotencyKey('globe-9');
  const start = Date.now();
  while (Date.now() === start) { /* wait for the clock to tick */ }
  t('key does not depend on the clock', globeIdempotencyKey('globe-9') === before);
}

// --- decideGlobeCheckoutReuse ---
t('unreachable session -> create a fresh one', decideGlobeCheckoutReuse(null).action === 'create');
t('undefined session -> create a fresh one', decideGlobeCheckoutReuse(undefined).action === 'create');
{
  const r = decideGlobeCheckoutReuse({ id: 'cs_paid', payment_status: 'paid', status: 'complete', url: null });
  t('paid stored session -> settle it inline, do not create', r.action === 'settle_paid');
}
{
  const r = decideGlobeCheckoutReuse({ id: 'cs_open', payment_status: 'unpaid', status: 'open', url: 'https://checkout.stripe.test/pay/cs_open' });
  t('open stored session -> reuse its URL', r.action === 'reuse' && r.url === 'https://checkout.stripe.test/pay/cs_open');
}
t('open session with no URL -> create', decideGlobeCheckoutReuse({ payment_status: 'unpaid', status: 'open', url: null }).action === 'create');
t('expired session -> create', decideGlobeCheckoutReuse({ payment_status: 'unpaid', status: 'expired', url: 'https://checkout.stripe.test/pay/cs_old' }).action === 'create');
t('complete but unpaid session -> create', decideGlobeCheckoutReuse({ payment_status: 'unpaid', status: 'complete', url: null }).action === 'create');

// --- decideGlobeRefund ---
const fullCharge = { id: 'ch_1', amount: 100, amount_refunded: 100, payment_intent: 'pi_1' };
const globeSession = { id: 'cs_1', metadata: { surface: 'greeting-globes', globe_id: 'globe-1', user_id: 'user-1' } };
{
  const r = decideGlobeRefund({ charge: fullCharge, session: globeSession });
  t('full refund of a globe -> revoke it', r.action === 'revoke' && r.globeId === 'globe-1');
}
{
  const r = decideGlobeRefund({
    charge: { ...fullCharge, payment_intent: { id: 'pi_1' } },
    session: globeSession,
  });
  t('payment_intent as an object still revokes', r.action === 'revoke' && r.globeId === 'globe-1');
}
t('charge with no payment intent -> ignore', decideGlobeRefund({ charge: { amount: 100, amount_refunded: 100 }, session: globeSession }).action === 'ignore');
{
  const r = decideGlobeRefund({ charge: { ...fullCharge, amount_refunded: 50 }, session: globeSession });
  t('partial refund -> ignore (globe stays paid)', r.action === 'ignore' && r.reason === 'partial_refund');
}
{
  const r = decideGlobeRefund({ charge: fullCharge, session: null });
  t('full refund but no session found -> ignore', r.action === 'ignore' && r.reason === 'no_session');
}
{
  const r = decideGlobeRefund({ charge: fullCharge, session: { metadata: { surface: 'store', globe_id: 'globe-1' } } });
  t('foreign surface -> ignore', r.action === 'ignore' && r.reason === 'foreign_surface');
}
{
  const r = decideGlobeRefund({ charge: fullCharge, session: { metadata: { surface: 'greeting-globes' } } });
  t('session with no globe id -> ignore', r.action === 'ignore' && r.reason === 'missing_globe');
}

if (failures.length) {
  console.log(`webhook-globes: ${passed} passed, ${failures.length} failed`);
  for (const name of failures) console.log(`FAIL: ${name}`);
  process.exit(1);
}
console.log(`webhook-globes: ${passed} passed, 0 failed`);
