'use client';

// app/new-jersey/page.jsx — New Jersey true-size world (Master World USA
// batch 10, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NJ_TRUE_SIZE } from '@/lib/new-jersey/true-size';

export default function NewJerseyPage() {
  return <TrueSizeProvincePage data={NJ_TRUE_SIZE} />;
}
