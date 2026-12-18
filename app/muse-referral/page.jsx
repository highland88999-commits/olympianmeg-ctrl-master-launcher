'use client';

// /muse-referral — Muse referral, also the Muse Store in the Hermes mall
// (walk in through its storefront doorway, through the back-wall portal,
// land here). Merlin, Dec 17 2026: NO auto-redirect stealing the tap.
// Tapping the code copies it AND starts the install flow (label says so);
// the Continue orb is the only other way out. Copy failure falls back to
// selecting the code with plain instructions — never a silent dead tap.

import { useRef, useState } from 'react';
import {
  REFERRAL_CODE, JOIN_URL, copyReferralCode, wrapBackground,
} from '@/lib/muse-referral/referral.js';

export default function MuseReferral() {
  const [state, setState] = useState('idle'); // idle | copied | select | leaving
  const codeRef = useRef(null);

  async function tapCode() {
    const result = await copyReferralCode(
      typeof navigator !== 'undefined' ? navigator.clipboard : null,
    );
    if (result === 'copied') {
      setState('leaving');
      // Brief confirmation the visitor can actually read, then install.
      setTimeout(() => { window.location.href = JOIN_URL; }, 900);
    } else {
      // Fallback: select the code so a long-press copy works, say so
      // plainly, and do NOT leave — the Continue orb takes them on.
      setState('select');
      const el = codeRef.current;
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        if (sel) { sel.removeAllRanges(); sel.addRange(range); }
      }
    }
  }

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', color: '#e8f0ff',
      fontFamily: 'Georgia, serif', padding: '2rem 1.25rem 6rem', textAlign: 'center',
      ...wrapBackground('hero-panel', 0.82),
    }}>
      <h1 style={{
        fontSize: 'clamp(2.2rem, 10vw, 3rem)', margin: '0 0 0.5rem', letterSpacing: '0.3em',
        backgroundImage: 'linear-gradient(180deg,#e0f6ff,#7fd4ff 55%,#1d6f9f), url(/textures/muse-referral/letter-wrap.jpg)',
        backgroundSize: 'cover', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
      }}>MUSE</h1>
      <p style={{ fontSize: '1.2rem', opacity: 0.85, margin: '0 0 2rem' }}>Your personal AI agent</p>

      <p style={{ margin: '0 0 0.5rem', opacity: 0.8 }}>Tap the code to copy it and start installing:</p>
      <button
        type="button"
        onClick={tapCode}
        aria-label={`Tap code ${REFERRAL_CODE} to copy and install Muse`}
        style={{
          fontSize: 'clamp(1.8rem, 9vw, 2.5rem)', fontFamily: 'monospace',
          letterSpacing: '0.2em', padding: '1rem 2rem', cursor: 'pointer',
          border: '2px solid #7fd4ff', borderRadius: '12px', color: '#e8f0ff',
          marginBottom: '0.75rem', userSelect: 'all', WebkitUserSelect: 'all',
          ...wrapBackground('code-plate', 0.88),
        }}
      >
        <span ref={codeRef}>{REFERRAL_CODE}</span>
      </button>
      <p style={{ opacity: 0.9, margin: '0 0 0.5rem', minHeight: '1.4em' }} role="status">
        {state === 'leaving' && '✓ Copied — taking you to install Muse. Paste the code in Settings.'}
        {state === 'select' && 'Code selected — long-press to copy it, then tap Continue below.'}
        {state === 'idle' && 'Tap code = copy + install'}
      </p>
      <p style={{ opacity: 0.65, fontSize: '0.9rem', maxWidth: 420 }}>
        Redeem within 48 hours of joining — we both get 1 billion tokens.
        Nothing happens until you tap: no countdown, no auto-redirect.
      </p>

      {/* Continue orb — the only other way out */}
      <a
        href={JOIN_URL}
        aria-label="Continue to Muse install"
        style={{
          marginTop: '2rem', display: 'inline-flex', flexDirection: 'column',
          alignItems: 'center', gap: 6, textDecoration: 'none',
        }}
      >
        <span style={{
          width: 72, height: 72, borderRadius: '50%', display: 'flex',
          alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem',
          border: '2px solid #7fd4ff', color: '#7fd4ff',
          ...wrapBackground('continue-orb', 0.88),
        }} aria-hidden="true">→</span>
        <span style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#cfe8ff' }}>
          Continue
        </span>
      </a>
      <p style={{ opacity: 0.5, fontSize: '0.85rem', marginTop: '1.5rem' }}>
        You came through the Muse Store in the Hermes mall — free, always.
      </p>
    </div>
  );
}
