'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { phoneHomeWrapStyle } from '@/lib/phone-home/wraps';
import {
  ADVISORY_KEY,
  ADVISORY_COPY,
  loadDismissal,
  recordDismissal,
} from '@/lib/advisory';

// TravelAdvisoryBanner — temporary, dismissible advisory shown near the top
// of /phone-home, below the header.
//
// - Dismissal is persisted PER USER in Supabase (advisory_dismissals,
//   keyed by ADVISORY_KEY) — see lib/advisory.js for the full design.
// - "Temporary" is handled by the key: retiring or replacing the advisory
//   is an admin-side data change (delete rows / publish a new key), never
//   a code change.
// - While the cloud is unreachable, dismissal falls back to a
//   device-local flag; the banner may reappear on another device until the
//   cloud record lands.
// - No entrance animation or transitions (nothing to fight
//   prefers-reduced-motion); the banner sits in normal flow so it never
//   breaks page scrolling or safe-area clearance.

type BannerState = 'loading' | 'visible' | 'hidden';

export default function TravelAdvisoryBanner() {
  const [state, setState] = useState<BannerState>('loading');

  useEffect(() => {
    let alive = true;
    (async () => {
      let userId: string | null = null;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        userId = session?.user?.id ?? null;
      } catch {
        // Unconfigured/unreachable Supabase — loadDismissal degrades to
        // the localStorage fallback on its own.
      }
      const dismissal = await loadDismissal(supabase as any, userId, ADVISORY_KEY);
      if (alive) setState(dismissal ? 'hidden' : 'visible');
    })();
    return () => { alive = false; };
  }, []);

  const handleDismiss = async () => {
    setState('hidden'); // hide immediately; persistence happens quietly
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await recordDismissal(supabase as any, session?.user?.id ?? null, ADVISORY_KEY);
    } catch {
      // recordDismissal already never throws; this is belt and suspenders.
    }
  };

  if (state !== 'visible') return null;

  return (
    <div className="w-full shrink-0 pt-2">
      <div
        role="note"
        aria-label="Travel and emergency advisory"
        className="rounded-2xl border border-amber-300/40 px-3 py-2 flex items-center gap-3"
        style={phoneHomeWrapStyle('warning-plate')}
      >
        <p className="flex-1 text-[11px] leading-relaxed text-slate-300">
          {ADVISORY_COPY}
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss advisory"
          className="shrink-0 flex flex-col items-center gap-0.5"
        >
          <span className="w-10 h-10 rounded-full border-2 border-amber-300 bg-[#070d1f] flex items-center justify-center"><X className="w-4 h-4 text-amber-200" aria-hidden="true" /></span>
          <span className="text-[8px] uppercase tracking-widest text-slate-300">Dismiss</span>
        </button>
      </div>
    </div>
  );
}
