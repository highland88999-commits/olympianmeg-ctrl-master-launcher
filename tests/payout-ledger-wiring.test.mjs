// tests/payout-ledger-wiring.test.mjs — unified-ledger webhook wiring
// (Dec 10, 2026). The unified ledger existed but no webhook wrote to it.
// Every surface now records its settled payment via recordLedgerOrThrow
// (throws on a real write failure so Stripe retries; logs and continues
// on tables_missing until supabase/ledger.sql runs), and every payout
// queue records debit+payout rows sharing processor + withdrawal id.
// Run: node tests/payout-ledger-wiring.test.mjs (from the repo root).
// Source guards on route files (they import Stripe + the @/ alias, so
// plain node cannot execute them) — the pattern this repo uses for
// route-level behaviour.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// The helper itself.
const writeJs = read('lib/ledger/write.js');
t('lib/ledger/write.js exports recordLedgerOrThrow', writeJs.includes('export async function recordLedgerOrThrow'));
t('recordLedgerOrThrow throws on write_failed / not_landed',
  writeJs.includes("throw new Error(\n    `Ledger write failed (${res.reason})"));
t('recordLedgerOrThrow logs and continues on tables_missing only',
  writeJs.includes("if (res.reason === 'tables_missing')"));

// One payment row per surface webhook, each with its surface tag.
const surfaces = [
  ['app/api/wallet/webhook/route.js', 'wallet', 'wallet-load:'],
  ['app/api/store/webhook/route.js', 'store', 'recordStoreLedger'],
  ['app/api/olympus/webhook/route.js', 'olympus', null],
  // Shows surfaces: 10% of net + $1 per transaction (Merlin, Dec 11 2026).
  ['app/api/persephone/webhook/route.js', 'persephone', 'showsSplit'],
  ['app/api/art/webhook/route.js', 'art', null],
  ['app/api/creator/webhook/route.js', 'creator', null],
  ['app/api/gallery/webhook/route.js', 'gallery', null],
  ['app/api/trifold/webhook/route.js', 'trifold', 'invoice.id'],
  ['app/api/fortress/webhook/route.js', 'fortress', null],
  ['app/api/greeting-globes/webhook/route.js', 'globes', null],
  ['app/api/luge/webhook/route.js', 'luge', null],
  ['app/api/hermes/webhook/route.js', 'hermes', 'LISTING_FEE_CENTS'],
  ['app/api/persymphony/tickets/webhook/route.js', 'persymphony', 'computeLedger'],
  ['app/api/world-engine/webhooks/stripe/route.js', 'world-engine', 'weGross - feeCents'],
];
for (const [file, surface, extra] of surfaces) {
  const src = read(file);
  t(`${surface} webhook records a ledger row`, src.includes('recordLedgerOrThrow'));
  t(`${surface} webhook tags the row surface '${surface}'`, src.includes(`surface: '${surface}'`));
  if (extra) t(`${surface} webhook carries its settle detail (${extra})`, src.includes(extra));
}

// Shows refunds reverse the take (10% + $1) in the ledger.
for (const [file, surface] of [
  ['app/api/persephone/webhook/route.js', 'persephone'],
  ['app/api/persymphony/tickets/webhook/route.js', 'persymphony'],
]) {
  const src = read(file);
  t(`${surface} refund reverses the ledger take`, src.includes('reverseShowsLedgerTake'));
}

// Oracle: the platform fee is a standalone 'fee' row.
const oracle = read('lib/oracle/server.js');
t('oracle fee records a ledger row', oracle.includes('recordLedgerOrThrow'));
t("oracle fee row is kind 'fee'", oracle.includes("kind: 'fee'"));
t('oracle fee row uses the fee reference', oracle.includes('processor_reference: reference'));

// Wallet refund reversal also records a refund row.
const walletHook = read('app/api/wallet/webhook/route.js');
t("wallet refund records kind 'refund' with reverses_reference",
  walletHook.includes("kind: 'refund'") && walletHook.includes('reverses_reference'));

// Wise balance check (lib + queue + admin endpoint).
const wiseJs = read('lib/payouts/wise.js');
t('wise.js exports getWiseCadBalance', wiseJs.includes('export async function getWiseCadBalance'));
t('wise.js reads the balances endpoint', wiseJs.includes('/balances'));
t('wise.js subtracts reserved from available', wiseJs.includes('reservedAmount'));
t('wise.js exports transferBelongsToWithdrawal', wiseJs.includes('export function transferBelongsToWithdrawal'));

const etransfer = read('app/api/payouts/cron/etransfer-queue/route.js');
t('etransfer queue fetches the CAD balance once per run', etransfer.includes('await getWiseCadBalance()'));
t('etransfer queue stops fail-closed when the balance is unknown',
  etransfer.includes("reason: 'balance-unavailable'"));
t('etransfer queue parks short rows as paused-funds (strict FIFO)',
  etransfer.includes("reason: 'wise_balance_short'") && etransfer.includes('stoppedOnFunds = true'));
t('etransfer queue tracks a running remaining balance',
  etransfer.includes('remainingBalanceCents -= (w.amount_cents + feeCents)'));
t('etransfer queue checks transfer ownership on reconcile',
  etransfer.includes('transferBelongsToWithdrawal(transfer, w.id)'));
t('etransfer queue records ledger debit+payout rows',
  etransfer.includes('recordEtransferLedger'));

t('admin balance endpoint exists', existsSync(join(root, 'app/api/payouts/admin/balance/route.js')));
const balance = read('app/api/payouts/admin/balance/route.js');
t('admin balance endpoint is owner-only', balance.includes('requireOwner'));
t('admin balance endpoint reads the Wise CAD balance', balance.includes('getWiseCadBalance'));
t('admin balance endpoint never flips a switch', !balance.includes('.update('));

// Christmas queue: recorded-transfer verification + ledger rows.
const christmas = read('app/api/wallet/cron/payout-queue/route.js');
t('christmas queue verifies recorded transfers', christmas.includes('verifyTransferForWithdrawal'));
t("christmas queue returns a distinct 'mismatch' outcome", christmas.includes("return 'mismatch'"));
t('christmas queue never completes a mismatched transfer',
  christmas.includes("reason: 'transfer mismatch — needs review'"));
t('christmas queue records ledger debit+payout rows', christmas.includes('recordChristmasLedger'));

// Shakepay queues: ledger rows on send + on confirm.
for (const file of [
  'app/api/payouts/cron/shakepay-queue/route.js',
  'app/api/payouts/cron/shakepay-confirm-queue/route.js',
]) {
  const src = read(file);
  t(`${file} records ledger debit+payout rows`, src.includes('recordShakepayLedger'));
  t(`${file} pairs rows on processor 'shakepay'`, src.includes("processor: 'shakepay'"));
}

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
