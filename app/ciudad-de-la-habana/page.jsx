'use client';

// app/ciudad-de-la-habana/page.jsx — Ciudad de la Habana true-size world (Master World
// Caribbean batch 1, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { CULH_TRUE_SIZE } from '@/lib/ciudad-de-la-habana/true-size';

export default function CiudadDeLaHabanaPage() {
  return <TrueSizeProvincePage data={CULH_TRUE_SIZE} />;
}
