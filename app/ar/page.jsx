'use client';
// /ar — every realm that has an AR mode, one tap each.
import Link from 'next/link';
import { AR_REALMS } from '@/lib/ar/registry';
import HubArQr from '@/components/hub/HubArQr';

export default function ARIndexPage() {
  return (
    <main style={{ minHeight: '100dvh', background: 'linear-gradient(180deg,#0a0a1c,#1d1440)', color: '#fff', fontFamily: 'system-ui, sans-serif', padding: '28px 18px 48px' }}>
      <div style={{ maxWidth: 860, margin: '0 auto' }}>
        <h1 style={{ letterSpacing: 3, margin: '0 0 6px', fontSize: 30 }}>OLYMPUS AR</h1>
        <p style={{ opacity: 0.9, lineHeight: 1.5, marginTop: 0 }}>
          Every realm below can stand in your room. Tap one, allow the camera,
          then tap a creature to place it and tap the floor to move it.
          Sizes are true room scale, capped so nothing clips your ceiling.
          Plain truth: your phone cannot pin objects to real surfaces yet,
          so they sit at fixed distances in your view.
        </p>
        <div style={{ margin: '18px 0' }}><HubArQr /></div>
        <p style={{ opacity: 0.75 }}>{AR_REALMS.length} realms wired. Adding a realm is one registry entry.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(min(240px,100%),1fr))', gap: 14, marginTop: 18 }}>
          {AR_REALMS.map((r) => (
            <Link key={r.id} href={r.arRoute} style={{
              textDecoration: 'none', color: '#fff', border: `1px solid ${r.accent}`,
              borderRadius: 16, padding: '16px 18px',
              background: `linear-gradient(160deg, ${r.sky[0]}, ${r.sky[1]})`,
            }}>
              <div style={{ fontWeight: 800, letterSpacing: 1.5 }}>{r.name.toUpperCase()} AR</div>
              <div style={{ fontSize: 13, opacity: 0.9, marginTop: 6, lineHeight: 1.45 }}>{r.tagline}</div>
              <div style={{ fontSize: 12, opacity: 0.75, marginTop: 8 }}>
                {r.objects.map((o) => o.label).join(' · ')}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
