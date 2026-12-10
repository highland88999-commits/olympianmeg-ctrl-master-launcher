// tests/auction-settle.test.mjs
// Headless tests for the webhook-fixes auction round (Fix 6, AUDIT R6):
//   - settle claim: conditional on the listing row, stale takeover, 409
//     on conflict, released on failure (lib/auction/settle.js)
//   - card buy-now: buyer's payment method attached before confirming,
//     deterministic idempotency key (no double charge on retry)
//   - crash-safe card capture: an already-succeeded intent is not captured twice
//   - wallet bid-raise delta hold (bidHoldDelta)
//   - claim-then-release of bid holds (releaseActiveBidHold)
//   - settleAuctionListing: no-bid close, winner settle, loser release
// Run: node tests/auction-settle.test.mjs (from the repo root).
// No browser, no network. Stripe + Supabase are in-memory fakes.
import { register } from 'node:module';
register(new URL('./test-loader.mjs', import.meta.url));

process.env.ORACLE_FEE_RECIPIENT_USER_ID = 'merlin-user';

const {
  settleSale,
  settleAuctionListing,
  releaseActiveBidHold,
  isStaleSettleClaim,
  buyNowIdempotencyKey,
  bidHoldDelta,
  settleClaimConflictError,
  SETTLE_CLAIM_STALE_MS,
} = await import('../lib/auction/settle.js');

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// ---------------------------------------------------------------------------
// In-memory fake of the supabase-js surface settle.js uses.
// Builders are thenable (awaiting one runs the select/update), and
// maybeSingle/single are explicit terminals, like the real client.
// ---------------------------------------------------------------------------
let seq = 0;
function makeFakeAdmin(seed = {}) {
  const db = {
    auction_listings: [],
    auction_bids: [],
    auction_sales: [],
    world_engine_assets: [],
    wallets: [],
    wallet_transactions: [],
    unified_ledger: [],
    ...seed,
  };
  function makeBuilder(table, op, payload) {
    const filters = [];
    const state = { op, payload, table, orderCol: null, orderAsc: true, limitN: null };
    function runSelect() {
      let rows = db[table].filter((r) => filters.every((f) => f(r)));
      if (state.orderCol) {
        const col = state.orderCol;
        rows = [...rows].sort((a, b) => {
          const av = a[col] ?? '';
          const bv = b[col] ?? '';
          if (av === bv) return 0;
          const cmp = av < bv ? -1 : 1;
          return state.orderAsc ? cmp : -cmp;
        });
      }
      if (state.limitN != null) rows = rows.slice(0, state.limitN);
      return rows.map((r) => ({ ...r }));
    }
    function run() {
      if (state.op === 'select') return { data: runSelect(), error: null };
      if (state.op === 'update') {
        const rows = db[table].filter((r) => filters.every((f) => f(r)));
        for (const r of rows) Object.assign(r, state.payload);
        return { data: rows.map((r) => ({ ...r })), error: null };
      }
      return { data: null, error: null };
    }
    const builder = {
      select() { return builder; },
      eq(col, val) { filters.push((r) => r[col] === val); return builder; },
      neq(col, val) { filters.push((r) => r[col] !== val); return builder; },
      in(col, vals) { filters.push((r) => vals.includes(r[col])); return builder; },
      lt(col, val) { filters.push((r) => r[col] < val); return builder; },
      is(col, val) { filters.push((r) => (val === null ? r[col] == null : r[col] === val)); return builder; },
      not(col, opName, val) {
        if (opName === 'is' && val === null) filters.push((r) => r[col] != null);
        return builder;
      },
      or(expr) {
        const clauses = String(expr).split(',').map((c) => {
          const m = c.match(/^([^.]+)\.(is|lt|gt|eq)\.(.+)$/);
          if (!m) return () => false;
          const [, col, opName, val] = m;
          if (opName === 'is' && val === 'null') return (r) => r[col] == null;
          if (opName === 'lt') return (r) => r[col] != null && String(r[col]) < val;
          if (opName === 'gt') return (r) => r[col] != null && String(r[col]) > val;
          return (r) => String(r[col]) === val;
        });
        filters.push((r) => clauses.some((fn) => fn(r)));
        return builder;
      },
      order(col, opts = {}) { state.orderCol = col; state.orderAsc = opts.ascending !== false; return builder; },
      limit(n) { state.limitN = n; return builder; },
      async maybeSingle() {
        const rows = runSelect();
        return { data: rows.length ? { ...rows[0] } : null, error: null };
      },
      async single() {
        const rows = runSelect();
        if (!rows.length) return { data: null, error: { code: 'PGRST116', message: 'none' } };
        return { data: { ...rows[0] }, error: null };
      },
      then(resolve, reject) {
        try { resolve(run()); } catch (e) { reject(e); }
      },
    };
    return builder;
  }
  return {
    db,
    from(table) {
      const rows = db[table];
      if (!rows) throw new Error(`unknown table ${table}`);
      return {
        select() { return makeBuilder(table, 'select'); },
        insert(row) {
          if (table === 'wallet_transactions' && row.reference && rows.some((r) => r.reference === row.reference)) {
            return { select: () => ({ single: async () => ({ data: null, error: { code: '23505', message: 'duplicate reference' } }) }) };
          }
          if (table === 'wallets' && rows.some((r) => r.user_id === row.user_id)) {
            return { select: () => ({ single: async () => ({ data: null, error: { code: '23505', message: 'duplicate user_id' } }) }) };
          }
          const inserted = { id: `fake-${++seq}`, created_at: new Date().toISOString(), ...row };
          rows.push(inserted);
          return { select: () => ({ single: async () => ({ data: { ...inserted }, error: null }) }) };
        },
        update(patch) { return makeBuilder(table, 'update', patch); },
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Fake Stripe: intents can be seeded; create/capture/cancel are counted.
// ---------------------------------------------------------------------------
function makeFakeStripe() {
  const intents = new Map();
  const calls = { created: 0, captured: 0, cancelled: 0, retrieved: 0 };
  return {
    calls,
    seedIntent(pi) { intents.set(pi.id, { ...pi }); },
    paymentIntents: {
      async create(params, opts) {
        calls.created++;
        const pi = {
          id: `pi_${calls.created}`,
          status: 'succeeded',
          amount: params.amount,
          client_secret: 'secret_x',
          metadata: params.metadata || {},
          payment_method: params.payment_method || null,
          idempotencyKey: opts?.idempotencyKey || null,
          charges: { data: [{ balance_transaction: { fee: 80 } }] },
        };
        intents.set(pi.id, pi);
        return { ...pi };
      },
      async retrieve(id) {
        calls.retrieved++;
        const pi = intents.get(id);
        if (!pi) return { id, status: 'requires_capture', charges: { data: [] } };
        return { ...pi };
      },
      async capture(id) {
        calls.captured++;
        const pi = intents.get(id);
        if (!pi) throw new Error('no such intent');
        pi.status = 'succeeded';
        return { ...pi };
      },
      async cancel(id) {
        calls.cancelled++;
        const pi = intents.get(id);
        if (pi) pi.status = 'canceled';
        return { ...(pi || { id, status: 'canceled' }) };
      },
    },
    balanceTransactions: {
      async retrieve() { return { fee: 80 }; },
    },
  };
}

function walletRow(userId, balance, held) {
  return { id: `w-${userId}`, user_id: userId, currency: 'usd', balance_cents: balance, held_cents: held };
}

// --- Pure helpers ---
t('claim stale: null sold_at is stale', isStaleSettleClaim(null) === true);
t('claim stale: garbage sold_at is stale', isStaleSettleClaim('not-a-date') === true);
{
  const now = Date.now();
  t('claim stale: fresh claim is live', isStaleSettleClaim(new Date(now - 60 * 1000).toISOString(), now) === false);
  t('claim stale: 10-min-old claim is stale', isStaleSettleClaim(new Date(now - 10 * 60 * 1000).toISOString(), now) === true);
  t('claim stale: boundary honours the window', isStaleSettleClaim(new Date(now - SETTLE_CLAIM_STALE_MS - 1).toISOString(), now, SETTLE_CLAIM_STALE_MS) === true);
}
t('buy-now key is deterministic', buyNowIdempotencyKey('L1', 'U1', 'pm_1') === buyNowIdempotencyKey('L1', 'U1', 'pm_1'));
t('buy-now key differs by card', buyNowIdempotencyKey('L1', 'U1', 'pm_1') !== buyNowIdempotencyKey('L1', 'U1', 'pm_2'));
t('buy-now key differs by buyer', buyNowIdempotencyKey('L1', 'U1', 'pm_1') !== buyNowIdempotencyKey('L1', 'U2', 'pm_1'));
t('buy-now key differs by listing', buyNowIdempotencyKey('L1', 'U1', 'pm_1') !== buyNowIdempotencyKey('L2', 'U1', 'pm_1'));
t('hold delta: raise 100 -> 110 holds 10', bidHoldDelta(11000, 10000) === 1000);
t('hold delta: first bid holds it all', bidHoldDelta(5000, 0) === 5000);
t('hold delta: already-held covers it holds 0', bidHoldDelta(10000, 10000) === 0);
t('hold delta: over-held clamps to 0', bidHoldDelta(5000, 8000) === 0);
t('hold delta: junk coerces to 0', bidHoldDelta('abc', null) === 0);
{
  const err = settleClaimConflictError();
  t('claim conflict is a 409', err.status === 409 && /already being settled/.test(err.message));
}

// --- Wallet auction settle (happy path + duplicate + loser release) ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-1', user_id: 'seller-1', display_name: 'Sword', category: 'weapon', asset_url: 'https://x', generation_params: { a: 1 }, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-1', asset_id: 'asset-1', seller_id: 'seller-1', title: 'Sword', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 5000, current_bidder_id: 'winner-1', status: 'live', sold_at: null, ends_at: new Date(Date.now() - 1000).toISOString() }],
    auction_bids: [
      { id: 'bid-win', listing_id: 'listing-1', bidder_id: 'winner-1', amount_cents: 5000, pay_method: 'wallet', stripe_payment_intent_id: null, status: 'active', created_at: '2026-12-10T10:00:00.000Z' },
      { id: 'bid-lose', listing_id: 'listing-1', bidder_id: 'loser-1', amount_cents: 3000, pay_method: 'wallet', stripe_payment_intent_id: null, status: 'active', created_at: '2026-12-10T09:00:00.000Z' },
    ],
    wallets: [walletRow('winner-1', 10000, 5000), walletRow('loser-1', 8000, 3000), walletRow('seller-1', 0, 0)],
  });
  const stripe = makeFakeStripe();
  const listing = admin.db.auction_listings[0];
  const out = await settleAuctionListing({ admin, stripe, listing });
  t('auction settle sells', out.sold === true && !!out.sale);
  t('listing flips to sold', admin.db.auction_listings[0].status === 'sold');
  t('asset transfers to winner, unlisted', admin.db.world_engine_assets[0].user_id === 'winner-1' && admin.db.world_engine_assets[0].is_listed === false);
  const winnerWallet = admin.db.wallets.find((w) => w.user_id === 'winner-1');
  t('winner hold converts to debit (balance 5000, held 0)', winnerWallet.balance_cents === 5000 && winnerWallet.held_cents === 0);
  const sellerWallet = admin.db.wallets.find((w) => w.user_id === 'seller-1');
  t('seller credited net of $1 fee (4900)', sellerWallet.balance_cents === 4900);
  const merlinWallet = admin.db.wallets.find((w) => w.user_id === 'merlin-user');
  t('oracle $1 fee lands with Merlin', merlinWallet && merlinWallet.balance_cents === 100);
  const loserWallet = admin.db.wallets.find((w) => w.user_id === 'loser-1');
  t('loser hold released (held 0, balance untouched)', loserWallet.held_cents === 0 && loserWallet.balance_cents === 8000);
  t('loser bid refunded, winner bid won',
    admin.db.auction_bids.find((b) => b.id === 'bid-lose').status === 'refunded' &&
    admin.db.auction_bids.find((b) => b.id === 'bid-win').status === 'won');
  t('sale row records the price', admin.db.auction_sales.length === 1 && admin.db.auction_sales[0].sale_price_cents === 5000);

  // Second settle: the listing is sold, so the helper 409s and nothing moves.
  let threw409 = false;
  try { await settleAuctionListing({ admin, stripe, listing }); } catch (e) { threw409 = e.status === 409; }
  t('second settle 409s', threw409 === true);
  t('second settle moves no money', admin.db.wallets.find((w) => w.user_id === 'seller-1').balance_cents === 4900);
}

// --- No-bid settle closes unsold ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-2', user_id: 'seller-1', display_name: 'Shield', category: 'object', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-2', asset_id: 'asset-2', seller_id: 'seller-1', title: 'Shield', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 0, current_bidder_id: null, status: 'live', sold_at: null, ends_at: new Date(Date.now() - 1000).toISOString() }],
    wallets: [walletRow('seller-1', 0, 0)],
  });
  const out = await settleAuctionListing({ admin, stripe: makeFakeStripe(), listing: admin.db.auction_listings[0] });
  t('no-bid settle closes unsold', out.sold === false && out.closed === true);
  t('closed listing unlists the asset', admin.db.auction_listings[0].status === 'closed' && admin.db.world_engine_assets[0].is_listed === false);
}

// --- Claim conflict: a fresh claim blocks a second settle, moves no money ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-3', user_id: 'seller-1', display_name: 'Bow', category: 'weapon', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-3', asset_id: 'asset-3', seller_id: 'seller-1', title: 'Bow', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 5000, current_bidder_id: 'winner-1', status: 'live', sold_at: new Date().toISOString(), ends_at: new Date(Date.now() - 1000).toISOString() }],
    auction_bids: [{ id: 'bid-3', listing_id: 'listing-3', bidder_id: 'winner-1', amount_cents: 5000, pay_method: 'wallet', stripe_payment_intent_id: null, status: 'active', created_at: '2026-12-10T10:00:00.000Z' }],
    wallets: [walletRow('winner-1', 10000, 5000), walletRow('seller-1', 0, 0)],
  });
  let err = null;
  try {
    await settleSale({ admin, stripe: makeFakeStripe(), listing: admin.db.auction_listings[0], winnerId: 'winner-1', salePriceCents: 5000, saleType: 'auction', payMethod: 'wallet' });
  } catch (e) { err = e; }
  t('live claim -> 409, no money moves', err && err.status === 409);
  t('blocked settle leaves the hold in place', admin.db.wallets.find((w) => w.user_id === 'winner-1').held_cents === 5000);
  t('blocked settle leaves the listing live', admin.db.auction_listings[0].status === 'live');
}

// --- Stale claim is taken over ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-4', user_id: 'seller-1', display_name: 'Axe', category: 'weapon', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-4', asset_id: 'asset-4', seller_id: 'seller-1', title: 'Axe', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 5000, current_bidder_id: 'winner-1', status: 'live', sold_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(), ends_at: new Date(Date.now() - 1000).toISOString() }],
    auction_bids: [{ id: 'bid-4', listing_id: 'listing-4', bidder_id: 'winner-1', amount_cents: 5000, pay_method: 'wallet', stripe_payment_intent_id: null, status: 'active', created_at: '2026-12-10T10:00:00.000Z' }],
    wallets: [walletRow('winner-1', 10000, 5000), walletRow('seller-1', 0, 0)],
  });
  const out = await settleSale({ admin, stripe: makeFakeStripe(), listing: admin.db.auction_listings[0], winnerId: 'winner-1', salePriceCents: 5000, saleType: 'auction', payMethod: 'wallet' });
  t('stale claim is taken over and the sale lands', out.duplicate === false && admin.db.auction_listings[0].status === 'sold');
}

// --- Card buy-now: payment method attached, idempotent on retry ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-5', user_id: 'seller-1', display_name: 'Helm', category: 'object', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'fixed' }],
    auction_listings: [{ id: 'listing-5', asset_id: 'asset-5', seller_id: 'seller-1', title: 'Helm', listing_type: 'fixed', starting_bid_cents: 0, buy_now_price_cents: 2500, current_bid_cents: 0, current_bidder_id: null, status: 'live', sold_at: null, ends_at: null }],
    wallets: [walletRow('buyer-1', 0, 0), walletRow('seller-1', 0, 0)],
  });
  const stripe = makeFakeStripe();
  const listing = admin.db.auction_listings[0];
  const out = await settleSale({ admin, stripe, listing, winnerId: 'buyer-1', salePriceCents: 2500, saleType: 'buy_now', payMethod: 'stripe', paymentMethodId: 'pm_card_1' });
  t('card buy-now sells', out.duplicate === false && !!out.sale);
  t('intent created once with the payment method attached', stripe.calls.created === 1);
  const created = await stripe.paymentIntents.retrieve('pi_1');
  t('intent carries the buyer card', created.payment_method === 'pm_card_1');
  t('intent carries the deterministic idempotency key', created.idempotencyKey === 'auction:buy-now:listing-5:buyer-1:pm_card_1');
  const sellerWallet = admin.db.wallets.find((w) => w.user_id === 'seller-1');
  t('seller credited net of Stripe fee + $1 (2320)', sellerWallet.balance_cents === 2320);
  // Retry: listing is sold, so the duplicate path returns without charging again.
  const out2 = await settleSale({ admin, stripe, listing, winnerId: 'buyer-1', salePriceCents: 2500, saleType: 'buy_now', payMethod: 'stripe', paymentMethodId: 'pm_card_1' });
  t('retried buy-now is a duplicate and charges nothing more', out2.duplicate === true && stripe.calls.created === 1);
  t('duplicate buy-now moves no more money', admin.db.wallets.find((w) => w.user_id === 'seller-1').balance_cents === 2320);
}

// --- Card buy-now without a payment method is refused before any charge ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-6', user_id: 'seller-1', display_name: 'Ring', category: 'object', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'fixed' }],
    auction_listings: [{ id: 'listing-6', asset_id: 'asset-6', seller_id: 'seller-1', title: 'Ring', listing_type: 'fixed', starting_bid_cents: 0, buy_now_price_cents: 2500, current_bid_cents: 0, current_bidder_id: null, status: 'live', sold_at: null, ends_at: null }],
    wallets: [walletRow('buyer-1', 0, 0), walletRow('seller-1', 0, 0)],
  });
  const stripe = makeFakeStripe();
  let err = null;
  try {
    await settleSale({ admin, stripe, listing: admin.db.auction_listings[0], winnerId: 'buyer-1', salePriceCents: 2500, saleType: 'buy_now', payMethod: 'stripe' });
  } catch (e) { err = e; }
  t('card buy-now without a payment method throws', err && /Add your card/.test(err.message));
  t('no intent is created without a payment method', stripe.calls.created === 0);
}

// --- Auction card win: already-succeeded intent is NOT captured twice ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-7', user_id: 'seller-1', display_name: 'Staff', category: 'weapon', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-7', asset_id: 'asset-7', seller_id: 'seller-1', title: 'Staff', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 5000, current_bidder_id: 'winner-1', status: 'live', sold_at: null, ends_at: new Date(Date.now() - 1000).toISOString() }],
    auction_bids: [{ id: 'bid-7', listing_id: 'listing-7', bidder_id: 'winner-1', amount_cents: 5000, pay_method: 'stripe', stripe_payment_intent_id: 'pi_win', status: 'active', created_at: '2026-12-10T10:00:00.000Z' }],
    wallets: [walletRow('winner-1', 0, 0), walletRow('seller-1', 0, 0)],
  });
  const stripe = makeFakeStripe();
  stripe.seedIntent({ id: 'pi_win', status: 'succeeded', amount: 5000, charges: { data: [{ balance_transaction: { fee: 80 } }] } });
  const out = await settleSale({ admin, stripe, listing: admin.db.auction_listings[0], winnerId: 'winner-1', salePriceCents: 5000, saleType: 'auction', payMethod: 'stripe' });
  t('already-captured win still settles', out.duplicate === false && admin.db.auction_listings[0].status === 'sold');
  t('capture is NOT called twice', stripe.calls.captured === 0);
  t('seller credited net of the real fee (4820)', admin.db.wallets.find((w) => w.user_id === 'seller-1').balance_cents === 4820);
}

// --- Auction card win: requires_capture intent IS captured once ---
{
  const admin = makeFakeAdmin({
    world_engine_assets: [{ id: 'asset-8', user_id: 'seller-1', display_name: 'Orb', category: 'object', asset_url: 'https://x', generation_params: {}, is_listed: true, listing_type: 'auction' }],
    auction_listings: [{ id: 'listing-8', asset_id: 'asset-8', seller_id: 'seller-1', title: 'Orb', listing_type: 'auction', starting_bid_cents: 500, current_bid_cents: 5000, current_bidder_id: 'winner-1', status: 'live', sold_at: null, ends_at: new Date(Date.now() - 1000).toISOString() }],
    auction_bids: [{ id: 'bid-8', listing_id: 'listing-8', bidder_id: 'winner-1', amount_cents: 5000, pay_method: 'stripe', stripe_payment_intent_id: 'pi_win2', status: 'active', created_at: '2026-12-10T10:00:00.000Z' }],
    wallets: [walletRow('winner-1', 0, 0), walletRow('seller-1', 0, 0)],
  });
  const stripe = makeFakeStripe();
  stripe.seedIntent({ id: 'pi_win2', status: 'requires_capture', amount: 5000, charges: { data: [{ balance_transaction: { fee: 80 } }] } });
  const out = await settleSale({ admin, stripe, listing: admin.db.auction_listings[0], winnerId: 'winner-1', salePriceCents: 5000, saleType: 'auction', payMethod: 'stripe' });
  t('authorized win captures once and settles', out.duplicate === false && stripe.calls.captured === 1);
}

// --- Claim-then-release: the second releaser loses ---
{
  const admin = makeFakeAdmin({
    auction_bids: [{ id: 'bid-9', listing_id: 'listing-9', bidder_id: 'loser-1', amount_cents: 3000, pay_method: 'wallet', stripe_payment_intent_id: null, status: 'active', created_at: '2026-12-10T10:00:00.000Z' }],
    wallets: [walletRow('loser-1', 8000, 3000)],
  });
  const bid = admin.db.auction_bids[0];
  const first = await releaseActiveBidHold(admin, null, bid, 'refunded');
  const second = await releaseActiveBidHold(admin, null, bid, 'refunded');
  t('first release owns the bid', first === true);
  t('second release loses the claim', second === false);
  t('hold released exactly once', admin.db.wallets.find((w) => w.user_id === 'loser-1').held_cents === 0);
}

console.log(`auction-settle: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
