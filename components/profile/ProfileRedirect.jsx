'use client';
// Old profile routes land here and bounce into the ONE profile,
// preserving id/query. Plain words while it moves.
import { useEffect } from 'react';
import { unifiedRedirect } from '@/lib/profile/unified';

export default function ProfileRedirect({ path, id, username }) {
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const target = unifiedRedirect(path, { id, username, v: q.get('v') || undefined });
    window.location.replace(target);
  }, [path, id, username]);
  return (
    <main className="min-h-dvh bg-[#050508] text-neutral-200 flex items-center justify-center px-6">
      <p className="text-sm tracking-widest uppercase text-neutral-400">One profile now — taking you there…</p>
    </main>
  );
}
