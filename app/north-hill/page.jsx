'use client';

// app/north-hill/page.jsx — North Hill true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AINH_TRUE_SIZE } from '@/lib/north-hill/true-size';

export default function NorthHillPage() {
  return <TrueSizeProvincePage data={AINH_TRUE_SIZE} />;
}
