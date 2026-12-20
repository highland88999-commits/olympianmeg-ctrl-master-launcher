'use client';

// PerSymphony Tickets — marketplace. Every published show, every venue type.
// This is the platform's own distribution: performers also share their links.
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatCents } from '@/lib/persymphony/tickets';
import { DEMO_SHOW } from '@/lib/persymphony/demo-show';
import { ARENA_ART } from '../art';
import { ArenaBand, InstrumentDisc } from '../art.jsx';

const VENUE_LABEL = {
  physical: 'In person',
  virtual: 'Virtual arena',
  livestream: 'Livestream',
  hybrid: 'In person + livestream',
};

function minPrice(tiers) {
  if (!tiers || !tiers.length) return null;
  return Math.min(...tiers.map((t) => t.price_cents));
}

function remaining(tiers) {
  return (tiers || []).reduce((s, t) => s + Math.max(0, t.quantity - t.sold_count), 0);
}

export default function TicketsMarketplace() {
  const [shows, setShows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/persymphony/tickets/shows')
      .then((r) => r.json())
      .then((d) => {
        if (!d.ok) throw new Error(d.error || 'Could not load shows.');
        setShows(d.shows);
      })
      .catch((e) => setError(e.message));
  }, []);

  return (
    <div className="min-h-screen bg-[#070d1d] text-[#f4f6ff]">
      <div className="max-w-3xl mx-auto px-4 pt-6 pb-24">
        {/* Hall hero: interior balconies with the crowd at its base. */}
        <ArenaBand art={ARENA_ART.hall}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-amber-300">Persymphony</p>
              <h1 className="text-2xl font-black mt-1">Tickets</h1>
              <p className="text-sm text-zinc-300 mt-1">
                Live shows, straight from the performers. Every ticket is checked at the door.
              </p>
            </div>
            <Link
              href="/persymphony/tickets/create"
              className="shrink-0 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#3a86ff] text-white text-sm font-semibold"
            >
              Sell tickets
            </Link>
          </div>
          <div aria-hidden="true" className="h-10 -mx-4 -mb-4 sm:-mx-5 sm:-mb-5 mt-3" style={{
            backgroundImage: `url(${ARENA_ART.crowd})`, backgroundSize: 'cover', backgroundPosition: 'center bottom',
            opacity: 0.55,
            WebkitMaskImage: 'linear-gradient(to top, black 40%, transparent)',
            maskImage: 'linear-gradient(to top, black 40%, transparent)',
          }} />
        </ArenaBand>

        {error && (
          <p className="mt-6 text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg p-3">
            {error}
          </p>
        )}
        {shows === null && !error && <p className="mt-8 text-zinc-500 text-sm">Loading shows…</p>}
        {shows && shows.length === 0 && (
          <p className="mt-8 text-zinc-500 text-sm">
            No real shows on sale yet — try the free demo show below, or be the first to{' '}
            <Link href="/persymphony/tickets/create" className="text-[#3a86ff] underline">
              sell tickets
            </Link>
            .
          </p>
        )}

        <Link
          href="/persymphony/demo"
          className="mt-6 block rounded-xl border border-amber-400/50 bg-amber-400/[0.06] p-4 active:bg-amber-400/10"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-bold truncate">{DEMO_SHOW.title}</h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {DEMO_SHOW.artist} · recorded Creative Commons concert — see what a show looks like
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-black tracking-widest px-2 py-1 rounded-full bg-amber-400 text-black">
              DEMO
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-3">
            <span className="text-white font-semibold">Free</span> demo ticket · not a live artist
          </p>
        </Link>

        <div className="mt-6 grid gap-3">
          {(shows || []).map((s) => {
            const left = remaining(s.tiers);
            const from = minPrice(s.tiers);
            const dt = new Date(s.starts_at);
            return (
              <Link
                key={s.id}
                href={`/persymphony/tickets/${s.id}`}
                className="block rounded-xl border border-white/10 p-4 active:bg-white/[0.06]"
                style={{
                  backgroundImage: `linear-gradient(rgba(7,13,29,0.9), rgba(7,13,29,0.94)), url(${ARENA_ART.tickets})`,
                  backgroundSize: 'cover', backgroundPosition: 'center',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <InstrumentDisc performanceType={s.performance_type} />
                  <div className="min-w-0 flex-1">
                    <h2 className="font-bold truncate">{s.title}</h2>
                    <p className="text-xs text-zinc-400 mt-0.5 truncate">
                      {s.performer?.display_name || 'Performer'} · {s.performance_type}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] px-2 py-1 rounded-full border border-[#3a86ff]/40 text-[#3a86ff]">
                    {VENUE_LABEL[s.venue_type] || s.venue_type}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-3 text-sm">
                  <span className="text-zinc-400 text-xs">
                    {Number.isNaN(dt.getTime())
                      ? ''
                      : dt.toLocaleString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                    {s.venue_name ? ` · ${s.venue_name}` : ''}
                  </span>
                  <span className="text-xs text-zinc-400">
                    {from != null && <span className="text-white font-semibold">{formatCents(from)}+</span>}
                    {left <= 0 ? ' · Sold out' : ` · ${left} left`}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
