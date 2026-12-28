'use client';

// app/ontario/page.jsx — Ontario true-size mirror: REM register
// (48 verbatim + 396 official patches = 444) plotted on true-size
// landmass/terrain (1 unit = 1 metre), Layers 0–10 + Airports +
// REM connected, scale-to-fit zoom province to street, Map Node
// search / target-lock / zoom-flight (Merlin, Dec 23 2026).
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/ontario.json (build-generated from
// lib/ontario/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function OntarioPage() {
  return <LazyTrueSizeProvincePage slug="ontario" />;
}
