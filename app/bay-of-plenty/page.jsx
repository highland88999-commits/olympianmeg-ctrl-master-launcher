'use client';

// app/bay-of-plenty/page.jsx — Bay of Plenty true-size world (Master World
// Oceania Australia+New Zealand+Papua New Guinea+Pacific Islands, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/bay-of-plenty.json (build-generated from
// lib/bay-of-plenty/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function BayOfPlentyPage() {
  return <LazyTrueSizeProvincePage slug="bay-of-plenty" />;
}
