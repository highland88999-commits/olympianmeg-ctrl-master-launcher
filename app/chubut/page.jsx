'use client';

// app/chubut/page.jsx — Chubut true-size world (Master World
// Argentina, Dec 27 2026, all provinces):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ARU_TRUE_SIZE } from '@/lib/chubut/true-size';

export default function ChubutPage() {
  return <TrueSizeProvincePage data={ARU_TRUE_SIZE} />;
}
