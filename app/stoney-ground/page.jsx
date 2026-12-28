'use client';

// app/stoney-ground/page.jsx — Stoney Ground true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { AISG2_TRUE_SIZE } from '@/lib/stoney-ground/true-size';

export default function StoneyGroundPage() {
  return <TrueSizeProvincePage data={AISG2_TRUE_SIZE} />;
}
