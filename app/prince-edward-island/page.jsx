'use client';

// app/prince-edward-island/page.jsx — PEI true-size mirror
// (Dec 23 2026): REM register verbatim + official patches plotted
// on true-size landmass/terrain (1 unit = 1 metre) with
// scale-to-fit zoom, layer by layer same as completed BC.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/prince-edward-island.json (build-generated from
// lib/prince-edward-island/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function PrinceEdwardIslandPage() {
  return <LazyTrueSizeProvincePage slug="prince-edward-island" />;
}
