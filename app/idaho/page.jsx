'use client';

// app/idaho/page.jsx — Idaho true-size world (Master World USA
// batch 2, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ID_TRUE_SIZE } from '@/lib/idaho/true-size';

export default function IdahoPage() {
  return <TrueSizeProvincePage data={ID_TRUE_SIZE} />;
}
