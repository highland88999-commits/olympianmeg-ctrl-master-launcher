'use client';

// app/wyoming/page.jsx — Wyoming true-size world (Master World USA
// batch 3, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { WY_TRUE_SIZE } from '@/lib/wyoming/true-size';

export default function WyomingPage() {
  return <TrueSizeProvincePage data={WY_TRUE_SIZE} />;
}
