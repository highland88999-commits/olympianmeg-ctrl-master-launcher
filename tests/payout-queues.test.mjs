// tests/payout-queues.test.mjs
// Headless tests for the webhook-fixes payout round (Fix 5, AUDIT R5):
//   - the state mappings the queue reconcile paths depend on
//     (wiseStateToStatus, shakepayStateToStatus, sats conversion)
//   - the pure queue decisions (decidePayout, queueCanRun, summarizeRun,
//     orderPayoutQueue)
//   - structural guards on the four queue route files: stranded statuses
//     are re-selected, the wallet is debited BEFORE the external rail,
//     and a failed attempt returns to a retryable status instead of
//     parking in 'processing' forever.
// Run: node tests/payout-queues.test.mjs (from the repo root).
// No browser, no network.
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { wiseStateToStatus } from '../lib/payouts/wise.js';
import { decidePayout, queueCanRun, summarizeRun } from '../lib/wallet/payout.js';
import { orderPayoutQueue, MAX_QUEUE_BATCH } from '../lib/wallet/lock.js';

const {
  shakepayStateToStatus,
  satsForCadCents,
  BTC_DUST_SATS,
  DEFAULT_CONFIRMATIONS_REQUIRED,
} = await import('../lib/payouts/shakepay.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
function route(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
const etransfer = route('app/api/payouts/cron/etransfer-queue/route.js');
const shakepayQueue = route('app/api/payouts/cron/shakepay-queue/route.js');
const shakepayConfirm = route('app/api/payouts/cron/shakepay-confirm-queue/route.js');
const christmas = route('app/api/wallet/cron/payout-queue/route.js');

// --- Wise transfer states: what the reconcile pass does with each ---
t('wise: outgoing_payment_sent -> completed', wiseStateToStatus('outgoing_payment_sent') === 'completed');
t('wise: funds_refunded -> failed', wiseStateToStatus('funds_refunded') === 'failed');
t('wise: cancelled -> failed', wiseStateToStatus('cancelled') === 'failed');
t('wise: bounced_back -> failed', wiseStateToStatus('bounced_back') === 'failed');
t('wise: incoming_payment_waiting -> processing (unfunded, never completed)', wiseStateToStatus('incoming_payment_waiting') === 'processing');
t('wise: processing -> processing', wiseStateToStatus('processing') === 'processing');
t('wise: unknown state -> processing (never completed on a guess)', wiseStateToStatus('weird_state') === 'processing');
t('wise: empty state -> processing', wiseStateToStatus('') === 'processing');

// --- Shakepay send states: completion needs the confirmation count ---
t('shakepay: confirmed + enough confirmations -> completed',
  shakepayStateToStatus('confirmed', 3, 3) === 'completed');
t('shakepay: confirmed + too few confirmations -> processing',
  shakepayStateToStatus('confirmed', 2, 3) === 'processing');
t('shakepay: settled + enough -> completed', shakepayStateToStatus('settled', 5, 3) === 'completed');
t('shakepay: failed -> failed', shakepayStateToStatus('failed', 0, 3) === 'failed');
t('shakepay: cancelled -> failed', shakepayStateToStatus('cancelled', 0, 3) === 'failed');
t('shakepay: broadcast -> processing', shakepayStateToStatus('broadcast', 0, 3) === 'processing');
t('shakepay: unknown state -> processing', shakepayStateToStatus('weird', 0, 3) === 'processing');
t('shakepay: default confirmations is 3', DEFAULT_CONFIRMATIONS_REQUIRED === 3);
t('shakepay: dust limit is 546 sats', BTC_DUST_SATS === 546);

// --- BTC conversion: the amounts the queues send ---
t('sats: $10 CAD at $100k/BTC is 10,000 sats', satsForCadCents(1000, 100000) === 10000);
t('sats: $5 CAD at $50k/BTC is 10,000 sats', satsForCadCents(500, 50000) === 10000);
t('sats: zero amount is zero', satsForCadCents(0, 100000) === 0);

// --- Pure queue decisions ---
t('decidePayout: covered balance pays', decidePayout({ balanceCents: 5000, amountCents: 5000 }) === 'pay');
t('decidePayout: short balance pauses', decidePayout({ balanceCents: 4999, amountCents: 5000 }) === 'pause-funds');
t('decidePayout: zero amount pauses', decidePayout({ balanceCents: 5000, amountCents: 0 }) === 'pause-funds');
t('queueCanRun: unlocked + released runs', queueCanRun({ locked: false, released: true }) === true);
t('queueCanRun: locked never runs', queueCanRun({ locked: true, released: true }) === false);
t('queueCanRun: unreleased never runs', queueCanRun({ locked: false, released: false }) === false);
{
  const s = summarizeRun([
    { outcome: 'paid' }, { outcome: 'paid' }, { outcome: 'paused-funds' },
    { outcome: 'awaiting-destination' }, { outcome: 'failed' }, { outcome: 'skipped' },
    { outcome: 'retried' },
  ]);
  t('summarizeRun counts paid/paused/awaiting/failed/skipped', s.paid === 2 && s.pausedFunds === 1 && s.awaitingDestination === 1 && s.failed === 1 && s.skipped === 2);
}
{
  const ordered = orderPayoutQueue([
    { id: 'b', created_at: '2026-12-10T11:00:00.000Z' },
    { id: 'a', created_at: '2026-12-10T10:00:00.000Z' },
    { id: 'c', created_at: '2026-12-10T12:00:00.000Z' },
  ], {});
  t('queue order is oldest first', ordered.map((w) => w.id).join(',') === 'a,b,c');
}
t('queue batch is 25', MAX_QUEUE_BATCH === 25);

// --- Structural guards: stranded statuses are re-selected ---
for (const [name, src] of [['etransfer', etransfer], ['shakepay-queue', shakepayQueue], ['christmas', christmas]]) {
  t(`${name}: main queue re-selects requested AND paused-funds`,
    src.includes(".in('status', ['requested', 'paused-funds'])"));
}
t('etransfer: reconcile pass selects processing rows', etransfer.includes(".eq('status', 'processing')") && etransfer.includes("wise_transfer_id"));
t('shakepay-queue: reconcile pass resets processing rows without a send id',
  shakepayQueue.includes(".eq('status', 'processing')") && shakepayQueue.includes(".is('shakepay_send_id', null)"));
t('shakepay-confirm: resets processing rows without a send id',
  shakepayConfirm.includes(".is('shakepay_send_id', null)") && shakepayConfirm.includes("status: 'requested'"));
t('christmas: reconcile pass selects processing rows', christmas.includes(".eq('status', 'processing')") && christmas.includes('stripe_transfer_id'));

// --- Structural guards: debit BEFORE the external rail ---
{
  const debitAt = etransfer.indexOf('await debitWallet');
  const fundAt = etransfer.indexOf('await fundTransfer');
  t('etransfer: debit precedes funding', debitAt > 0 && fundAt > 0 && debitAt < fundAt);
}
{
  const debitAt = shakepayQueue.indexOf('await debitWallet');
  const sendAt = shakepayQueue.indexOf('await createBtcSend');
  t('shakepay-queue: debit precedes the send', debitAt > 0 && sendAt > 0 && debitAt < sendAt);
}
{
  const debitAt = christmas.indexOf('await debitWallet');
  const transferAt = christmas.indexOf('stripe.transfers.create');
  t('christmas: debit precedes the transfer', debitAt > 0 && transferAt > 0 && debitAt < transferAt);
}

// --- Structural guards: no more "Will retry" parking in processing ---
// (The old failure note parked the row in 'processing' with the literal
// text "Will retry; contact support if this persists." and nothing ever
// re-selected it.)
for (const [name, src] of [['etransfer', etransfer], ['shakepay-queue', shakepayQueue], ['christmas', christmas]]) {
  t(`${name}: no stranded 'Will retry' parking note`, !src.includes('Will retry; contact support'));
}
t('etransfer: failed funding credits the debit back and retries as requested',
  etransfer.includes('fund_failed_recredited') && etransfer.includes("status: 'requested'"));
t('shakepay-queue: failed send credits the debit back and retries as requested',
  shakepayQueue.includes('send_failed_recredited') && shakepayQueue.includes("status: 'requested'"));
t('christmas: recorded transfer is verified, never skipped forever',
  christmas.includes('completeRecordedTransfer') && !christmas.includes("reason: 'transfer already created'"));
t('etransfer: recorded transfer is reused, never created twice',
  etransfer.includes('wise_transfer_id') && etransfer.includes('transferNeedsFunding'));
t('etransfer: re-credit checks the debit row, not just the audit row',
  etransfer.includes('recreditFailedWithdrawal') && etransfer.includes("eq('reference', `wallet:withdrawal:${w.id}`)"));
t('shakepay-confirm: re-credit checks the debit row, not just the audit row',
  shakepayConfirm.includes('recreditFailedBtcWithdrawal') && shakepayConfirm.includes("eq('reference', `wallet:withdrawal:${w.id}`)"));
t('shakepay-queue: reuse skips the dust/liquidity gates (in-flight sends are not re-gated)',
  shakepayQueue.includes('reusingSend'));

// --- Structural guards: auction side (same round) ---
{
  const bidIntent = route('app/api/auction/bid-intent/route.js');
  t('bid-intent: biddable state is live, not active',
    bidIntent.includes("listing.status !== 'live'") && !bidIntent.includes("!== 'active'"));
  const buy = route('app/api/auction/buy/route.js');
  t('buy: card buy-now requires the buyer payment method', buy.includes('payment_method_id'));
  const settleCron = route('app/api/auction/settle-cron/route.js');
  t('settle-cron: exists with CRON_SECRET auth', settleCron.includes('CRON_SECRET') && settleCron.includes('settleAuctionListing'));
  const settleLib = route('lib/auction/settle.js');
  t('settle lib: claim + claim-then-release exist',
    settleLib.includes('SETTLE_CLAIM_STALE_MS') && settleLib.includes('releaseActiveBidHold') && settleLib.includes('buyNowIdempotencyKey'));
  const bid = route('app/api/auction/bid/route.js');
  t('bid: raises hold only the difference', bid.includes('bidHoldDelta(amount_cents, alreadyHeld)'));
  t('bid: listing update is a conditional claim', bid.includes(".eq('current_bid_cents', listing.current_bid_cents)"));
}

console.log(`payout-queues: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
