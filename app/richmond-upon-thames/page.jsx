'use client';

// app/richmond-upon-thames/page.jsx — Richmond upon Thames true-size world (Master World
// Europe UK, Dec 27 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { GBRUT_TRUE_SIZE } from '@/lib/richmond-upon-thames/true-size';

export default function RichmondUponThamesPage() {
  return <TrueSizeProvincePage data={GBRUT_TRUE_SIZE} />;
}
