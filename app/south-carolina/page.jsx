'use client';

// app/south-carolina/page.jsx — South Carolina true-size world (Master World USA
// batch 8, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SC_TRUE_SIZE } from '@/lib/south-carolina/true-size';

export default function SouthCarolinaPage() {
  return <TrueSizeProvincePage data={SC_TRUE_SIZE} />;
}
