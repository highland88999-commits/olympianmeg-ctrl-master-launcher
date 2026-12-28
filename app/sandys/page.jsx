'use client';

// app/sandys/page.jsx — Sandys true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BMS_TRUE_SIZE } from '@/lib/sandys/true-size';

export default function SandysPage() {
  return <TrueSizeProvincePage data={BMS_TRUE_SIZE} />;
}
