'use client';

// app/distrito-federal-brazil/page.jsx — Distrito Federal true-size world (Master World
// Brazil, Dec 27 2026, all states):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/distrito-federal-brazil.json (build-generated from
// lib/distrito-federal-brazil/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function DistritoFederalBrazilPage() {
  return <LazyTrueSizeProvincePage slug="distrito-federal-brazil" />;
}
