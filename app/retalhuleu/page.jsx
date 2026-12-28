'use client';

// app/retalhuleu/page.jsx — Retalhuleu true-size world (Master World
// Guatemala all-22, Dec 27 2026, 22 of the 22 departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World Guatemala view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/retalhuleu.json (build-generated from
// lib/retalhuleu/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function RetalhuleuPage() {
  return <LazyTrueSizeProvincePage slug="retalhuleu" />;
}
