'use client';

// app/australian-capital-territory/page.jsx — Australian Capital Territory true-size world (Master World
// Oceania Australia+New Zealand+Papua New Guinea+Pacific Islands, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/australian-capital-territory.json (build-generated from
// lib/australian-capital-territory/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AustralianCapitalTerritoryPage() {
  return <LazyTrueSizeProvincePage slug="australian-capital-territory" />;
}
