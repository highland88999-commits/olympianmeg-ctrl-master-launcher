// tests/billboard-subscribe.test.mjs — Fix 15: the subscribe crash window.
// The route imports '@/...' aliases and next/server, so it is verified by
// source pins (the house pattern for route handlers) rather than by import.
// Run: node tests/billboard-subscribe.test.mjs (from the repo root).
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

const src = read('app/api/billboard-requests/subscribe/route.js');

// --- the crash window is closed: insert first, debit second ---
check('subscription row is inserted BEFORE the wallet debit', () => {
  const insertAt = src.indexOf(".from('billboard_subscriptions').insert(");
  const debitAt = src.indexOf('debitCadBalance(admin, user.id');
  assert.ok(insertAt > 0, 'insert exists');
  assert.ok(debitAt > 0, 'debit exists');
  assert.ok(insertAt < debitAt, 'insert precedes debit — a failed insert moves no money');
});

check('a failed debit deletes the just-created row (compensating rollback)', () => {
  assert.ok(src.includes('Compensating rollback'), 'rollback documented');
  assert.ok(src.includes(".from('billboard_subscriptions').delete().eq('id', sub.id)"), 'row deleted on debit failure');
});

check('no 409 dead-end: the old "already exists" lie is gone', () => {
  assert.ok(!src.includes('That subscription already exists'), 'dead-end message removed');
});

// --- retries are repairable ---
check('a retry after a pre-fix orphan debit completes the subscription (repair, not reject)', () => {
  assert.ok(src.includes('debit.duplicate'), 'duplicate debit detected');
  assert.ok(src.includes('repaired'), 'repair flagged in the response');
  assert.ok(src.includes('repairing = true'), 'orphan state tracked');
});

check('a request stuck subscribed with no subscription row is repairable, not 409', () => {
  assert.ok(src.includes("requestRow.status === 'subscribed'"), 'subscribed branch exists');
  assert.ok(src.includes('repairing'), 'falls through to the purchase flow when no row exists');
});

check('a fresh re-check before insert replays an existing subscription', () => {
  assert.ok(src.includes('preExisting'), 're-check variable');
  assert.ok(src.includes("replay: true"), 'replay shape kept');
});

check('concurrent double-submit: the earliest row stands, the extra is deleted', () => {
  assert.ok(src.includes('dupes'), 'duplicate sweep reads the rows');
  assert.ok(src.includes("sorted[0].id !== sub.id"), 'loser deletes its own row');
});

check('a replay is only trusted when the first month was actually paid', () => {
  assert.ok(src.includes('firstMonthPaid'), 'debit-ledger check exists');
  assert.ok(src.includes("billboard-sub-first:${requestId}"), 'checks the first-month debit reference');
});

check('a stale unpaid row is deleted and repaired, never replayed as paid', () => {
  assert.ok(src.includes('STALE_ROW_MS'), 'staleness threshold');
  assert.ok(src.includes('rowIsStale'), 'staleness check');
  assert.ok(src.includes('Stale unpaid row'), 'stale-row repair documented');
});

// --- what must not change ---
check('prices still come from the live tier state, never the client; no price changed', () => {
  assert.ok(src.includes('getPriceState(admin)'), 'cached price state');
  assert.ok(src.includes('priceForPlan(requestRow.plan, priceState.tier)'), 'tier price');
  assert.ok(!src.includes('body?.tier') && !src.includes('body.tier'), 'no client tier claim');
});

check('ownership cap, balance gate and queue staging are intact', () => {
  assert.ok(src.includes('capCheck('), 'cap still enforced');
  assert.ok(src.includes('getOrCreateCreditBalance(admin, user.id)'), 'balance read');
  assert.ok(src.includes("from('billboard_queue').insert("), 'queue staging kept');
  assert.ok(src.includes('queuePending'), 'queue-pending receipt kept');
});

check('resume + renew-cron self-heal routes are untouched and still debit', () => {
  const resume = read('app/api/billboard-requests/resume/route.js');
  const renew = read('app/api/billboard-requests/renew-cron/route.js');
  assert.ok(resume.includes('debitCadBalance'), 'resume still debits');
  assert.ok(renew.includes('debitCadBalance'), 'renew-cron still debits');
});

console.log(`\nbillboard-subscribe: ${passed} passed`);
