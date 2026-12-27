'use client';

// app/tabasco/page.jsx — Tabasco true-size world (Master World
// Mexico batch 9, Dec 27 2026, ninth contiguous batch, 32 of the 32
// federal entities): Layers 0-10 + Airports + register places on
// true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province / USA state worlds. ENTER
// from Master World Mexico view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TAB_TRUE_SIZE } from '@/lib/tabasco/true-size';

export default function TabascoPage() {
  return <TrueSizeProvincePage data={TAB_TRUE_SIZE} />;
}
