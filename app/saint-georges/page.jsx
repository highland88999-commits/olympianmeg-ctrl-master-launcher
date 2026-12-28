'use client';

// app/saint-georges/page.jsx — Saint Georges true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { MSSG_TRUE_SIZE } from '@/lib/saint-georges/true-size';

export default function SaintGeorgesPage() {
  return <TrueSizeProvincePage data={MSSG_TRUE_SIZE} />;
}
