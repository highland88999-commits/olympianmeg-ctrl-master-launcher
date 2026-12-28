'use client';

// app/alifu-alifu/page.jsx — Alifu Alifu true-size world (Master World
// Asia Nepal+Bhutan+Bangladesh+Sri Lanka+Maldives, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/alifu-alifu.json (build-generated from
// lib/alifu-alifu/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AlifuAlifuPage() {
  return <LazyTrueSizeProvincePage slug="alifu-alifu" />;
}
