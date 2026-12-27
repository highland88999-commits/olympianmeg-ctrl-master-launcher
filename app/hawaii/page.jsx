'use client';

// app/hawaii/page.jsx — Hawaii true-size world (Master World USA
// batch 12, Dec 27 2026, completing all 50 states + DC): Layers
// 0-10 + Airports + register places on true-size terrain (1 unit =
// 1 metre) with scale-to-fit zoom, same stack as the Canada
// province worlds. ENTER from Master World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { HI_TRUE_SIZE } from '@/lib/hawaii/true-size';

export default function HawaiiPage() {
  return <TrueSizeProvincePage data={HI_TRUE_SIZE} />;
}
