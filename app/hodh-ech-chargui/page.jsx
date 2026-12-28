'use client';

// app/hodh-ech-chargui/page.jsx — Hodh ech Chargui true-size world (Master World
// Mauritania+Mali+Burkina Faso+Niger, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/hodh-ech-chargui.json (build-generated from
// lib/hodh-ech-chargui/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function HodhEchCharguiPage() {
  return <LazyTrueSizeProvincePage slug="hodh-ech-chargui" />;
}
