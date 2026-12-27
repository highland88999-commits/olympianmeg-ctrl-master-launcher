'use client';

// app/new-hampshire/page.jsx — New Hampshire true-size world (Master World USA
// batch 12, Dec 27 2026, completing all 50 states + DC): Layers
// 0-10 + Airports + register places on true-size terrain (1 unit =
// 1 metre) with scale-to-fit zoom, same stack as the Canada
// province worlds. ENTER from Master World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NH_TRUE_SIZE } from '@/lib/new-hampshire/true-size';

export default function NewHampshirePage() {
  return <TrueSizeProvincePage data={NH_TRUE_SIZE} />;
}
