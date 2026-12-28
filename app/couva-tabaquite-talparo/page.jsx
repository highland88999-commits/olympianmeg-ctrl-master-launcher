'use client';

// app/couva-tabaquite-talparo/page.jsx — Couva-Tabaquite-Talparo true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/couva-tabaquite-talparo.json (build-generated from
// lib/couva-tabaquite-talparo/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function CouvaTabaquiteTalparoPage() {
  return <LazyTrueSizeProvincePage slug="couva-tabaquite-talparo" />;
}
