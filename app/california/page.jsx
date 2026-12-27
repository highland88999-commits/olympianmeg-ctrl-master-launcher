'use client';

// app/california/page.jsx — California true-size world (Master World USA
// batch 1, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CA_TRUE_SIZE } from '@/lib/california/true-size';

export default function CaliforniaPage() {
  return <TrueSizeProvincePage data={CA_TRUE_SIZE} />;
}
