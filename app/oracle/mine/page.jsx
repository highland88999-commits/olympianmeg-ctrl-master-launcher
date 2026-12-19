// app/oracle/mine/page.jsx
// My requests — every petition you filed and where it stands.
// Auth truth: signed-out, loading, error, and truly-none are four
// different states and say so. Opaque wrap plates, circle orbs.
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ORACLE_NAME, oracleStatusLabel, oracleOriginLabel } from '@/lib/oracle/constants';
import { oracleWrapStyle } from '@/lib/oracle/wraps';
import OracleOrb from '@/components/oracle/OracleOrb';

function money(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}

export default function MyOracleRequests() {
  const [rows, setRows] = useState([]);
  const [state, setState] = useState('loading'); // loading|signin|error|done
  const [errorText, setErrorText] = useState('');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) { setState('signin'); return; }
      const res = await fetch('/api/oracle/requests', {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) throw new Error(json.error || 'Could not load your requests.');
      if (json.mineError) throw new Error(json.mineError);
      setRows(json.mine || []);
      setState('done');
    } catch (err) {
      setErrorText(err.message || 'Could not load your requests.');
      setState('error');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <main style={styles.page}>
      <div style={{ ...styles.wrap, ...oracleWrapStyle('mine-card') }}>
        <div style={styles.orbRow}>
          <OracleOrb label={ORACLE_NAME} glyph="←" wrap="mine-orb" href="/oracle" size={56} />
          <OracleOrb label="New request" glyph="✦" wrap="submit-orb" href="/oracle" size={56} />
        </div>
        <h1 style={styles.h1}>My requests</h1>

        {state === 'loading' && <p style={styles.note}>Loading your requests…</p>}

        {state === 'signin' && (
          <div style={{ ...styles.empty, ...oracleWrapStyle('empty-plate') }}>
            <p style={styles.note}>You are signed out, so your requests cannot be shown. Sign in through the Concourse Sign In portal, then come back here.</p>
            <OracleOrb label="Sign in" glyph="Ω" wrap="built-orb" href="/?concourse=1" />
          </div>
        )}

        {state === 'error' && (
          <div style={styles.empty}>
            <p style={styles.err}>{errorText}</p>
            <OracleOrb label="Retry" glyph="↻" wrap="mine-orb" onClick={load} />
          </div>
        )}

        {state === 'done' && rows.length === 0 && (
          <div style={{ ...styles.empty, ...oracleWrapStyle('empty-plate') }}>
            <p style={styles.note}>You haven&apos;t requested anything yet. Ask for a world — name your price.</p>
            <OracleOrb label="Request a program" glyph="✦" wrap="submit-orb" href="/oracle" />
          </div>
        )}

        <ul style={styles.list}>
          {rows.map((r) => (
            <li key={r.id} style={styles.item}>
              <div style={styles.top}>
                <b>{r.title}</b>
                <span style={badgeStyle(r.status)}>{oracleStatusLabel(r.status)}</span>
              </div>
              {r.description && <p style={styles.desc}>{r.description.slice(0, 220)}{r.description.length > 220 ? '…' : ''}</p>}
              <div style={styles.meta}>
                <span>{r.god_category}</span>
                <span>Bounty {money(r.bounty_cents)}</span>
                <span>{oracleOriginLabel(r.origin)}</span>
                <span>Filed {new Date(r.created_at).toLocaleDateString()}</span>
                {r.status === 'built' && r.program_slug && <Link href={`/${r.program_slug}`} style={styles.link}>Open program →</Link>}
              </div>
              {r.reviewer_note && <p style={styles.note2}>Merlin: {r.reviewer_note}</p>}
              {r.status === 'pending' && <p style={styles.note2}>In the queue — Merlin reviews every request. Nothing has been charged.</p>}
              {r.status === 'approved' && <p style={styles.note2}>Approved and queued to build. The bounty is agreed before the build starts.</p>}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

function badgeStyle(status) {
  const colors = {
    pending: ['#33270a', '#ffcf7a'],
    approved: ['#16244d', '#9db4ff'],
    declined: ['#3a1414', '#ff9d9d'],
    built: ['#123524', '#7ee2a8'],
  };
  const [bg, fg] = colors[status] || colors.pending;
  return { fontSize: 11, background: bg, color: fg, borderRadius: 20, padding: '3px 10px', whiteSpace: 'nowrap' };
}

const styles = {
  page: { minHeight: '100vh', background: '#05070f', color: '#e8ecf8', padding: '32px 16px 180px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' },
  wrap: { maxWidth: 760, margin: '0 auto', border: '1px solid rgba(245,158,11,0.4)', borderRadius: 18, padding: 22 },
  orbRow: { display: 'flex', gap: 16, flexWrap: 'wrap' },
  h1: { fontSize: 32, margin: '10px 0 18px' },
  link: { color: '#a9c0ff', fontSize: 13 },
  note: { color: '#e2e8fa', fontSize: 14, lineHeight: 1.6 },
  err: { color: '#ffb3b3', fontSize: 14, lineHeight: 1.6 },
  note2: { color: '#d4dcf5', fontSize: 13, margin: '8px 0 0', lineHeight: 1.6 },
  empty: { border: '1px solid rgba(140,160,230,0.35)', borderRadius: 14, padding: 20, textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 10 },
  list: { listStyle: 'none', margin: '16px 0 0', padding: 0, display: 'grid', gap: 12 },
  item: { background: '#171006', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 12, padding: 14 },
  top: { display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' },
  desc: { fontSize: 13, color: '#c6cfe9', margin: '8px 0', lineHeight: 1.6 },
  meta: { display: 'flex', gap: 14, fontSize: 12, color: '#d8c9a3', marginTop: 8, flexWrap: 'wrap' },
};
