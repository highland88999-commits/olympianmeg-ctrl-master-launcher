// app/wallet/page.jsx
// The user's in-house wallet: balance, full timestamped history,
// withdrawals. Every program's earnings land here.
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import LoadWalletCard from '@/components/billboards/LoadWalletCard';
import PriceNoticePopup from '@/components/billboards/PriceNoticePopup';
import CurrencyTiles from '@/components/wallet/CurrencyTiles';
import PressGlowStyle from '@/components/wallet/PressGlowStyle';
import { useBackpack } from '@/lib/backpack/store';

async function authed(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Sign in to view your wallet.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  let res;
  try {
    res = await fetch(path, {
      ...opts, signal: ctrl.signal,
      headers: { ...(opts.headers || {}), Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    if (e && e.name === 'AbortError') throw new Error('The wallet took too long to answer. Nothing moved — try again.');
    throw e;
  } finally { clearTimeout(timer); }
  const data = await res.json().catch(() => ({}));
  if (!data.ok) throw new Error(data.error || 'Request failed.');
  return data;
}

function fmt(cents) {
  const c = Math.round(Number(cents) || 0);
  const sign = c < 0 ? '-' : '';
  const a = Math.abs(c);
  return `$${sign}${Math.floor(a / 100)}.${String(a % 100).padStart(2, '0')}`;
}

function ts(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: 'numeric', minute: '2-digit',
    });
  } catch { return iso || ''; }
}

const STATUS_COLORS = {
  requested: '#fbbf24', processing: '#38bdf8', completed: '#34d399',
  failed: '#f43f5e', canceled: '#8b91a8', 'paused-funds': '#fb923c',
};

// Honest pending-order labels: what each state actually means for the user.
const PENDING_STATUS = {
  requested: { label: 'Requested · held · awaits Dec 11', color: '#fbbf24' },
  processing: { label: 'Processing', color: '#38bdf8' },
  'paused-funds': { label: 'Paused · waiting on funds', color: '#fb923c' },
};
const PENDING_STATUSES = Object.keys(PENDING_STATUS);

function Countdown({ ms }) {
  const [left, setLeft] = useState(ms);
  useEffect(() => {
    setLeft(ms);
    const t = setInterval(() => setLeft((v) => Math.max(0, (Number(v) || 0) - 1000)), 1000);
    return () => clearInterval(t);
  }, [ms]);
  const m = Math.max(0, Math.round(Number(left) || 0));
  const d = Math.floor(m / 86400000);
  const h = String(Math.floor((m % 86400000) / 3600000)).padStart(2, '0');
  const mi = String(Math.floor((m % 3600000) / 60000)).padStart(2, '0');
  const s = String(Math.floor((m % 60000) / 1000)).padStart(2, '0');
  return (
    <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 800, fontSize: '1.4rem', color: '#fbbf24' }}>
      {d}d {h}:{mi}:{s}
    </span>
  );
}

const card = {
  border: '1px solid #2a3352', background: 'linear-gradient(180deg, rgba(56,189,248,0.06), transparent 60%), #0d1226',
  borderRadius: 14, padding: '1.2rem',
};

export default function WalletPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);
  const [txns, setTxns] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [programFilter, setProgramFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [withdrawals, setWithdrawals] = useState([]);
  const [affPending, setAffPending] = useState([]);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [amount, setAmount] = useState('');
  const [destLabel, setDestLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [lock, setLock] = useState(null);
  const [release, setRelease] = useState(null);
  const [payoutDest, setPayoutDest] = useState('');
  const [destSaved, setDestSaved] = useState(false);
  const [interacEmail, setInteracEmail] = useState('');
  const [interacLegalName, setInteracLegalName] = useState('');
  const [interacSaved, setInteracSaved] = useState(false);
  const [etransferAmount, setEtransferAmount] = useState('');
  const [credit, setCredit] = useState(null);
  const [creditTxns, setCreditTxns] = useState([]);
  const [priceNotice, setPriceNotice] = useState(null);
  const [currencies, setCurrencies] = useState(null);
  const [currencyReasons, setCurrencyReasons] = useState(null);
  const pack = useBackpack();
  const [popupBusy, setPopupBusy] = useState(false);

  const load = useCallback(async (prog, kind) => {
    setLoading(true);
    setError('');
    try {
      const s = await authed('/api/wallet');
      setSummary(s.wallet);
      setLock(s.lock || null);
      setRelease(s.payout_release || null);
      setCredit(s.credit || null);
      setCurrencies(s.currencies || null);
      setCurrencyReasons(s.currency_reasons || null);
      // Wallet credit history + billboard price notice: best-effort —
      // the wallet must load even when these tables are not set up.
      try {
        const l = await authed('/api/wallet/load');
        setCreditTxns(l.transactions || []);
      } catch { setCreditTxns([]); }
      try {
        const sub = await authed('/api/billboard-requests/subscription');
        setPriceNotice(sub.priceNotice || null);
      } catch { setPriceNotice(null); }
      const q = new URLSearchParams({ limit: '100' });
      if (prog) q.set('program', prog);
      if (kind) q.set('kind', kind);
      const t = await authed(`/api/wallet/transactions?${q.toString()}`);
      setTxns(t.transactions);
      setPrograms(t.programs);
      const w = await authed('/api/wallet/withdrawals');
      setWithdrawals(w.withdrawals);
      // Interac e-Transfer destination (Payouts → Interac): best-effort —
      // the wallet must load even when no recipient is saved yet.
      try {
        const r = await authed('/api/payouts/recipients');
        if (r?.recipient) {
          setInteracEmail(r.recipient.interac_email || '');
          setInteracLegalName(r.recipient.legal_name || '');
          setInteracSaved(true);
        }
      } catch { /* no recipient saved yet */ }
      // Pending affiliate commissions (awaiting cost finalization) are real
      // money the user is waiting on. Best-effort: the affiliate service may
      // not be connected — the wallet must load regardless.
      try {
        const a = await authed('/api/affiliates/overview');
        setAffPending((a.commissions || []).filter((c) => c.status === 'pending_cost'));
      } catch {
        setAffPending([]);
      }
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(programFilter, kindFilter); }, [load, programFilter, kindFilter]);

  async function saveDestination(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const r = await authed('/api/wallet/destination', {
        method: 'POST',
        body: JSON.stringify({ payout_destination: payoutDest }),
      });
      setDestSaved(true);
      setNotice(r.saved
        ? `Payout destination saved (${r.masked}). You're in the automatic Christmas queue.`
        : 'Payout destination cleared.');
      load(programFilter, kindFilter);
    } catch (e2) {
      setNotice(e2.message);
    }
    setBusy(false);
  }

  async function saveInteracRecipient(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      await authed('/api/payouts/recipients', {
        method: 'POST',
        body: JSON.stringify({ interac_email: interacEmail, legal_name: interacLegalName }),
      });
      setInteracSaved(true);
      setNotice('Interac e-Transfer email saved — your withdrawals can go to this email once e-transfer payouts open.');
      load(programFilter, kindFilter);
    } catch (e2) {
      setNotice(e2.message);
    }
    setBusy(false);
  }

  async function requestEtransferWithdraw(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const cents = Math.round(Number(etransferAmount) * 100);
      const r = await authed('/api/payouts/withdraw-etransfer', {
        method: 'POST',
        body: JSON.stringify({ amount_cents: cents }),
      });
      setNotice(`E-Transfer withdrawal requested — ${fmt(r.withdrawal.amount_cents)} held.`);
      setEtransferAmount('');
      load(programFilter, kindFilter);
    } catch (e2) {
      setNotice(e2.message);
    }
    setBusy(false);
  }

  async function keepAds() {
    setPopupBusy(true);
    try {
      await authed('/api/billboard-requests/acknowledge-notice', { method: 'POST' });
      setPriceNotice(null);
    } catch { /* pop-up stays so the user can retry */ }
    setPopupBusy(false);
  }

  async function cancelAllAds() {
    setPopupBusy(true);
    try {
      await authed('/api/billboard-requests/cancel', { method: 'POST', body: JSON.stringify({ all: true }) });
      setPriceNotice(null);
      setNotice('All billboard ads cancelled — nothing will renew at the new price.');
      load(programFilter, kindFilter);
    } catch (e) {
      setNotice(e.message);
    }
    setPopupBusy(false);
  }

  async function requestWithdraw(e) {
    e.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const cents = Math.round(Number(amount) * 100);
      const r = await authed('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({ amount_cents: cents, destination_label: destLabel }),
      });
      setNotice(`Withdrawal requested — ${fmt(r.withdrawal.amount_cents)} held. ${r.note || ''}`);
      setShowWithdraw(false);
      setAmount('');
      setDestLabel('');
      load(programFilter, kindFilter);
    } catch (e2) {
      setNotice(e2.message);
    }
    setBusy(false);
  }

  // --- Pending orders (accumulative mode) --------------------------------
  // Pending = money the user is waiting on: withdrawal requests not yet
  // settled (requested / processing / paused-funds), plus the automatic
  // Christmas queue slot every wallet holds while locked.
  const pendingWithdrawals = (withdrawals || []).filter((w) => PENDING_STATUSES.includes(w.status));
  const destinationReady = !!(summary?.payout_destination_set || destSaved);
  const queueOrder = release?.released
    ? {
        chip: 'Released', chipColor: '#34d399',
        text: `Automatic payout released ${ts(release.released_at)} — the queue is paying oldest earnings first.`,
      }
    : lock?.locked
      ? destinationReady
        ? {
            chip: 'Queued', chipColor: '#fbbf24',
            text: `Queued for the automatic Christmas payout — ${fmt(summary?.available_cents)} accumulating. Pays once Merlin releases the queue after ${lock?.locked_until_label || 'Dec 11'}, oldest earnings first.`,
          }
        : {
            chip: 'Action needed', chipColor: '#fb923c',
            text: 'Not queued yet — save a payout destination above to join the automatic Christmas payout.',
          }
      : {
          chip: 'Standby', chipColor: '#8b91a8',
          text: 'The automatic Christmas queue has not been released — request a withdrawal whenever you are ready.',
        };
  const hasPendingOrders = pendingWithdrawals.length > 0 || (affPending || []).length > 0 || queueOrder.chip !== 'Standby';

  return (
    <main className="wallet-makeover" style={{ maxWidth: 860, margin: '0 auto', padding: '1.2rem 1.2rem 7rem', color: '#e8e6df' }}>
      <PressGlowStyle scope="wallet-makeover" />
      <div style={{
        borderRadius: 18, overflow: 'hidden', marginBottom: '1.2rem',
        border: '1px solid rgba(251,191,36,0.4)',
        background:
          'linear-gradient(180deg, rgba(5,8,20,0.25), rgba(5,8,20,0.88) 78%), ' +
          'url(/textures/wallet/wallet-hero-vault.jpg) center 30% / cover no-repeat, #0d1226',
        boxShadow: '0 0 34px rgba(251,191,36,0.16), inset 0 0 40px rgba(251,191,36,0.08)',
        padding: '2.6rem 1.2rem 1.1rem',
      }}>
      <p style={{ color: '#8b91a8', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
        <Link href="/profile" style={{ color: '#38bdf8' }}>← Profile</Link>
      </p>
      <h1 style={{ fontSize: '2rem', margin: '0 0 0.4rem' }}>Wallet</h1>
      <p style={{ color: '#c9cede', margin: 0, textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
        Every currency you hold, in one place. Earnings accumulate until the vaults open — then withdraw to your bank.
      </p>
      </div>

      {error && !loading && (
        <div style={{ ...card, marginBottom: '1.2rem', textAlign: 'center' }}>
          <p style={{ color: '#fda4af', margin: '0 0 0.8rem' }}>{error}</p>
          <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
            <button type="button" onClick={() => load(programFilter, kindFilter)}
              style={{ width: 64, height: 64, borderRadius: '50%', border: '2px solid #38bdf8', background: '#0b0e1a', color: '#38bdf8', fontWeight: 800, cursor: 'pointer' }}>↻</button>
            <span style={{ fontSize: '0.75rem', color: '#8b91a8' }}>Retry</span>
          </span>
          {/sign in/i.test(error) && (
            <p style={{ margin: '0.8rem 0 0' }}><Link href="/?concourse=1" style={{ color: '#38bdf8' }}>Sign in from the Concourse portal</Link></p>
          )}
        </div>
      )}

      {lock?.locked && (
        <div style={{
          ...card, marginBottom: '1.2rem', textAlign: 'center',
          borderColor: 'rgba(251,191,36,0.5)',
          background: 'linear-gradient(180deg, rgba(251,191,36,0.08), transparent 60%), #140b12',
        }}>
          <div style={{ fontWeight: 800, letterSpacing: '0.08em', color: '#fbbf24', fontSize: '0.9rem' }}>
            🔒 DOOMSDAY — THE VAULTS OPEN IN
          </div>
          <div style={{ margin: '0.5rem 0' }}>
            <Countdown ms={lock.countdown_ms} />
          </div>
          <p style={{ color: '#d6a35c', fontSize: '0.85rem', margin: 0 }}>
            Accumulating until {lock.locked_until_label || 'Dec 11'} — then withdrawals unlock for everyone,
            oldest earnings paid first.
          </p>
        </div>
      )}

      {loading ? (
        <p style={{ color: '#8b91a8' }}>Loading…</p>
      ) : summary && (
        <>
          <div style={{ ...card, marginBottom: '1.2rem', textAlign: 'center' }}>
            <div style={{ color: '#8b91a8', fontSize: '0.85rem', letterSpacing: '0.06em' }}>
              {lock?.locked ? '🔒 ACCUMULATING BALANCE' : 'AVAILABLE BALANCE'}
            </div>
            <div style={{ fontSize: '3rem', fontWeight: 800, color: '#34d399', margin: '0.3rem 0', fontVariantNumeric: 'tabular-nums' }}>
              {fmt(summary.available_cents)}
            </div>
            <div style={{ display: 'flex', gap: '1.6rem', justifyContent: 'center', color: '#8b91a8', fontSize: '0.9rem' }}>
              <span>Total {fmt(summary.balance_cents)}</span>
              {summary.held_cents > 0 && <span>Held {fmt(summary.held_cents)}</span>}
            </div>
            {lock?.locked && (
              <p style={{ color: '#d6a35c', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>
                Growing until {lock?.locked_until_label || 'Dec 11'} — nothing leaves this wallet before then.
              </p>
            )}
            <button
              onClick={() => setShowWithdraw(true)}
              disabled={lock?.locked || summary.available_cents < 500}
              title={lock?.locked ? `Withdrawals unlock ${lock?.locked_until_label || 'Dec 11'}` : undefined}
              style={{
                marginTop: '1rem', width: 84, height: 84, borderRadius: '50%', border: 'none', padding: '0.4rem',
                background: (!lock?.locked && summary.available_cents >= 500) ? '#34d399' : '#2a3352',
                color: '#0b0e1a', fontWeight: 800, fontSize: '0.72rem', lineHeight: 1.15,
                cursor: (!lock?.locked && summary.available_cents >= 500) ? 'pointer' : 'not-allowed',
              }}
            >
              {lock?.locked ? `Unlocks ${lock?.locked_until_label || 'Dec 11'}` : 'Withdraw'}
            </button>
            {lock?.locked ? (
              <p style={{ color: '#d6a35c', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>
                🔒 Accumulating — withdrawals unlock {lock?.locked_until_label || 'Dec 11'}.
              </p>
            ) : summary.available_cents < 500 && (
              <p style={{ color: '#8b91a8', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>Minimum withdrawal is $5.00.</p>
            )}
          </div>

          <h2 style={{ fontSize: '1.25rem', margin: '0 0 0.8rem' }}>All your balances</h2>
          <div style={{
            marginBottom: '1.2rem', borderRadius: 14, padding: '0.9rem',
            border: '1px solid #2a3352',
            background:
              'linear-gradient(180deg, rgba(5,8,20,0.66), rgba(5,8,20,0.9)), ' +
              'url(/textures/profile/wallet-tiles-panel.jpg) center / cover no-repeat, #0d1226',
          }}>
            <CurrencyTiles reasons={{
              ...(currencyReasons || {}),
              cad: credit?.ready ? null : (credit?.reason || 'Wallet credit is being set up.'),
            }} balances={{
              usdCents: summary.available_cents,
              cadCents: credit?.ready ? credit.balance_cents : null,
              gold: currencies?.gold ?? null,
              aether: currencies?.aether ?? null,
              souls: currencies?.souls ?? null,
              bars: currencies?.bars ?? null,
              e2Gold: pack?.tallies?.gold ?? null,
              e2Aether: pack?.tallies?.aether ?? null,
            }} />
            <p style={{ color: '#8b91a8', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>
              Same ledgers your backpack header reads. A dash means that
              balance could not be read yet — never a fake zero.
            </p>
          </div>

          <div style={{ ...card, marginBottom: '1.2rem' }}>
            <h3 style={{ margin: '0 0 0.4rem' }}>Wallet credit (CAD)</h3>
            <p style={{ color: '#8b91a8', fontSize: '0.82rem', margin: '0 0 0.6rem' }}>
              Stored value for services like billboard ads. This is separate from your
              earnings balance above — it is not gold, not aether, and not cashable.
            </p>
            <p style={{ margin: '0 0 0.6rem' }}>
              {credit?.ready ? <>Balance: <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(credit.balance_cents)} CAD</strong></> : (credit?.reason || 'Wallet credit is being set up — your CAD balance will show here once it is ready.')}
            </p>
            {creditTxns.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {creditTxns.slice(0, 5).map((t) => (
                  <div key={t.id} style={{ color: '#8b91a8', fontSize: '0.82rem' }}>
                    {t.kind === 'load' ? 'Loaded' : 'Spent'} {fmt(t.amount_cents)} CAD · {ts(t.created_at)}
                    {t.reason ? ` · ${t.reason}` : ''}
                  </div>
                ))}
              </div>
            )}
          </div>
          <LoadWalletCard />

          <form onSubmit={saveDestination} style={{ ...card, marginBottom: '1.2rem' }}>
            <h3 style={{ margin: '0 0 0.4rem' }}>Payout destination</h3>
            <p style={{ color: '#8b91a8', fontSize: '0.82rem', margin: '0 0 0.8rem' }}>
              {lock?.locked
                ? (destinationReady
                    ? `✓ Saved — on ${lock?.locked_until_label || 'Dec 11'} the automatic Christmas queue pays your accumulating balance here, oldest earnings first.`
                    : `Set it now — on ${lock?.locked_until_label || 'Dec 11'} the automatic Christmas queue pays every wallet with a saved destination. Your Stripe Connect account id.`)
                : (summary.payout_destination_set || destSaved
                  ? '✓ Saved — your withdrawals join the automatic Christmas queue.'
                  : 'Where should automatic payouts go? Your Stripe Connect account id.')}
            </p>
              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'end' }}>
                <input
                  value={payoutDest} onChange={(e) => { setPayoutDest(e.target.value); setDestSaved(false); }}
                  placeholder="acct_…"
                  style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 220 }}
                />
                <button type="submit" disabled={busy}
                  style={{ width: 64, height: 64, borderRadius: '50%', border: 'none', background: '#38bdf8', color: '#0b0e1a', fontWeight: 800, cursor: 'pointer' }}>
                  {busy ? '…' : 'Save'}
                </button>
              </div>
            </form>

          <form onSubmit={saveInteracRecipient} style={{ ...card, marginBottom: '1.2rem' }}>
            <h3 style={{ margin: '0 0 0.4rem' }}>Payouts → Interac</h3>
            <p style={{ color: '#8b91a8', fontSize: '0.82rem', margin: '0 0 0.8rem' }}>
              {interacSaved
                ? '✓ Saved — e-Transfer withdrawals will go to this email once e-transfer payouts open.'
                : 'Save the email where Interac e-Transfer payouts should land. Saving an address moves no money.'}
            </p>
            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: '#8b91a8' }}>
                Interac email
                <input
                  type="email" required value={interacEmail}
                  onChange={(e) => { setInteracEmail(e.target.value); setInteracSaved(false); }}
                  placeholder="you@example.com"
                  style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 220 }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: '#8b91a8' }}>
                Legal name
                <input
                  required value={interacLegalName}
                  onChange={(e) => { setInteracLegalName(e.target.value); setInteracSaved(false); }}
                  placeholder="As it appears to your bank"
                  style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 200 }}
                />
              </label>
              <button type="submit" disabled={busy}
                style={{ width: 64, height: 64, borderRadius: '50%', border: 'none', background: '#38bdf8', color: '#0b0e1a', fontWeight: 800, cursor: 'pointer' }}>
                {busy ? '…' : 'Save'}
              </button>
            </div>
          </form>

          <form onSubmit={requestEtransferWithdraw} style={{ ...card, marginBottom: '1.2rem' }}>
            <h3 style={{ margin: '0 0 0.4rem' }}>Withdraw by e-Transfer</h3>
            <p style={{ color: '#8b91a8', fontSize: '0.82rem', margin: '0 0 0.8rem' }}>
              {lock?.locked
                ? `Withdrawals unlock ${lock?.locked_until_label || 'Dec 11'} — then e-Transfers pay out to the email above, $5 to $25,000 per withdrawal, $500 per day.`
                : 'E-Transfer withdrawals pay out to the email above, $5 to $25,000 per withdrawal, $500 per day.'}
            </p>
            <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: '#8b91a8' }}>
                Amount (CAD)
                <input
                  type="number" min="5" max="25000" step="0.01" required value={etransferAmount}
                  onChange={(e) => setEtransferAmount(e.target.value)} placeholder="25.00"
                  style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 140 }}
                />
              </label>
              <button type="submit" disabled={busy || lock?.locked || summary.available_cents < 500 || !interacSaved}
                title={lock?.locked ? `Withdrawals unlock ${lock?.locked_until_label || 'Dec 11'}` : !interacSaved ? 'Save your Interac email above first' : undefined}
                style={{
                  width: 76, height: 76, borderRadius: '50%', border: 'none', padding: '0.3rem', fontSize: '0.68rem', lineHeight: 1.15,
                  background: (!lock?.locked && summary.available_cents >= 500 && interacSaved) ? '#34d399' : '#2a3352',
                  color: '#0b0e1a', fontWeight: 800,
                  cursor: (!lock?.locked && summary.available_cents >= 500 && interacSaved) ? 'pointer' : 'not-allowed',
                }}>
                {busy ? '…' : lock?.locked ? `Unlocks ${lock?.locked_until_label || 'Dec 11'}` : 'Request e-Transfer'}
              </button>
            </div>
            {lock?.locked ? (
              <p style={{ color: '#d6a35c', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>
                🔒 Accumulating — e-Transfer withdrawals unlock {lock?.locked_until_label || 'Dec 11'}.
              </p>
            ) : !interacSaved ? (
              <p style={{ color: '#8b91a8', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>Save your Interac email above first.</p>
            ) : summary.available_cents < 500 && (
              <p style={{ color: '#8b91a8', fontSize: '0.8rem', margin: '0.6rem 0 0' }}>Minimum withdrawal is $5.00.</p>
            )}
          </form>

          {notice && <p style={{ color: '#38bdf8', ...card, marginBottom: '1.2rem' }}>{notice}</p>}

          <h2 style={{ fontSize: '1.25rem', margin: '0 0 1rem' }}>Pending orders</h2>
          {!hasPendingOrders ? (
            <p style={{ ...card, color: '#8b91a8', marginBottom: '2rem' }}>
              No pending orders — nothing held, nothing queued. Earnings keep accumulating until {lock?.locked_until_label || 'Dec 11'}.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '2rem' }}>
              <div style={{ ...card, padding: '0.9rem 1.1rem', display: 'flex', gap: '1rem', alignItems: 'center', borderColor: 'rgba(251,191,36,0.35)' }}>
                <span style={{ fontSize: '1.4rem' }} role="img" aria-label="Christmas queue">🎄</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Automatic Christmas payout</div>
                  <div style={{ color: '#8b91a8', fontSize: '0.82rem' }}>{queueOrder.text}</div>
                </div>
                <span style={{
                  fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap',
                  color: queueOrder.chipColor, border: `1px solid ${queueOrder.chipColor}66`,
                  borderRadius: 20, padding: '0.3rem 0.8rem', textTransform: 'uppercase',
                }}>
                  {queueOrder.chip}
                </span>
              </div>
              {(affPending || []).map((c, i) => (
                <div key={`aff-${c.source}-${c.source_id || c.created_at}-${i}`} style={{ ...card, padding: '0.9rem 1.1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700 }}>{fmt(c.commission_cents)}</div>
                    <div style={{ color: '#5b6178', fontSize: '0.75rem' }}>
                      Affiliate commission earned {ts(c.created_at)} · not in your wallet balance yet
                    </div>
                    <div style={{ color: '#8b91a8', fontSize: '0.82rem' }}>
                      Awaiting cost finalization — credits once the sale's true net is known.
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '0.4rem', alignItems: 'flex-end' }}>
                    {c.source_label && (
                      <span style={{ fontSize: '0.7rem', background: '#2a3352', borderRadius: 4, padding: '0.15rem 0.5rem', color: '#c9cede' }}>
                        {c.source_label}
                      </span>
                    )}
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textAlign: 'center',
                      color: '#fbbf24', border: '1px solid #fbbf2466',
                      borderRadius: 20, padding: '0.3rem 0.8rem', textTransform: 'uppercase',
                    }}>
                      Pending
                    </span>
                  </div>
                </div>
              ))}
              {pendingWithdrawals.map((w) => {
                const ps = PENDING_STATUS[w.status] || { label: w.status, color: '#8b91a8' };
                return (
                  <div key={w.id} style={{ ...card, padding: '0.9rem 1.1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>{fmt(w.amount_cents)}</div>
                      <div style={{ color: '#5b6178', fontSize: '0.75rem' }}>
                        Withdrawal requested {ts(w.created_at)}
                        {w.destination_label ? ` · ${w.destination_label}` : ''}
                      </div>
                      {w.note && <div style={{ color: '#8b91a8', fontSize: '0.82rem' }}>{w.note}</div>}
                    </div>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textAlign: 'center',
                      color: ps.color, border: `1px solid ${ps.color}66`,
                      borderRadius: 20, padding: '0.3rem 0.8rem', textTransform: 'uppercase',
                    }}>
                      {ps.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {showWithdraw && (
            <form onSubmit={requestWithdraw} style={{ ...card, marginBottom: '1.2rem', borderColor: '#34d39988' }}>
              <h3 style={{ margin: '0 0 0.8rem' }}>Request withdrawal</h3>
              <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', alignItems: 'end' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: '#8b91a8' }}>
                  Amount (USD)
                  <input
                    type="number" min="5" step="0.01" required value={amount}
                    onChange={(e) => setAmount(e.target.value)} placeholder="25.00"
                    style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 140 }}
                  />
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', fontSize: '0.85rem', color: '#8b91a8' }}>
                  Destination label (optional)
                  <input
                    value={destLabel} onChange={(e) => setDestLabel(e.target.value)} placeholder="Bank ••1234"
                    style={{ padding: '0.7rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 180 }}
                  />
                </label>
                <button type="submit" disabled={busy}
                  style={{ width: 72, height: 72, borderRadius: '50%', border: 'none', background: '#34d399', color: '#0b0e1a', fontWeight: 800, fontSize: '0.7rem', lineHeight: 1.15, cursor: 'pointer' }}>
                  {busy ? '…' : 'Confirm request'}
                </button>
                <button type="button" onClick={() => setShowWithdraw(false)}
                  style={{ width: 64, height: 64, borderRadius: '50%', border: '1px solid #2a3352', background: 'transparent', color: '#8b91a8', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
              <p style={{ color: '#8b91a8', fontSize: '0.82rem', margin: '0.8rem 0 0' }}>
                Requesting holds the funds — nothing leaves your wallet until the payout is released.
              </p>
            </form>
          )}

          <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', marginBottom: '1rem', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', marginRight: 'auto' }}>Transactions</h2>
            <select value={programFilter} onChange={(e) => setProgramFilter(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0d1226', color: '#e8e6df' }}>
              <option value="">All programs</option>
              {programs.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}
              style={{ padding: '0.5rem', borderRadius: 8, border: '1px solid #2a3352', background: '#0d1226', color: '#e8e6df' }}>
              <option value="">Credits + debits</option>
              <option value="credit">Credits</option>
              <option value="debit">Debits</option>
            </select>
          </div>

          {txns.length === 0 ? (
            <p style={{ ...card, color: '#8b91a8' }}>No transactions yet. Earnings from programs will appear here.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '2rem' }}>
              {txns.map((t) => (
                <div key={t.id} style={{ ...card, padding: '0.9rem 1.1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <span style={{
                    minWidth: 44, textAlign: 'center', fontWeight: 800, fontSize: '1.1rem',
                    color: t.kind === 'credit' ? '#34d399' : '#f43f5e',
                  }}>
                    {t.kind === 'credit' ? '+' : '−'}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700 }}>{fmt(t.amount_cents)}</div>
                    <div style={{ color: '#8b91a8', fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.reason || t.program}
                    </div>
                    {t.kind === 'credit' && (
                      <div style={{ color: '#5b6178', fontSize: '0.75rem', marginTop: '0.15rem' }}>
                        gross {fmt(t.gross_cents)} − Stripe fee {fmt(t.stripe_fee_cents)} − platform fee {fmt(t.platform_fee_cents)} = {fmt(t.amount_cents)}
                      </div>
                    )}
                    <div style={{ color: '#5b6178', fontSize: '0.75rem' }}>{ts(t.created_at)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {t.program && (
                      <span style={{ fontSize: '0.7rem', background: '#2a3352', borderRadius: 4, padding: '0.15rem 0.5rem', color: '#c9cede' }}>
                        {t.program}
                      </span>
                    )}
                    <div style={{ color: '#8b91a8', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                      bal {fmt(t.balance_after_cents)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Withdrawals</h2>
          {withdrawals.length === 0 ? (
            <p style={{ ...card, color: '#8b91a8' }}>No withdrawals yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {withdrawals.map((w) => (
                <div key={w.id} style={{ ...card, padding: '0.9rem 1.1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700 }}>{fmt(w.amount_cents)}</div>
                    <div style={{ color: '#5b6178', fontSize: '0.75rem' }}>
                      Requested {ts(w.created_at)}
                      {w.processed_at && ` · settled ${ts(w.processed_at)}`}
                    </div>
                    {w.note && <div style={{ color: '#8b91a8', fontSize: '0.82rem' }}>{w.note}</div>}
                  </div>
                  <span style={{
                    fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em',
                    color: STATUS_COLORS[w.status] || '#8b91a8',
                    border: `1px solid ${STATUS_COLORS[w.status] || '#8b91a8'}66`,
                    borderRadius: 20, padding: '0.3rem 0.8rem', textTransform: 'uppercase',
                  }}>
                    {w.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <PriceNoticePopup notice={priceNotice} busy={popupBusy} onKeep={keepAds} onCancelAll={cancelAllAds} />
    </main>
  );
}
