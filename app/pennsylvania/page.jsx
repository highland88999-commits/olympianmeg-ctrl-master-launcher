'use client';

// app/pennsylvania/page.jsx — Pennsylvania true-size world (Master World USA
// batch 10, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PA_TRUE_SIZE } from '@/lib/pennsylvania/true-size';

export default function PennsylvaniaPage() {
  return <TrueSizeProvincePage data={PA_TRUE_SIZE} />;
}
