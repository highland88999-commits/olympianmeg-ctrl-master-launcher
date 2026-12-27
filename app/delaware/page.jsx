'use client';

// app/delaware/page.jsx — Delaware true-size world (Master World USA
// batch 10, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DE_TRUE_SIZE } from '@/lib/delaware/true-size';

export default function DelawarePage() {
  return <TrueSizeProvincePage data={DE_TRUE_SIZE} />;
}
