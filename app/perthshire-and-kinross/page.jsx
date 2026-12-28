'use client';

// app/perthshire-and-kinross/page.jsx — Perth and Kinross true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/perthshire-and-kinross.json (build-generated from
// lib/perthshire-and-kinross/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function PerthshireAndKinrossPage() {
  return <LazyTrueSizeProvincePage slug="perthshire-and-kinross" />;
}
