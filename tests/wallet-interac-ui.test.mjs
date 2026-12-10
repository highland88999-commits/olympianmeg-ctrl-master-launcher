// tests/wallet-interac-ui.test.mjs — "Payouts → Interac" wallet section
// (Dec 10, 2026). The withdraw-etransfer route's error told users to add
// their Interac email under "Payouts → Interac", but no such section
// existed and no page called the recipients/withdraw routes. The wallet
// page now has the section, wired to the existing routes.
// Run: node tests/wallet-interac-ui.test.mjs (from the repo root).
// Source guards on the page file (client component; plain node cannot
// execute it) — the pattern this repo uses for route/page-level behaviour.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'app/wallet/page.jsx'), 'utf8');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// The section exists, with the exact heading the withdraw error points at.
t('section heading is exactly "Payouts → Interac"', src.includes('Payouts → Interac'));
t('section sits after the Payout destination (Stripe) form',
  src.indexOf('>Payouts → Interac</h3>') > src.indexOf('>Payout destination</h3>'));

// Wired to the existing routes.
t('recipient form POSTs to /api/payouts/recipients',
  src.includes("'/api/payouts/recipients'") && src.includes('interac_email') && src.includes('legal_name'));
t('recipient prefill GETs /api/payouts/recipients in load()',
  src.includes("authed('/api/payouts/recipients')"));
t('withdraw form POSTs to /api/payouts/withdraw-etransfer with amount_cents',
  src.includes("'/api/payouts/withdraw-etransfer'") && src.includes('amount_cents'));

// The withdraw button is honestly gated: locked, under $5, or no saved email.
const withdrawFormStart = src.indexOf('Withdraw by e-Transfer');
const formBlock = src.slice(withdrawFormStart, withdrawFormStart + 3000);
t('e-transfer withdraw disabled while locked', formBlock.includes('lock?.locked'));
t('e-transfer withdraw disabled under $5 available', formBlock.includes('summary.available_cents < 500'));
t('e-transfer withdraw disabled with no saved Interac email', formBlock.includes('!interacSaved'));
t('saving an address is labelled as moving no money',
  src.includes('Saving an address moves no money'));

// The handlers exist and surface server errors through the page notice.
t('saveInteracRecipient handler exists', src.includes('async function saveInteracRecipient'));
t('requestEtransferWithdraw handler exists', src.includes('async function requestEtransferWithdraw'));

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
