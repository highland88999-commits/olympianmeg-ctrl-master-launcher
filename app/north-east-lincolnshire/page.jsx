'use client';

// app/north-east-lincolnshire/page.jsx — North East Lincolnshire true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBNEL_TRUE_SIZE } from '@/lib/north-east-lincolnshire/true-size';

export default function NorthEastLincolnshirePage() {
  return <TrueSizeProvincePage data={GBNEL_TRUE_SIZE} />;
}
