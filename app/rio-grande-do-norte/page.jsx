'use client';

// app/rio-grande-do-norte/page.jsx — Rio Grande do Norte true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/rio-grande-do-norte.json (build-generated from
// lib/rio-grande-do-norte/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function RioGrandeDoNortePage() {
  return <LazyTrueSizeProvincePage slug="rio-grande-do-norte" />;
}
