'use client';

// app/la-paz-el-salvador/page.jsx — La Paz (El Salvador) true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/la-paz-el-salvador.json (build-generated from
// lib/la-paz-el-salvador/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function LaPazElSalvadorPage() {
  return <LazyTrueSizeProvincePage slug="la-paz-el-salvador" />;
}
