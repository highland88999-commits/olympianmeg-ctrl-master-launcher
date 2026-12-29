'use client';

// app/british-indian-ocean-territory/page.jsx — British Indian Ocean Territory true-size world (Master World
// Asia Japan+South Korea+North Korea+Timor-Leste+Territories, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/british-indian-ocean-territory.json (build-generated from
// lib/british-indian-ocean-territory/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function BritishIndianOceanTerritoryPage() {
  return <LazyTrueSizeProvincePage slug="british-indian-ocean-territory" />;
}
