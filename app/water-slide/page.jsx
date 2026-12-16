'use client';

// /water-slide now lives inside the Coney Island amusement park
// (Merlin, Dec 16 2026: all rides in one walkable park). This route
// redirects so registry links, menus, and bookmarks keep working;
// the park opens standing at the Water Slide.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function WaterSlideRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/coney-island?ride=water-slide');
  }, [router]);
  return null;
}
