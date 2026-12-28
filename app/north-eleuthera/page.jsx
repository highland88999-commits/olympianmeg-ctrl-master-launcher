'use client';

// app/north-eleuthera/page.jsx — North Eleuthera true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BSNE_TRUE_SIZE } from '@/lib/north-eleuthera/true-size';

export default function NorthEleutheraPage() {
  return <TrueSizeProvincePage data={BSNE_TRUE_SIZE} />;
}
