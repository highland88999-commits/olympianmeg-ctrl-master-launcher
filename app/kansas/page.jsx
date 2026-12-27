'use client';

// app/kansas/page.jsx — Kansas true-size world (Master World USA
// batch 5, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { KS_TRUE_SIZE } from '@/lib/kansas/true-size';

export default function KansasPage() {
  return <TrueSizeProvincePage data={KS_TRUE_SIZE} />;
}
