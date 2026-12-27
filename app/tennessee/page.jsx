'use client';

// app/tennessee/page.jsx — Tennessee true-size world (Master World USA
// batch 9, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TN_TRUE_SIZE } from '@/lib/tennessee/true-size';

export default function TennesseePage() {
  return <TrueSizeProvincePage data={TN_TRUE_SIZE} />;
}
