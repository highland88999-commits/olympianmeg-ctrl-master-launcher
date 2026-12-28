'use client';

// app/south-tipperary/page.jsx — South Tipperary true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { IEST_TRUE_SIZE } from '@/lib/south-tipperary/true-size';

export default function SouthTipperaryPage() {
  return <TrueSizeProvincePage data={IEST_TRUE_SIZE} />;
}
