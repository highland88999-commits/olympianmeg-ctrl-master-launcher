'use client';

// app/hessen/page.jsx — Hessen true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { DEH2_TRUE_SIZE } from '@/lib/hessen/true-size';

export default function HessenPage() {
  return <TrueSizeProvincePage data={DEH2_TRUE_SIZE} />;
}
