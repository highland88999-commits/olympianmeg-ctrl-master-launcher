// tests/ledger-pools.test.mjs
// Headless tests for the profit-pot rule (Dec 11, 2026, "The plan is as
// such"): half of profit goes into a user pot, half to Olympus — and the
// user half SHARES losses, so it goes negative when profit is negative
// (it covers shortfalls while the economy balances out, until it reaches
// a positive threshold). The positive threshold is read as ZERO (the
// video gives no number): the pot must climb back to >= 0 before any
// distribution can happen. Distribution itself is not built.
// These tests FAIL on the old code (which clamped the user pot at 0 and
// let the Olympus pool absorb the whole loss) and PASS on the new code.
// Pure helper, fake data only. Run: node tests/ledger-pools.test.mjs
// (from the repo root).
import { computePools, USER_POT_POSITIVE_THRESHOLD_CENTS } from '../lib/ledger/pools.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

// A 'fee' row with gross_cents = profit, platform_fee_cents 0, is the
// simplest way to put a chosen profit into computePools.
const profitRows = (cents) => [{ kind: 'fee', gross_cents: cents, platform_fee_cents: 0 }];

{
  const p = computePools(profitRows(10000));
  t('profit +$100 -> user pot +$50', p.profit_cents === 10000 && p.user_pot_cents === 5000);
  t('profit +$100 -> Olympus pool +$50', p.olympus_pool_cents === 5000);
  t('profit +$100 -> pools sum to profit', p.user_pot_cents + p.olympus_pool_cents === p.profit_cents);
}
{
  const p = computePools(profitRows(0));
  t('profit $0 -> user pot $0', p.profit_cents === 0 && p.user_pot_cents === 0);
  t('profit $0 -> Olympus pool $0', p.olympus_pool_cents === 0);
}
{
  const p = computePools(profitRows(-10000));
  t('profit -$100 -> user pot -$50 (user half shares the loss)', p.profit_cents === -10000 && p.user_pot_cents === -5000);
  t('profit -$100 -> Olympus pool -$50 (its own half only)', p.olympus_pool_cents === -5000);
  t('profit -$100 -> pools sum to profit', p.user_pot_cents + p.olympus_pool_cents === p.profit_cents);
}
{
  // Odd negative profit: floor(-101 / 2) = -51 to the user pot, -50 to
  // Olympus. The floor rule is the same in both directions.
  const p = computePools(profitRows(-101));
  t('odd negative profit: user pot floors to -51, Olympus keeps -50', p.user_pot_cents === -51 && p.olympus_pool_cents === -50);
}
{
  // A loss made of a refund + a cost, like the real ledger sees it.
  const p = computePools([
    { kind: 'payment', platform_fee_cents: 100, gross_cents: 500 },
    { kind: 'refund', platform_fee_cents: 100, gross_cents: 500 },
    { kind: 'cost', gross_cents: 10000 },
  ]);
  t('refund + cost -> profit -$100, user pot -$50, Olympus -$50', p.profit_cents === -10000 && p.user_pot_cents === -5000 && p.olympus_pool_cents === -5000);
}
{
  // Threshold reading: zero until Merlin names a number.
  t('positive threshold is read as zero (Merlin to confirm the number)', USER_POT_POSITIVE_THRESHOLD_CENTS === 0);
}

console.log(`ledger-pools: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
