'use client';

// app/chalatenango/page.jsx — Chalatenango true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SVCH_TRUE_SIZE } from '@/lib/chalatenango/true-size';

export default function ChalatenangoPage() {
  return <TrueSizeProvincePage data={SVCH_TRUE_SIZE} />;
}
