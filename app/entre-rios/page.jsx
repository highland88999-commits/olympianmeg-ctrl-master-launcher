'use client';

// app/entre-rios/page.jsx — Entre Ríos true-size world (Master World
// Argentina, Dec 27 2026, all provinces):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ARE_TRUE_SIZE } from '@/lib/entre-rios/true-size';

export default function EntreRiosPage() {
  return <TrueSizeProvincePage data={ARE_TRUE_SIZE} />;
}
