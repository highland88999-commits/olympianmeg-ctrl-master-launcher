'use client';

// app/north-karelia/page.jsx — North Karelia true-size world (Master World
// Europe Nordics, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { FINK_TRUE_SIZE } from '@/lib/north-karelia/true-size';

export default function NorthKareliaPage() {
  return <TrueSizeProvincePage data={FINK_TRUE_SIZE} />;
}
