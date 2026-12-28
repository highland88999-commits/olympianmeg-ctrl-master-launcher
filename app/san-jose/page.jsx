'use client';

// app/san-jose/page.jsx — San José true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CRSJ_TRUE_SIZE } from '@/lib/san-jose/true-size';

export default function SanJosePage() {
  return <TrueSizeProvincePage data={CRSJ_TRUE_SIZE} />;
}
