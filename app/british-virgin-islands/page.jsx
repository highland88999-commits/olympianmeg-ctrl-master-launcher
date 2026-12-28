'use client';

// app/british-virgin-islands/page.jsx — British Virgin Islands true-size world (Master World
// Caribbean remainder, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { VGBVI_TRUE_SIZE } from '@/lib/british-virgin-islands/true-size';

export default function BritishVirginIslandsPage() {
  return <TrueSizeProvincePage data={VGBVI_TRUE_SIZE} />;
}
