// app/trifold/archive/page.jsx
// Public issue catalog — every past issue, searchable by paper or place.
// No login required: the catalog is part of the acquisition funnel.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TRIFOLD_NAME } from '@/lib/trifold/constants';
import { trifoldWrapStyle, storyWrapStyle } from '@/lib/trifold/wraps';
import TrifoldNav, { TrifoldOrb } from '@/components/trifold/TrifoldNav';

export default function TrifoldArchive() {
  const [editions, setEditions] = useState(null);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');

  function load() {
    setError(false); setEditions(null);
    fetch('/api/trifold/editions')
      .then((r) => r.json())
      .then((d) => { if (d.ok) setEditions(d.editions || []); else { setEditions([]); setError(true); } })
      .catch(() => { setEditions([]); setError(true); });
  }
  useEffect(load, []);

  const q = query.trim().toLowerCase();
  const shown = (editions || []).filter((e) => !q
    || String(e.newspaper_name || '').toLowerCase().includes(q)
    || String(e.newspaper_region || '').toLowerCase().includes(q)
    || String(e.issue_number ?? '').includes(q));

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '6.5rem 1.25rem 7rem', color: '#f3e9c8', backgroundColor: '#070502', ...trifoldWrapStyle('archive-plate') }}>
      <TrifoldNav current="archive" />
      <h1 style={{ margin: '0 0 0.4rem', textAlign: 'center' }}>{TRIFOLD_NAME} archive</h1>
      <p style={{ color: '#cbbd8a', margin: '0 0 1.6rem', textAlign: 'center', lineHeight: 1.6 }}>
        Every issue: the real paper, the fictional worst, the fictional best. Tap an issue to read it.
      </p>
      <label style={{ display: 'block', marginBottom: '1.4rem' }}>
        <span style={{ display: 'block', fontSize: '0.85rem', color: '#e8d9a0', marginBottom: '0.4rem' }}>Search by newspaper, place, or issue number</span>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Guardian, France, 12"
          style={{ width: '100%', boxSizing: 'border-box', padding: '0.85rem 1rem', borderRadius: 12, border: '1px solid #d4af3766', background: '#0d0a04', color: '#f3e9c8', fontSize: '1rem' }} />
      </label>

      {editions === null && <p style={{ color: '#cbbd8a', textAlign: 'center' }}>Loading past issues…</p>}
      {error && (
        <div style={{ textAlign: 'center', border: '1px solid #d4af3755', borderRadius: 16, padding: '1.6rem', backgroundColor: '#0d0a04', ...trifoldWrapStyle('archive-empty-plate') }}>
          <p style={{ margin: '0 0 1rem', lineHeight: 1.6 }}>The archive couldn't load just now. Nothing is lost — try again.</p>
          <TrifoldOrb label="RETRY" sub="Try again" wrapId="archive-orb" onClick={load} />
        </div>
      )}
      {!error && editions && editions.length === 0 && (
        <div style={{ textAlign: 'center', border: '1px solid #d4af3755', borderRadius: 16, padding: '1.6rem', backgroundColor: '#0d0a04', ...trifoldWrapStyle('archive-empty-plate') }}>
          <p style={{ margin: 0, lineHeight: 1.6 }}>No issues yet — the first one lands soon. New issue every week.</p>
        </div>
      )}
      {!error && editions && editions.length > 0 && shown.length === 0 && (
        <p style={{ color: '#cbbd8a', textAlign: 'center', lineHeight: 1.6 }}>No issue matches “{query}”. Clear the search to see all {editions.length} issues.</p>
      )}
      <div style={{ display: 'grid', gap: '0.9rem' }}>
        {shown.map((e) => (
          <Link key={e.id} href={`/trifold/issues/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }} aria-label={`Read issue ${e.issue_number ?? ''}, ${e.newspaper_name}`}>
            <div style={{ border: '1px solid #d4af3755', borderRadius: 14, padding: '1.2rem 1.4rem', backgroundColor: '#0d0a04', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', ...storyWrapStyle(e.issue_number, 0) }}>
              <div>
                <p style={{ margin: '0 0 0.3rem', color: '#d4af37', fontSize: '0.78rem', letterSpacing: '0.15em' }}>ISSUE #{e.issue_number ?? '—'}</p>
                <h3 style={{ margin: '0 0 0.2rem' }}>{e.newspaper_name}</h3>
                <p style={{ margin: 0, color: '#cbbd8a', fontSize: '0.9rem' }}>{e.newspaper_region} · {(e.og_stories || []).length} stories · real, ruin, radiant</p>
              </div>
              <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 4, flex: '0 0 auto' }}>
                <span style={{ width: 56, height: 56, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'radial-gradient(circle at 35% 30%,#f6e27a,#b8860b 65%,#6b4e00)', color: '#140f02', fontWeight: 900, fontSize: '0.65rem', border: '2px solid #f6e27a' }}>READ</span>
                <span style={{ fontSize: '0.72rem', color: '#e8d9a0' }}>Read issue</span>
              </span>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
