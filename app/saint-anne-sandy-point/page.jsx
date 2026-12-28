'use client';

// app/saint-anne-sandy-point/page.jsx — Saint Anne Sandy Point true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { KNAS_TRUE_SIZE } from '@/lib/saint-anne-sandy-point/true-size';

export default function SaintAnneSandyPointPage() {
  return <TrueSizeProvincePage data={KNAS_TRUE_SIZE} />;
}
