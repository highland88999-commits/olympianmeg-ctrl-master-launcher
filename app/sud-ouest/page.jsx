'use client';

// app/sud-ouest/page.jsx — Sud-Ouest true-size world (Master World
// Cameroon+Central African Republic+Chad, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/sud-ouest.json (build-generated from
// lib/sud-ouest/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SudOuestPage() {
  return <LazyTrueSizeProvincePage slug="sud-ouest" />;
}
