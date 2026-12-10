// tests/store-credit-repair.test.mjs — Seller-margin auto-credit repair
// (Dec 10, 2026). The store webhook's paid path used to swallow a failed
// creator credit (non-fatal log) and the duplicate branch returned early,
// so a credit dropped by a transient failure was lost forever. The repair:
// a credit failure answers 500 (Stripe retries) and a duplicate delivery
// re-runs the credit + fulfilment (both idempotent). The route imports
// Stripe + the @/ alias, so plain node cannot execute it; these are
// source guards on the route file, the pattern this repo uses for
// route-level behaviour (see tests/webhook-wallet.test.mjs).
// Run: node tests/store-credit-repair.test.mjs (from the repo root).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/api/store/webhook/route.js'), 'utf8');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// The duplicate branch re-runs the credit before returning 200.
const dupStart = src.indexOf("if (settled.outcome === 'duplicate')");
const dupEnd = src.indexOf('return Response.json({ ok: true, duplicate: true });', dupStart);
const dupBlock = src.slice(dupStart, dupEnd);
t('duplicate branch re-runs creditCreatorSale', dupBlock.includes('creditCreatorSale(admin, stripe, session)'));
t('duplicate branch re-runs fulfilment (guarded by printful_order_id)', dupBlock.includes('fulfillPaidOrder(admin, session, meta, settled.orderId)'));
t('duplicate branch logs a repaired credit', dupBlock.includes('repaired a dropped creator payout'));

// The paid path no longer swallows a credit failure.
t('no non-fatal swallow of a credit failure', !src.includes('creator payout failed (non-fatal)'));
t('credit failure is documented as 500-so-Stripe-retries', src.includes('NOT') && src.includes('swallowed') && src.includes('answers 500'));

// The credit itself is idempotent (the guard the repair relies on).
const payouts = readFileSync(join(root, 'lib/store/creator-payouts.js'), 'utf8');
t('credit is idempotent on the session id', payouts.includes("store-creator:sale:") && payouts.includes('reference'));

console.log(`store-credit-repair: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
