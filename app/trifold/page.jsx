// app/trifold/page.jsx
// TRIFOLD landing — the acquisition funnel. Public, no login.
// Hero -> the 3-part format -> this week's issue -> sample edition ->
// pricing (plain trial terms) -> email trial signup -> archive -> share.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  TRIFOLD_NAME,
  TRIFOLD_TAGLINE,
  TRIFOLD_LENSES,
  TRIFOLD_PRICE_LABEL,
  TRIFOLD_TRIAL_LABEL,
  TRIFOLD_TRIAL_DAYS,
} from '@/lib/trifold/constants';
import { trifoldWrapStyle, storyWrapStyle } from '@/lib/trifold/wraps';
import TrifoldNav from '@/components/trifold/TrifoldNav';

const GOLD='#d4af37';
const plate={backgroundColor:'#0d0a04',border:'1px solid #d4af3755',borderRadius:16};
function Orb({href,label,sub,onClick}){const inner=(<><span style={{width:64,height:64,borderRadius:'50%',display:'grid',placeItems:'center',background:'radial-gradient(circle at 35% 30%,#f6e27a,#b8860b 65%,#6b4e00)',color:'#140f02',fontWeight:900,fontSize:'0.72rem',border:'2px solid #f6e27a',boxShadow:'0 4px 18px rgba(212,175,55,0.35)'}}>{label}</span><span style={{fontSize:'0.72rem',color:'#e8d9a0'}}>{sub||label}</span></>);const style={display:'inline-flex',flexDirection:'column',alignItems:'center',gap:4,textDecoration:'none',background:'none',border:'none',cursor:'pointer',padding:0};return href?<Link href={href} style={style} aria-label={sub||label}>{inner}</Link>:<button onClick={onClick} style={style} aria-label={sub||label}>{inner}</button>;}

function LensCard({ lens }) {
  const colors = {
    og: { border: '#d4af37', glow: 'rgba(212,175,55,0.15)', badge: null },
    negative: { border: '#b8860b', glow: 'rgba(184,134,11,0.14)', badge: 'FICTION' },
    positive: { border: '#f6e27a', glow: 'rgba(246,226,122,0.14)', badge: 'FICTION' },
  }[lens.key];
  const art = {
    og: '/textures/trifold/lens-og.jpg',
    negative: '/textures/trifold/lens-ruin.jpg',
    positive: '/textures/trifold/lens-radiant.jpg',
  }[lens.key];
  return (
    <div
      style={{
        border: `1px solid ${colors.border}55`,
        background: `linear-gradient(180deg, rgba(10,8,3,0.82), rgba(10,8,3,0.94) 75%), url(${art}) center/cover, #0d0a04`,
        borderRadius: 14,
        padding: '1.4rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.15rem', color: colors.border }}>{lens.name}</h3>
        {colors.badge && (
          <span style={{ fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.08em', background: colors.border, color: '#140f02', borderRadius: 4, padding: '0.15rem 0.45rem' }}>
            {colors.badge}
          </span>
        )}
      </div>
      <p style={{ margin: '0 0 0.4rem', color: '#c9cede', fontSize: '0.95rem' }}>{lens.subtitle}</p>
      <p style={{ margin: 0, color: '#8b91a8', fontSize: '0.88rem', lineHeight: 1.5 }}>{lens.blurb}</p>
    </div>
  );
}

function TrialForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function start(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/trifold/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Could not start checkout.');
      window.location.href = data.url;
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={start} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '1rem' }}>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@example.com"
        aria-label="Email for free trial"
        style={{ padding: '0.8rem 1rem', borderRadius: 10, border: '1px solid #d4af3766', background: '#0d0a04', color: '#f3e9c8', minWidth: 220, maxWidth:'100%', fontSize: '1rem' }}
      />
      <button type="submit" disabled={busy} aria-label={`Start ${TRIFOLD_TRIAL_LABEL} trial`}
        style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, background: 'none', border: 'none', cursor: busy ? 'wait' : 'pointer', padding: 0 }}>
        <span style={{ width: 72, height: 72, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle at 35% 30%,#f6e27a,#b8860b 65%,#6b4e00)', color: '#140f02', fontWeight: 900, fontSize: '0.72rem', border: '2px solid #f6e27a', boxShadow: '0 4px 18px rgba(212,175,55,0.35)', opacity: busy ? 0.7 : 1 }}>{busy ? '…' : 'START'}</span>
        <span style={{ fontSize: '0.78rem', color: '#e8d9a0' }}>{busy ? 'Starting…' : `Start ${TRIFOLD_TRIAL_LABEL} trial`}</span>
      </button>
      {error && <p style={{ width: '100%', color: '#fda4af', margin: '0.4rem 0 0' }}>{error}</p>}
    </form>
  );
}

export default function TrifoldLanding() {
  const [latest, setLatest] = useState(null);
  const [archive, setArchive] = useState([]);
  useEffect(() => {
    fetch('/api/trifold/editions')
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && d.editions?.length) {
          setLatest(d.editions[0]);
          setArchive(d.editions.slice(1, 5));
        }
      })
      .catch(() => {});
  }, []);

  const shareText = encodeURIComponent(`${TRIFOLD_NAME} — one week, three papers: real, ruin, radiant.`);
  const shareUrl = encodeURIComponent('https://olympusverse.com/trifold');

  return (
    <main style={{ maxWidth: 880, margin: '0 auto', padding: '6.5rem 1.25rem 7rem', color: '#f3e9c8', backgroundColor:'#070502', ...trifoldWrapStyle('backdrop') }}>
      <TrifoldNav current="home" />
      {/* HERO */}
      <header style={{ textAlign: 'center', marginBottom: '3rem', position: 'relative', borderRadius: 18, overflow: 'hidden', padding: '3rem 1.5rem', backgroundColor:'#0d0a04', ...trifoldWrapStyle('masthead','linear-gradient(180deg, rgba(10,8,3,0.72), rgba(10,8,3,0.94))') }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,8,3,0.35), rgba(10,8,3,0.75))' }} aria-hidden="true" />
        <div style={{ position: 'relative' }}>
        <p style={{ letterSpacing: '0.35em', color: GOLD, fontSize: '0.8rem', margin: '0 0 0.8rem' }}>A WEEKLY NEWSLETTER</p>
        <h1 style={{ fontSize: '3.2rem', margin: '0 0 0.6rem', letterSpacing: '0.12em', background: 'linear-gradient(135deg,#fff3c4,#d4af37)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          {TRIFOLD_NAME}
        </h1>
        <p style={{ fontSize: '1.2rem', color: '#9aa0b5', margin: '0 0 1.6rem' }}>{TRIFOLD_TAGLINE}</p>
        <TrialForm />
        <p style={{ color: '#6b7190', fontSize: '0.82rem', marginTop: '0.8rem' }}>
          {TRIFOLD_TRIAL_LABEL}, then {TRIFOLD_PRICE_LABEL}/month. Cancel anytime. No card charged during the trial.
        </p>
        </div>
      </header>

      {/* THE FORMAT */}
      <section style={{ marginBottom: '3rem' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '1.4rem' }}>How it works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
          {TRIFOLD_LENSES.map((l) => <LensCard key={l.key} lens={l} />)}
        </div>
        <p style={{ textAlign: 'center', color: '#8b91a8', fontSize: '0.88rem', marginTop: '1.2rem', lineHeight: 1.6 }}>
          Every week, a newspaper from a different place in the world. We post the real stories —
          then two fully fictional rewrites: the week at its worst, and the week at its best.
          Fiction is always labeled <strong style={{ color: '#e8e6df' }}>FICTION</strong>. Never mistaken for news.
        </p>
      </section>

      {/* THIS WEEK */}
      {latest && (
        <section style={{ marginBottom: '3rem', padding: '1.8rem', ...plate, ...trifoldWrapStyle('edition-cover') }}>
          <p style={{ color: GOLD, fontSize: '0.8rem', letterSpacing: '0.2em', margin: '0 0 0.5rem' }}>THIS WEEK · ISSUE #{latest.issue_number}</p>
          <h2 style={{ margin: '0 0 0.4rem' }}>{latest.newspaper_name}</h2>
          <p style={{ color: '#cbbd8a', margin: '0 0 1.2rem' }}>{latest.newspaper_region} · {(latest.og_stories || []).length} stories, three lenses</p>
          <div style={{ display:'grid', gap:'0.8rem', marginBottom:'1.2rem' }}>
            {(latest.og_stories || []).map((story, i) => (
              <Link key={i} href={`/trifold/issues/${latest.id}`} style={{ textDecoration:'none', color:'#f3e9c8', borderRadius:12, padding:'1rem', minHeight:84, display:'flex', alignItems:'flex-end', backgroundColor:'#0d0a04', border:'1px solid #d4af3744', ...storyWrapStyle(latest.issue_number, i) }}>
                <strong style={{ lineHeight:1.35 }}>{story.title || `Story ${i+1}`}</strong>
              </Link>
            ))}
          </div>
          <div style={{ display:'flex', gap:'1.2rem', flexWrap:'wrap' }}>
            <Orb href={`/trifold/issues/${latest.id}`} label="READ" sub="Read issue" />
            <Orb href="/trifold/archive" label="ARCHIVE" sub="Archive" />
          </div>
        </section>
      )}

      {/* PRICING */}
      <section id="pricing" style={{ marginBottom: '3rem', textAlign: 'center', padding: '2rem', ...plate, ...trifoldWrapStyle('trial-plate') }}>
        <h2 style={{ margin: '0 0 0.6rem' }}>Simple pricing</h2>
        <p style={{ fontSize: '2.2rem', margin: '0.4rem 0' }}><strong>{TRIFOLD_TRIAL_LABEL}</strong></p>
        <p style={{ color: '#9aa0b5', margin: '0 0 1rem' }}>then <strong style={{ color: '#e8e6df' }}>{TRIFOLD_PRICE_LABEL}/month</strong> · cancel anytime</p>
        <p style={{ color: '#6b7190', fontSize: '0.85rem', maxWidth: 520, margin: '0 auto 1rem', lineHeight: 1.6 }}>
          Plain terms: your first {TRIFOLD_TRIAL_DAYS} days cost nothing. After that, {TRIFOLD_PRICE_LABEL} per month
          until you cancel. Cancel in one click, keep reading until the period ends. No hidden fees, no dark patterns.
        </p>
        <TrialForm />
      </section>

      {/* ARCHIVE */}
      <section style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>Past issues</h2>
          <Link href="/trifold/archive" style={{ color: GOLD }}>Full archive</Link>
        </div>
        {archive.length === 0 && <p style={{ color: '#6b7190' }}>The first issues are on their way. Check back weekly.</p>}
        <div style={{ display: 'grid', gap: '0.8rem' }}>
          {archive.map((e) => (
            <Link key={e.id} href={`/trifold/issues/${e.id}`} style={{ textDecoration: 'none', color: 'inherit', border: '1px solid #d4af3744', borderRadius: 12, padding: '1rem 1.2rem', display: 'flex', justifyContent: 'space-between', gap:'1rem', backgroundColor:'#0d0a04', ...storyWrapStyle(e.issue_number, 0) }}>
              <span><strong>Issue #{e.issue_number}</strong> · {e.newspaper_name} <span style={{ color: '#6b7190' }}>({e.newspaper_region})</span></span>
              <span style={{ color: GOLD, fontWeight:900 }}>READ</span>
            </Link>
          ))}
        </div>
      </section>

      {/* SHARE */}
      <section style={{ textAlign: 'center' }}>
        <h2 style={{ marginBottom: '1rem' }}>Spread the word</h2>
        <div style={{ display: 'flex', gap: '1.2rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Orb label="SHARE" sub="Share" onClick={() => { if (navigator.share) navigator.share({ title: TRIFOLD_NAME, url: 'https://olympusverse.com/trifold' }).catch(()=>{}); else navigator.clipboard?.writeText('https://olympusverse.com/trifold'); }} />
          <Orb label="COPY" sub="Copy link" onClick={() => navigator.clipboard?.writeText('https://olympusverse.com/trifold')} />
          <Orb href="/trifold/archive" label="ARCHIVE" sub="Archive" />
        </div>
      </section>
    </main>
  );
}

