'use client';

// app/durango/page.jsx — Durango true-size world (Master World
// Mexico batch 2, Dec 27 2026, second contiguous batch, 6 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DUR_TRUE_SIZE } from '@/lib/durango/true-size';

export default function DurangoPage() {
  return <TrueSizeProvincePage data={DUR_TRUE_SIZE} />;
}
