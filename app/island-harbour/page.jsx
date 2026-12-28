'use client';

// app/island-harbour/page.jsx — Island Harbour true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AIIH_TRUE_SIZE } from '@/lib/island-harbour/true-size';

export default function IslandHarbourPage() {
  return <TrueSizeProvincePage data={AIIH_TRUE_SIZE} />;
}
