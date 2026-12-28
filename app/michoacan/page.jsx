'use client';

// app/michoacan/page.jsx — Michoacán true-size world (Master World
// Mexico batch 6, Dec 27 2026, sixth contiguous batch, 20 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/michoacan.json (build-generated from
// lib/michoacan/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function MichoacanPage() {
  return <LazyTrueSizeProvincePage slug="michoacan" />;
}
