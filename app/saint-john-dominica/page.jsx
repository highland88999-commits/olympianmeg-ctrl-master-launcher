'use client';

// app/saint-john-dominica/page.jsx — Saint John true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DMJN_TRUE_SIZE } from '@/lib/saint-john-dominica/true-size';

export default function SaintJohnDominicaPage() {
  return <TrueSizeProvincePage data={DMJN_TRUE_SIZE} />;
}
