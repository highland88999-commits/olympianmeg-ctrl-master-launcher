'use client';

// app/saint-croix/page.jsx — Saint Croix true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VISC_TRUE_SIZE } from '@/lib/saint-croix/true-size';

export default function SaintCroixPage() {
  return <TrueSizeProvincePage data={VISC_TRUE_SIZE} />;
}
