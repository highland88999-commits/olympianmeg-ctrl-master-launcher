'use client';

// app/rhode-island/page.jsx — Rhode Island true-size world (Master World USA
// batch 11, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { RI_TRUE_SIZE } from '@/lib/rhode-island/true-size';

export default function RhodeIslandPage() {
  return <TrueSizeProvincePage data={RI_TRUE_SIZE} />;
}
