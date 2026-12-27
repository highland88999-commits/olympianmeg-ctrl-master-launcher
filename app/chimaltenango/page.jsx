'use client';

// app/chimaltenango/page.jsx — Chimaltenango true-size world (Master World
// Guatemala all-22, Dec 27 2026, 22 of the 22 departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World Guatemala view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GTCM_TRUE_SIZE } from '@/lib/chimaltenango/true-size';

export default function ChimaltenangoPage() {
  return <TrueSizeProvincePage data={GTCM_TRUE_SIZE} />;
}
