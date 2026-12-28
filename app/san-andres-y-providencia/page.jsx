'use client';

// app/san-andres-y-providencia/page.jsx — San Andrés y Providencia true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/san-andres-y-providencia.json (build-generated from
// lib/san-andres-y-providencia/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function SanAndresYProvidenciaPage() {
  return <LazyTrueSizeProvincePage slug="san-andres-y-providencia" />;
}
