'use client';

// app/south-dakota/page.jsx — South Dakota true-size world (Master World USA
// batch 5, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SD_TRUE_SIZE } from '@/lib/south-dakota/true-size';

export default function SouthDakotaPage() {
  return <TrueSizeProvincePage data={SD_TRUE_SIZE} />;
}
