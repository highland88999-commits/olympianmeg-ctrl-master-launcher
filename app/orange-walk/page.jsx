'use client';

// app/orange-walk/page.jsx — Orange Walk true-size world (Master World
// Belize all-6, Dec 27 2026, 6 of the 6 districts):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World Belize view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/orange-walk.json (build-generated from
// lib/orange-walk/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function OrangeWalkPage() {
  return <LazyTrueSizeProvincePage slug="orange-walk" />;
}
