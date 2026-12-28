'use client';

// app/saint-peter-barbados/page.jsx — Saint Peter true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BBPE_TRUE_SIZE } from '@/lib/saint-peter-barbados/true-size';

export default function SaintPeterBarbadosPage() {
  return <TrueSizeProvincePage data={BBPE_TRUE_SIZE} />;
}
