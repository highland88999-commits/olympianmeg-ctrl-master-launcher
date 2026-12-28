'use client';

// app/birmingham/page.jsx — Birmingham true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBB9_TRUE_SIZE } from '@/lib/birmingham/true-size';

export default function BirminghamPage() {
  return <TrueSizeProvincePage data={GBB9_TRUE_SIZE} />;
}
