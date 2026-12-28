'use client';

// app/rheinland-pfalz/page.jsx — Rheinland-Pfalz true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/rheinland-pfalz.json (build-generated from
// lib/rheinland-pfalz/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function RheinlandPfalzPage() {
  return <LazyTrueSizeProvincePage slug="rheinland-pfalz" />;
}
