'use client';

// /merry-go-round now lives inside the Coney Island amusement park
// (Merlin, Dec 16 2026: all rides in one walkable park). This route
// redirects so registry links, menus, and bookmarks keep working;
// the park opens standing at the Merry-Go-Round.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MerryGoRoundRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/coney-island?ride=carousel');
  }, [router]);
  return null;
}
