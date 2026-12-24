import { MODULE_CARDS, STATUS_READOUTS, HUB_TITLE, HUB_TAGLINE, SIMULATED_NOTE } from './data.js';

// Artemis Hub — front door to the pocket universes. Own page again
// (Dec 24 2026: /artemis deleted by Merlin; the hub no longer
// redirects into it). Cards link only in-launcher routes.
export default function ArtemisHubPage() {
  return (
    <main style={{
      minHeight: '100dvh', color: '#e2e8f0', padding: '48px 20px',
      background: "linear-gradient(rgba(4,20,18,0.82), rgba(4,20,18,0.94)), url('/textures/worlds-gods-heroes/artemis-hub-background.jpg') center/cover",
      fontFamily: 'system-ui, sans-serif',
    }}>
      <h1 style={{ fontSize: 40, margin: '0 0 8px' }}>{HUB_TITLE}</h1>
      <p style={{ color: '#94a3b8', margin: '0 0 32px' }}>{HUB_TAGLINE}</p>
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', maxWidth: 960 }}>
        {MODULE_CARDS.map((c) => (
          <a key={c.id} href={c.route} style={{
            display: 'block', padding: 20, borderRadius: 16, color: 'inherit',
            textDecoration: 'none', border: '1px solid rgba(45,212,191,0.45)',
            background: 'rgba(4,32,28,0.72)',
          }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>{c.name}</div>
            <div style={{ color: '#5eead4', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 }}>{c.kind}</div>
            <p style={{ color: '#cbd5e1', lineHeight: 1.5 }}>{c.blurb}</p>
          </a>
        ))}
      </div>
      <p style={{ color: '#64748b', marginTop: 32, fontSize: 13 }}>{SIMULATED_NOTE}</p>
      <ul style={{ color: '#94a3b8', fontSize: 13, lineHeight: 1.7 }}>
        {STATUS_READOUTS.map((r) => <li key={r.label}><b>{r.label}:</b> {r.value} — {r.detail}</li>)}
      </ul>
    </main>
  );
}
