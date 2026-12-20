// app/trifold/archive/page.jsx
// Public issue catalog — browses issues (Issue #1, #2, …), each opening to
// its three parts. One issue per week, no orphans. No login required:
// the catalog is part of the acquisition funnel.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { TRIFOLD_NAME } from '@/lib/trifold/constants';
import { trifoldWrapStyle, storyWrapStyle } from '@/lib/trifold/wraps';

export default function TrifoldArchive() {
  const [editions, setEditions] = useState(null);

  useEffect(() => {
    fetch('/api/trifold/editions')
      .then((r) => r.json())
      .then((d) => setEditions(d.ok ? d.editions : []))
      .catch(() => setEditions([]));
  }, []);

  return (
    <main style={{ maxWidth: 760, margin: '0 auto', padding: '6.5rem 1.25rem 7rem', color: '#f3e9c8', backgroundColor:'#070502', ...trifoldWrapStyle('archive-plate') }}>
      <h1 style={{ margin: '0 0 0.4rem' }}>{TRIFOLD_NAME} archive</h1>
      <p style={{ color: '#8b91a8', margin: '0 0 2rem' }}>Every issue: the real paper, the fictional worst, the fictional best.</p>
      {editions === null && <p style={{ color: '#6b7190' }}>Loading…</p>}
      {editions && editions.length === 0 && (
        <p style={{ color: '#6b7190' }}>No issues yet — the first one lands soon. New issue every week.</p>
      )}
      <div style={{ display: 'grid', gap: '0.9rem' }}>
        {(editions || []).map((e) => (
          <Link key={e.id} href={`/trifold/issues/${e.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div style={{ border: '1px solid #d4af3755', borderRadius: 14, padding: '1.2rem 1.4rem', backgroundColor:'#0d0a04', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', ...storyWrapStyle(e.issue_number, 0) }}>
              <div>
                <p style={{ margin: '0 0 0.3rem', color: '#d4af37', fontSize: '0.78rem', letterSpacing: '0.15em' }}>ISSUE #{e.issue_number ?? '—'}</p>
                <h3 style={{ margin: '0 0 0.2rem' }}>{e.newspaper_name}</h3>
                <p style={{ margin: 0, color: '#8b91a8', fontSize: '0.9rem' }}>{e.newspaper_region} · {(e.og_stories || []).length} stories</p>
              </div>
              <span style={{ width:56,height:56,flex:'0 0 auto',borderRadius:'50%',display:'grid',placeItems:'center',background:'radial-gradient(circle at 35% 30%,#f6e27a,#b8860b 65%,#6b4e00)',color:'#140f02',fontWeight:900,fontSize:'0.65rem',border:'2px solid #f6e27a' }}>READ</span>
            </div>
          </Link>
        ))}
      </div>
      <p style={{ textAlign: 'center', marginTop: '2.5rem' }}>
        <Link href="/trifold" style={{ color: '#d4af37' }}>Back to {TRIFOLD_NAME}</Link>
      </p>
    </main>
  );
}
