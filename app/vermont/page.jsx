'use client';

// app/vermont/page.jsx — Vermont true-size world (Master World USA
// batch 11, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VT_TRUE_SIZE } from '@/lib/vermont/true-size';

export default function VermontPage() {
  return <TrueSizeProvincePage data={VT_TRUE_SIZE} />;
}
