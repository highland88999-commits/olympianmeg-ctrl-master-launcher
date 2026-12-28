'use client';

// app/east-lothian/page.jsx — East Lothian true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBEL_TRUE_SIZE } from '@/lib/east-lothian/true-size';

export default function EastLothianPage() {
  return <TrueSizeProvincePage data={GBEL_TRUE_SIZE} />;
}
