'use client';

// app/la-paz-el-salvador/page.jsx — La Paz (El Salvador) true-size world (Master World
// Honduras+El Salvador, Dec 27 2026, all departments):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { SVPA_TRUE_SIZE } from '@/lib/la-paz-el-salvador/true-size';

export default function LaPazElSalvadorPage() {
  return <TrueSizeProvincePage data={SVPA_TRUE_SIZE} />;
}
