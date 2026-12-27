'use client';

// app/new-mexico/page.jsx — New Mexico true-size world (Master World USA
// batch 4, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NM_TRUE_SIZE } from '@/lib/new-mexico/true-size';

export default function NewMexicoPage() {
  return <TrueSizeProvincePage data={NM_TRUE_SIZE} />;
}
