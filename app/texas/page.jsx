'use client';

// app/texas/page.jsx — Texas true-size world (Master World USA
// batch 4, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { TX_TRUE_SIZE } from '@/lib/texas/true-size';

export default function TexasPage() {
  return <TrueSizeProvincePage data={TX_TRUE_SIZE} />;
}
