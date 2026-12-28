'use client';

// app/santa-cruz-argentina/page.jsx — Santa Cruz true-size world (Master World
// Argentina, Dec 27 2026, all provinces):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { ARZ_TRUE_SIZE } from '@/lib/santa-cruz-argentina/true-size';

export default function SantaCruzArgentinaPage() {
  return <TrueSizeProvincePage data={ARZ_TRUE_SIZE} />;
}
