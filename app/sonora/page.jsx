'use client';

// app/sonora/page.jsx — Sonora true-size world (Master World
// Mexico batch 1, Dec 27 2026, first contiguous batch of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SON_TRUE_SIZE } from '@/lib/sonora/true-size';

export default function SonoraPage() {
  return <TrueSizeProvincePage data={SON_TRUE_SIZE} />;
}
