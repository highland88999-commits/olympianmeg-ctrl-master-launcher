'use client';

// app/mississippi/page.jsx — Mississippi true-size world (Master World USA
// batch 8, Dec 26 2026): Layers 0-10 + Airports + register places
// on true-size terrain (1 unit = 1 metre) with scale-to-fit zoom,
// same stack as the Canada province worlds. ENTER from Master
// World USA view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { MS_TRUE_SIZE } from '@/lib/mississippi/true-size';

export default function MississippiPage() {
  return <TrueSizeProvincePage data={MS_TRUE_SIZE} />;
}
