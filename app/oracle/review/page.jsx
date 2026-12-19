// app/oracle/review/page.jsx
// ORACLE review queue — Merlin's private surface. Both Merlin accounts
// plus the owner PIN; real enforcement is server-side on every call.
'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ORACLE_NAME, oracleStatusLabel, oracleOriginLabel } from '@/lib/oracle/constants';
import { oracleWrapStyle } from '@/lib/oracle/wraps';
import OracleOrb from '@/components/oracle/OracleOrb';
import OwnerPinBar, { ownerPinHeaders } from '@/components/owner/OwnerPinBar';

function money(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}

async function authed(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Sign in first.');
  const res = await fetch(path, {
    ...opts,
    headers: { ...(opts.headers || {}), Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json', ...ownerPinHeaders() },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.ok === false) {
    const e = new Error(json.error || 'Something went wrong.');
    e.code = json.code || null;
    e.status = res.status;
    throw e;
  }
  return json;
}

export default function OracleReview() {
  const [rows, setRows] = useState([]);
  const [totals, setTotals] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [state, setState] = useState('loading'); // loading|done|denied|pin|error
  const [errorText, setErrorText] = useState('');
  const [notes, setNotes] = useState({});
  const [slugs, setSlugs] = useState({});
  const [busy, setBusy] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(async (f) => {
    setState('loading');
    try {
      const json = await authed(`/api/oracle/requests?scope=review${f ? `&status=${f}` : ''}`);
      setRows(json.requests || []);
      setTotals(json.totals || null);
      setState('done');
    } catch (err) {
      setErrorText(err.message);
      setState(err.code === 'pin_required' ? 'pin' : err.status === 403 ? 'denied' : /Sign in first/.test(err.message) ? 'signin' : 'error');
    }
  }, []);

  useEffect(() => { load(filter); }, [load, filter]);

  async function act(id, action) {
    if (action === 'decline' && !(notes[id] || '').trim()) {
      setMsg({ ok: false, text: 'Give a short reason first — the requester sees your note.' });
      return;
    }
    setBusy(id + action);
    setMsg(null);
    try {
      const json = await authed(`/api/oracle/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ action, note: notes[id] || '', program_slug: slugs[id] || '' }),
      });
      setMsg({ ok: true, text: `"${json.request.title}" is now ${oracleStatusLabel(json.request.status)}.` });
      load(filter);
    } catch (err) {
      setMsg({ ok: false, text: err.message });
      if (err.code === 'pin_required') setState('pin');
    } finally {
      setBusy(null);
    }
  }

  const filterOrbs = [
    { value: 'pending', label: 'Pending', glyph: '◔' },
    { value: 'approved', label: 'Approved', glyph: '✓' },
    { value: 'built', label: 'Built', glyph: 'Ω' },
    { value: 'declined', label: 'Declined', glyph: '✕' },
    { value: '', label: 'All', glyph: '☰' },
  ];

  return (
    <main style={styles.page}>
      <div style={{ ...styles.wrap, ...oracleWrapStyle('review-plate') }}>
        <OracleOrb label={ORACLE_NAME} glyph="←" wrap="mine-orb" href="/oracle" size={56} />
        <h1 style={styles.h1}>Review queue</h1>
        <OwnerPinBar label="Review PIN" onUnlock={() => load(filter)} />
        {totals && state === 'done' && (
          <div style={styles.totals}>
            <span>Pending <b>{totals.pending}</b></span>
            <span>Approved <b>{totals.approved}</b></span>
            <span>Declined <b>{totals.declined}</b></span>
            <span>Built <b>{totals.built}</b></span>
            <span>Open bounties <b>{money(totals.bounty_cents)}</b></span>
          </div>
        )}
        <div style={styles.filters}>
          {filterOrbs.map((f) => (
            <span key={f.label} style={filter === f.value ? styles.filterOn : undefined}>
              <OracleOrb label={f.label} glyph={f.glyph} wrap="review-plate" size={52} onClick={() => setFilter(f.value)} />
            </span>
          ))}
        </div>
        {msg && <p style={msg.ok ? styles.ok : styles.err}>{msg.text}</p>}
        {state === 'loading' && <p style={styles.note}>Loading the queue…</p>}
        {state === 'pin' && <p style={styles.note}>Enter your PIN above to open the queue.</p>}
        {state === 'denied' && <p style={styles.note}>This queue is Merlin&apos;s eyes only. Sign in with a Merlin account.</p>}
        {state === 'signin' && (
          <div>
            <p style={styles.note}>You are signed out. Sign in with a Merlin account, then enter the PIN.</p>
            <OracleOrb label="Sign in" glyph="Ω" wrap="built-orb" href="/?concourse=1" />
          </div>
        )}
        {state === 'error' && (
          <div>
            <p style={styles.err}>{errorText || 'Could not load the queue.'}</p>
            <OracleOrb label="Retry" glyph="↻" wrap="mine-orb" onClick={() => load(filter)} />
          </div>
        )}
        {state === 'done' && rows.length === 0 && <p style={styles.note}>Nothing here in this view.</p>}
        <ul style={styles.list}>
          {rows.map((r) => (
            <li key={r.id} style={styles.item}>
              <div style={styles.top}>
                <b>{r.title}</b>
                <span style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span style={styles.originBadge}>{oracleOriginLabel(r.origin)}</span>
                  <span style={styles.badge}>{oracleStatusLabel(r.status)}</span>
                </span>
              </div>
              <p style={styles.desc}>{r.description || '—'}</p>
              {(r.third_party_costs || r.costs_variable) && (
                <p style={styles.costs}>Outside services: {r.third_party_costs || 'none listed'}
                  {r.costs_variable ? ` — cost varies/unknown; creator confirmed they will cover it: ${r.costs_confirmed ? 'yes' : 'NO'}` : ''}
                </p>
              )}
              <div style={styles.meta}>
                <span>{r.god_category}</span>
                <span>Bounty {money(r.bounty_cents)}</span>
                <span>{new Date(r.created_at).toLocaleString()}</span>
                {r.requester_contact && <span>Contact: {r.requester_contact}</span>}
              </div>
              {r.reviewer_note && <p style={styles.prevNote}>Your note: {r.reviewer_note}</p>}
              {(r.status === 'pending' || r.status === 'approved') && (
                <input style={styles.input} placeholder={r.status === 'pending' ? 'Note to requester (required to decline)' : 'Note to requester (optional)'}
                  value={notes[r.id] || ''} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
              )}
              <div style={styles.actions}>
                {r.status === 'pending' && (
                  <>
                    <OracleOrb label={busy === r.id + 'approve' ? 'Working…' : 'Approve'} glyph="✓" wrap="built-orb" size={56} disabled={!!busy} onClick={() => act(r.id, 'approve')} />
                    <OracleOrb label={busy === r.id + 'decline' ? 'Working…' : 'Decline'} glyph="✕" wrap="review-plate" size={56} disabled={!!busy} onClick={() => act(r.id, 'decline')} />
                  </>
                )}
                {r.status === 'approved' && (
                  <>
                    <input style={{ ...styles.input, maxWidth: 240, marginTop: 0 }} placeholder="program slug (e.g. neon-garden)"
                      value={slugs[r.id] || ''} onChange={(e) => setSlugs({ ...slugs, [r.id]: e.target.value })} />
                    <OracleOrb label={busy === r.id + 'build' ? 'Working…' : 'Mark built'} glyph="Ω" wrap="built-orb" size={56} disabled={!!busy} onClick={() => act(r.id, 'build')} />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

const styles = {
  page: { minHeight: '100vh', background: '#05070f', color: '#e8ecf8', padding: '32px 16px 180px', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box' },
  wrap: { maxWidth: 860, margin: '0 auto', border: '1px solid rgba(251,113,133,0.4)', borderRadius: 18, padding: 22 },
  h1: { fontSize: 30, margin: '10px 0 14px' },
  note: { color: '#e2e8fa', fontSize: 14, lineHeight: 1.6 },
  ok: { color: '#7ee2a8', fontSize: 14 },
  err: { color: '#ffb3b3', fontSize: 14, lineHeight: 1.6 },
  totals: { display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 13, color: '#e2e8fa', background: '#1c0a10', border: '1px solid rgba(251,113,133,0.35)', borderRadius: 12, padding: '10px 16px', margin: '12px 0' },
  filters: { display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0 16px' },
  filterOn: { outline: '2px solid #ffd97a', outlineOffset: 4, borderRadius: 16 },
  list: { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 12 },
  item: { background: '#170a0e', border: '1px solid rgba(251,113,133,0.3)', borderRadius: 14, padding: 16 },
  top: { display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' },
  badge: { fontSize: 11, background: '#33270a', color: '#ffcf7a', borderRadius: 20, padding: '3px 10px', whiteSpace: 'nowrap' },
  originBadge: { fontSize: 11, background: '#16244d', color: '#9db4ff', borderRadius: 20, padding: '3px 10px', whiteSpace: 'nowrap' },
  desc: { fontSize: 13, color: '#e2e8fa', margin: '8px 0', lineHeight: 1.6, whiteSpace: 'pre-wrap' },
  costs: { fontSize: 13, color: '#ffe1a3', background: '#241a05', border: '1px solid rgba(255,200,90,0.45)', borderRadius: 10, padding: '8px 12px', margin: '8px 0', lineHeight: 1.6 },
  meta: { display: 'flex', gap: 14, fontSize: 12, color: '#d8b7bf', flexWrap: 'wrap' },
  prevNote: { fontSize: 12, color: '#e2e8fa', fontStyle: 'italic' },
  input: { background: '#0b1026', border: '1px solid rgba(251,113,133,0.45)', borderRadius: 10, padding: '11px 12px', color: '#e8ecf8', fontSize: 16, width: '100%', boxSizing: 'border-box', marginTop: 10 },
  actions: { display: 'flex', gap: 14, marginTop: 12, flexWrap: 'wrap', alignItems: 'flex-start' },
};
