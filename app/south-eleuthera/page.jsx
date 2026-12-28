'use client';

// app/south-eleuthera/page.jsx — South Eleuthera true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BSSE_TRUE_SIZE } from '@/lib/south-eleuthera/true-size';

export default function SouthEleutheraPage() {
  return <TrueSizeProvincePage data={BSSE_TRUE_SIZE} />;
}
