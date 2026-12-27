'use client';

// app/colima/page.jsx — Colima true-size world (Master World
// Mexico batch 6, Dec 27 2026, sixth contiguous batch, 20 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { COL_TRUE_SIZE } from '@/lib/colima/true-size';

export default function ColimaPage() {
  return <TrueSizeProvincePage data={COL_TRUE_SIZE} />;
}
