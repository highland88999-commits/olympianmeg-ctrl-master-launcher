'use client';

// app/alaska/page.jsx — Alaska true-size world (Master World USA
// batch 12, Dec 27 2026, completing all 50 states + DC): Layers
// 0-10 + Airports + register places on true-size terrain (1 unit =
// 1 metre) with scale-to-fit zoom, same stack as the Canada
// province worlds. ENTER from Master World USA view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/alaska.json (build-generated from
// lib/alaska/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AlaskaPage() {
  return <LazyTrueSizeProvincePage slug="alaska" />;
}
