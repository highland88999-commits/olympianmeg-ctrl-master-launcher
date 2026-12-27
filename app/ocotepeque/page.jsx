'use client';

// app/ocotepeque/page.jsx — Ocotepeque true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { HNOC_TRUE_SIZE } from '@/lib/ocotepeque/true-size';

export default function OcotepequePage() {
  return <TrueSizeProvincePage data={HNOC_TRUE_SIZE} />;
}
