'use client';

// app/appenzell-ausserrhoden/page.jsx — Appenzell Ausserrhoden true-size world (Master World
// Europe Italy+Switzerland+Austria+Liechtenstein+San Marino+Vatican, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/appenzell-ausserrhoden.json (build-generated from
// lib/appenzell-ausserrhoden/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AppenzellAusserrhodenPage() {
  return <LazyTrueSizeProvincePage slug="appenzell-ausserrhoden" />;
}
