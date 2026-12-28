'use client';
// Account-tied TRIFOLD signup (Merlin, 2026-12-27).
// Signed out: email sign-in link that returns to THIS page.
// Signed in + entitled: no signup prompt at all.
// Signed in, not entitled: one button — wallet balance is checked
// server-side; card (if needed) is added through Stripe Checkout and
// stored on Stripe only, never in Olympus.
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { TRIFOLD_TRIAL_LABEL, TRIFOLD_PRICE_LABEL } from '@/lib/trifold/constants';

export async function trifoldEntitlement() {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch('/api/trifold/entitlement', {
      headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
    });
    const data = await res.json();
    return { session, ...data };
  } catch {
    return { session: null, signedIn: false, entitled: false };
  }
}

export default function TrialSignup({ compact = false, onEntitled }) {
  const [state, setState] = useState(null); // null = checking
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    trifoldEntitlement().then((s) => {
      if (!alive) return;
      setState(s);
      if (s.entitled && onEntitled) onEntitled(s);
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startTrial() {
    setError(''); setBusy(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Sign in to your Olympus account first.');
      const res = await fetch('/api/trifold/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Could not start checkout.');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message); setBusy(false);
    }
  }

  async function signIn(e) {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const { error: err } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.href },
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send the sign-in link.');
    } finally {
      setBusy(false);
    }
  }

  const btn = {
    padding: '0.7rem 1.4rem', borderRadius: 10, border: 'none',
    background: 'linear-gradient(135deg,#f6e27a,#b8860b)', color: '#140f02',
    fontWeight: 700, cursor: busy ? 'wait' : 'pointer',
  };
  const input = {
    padding: '0.7rem 1rem', borderRadius: 10, border: '1px solid #2a3352',
    background: '#0b0e1a', color: '#e8e6df', minWidth: 220, maxWidth: '100%',
  };

  if (!state) return <p style={{ color: '#8b91a8', margin: '0.5rem 0' }}>Checking your account…</p>;
  if (state.entitled) {
    return <p style={{ color: '#a7f3d0', margin: '0.5rem 0' }}>You're subscribed on this account — every issue is open to you.</p>;
  }
  if (sent) {
    return <p style={{ color: '#e8d9a0', margin: '0.5rem 0', lineHeight: 1.6 }}>
      Sign-in link sent to {email}. Open it and you'll land right back here, signed in — then start your trial in one tap.
    </p>;
  }
  if (!state.signedIn) {
    return (
      <form onSubmit={signIn} style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com" aria-label="Email to sign in to your Olympus account" style={input} />
        <button type="submit" disabled={busy} style={btn}>
          {busy ? 'Sending…' : 'Sign in to start free trial'}
        </button>
        <p style={{ width: '100%', color: '#6b7190', fontSize: '0.82rem', margin: 0 }}>
          Your subscription connects to your Olympus account. {TRIFOLD_TRIAL_LABEL} free, then {TRIFOLD_PRICE_LABEL}/month, cancel anytime.
        </p>
        {error && <p style={{ width: '100%', color: '#fda4af', margin: 0 }}>{error}</p>}
      </form>
    );
  }
  return (
    <div>
      <button onClick={startTrial} disabled={busy} style={btn}>
        {busy ? 'Starting…' : `Start ${TRIFOLD_TRIAL_LABEL} trial on ${state.email || 'your account'}`}
      </button>
      <p style={{ color: '#6b7190', fontSize: '0.82rem', margin: '0.6rem 0 0', lineHeight: 1.6 }}>
        {state.walletCoversFirstMonth
          ? 'Your wallet balance covers the first month — no card needed.'
          : 'Your wallet balance doesn\'t cover the first month yet, so Stripe will ask you to add a card through your wallet. Card details are stored on Stripe, never in Olympus.'}
        {' '}No charge during the trial.
      </p>
      {error && <p style={{ color: '#fda4af', margin: '0.4rem 0 0' }}>{error}</p>}
    </div>
  );
}
