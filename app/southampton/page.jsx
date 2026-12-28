'use client';

// app/southampton/page.jsx — Southampton true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BMS2_TRUE_SIZE } from '@/lib/southampton/true-size';

export default function SouthamptonPage() {
  return <TrueSizeProvincePage data={BMS2_TRUE_SIZE} />;
}
