'use client';

// app/arica-y-parinacota/page.jsx — Arica y Parinacota true-size world (Master World
// Paraguay+Uruguay+Chile, Dec 27 2026, all units):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
// Lazy region data (Dec 28 2026): slug only — LazyTrueSizeProvincePage
// fetches /region-data/arica-y-parinacota.json (build-generated from
// lib/arica-y-parinacota/data.js) so region data stays out of the
// webpack graph. Same data, same factory, same page.
import LazyTrueSizeProvincePage from '@/components/provinces/LazyTrueSizeProvincePage';

export default function AricaYParinacotaPage() {
  return <LazyTrueSizeProvincePage slug="arica-y-parinacota" />;
}
