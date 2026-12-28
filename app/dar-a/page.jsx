'use client';

// app/dar-a/page.jsx — Dar`a true-size world (Master World
// Asia Levant+Iraq, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/dar-a.json (build-generated from
// lib/dar-a/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function DarAPage() {
  return <LazyTrueSizeProvincePage slug="dar-a" />;
}
