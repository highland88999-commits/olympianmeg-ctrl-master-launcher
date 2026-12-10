// tests/wise-balance.test.mjs — Wise CAD balance check (Dec 10, 2026).
// The etransfer queue used to fund blind: it only discovered a short
// platform balance when fundTransfer failed. getWiseCadBalance reads the
// available CAD balance (amount minus reserved) BEFORE any payout is
// queued, so the queue can park rows as paused-funds instead.
// Run: node tests/wise-balance.test.mjs (from the repo root). No browser,
// no network — global fetch is stubbed.
// Note: lib/payouts/wise.js reads WISE_API_TOKEN / WISE_PROFILE_ID at call
// time, so the tests set them per test and restore them after.
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { getWiseCadBalance, transferBelongsToWithdrawal } from '../lib/payouts/wise.js';

const origFetch = globalThis.fetch;
const origToken = process.env.WISE_API_TOKEN;
const origProfile = process.env.WISE_PROFILE_ID;

function jsonResponse(data, ok = true, status = 200) {
  return { ok, status, text: async () => JSON.stringify(data) };
}

beforeEach(() => {
  process.env.WISE_API_TOKEN = 'test-token';
  process.env.WISE_PROFILE_ID = '12345';
});

afterEach(() => {
  globalThis.fetch = origFetch;
  if (origToken === undefined) delete process.env.WISE_API_TOKEN;
  else process.env.WISE_API_TOKEN = origToken;
  if (origProfile === undefined) delete process.env.WISE_PROFILE_ID;
  else process.env.WISE_PROFILE_ID = origProfile;
});

describe('getWiseCadBalance', () => {
  it('returns available CAD cents: amount minus reserved', async () => {
    let seenUrl = '';
    globalThis.fetch = async (url) => {
      seenUrl = String(url);
      return jsonResponse([
        { id: 1, currency: 'USD', amount: { value: 999.99 }, reservedAmount: { value: 0 } },
        { id: 2, currency: 'CAD', amount: { value: 100.50 }, reservedAmount: { value: 0.50 } },
      ]);
    };
    const bal = await getWiseCadBalance();
    assert.equal(bal.cents, 10000);
    assert.equal(bal.found, true);
    assert.equal(bal.balanceId, 2);
    assert.match(seenUrl, /\/v1\/profiles\/12345\/balances/);
  });

  it('floors at zero when reserved exceeds the amount', async () => {
    globalThis.fetch = async () => jsonResponse([
      { id: 7, currency: 'CAD', amount: { value: 1.00 }, reservedAmount: { value: 5.00 } },
    ]);
    const bal = await getWiseCadBalance();
    assert.equal(bal.cents, 0);
    assert.equal(bal.found, true);
  });

  it('reports found:false when the profile has no CAD balance', async () => {
    globalThis.fetch = async () => jsonResponse([
      { id: 1, currency: 'USD', amount: { value: 10 }, reservedAmount: { value: 0 } },
    ]);
    const bal = await getWiseCadBalance();
    assert.equal(bal.cents, 0);
    assert.equal(bal.found, false);
    assert.equal(bal.balanceId, null);
  });

  it('throws on an API failure — the caller treats it as unknown, never as zero', async () => {
    globalThis.fetch = async () => jsonResponse({ message: 'Unauthorized' }, false, 401);
    await assert.rejects(getWiseCadBalance(), /Wise API error \(401\)/);
  });

  it('throws when Wise is not configured', async () => {
    delete process.env.WISE_API_TOKEN;
    await assert.rejects(getWiseCadBalance(), /WISE_API_TOKEN/);
  });
});

describe('transferBelongsToWithdrawal', () => {
  it('matches the transfer the queue created for this withdrawal', () => {
    assert.equal(
      transferBelongsToWithdrawal({ customerTransactionId: 'etransfer:abc-123' }, 'abc-123'),
      true,
    );
  });

  it('rejects a transfer recorded for a different withdrawal', () => {
    assert.equal(
      transferBelongsToWithdrawal({ customerTransactionId: 'etransfer:other-9' }, 'abc-123'),
      false,
    );
  });

  it('rejects a transfer with no customer transaction id', () => {
    assert.equal(transferBelongsToWithdrawal({ status: 'outgoing_payment_sent' }, 'abc-123'), false);
    assert.equal(transferBelongsToWithdrawal(null, 'abc-123'), false);
  });
});
