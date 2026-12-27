'use client';

// app/yucatan/page.jsx — Yucatán true-size world (Master World
// Mexico batch 9, Dec 27 2026, ninth contiguous batch, 32 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { YUC_TRUE_SIZE } from '@/lib/yucatan/true-size';

export default function YucatanPage() {
  return <TrueSizeProvincePage data={YUC_TRUE_SIZE} />;
}
