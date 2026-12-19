'use client';

// Artist payout preference for PERSEPHONE — safe version.
// Raw bank details are NEVER collected or stored here (an earlier version
// kept them in localStorage; that record is purged on sight below).
// Real payouts run through the existing Stripe Connect onboarding in the
// wallet, where Stripe itself collects bank details. This panel only
// remembers HOW you'd like to be paid, on this device.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { persephoneWrapStyle } from '@/lib/persephone/wraps';

const PREF_KEY = 'persephone:payout-preference';
const LEGACY_KEY = 'persephone:payout-method';

const OPTIONS = [
  { id: 'connect', label: 'Stripe Connect', glyph: 'S', note: 'Recommended — Stripe holds your bank details, never us.' },
  { id: 'etransfer', label: 'Interac e-Transfer', glyph: '@', note: 'We ask for the email when money is ready — not stored here.' },
  { id: 'paypal', label: 'PayPal', glyph: 'P', note: 'We ask for the email when money is ready — not stored here.' },
];

export default function PayoutMethodPanel() {
  const [pref, setPref] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    try {
      // Purge the legacy raw-details record if an old version saved one.
      if (localStorage.getItem(LEGACY_KEY)) {
        localStorage.removeItem(LEGACY_KEY);
        setNotice('Old saved bank details were removed from this device. We never store those here.');
      }
      setPref(localStorage.getItem(PREF_KEY) || '');
    } catch { /* private mode */ }
  }, []);

  function choose(id) {
    setPref(id);
    try { localStorage.setItem(PREF_KEY, id); } catch { /* private mode */ }
    setNotice('Preference saved on this device. No bank details stored, nothing sent anywhere.');
  }

  return (
    <section aria-label="Artist payouts" className="w-full rounded-2xl border border-[#3a2f1a] p-5" style={persephoneWrapStyle('payout-plate')}>
      <h2 className="text-2xl font-light tracking-[0.2em] text-[#ffd700]">ARTIST PAYOUTS</h2>
      <p className="mt-2 text-sm leading-relaxed text-[#cbbd96]">
        Pick how you&apos;d like to be paid. Bank details are never typed or
        stored on this page — Stripe collects those itself when you set up
        payouts in your wallet.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-6">
        {OPTIONS.map((o) => (
          <span key={o.id} className="inline-flex max-w-[150px] flex-col items-center gap-1 text-center">
            <button
              type="button"
              onClick={() => choose(o.id)}
              aria-label={o.label}
              aria-pressed={pref === o.id}
              className="h-16 w-16 rounded-full border-2 bg-[#0e0b07] text-xl font-black active:scale-95"
              style={{ borderColor: pref === o.id ? '#4ade80' : '#ffd700', color: pref === o.id ? '#4ade80' : '#ffd700' }}
            >
              {o.glyph}
            </button>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#e8d9b0]">{o.label}</span>
            <span className="text-[11px] leading-snug text-[#8a7f66]">{o.note}</span>
          </span>
        ))}
        <span className="inline-flex max-w-[150px] flex-col items-center gap-1 text-center">
          <Link href="/wallet" aria-label="Set up payouts in wallet"
            className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#38bdf8] bg-[#0e0b07] text-xl font-black text-[#38bdf8]">
            ◈
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-widest text-[#e8d9b0]">Wallet</span>
          <span className="text-[11px] leading-snug text-[#8a7f66]">Set up real payouts there.</span>
        </span>
      </div>
      {notice && <p className="mt-4 rounded-xl bg-black/70 px-4 py-3 text-sm text-[#e8d9b0]" role="status">{notice}</p>}
    </section>
  );
}
