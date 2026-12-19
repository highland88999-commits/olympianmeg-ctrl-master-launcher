// app/oracle/page.jsx
// ORACLE — Program Requests. Public landing: what it is, talk-it-through
// with Muse, the request form (sign in to submit), and the public catalog
// of approved/built requests. No login wall to browse. Opaque wrap plates,
// circle orbs, plain English, honest states (empty != error != signed out).
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  ORACLE_NAME,
  ORACLE_TAGLINE,
  ORACLE_GOD_CATEGORIES,
  ORACLE_FEE_CENTS,
  ORACLE_PRICING_ADVICE,
  ORACLE_BOUNTY_NOTE,
  oracleStatusLabel,
  oracleMuseHref,
} from '@/lib/oracle/constants';
import { oracleWrapStyle } from '@/lib/oracle/wraps';
import OracleOrb from '@/components/oracle/OracleOrb';

function money(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}

const EMPTY_FORM = { title: '', description: '', god_category: 'ATHENA', bounty: '', third_party_costs: '', costs_variable: false, costs_confirmed: false };

export default function OraclePage() {
  const [catalog, setCatalog] = useState([]);
  const [catalogState, setCatalogState] = useState('loading'); // loading|done|error
  const [signedIn, setSignedIn] = useState(null); // null = checking
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async () => {
    setCatalogState('loading');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setSignedIn(!!session?.access_token);
      const headers = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/oracle/requests', { headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) throw new Error(json.error || 'Could not load the catalog.');
      setCatalog(json.catalog || []);
      setCatalogState('done');
    } catch {
      setCatalogState('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Sign in first — use the Sign In portal in the Concourse.');
      const bounty_cents = Math.round(Number(form.bounty || 0) * 100);
      const res = await fetch('/api/oracle/requests', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, bounty_cents }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) throw new Error(json.error || 'Could not save your request. Try again.');
      setMsg({ ok: true, text: `Received — "${json.request.title}" is under review. Track it in My requests.${json.warning ? ' ' + json.warning : ''}` });
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={styles.page}>
      <header style={{ ...styles.hero, ...oracleWrapStyle('hero-plate') }}>
        <div style={styles.kicker}>ATHENA · WISDOM &amp; SYSTEMS</div>
        <h1 style={styles.title}>{ORACLE_NAME}</h1>
        <p style={styles.tagline}>{ORACLE_TAGLINE}</p>
        <p style={styles.how}>
          Petition for a new pocket-universe program. Set the price <em>you</em> would pay to have it
          built — your bounty. Merlin reviews every request. Approved programs get built, and every
          transaction on one carries a flat {money(ORACLE_FEE_CENTS)} platform fee that keeps the
          universe running.
        </p>
        <div style={styles.orbRow}>
          <OracleOrb label="Talk to Muse" glyph="🦉" wrap="muse-orb" href={oracleMuseHref(form)} />
          <OracleOrb label="My requests" glyph="📜" wrap="mine-orb" href="/oracle/mine" />
          {signedIn === false && <OracleOrb label="Sign in" glyph="Ω" wrap="built-orb" href="/?concourse=1" />}
        </div>
        <p style={styles.ctaSub}>
          Talk it through with Muse first if you like — she helps you shape the idea and hands you
          a clean title and description to paste into the form below. Filing happens here, same queue.
        </p>
        <div style={styles.steps}>
          <div style={styles.step}><b>1</b> Shape it with Muse, or type it below</div>
          <div style={styles.step}><b>2</b> Merlin reviews the queue</div>
          <div style={styles.step}><b>3</b> Approved programs get built</div>
        </div>
      </header>

      <section style={{ ...styles.card, ...oracleWrapStyle('form-plate') }}>
        <h2 style={styles.h2}>File your request</h2>
        <p style={styles.advice}>{ORACLE_PRICING_ADVICE}</p>
        <p style={styles.note}>{ORACLE_BOUNTY_NOTE}</p>
        {signedIn === false && (
          <p style={styles.note}>You are signed out. Browsing is open to everyone — sign in through the Concourse Sign In portal to submit.</p>
        )}
        <form onSubmit={submit} style={styles.form}>
          <label style={styles.label}>Title
            <input style={styles.input} value={form.title} maxLength={120}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Zero-gravity gardening sim" required />
          </label>
          <label style={styles.label}>What should it be?
            <textarea style={{ ...styles.input, minHeight: 110 }} value={form.description} maxLength={5000}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the world you want to walk around in — a sentence or two at least." required />
          </label>
          <div style={styles.row}>
            <label style={{ ...styles.label, flex: '1 1 150px' }}>God-category
              <select style={styles.input} value={form.god_category}
                onChange={(e) => setForm({ ...form, god_category: e.target.value })}>
                {ORACLE_GOD_CATEGORIES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
            <label style={{ ...styles.label, flex: '1 1 150px' }}>Your bounty (USD)
              <input style={styles.input} type="number" min="0" max="10000" step="0.01"
                value={form.bounty} onChange={(e) => setForm({ ...form, bounty: e.target.value })}
                placeholder="0.00" />
            </label>
          </div>
          <label style={styles.label}>Outside services this program needs (optional)
            <textarea style={{ ...styles.input, minHeight: 60 }} value={form.third_party_costs} maxLength={500}
              onChange={(e) => setForm({ ...form, third_party_costs: e.target.value })}
              placeholder="e.g. a weather API at $20/month — leave blank if it needs nothing outside Olympus" />
          </label>
          <label style={styles.check}>
            <input type="checkbox" checked={form.costs_variable}
              onChange={(e) => setForm({ ...form, costs_variable: e.target.checked, costs_confirmed: e.target.checked ? form.costs_confirmed : false })} />
            <span>The cost of those outside services varies, or I don&apos;t know it yet.</span>
          </label>
          {form.costs_variable && (
            <label style={styles.check}>
              <input type="checkbox" checked={form.costs_confirmed}
                onChange={(e) => setForm({ ...form, costs_confirmed: e.target.checked })} />
              <span>I confirm I will cover those costs, whatever they are.</span>
            </label>
          )}
          {msg && <p style={msg.ok ? styles.okMsg : styles.errMsg}>{msg.text}</p>}
          <div style={styles.orbRow}>
            {signedIn
              ? <OracleOrb label={busy ? 'Sending…' : 'Submit request'} glyph="✦" wrap="submit-orb" type="submit" disabled={busy} />
              : <OracleOrb label="Sign in to submit" glyph="Ω" wrap="built-orb" href="/?concourse=1" />}
            <OracleOrb label="My requests" glyph="📜" wrap="mine-orb" href="/oracle/mine" />
          </div>
        </form>
      </section>

      <section style={{ ...styles.card, ...oracleWrapStyle('catalog-card') }}>
        <h2 style={styles.h2}>The catalog</h2>
        {catalogState === 'loading' && <p style={styles.note}>Loading the catalog…</p>}
        {catalogState === 'error' && (
          <div>
            <p style={styles.errMsg}>The catalog could not load — that is not the same as empty. Try again.</p>
            <OracleOrb label="Retry" glyph="↻" wrap="mine-orb" onClick={load} />
          </div>
        )}
        {catalogState === 'done' && catalog.length === 0 && (
          <p style={styles.note}>Nothing approved yet — yours could be first.</p>
        )}
        <ul style={styles.list}>
          {catalog.map((r) => (
            <li key={r.id} style={styles.item}>
              <div style={styles.itemTop}>
                <b>{r.title}</b>
                <span style={styles.badge}>{oracleStatusLabel(r.status)}</span>
              </div>
              {r.description && <p style={styles.desc}>{r.description.slice(0, 220)}{r.description.length > 220 ? '…' : ''}</p>}
              <div style={styles.meta}>
                <span>{r.god_category}</span>
                <span>Bounty {money(r.bounty_cents)}</span>
                {r.status === 'built' && r.program_slug && <Link href={`/${r.program_slug}`} style={styles.link}>Open program →</Link>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

const styles = {
  page: { minHeight: '100vh', background: '#05070f', color: '#e8ecf8', padding: '40px 16px 180px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' },
  hero: { maxWidth: 760, margin: '0 auto 24px', textAlign: 'center', border: '1px solid rgba(140,160,230,0.35)', borderRadius: 18, padding: '28px 20px' },
  kicker: { fontSize: 12, letterSpacing: 3, color: '#aebdf0', marginBottom: 12 },
  title: { fontSize: 44, margin: '0 0 8px', letterSpacing: 4, fontWeight: 800, overflowWrap: 'break-word' },
  tagline: { fontSize: 18, color: '#d4dcf5', margin: '0 0 16px' },
  how: { fontSize: 15, lineHeight: 1.7, color: '#c6cfe9', maxWidth: 640, margin: '0 auto 20px' },
  orbRow: { display: 'flex', gap: 18, justifyContent: 'center', flexWrap: 'wrap', margin: '10px 0' },
  ctaSub: { fontSize: 13, color: '#aebdf0', margin: '8px auto 18px', maxWidth: 560, lineHeight: 1.6 },
  steps: { display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' },
  step: { background: '#101736', border: '1px solid rgba(140,160,230,0.35)', borderRadius: 12, padding: '10px 14px', fontSize: 13, color: '#e2e8fa' },
  card: { maxWidth: 760, margin: '0 auto 24px', border: '1px solid rgba(140,160,230,0.35)', borderRadius: 18, padding: 22 },
  h2: { margin: '0 0 12px', fontSize: 20 },
  note: { fontSize: 13, color: '#c6cfe9', margin: '0 0 12px', lineHeight: 1.6 },
  advice: { fontSize: 13, lineHeight: 1.6, color: '#ffe1a3', background: '#241a05', border: '1px solid rgba(255,200,90,0.45)', borderRadius: 10, padding: '10px 14px', margin: '0 0 12px' },
  check: { display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, color: '#d4dcf5', cursor: 'pointer' },
  form: { display: 'grid', gap: 14 },
  label: { display: 'grid', gap: 6, fontSize: 13, color: '#d4dcf5' },
  input: { background: '#0b1026', border: '1px solid rgba(140,160,230,0.45)', borderRadius: 10, padding: '11px 12px', color: '#e8ecf8', fontSize: 16, width: '100%', boxSizing: 'border-box' },
  row: { display: 'flex', gap: 14, flexWrap: 'wrap' },
  okMsg: { color: '#7ee2a8', fontSize: 14, lineHeight: 1.6 },
  errMsg: { color: '#ffb3b3', fontSize: 14, lineHeight: 1.6 },
  link: { color: '#a9c0ff', fontSize: 13 },
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 },
  item: { background: '#0a1a12', border: '1px solid rgba(80,200,150,0.35)', borderRadius: 12, padding: 14 },
  itemTop: { display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' },
  badge: { fontSize: 11, background: '#123524', color: '#7ee2a8', borderRadius: 20, padding: '3px 10px', whiteSpace: 'nowrap' },
  desc: { fontSize: 13, color: '#c6cfe9', margin: '8px 0', lineHeight: 1.6 },
  meta: { display: 'flex', gap: 16, fontSize: 12, color: '#aebdf0', flexWrap: 'wrap' },
};
