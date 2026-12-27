'use client';

// app/massachusetts/page.jsx — Massachusetts true-size world (Master World USA
// batch 11, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { MA_TRUE_SIZE } from '@/lib/massachusetts/true-size';

export default function MassachusettsPage() {
  return <TrueSizeProvincePage data={MA_TRUE_SIZE} />;
}
