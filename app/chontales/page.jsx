'use client';

// app/chontales/page.jsx — Chontales true-size world (Master World
// Nicaragua+Costa Rica+Panama, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { NICO_TRUE_SIZE } from '@/lib/chontales/true-size';

export default function ChontalesPage() {
  return <TrueSizeProvincePage data={NICO_TRUE_SIZE} />;
}
