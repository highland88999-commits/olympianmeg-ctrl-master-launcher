'use client';

// app/islas-de-la-bahia/page.jsx — Islas de la Bahía true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/islas-de-la-bahia.json (build-generated from
// lib/islas-de-la-bahia/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function IslasDeLaBahiaPage() {
  return <LazyTrueSizeProvincePage slug="islas-de-la-bahia" />;
}
