'use client';

// app/chimborazo/page.jsx — Chimborazo true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ECCHB_TRUE_SIZE } from '@/lib/chimborazo/true-size';

export default function ChimborazoPage() {
  return <TrueSizeProvincePage data={ECCHB_TRUE_SIZE} />;
}
