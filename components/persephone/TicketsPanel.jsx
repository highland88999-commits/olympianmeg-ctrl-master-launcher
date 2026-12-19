// components/persephone/TicketsPanel.jsx
// PERSEPHONE tickets — the ARTIST picks the price (Merlin, Dec 19 2026).
// No house tiers, no imposed prices. The artist creates their show in
// PerSymphony, types their own price (free is allowed), and viewers buy
// at exactly that artist-set price. Persephone is the hall and the
// Viewport; PerSymphony is where the artist sets the price and sells.

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fx } from '@/lib/fx';

function OrbLink({ href, glyph, label }) {
  return (
    <Link href={href} className="inline-flex flex-col items-center gap-1" aria-label={label}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#ffd700] bg-[#0e0b07] text-xl text-[#ffd700] active:scale-95">
        {glyph}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-widest text-[#e8d9b0]">{label}</span>
    </Link>
  );
}

export default function TicketsPanel() {
  const [flash, setFlash] = useState('');

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const c = params.get('checkout');
      if (c === 'success') {
        setFlash('You made it back from the card checkout. Your ticket is confirmed once the payment settles — that happens automatically, nothing more to do.');
        fx.checkoutConfirm();
      } else if (c === 'cancelled') {
        setFlash('Checkout was cancelled — no charge was made. Your seat is still waiting.');
        fx.checkoutCancelled();
      }
      if (c) {
        const url = new URL(window.location.href);
        url.searchParams.delete('checkout');
        window.history.replaceState({}, '', url.toString());
      }
    } catch { /* private mode */ }
  }, []);

  return (
    <section aria-label="Tickets" className="w-full">
      <h2 className="text-2xl font-light tracking-[0.2em] text-[#ffd700]">TICKETS</h2>
      <p className="mt-2 text-sm text-[#a89a78] leading-relaxed">
        The artist picks the price. Every show sets its own ticket price — free is allowed —
        and viewers pay exactly what the artist set. Olympus never sets the price for them.
      </p>
      <p className="mt-2 text-sm text-[#a89a78] leading-relaxed">
        Artists: create your show and type your price. Viewers: pick a show and buy at the
        artist&apos;s price. The house cut below shows what the artist keeps.
      </p>

      {flash && (
        <p className="mt-4 rounded-xl border border-[#3a5a3a] bg-[#0d140d] px-4 py-3 text-sm text-[#b8d8b8]" role="status">
          {flash}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-start gap-8">
        <OrbLink href="/persymphony/tickets/create" glyph="+" label="Set your price" />
        <OrbLink href="/persymphony/tickets" glyph="▭" label="Browse shows" />
      </div>
    </section>
  );
}
