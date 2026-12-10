// tests/webhook-luge.test.mjs
// Headless tests for the Luge confirm-on-return route (AUDIT R10):
// the confirm decision from a retrieved Stripe session, and the
// idempotent arsenal grant it performs.
// Run: node tests/webhook-luge.test.mjs (from the repo root).
import { decideLugeConfirm, grantArsenal } from '../lib/luge/confirm.js';
import { LUGE_PREMIUM_COUNT, LUGE_PREMIUM_IDS } from '../lib/luge/logic.js';

let passed = 0;
const failures = [];
function t(name, cond) {
  if (cond) passed++;
  else failures.push(name);
}

// --- decideLugeConfirm ---
const paidSession = {
  id: 'cs_paid',
  payment_status: 'paid',
  metadata: { user_id: 'user-1', product: 'luge_arsenal' },
};
{
  const r = decideLugeConfirm({ session: paidSession, userId: 'user-1' });
  t('paid arsenal session for the caller -> grant', r.action === 'grant');
}
{
  const r = decideLugeConfirm({ session: null, userId: 'user-1' });
  t('no session -> not paid', r.action === 'not_paid' && r.reason === 'no_session');
}
{
  const r = decideLugeConfirm({ session: { ...paidSession, payment_status: 'unpaid' }, userId: 'user-1' });
  t('unpaid session -> not paid', r.action === 'not_paid' && r.reason === 'unpaid');
}
{
  const r = decideLugeConfirm({
    session: { ...paidSession, metadata: { user_id: 'user-1', product: 'luge_something_else' } },
    userId: 'user-1',
  });
  t('session for a different product -> not paid', r.action === 'not_paid' && r.reason === 'wrong_product');
}
{
  const r = decideLugeConfirm({ session: paidSession, userId: 'user-2' });
  t('session belonging to another rider -> not paid', r.action === 'not_paid' && r.reason === 'wrong_user');
}
{
  const r = decideLugeConfirm({ session: { ...paidSession, metadata: { product: 'luge_arsenal' } }, userId: 'user-1' });
  t('session with no user id -> not paid', r.action === 'not_paid' && r.reason === 'wrong_user');
}
t('missing caller -> not paid', decideLugeConfirm({ session: paidSession, userId: null }).action === 'not_paid');

// --- grantArsenal: idempotent upsert over the premium sleds ---
function makeFakeSupabase({ failUpsert = false } = {}) {
  const owned = new Set();
  return {
    owned,
    from(table) {
      if (table !== 'luge_inventory') throw new Error(`relation "${table}" does not exist`);
      return {
        upsert(rows) {
          if (failUpsert) return Promise.resolve({ error: { message: 'boom' } });
          for (const row of rows) owned.add(`${row.user_id}|${row.sled_id}`);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
}
{
  const db = makeFakeSupabase();
  const first = await grantArsenal(db, 'user-1');
  t('grant returns the premium count', first.granted === LUGE_PREMIUM_COUNT);
  t('grant writes every premium sled', LUGE_PREMIUM_IDS.every((id) => db.owned.has(`user-1|${id}`)));
  t('grant writes exactly the premium set', db.owned.size === LUGE_PREMIUM_COUNT);
  const second = await grantArsenal(db, 'user-1');
  t('second grant changes nothing (idempotent)', second.granted === LUGE_PREMIUM_COUNT && db.owned.size === LUGE_PREMIUM_COUNT);
  const other = await grantArsenal(db, 'user-2');
  t('grant for another rider is separate', other.granted === LUGE_PREMIUM_COUNT && db.owned.size === LUGE_PREMIUM_COUNT * 2);
}
{
  const db = makeFakeSupabase({ failUpsert: true });
  let threw = null;
  try {
    await grantArsenal(db, 'user-1');
  } catch (err) { threw = err; }
  t('grant failure throws (caller answers 500)', threw && threw.message === 'boom');
}

if (failures.length) {
  console.log(`webhook-luge: ${passed} passed, ${failures.length} failed`);
  for (const name of failures) console.log(`FAIL: ${name}`);
  process.exit(1);
}
console.log(`webhook-luge: ${passed} passed, 0 failed`);
