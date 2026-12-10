// tests/admin-release-destination.test.mjs
// Auditor finding (Dec 10, 2026): the admin release route's `approve`
// action took a body-supplied `connect_account_id` straight to the Stripe
// transfer with no check that it was the withdrawal OWNER's own connected
// account. An arbitrary acct_ id in that field would have sent the owner's
// held funds to a stranger's account. The route must validate the id with
// the same guard the destination route uses — BEFORE any transfer is made.
//
// Route files can't run under plain node (Stripe + `@/` alias), so these
// are source guards on the route file — the pattern this repo uses for
// route-level behaviour (see tests/store-credit-repair.test.mjs).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/api/wallet/admin/release/route.js'), 'utf8');

let passed = 0;
let failed = 0;
function t(name, ok) {
  if (ok) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✖ ${name}`); }
}

t('route imports validatePayoutDestination', src.includes("validatePayoutDestination } from '@/lib/wallet/payout-guards'") || src.includes("validatePayoutDestination,"));
t('route imports getConnectState', src.includes("getConnectState } from '@/lib/connect/server'") || src.includes("getConnectState,"));
t('approve validates the body-supplied id against the owner\'s Connect state',
  src.includes('getConnectState(admin, w.user_id)') &&
  src.includes('validatePayoutDestination(connectAccountId, connectState)'));
t('a failed validation refuses the approve (no transfer is attempted)',
  src.includes('if (!destCheck.ok)') && src.includes('destCheck.error'));
t('validation runs BEFORE the transfer call',
  src.indexOf('validatePayoutDestination(connectAccountId, connectState)') !== -1 &&
  src.indexOf('await stripeTransferTo({') !== -1 &&
  src.indexOf('validatePayoutDestination(connectAccountId, connectState)') < src.indexOf('await stripeTransferTo({'));
t('mark_completed without a transfer id still rests on Merlin\'s word (documented, not hidden)',
  src.includes('transfer_verified: false'));

console.log(`admin-release-destination: ${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
