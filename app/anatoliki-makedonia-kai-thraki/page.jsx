'use client';

// app/anatoliki-makedonia-kai-thraki/page.jsx — Anatoliki Makedonia kai Thraki true-size world (Master World
// Europe Greece+Bulgaria+Romania+Moldova+Malta, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/anatoliki-makedonia-kai-thraki.json (build-generated from
// lib/anatoliki-makedonia-kai-thraki/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AnatolikiMakedoniaKaiThrakiPage() {
  return <LazyTrueSizeProvincePage slug="anatoliki-makedonia-kai-thraki" />;
}
