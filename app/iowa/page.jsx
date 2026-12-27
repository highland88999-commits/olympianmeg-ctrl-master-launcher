'use client';

// app/iowa/page.jsx — Iowa true-size world (Master World USA
// batch 6, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IA_TRUE_SIZE } from '@/lib/iowa/true-size';

export default function IowaPage() {
  return <TrueSizeProvincePage data={IA_TRUE_SIZE} />;
}
