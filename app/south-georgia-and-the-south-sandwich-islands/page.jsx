'use client';

// app/south-georgia-and-the-south-sandwich-islands/page.jsx — South Georgia and the South Sandwich Islands true-size world (Master World
// Antarctica finish, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/south-georgia-and-the-south-sandwich-islands.json (build-generated from
// lib/south-georgia-and-the-south-sandwich-islands/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SouthGeorgiaAndTheSouthSandwichIslandsPage() {
  return <LazyTrueSizeProvincePage slug="south-georgia-and-the-south-sandwich-islands" />;
}
