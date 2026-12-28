'use client';

// app/saint-john-u-s-virgin-islands/page.jsx — Saint John true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VISJ_TRUE_SIZE } from '@/lib/saint-john-u-s-virgin-islands/true-size';

export default function SaintJohnUSVirginIslandsPage() {
  return <TrueSizeProvincePage data={VISJ_TRUE_SIZE} />;
}
