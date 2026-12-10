// tests/webhook-fortress.test.mjs
// Headless tests for the Fortress webhook fixes (AUDIT R2): paid-only
// settlement, tier-change cancel/replace, no downgrade-by-purchase,
// idempotent custom stacking, and subscription-matched cancellation.
// Run: node tests/webhook-fortress.test.mjs (from the repo root).
import {
  decideTierChange,
  isStaleCancellation,
  customStackKey,
  settleFortressSession,
} from '../lib/fortress/settle.js';
import {
  getQuotaRow,
  ensureQuotaRow,
  applyPurchase,
  applyStackPurchase,
  applyStackCancellation,
  applyCancellation,
} from '../lib/fortress/quota-store.js';
import { FREE_QUOTA_BYTES } from '../lib/fortress/tiers.js';

let passed = 0;
const failures = [];
function t(name, cond) {
  if (cond) passed++;
  else failures.push(name);
}
// Settlement logs loudly on refused/duplicate paths; keep the output clean.
const origError = console.error;
console.error = () => {};

const GB = 1_000_000_000;

// --- Minimal in-memory stand-in for the Supabase client, covering only
// the query shapes quota-store.js uses. `withCustomColumn: false`
// simulates the fortress_quotas table before the
// custom_subscription_ids column is added.
function makeFakeDb({ withCustomColumn = true } = {}) {
  const rows = new Map();
  const api = {
    rows,
    seed(row) {
      rows.set(row.user_id, { ...row });
    },
    from(table) {
      if (table !== 'fortress_quotas') throw new Error(`relation "${table}" does not exist`);
      const q = {
        _op: null, _rows: null, _patch: null, _eq: null,
        select() { this._op = this._op || 'select'; return this; },
        eq(col, val) { this._eq = [col, val]; return this; },
        insert(insertRows) { this._op = 'insert'; this._rows = insertRows; return this; },
        update(patch) { this._op = 'update'; this._patch = patch; return this; },
        upsert(upsertRows) { this._op = 'upsert'; this._rows = upsertRows; return this; },
        maybeSingle() {
          const row = rows.get(this._eq ? this._eq[1] : null) || null;
          return Promise.resolve({ data: row ? { ...row } : null, error: null });
        },
        single() {
          if (this._op === 'insert' || this._op === 'upsert') {
            const fresh = { ...this._rows[0] };
            if (withCustomColumn && !('custom_subscription_ids' in fresh)) {
              fresh.custom_subscription_ids = [];
            }
            const prev = rows.get(fresh.user_id);
            rows.set(fresh.user_id, prev ? { ...prev, ...fresh } : fresh);
            return Promise.resolve({ data: { ...rows.get(fresh.user_id) }, error: null });
          }
          const row = rows.get(this._eq ? this._eq[1] : null);
          if (!row) return Promise.resolve({ data: null, error: { message: 'no rows' } });
          rows.set(row.user_id, { ...row, ...this._patch });
          return Promise.resolve({ data: { ...rows.get(row.user_id) }, error: null });
        },
      };
      return q;
    },
  };
  return api;
}

function makeFakeStripe() {
  const cancelled = [];
  return {
    cancelled,
    subscriptions: {
      cancel: async (id) => { cancelled.push(id); return { id, status: 'canceled' }; },
    },
  };
}

const session = (overrides = {}) => ({
  id: 'cs_test',
  payment_status: 'paid',
  client_reference_id: 'user-1',
  customer: 'cus_test',
  subscription: 'sub_new',
  customer_details: { email: 'buyer@example.test' },
  amount_total: 1000,
  metadata: { surface: 'fortress', tier: '250gb', user_id: 'user-1' },
  ...overrides,
});

// --- decideTierChange ---
{
  const d = decideTierChange({ currentTierId: 'free', currentSubId: null, newTierId: '50gb', newSubId: 'sub_a' });
  t('first purchase -> apply', d.action === 'apply');
}
{
  const d = decideTierChange({ currentTierId: '50gb', currentSubId: 'sub_a', newTierId: '50gb', newSubId: 'sub_a' });
  t('same subscription redelivered -> apply', d.action === 'apply');
}
{
  const d = decideTierChange({ currentTierId: '50gb', currentSubId: 'sub_old', newTierId: '1tb', newSubId: 'sub_new' });
  t('upgrade with a different sub -> replace + cancel old', d.action === 'replace' && d.cancelSubId === 'sub_old');
}
{
  const d = decideTierChange({ currentTierId: '50gb', currentSubId: 'sub_old', newTierId: '50gb', newSubId: 'sub_new' });
  t('same tier, new subscription -> replace', d.action === 'replace' && d.cancelSubId === 'sub_old');
}
{
  const d = decideTierChange({ currentTierId: '1tb', currentSubId: 'sub_old', newTierId: '50gb', newSubId: 'sub_new' });
  t('downgrade while a bigger tier is active -> refuse', d.action === 'refuse' && d.reason === 'downgrade_refused');
}
{
  const d = decideTierChange({ currentTierId: '50gb', currentSubId: 'sub_old', newTierId: '1tb', newSubId: null });
  t('stored sub but new purchase has no sub id -> refuse', d.action === 'refuse' && d.reason === 'missing_subscription_id');
}
{
  const d = decideTierChange({ currentTierId: 'mystery', currentSubId: 'sub_old', newTierId: '1tb', newSubId: 'sub_new' });
  t('unknown stored tier -> replace (never double-bill)', d.action === 'replace' && d.cancelSubId === 'sub_old');
}
{
  const d = decideTierChange({ currentTierId: 'free', currentSubId: null, newTierId: 'nope', newSubId: 'sub_a' });
  t('unknown new tier -> refuse', d.action === 'refuse' && d.reason === 'bad_tier');
}

// --- isStaleCancellation ---
t('cancel matching the stored sub is not stale', isStaleCancellation({ storedSubId: 'sub_a', deletedSubId: 'sub_a' }) === false);
t('cancel of a different sub is stale', isStaleCancellation({ storedSubId: 'sub_b', deletedSubId: 'sub_a' }) === true);
t('cancel with no stored sub is stale', isStaleCancellation({ storedSubId: null, deletedSubId: 'sub_a' }) === true);
t('cancel with no deleted sub id is stale', isStaleCancellation({ storedSubId: 'sub_a', deletedSubId: null }) === true);

// --- customStackKey ---
t('stack key prefers the subscription string', customStackKey({ subscription: 'sub_x', id: 'cs_1' }) === 'sub_x');
t('stack key reads subscription.id objects', customStackKey({ subscription: { id: 'sub_y' }, id: 'cs_1' }) === 'sub_y');
t('stack key falls back to the session id', customStackKey({ subscription: null, id: 'cs_1' }) === 'cs_1');
t('stack key is null with neither', customStackKey({}) === null);

// --- applyStackPurchase / applyStackCancellation (fake DB) ---
{
  const db = makeFakeDb();
  const first = await applyStackPurchase(db, { userId: 'user-1', addedBytes: 10 * GB, subscriptionId: 'sub_c1', sessionId: 'cs_1' });
  t('first custom purchase stacks the bytes', first.duplicate === false && first.row.quota_bytes === FREE_QUOTA_BYTES + 10 * GB);
  t('first custom purchase records its subscription id', first.row.custom_subscription_ids.includes('sub_c1'));
  const again = await applyStackPurchase(db, { userId: 'user-1', addedBytes: 10 * GB, subscriptionId: 'sub_c1', sessionId: 'cs_1' });
  t('redelivery of the same custom purchase is a duplicate', again.duplicate === true && again.row.quota_bytes === FREE_QUOTA_BYTES + 10 * GB);
  const second = await applyStackPurchase(db, { userId: 'user-1', addedBytes: 5 * GB, subscriptionId: 'sub_c2', sessionId: 'cs_2' });
  t('a different custom subscription stacks again', second.duplicate === false && second.row.quota_bytes === FREE_QUOTA_BYTES + 15 * GB);
  const removed = await applyStackCancellation(db, { userId: 'user-1', removedBytes: 10 * GB, subscriptionId: 'sub_c1' });
  t('cancelling a recorded custom sub removes only its room', removed.removed === true && removed.row.quota_bytes === FREE_QUOTA_BYTES + 5 * GB);
  t('cancelled custom id leaves the recorded list', !removed.row.custom_subscription_ids.includes('sub_c1'));
  const stale = await applyStackCancellation(db, { userId: 'user-1', removedBytes: 5 * GB, subscriptionId: 'sub_gone' });
  t('stale custom cancel removes nothing', stale.removed === false && stale.row.quota_bytes === FREE_QUOTA_BYTES + 5 * GB);
}
{
  const db = makeFakeDb({ withCustomColumn: false });
  let threw = null;
  try {
    await applyStackPurchase(db, { userId: 'user-1', addedBytes: 10 * GB, subscriptionId: 'sub_c1', sessionId: 'cs_1' });
  } catch (err) { threw = err; }
  t('custom purchase without the id column throws (500, never double-grant)', threw && /custom_subscription_ids/.test(threw.message));
  let threwCancel = null;
  try {
    await applyStackCancellation(db, { userId: 'user-1', removedBytes: 10 * GB, subscriptionId: 'sub_c1' });
  } catch (err) { threwCancel = err; }
  t('custom cancel without the id column throws', threwCancel && /custom_subscription_ids/.test(threwCancel.message));
}

// --- applyCancellation: only the stored subscription downgrades ---
{
  const db = makeFakeDb();
  db.seed({
    user_id: 'user-1', tier: '1tb', quota_bytes: 1000 * GB + 50 * GB, used_bytes: 5 * GB,
    stripe_customer_id: 'cus_test', stripe_subscription_id: 'sub_live',
    custom_subscription_ids: ['sub_c9'],
  });
  const stale = await applyCancellation(db, 'user-1', 'sub_old');
  t('stale cancel leaves the live tier alone', stale.ignored === true && (await getQuotaRow(db, 'user-1')).tier === '1tb');
  const done = await applyCancellation(db, 'user-1', 'sub_live');
  const row = await getQuotaRow(db, 'user-1');
  t('matching cancel drops to free and clears the sub id', done.ignored === false && row.tier === 'free' && row.stripe_subscription_id === null);
  t('matching cancel keeps stacked custom room + stored files', row.quota_bytes === FREE_QUOTA_BYTES + 50 * GB && row.used_bytes === 5 * GB);
}
{
  const db = makeFakeDb();
  db.seed({
    user_id: 'user-1', tier: '250gb', quota_bytes: 250 * GB, used_bytes: 0,
    stripe_customer_id: 'cus_test', stripe_subscription_id: null, custom_subscription_ids: [],
  });
  const res = await applyCancellation(db, 'user-1', 'sub_any');
  t('cancel with no stored sub id is ignored (unverifiable)', res.ignored === true && (await getQuotaRow(db, 'user-1')).tier === '250gb');
}

// --- settleFortressSession end to end (fake DB + fake Stripe) ---
{
  const db = makeFakeDb();
  const stripe = makeFakeStripe();
  const first = await settleFortressSession({ admin: db, stripe, session: session() });
  t('paid first purchase settles', first.outcome === 'settled' && first.row.tier === '250gb');
  const again = await settleFortressSession({ admin: db, stripe, session: session() });
  t('redelivery of the same session settles idempotently', again.outcome === 'settled' && stripe.cancelled.length === 0);
  const up = await settleFortressSession({
    admin: db, stripe,
    session: session({ subscription: 'sub_new2', metadata: { surface: 'fortress', tier: '1tb', user_id: 'user-1' } }),
  });
  t('paid upgrade settles as replaced', up.outcome === 'settled_replaced' && up.row.tier === '1tb');
  t('upgrade cancelled the old subscription', stripe.cancelled.length === 1 && stripe.cancelled[0] === 'sub_new');
  const down = await settleFortressSession({
    admin: db, stripe,
    session: session({ subscription: 'sub_new3', metadata: { surface: 'fortress', tier: '50gb', user_id: 'user-1' } }),
  });
  t('paid downgrade is refused, never applied', down.outcome === 'ignored' && down.reason === 'downgrade_refused');
  t('refused downgrade cancels nothing and keeps the tier', stripe.cancelled.length === 1 && (await getQuotaRow(db, 'user-1')).tier === '1tb');
  const unpaid = await settleFortressSession({ admin: db, stripe, session: session({ payment_status: 'unpaid' }) });
  t('unpaid session never settles', unpaid.outcome === 'ignored' && unpaid.reason === 'unpaid');
  const foreign = await settleFortressSession({
    admin: db, stripe,
    session: session({ metadata: { surface: 'store', tier: '1tb', user_id: 'user-1' } }),
  });
  t('foreign surface never settles', foreign.outcome === 'ignored' && foreign.reason === 'foreign_surface');
}
{
  const db = makeFakeDb();
  const stripe = makeFakeStripe();
  const custom = session({
    subscription: 'sub_cust1',
    metadata: { surface: 'fortress', kind: 'custom', custom_gb: '20', user_id: 'user-1' },
  });
  const first = await settleFortressSession({ admin: db, stripe, session: custom });
  t('paid custom purchase settles and stacks', first.outcome === 'settled' && first.row.quota_bytes === FREE_QUOTA_BYTES + 20 * GB);
  const again = await settleFortressSession({ admin: db, stripe, session: custom });
  t('redelivered custom purchase is a duplicate, bytes unchanged', again.outcome === 'duplicate' && (await getQuotaRow(db, 'user-1')).quota_bytes === FREE_QUOTA_BYTES + 20 * GB);
  const asyncOk = await settleFortressSession({
    admin: db, stripe,
    session: { ...custom, id: 'cs_async', subscription: 'sub_cust2' },
  });
  // async_payment_succeeded is handled by the webhook gate, not the
  // settle helper — but a paid session settles whatever the event was.
  t('second custom subscription stacks on top', asyncOk.outcome === 'settled' && (await getQuotaRow(db, 'user-1')).quota_bytes === FREE_QUOTA_BYTES + 40 * GB);
}
{
  const db = makeFakeDb({ withCustomColumn: false });
  const stripe = makeFakeStripe();
  let threw = null;
  try {
    await settleFortressSession({
      admin: db, stripe,
      session: session({
        subscription: 'sub_cust1',
        metadata: { surface: 'fortress', kind: 'custom', custom_gb: '20', user_id: 'user-1' },
      }),
    });
  } catch (err) { threw = err; }
  t('custom settle without the id column throws (caller answers 500)', threw && /custom_subscription_ids/.test(threw.message));
}
// applyPurchase keeps its stacking-preservation behaviour.
{
  const db = makeFakeDb();
  await ensureQuotaRow(db, 'user-1');
  await applyStackPurchase(db, { userId: 'user-1', addedBytes: 30 * GB, subscriptionId: 'sub_c1', sessionId: 'cs_1' });
  const row = await applyPurchase(db, { userId: 'user-1', tierId: '250gb', quotaBytes: 250 * GB, stripeCustomerId: 'cus_test', stripeSubscriptionId: 'sub_f1' });
  t('fixed-tier change preserves stacked custom room', row.quota_bytes === 250 * GB + 30 * GB && row.tier === '250gb');
}

console.error = origError;
if (failures.length) {
  console.log(`webhook-fortress: ${passed} passed, ${failures.length} failed`);
  for (const name of failures) console.log(`FAIL: ${name}`);
  process.exit(1);
}
console.log(`webhook-fortress: ${passed} passed, 0 failed`);
