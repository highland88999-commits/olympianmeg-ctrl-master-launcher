'use client';

// app/virginia/page.jsx — Virginia true-size world (Master World USA
// batch 9, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VA_TRUE_SIZE } from '@/lib/virginia/true-size';

export default function VirginiaPage() {
  return <TrueSizeProvincePage data={VA_TRUE_SIZE} />;
}
