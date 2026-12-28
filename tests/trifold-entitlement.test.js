// tests/trifold-entitlement.test.js
// Run: node tests/trifold-entitlement.test.js — no network.
// Entitlement is server-verified from the webhook-written row:
// trialing (unexpired) or active = entitled, everything else is not.
import { isEntitledRow } from '../lib/trifold/entitlement.js';

let passed = 0, failed = 0;
function t(name, cond) { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } }

const now = new Date('2026-12-27T00:00:00Z');
t('no row = not entitled', isEntitledRow(null, now) === false);
t('active = entitled', isEntitledRow({ status: 'active' }, now) === true);
t('trialing unexpired = entitled', isEntitledRow({ status: 'trialing', trial_ends_at: '2027-03-28T00:00:00Z' }, now) === true);
t('trialing expired = not entitled', isEntitledRow({ status: 'trialing', trial_ends_at: '2026-12-01T00:00:00Z' }, now) === false);
t('past_due = not entitled', isEntitledRow({ status: 'past_due' }, now) === false);
t('canceled = not entitled', isEntitledRow({ status: 'canceled' }, now) === false);

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
