// tests/ledger-csv.test.mjs
// Headless tests for lib/ledger/csv.js (CSV shape) and lib/ledger/pools.js
// (profit / user-pot / Olympus-pool math). Pure helpers, fake data only.
// Run: node tests/ledger-csv.test.mjs (from the repo root).
import { ledgerToCsv, LEDGER_CSV_COLUMNS } from '../lib/ledger/csv.js';
import { computePools, AETHER_USD_CENTS, aetherToUsdCents } from '../lib/ledger/pools.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// --- CSV shape ---
t('header has 17 columns', LEDGER_CSV_COLUMNS.length === 17);
t('header starts id,created_at,user_id and ends meta', LEDGER_CSV_COLUMNS[0] === 'id' && LEDGER_CSV_COLUMNS[LEDGER_CSV_COLUMNS.length - 1] === 'meta');
t('header includes the split columns', ['gross_cents', 'stripe_fee_cents', 'platform_fee_cents', 'seller_net_cents', 'printful_cost_cents', 'olympus_cost_cents'].every((c) => LEDGER_CSV_COLUMNS.includes(c)));

{
  const csv = ledgerToCsv([]);
  const lines = csv.trim().split('\n');
  t('empty rows -> header only', lines.length === 1 && lines[0] === LEDGER_CSV_COLUMNS.join(','));
}
{
  const rows = [
    { id: '1', created_at: '2026-12-10T00:00:00Z', user_id: 'u1', surface: 'store', kind: 'payment', gross_cents: 9500, stripe_fee_cents: 320, platform_fee_cents: 100, seller_net_cents: 9080, printful_cost_cents: 5795, olympus_cost_cents: 0, currency: 'cad', processor: 'stripe', processor_reference: 'cs_1', reverses_reference: null, status: 'settled', meta: {} },
    { id: '2', created_at: '2026-12-10T01:00:00Z', user_id: null, surface: 'hermes', kind: 'payment', gross_cents: 200, stripe_fee_cents: 30, platform_fee_cents: 200, seller_net_cents: 0, printful_cost_cents: 0, olympus_cost_cents: 0, currency: 'usd', processor: 'stripe', processor_reference: 'cs_2', reverses_reference: null, status: 'settled', meta: { note: 'a,b "quoted"' } },
  ];
  const csv = ledgerToCsv(rows);
  const lines = csv.trim().split('\n');
  t('two rows -> header + 2 lines', lines.length === 3);
  t('first row keeps column order', lines[1].startsWith('1,2026-12-10T00:00:00Z,u1,store,payment,9500,320,100,9080,5795,0,cad,stripe,cs_1,,settled,{}'));
  t('null user_id renders empty', lines[2].split(',')[2] === '');
  const metaCell = lines[2].slice(lines[2].lastIndexOf(',settled,') + 9);
  t('meta with comma+quotes is RFC-4180 quoted', metaCell.startsWith('"') && metaCell.includes('""note""') && metaCell.endsWith('"'));
}

// --- pools ---
{
  const p = computePools([]);
  t('empty ledger -> all pools zero', p.profit_cents === 0 && p.user_pot_cents === 0 && p.olympus_pool_cents === 0);
}
{
  // $5 sale: $1 platform fee. Mall: $2 listing fee (platform_fee 200).
  const p = computePools([
    { kind: 'payment', platform_fee_cents: 100, gross_cents: 500 },
    { kind: 'payment', platform_fee_cents: 200, gross_cents: 200 },
  ]);
  t('profit = platform fees', p.revenue_cents === 300 && p.profit_cents === 300);
  t('50/50 split of profit', p.user_pot_cents === 150 && p.olympus_pool_cents === 150);
}
{
  // Odd profit splits floor to the user pot; Olympus keeps the remainder.
  const p = computePools([{ kind: 'payment', platform_fee_cents: 101, gross_cents: 101 }]);
  t('odd profit: user pot floors, Olympus keeps the cent', p.user_pot_cents === 50 && p.olympus_pool_cents === 51);
}
{
  // Refund gives the platform fee back; standalone cost reduces profit.
  // Dec 11 rule: the user half SHARES the loss — user pot goes negative
  // by half, Olympus takes only its own half (not the whole loss).
  const p = computePools([
    { kind: 'payment', platform_fee_cents: 100, gross_cents: 500 },
    { kind: 'refund', platform_fee_cents: 100, gross_cents: 500 },
    { kind: 'cost', gross_cents: 40 },
  ]);
  t('refund nets the fee; cost subtracts', p.revenue_cents === 0 && p.costs_cents === 40 && p.profit_cents === -40);
  t('negative profit -> user pot shares the loss (-20), Olympus takes its own half (-20)', p.user_pot_cents === -20 && p.olympus_pool_cents === -20);
}
{
  // A standalone 'fee' row (platform income with no sale) counts as revenue.
  const p = computePools([{ kind: 'fee', gross_cents: 200, platform_fee_cents: 0 }]);
  t('standalone fee row counts as revenue', p.profit_cents === 200 && p.user_pot_cents === 100);
}


// --- aether valuation (Merlin, Dec 10, 2026: 1 aether = $1 USD) ---
t('aether is $1 per unit', AETHER_USD_CENTS === 100);
t('1 aether values at 100 cents', aetherToUsdCents(1) === 100);
t('40 aether (daily refinery cap) values at $40', aetherToUsdCents(40) === 4000);
t('fractional aether rounds to whole cents', aetherToUsdCents(0.5) === 50);
t('zero/negative/garbage aether values at 0', aetherToUsdCents(0) === 0 && aetherToUsdCents(-3) === 0 && aetherToUsdCents('abc') === 0);

console.log(`ledger-csv: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
