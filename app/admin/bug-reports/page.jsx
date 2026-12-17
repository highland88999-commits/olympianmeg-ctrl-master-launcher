// app/admin/bug-reports/page.jsx
// Merlin-only bug report inbox. The server enforces Merlin-only (both
// his accounts) on every route; this page just won't render anything
// useful for anyone else.
//
// Status flow: open -> in-progress -> fixed (or wont-fix).
//
// Dec 16 2026: one view at a time. Loading, setup-pending, error,
// empty and list are mutually exclusive (resolveBugReportsView), so
// "Loading…" can never overlap an error, an empty state, or stale
// cards from the previous filter. Empty means genuinely no reports
// in that filter — no placeholder/fake rows, ever. Surfaces are in
// the wrap registry (lib/bug-reports.js); fallback colours render
// until the graphics package returns.
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { BUG_REPORT_STATUSES, bugReportWrap, resolveBugReportsView } from '@/lib/bug-reports';

async function authed(path, opts = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) {
    const e = new Error('You are not signed in. Sign in with one of Merlin\u2019s accounts, then reload this page.');
    e.code = 'signed_out';
    throw e;
  }
  const res = await fetch(path, {
    ...opts,
    headers: { ...(opts.headers || {}), Authorization: `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    const e = new Error(data.error || 'Request failed. Please try again.');
    e.code = data.code || '';
    e.status = res.status;
    throw e;
  }
  return data;
}

function ts(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  } catch { return iso || ''; }
}

const statusColor = {
  'open': '#f87171',
  'in-progress': '#fbbf24',
  'fixed': '#34d399',
  'wont-fix': '#a1a1aa',
};

// Wrap surface: fallback colour underneath, planned art on top. A
// not-yet-returned file simply shows the fallback — no broken-image
// icon, no magenta (magenta marks wraps in-world; the registry in
// lib/bug-reports.js is the wrap-me list for this section).
function wrapStyle(id, extra = {}) {
  const w = bugReportWrap(id);
  return {
    backgroundColor: w ? w.base : '#0d1226',
    backgroundImage: w ? `url(${w.url})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    ...extra,
  };
}

const panel = {
  border: '1px solid #2a3352', borderRadius: 14, padding: '1.5rem 1.1rem', textAlign: 'center',
};

export default function BugReportsAdminPage() {
  const [reports, setReports] = useState([]);
  const [openCount, setOpenCount] = useState(null);
  const [filter, setFilter] = useState('open');
  // phase: 'loading' | 'error' | 'ready' — the single source the view
  // is resolved from. actionError is separate: a failed status change
  // must not blank the list it was acting on.
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState('');
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++requestSeq.current;
    setPhase('loading');
    setError('');
    setErrorCode('');
    setActionError('');
    try {
      const data = await authed(`/api/bug-report?status=${filter}&limit=200`);
      if (seq !== requestSeq.current) return; // a newer load owns the page
      setReports(data.reports || []);
      setOpenCount(typeof data.open_count === 'number' ? data.open_count : null);
      setPhase('ready');
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setReports([]);
      setError(e.message);
      setErrorCode(e.code || '');
      setPhase('error');
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, status) => {
    setBusyId(id);
    setActionError('');
    try {
      await authed('/api/bug-report', {
        method: 'PATCH',
        body: JSON.stringify({ id, status }),
      });
      await load();
    } catch (e) {
      setActionError(e.message);
    } finally {
      setBusyId('');
    }
  };

  const view = resolveBugReportsView({ phase, code: errorCode, count: reports.length });
  const filterLabel = filter ? filter.replace('-', ' ') : 'all';

  return (
    <main style={{ minHeight: '100vh', background: '#070d1d', color: '#e8ecf8', padding: '2rem 1rem calc(2rem + env(safe-area-inset-bottom))' }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <header style={wrapStyle('inbox-banner', { border: '1px solid #2a3352', borderRadius: 14, padding: '1.25rem 1.1rem', marginBottom: '1.5rem' })}>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>Bug reports</h1>
          <p style={{ color: '#aab3d4', margin: 0 }}>
            {view === 'list' || view === 'empty'
              ? `${openCount === null ? 'Open count unavailable.' : `${openCount} open.`} Filed from the report-a-bug button.`
              : 'Filed from the report-a-bug button.'}
          </p>
        </header>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }} role="group" aria-label="Filter by status">
          {[...BUG_REPORT_STATUSES, ''].map((s) => (
            <button
              key={s || 'all'}
              type="button"
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
              style={{
                padding: '0.5rem 1rem', borderRadius: 999,
                border: `1px solid ${filter === s ? '#3a86ff' : '#2a3352'}`,
                background: filter === s ? '#3a86ff22' : 'transparent',
                color: '#e8ecf8', cursor: 'pointer', fontSize: '0.85rem',
              }}
            >
              {s ? s.replace('-', ' ') : 'all'}
            </button>
          ))}
        </div>

        {actionError && view === 'list' && (
          <p role="alert" style={{ color: '#f87171', marginBottom: '1rem' }}>{actionError}</p>
        )}

        {view === 'loading' && (
          <p role="status" style={{ color: '#8b93b0' }}>Loading bug reports…</p>
        )}

        {view === 'setup' && (
          <section style={wrapStyle('setup-pending', panel)}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Not set up yet</h2>
            <p style={{ color: '#d8c9a3', lineHeight: 1.6, marginBottom: '1rem' }}>{error}</p>
            <button type="button" onClick={load} style={{ padding: '0.5rem 1.25rem', borderRadius: 999, border: '1px solid #fbbf24', background: 'transparent', color: '#fbbf24', cursor: 'pointer' }}>
              Check again
            </button>
          </section>
        )}

        {view === 'error' && (
          <section style={{ ...panel, background: '#160d14' }} role="alert">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Couldn’t load bug reports</h2>
            <p style={{ color: '#f0b4b4', lineHeight: 1.6, marginBottom: '1rem' }}>{error}</p>
            <button type="button" onClick={load} style={{ padding: '0.5rem 1.25rem', borderRadius: 999, border: '1px solid #f87171', background: 'transparent', color: '#f87171', cursor: 'pointer' }}>
              Try again
            </button>
          </section>
        )}

        {view === 'empty' && (
          <section style={wrapStyle('empty-clean', panel)}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>No {filterLabel} reports</h2>
            <p style={{ color: '#a7c9bb', lineHeight: 1.6, margin: 0 }}>
              {filter === 'open'
                ? 'Nothing waiting. When someone files a bug, it lands here.'
                : `Nothing is marked ${filterLabel} right now.`}
            </p>
          </section>
        )}

        {view === 'list' && reports.map((r) => {
          const chipWrap = bugReportWrap(`status-${r.status}`);
          return (
            <article key={r.id} style={wrapStyle('card-panel', { border: '1px solid #2a3352', borderRadius: 14, padding: '1.1rem', marginBottom: '1rem' })}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '0.75rem' }}>
                <div>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                    padding: '0.2rem 0.7rem 0.2rem 0.3rem', borderRadius: 999,
                    fontSize: '0.75rem', fontWeight: 600,
                    background: `${statusColor[r.status] || '#a1a1aa'}22`,
                    color: statusColor[r.status] || '#a1a1aa',
                    border: `1px solid ${statusColor[r.status] || '#a1a1aa'}55`,
                  }}>
                    <span aria-hidden="true" style={wrapStyle(`status-${r.status}`, {
                      width: 18, height: 18, borderRadius: '50%', display: 'inline-block',
                      backgroundColor: chipWrap ? chipWrap.accent : '#a1a1aa',
                    })} />
                    {String(r.status || '').replace('-', ' ')}
                  </span>
                  <p style={{ color: '#8b93b0', fontSize: '0.8rem', marginTop: '0.4rem' }}>
                    {ts(r.created_at)}
                    {r.reporter_email ? ` · ${r.reporter_email}` : ' · anonymous'}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {BUG_REPORT_STATUSES.filter((s) => s !== r.status).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => setStatus(r.id, s)}
                      style={{
                        padding: '0.35rem 0.8rem', borderRadius: 8, fontSize: '0.78rem',
                        border: '1px solid #2a3352', background: 'rgba(7,13,29,0.7)',
                        color: '#c8d0ea', cursor: 'pointer',
                        opacity: busyId === r.id ? 0.5 : 1,
                      }}
                    >
                      {s.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <p style={{ fontSize: '0.95rem', lineHeight: 1.5, marginBottom: r.steps ? '0.75rem' : 0, whiteSpace: 'pre-wrap' }}>
                {r.description}
              </p>
              {r.steps && (
                <p style={{ fontSize: '0.85rem', lineHeight: 1.5, color: '#aab3d4', marginBottom: '0.75rem', whiteSpace: 'pre-wrap' }}>
                  <strong style={{ color: '#8b93b0' }}>Was doing:</strong> {r.steps}
                </p>
              )}

              <details style={{ fontSize: '0.78rem', color: '#6b7390' }}>
                <summary style={{ cursor: 'pointer' }}>Technical details</summary>
                <div style={{ marginTop: '0.5rem', wordBreak: 'break-all', lineHeight: 1.6 }}>
                  <div>Page: {r.page_url || '—'}</div>
                  <div>Viewport: {r.viewport || '—'}</div>
                  <div>Browser: {r.user_agent || '—'}</div>
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </main>
  );
}
