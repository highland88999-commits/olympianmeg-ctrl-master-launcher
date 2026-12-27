'use client';

// app/colorado/page.jsx — Colorado true-size world (Master World USA
// batch 3, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CO_TRUE_SIZE } from '@/lib/colorado/true-size';

export default function ColoradoPage() {
  return <TrueSizeProvincePage data={CO_TRUE_SIZE} />;
}
