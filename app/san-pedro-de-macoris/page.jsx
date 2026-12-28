'use client';

// app/san-pedro-de-macoris/page.jsx — San Pedro de Macorís true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DOSP_TRUE_SIZE } from '@/lib/san-pedro-de-macoris/true-size';

export default function SanPedroDeMacorisPage() {
  return <TrueSizeProvincePage data={DOSP_TRUE_SIZE} />;
}
