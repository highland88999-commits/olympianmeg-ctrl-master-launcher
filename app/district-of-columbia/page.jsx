'use client';

// app/district-of-columbia/page.jsx — District of Columbia true-size world (Master World USA
// batch 10, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/district-of-columbia.json (build-generated from
// lib/district-of-columbia/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function DistrictOfColumbiaPage() {
  return <LazyTrueSizeProvincePage slug="district-of-columbia" />;
}
