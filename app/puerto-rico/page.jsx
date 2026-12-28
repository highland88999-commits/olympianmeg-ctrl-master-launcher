'use client';

// app/puerto-rico/page.jsx — Puerto Rico true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { PRPR_TRUE_SIZE } from '@/lib/puerto-rico/true-size';

export default function PuertoRicoPage() {
  return <TrueSizeProvincePage data={PRPR_TRUE_SIZE} />;
}
