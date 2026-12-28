'use client';

// app/seien-et-marne/page.jsx — Seine-et-Marne true-size world (Master World
// Europe France+Monaco+Andorra, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/seien-et-marne.json (build-generated from
// lib/seien-et-marne/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SeienEtMarnePage() {
  return <LazyTrueSizeProvincePage slug="seien-et-marne" />;
}
