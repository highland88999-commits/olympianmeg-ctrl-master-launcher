'use client';

// app/quintana-roo/page.jsx — Quintana Roo true-size world (Master World
// Mexico batch 9, Dec 27 2026, ninth contiguous batch, 32 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/quintana-roo.json (build-generated from
// lib/quintana-roo/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function QuintanaRooPage() {
  return <LazyTrueSizeProvincePage slug="quintana-roo" />;
}
