'use client';

// app/tamaulipas/page.jsx — Tamaulipas true-size world (Master World
// Mexico batch 3, Dec 27 2026, third contiguous batch, 9 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TAM_TRUE_SIZE } from '@/lib/tamaulipas/true-size';

export default function TamaulipasPage() {
  return <TrueSizeProvincePage data={TAM_TRUE_SIZE} />;
}
