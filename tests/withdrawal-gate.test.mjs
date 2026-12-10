// tests/withdrawal-gate.test.mjs — Withdrawal gate (Merlin, Dec 10, 2026):
// until e-transfer launches, only Merlin's own account may withdraw.
// Run: node tests/withdrawal-gate.test.mjs (from the repo root). No browser,
// no network — a fake Supabase admin stands in for the DB.
import {
  WITHDRAWAL_GATE_KEY,
  WITHDRAWAL_GATE_MESSAGE,
  getWithdrawalGateInfo,
  isOwnerUserId,
} from '../lib/wallet/lock.js';

let passed = 0, failed = 0;
function t(name, cond) {
  if (cond) passed++;
  else { failed++; console.error(`FAIL: ${name}`); }
}

function makeFakeAdmin(settings = {}, emails = {}) {
  return {
    from(table) {
      if (table !== 'wallet_settings') throw new Error(`unexpected table ${table}`);
      return {
        select() { return this; },
        eq(_k, key) { this._key = key; return this; },
        async maybeSingle() {
          const v = settings[this._key];
          if (v === undefined) return { data: null, error: null };
          return { data: { value: v }, error: null };
        },
      };
    },
    auth: {
      admin: {
        async getUserById(userId) {
          if (!(userId in emails)) throw new Error('User not found');
          return { data: { user: { email: emails[userId] } } };
        },
      },
    },
  };
}

const OWNER_ID = 'owner-1';
const OTHER_ID = 'user-2';
const emails = { [OWNER_ID]: 'olympiannexus@gmail.com', [OTHER_ID]: 'someone@example.com' };

// --- fail-closed: no row means the gate is CLOSED ---
{
  const gate = await getWithdrawalGateInfo(makeFakeAdmin({}, emails));
  t('no settings row -> gate closed (owner only)', gate.ownerOnly === true && gate.open === false);
}
{
  const gate = await getWithdrawalGateInfo(makeFakeAdmin({ [WITHDRAWAL_GATE_KEY]: 'false' }, emails));
  t("'false' -> gate closed", gate.ownerOnly === true && gate.open === false);
}
{
  const gate = await getWithdrawalGateInfo(makeFakeAdmin({ [WITHDRAWAL_GATE_KEY]: 'yes' }, emails));
  t("'yes' (not the literal 'true') -> gate closed", gate.ownerOnly === true);
}
{
  const gate = await getWithdrawalGateInfo(makeFakeAdmin({ [WITHDRAWAL_GATE_KEY]: 'true' }, emails));
  t("'true' -> gate open", gate.open === true && gate.ownerOnly === false);
}
{
  const gate = await getWithdrawalGateInfo(makeFakeAdmin({ [WITHDRAWAL_GATE_KEY]: ' TRUE ' }, emails));
  t("' TRUE ' (trimmed, case-insensitive) -> gate open", gate.open === true);
}
{
  const broken = { from() { throw new Error('db down'); }, auth: { admin: {} } };
  const gate = await getWithdrawalGateInfo(broken);
  t('settings read throws -> gate closed (fail-closed)', gate.ownerOnly === true);
}

// --- owner identification uses the existing owner email ---
{
  const admin = makeFakeAdmin({}, emails);
  t('owner user id recognised', (await isOwnerUserId(admin, OWNER_ID)) === true);
  t('other user id is not the owner', (await isOwnerUserId(admin, OTHER_ID)) === false);
  t('unknown user id is not the owner (fail-closed)', (await isOwnerUserId(admin, 'ghost')) === false);
}

// --- the refusal says the plain-words line ---
t('refusal message names the e-transfer launch', WITHDRAWAL_GATE_MESSAGE.includes('Withdrawals open when e-transfer launches'));
t('gate key is the e-transfer flag', WITHDRAWAL_GATE_KEY === 'etransfer_withdrawals_open');

console.log(`withdrawal-gate: ${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
