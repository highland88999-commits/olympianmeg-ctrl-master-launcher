'use client';

// app/limburg-2/page.jsx — Limburg true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BEL2_TRUE_SIZE } from '@/lib/limburg-2/true-size';

export default function Limburg2Page() {
  return <TrueSizeProvincePage data={BEL2_TRUE_SIZE} />;
}
