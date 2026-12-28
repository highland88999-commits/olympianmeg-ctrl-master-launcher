'use client';

// app/chihuahua/page.jsx — Chihuahua true-size world (Master World
// Mexico batch 2, Dec 27 2026, second contiguous batch, 6 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/chihuahua.json (build-generated from
// lib/chihuahua/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function ChihuahuaPage() {
  return <LazyTrueSizeProvincePage slug="chihuahua" />;
}
