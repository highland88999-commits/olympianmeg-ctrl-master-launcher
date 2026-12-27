'use client';

// app/copan/page.jsx — Copán true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { HNCP_TRUE_SIZE } from '@/lib/copan/true-size';

export default function CopanPage() {
  return <TrueSizeProvincePage data={HNCP_TRUE_SIZE} />;
}
