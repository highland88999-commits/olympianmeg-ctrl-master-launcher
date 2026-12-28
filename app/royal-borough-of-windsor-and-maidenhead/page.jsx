'use client';

// app/royal-borough-of-windsor-and-maidenhead/page.jsx — Royal Borough of Windsor and Maidenhead true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/royal-borough-of-windsor-and-maidenhead.json (build-generated from
// lib/royal-borough-of-windsor-and-maidenhead/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function RoyalBoroughOfWindsorAndMaidenheadPage() {
  return <LazyTrueSizeProvincePage slug="royal-borough-of-windsor-and-maidenhead" />;
}
