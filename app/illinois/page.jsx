'use client';

// app/illinois/page.jsx — Illinois true-size world (Master World USA
// batch 7, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IL_TRUE_SIZE } from '@/lib/illinois/true-size';

export default function IllinoisPage() {
  return <TrueSizeProvincePage data={IL_TRUE_SIZE} />;
}
