'use client';

// app/sonora/page.jsx — Sonora true-size world (Master World
// Mexico batch 1, Dec 27 2026, first contiguous batch of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/sonora.json (build-generated from
// lib/sonora/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SonoraPage() {
  return <LazyTrueSizeProvincePage slug="sonora" />;
}
