'use client';

// app/hwanghae-namdo/page.jsx — Hwanghae-namdo true-size world (Master World
// Asia Japan+South Korea+North Korea+Timor-Leste+Territories, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/hwanghae-namdo.json (build-generated from
// lib/hwanghae-namdo/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function HwanghaeNamdoPage() {
  return <LazyTrueSizeProvincePage slug="hwanghae-namdo" />;
}
