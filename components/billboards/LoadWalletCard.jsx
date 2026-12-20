// components/billboards/LoadWalletCard.jsx — "Load Wallet" card
// (Merlin, Dec 19 2026 perfect round: circle amount orbs with labels
// beneath, opaque wrap plate, plain English). Shared by the wallet
// page and the billboard request page. Loads CAD CREDIT (stored
// value for services like billboard ads — not gold, not aether, not
// cashable) via Stripe Checkout; credit lands only when Stripe
// confirms the payment (webhook).

'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { requestBillboardWrapStyle } from '@/lib/billboards/wraps';

const PRESETS = [1000, 2500, 5000, 10000];

function fmt(cents) {
  return `$${(cents / 100).toFixed(2)} CAD`;
}

export default function LoadWalletCard() {
  const [amount, setAmount] = useState(10000);
  const [custom, setCustom] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function load(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const cents = custom !== '' ? Math.round(Number(custom) * 100) : amount;
      if (!Number.isFinite(cents) || cents < 500 || cents > 100000) {
        throw new Error('Load between $5 and $1,000 CAD at a time.');
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Sign in to load your wallet.');
      const r = await fetch('/api/wallet/load', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ amountCents: cents }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.url) throw new Error(j.error || 'Could not start checkout.');
      window.location.href = j.url;
    } catch (err) {
      setError(err.message || 'Could not start checkout.');
    }
    setBusy(false);
  }

  const picked = custom !== '' ? `$${custom || '0'} CAD` : fmt(amount);

  return (
    <form
      onSubmit={load}
      style={{
        border: '1px solid #2a3352', backgroundColor: '#0d1226', borderRadius: 14,
        padding: '1.1rem', ...requestBillboardWrapStyle('rb-wallet-plate'),
      }}
    >
      <h3 style={{ margin: '0 0 0.4rem' }}>Load your wallet</h3>
      <p style={{ color: '#aab2c8', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 0.9rem' }}>
        Add CAD credit for services like billboard ads. Credit is stored value — it is
        not gold, not aether, and not cashable. What you load is what you get:
        load $20, see $20 credit.
      </p>
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        {PRESETS.map((p) => {
          const on = custom === '' && amount === p;
          return (
            <span key={p} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 72 }}>
              <button
                type="button" aria-pressed={on}
                onClick={() => { setAmount(p); setCustom(''); }}
                style={{
                  width: 60, height: 60, borderRadius: '50%', cursor: 'pointer',
                  border: on ? '3px solid #fbbf24' : '2px solid #2a3352',
                  backgroundColor: on ? '#fbbf24' : '#0b0e1a',
                  color: on ? '#0b0e1a' : '#e8e6df', fontWeight: 800, fontSize: '0.8rem',
                }}
              >
                ${p / 100}
              </button>
              <span style={{ fontSize: '0.72rem', color: '#c9d2e8' }}>{fmt(p)}</span>
            </span>
          );
        })}
        <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
          <input
            value={custom} aria-label="Custom amount in dollars"
            onChange={(e) => setCustom(e.target.value.replace(/[^0-9.]/g, ''))}
            placeholder="Other $"
            inputMode="decimal"
            style={{
              padding: '0.7rem', borderRadius: 10, border: '1px solid #2a3352',
              backgroundColor: '#0b0e1a', color: '#e8e6df', fontSize: '1rem', width: 110,
              boxSizing: 'border-box',
            }}
          />
          <span style={{ fontSize: '0.72rem', color: '#c9d2e8' }}>Your own amount</span>
        </span>
      </div>
      <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, width: 96 }}>
        <button
          type="submit" disabled={busy} aria-label={`Load ${picked}`}
          style={{
            width: 64, height: 64, borderRadius: '50%', border: '2px solid #fbbf24',
            backgroundColor: '#0b0e1a', color: '#fff', fontWeight: 800, fontSize: '0.72rem',
            cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.5 : 1,
            ...requestBillboardWrapStyle('rb-load-orb',
              'linear-gradient(180deg, rgba(5,8,18,0.45), rgba(5,8,18,0.72))'),
          }}
        >
          Load
        </button>
        <span style={{ fontSize: '0.72rem', color: '#c9d2e8', textAlign: 'center' }}>
          {busy ? 'Opening checkout…' : `Load ${picked}`}
        </span>
      </span>
      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', margin: '0.7rem 0 0' }}>{error}</p>}
    </form>
  );
}
