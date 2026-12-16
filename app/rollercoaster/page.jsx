'use client';

// /rollercoaster now lives inside the Coney Island amusement park
// (Merlin, Dec 16 2026: all rides in one walkable park). This route
// redirects so registry links, menus, and bookmarks keep working;
// the park opens standing at the Rollercoaster.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function RollercoasterRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/coney-island?ride=cyclone');
  }, [router]);
  return null;
}
