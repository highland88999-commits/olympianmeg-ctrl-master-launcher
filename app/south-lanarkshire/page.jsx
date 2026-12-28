'use client';

// app/south-lanarkshire/page.jsx — South Lanarkshire true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBSL_TRUE_SIZE } from '@/lib/south-lanarkshire/true-size';

export default function SouthLanarkshirePage() {
  return <TrueSizeProvincePage data={GBSL_TRUE_SIZE} />;
}
