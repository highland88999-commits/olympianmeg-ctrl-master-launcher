// tests/oracle-pricing.test.mjs — Oracle pricing advice + cost-coverage
// rule (Merlin, Dec 10, 2026 — PROGRAM COST RULE). Run:
// node tests/oracle-pricing.test.mjs (from the repo root). No browser, no
// network — pure validation in lib/oracle/constants.js.
import {
  ORACLE_FEE_CENTS,
  ORACLE_PRICING_ADVICE,
  ORACLE_THIRD_PARTY_COSTS_MAX,
  validateOracleRequest,
} from '../lib/oracle/constants.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

const base = { title: 'Zero-gravity gardening sim', description: 'A world to walk around in.', god_category: 'ATHENA', bounty_cents: 500 };

// --- the advice says $1.00 per transaction, in plain words ---
t('fee is $1.00 per transaction', ORACLE_FEE_CENTS === 100);
t('advice names the $1.00 platform fee per transaction', ORACLE_PRICING_ADVICE.includes('$1.00') && ORACLE_PRICING_ADVICE.includes('every transaction'));
t('advice names the card fee', ORACLE_PRICING_ADVICE.toLowerCase().includes('card fee'));
t('advice names outside services / third-party cost', ORACLE_PRICING_ADVICE.includes('outside service'));
t('advice says below-cost programs will not be published', ORACLE_PRICING_ADVICE.includes('will not be published'));

// --- cost declaration passes through when given ---
{
  const v = validateOracleRequest({ ...base, third_party_costs: 'Weather API, $20/month', costs_variable: false, costs_confirmed: false });
  t('known costs accepted', v.ok === true && v.value.third_party_costs === 'Weather API, $20/month');
}
{
  const v = validateOracleRequest({ ...base });
  t('no costs declared is fine', v.ok === true && v.value.third_party_costs === '' && v.value.costs_variable === false);
}

// --- variable / unknown costs REQUIRE the confirmation ---
{
  const v = validateOracleRequest({ ...base, third_party_costs: 'Map API, price varies', costs_variable: true, costs_confirmed: false });
  t('variable costs without confirmation are refused', v.ok === false && /confirm/i.test(v.error || ''));
}
{
  const v = validateOracleRequest({ ...base, third_party_costs: 'Map API, price varies', costs_variable: true, costs_confirmed: true });
  t('variable costs WITH confirmation are accepted', v.ok === true && v.value.costs_variable === true && v.value.costs_confirmed === true);
}
{
  const v = validateOracleRequest({ ...base, costs_variable: 'true', costs_confirmed: 'true' });
  t('string "true" counts for the confirmation', v.ok === true);
}

// --- bounds ---
{
  const v = validateOracleRequest({ ...base, third_party_costs: 'x'.repeat(ORACLE_THIRD_PARTY_COSTS_MAX + 1) });
  t('over-long costs note refused', v.ok === false);
}
{
  const v = validateOracleRequest({ ...base, title: 'x' });
  t('existing title validation still applies', v.ok === false);
}

console.log(`oracle-pricing: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
