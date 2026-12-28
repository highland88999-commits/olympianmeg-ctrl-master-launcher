'use client';

// app/kirklees/page.jsx — Kirklees true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBK2_TRUE_SIZE } from '@/lib/kirklees/true-size';

export default function KirkleesPage() {
  return <TrueSizeProvincePage data={GBK2_TRUE_SIZE} />;
}
