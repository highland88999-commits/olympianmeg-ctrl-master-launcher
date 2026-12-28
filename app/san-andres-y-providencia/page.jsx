'use client';

// app/san-andres-y-providencia/page.jsx — San Andrés y Providencia true-size world (Master World
// Colombia+Ecuador, Dec 27 2026, all regions):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { COSAP_TRUE_SIZE } from '@/lib/san-andres-y-providencia/true-size';

export default function SanAndresYProvidenciaPage() {
  return <TrueSizeProvincePage data={COSAP_TRUE_SIZE} />;
}
