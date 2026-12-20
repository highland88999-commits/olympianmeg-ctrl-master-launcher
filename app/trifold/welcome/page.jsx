// app/trifold/welcome/page.jsx
// Post-checkout landing: the trial has started (Stripe handles the rest).
// Golden wraps + plain next steps, same orb navigation as the other routes.
'use client';

import { TRIFOLD_NAME, TRIFOLD_TRIAL_LABEL, TRIFOLD_PRICE_LABEL, TRIFOLD_LENSES } from '@/lib/trifold/constants';
import { trifoldWrapStyle } from '@/lib/trifold/wraps';
import TrifoldNav, { TrifoldOrb } from '@/components/trifold/TrifoldNav';

const plate = { backgroundColor: '#0d0a04', border: '1px solid #d4af3755', borderRadius: 16, padding: '1.4rem', textAlign: 'left' };

export default function TrifoldWelcome() {
  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '6.5rem 1.25rem 7rem', color: '#f3e9c8', textAlign: 'center', backgroundColor: '#070502', ...trifoldWrapStyle('welcome-plate') }}>
      <TrifoldNav current="welcome" />
      <p style={{ letterSpacing: '0.35em', color: '#d4af37', fontSize: '0.8rem', margin: '0 0 0.8rem' }}>WELCOME TO {TRIFOLD_NAME.toUpperCase()}</p>
      <h1 style={{ margin: '0 0 0.8rem', fontSize: '2.6rem', background: 'linear-gradient(135deg,#fff3c4,#d4af37)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>You're in!</h1>
      <p style={{ color: '#e8d9a0', lineHeight: 1.7, margin: '0 auto 0.6rem', maxWidth: 540 }}>
        Your <strong>{TRIFOLD_TRIAL_LABEL} trial</strong> has started. A new issue lands every week —
        one real newspaper, then the same week at its fictional worst and its fictional best.
      </p>
      <p style={{ color: '#b8a97a', fontSize: '0.92rem', margin: '0 auto 2rem', maxWidth: 540, lineHeight: 1.6 }}>
        After the trial: {TRIFOLD_PRICE_LABEL}/month, cancel anytime. We'll email you before anything is ever charged.
      </p>

      <section aria-label="What happens next" style={{ display: 'grid', gap: '0.9rem', marginBottom: '2rem' }}>
        <div style={plate}><strong style={{ color: '#d4af37' }}>1 · Read this week's issue</strong>
          <p style={{ margin: '0.35rem 0 0', color: '#cbbd8a', lineHeight: 1.6 }}>Start with the real paper, then the two fiction takes. Fiction is always labelled FICTION.</p></div>
        <div style={plate}><strong style={{ color: '#d4af37' }}>2 · Catch up in the archive</strong>
          <p style={{ margin: '0.35rem 0 0', color: '#cbbd8a', lineHeight: 1.6 }}>Every past issue is waiting — {TRIFOLD_LENSES.map((l) => l.name).join(', ')} in each one.</p></div>
        <div style={plate}><strong style={{ color: '#d4af37' }}>3 · A new issue every week</strong>
          <p style={{ margin: '0.35rem 0 0', color: '#cbbd8a', lineHeight: 1.6 }}>A different newspaper from a different place in the world, every week of your trial.</p></div>
      </section>

      <div style={{ display: 'flex', gap: '1.2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <TrifoldOrb href="/trifold/archive" label="READ" sub="Start reading" wrapId="welcome-orb" />
        <TrifoldOrb href="/trifold" label="HOME" sub="This week" wrapId="home-orb" />
        <TrifoldOrb href="/trifold/archive" label="ARCHIVE" sub="Past issues" wrapId="archive-orb" />
      </div>
    </main>
  );
}
