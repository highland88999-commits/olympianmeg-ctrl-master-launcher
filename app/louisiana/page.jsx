'use client';

// app/louisiana/page.jsx — Louisiana true-size world (Master World USA
// batch 6, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { LA_TRUE_SIZE } from '@/lib/louisiana/true-size';

export default function LouisianaPage() {
  return <TrueSizeProvincePage data={LA_TRUE_SIZE} />;
}
