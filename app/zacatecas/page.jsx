'use client';

// app/zacatecas/page.jsx — Zacatecas true-size world (Master World
// Mexico batch 4, Dec 27 2026, fourth contiguous batch, 13 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ZAC_TRUE_SIZE } from '@/lib/zacatecas/true-size';

export default function ZacatecasPage() {
  return <TrueSizeProvincePage data={ZAC_TRUE_SIZE} />;
}
