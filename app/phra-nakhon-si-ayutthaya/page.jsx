'use client';

// app/phra-nakhon-si-ayutthaya/page.jsx — Phra Nakhon Si Ayutthaya true-size world (Master World
// Asia Myanmar+Thailand+Laos+Cambodia+Vietnam, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/phra-nakhon-si-ayutthaya.json (build-generated from
// lib/phra-nakhon-si-ayutthaya/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function PhraNakhonSiAyutthayaPage() {
  return <LazyTrueSizeProvincePage slug="phra-nakhon-si-ayutthaya" />;
}
