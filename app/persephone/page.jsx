// app/persephone/page.jsx
// PERSEPHONE — queen of the underworld's concert hall.
// Plain model (Merlin, Dec 19 2026): the streamer streams video INTO
// the Viewport (the stage screen), viewers are sent an event link and
// watch THROUGH the Viewport. Three steps each side, big circle orbs,
// no jargon left unexplained.
//
// Honesty rules:
// - Attendance shows REAL presence peers only — no fake crowd.
// - LIVE only on a real WebRTC connection (small room, cap in
//   lib/persephone/viewport.js). Big audiences need an ingest server.
// - Tickets: the ARTIST picks the price (free allowed) in PerSymphony;
//   Persephone sets no price and sells no house tiers.
// - House cut: 10% of net + $1 per order + card fee (settled rule).
// - Payouts: preference only here; bank details live with Stripe.

'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import AttendanceBar from '@/components/persephone/AttendanceBar';
import TicketsPanel from '@/components/persephone/TicketsPanel';
import BroadcastRoom from '@/components/persephone/BroadcastRoom';
import LedgerPanel from '@/components/persephone/LedgerPanel';
import PayoutMethodPanel from '@/components/persephone/PayoutMethodPanel';
import { StreamerStudio } from '@/components/persephone/Viewport';
import { VIEWPORT_PLAIN } from '@/lib/persephone/viewport';
import { persephoneWrapStyle } from '@/lib/persephone/wraps';

const HallScene = dynamic(() => import('@/components/persephone/HallScene'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070305] gap-4">
      <p className="text-sm tracking-[0.3em] uppercase text-[#a89a78]">Raising the hall…</p>
    </div>
  ),
});

const SECTIONS = [
  { id: 'viewport', label: 'Go live', glyph: '●', accent: '#ff5a5a' },
  { id: 'hall', label: 'Hall', glyph: '♛', accent: '#ffd700' },
  { id: 'tickets', label: 'Tickets', glyph: '▭', accent: '#38bdf8' },
  { id: 'running-order', label: 'Lineup', glyph: '≡', accent: '#ffb347' },
  { id: 'ledger', label: 'House cut', glyph: '§', accent: '#ffd97a' },
  { id: 'payouts', label: 'Payouts', glyph: '◈', accent: '#34d399' },
];

const RELATED = [
  { href: '/persymphony', label: 'PerSymphony', glyph: '♪' },
  { href: '/persymphony/tickets', label: 'Shows', glyph: '▭' },
  { href: '/persymphony/tickets/create', label: 'Sell tickets', glyph: '+' },
  { href: '/music', label: 'Music', glyph: '♫' },
  { href: '/live-recordings', label: 'Recordings', glyph: '▶' },
];

export default function PersephonePage() {
  const [peers, setPeers] = useState([]);
  const handlePeers = useCallback((p) => setPeers(p), []);

  return (
    <main
      className="relative min-h-dvh w-full bg-[#070305] text-[#e8d9b0]"
      style={{ paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto max-w-3xl px-4">
        <header className="mt-6 rounded-2xl border border-[#3a2f1a] p-6 text-center" style={persephoneWrapStyle('hero-plate')}>
          <p className="text-[11px] uppercase tracking-[0.45em] text-[#a89a78]">Queen of the underworld presents</p>
          <h1 className="mt-2 text-4xl font-light tracking-[0.2em] text-[#ffd700] sm:text-5xl">PERSEPHONE</h1>
          <p className="mt-1 text-sm uppercase tracking-[0.35em] text-[#cbbd96]">Concert Hall</p>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#e8d9b0]">{VIEWPORT_PLAIN}</p>
          <div className="mt-5 grid gap-3 text-left sm:grid-cols-2">
            <div className="rounded-xl bg-black/70 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-[#ff8a8a]">Streamer — 3 steps</p>
              <ol className="mt-2 space-y-1 text-sm">
                <li>1. Create your event below.</li>
                <li>2. Send viewers the event link.</li>
                <li>3. Tap Go Live — you are on the stage screen.</li>
              </ol>
            </div>
            <div className="rounded-xl bg-black/70 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-[#7dd3fc]">Viewer — 3 steps</p>
              <ol className="mt-2 space-y-1 text-sm">
                <li>1. Open the event link you were sent.</li>
                <li>2. Wait for the streamer to go live.</li>
                <li>3. Watch through the Viewport.</li>
              </ol>
            </div>
          </div>
        </header>

        <nav aria-label="Persephone sections" className="mt-6 flex flex-wrap justify-center gap-4">
          {SECTIONS.map((s) => (
            <span key={s.id} className="inline-flex flex-col items-center gap-1">
              <a
                href={`#${s.id}`}
                aria-label={s.label}
                className="flex h-14 w-14 items-center justify-center rounded-full border-2 bg-[#0e0b07] text-lg active:scale-95"
                style={{ borderColor: s.accent, color: s.accent }}
              >
                {s.glyph}
              </a>
              <span className="text-[10px] font-bold uppercase tracking-widest">{s.label}</span>
            </span>
          ))}
        </nav>

        <section id="viewport" className="mt-8 scroll-mt-6">
          <StreamerStudio />
        </section>

        <section id="hall" aria-label="The concert hall" className="mt-10 scroll-mt-6">
          <h2 className="text-2xl font-light tracking-[0.2em] text-[#ffd700]">THE HALL</h2>
          <div className="relative mt-4 w-full overflow-hidden rounded-2xl border border-[#3a2f1a]" style={{ height: '52vh', minHeight: 340 }}>
            <HallScene peers={peers} />
            <p className="absolute left-3 top-3 rounded-full bg-black px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-[#ffd700]">
              Real people in the hall, counted live
            </p>
          </div>
          <div className="mt-4">
            <AttendanceBar onPeers={handlePeers} />
          </div>
        </section>

        <section id="tickets" className="mt-10 scroll-mt-6 rounded-2xl border border-[#3a2f1a] p-5" style={persephoneWrapStyle('ticket-card')}>
          <TicketsPanel />
        </section>

        <section id="running-order" className="mt-10 scroll-mt-6 rounded-2xl border border-[#3a2f1a] p-5" style={persephoneWrapStyle('running-order-plate')}>
          <BroadcastRoom />
        </section>

        <section id="ledger" className="mt-10 scroll-mt-6 rounded-2xl border border-[#3a2f1a] p-5" style={persephoneWrapStyle('ledger-plate')}>
          <LedgerPanel />
        </section>

        <section id="payouts" className="mt-10 scroll-mt-6">
          <PayoutMethodPanel />
        </section>

        <section aria-label="Related Olympus programs" className="mt-10">
          <h2 className="text-center text-sm uppercase tracking-[0.35em] text-[#a89a78]">More shows in Olympus</h2>
          <div className="mt-4 flex flex-wrap justify-center gap-5">
            {RELATED.map((r) => (
              <span key={r.href} className="inline-flex flex-col items-center gap-1">
                <Link href={r.href} aria-label={r.label}
                  className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#a78bfa] bg-[#0e0b07] text-lg text-[#a78bfa] active:scale-95">
                  {r.glyph}
                </Link>
                <span className="text-[10px] font-bold uppercase tracking-widest">{r.label}</span>
              </span>
            ))}
          </div>
        </section>

        <footer className="mt-10 text-center">
          <Link href="/" className="text-sm uppercase tracking-widest text-[#a89a78]">← Back to the hub</Link>
        </footer>
      </div>
    </main>
  );
}
