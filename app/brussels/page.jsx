'use client';

// app/brussels/page.jsx — Brussels true-size world (Master World
// Europe DE+Benelux, Dec 28 2026):
// Layers 0-10 + Airports + register places on true-size terrain
// (1 unit = 1 metre) with scale-to-fit zoom, same stack as the
// Canada province / USA state / Mexico worlds. ENTER from
// Master World view / search.
import TrueSizeProvincePage from '@/components/provinces/TrueSizeProvincePage';
import { BEB_TRUE_SIZE } from '@/lib/brussels/true-size';

export default function BrusselsPage() {
  return <TrueSizeProvincePage data={BEB_TRUE_SIZE} />;
}
