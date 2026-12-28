'use client';

// app/saskatchewan/page.jsx — Saskatchewan true-size mirror (Dec 23 2026):
// REM register verbatim + official patches plotted on true-size
// landmass/terrain (1 unit = 1 metre) with scale-to-fit zoom,
// layer by layer same as completed BC. This true version
// overwrites the compressed mirror route.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/saskatchewan.json (build-generated from
// lib/saskatchewan/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SaskatchewanPage() {
  return <LazyTrueSizeProvincePage slug="saskatchewan" />;
}
