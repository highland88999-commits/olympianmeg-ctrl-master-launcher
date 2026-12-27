'use client';

// app/arizona/page.jsx — Arizona true-size world (Master World USA
// batch 2, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AZ_TRUE_SIZE } from '@/lib/arizona/true-size';

export default function ArizonaPage() {
  return <TrueSizeProvincePage data={AZ_TRUE_SIZE} />;
}
