'use client';

// app/south-carolina/page.jsx — South Carolina true-size world (Master World USA
// batch 8, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/south-carolina.json (build-generated from
// lib/south-carolina/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SouthCarolinaPage() {
  return <LazyTrueSizeProvincePage slug="south-carolina" />;
}
