'use client';

// Viewer join page — the event link the streamer sends lands here.
// 1. Open link. 2. Watch through the Viewport. That's it.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ViewerViewport } from '@/components/persephone/Viewport';
import { eventFromHash } from '@/lib/persephone/viewport';
import { persephoneWrapStyle } from '@/lib/persephone/wraps';

export default function PersephoneEventPage() {
  const [event, setEvent] = useState(undefined); // undefined = reading link

  useEffect(() => {
    setEvent(eventFromHash(window.location.hash));
  }, []);

  return (
    <main className="min-h-dvh w-full bg-[#070305] px-4 pb-44 pt-10 text-[#e8d9b0]">
      <div className="mx-auto max-w-3xl">
        <header className="rounded-2xl border border-[#3a2f1a] p-6 text-center" style={persephoneWrapStyle('hero-plate')}>
          <p className="text-[11px] uppercase tracking-[0.45em] text-[#a89a78]">Persephone Concert Hall</p>
          <h1 className="mt-2 text-3xl font-light tracking-[0.15em] text-[#ffd700]">
            {event ? event.title : 'THE VIEWPORT'}
          </h1>
          {event && (
            <p className="mt-2 text-sm text-[#cbbd96]">
              {event.performer}{event.when ? ` · ${event.when}` : ''}
            </p>
          )}
          <p className="mt-3 text-sm text-[#a89a78]">
            You opened the event link — that is step one done. The show plays
            on the stage screen below, the Viewport.
          </p>
        </header>

        <div className="mt-6">
          {event === undefined
            ? <p className="text-center text-sm text-[#a89a78]">Reading your event link…</p>
            : <ViewerViewport event={event} />}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-6">
          <span className="inline-flex flex-col items-center gap-1">
            <Link href="/persephone" aria-label="Concert Hall"
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#ffd700] bg-[#0e0b07] text-xl text-[#ffd700]">
              ♛
            </Link>
            <span className="text-[11px] font-bold uppercase tracking-widest">Hall</span>
          </span>
          <span className="inline-flex flex-col items-center gap-1">
            <Link href="/persymphony/tickets" aria-label="Shows and tickets"
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#38bdf8] bg-[#0e0b07] text-xl text-[#38bdf8]">
              ▭
            </Link>
            <span className="text-[11px] font-bold uppercase tracking-widest">Tickets</span>
          </span>
        </div>
      </div>
    </main>
  );
}
