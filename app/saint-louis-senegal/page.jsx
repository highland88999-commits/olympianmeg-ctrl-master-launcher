'use client';

// app/saint-louis-senegal/page.jsx — Saint-Louis true-size world (Master World
// Senegal+Gambia+Guinea-Bissau+Guinea+Sierra Leone+Liberia, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/saint-louis-senegal.json (build-generated from
// lib/saint-louis-senegal/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SaintLouisSenegalPage() {
  return <LazyTrueSizeProvincePage slug="saint-louis-senegal" />;
}
