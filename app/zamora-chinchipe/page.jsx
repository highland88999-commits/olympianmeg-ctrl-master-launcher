'use client';

// app/zamora-chinchipe/page.jsx — Zamora Chinchipe true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ECZAM_TRUE_SIZE } from '@/lib/zamora-chinchipe/true-size';

export default function ZamoraChinchipePage() {
  return <TrueSizeProvincePage data={ECZAM_TRUE_SIZE} />;
}
