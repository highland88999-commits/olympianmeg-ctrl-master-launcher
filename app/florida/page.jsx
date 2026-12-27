'use client';

// app/florida/page.jsx — Florida true-size world (Master World USA
// batch 8, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FL_TRUE_SIZE } from '@/lib/florida/true-size';

export default function FloridaPage() {
  return <TrueSizeProvincePage data={FL_TRUE_SIZE} />;
}
