'use client';

// app/city-of-saint-george/page.jsx — City of Saint George true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/city-of-saint-george.json (build-generated from
// lib/city-of-saint-george/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function CityOfSaintGeorgePage() {
  return <LazyTrueSizeProvincePage slug="city-of-saint-george" />;
}
